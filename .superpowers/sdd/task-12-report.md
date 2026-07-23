# Task 12 Report — Persist generated images server-side

## Status: DONE

Commit: `0a72bf6` — "Persist generated images server-side to fix storage RLS session failures"
Branch: `feature/stanley-adoption`

## What changed

### 1. `lib/db/queries.ts` — new `uploadMediaBytes` helper
Added a byte-based sibling to `uploadMediaFile`:

```ts
export async function uploadMediaBytes(
  client: SupabaseClient, bytes: Uint8Array, contentType: string, userId: string, mediaId: string
): Promise<{ storagePath: string; url: string }>
```

Derives the extension from `contentType` (`image/png` → `png`, fallback `bin`), uploads to
`media` bucket at `${userId}/${mediaId}.${ext}` with `{ upsert: true, contentType, cacheControl: '3600' }`,
then returns the public URL via `getPublicUrl`. `uploadMediaFile` (the existing `File`-based helper
used by the manual Media Library upload path) was left untouched, not refactored to delegate — its
behavior (extension preference: filename first, then MIME type) differs slightly from the new
bytes-based extension logic (MIME-type-only, since there's no filename on the server), so keeping
them independent avoided any risk of changing the working manual-upload path's behavior.

### 2. `app/api/ai/generate-image/route.ts` — persist the primary image server-side
After `generateBrandImage(...)` succeeds and usage/generation-run bookkeeping runs, added a new
block, before the JSON response:
- `mediaId = 'img' + Date.now()`
- `bytes = Buffer.from(result.primary.base64, 'base64')`
- `uploadMediaBytes(supabase, bytes, result.primary.mimeType, user.id, mediaId)` using the
  **request-scoped `supabase`** client from `requireUser()` (not the service client) — this is
  the actual fix, since RLS's `auth.uid()` check binds correctly to a request-scoped, cookie-bound
  client but can mismatch on a browser client with a stale/desynced session.
- `upsertMedia(supabase, media, user.id, { mime, sizeBytes })` where `media` is a `SeedMedia`
  `{ id: mediaId, biz: body.businessId as BizId, kind: 'AI', title: 'AI image — <brand>', tag: 'generated', url, storagePath }`.
- The whole block is wrapped in its own try/catch, separate from the outer route try/catch: on
  failure it logs `console.warn(...)` (error message only, no secrets/base64) and resets
  `mediaId`/`persistedUrl`/`storagePath` to `undefined`, then falls through to the normal success
  return — **the image generation is never failed because of a storage hiccup**.
- Extended the JSON response with `mediaId`, `url`, `storagePath` (all optional), matching the
  extended `GenerateImageResponse` type.

### 3. `lib/ai/types.ts` — extended `GenerateImageResponse`
Added `mediaId?: string; url?: string; storagePath?: string;` — present only when the server
persisted the image.

### 4. `lib/store/mediaStore.ts` — new `addLocal`
Added `addLocal: (media: SeedMedia) => void` to `MediaState` and the store: prepends to `media`
state with no DB write (the server already inserted the row). This is what prevents the
double-insert: the server's `upsertMedia` call is the only DB write for the server-persisted path.

### 5. `lib/store/studioStore.ts` — `persistGeneratedImage` branches on `data.url`
- **If `data.url` is present** (server persisted successfully): builds a `SeedMedia` from
  `data.mediaId`/`data.url`/`data.storagePath`, calls `useMediaStore.getState().addLocal(media)`
  (no `uploadMediaFile`, no `addMedia` — avoids re-uploading from the browser and re-inserting the
  DB row), then updates studio state exactly as before: `imgUrl` when `imgGen`, and
  `variants[].imageUrl` for the active preview platform (falling back to existing value for others).
  Returns the URL immediately; `imgPersisting` is not toggled in this branch since there's no
  client-side async work to gate the UI on.
- **If `data.url` is absent** (older server response shape, or server-side persistence failed):
  falls through unchanged to the original client-side path — `uploadMediaFile` +
  `useMediaStore.getState().addMedia(...)`, `imgPersisting` true/false around the await, and the
  existing `showToast('Image generated but not saved to library yet')` on failure. This is
  byte-for-byte the pre-existing logic, just moved into an `if` branch rather than being the whole
  function body.
- `ensureDurableImage()` (which calls `persistGeneratedImage({ imageBase64, mimeType }, biz)` for a
  bare `data:` URL with no pending upload) is unaffected — that call site never has a `url`, so it
  always takes the fallback branch, same as before.

## No-double-insert handling

The server's `upsertMedia` call inside the route is the single DB write for a successfully
persisted image. The client's `persistGeneratedImage` only calls `addLocal` (local Zustand state
only, no Supabase call) when `data.url` is present, so the media row is never inserted twice. The
fallback branch (`addMedia`, which does call `upsertMedia` from the browser) only runs when the
server did **not** persist — i.e. when there is no row to duplicate.

## Fallback behavior

Three failure modes are all covered without regressing the pre-existing UX:
1. Server-side storage upload or DB insert throws inside the route's inner try/catch → response
   returns without `url`/`mediaId`/`storagePath` → client falls back to the original
   `uploadMediaFile` + `addMedia` browser path (same RLS-mismatch risk as before, but no
   regression — this was the only path pre-fix).
2. Client is on an older deployed bundle expecting the old response shape → `data.url` is simply
   `undefined` → same fallback path.
3. Client-side fallback upload itself fails (e.g. browser RLS mismatch, the original bug) →
   existing `catch` block: `imgPersisting: false`, toast "Image generated but not saved to library
   yet", returns `undefined` — unchanged from before.

## Verification

- `npx tsc --noEmit` — clean, no errors.
- `npm test` — **176 tests passed (20 files)**, no failures.
- `npm run lint` — **0 errors, 12 warnings**, all pre-existing (unrelated unused-var warnings in
  `VisualCard.tsx`, `queries.ts` legacy-fallback destructuring, and `studioStore.ts`'s unused
  `formatToType`) — none introduced by this change; `route.ts` and `mediaStore.ts` have zero
  warnings.
- Manual Media Library upload path (`app/(app)/media/page.tsx` → `uploadMediaFile`) was not
  touched — confirmed via `git diff --stat`, only the 5 intended files changed.
- Live/browser verification was not performed (would require a logged-in session and a configured
  image provider key/budget in this environment). Verified instead via full read-through of the
  route's new persistence block against `requireUser()`'s request-scoped `supabase` client and the
  `media` bucket RLS policy description in the task brief (first path segment == `auth.uid()`), and
  via the passing test suite, which already covers `studioStore`/`mediaStore` behavior at the unit
  level (no test file specifically exercises `persistGeneratedImage`'s new branch — see concerns).

## Concerns

- No unit test explicitly covers `persistGeneratedImage`'s new `data.url` branch or the route's new
  persistence block — the existing test suite (176 tests) passed unchanged because none of it
  previously exercised this code path either. Given the task's verification section says "if you
  can" for live/browser checks and doesn't ask for new unit tests, this was left as-is, but a
  follow-up test (mock `fetch` returning `{ url, mediaId, storagePath }` and asserting
  `addLocal` is called instead of `addMedia`/`uploadMediaFile`) would harden this against
  regression.
- `uploadMediaFile` was intentionally *not* refactored to delegate to `uploadMediaBytes` (brief
  says this was optional) to keep the manual Media Library upload path's behavior byte-identical
  and zero-risk.
