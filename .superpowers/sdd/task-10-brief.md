# Task 10 — Email notifications + Weekly Analytics & Morning Brief rituals

Turn the two "Coming soon" rituals into real ones and add the app's first notification channel
(email via Resend, gated). Each ritual always produces value in-app (a `ritual_run` row with a summary
that shows in the System Activity log) and additionally emails the user when email is configured.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before touching the route (`AGENTS.md`).
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Never log email addresses or message bodies. Email must **degrade gracefully** (no key → skipped, never throws).
5. Build on the existing ritual framework from `lib/rituals/*` — read `run.ts` (the `RitualHandlerContext`
   / `RitualResult` / `RITUAL_HANDLERS` shapes), `registry.ts`, `queries.ts`, and
   `handlers/repurposeWinners.ts` before writing. Follow those patterns; do not invent new ones.

## Requirements

### 1. Email sender (gated) — `lib/notify/email.ts`
```ts
export function hasEmail(): boolean;   // RESEND_API_KEY && EMAIL_FROM both set
export async function sendEmail(args: { to: string; subject: string; html: string; text?: string }):
  Promise<{ sent: boolean; skipped?: boolean; error?: string }>;
```
Use the Resend REST API via `fetch` (`POST https://api.resend.com/emails`, `Authorization: Bearer
${RESEND_API_KEY}`, JSON `{ from: EMAIL_FROM, to, subject, html, text }`) — **do not add an npm
dependency**. When `!hasEmail()` → return `{ sent: false, skipped: true }` (no network, no throw). On
network/API error → return `{ sent: false, error }` (caught; never throw). Don't log `to`/`html`.
Test `lib/notify/email.test.ts`: `hasEmail()` false when a var is unset; `sendEmail` returns
`{sent:false, skipped:true}` when unconfigured (no fetch attempted — you can assert by not setting the
envs). (A live send is out of scope.)

### 2. Thread a recipient through the ritual context
- Extend `RitualHandlerContext` (in `lib/rituals/run.ts`) with `userEmail?: string`.
- Extend `runEnabledRituals`'s `opts` with `userEmail?: string` and pass it into each handler's ctx.
- In `app/api/rituals/run/route.ts`, pass `userEmail: auth.user.email ?? undefined` when calling
  `runEnabledRituals` (the manual "Run now" path). (Cron-triggered rituals can resolve email later;
  not required here.) Existing `runRepurposeWinners` ignores `userEmail` — leave it unchanged.

### 3. Pure digest builders (TDD-first)
`lib/rituals/handlers/weeklyAnalytics.ts`:
```ts
import type { SeedPost } from '@/lib/seed/types';
export interface Digest { subject: string; summaryLine: string; html: string; text: string; }
/** Summarize the last 7 days ending at `now` for the given biz (or all when ''):
 *  count published, name the top post by numeric `er`, count scheduled in the NEXT 7 days,
 *  and flag if next week has gaps (fewer than N scheduled). */
export function buildWeeklyDigest(posts: SeedPost[], biz: string, now: Date): Digest;
```
`lib/rituals/handlers/morningBrief.ts`:
```ts
/** Today's scheduled posts, drafts awaiting review (status 'approval'), and stale approvals
 *  (in 'approval' for > 2 days). */
export function buildMorningBrief(posts: SeedPost[], biz: string, now: Date): Digest;
```
Use `lib/posts/dates.ts` helpers for the UTC day math (posts use `YYYYMMDD` `day` + `HH:MM` `time`).
`summaryLine` is the one-liner stored on the `ritual_run` (shows in System Activity). `html`/`text`
are the email bodies. Tests (`*.test.ts` for each): correct counts for a crafted post set, top-post
selection by `er`, empty-week → a sensible "nothing published" summary, gap detection.

### 4. Handlers — wire into the framework
In `lib/rituals/run.ts` add:
- `runWeeklyAnalytics(ctx)`: resolve biz list like `runRepurposeWinners` (ctx.biz or all businesses),
  load posts (`getPosts(supabase)` → `postRowToApp`), `buildWeeklyDigest(...)`. If nothing published
  and nothing upcoming → `{status:'noop', summary:'Nothing to report this week.', detail:{}}`. Else best-effort
  `sendEmail({ to: ctx.userEmail, ... })` **only when `ctx.userEmail` and `hasEmail()`**; return
  `{status:'ok', summary: digest.summaryLine, detail:{ emailed: <bool> }}`.
- `runMorningBrief(ctx)`: same shape using `buildMorningBrief`.
Register both in `RITUAL_HANDLERS`. In `registry.ts`, flip `weekly-analytics` and `morning-brief`
`available: false → true`.

### 5. Docs — append to `docs/cron-setup.md` (or `docs/oauth-setup.md`)
Document `RESEND_API_KEY` + `EMAIL_FROM`, that email is skipped (rituals still log in-app) until set,
and that Weekly Analytics / Morning Brief are now runnable from the Rituals page ("Run now").

## Notes
- The in-app `ritual_run` summary is the guaranteed output; email is the bonus. A user with no Resend
  key still gets working rituals (visible in System Activity).
- Verify: `npm test` green; if possible, hit "Run now" on the two rituals in the dev server and confirm
  they log activity without an email key. Describe what you saw.

## Report
Write full report to `.superpowers/sdd/task-10-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
