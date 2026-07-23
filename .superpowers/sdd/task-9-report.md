# Task 9 report — Publish-queue cron worker

## Status: DONE

## Files touched
- `lib/publish/execute.ts` (new) — shared `publishToPlatform`
- `lib/publish/schedule.ts` (new) — pure `isPostDue` / `duePosts`
- `lib/publish/schedule.test.ts` (new) — TDD-first tests (7 cases)
- `app/api/publish/route.ts` (refactored) — now calls `publishToPlatform`
- `app/api/cron/publish/route.ts` (new) — `CRON_SECRET`-protected worker
- `vercel.json` (new) — 5-minute cron entry
- `docs/cron-setup.md` (new) — env var, gating, cadence, adapter scope

## 1. Extraction — `lib/publish/execute.ts`

`publishToPlatform(svc, args)` is a byte-for-byte lift of the loop body that
was inline in `app/api/publish/route.ts` (account lookup → `publish_job`
insert → LinkedIn adapter run + job update → return result). One deliberate
addition beyond the brief's illustrative signature: `packageId?: string | null`
on `args`, because the original insert wrote `payload.packageId` and dropping
it would have silently changed what gets persisted for the manual route (not
visible in the JSON response, so tests wouldn't catch it, but it's real data
loss). Everything else matches the brief's signature exactly.

**Order-preservation detail (the highest-risk part):** the original code
checked "no connected account" *before* "no postId" (account-missing wins
when both are true). Since `postId` is typed as a required `string` in the
shared function (cron always has a real post id), the manual route now passes
`body.postId ?? ''` — the function's `if (!postId)` guard treats `''` the
same as `undefined`, so the check-order and messages are unchanged.

**`liveCount` reconstruction:** the original loop incremented `liveCount`
inline for both the LinkedIn-success branch and the "other platforms"
branch. Since that accumulation is now outside the extracted function, the
route reconstructs it from the returned result: `liveCount += 1` when
`result.status === 'published' || result.status === 'queued'` — the same two
statuses that incremented it before. Verified by re-reading the diff line by
line against the original; all response shapes (`jobs`, `mode`, `message`,
`liveCount`-derived branching) are unchanged.

No test harness covers `app/api/publish/route.ts` directly (vitest is scoped
to `lib/**/*.test.ts`), so this was verified by careful manual diffing rather
than a regression suite — flagging that as the main residual risk.

## 2. `lib/publish/schedule.ts` (TDD-first)

Wrote `lib/publish/schedule.test.ts` first (7 cases: due-in-past,
not-due-in-future, all non-scheduled statuses never due, exact-boundary due,
legacy day-of-month (`<=31`) treated as seeded July 2026, `duePosts` filters
a mixed list, `duePosts` returns `[]` when nothing due). Confirmed red
(`Cannot find module './schedule'`), then implemented `isPostDue` /
`duePosts` reusing `parseDateKey` from `lib/posts/dates.ts`, building the
due-instant with `Date.UTC` (not the local-timezone `Date` constructor,
since the app calendar is UTC). All 7 green. `duePosts` is generic over the
input row type (`<T extends Pick<SeedPost, 'day'|'time'|'status'|'id'>>`)
rather than the literal `Pick<...>` array the brief sketched, so the cron
route can filter its full DB row shape (extra columns like `pl`, `caption`)
without a second cast.

## 3. Cron endpoint — `app/api/cron/publish/route.ts`

- `runtime = 'nodejs'` (transitively needs `node:crypto` via `decryptToken`
  inside `publishToPlatform`).
- Gating: `CRON_SECRET` unset → `503 { error: 'unavailable' }`;
  header mismatch → `401`; both `GET` and `POST` exported (Vercel Cron uses
  `GET`).
- `createServiceClient()` (bypasses RLS) queries `post` where
  `status = 'scheduled'`, selecting `id, user_id, biz, pl, day, time, status,
  caption, hashtags, cta, image_url`; filters through `duePosts(rows, new
  Date())`; caps to the first 50 due posts.
- Per due post: skip (leave `scheduled`) if `pl` is null or no
  `platform_account` row exists for `(user_id, biz, pl)` — counted in
  `skipped`. Otherwise call `publishToPlatform`, then mark the post
  `published` (statuses `'published'` or `'queued'`) or `failed`. Each
  iteration is wrapped in `try/catch`; a thrown error counts as `failed` and
  best-effort marks the post `failed` (itself wrapped so a second failure
  can't abort the batch).
- Returns `{ ok: true, processed, published, failed, skipped }` and logs one
  summary line (no post content, no secrets).

**Design call flagged for review:** for non-LinkedIn platforms with a
connected account, `publishToPlatform` only inserts a `queued` `publish_job`
(no real adapter exists yet) — nothing is actually sent to the platform. I
mapped that to `post.status = 'published'` to stay consistent with how the
manual route already treats `'queued'` as a live/success outcome (counts
toward `liveCount`, response `mode: 'live'`). This is pre-existing product
behavior, not something new I introduced, but worth a second look: it means
a scheduled post on a connected-but-adapter-less platform will show as
"published" in the calendar without anything having actually posted
externally.

## 4. `vercel.json`

No pre-existing file — created fresh with the exact `crons` entry from the
brief.

## 5. Docs — `docs/cron-setup.md`

New file (kept separate from `docs/oauth-setup.md` since `CRON_SECRET` is
unrelated to token encryption / OAuth). Covers the env var, the `503`
unavailable state, that Vercel Cron sends the Bearer header automatically,
the 5-minute cadence, and that only platforms with a connected+encrypted
account auto-publish (others stay scheduled).

## Verification

```
npm test   → Test Files 13 passed (13); Tests 107 passed (107)
npm run lint → 0 errors, 12 pre-existing warnings (all in files this task
               did not touch: components/studio/VisualCard.tsx,
               lib/db/queries.ts, lib/store/studioStore.ts)
npx tsc --noEmit -p .  → no output (clean)
```

## Concerns
- The manual `POST /api/publish` route has no automated regression test, so
  the "identical behavior" claim for the refactor rests on manual line-by-line
  diffing rather than a test asserting response shapes before/after.
- The `'queued' → post.status = 'published'` mapping for adapter-less
  platforms (see §3) mirrors existing manual-route semantics but is worth a
  product sanity check now that it also drives an automatic status flip via
  cron instead of only a UI message.
- Not exercised end-to-end against a live Supabase instance (no `CRON_SECRET`
  / DB configured in this environment) — verified via test suite + typecheck
  + lint + manual code reading only.

---

# Task 9 fix report — Review findings addressed

## Status: DONE

## Commit
`7cc2283` — "Fix cron publish worker: don't mark queued posts as published"
(on top of `958920d`, branch `feature/stanley-adoption`)

## Findings fixed

1. **CRITICAL — cron marked `queued` posts as `published`.**
   `app/api/cron/publish/route.ts`: replaced the `ok = status === 'published'
   || status === 'queued'` collapse with a three-way branch:
   - `result.status === 'published'` → `post.status = 'published'`,
     `published += 1`.
   - `result.status === 'queued'` → post left as `scheduled` (no update
     call), counted in a new `queued` summary field — never reported as
     published.
   - anything else (`'failed'`, `'export_only'`) → `post.status = 'failed'`,
     `failed += 1`.
   This directly resolves the concern flagged in the original task-9 report
   (§3 "Design call flagged for review" and the matching Concerns entry):
   adapter-less platforms (e.g. X) no longer flip a post to "published" in
   the calendar when nothing was actually sent externally. Per-post
   `try/catch` and the best-effort failed-status guard in the `catch` block
   are unchanged. Response/log summary now includes `queued` alongside
   `published`/`failed`/`skipped`.

2. **MINOR — unbounded initial query.** Added `.limit(QUERY_LIMIT)`
   (`QUERY_LIMIT = 500`) to the `status = 'scheduled'` select in
   `app/api/cron/publish/route.ts`, so the DB round-trip is bounded
   independent of table growth. Existing `BATCH_CAP = 50` (applied via
   `.slice(0, BATCH_CAP)` after `duePosts()` filtering) is unchanged.

3. **MINOR — non-constant-time secret compare.** `isAuthorized()` now
   buffers both the received header and the expected `Bearer ${secret}`
   string, short-circuits on length mismatch (not secret-dependent — no
   worse a signal than a plain `===` already gave), and otherwise compares
   with `crypto.timingSafeEqual`. Still returns 401 on mismatch, 503 when
   `CRON_SECRET` is unset (unchanged, checked earlier in `handle`). No
   secret value is logged anywhere in the diff.

`lib/publish/execute.ts` and `app/api/publish/route.ts` (manual route) were
not touched — publish semantics there are unchanged, per instructions.

## Verification

```
npm test          → Test Files 13 passed (13); Tests 107 passed (107)
npm run lint      → 0 errors, 12 pre-existing warnings (unrelated files:
                     components/studio/VisualCard.tsx, lib/db/queries.ts,
                     lib/store/studioStore.ts) — unchanged from before this fix
npx tsc --noEmit  → clean, no output
```

## Concerns
- No automated test file exists for `app/api/cron/publish/route.ts` (no
  Supabase test harness in this repo's vitest scope), so the new branch
  logic was verified by test suite (unaffected) + typecheck + lint + manual
  line-by-line review rather than a route-level regression test asserting
  the summary counts.
- Posts on adapter-less platforms will now sit indefinitely in `scheduled`
  and keep matching `duePosts()` on every subsequent cron run (since their
  `day`/`time` stays in the past and their status never advances), causing
  a new `publish_job` row to be inserted each run until a real adapter
  ships or a human intervenes. This is the correct behavior per the fix
  brief (never report queued as published), but worth flagging as a
  product/ops follow-up: consider either a distinct post status (e.g.
  `queued`) or a max-retry/backoff so the job table doesn't accumulate
  duplicate queued rows for the same post.
