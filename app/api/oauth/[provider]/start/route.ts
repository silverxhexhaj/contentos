import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import {
  buildAuthorizeUrl,
  codeChallengeS256,
  configHint,
  generateCodeVerifier,
  generateState,
  isOAuthProvider,
  oauthConfigured,
  usesPkce,
} from '@/lib/oauth/providers';

// Uses node:crypto (via generateState) — keep off the edge runtime.
export const runtime = 'nodejs';

const STATE_MAX_AGE = 60 * 10; // 10 minutes

/**
 * GET /api/oauth/:provider/start?businessId=...
 * Begins the OAuth handshake for X / LinkedIn. Gated behind env config: returns
 * `{ error: 'unavailable' }` when the provider's client id/secret/redirect base
 * are not set, so the app runs fine in this secret-less environment.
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

  const businessId = new URL(req.url).searchParams.get('businessId');
  if (!businessId) {
    return NextResponse.json({ error: 'businessId required' }, { status: 400 });
  }

  const state = generateState();

  const cookieOpts = {
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: STATE_MAX_AGE,
  };

  // PKCE (X): mint an independent secret verifier, keep it in its own httpOnly
  // cookie, and send only the S256 challenge in the authorize URL. `state`
  // remains a pure CSRF token.
  let codeChallenge: string | undefined;
  let codeVerifier: string | undefined;
  if (usesPkce(provider)) {
    codeVerifier = generateCodeVerifier();
    codeChallenge = codeChallengeS256(codeVerifier);
  }

  const res = NextResponse.redirect(
    buildAuthorizeUrl(provider, state, codeChallenge)
  );

  res.cookies.set(`oauth_state_${provider}`, state, cookieOpts);
  res.cookies.set(`oauth_biz_${provider}`, businessId, cookieOpts);
  if (codeVerifier) {
    res.cookies.set(`oauth_pkce_${provider}`, codeVerifier, cookieOpts);
  }

  return res;
}
