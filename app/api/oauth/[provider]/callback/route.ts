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

    // Clear the one-time cookies regardless of outcome.
    const clearCookies = (res: NextResponse) => {
      res.cookies.delete(`oauth_state_${provider}`);
      res.cookies.delete(`oauth_biz_${provider}`);
      return res;
    };

    if (!code || !returnedState || !savedState || returnedState !== savedState) {
      return clearCookies(errorRedirect);
    }
    if (!businessId) {
      return clearCookies(errorRedirect);
    }

    const token = await exchangeCode(provider, code, savedState);
    if (!token.access_token) {
      return clearCookies(errorRedirect);
    }

    const authorUrn =
      provider === 'linkedin'
        ? await fetchLinkedInAuthorUrn(token.access_token)
        : null;

    const svc = createServiceClient();
    const { error } = await upsertPlatformAccount(svc, {
      userId: auth.user.id,
      businessId,
      platform: PLATFORM_ID[provider],
      accessToken: token.access_token,
      authorUrn,
      meta: {
        oauth: true,
        provider,
        expiresIn: token.expires_in ?? null,
        // Refresh token is also encrypted-at-rest if we ever store it separately;
        // for now the access token is the credential we publish with.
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
  verifier: string
): Promise<TokenResponse> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri(provider),
    client_id: clientId(provider) ?? '',
    client_secret: clientSecret(provider) ?? '',
  });

  if (usesPkce(provider)) {
    // `plain` PKCE: verifier == the state we issued at /start.
    body.set('code_verifier', verifier);
  }

  const res = await fetch(tokenEndpoint(provider), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    return { error: `token_endpoint_${res.status}` };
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
