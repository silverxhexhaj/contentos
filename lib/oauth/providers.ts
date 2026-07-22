import { createHash, randomBytes } from 'node:crypto';

/**
 * OAuth provider config + pure URL builders for X and LinkedIn.
 *
 * Everything here is pure/config: it reads env vars but performs no network I/O,
 * so the URL-building logic is unit-testable without live secrets. Live handshake
 * (token exchange) happens in the route handlers.
 *
 * Env vars:
 *   X_CLIENT_ID / X_CLIENT_SECRET
 *   LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET
 *   OAUTH_REDIRECT_BASE  (e.g. https://app.example.com)
 */

export type OAuthProvider = 'x' | 'linkedin';

interface ProviderSpec {
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecretEnv: string;
  /** X requires PKCE. */
  pkce: boolean;
}

const PROVIDERS: Record<OAuthProvider, ProviderSpec> = {
  x: {
    authorizeUrl: 'https://twitter.com/i/oauth2/authorize',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
    scopes: ['tweet.write', 'tweet.read', 'users.read', 'offline.access', 'media.write'],
    clientIdEnv: 'X_CLIENT_ID',
    clientSecretEnv: 'X_CLIENT_SECRET',
    pkce: true,
  },
  linkedin: {
    authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    scopes: ['w_member_social', 'openid', 'profile'],
    clientIdEnv: 'LINKEDIN_CLIENT_ID',
    clientSecretEnv: 'LINKEDIN_CLIENT_SECRET',
    pkce: false,
  },
};

export function isOAuthProvider(p: string): p is OAuthProvider {
  return p === 'x' || p === 'linkedin';
}

function redirectBase(): string | undefined {
  return process.env.OAUTH_REDIRECT_BASE?.trim() || undefined;
}

export function clientId(p: OAuthProvider): string | undefined {
  return process.env[PROVIDERS[p].clientIdEnv]?.trim() || undefined;
}

export function clientSecret(p: OAuthProvider): string | undefined {
  return process.env[PROVIDERS[p].clientSecretEnv]?.trim() || undefined;
}

export function oauthConfigured(p: OAuthProvider): boolean {
  return Boolean(clientId(p) && clientSecret(p) && redirectBase());
}

/** Human-readable hint listing the env vars needed to configure a provider. */
export function configHint(p: OAuthProvider): string {
  const spec = PROVIDERS[p];
  return `Set ${spec.clientIdEnv}, ${spec.clientSecretEnv} and OAUTH_REDIRECT_BASE to enable ${p} OAuth.`;
}

export function redirectUri(p: OAuthProvider): string {
  const base = redirectBase() ?? '';
  return `${base}/api/oauth/${p}/callback`;
}

export function tokenEndpoint(p: OAuthProvider): string {
  return PROVIDERS[p].tokenUrl;
}

export function scopesFor(p: OAuthProvider): string[] {
  return PROVIDERS[p].scopes;
}

export function usesPkce(p: OAuthProvider): boolean {
  return PROVIDERS[p].pkce;
}

/** Random, URL-safe opaque state string used purely for CSRF protection. */
export function generateState(): string {
  return randomBytes(24).toString('base64url');
}

/**
 * Generate an independent PKCE `code_verifier`: a high-entropy, URL-safe string
 * (RFC 7636 requires 43-128 chars from the unreserved set). 32 random bytes →
 * 43 base64url chars, comfortably within range. This is a secret held only in a
 * server-side httpOnly cookie; it is never placed in the authorize URL.
 */
export function generateCodeVerifier(): string {
  return randomBytes(32).toString('base64url');
}

/** PKCE S256 challenge: base64url(sha256(code_verifier)). */
export function codeChallengeS256(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

/**
 * Build the provider authorize URL. `state` is a pure CSRF token. For X (PKCE)
 * the caller must supply the S256 `codeChallenge` derived from an independent,
 * secret `code_verifier` (see {@link generateCodeVerifier}); only the challenge
 * — never the verifier — is placed in the URL.
 */
export function buildAuthorizeUrl(
  p: OAuthProvider,
  state: string,
  codeChallenge?: string
): string {
  const spec = PROVIDERS[p];
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId(p) ?? '',
    redirect_uri: redirectUri(p),
    scope: spec.scopes.join(' '),
    state,
  });

  if (spec.pkce) {
    if (!codeChallenge) {
      throw new Error(`buildAuthorizeUrl: ${p} requires a PKCE code_challenge`);
    }
    // S256: send the hashed challenge; the raw verifier stays server-side.
    params.set('code_challenge', codeChallenge);
    params.set('code_challenge_method', 'S256');
  }

  return `${spec.authorizeUrl}?${params.toString()}`;
}
