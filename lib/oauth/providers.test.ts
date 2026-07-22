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

  it('buildAuthorizeUrl (x) contains client id, redirect_uri, scopes, state, PKCE', async () => {
    configureAll();
    const { buildAuthorizeUrl } = await import('./providers');
    const url = new URL(buildAuthorizeUrl('x', 'state-xyz'));
    expect(url.origin + url.pathname).toBe('https://twitter.com/i/oauth2/authorize');
    expect(url.searchParams.get('client_id')).toBe('x-client-123');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'https://app.example.com/api/oauth/x/callback'
    );
    expect(url.searchParams.get('state')).toBe('state-xyz');
    const scope = url.searchParams.get('scope') ?? '';
    expect(scope).toContain('tweet.write');
    expect(scope).toContain('offline.access');
    // X uses PKCE; challenge params must be present.
    expect(url.searchParams.get('code_challenge')).toBeTruthy();
    expect(url.searchParams.get('code_challenge_method')).toBe('plain');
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
