/**
 * X (Twitter) API v2 publishing adapter.
 * Posts as the authenticated user via OAuth 2.0 user-context access token
 * (scope `tweet.write`). Unlike LinkedIn, /2/tweets posts as the token's owner,
 * so no author id/URN is needed.
 *
 * Image posting uploads the post image to X's media endpoint (scope
 * `media.write`) and attaches the resulting media id to the tweet. Media
 * upload is defensive and never throws: on any failure the tweet still posts
 * as text-only (see `publishXPost`).
 */

/** X standard tweet text limit. */
export const X_TWEET_LIMIT = 280;

export interface XPublishInput {
  accessToken: string;
  text: string;
  /** Optional image to attach. Upload failures degrade gracefully to text-only. */
  imageUrl?: string;
}

export interface XPublishResult {
  ok: boolean;
  /** Published tweet id. */
  providerRef?: string;
  error?: string;
  /** Whether the image was successfully attached to the tweet (only meaningful when `imageUrl` was supplied). */
  mediaAttached?: boolean;
  /** Non-fatal note describing why media upload failed, when `mediaAttached` is false. */
  mediaError?: string;
}

export interface XMediaResult {
  mediaId?: string;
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

/**
 * Fetch the image at `imageUrl` and upload it to X's media endpoint, returning
 * a media id. Defensive: the media endpoint's response shape has varied across
 * X API revisions, so several shapes are tried. Never throws — all failure
 * paths resolve to `{ error }`.
 */
export async function uploadXMedia(accessToken: string, imageUrl: string): Promise<XMediaResult> {
  let bytes: ArrayBuffer;
  let contentType: string;

  try {
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) {
      return { error: `Image fetch ${imgRes.status}` };
    }
    bytes = await imgRes.arrayBuffer();
    if (!bytes || bytes.byteLength === 0) {
      return { error: 'Image fetch returned an empty body' };
    }
    contentType = imgRes.headers.get('content-type') || 'application/octet-stream';
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Image fetch failed' };
  }

  try {
    const form = new FormData();
    form.append('media', new Blob([bytes], { type: contentType }));
    form.append('media_category', 'tweet_image');

    const res = await fetch('https://api.x.com/2/media/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        // Do not set Content-Type — fetch derives the multipart boundary from FormData.
      },
      body: form,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { error: `X media ${res.status}: ${errText.slice(0, 200)}` };
    }

    const json = (await res.json().catch(() => null)) as
      | {
          data?: { id?: string };
          id?: string;
          media_id_string?: string;
          media_id?: string | number;
        }
      | null;

    const mediaId =
      json?.data?.id ?? json?.id ?? json?.media_id_string ?? (json?.media_id !== undefined ? String(json.media_id) : undefined);

    if (!mediaId) {
      return { error: 'no_media_id' };
    }
    return { mediaId };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'X media upload failed' };
  }
}

export async function publishXPost(input: XPublishInput): Promise<XPublishResult> {
  const text = fitTweet(input.text);
  if (!text && !input.imageUrl) {
    return { ok: false, error: 'Tweet text is empty' };
  }
  if (!input.accessToken) {
    return { ok: false, error: 'X account missing access token' };
  }

  let mediaId: string | undefined;
  let mediaAttached: boolean | undefined;
  let mediaError: string | undefined;

  if (input.imageUrl) {
    const media = await uploadXMedia(input.accessToken, input.imageUrl);
    if (media.mediaId) {
      mediaId = media.mediaId;
      mediaAttached = true;
    } else {
      mediaAttached = false;
      mediaError = media.error || 'Media upload failed';
    }
  }

  try {
    const body: { text: string; media?: { media_ids: string[] } } = { text };
    if (mediaId) {
      body.media = { media_ids: [mediaId] };
    }

    const res = await fetch('https://api.twitter.com/2/tweets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        error: `X API ${res.status}: ${errText.slice(0, 400)}`,
      };
    }

    const json = (await res.json().catch(() => null)) as { data?: { id?: string } } | null;
    return {
      ok: true,
      providerRef: json?.data?.id,
      ...(input.imageUrl ? { mediaAttached, mediaError } : {}),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'X publish failed',
    };
  }
}
