import { afterEach, describe, expect, it, vi } from 'vitest';
import { fitTweet, publishXPost, uploadXMedia, X_TWEET_LIMIT } from '@/lib/publish/x';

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

describe('uploadXMedia', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns a mediaId on a successful upload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === 'https://example.com/img.png') {
          return new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { 'content-type': 'image/png' },
          });
        }
        if (url === 'https://api.x.com/2/media/upload') {
          return new Response(JSON.stringify({ data: { id: '123' } }), { status: 200 });
        }
        throw new Error(`unexpected fetch: ${url}`);
      })
    );
    const res = await uploadXMedia('tok', 'https://example.com/img.png');
    expect(res.mediaId).toBe('123');
    expect(res.error).toBeUndefined();
  });

  it('returns an error on a non-2xx media upload response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === 'https://example.com/img.png') {
          return new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { 'content-type': 'image/png' },
          });
        }
        if (url === 'https://api.x.com/2/media/upload') {
          return new Response('tier limit exceeded', { status: 403 });
        }
        throw new Error(`unexpected fetch: ${url}`);
      })
    );
    const res = await uploadXMedia('tok', 'https://example.com/img.png');
    expect(res.mediaId).toBeUndefined();
    expect(res.error).toContain('403');
  });

  it('returns an error when the image fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not found', { status: 404 }))
    );
    const res = await uploadXMedia('tok', 'https://example.com/missing.png');
    expect(res.mediaId).toBeUndefined();
    expect(res.error).toBeTruthy();
  });

  it('never throws on network failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      })
    );
    const res = await uploadXMedia('tok', 'https://example.com/img.png');
    expect(res.mediaId).toBeUndefined();
    expect(res.error).toContain('network down');
  });
});

describe('publishXPost with imageUrl', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('attaches media_ids to the tweet on successful media upload', async () => {
    let tweetBody: unknown;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === 'https://example.com/img.png') {
          return new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { 'content-type': 'image/png' },
          });
        }
        if (url === 'https://api.x.com/2/media/upload') {
          return new Response(JSON.stringify({ data: { id: '123' } }), { status: 200 });
        }
        if (url === 'https://api.twitter.com/2/tweets') {
          tweetBody = JSON.parse(init?.body as string);
          return new Response(JSON.stringify({ data: { id: 'tweet1' } }), { status: 201 });
        }
        throw new Error(`unexpected fetch: ${url}`);
      })
    );
    const res = await publishXPost({
      accessToken: 'tok',
      text: 'check this out',
      imageUrl: 'https://example.com/img.png',
    });
    expect(res.ok).toBe(true);
    expect(res.mediaAttached).toBe(true);
    expect(res.mediaError).toBeUndefined();
    expect(tweetBody).toMatchObject({ media: { media_ids: ['123'] } });
  });

  it('degrades gracefully to text-only when media upload fails', async () => {
    let tweetBody: unknown;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === 'https://example.com/img.png') {
          return new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { 'content-type': 'image/png' },
          });
        }
        if (url === 'https://api.x.com/2/media/upload') {
          return new Response('missing scope', { status: 403 });
        }
        if (url === 'https://api.twitter.com/2/tweets') {
          tweetBody = JSON.parse(init?.body as string);
          return new Response(JSON.stringify({ data: { id: 'tweet2' } }), { status: 201 });
        }
        throw new Error(`unexpected fetch: ${url}`);
      })
    );
    const res = await publishXPost({
      accessToken: 'tok',
      text: 'check this out',
      imageUrl: 'https://example.com/img.png',
    });
    expect(res.ok).toBe(true);
    expect(res.providerRef).toBe('tweet2');
    expect(res.mediaAttached).toBe(false);
    expect(res.mediaError).toBeTruthy();
    expect(tweetBody).toMatchObject({ text: 'check this out' });
    expect((tweetBody as { media?: unknown }).media).toBeUndefined();
  });
});
