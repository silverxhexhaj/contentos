import type { SupabaseClient } from '@supabase/supabase-js';
import { encryptToken } from '@/lib/crypto/tokenCipher';

/**
 * Shared platform-account upsert used by both the manual connect route and the
 * OAuth callback. ALWAYS encrypts the access token at rest via encryptToken()
 * (AES-256-GCM when TOKEN_ENC_KEY is set; `plain:`-marked in dev otherwise).
 *
 * Never log `accessToken` or the stored value.
 */
export interface UpsertPlatformAccountInput {
  userId: string;
  businessId: string;
  platform: string;
  accessToken: string;
  handle?: string | null;
  authorUrn?: string | null;
  /** Extra provider metadata merged into `meta` (e.g. refresh token, externalId). */
  meta?: Record<string, unknown>;
}

export async function upsertPlatformAccount(
  svc: SupabaseClient,
  input: UpsertPlatformAccountInput
) {
  const platform = input.platform.toLowerCase();

  return svc
    .from('platform_account')
    .upsert(
      {
        user_id: input.userId,
        biz: input.businessId,
        platform,
        handle: input.handle || null,
        access_token_enc: encryptToken(input.accessToken.trim()),
        meta: {
          authorUrn: input.authorUrn || null,
          connectedAt: new Date().toISOString(),
          ...(input.meta ?? {}),
        },
      },
      { onConflict: 'user_id,biz,platform' }
    )
    .select('id, platform, handle')
    .single();
}
