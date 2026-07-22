# Task 9 — Publish-queue cron worker (scheduled posts actually publish)

Today scheduling only sets a post's status/day/time — nothing auto-publishes at the scheduled time.
The `publish_job` table exists but nothing drains it on a timer. Add a **secret-protected cron
endpoint** that finds scheduled posts whose time has arrived and publishes them through the existing
LinkedIn adapter, plus a `vercel.json` cron entry. Extract the per-platform publish logic so the
manual POST route and the cron worker share one code path.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` for the route-handler signature before
   writing the cron route (`AGENTS.md`). Set `runtime = 'nodejs'` (uses `decryptToken` → `node:crypto`).
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.

## Requirements

### 1. Extract shared publish logic — `lib/publish/execute.ts`
The per-platform loop body in `app/api/publish/route.ts` (lines ~52–146: look up `platform_account`,
insert a `publish_job`, run the LinkedIn adapter with `decryptToken`, update the job, return a result)
must become a reusable function:
```ts
import type { SupabaseClient } from '@supabase/supabase-js';
export interface PublishJobResult { platform: string; status: string; id?: string; providerRef?: string; error?: string; }
export async function publishToPlatform(svc: SupabaseClient, args: {
  userId: string; businessId: string; platform: string; postId: string;
  caption?: string; hashtags?: string[]; imageUrl?: string; hook?: string;
}): Promise<PublishJobResult>;
```
Then **refactor `app/api/publish/route.ts` to call `publishToPlatform` inside its loop** — its external
behavior (response shapes, `liveCount`, export/live messages, no-account/no-postId handling) MUST stay
identical. This is the highest-risk part: keep it byte-equivalent in behavior. Note the refactor in
your report.

### 2. Pure "is this post due" logic (TDD-first) — `lib/publish/schedule.ts`
Post `day` is `YYYYMMDD` (legacy rows may be day-of-month ≤31 → treated as the seed month; reuse the
helpers in `lib/posts/dates.ts` — `parseDateKey` etc.). `time` is `"HH:MM"` (UTC — the app calendar is
UTC). 
```ts
import type { SeedPost } from '@/lib/seed/types';
/** True when a scheduled post's UTC day+time is at or before `now`. */
export function isPostDue(post: Pick<SeedPost,'day'|'time'|'status'>, now: Date): boolean;
/** Filter a list to scheduled posts that are due at `now`. */
export function duePosts(posts: Array<Pick<SeedPost,'day'|'time'|'status'|'id'>>, now: Date): typeof posts;
```
`isPostDue`: only `status === 'scheduled'`; build the post's UTC Date from day+time; due when `<= now`.
Test `lib/publish/schedule.test.ts`: due when scheduled in the past; not due in the future; non-scheduled
statuses never due; boundary (exactly now) is due; `duePosts` filters correctly.

### 3. Cron endpoint — `app/api/cron/publish/route.ts` (Node runtime, NOT a user route)
- **Auth by shared secret, not a session:** require `Authorization: Bearer <CRON_SECRET>` (env
  `CRON_SECRET`). If `CRON_SECRET` is unset → `NextResponse.json({ error: 'unavailable' }, { status: 503 })`.
  If the header doesn't match → `401`. (Vercel Cron sends this header automatically when `CRON_SECRET`
  is set.) Accept both `GET` and `POST` (Vercel cron uses GET).
- Use `createServiceClient()` (bypasses RLS — it scans all users' due posts).
- Query `post` rows with `status = 'scheduled'`, then filter with `duePosts(rows, new Date())`. (Select
  the columns you need incl. `user_id`, `biz`, `pl`, `day`, `time`, `caption`, `hashtags`, `cta`, `image_url`.)
- For each due post: if a `platform_account` exists for `(user_id, biz, pl)`, call
  `publishToPlatform(...)` and then update the `post` status to `'published'` on success or `'failed'`
  on error. If no connected account, **skip** it (leave it scheduled — do not fail-loop). Guard the
  whole thing so one bad post doesn't abort the batch (try/catch per post).
- Return `{ ok: true, processed, published, failed, skipped }`.
- Cap the batch (e.g. first 50 due posts) to bound a run; `console.log` a one-line summary (no secrets).

### 4. Cron config — `vercel.json`
Add (or create) a `crons` entry running `/api/cron/publish` every 5 minutes:
```json
{ "crons": [ { "path": "/api/cron/publish", "schedule": "*/5 * * * *" } ] }
```
If `vercel.json` already exists, merge rather than overwrite.

### 5. Docs — append to `docs/oauth-setup.md` (or a new `docs/cron-setup.md`)
Note the `CRON_SECRET` env var, that Vercel Cron sends it as a Bearer header, and that until it's set
the endpoint returns `unavailable`. Mention the 5-minute cadence and that only posts on platforms with
a connected+encrypted account auto-publish (others stay scheduled for manual handoff).

## Report
Write full report to `.superpowers/sdd/task-9-report.md` (the extraction, proof the POST route behavior
is unchanged, gating, test/lint output). Return only: status, commit hash(es), one-line test summary,
concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
