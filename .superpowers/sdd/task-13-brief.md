# Task 13 — X (Twitter) image publishing

The X adapter (`lib/publish/x.ts`) is text-only. Add image support: upload the post's image to X and
attach it to the tweet. Because posting media via OAuth 2.0 needs the **`media.write`** scope (not in
our current scopes), also add that scope — which means the user must **reconnect X** to get a token
that can upload media. Everything must **degrade gracefully**: if media upload fails for any reason
(missing scope, tier limit, network), the tweet still posts as text-only rather than failing.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before touching routes (`AGENTS.md`).
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's code files (not `.superpowers/`).
4. Never log tokens. Media upload failures must never throw out of the adapter.

## Context / current state
- `lib/oauth/providers.ts` → `PROVIDERS.x.scopes = ['tweet.write','tweet.read','users.read','offline.access']`.
- `lib/publish/x.ts` → `publishXPost({ accessToken, text })` posts `{ text }` to `https://api.twitter.com/2/tweets`.
- `lib/publish/execute.ts` → the `platform === 'x'` branch calls `publishXPost({ accessToken, text: fullCaption })`
  and already has `imageUrl` available in scope (currently unused for X).

## Requirements

### 1. Add the media scope — `lib/oauth/providers.ts`
Add `'media.write'` to `PROVIDERS.x.scopes`. (Leave LinkedIn unchanged.)
Update `docs/oauth-setup.md`: note that image posting to X requires the `media.write` scope, so users
who connected before this change must **disconnect and reconnect X** to obtain a media-capable token.

### 2. X media upload — `lib/publish/x.ts`
```ts
export interface XMediaResult { mediaId?: string; error?: string; }
/** Fetch the image at `imageUrl` and upload it to X, returning a media id. Never throws. */
export async function uploadXMedia(accessToken: string, imageUrl: string): Promise<XMediaResult>;
```
Implementation (defensive — the endpoint/response shape has varied, so parse multiple shapes and fall
back cleanly):
- `fetch(imageUrl)` → get the bytes (`arrayBuffer`) and content-type. If the fetch fails or the body is
  empty, return `{ error }`.
- Upload to X's media endpoint `https://api.x.com/2/media/upload` as `multipart/form-data` with a
  `media` file part (use `FormData` + `Blob`) and `media_category=tweet_image`, `Authorization: Bearer <token>`.
  Do NOT set Content-Type manually (let fetch set the multipart boundary).
- On non-2xx: return `{ error: 'X media ' + status + ':' + trimmedBody }` (trimmed to ~200 chars, no secrets).
- On success: parse the media id defensively from any of `json.data?.id`, `json.id`, `json.media_id_string`,
  `String(json.media_id)`. Return `{ mediaId }` (or `{ error: 'no_media_id' }` if none found).

### 3. Attach media in `publishXPost` — `lib/publish/x.ts`
Extend the input: `publishXPost({ accessToken, text, imageUrl? })`.
- If `imageUrl` is provided: call `uploadXMedia(accessToken, imageUrl)`.
  - On success (`mediaId`): POST the tweet with body `{ text, media: { media_ids: [mediaId] } }`.
  - On media failure: **do not fail** — post text-only (`{ text }`) and set a non-fatal note. Return
    `{ ok: true, providerRef, mediaAttached: false, mediaError }` so the caller can see the media was dropped.
- If no `imageUrl`: unchanged text-only behavior.
- Extend `XPublishResult` with optional `mediaAttached?: boolean; mediaError?: string;`.
- Keep `fitTweet` behavior. (With media attached, an empty `text` is allowed by X, but our callers
  always pass a caption, so keep the empty-text guard only for the no-media case — i.e. if `imageUrl`
  is present, allow empty text.)

### 4. Wire it — `lib/publish/execute.ts`
In the `platform === 'x'` branch, pass `imageUrl` through: `publishXPost({ accessToken, text: fullCaption, imageUrl })`.
When `result.mediaAttached === false && result.mediaError`, still record the job `published` (the tweet
went out) but include the media error in the job's `error` column as a **non-fatal note** (e.g. prefix
`note: image not attached — <mediaError>`) so it's visible without marking the post failed. (Only set
`status: 'failed'` when the whole tweet failed, as today.)

### 5. Tests — `lib/publish/x.test.ts` (extend)
Mock `fetch` (it's used for both the image fetch, the media upload, and the tweet POST — switch on the
URL/method):
- `uploadXMedia` returns a mediaId on a successful upload (mock the media endpoint returning
  `{ data: { id: '123' } }`); returns `{ error }` on a non-2xx.
- `publishXPost` with `imageUrl` + successful media upload → the tweet POST body includes
  `media.media_ids: ['123']` and result `mediaAttached: true`.
- `publishXPost` with `imageUrl` but media upload fails → still posts text-only, `ok: true`,
  `mediaAttached: false`, `mediaError` set.
- Existing text-only tests still pass.

## Notes
- You cannot exercise the live X endpoint (needs the user's reconnected token + credits) — implement
  defensively and rely on the mocked tests + typecheck. State this in the report.
- Flag prominently in the report that **the user must reconnect X** (disconnect + Connect X again) to
  get a token with `media.write` before image posting can work.

## Report
Write full report to `.superpowers/sdd/task-13-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns (incl. the reconnect requirement). Commit message ends with
`Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
