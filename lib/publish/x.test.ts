import { afterEach, describe, expect, it, vi } from 'vitest';
import { fitTweet, publishXPost, X_TWEET_LIMIT } from '@/lib/publish/x';

describe('fitTweet', () => {
  it('leaves short text unchanged', () => {
    expect(fitTweet('hello world')).toBe('hello world');
  });

  it('trims to the limit with an ellipsis', () => {
    const long = 'a'.repeat(400);
    const out = fitTweet(long);
    expect(out.length).toBeLessThanOrEqual(X_TWEET_LIMIT);
    expect(out.endsWith('…')).toBe(true);
  });

  it('prefers a word boundary when trimming', () => {
    const words = `${'word '.repeat(80)}`.trim(); // > 280 chars
    const out = fitTweet(words);
    expect(out.length).toBeLessThanOrEqual(X_TWEET_LIMIT);
    expect(out).not.toMatch(/wor…$/); // didn't cut mid-word
  });
});

describe('publishXPost', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the tweet id on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ data: { id: '1750000000000000000' } }), { status: 201 }))
    );
    const res = await publishXPost({ accessToken: 'tok', text: 'hi from ContentOS' });
    expect(res.ok).toBe(true);
    expect(res.providerRef).toBe('1750000000000000000');
  });

  it('surfaces an API error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Unauthorized', { status: 401 }))
    );
    const res = await publishXPost({ accessToken: 'bad', text: 'hi' });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('401');
  });

  it('rejects empty text without calling the API', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const res = await publishXPost({ accessToken: 'tok', text: '   ' });
    expect(res.ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('never throws on network failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      })
    );
    const res = await publishXPost({ accessToken: 'tok', text: 'hi' });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('network down');
  });
});
