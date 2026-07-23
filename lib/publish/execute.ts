import type { SupabaseClient } from '@supabase/supabase-js';
import { decryptToken } from '@/lib/crypto/tokenCipher';
import { ensureFreshXToken } from '@/lib/oauth/refreshAccessToken';
import { publishLinkedInPost } from '@/lib/publish/linkedin';
import { publishXPost } from '@/lib/publish/x';

/**
 * Shared per-platform publish step, extracted from the manual publish route
 * (`app/api/publish/route.ts`) so the cron worker (`app/api/cron/publish/route.ts`)
 * can drain the scheduled-post queue through the exact same code path.
 *
 * - Looks up the connected `platform_account` for (userId, businessId, platform).
 * - Inserts a durable `publish_job` row (payload carries the raw inputs for audit).
 * - LinkedIn (`platform === 'li'`) is the one production adapter: runs the live
 *   UGC publish call and updates the job to `published` / `failed`.
 * - Other platforms: the job stays `queued` for a future adapter.
 */

export interface PublishJobResult {
  platform: string;
  status: string;
  id?: string;
  providerRef?: string;
  error?: string;
}

export interface PublishToPlatformArgs {
  userId: string;
  businessId: string;
  platform: string;
  /** Falsy (e.g. `''`) is treated the same as "missing" — matches the manual route's UI guard. */
  postId: string;
  caption?: string;
  hashtags?: string[];
  imageUrl?: string;
  hook?: string;
  /** Optional — only the manual "package publish" flow has a package to reference. */
  packageId?: string | null;
}

export async function publishToPlatform(
  svc: SupabaseClient,
  args: PublishToPlatformArgs
): Promise<PublishJobResult> {
  const { userId, businessId, platform, postId, caption, hashtags, imageUrl, hook, packageId } =
    args;

  const { data: account } = await svc
    .from('platform_account')
    .select('id, access_token_enc, refresh_token_enc, token_expires_at, handle, meta')
    .eq('user_id', userId)
    .eq('biz', businessId)
    .eq('platform', platform)
    .maybeSingle();

  if (!account?.access_token_enc) {
    return {
      platform,
      status: 'export_only',
      error: 'No connected account — use Export package',
    };
  }

  if (!postId) {
    return {
      platform,
      status: 'export_only',
      error: 'Save the package first so a post id exists for the publish job',
    };
  }

  const { data: job, error } = await svc
    .from('publish_job')
    .insert({
      user_id: userId,
      post_id: postId,
      platform,
      status: 'queued',
      payload: {
        packageId: packageId ?? null,
        caption,
        hashtags,
        imageUrl,
        hook,
        accountId: account.id,
        handle: account.handle,
      },
    })
    .select('id')
    .maybeSingle();

  if (error) {
    return { platform, status: 'export_only', error: error.message };
  }

  // One real adapter: LinkedIn UGC Posts
  if (platform === 'li') {
    const meta = (account.meta ?? {}) as { authorUrn?: string; externalId?: string };
    const authorUrn = meta.authorUrn || meta.externalId || '';
    const fullCaption = [caption, (hashtags || []).join(' ')].filter(Boolean).join('\n\n');

    const result = await publishLinkedInPost({
      accessToken: decryptToken(account.access_token_enc),
      authorUrn,
      caption: fullCaption,
      imageUrl,
    });

    await svc
      .from('publish_job')
      .update({
        status: result.ok ? 'published' : 'failed',
        provider_ref: result.providerRef ?? null,
        error: result.error ?? null,
        completed_at: new Date().toISOString(),
      })
      .eq('id', job?.id);

    if (result.ok) {
      return {
        platform,
        status: 'published',
        id: job?.id,
        providerRef: result.providerRef,
      };
    }
    return {
      platform,
      status: 'failed',
      id: job?.id,
      error: result.error,
    };
  }

  // X (Twitter) API v2 — posts as the authenticated user (OAuth 2.0 tweet.write)
  if (platform === 'x') {
    const fullCaption = [caption, (hashtags || []).join(' ')].filter(Boolean).join('\n\n');

    // X access tokens expire after 2h — refresh just-in-time when needed
    // (scheduled posts via cron virtually always hit this).
    const fresh = await ensureFreshXToken(svc, account);
    if (!fresh.accessToken) {
      const tokenError = fresh.error ?? 'X access token unavailable';
      await svc
        .from('publish_job')
        .update({
          status: 'failed',
          error: tokenError,
          completed_at: new Date().toISOString(),
        })
        .eq('id', job?.id);
      return { platform, status: 'failed', id: job?.id, error: tokenError };
    }

    const result = await publishXPost({
      accessToken: fresh.accessToken,
      text: fullCaption,
      imageUrl,
    });

    // Media upload is best-effort: a dropped image is a non-fatal note on an
    // otherwise-published job, not a failure (the tweet already went out).
    const jobError =
      result.ok && result.mediaAttached === false && result.mediaError
        ? `note: image not attached — ${result.mediaError}`
        : (result.error ?? null);

    await svc
      .from('publish_job')
      .update({
        status: result.ok ? 'published' : 'failed',
        provider_ref: result.providerRef ?? null,
        error: jobError,
        completed_at: new Date().toISOString(),
      })
      .eq('id', job?.id);

    if (result.ok) {
      return { platform, status: 'published', id: job?.id, providerRef: result.providerRef };
    }
    return { platform, status: 'failed', id: job?.id, error: result.error };
  }

  // Other platforms: job queued for future adapters
  return { platform, status: 'queued', id: job?.id };
}
