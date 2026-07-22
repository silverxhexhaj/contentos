/**
 * X (Twitter) API v2 publishing adapter.
 * Posts as the authenticated user via OAuth 2.0 user-context access token
 * (scope `tweet.write`). Unlike LinkedIn, /2/tweets posts as the token's owner,
 * so no author id/URN is needed.
 *
 * Note: image upload (v1.1 media/upload) is not wired yet — text-only posts.
 */

/** X standard tweet text limit. */
export const X_TWEET_LIMIT = 280;

export interface XPublishInput {
  accessToken: string;
  text: string;
}

export interface XPublishResult {
  ok: boolean;
  /** Published tweet id. */
  providerRef?: string;
  error?: string;
}

/** Trim to the tweet limit on a word boundary where possible, adding an ellipsis. */
export function fitTweet(text: string, limit: number = X_TWEET_LIMIT): string {
  const t = text.trim();
  if (t.length <= limit) return t;
  const slice = t.slice(0, limit - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace > limit * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${base.trimEnd()}…`;
}

export async function publishXPost(input: XPublishInput): Promise<XPublishResult> {
  const text = fitTweet(input.text);
  if (!text) {
    return { ok: false, error: 'Tweet text is empty' };
  }
  if (!input.accessToken) {
    return { ok: false, error: 'X account missing access token' };
  }

  try {
    const res = await fetch('https://api.twitter.com/2/tweets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        error: `X API ${res.status}: ${errText.slice(0, 400)}`,
      };
    }

    const json = (await res.json().catch(() => null)) as { data?: { id?: string } } | null;
    return { ok: true, providerRef: json?.data?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'X publish failed',
    };
  }
}
