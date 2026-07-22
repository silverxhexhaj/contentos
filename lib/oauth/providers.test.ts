import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ENV_KEYS = [
  'X_CLIENT_ID',
  'X_CLIENT_SECRET',
  'LINKEDIN_CLIENT_ID',
  'LINKEDIN_CLIENT_SECRET',
  'OAUTH_REDIRECT_BASE',
] as const;

describe('oauth/providers', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of ENV_KEYS) saved[k] = process.env[k];
    vi.resetModules();
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    vi.resetModules();
  });

  function configureAll() {
    process.env.X_CLIENT_ID = 'x-client-123';
    process.env.X_CLIENT_SECRET = 'x-secret';
    process.env.LINKEDIN_CLIENT_ID = 'li-client-456';
    process.env.LINKEDIN_CLIENT_SECRET = 'li-secret';
    process.env.OAUTH_REDIRECT_BASE = 'https://app.example.com';
  }

  it('oauthConfigured is true for linkedin when all vars set', async () => {
    configureAll();
    const { oauthConfigured } = await import('./providers');
    expect(oauthConfigured('linkedin')).toBe(true);
    expect(oauthConfigured('x')).toBe(true);
  });

  it('oauthConfigured is false when a var is missing', async () => {
    configureAll();
    delete process.env.LINKEDIN_CLIENT_SECRET;
    const { oauthConfigured } = await import('./providers');
    expect(oauthConfigured('linkedin')).toBe(false);
    // x is unaffected
    expect(oauthConfigured('x')).toBe(true);
  });

  it('oauthConfigured is false when redirect base is missing', async () => {
    configureAll();
    delete process.env.OAUTH_REDIRECT_BASE;
    const { oauthConfigured } = await import('./providers');
    expect(oauthConfigured('x')).toBe(false);
    expect(oauthConfigured('linkedin')).toBe(false);
  });

  it('redirectUri uses OAUTH_REDIRECT_BASE and provider path', async () => {
    configureAll();
    const { redirectUri } = await import('./providers');
    expect(redirectUri('x')).toBe('https://app.example.com/api/oauth/x/callback');
    expect(redirectUri('linkedin')).toBe(
      'https://app.example.com/api/oauth/linkedin/callback'
    );
  });

  it('buildAuthorizeUrl (linkedin) contains client id, redirect_uri, scopes, state', async () => {
    configureAll();
    const { buildAuthorizeUrl } = await import('./providers');
    const url = new URL(buildAuthorizeUrl('linkedin', 'state-abc'));
    expect(url.origin + url.pathname).toBe('https://www.linkedin.com/oauth/v2/authorization');
    expect(url.searchParams.get('client_id')).toBe('li-client-456');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'https://app.example.com/api/oauth/linkedin/callback'
    );
    expect(url.searchParams.get('state')).toBe('state-abc');
    expect(url.searchParams.get('response_type')).toBe('code');
    const scope = url.searchParams.get('scope') ?? '';
    expect(scope).toContain('w_member_social');
    expect(scope).toContain('openid');
    expect(scope).toContain('profile');
  });

  it('buildAuthorizeUrl (x) contains client id, redirect_uri, scopes, state, S256 PKCE', async () => {
    configureAll();
    const { buildAuthorizeUrl, generateCodeVerifier, codeChallengeS256 } =
      await import('./providers');
    const verifier = generateCodeVerifier();
    const challenge = codeChallengeS256(verifier);
    const url = new URL(buildAuthorizeUrl('x', 'state-xyz', challenge));
    expect(url.origin + url.pathname).toBe('https://twitter.com/i/oauth2/authorize');
    expect(url.searchParams.get('client_id')).toBe('x-client-123');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'https://app.example.com/api/oauth/x/callback'
    );
    expect(url.searchParams.get('state')).toBe('state-xyz');
    const scope = url.searchParams.get('scope') ?? '';
    expect(scope).toContain('tweet.write');
    expect(scope).toContain('offline.access');
    // X uses PKCE with S256 (not plain).
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    // The challenge must be the S256 hash, NOT the raw state or verifier.
    expect(url.searchParams.get('code_challenge')).toBe(challenge);
    expect(url.searchParams.get('code_challenge')).not.toBe('state-xyz');
    expect(url.searchParams.get('code_challenge')).not.toBe(verifier);
  });

  it('buildAuthorizeUrl (x) throws without a code_challenge', async () => {
    configureAll();
    const { buildAuthorizeUrl } = await import('./providers');
    expect(() => buildAuthorizeUrl('x', 'state-xyz')).toThrow();
  });

  it('generateCodeVerifier returns a URL-safe 43-128 char string', async () => {
    const { generateCodeVerifier } = await import('./providers');
    const v = generateCodeVerifier();
    expect(v).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(v.length).toBeGreaterThanOrEqual(43);
    expect(v.length).toBeLessThanOrEqual(128);
    expect(generateCodeVerifier()).not.toBe(v);
  });

  it('codeChallengeS256 matches base64url(sha256(verifier))', async () => {
    const { createHash } = await import('node:crypto');
    const { codeChallengeS256 } = await import('./providers');
    // Known RFC 7636 Appendix B verifier → challenge vector.
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    const expected = createHash('sha256').update(verifier).digest('base64url');
    expect(codeChallengeS256(verifier)).toBe(expected);
    // RFC 7636 documents this exact challenge for the vector above.
    expect(codeChallengeS256(verifier)).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    );
  });

  it('tokenEndpoint returns the provider token URLs', async () => {
    const { tokenEndpoint } = await import('./providers');
    expect(tokenEndpoint('x')).toBe('https://api.twitter.com/2/oauth2/token');
    expect(tokenEndpoint('linkedin')).toBe(
      'https://www.linkedin.com/oauth/v2/accessToken'
    );
  });

  it('generateState returns distinct URL-safe strings', async () => {
    const { generateState } = await import('./providers');
    const a = generateState();
    const b = generateState();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a.length).toBeGreaterThanOrEqual(16);
  });
});
