import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { createServiceClient } from '@/lib/db/supabase';
import { publishLinkedInPost } from '@/lib/publish/linkedin';
import { decryptToken } from '@/lib/crypto/tokenCipher';

// node:crypto (via decryptToken) — keep off the edge runtime.
export const runtime = 'nodejs';

/**
 * Publish adapter entrypoint.
 * - LinkedIn with connected platform_account → live UGC publish + durable job.
 * - Other platforms / missing credentials → export-only handoff mode.
 */

interface PublishBody {
  businessId: string;
  platforms: string[];
  packageId?: string | null;
  postId?: string | null;
  caption?: string;
  hashtags?: string[];
  imageUrl?: string;
  hook?: string;
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { user } = auth;

  try {
    const body = (await req.json()) as PublishBody;
    if (!body.businessId || !body.platforms?.length) {
      return NextResponse.json({ error: 'failed' }, { status: 400 });
    }

    const svc = createServiceClient();
    const jobs: Array<{
      platform: string;
      status: string;
      id?: string;
      providerRef?: string;
      error?: string;
    }> = [];
    let liveCount = 0;

    const caption = [body.caption, (body.hashtags || []).join(' ')].filter(Boolean).join('\n\n');

    for (const platform of body.platforms) {
      const { data: account } = await svc
        .from('platform_account')
        .select('id, access_token_enc, handle, meta')
        .eq('user_id', user.id)
        .eq('biz', body.businessId)
        .eq('platform', platform)
        .maybeSingle();

      if (!account?.access_token_enc) {
        jobs.push({
          platform,
          status: 'export_only',
          error: 'No connected account — use Export package',
        });
        continue;
      }

      if (!body.postId) {
        jobs.push({
          platform,
          status: 'export_only',
          error: 'Save the package first so a post id exists for the publish job',
        });
        continue;
      }

      const { data: job, error } = await svc
        .from('publish_job')
        .insert({
          user_id: user.id,
          post_id: body.postId,
          platform,
          status: 'queued',
          payload: {
            packageId: body.packageId,
            caption: body.caption,
            hashtags: body.hashtags,
            imageUrl: body.imageUrl,
            hook: body.hook,
            accountId: account.id,
            handle: account.handle,
          },
        })
        .select('id')
        .maybeSingle();

      if (error) {
        jobs.push({ platform, status: 'export_only', error: error.message });
        continue;
      }

      // One real adapter: LinkedIn UGC Posts
      if (platform === 'li') {
        const meta = (account.meta ?? {}) as { authorUrn?: string; externalId?: string };
        const authorUrn = meta.authorUrn || meta.externalId || '';
        const result = await publishLinkedInPost({
          accessToken: decryptToken(account.access_token_enc),
          authorUrn,
          caption,
          imageUrl: body.imageUrl,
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
          liveCount += 1;
          jobs.push({
            platform,
            status: 'published',
            id: job?.id,
            providerRef: result.providerRef,
          });
        } else {
          jobs.push({
            platform,
            status: 'failed',
            id: job?.id,
            error: result.error,
          });
        }
        continue;
      }

      // Other platforms: job queued for future adapters
      liveCount += 1;
      jobs.push({ platform, status: 'queued', id: job?.id });
    }

    if (liveCount === 0) {
      return NextResponse.json({
        ok: true,
        mode: 'export',
        jobs,
        message:
          'No live platform connections yet. Package marked ready — use Export package to hand off captions + images.',
      });
    }

    const published = jobs.filter((j) => j.status === 'published').length;
    return NextResponse.json({
      ok: true,
      mode: 'live',
      jobs,
      message:
        published > 0
          ? `Published ${published} to LinkedIn`
          : `Queued ${liveCount} publish job${liveCount > 1 ? 's' : ''}`,
    });
  } catch (err) {
    console.error('[publish]', err);
    return NextResponse.json({
      ok: true,
      mode: 'export',
      jobs: [],
      message: 'Publishing adapter unavailable — use Export package for handoff.',
    });
  }
}
