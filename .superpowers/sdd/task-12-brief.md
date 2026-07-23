# Task 12 — Persist generated images server-side (fix storage RLS/session failures)

Generated images currently save to Supabase Storage from the **browser** (`persistGeneratedImage` in
`lib/store/studioStore.ts` → `uploadMediaFile(createBrowserClient(), ...)`). The `media` bucket's RLS
insert policy requires the object path's first folder to equal `auth.uid()`. When the browser client's
session is stale/desynced, `auth.uid()` doesn't resolve and the upload fails with
`StorageApiError: new row violates row-level security policy` — the image is generated but never saved,
so it can't attach to a post. Fix: move the persistence to the **server route**, where the request-scoped
Supabase client is reliably authenticated as the user (`requireUser()`), so `auth.uid()` always matches.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before editing the route (`AGENTS.md`).
   `generate-image` already runs server-side with `requireUser()`.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Do not change the manual Media Library upload path (`app/(app)/media/page.tsx` → `uploadMediaFile`) —
   it works; leave it. Only the generated-image path moves server-side.

## Requirements

### 1. Server-side upload helper — `lib/db/queries.ts`
Add a byte-based sibling to `uploadMediaFile` (which takes a `File`; server has base64/bytes):
```ts
export async function uploadMediaBytes(
  client: SupabaseClient, bytes: Uint8Array, contentType: string, userId: string, mediaId: string
): Promise<{ storagePath: string; url: string }>;
```
Same behavior as `uploadMediaFile` but path derives the extension from `contentType` (e.g. `image/png`
→ `png`, fallback `bin`), path = `${userId}/${mediaId}.${ext}`, `client.storage.from('media').upload(...)`
with `{ upsert: true, contentType, cacheControl: '3600' }`, then `getPublicUrl`. (You may refactor
`uploadMediaFile` to delegate to it — keep its signature/behavior identical if you do.)

### 2. Persist the primary image in the route — `app/api/ai/generate-image/route.ts`
After `generateBrandImage(...)` succeeds and before returning:
- Build bytes from `result.primary.base64` (`Buffer.from(base64, 'base64')`).
- `const mediaId = 'img' + Date.now();` (server-generated id).
- Upload with `uploadMediaBytes(supabase, bytes, result.primary.mimeType, user.id, mediaId)` — use the
  **request-scoped `supabase`** client from `requireUser()` (NOT the service client), so RLS binds to the user.
- Insert the media table row via the existing `upsertMedia(supabase, media, user.id, { mime, sizeBytes })`
  where `media` is a `SeedMedia` `{ id: mediaId, biz: body.businessId ?? '', kind: 'AI', title: 'AI image — <brand>', tag: 'generated', url, storagePath }`.
- Wrap this persistence in its own try/catch: if it fails, **still return the image** (base64) so preview
  works — just without `url`/`storagePath` (log a warning, no secrets). Never fail the generation because
  of a storage hiccup.
- Extend the JSON response (and `GenerateImageResponse` in `lib/ai/types.ts`) with optional
  `mediaId?: string; url?: string; storagePath?: string;`.

### 3. Client uses the server-persisted URL — `lib/store/studioStore.ts` (`persistGeneratedImage`)
- If the response has `url` (server persisted): do **not** call `uploadMediaFile` and do **not** call
  `addMedia` (which re-inserts to the DB). Instead add the returned media to the **local store only**
  (see #4) and update studio state exactly as today (`imgUrl` when `imgGen`, and `variants[].imageUrl`).
- If `url` is absent (older path / persistence failed server-side): keep the current client-side
  `uploadMediaFile` + `addMedia` fallback so nothing regresses.
- Keep the `imgPersisting` flag handling and the existing toast-on-failure.

### 4. Local-only media insert — `lib/store/mediaStore.ts`
Add `addLocal: (media: SeedMedia) => void` that prepends to `media` state **without** any DB write
(the server already inserted the row). Add it to the `MediaState` type. `persistGeneratedImage` calls
`useMediaStore.getState().addLocal(media)` for the server-persisted case.

## Verification
- `npm test` + `npm run lint` green; typecheck clean.
- Since the real fix is observable in the running app, if you can: note that generating an image now
  returns a `url` from the server and the image appears in the Media Library without a browser-side
  storage call. (A full live check needs a logged-in session; describe what you verified.)

## Report
Write full report to `.superpowers/sdd/task-12-report.md` (server-persist flow, the no-double-insert
handling, fallback behavior, test/lint output). Return only: status, commit hash(es), one-line test
summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
