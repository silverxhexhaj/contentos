import type { SupabaseClient } from '@supabase/supabase-js';
import { decryptToken, encryptToken } from '@/lib/crypto/tokenCipher';
import { clientId, clientSecret, tokenEndpoint } from '@/lib/oauth/providers';

/**
 * Just-in-time OAuth token refresh for the publish path.
 *
 * X (Twitter) access tokens expire after 2 hours, so any publish that runs
 * later than that (scheduled posts via cron, or simply a manual publish a
 * while after connecting) needs the refresh token. X rotates refresh tokens:
 * every refresh returns a NEW refresh token and invalidates the old one, so
 * the rotated pair must be persisted immediately.
 *
 * Server-only (node:crypto via tokenCipher + providers).
 */

/** Refresh when the token expires within this window (clock skew + call time). */
const EXPIRY_SKEW_MS = 5 * 60 * 1000;

export interface PlatformTokenRow {
  id: string;
  access_token_enc: string;
  refresh_token_enc?: string | null;
  token_expires_at?: string | null;
}

export interface FreshTokenResult {
  accessToken?: string;
  /** Set when no usable token could be produced (expired + refresh failed). */
  error?: string;
}

interface RefreshResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

/**
 * Return a usable access token for an X platform_account row, refreshing and
 * persisting the rotated token pair when the stored one is expired/near-expiry.
 * Never throws — failures resolve to `{ error }` so the publish job can record
 * an actionable message instead of a raw 401.
 */
export async function ensureFreshXToken(
  svc: SupabaseClient,
  account: PlatformTokenRow
): Promise<FreshTokenResult> {
  const expiresAt = account.token_expires_at ? Date.parse(account.token_expires_at) : null;
  const isExpired = expiresAt !== null && expiresAt - EXPIRY_SKEW_MS <= Date.now();

  // No expiry recorded (legacy rows) or still fresh — use the stored token.
  // Legacy rows can't be refreshed anyway (no refresh token was persisted).
  if (!isExpired) {
    return { accessToken: decryptToken(account.access_token_enc) };
  }

  if (!account.refresh_token_enc) {
    return {
      error:
        'X access token expired and no refresh token is stored — reconnect the X account in Businesses',
    };
  }

  const id = clientId('x');
  const secret = clientSecret('x');
  if (!id || !secret) {
    return { error: 'X OAuth env vars missing — cannot refresh the access token' };
  }

  try {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: decryptToken(account.refresh_token_enc),
      client_id: id,
    });

    const res = await fetch(tokenEndpoint('x'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        // X confidential clients authenticate the token endpoint with Basic auth.
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      },
      body: body.toString(),
    });

    const json = (await res.json().catch(() => null)) as RefreshResponse | null;

    if (!res.ok || !json?.access_token) {
      const detail = json?.error_description || json?.error || `HTTP ${res.status}`;
      return {
        error: `X token refresh failed (${detail}) — reconnect the X account in Businesses`,
      };
    }

    // Persist the rotated pair before using it: if the tweet call below were to
    // crash, the old refresh token is already invalid — losing the new one
    // would strand the account until a manual reconnect.
    const { error: updateErr } = await svc
      .from('platform_account')
      .update({
        access_token_enc: encryptToken(json.access_token),
        refresh_token_enc: json.refresh_token
          ? encryptToken(json.refresh_token)
          : account.refresh_token_enc,
        token_expires_at: json.expires_in
          ? new Date(Date.now() + json.expires_in * 1000).toISOString()
          : null,
      })
      .eq('id', account.id);

    if (updateErr) {
      // Still return the fresh token — the publish can proceed; only the
      // persisted copy is stale (next run will refresh again or fail loudly).
      console.warn('[oauth refresh] failed to persist rotated X tokens', updateErr.message);
    }

    return { accessToken: json.access_token };
  } catch (err) {
    return {
      error: `X token refresh failed (${err instanceof Error ? err.message : 'network error'})`,
    };
  }
}
