import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ensureFreshXToken } from '@/lib/oauth/refreshAccessToken';

/**
 * ensureFreshXToken unit tests. TOKEN_ENC_KEY is unset in the test env, so
 * tokens round-trip via the `plain:` cipher format.
 */

function mockSvc() {
  const update = vi.fn().mockReturnValue({
    eq: vi.fn().mockResolvedValue({ error: null }),
  });
  const from = vi.fn().mockReturnValue({ update });
  return { svc: { from } as unknown as SupabaseClient, from, update };
}

const FUTURE = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const PAST = new Date(Date.now() - 60 * 1000).toISOString();

describe('ensureFreshXToken', () => {
  beforeEach(() => {
    process.env.X_CLIENT_ID = 'cid';
    process.env.X_CLIENT_SECRET = 'csecret';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.X_CLIENT_ID;
    delete process.env.X_CLIENT_SECRET;
  });

  it('returns the stored token when not expired', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { svc } = mockSvc();

    const res = await ensureFreshXToken(svc, {
      id: 'acc1',
      access_token_enc: 'plain:stored-token',
      refresh_token_enc: 'plain:refresh-token',
      token_expires_at: FUTURE,
    });

    expect(res.accessToken).toBe('stored-token');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns the stored token for legacy rows without an expiry', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { svc } = mockSvc();

    const res = await ensureFreshXToken(svc, {
      id: 'acc1',
      access_token_enc: 'plain:legacy-token',
      refresh_token_enc: null,
      token_expires_at: null,
    });

    expect(res.accessToken).toBe('legacy-token');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refreshes an expired token and persists the rotated pair', async () => {
    let tokenBody: URLSearchParams | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        expect(url).toBe('https://api.twitter.com/2/oauth2/token');
        tokenBody = new URLSearchParams(init?.body as string);
        return new Response(
          JSON.stringify({
            access_token: 'new-access',
            refresh_token: 'new-refresh',
            expires_in: 7200,
          }),
          { status: 200 }
        );
      })
    );
    const { svc, from, update } = mockSvc();

    const res = await ensureFreshXToken(svc, {
      id: 'acc1',
      access_token_enc: 'plain:old-access',
      refresh_token_enc: 'plain:old-refresh',
      token_expires_at: PAST,
    });

    expect(res.accessToken).toBe('new-access');
    expect(tokenBody?.get('grant_type')).toBe('refresh_token');
    expect(tokenBody?.get('refresh_token')).toBe('old-refresh');
    expect(from).toHaveBeenCalledWith('platform_account');
    const persisted = update.mock.calls[0][0] as Record<string, string>;
    expect(persisted.access_token_enc).toBe('plain:new-access');
    expect(persisted.refresh_token_enc).toBe('plain:new-refresh');
    expect(Date.parse(persisted.token_expires_at)).toBeGreaterThan(Date.now());
  });

  it('errors actionably when expired with no refresh token stored', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { svc } = mockSvc();

    const res = await ensureFreshXToken(svc, {
      id: 'acc1',
      access_token_enc: 'plain:old-access',
      refresh_token_enc: null,
      token_expires_at: PAST,
    });

    expect(res.accessToken).toBeUndefined();
    expect(res.error).toContain('reconnect');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('surfaces a refresh rejection without throwing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 })
      )
    );
    const { svc } = mockSvc();

    const res = await ensureFreshXToken(svc, {
      id: 'acc1',
      access_token_enc: 'plain:old-access',
      refresh_token_enc: 'plain:old-refresh',
      token_expires_at: PAST,
    });

    expect(res.accessToken).toBeUndefined();
    expect(res.error).toContain('invalid_grant');
  });

  it('never throws on network failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      })
    );
    const { svc } = mockSvc();

    const res = await ensureFreshXToken(svc, {
      id: 'acc1',
      access_token_enc: 'plain:old-access',
      refresh_token_enc: 'plain:old-refresh',
      token_expires_at: PAST,
    });

    expect(res.accessToken).toBeUndefined();
    expect(res.error).toContain('network down');
  });
});
