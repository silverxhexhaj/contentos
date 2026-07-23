import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireUser } from '@/lib/auth/requireUser';
import { createServiceClient } from '@/lib/db/supabase';
import { upsertPlatformAccount } from '@/lib/platform/upsertPlatformAccount';
import {
  isOAuthProvider,
  oauthConfigured,
  redirectUri,
  tokenEndpoint,
  usesPkce,
  clientId,
  clientSecret,
  configHint,
  type OAuthProvider,
} from '@/lib/oauth/providers';

// Uses node:crypto (via upsertPlatformAccount → encryptToken) — Node runtime only.
export const runtime = 'nodejs';

/** Map OAuth provider → internal platform id used across the app. */
const PLATFORM_ID: Record<OAuthProvider, string> = {
  linkedin: 'li',
  x: 'x',
};

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
}

/**
 * GET /api/oauth/:provider/callback?code=...&state=...
 * Completes the OAuth handshake: verifies state, exchanges the code for a token,
 * and persists an encrypted platform_account via the shared upsert helper.
 *
 * NOTE: the live handshake cannot be exercised in this environment (no real
 * client secrets). The code is written to be correct and typecheck-clean; when
 * secrets are configured it performs a standard authorization_code exchange.
 */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ provider: string }> }
) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { provider } = await ctx.params;
  if (!isOAuthProvider(provider)) {
    return NextResponse.json({ error: 'Unknown provider' }, { status: 404 });
  }

  if (!oauthConfigured(provider)) {
    return NextResponse.json(
      { error: 'unavailable', hint: configHint(provider) },
      { status: 503 }
    );
  }

  const errorRedirect = NextResponse.redirect(
    new URL('/businesses?connect=error', req.url)
  );

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const returnedState = url.searchParams.get('state');

    const jar = await cookies();
    const savedState = jar.get(`oauth_state_${provider}`)?.value;
    const businessId = jar.get(`oauth_biz_${provider}`)?.value;
    // PKCE (X): the independent secret verifier lives in its own cookie.
    const codeVerifier = jar.get(`oauth_pkce_${provider}`)?.value;

    // Clear the one-time cookies regardless of outcome.
    const clearCookies = (res: NextResponse) => {
      res.cookies.delete(`oauth_state_${provider}`);
      res.cookies.delete(`oauth_biz_${provider}`);
      res.cookies.delete(`oauth_pkce_${provider}`);
      return res;
    };
    // Diagnostic (no secrets): names the branch that aborted the connect.
    const fail = (reason: string) => {
      console.warn('[oauth callback]', provider, 'aborted:', reason);
      return clearCookies(errorRedirect);
    };

    if (!code) return fail('no_code');
    if (!returnedState) return fail('no_returned_state');
    if (!savedState) return fail('no_saved_state_cookie');
    if (returnedState !== savedState) return fail('state_mismatch');
    if (!businessId) return fail('no_business_cookie');
    // PKCE providers must have their verifier cookie present.
    if (usesPkce(provider) && !codeVerifier) return fail('no_pkce_verifier_cookie');

    const svc = createServiceClient();

    // Verify the business belongs to the authenticated user before writing.
    const { data: ownedBiz, error: bizErr } = await svc
      .from('business')
      .select('slug')
      .eq('user_id', auth.user.id)
      .eq('slug', businessId)
      .maybeSingle();
    if (bizErr) return fail(`biz_lookup_error:${bizErr.code ?? 'unknown'}`);
    if (!ownedBiz) return fail(`business_not_owned:${businessId}`);

    const token = await exchangeCode(provider, code, codeVerifier);
    if (!token.access_token) {
      return fail(`token_exchange:${token.error ?? 'no_access_token'}`);
    }

    const authorUrn =
      provider === 'linkedin'
        ? await fetchLinkedInAuthorUrn(token.access_token)
        : null;

    const { error } = await upsertPlatformAccount(svc, {
      userId: auth.user.id,
      businessId,
      platform: PLATFORM_ID[provider],
      accessToken: token.access_token,
      // Persist the refresh token (encrypted) + absolute expiry so the publish
      // path can refresh just-in-time. X access tokens expire after 2 hours —
      // without this, every publish after that window fails with 401.
      refreshToken: token.refresh_token ?? null,
      expiresInSeconds: token.expires_in ?? null,
      authorUrn,
      meta: {
        oauth: true,
        provider,
        expiresIn: token.expires_in ?? null,
        hasRefreshToken: Boolean(token.refresh_token),
      },
    });

    if (error) {
      return clearCookies(errorRedirect);
    }

    return clearCookies(
      NextResponse.redirect(new URL('/businesses?connect=ok', req.url))
    );
  } catch (err) {
    // Never log token/secret material — only a generic marker.
    console.error('[oauth callback]', provider, err instanceof Error ? err.message : 'failed');
    return errorRedirect;
  }
}

async function exchangeCode(
  provider: OAuthProvider,
  code: string,
  verifier: string | undefined
): Promise<TokenResponse> {
  const id = clientId(provider) ?? '';
  const secret = clientSecret(provider) ?? '';

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri(provider),
    client_id: id,
  });

  if (usesPkce(provider) && verifier) {
    // S256 PKCE: send the independent secret verifier from the pkce cookie.
    body.set('code_verifier', verifier);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
  };

  if (provider === 'x') {
    // X (Twitter) confidential clients MUST authenticate the token endpoint with
    // HTTP Basic auth (client_id:client_secret) — not client_secret in the body.
    headers.Authorization = `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`;
  } else {
    // LinkedIn uses client_secret_post (credentials in the body).
    body.set('client_secret', secret);
  }

  const res = await fetch(tokenEndpoint(provider), {
    method: 'POST',
    headers,
    body: body.toString(),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    // No secrets in the response body — safe to surface a trimmed hint for diagnostics.
    return { error: `token_endpoint_${res.status}:${detail.slice(0, 200)}` };
  }
  return (await res.json()) as TokenResponse;
}

/** Best-effort: resolve the LinkedIn member URN via the OpenID userinfo endpoint. */
async function fetchLinkedInAuthorUrn(accessToken: string): Promise<string | null> {
  try {
    const res = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const info = (await res.json()) as { sub?: string };
    return info.sub ? `urn:li:person:${info.sub}` : null;
  } catch {
    return null;
  }
}
