# Task 10 — Email notifications + Weekly Analytics & Morning Brief rituals

## Status: DONE_WITH_CONCERNS

## What was built

1. **`lib/notify/email.ts`** — gated Resend REST sender via `fetch` (no new
   npm dependency). `hasEmail()` checks `RESEND_API_KEY` + `EMAIL_FROM`.
   `sendEmail()` returns `{ sent:false, skipped:true }` with no network call
   when unconfigured; catches network/API errors and returns `{ sent:false,
   error }` — never throws. Never logs `to`/`html`/`text`.
   Tests: `lib/notify/email.test.ts` (8 tests) — hasEmail gating (each var
   individually unset), skip-without-fetch, success, non-OK response, and
   rejected fetch.

2. **`RitualHandlerContext.userEmail?: string`** added in `lib/rituals/run.ts`;
   `RunEnabledOptions.userEmail?: string` threaded into every handler's ctx
   via `runEnabledRituals`. `app/api/rituals/run/route.ts` now passes
   `userEmail: user.email ?? undefined` on the manual "Run now" path.
   `runRepurposeWinners` untouched (it ignores the new field).

3. **Pure digest builders (TDD-first)**:
   - `lib/rituals/handlers/weeklyAnalytics.ts` — `buildWeeklyDigest(posts, biz,
     now)`: published count over the trailing 7 days, top post by numeric
     `er`, scheduled count over the next 7 days, gap flag when next week has
     fewer than 3 scheduled. `Digest` interface defined here and re-exported
     by morningBrief.ts. 8 tests in `weeklyAnalytics.test.ts`.
   - `lib/rituals/handlers/morningBrief.ts` — `buildMorningBrief(posts, biz,
     now)`: today's scheduled posts, drafts in `approval`, and "stale"
     approvals (`approval` whose scheduled `day` is **more than 2 days** in
     the past relative to `now` — the brief's field, since `SeedPost` has no
     "entered approval" timestamp; verified this reading with the brief
     author's spec text "in 'approval' for > 2 days"). 6 tests in
     `morningBrief.test.ts`.
   Both scope to `biz` or aggregate when `biz === ''`, per `repurposeWinners.ts`
   convention.

4. **Handlers wired into the framework** (`lib/rituals/run.ts`):
   - `runWeeklyAnalytics(ctx)` — resolves the business list like
     `runRepurposeWinners`; noop (`{status:'noop', summary:'Nothing to report
     this week.'}`) when neither the trailing-7-day-published nor the
     next-7-day-scheduled window has anything for the scope; else best-effort
     emails (only when `ctx.userEmail && hasEmail()`) and returns `{status:
     'ok', summary: digest.summaryLine, detail:{emailed}}`.
   - `runMorningBrief(ctx)` — same shape; noop when nothing is scheduled today
     and nothing is in `approval` for the scope.
   - Both registered in `RITUAL_HANDLERS`.
   - `registry.ts`: `weekly-analytics` and `morning-brief` flipped
     `available: false → true`.
   - New tests: `lib/rituals/handlers/digestHandlers.test.ts` (11 tests) —
     mocks `@/lib/db/queries` and `@/lib/notify/email` to verify noop/ok
     branching and the email-gating matrix (no `userEmail`, `hasEmail()`
     false, both true → sent, send failure still returns `status:'ok'`).
   - Updated one pre-existing test in `run.test.ts` ("skips unknown ritual
     types") whose comment/setup assumed `weekly-analytics` was still
     `available:false` — now correctly exercises "unknown type" (no registry
     entry) vs. "available type with no handler passed" separately.

5. **Docs** — appended a "Ritual email notifications (Resend, optional)"
   section to `docs/cron-setup.md` documenting `RESEND_API_KEY` / `EMAIL_FROM`,
   the skip-without-config behavior, and that both rituals are now runnable
   from the Rituals page.

## Verification

- `npm test`: **140/140 passed** (17 test files), including 25 new tests
  across the four new/changed spec files.
- `npm run lint`: **0 errors**, 12 pre-existing warnings (unrelated files:
  `VisualCard.tsx`, `queries.ts`, `studioStore.ts`) — none introduced by this
  change.
- `npx tsc --noEmit -p .`: clean.
- Live dev server check (`npm run dev`, browser): Rituals page correctly
  shows Weekly Analytics and Morning Brief as enabled ("Run now" buttons,
  not "Coming soon"). Clicked "Run now" on both — each returned `POST
  /api/rituals/run → 200 OK` with no server-side error, no console error.
  **However**, this Supabase project has migration `0010_rituals.sql` **not
  applied** — verified directly via the REST API:
  `GET .../rest/v1/ritual_run` and `.../rest/v1/ritual` both return
  `PGRST205 "Could not find the table"`. This is a pre-existing environment
  gap (affects the already-shipped `repurpose-winners` ritual identically,
  not something introduced by this task) and `queries.ts` is explicitly
  designed to tolerate it: `insertRitualRun`/`listRituals` swallow the
  missing-table error and return `null`/`[]`, so the route still answers
  `200 { runs: [] }` instead of crashing. I could not visually confirm a
  System Activity row appearing end-to-end because of this — that part of
  the manual check is therefore inferred from the swallowed-error code path
  plus the `digestHandlers.test.ts` unit coverage, not directly observed.
  I did not run the migration against the live project (out of scope for
  this task, and altering the user's Supabase schema wasn't requested).

## Concerns

- **Migration 0010 not applied** to the connected Supabase project (see
  above) — "Run now" for all three rituals currently no-ops at the
  persistence layer (200 OK, empty `runs`) until someone runs
  `supabase/migrations/0010_rituals.sql`. Not a code defect; flagging so
  it's not mistaken for a regression.
- `STALE_APPROVAL_DAYS` (2) and `GAP_THRESHOLD` (3) are judgment calls not
  pinned down by the brief beyond "fewer than N scheduled" / "> 2 days" —
  documented inline as constants, easy to tune later.
- Working tree also has unrelated pre-existing modifications/untracked files
  from earlier task sessions (e.g. `.superpowers/sdd/task-9-report.md`,
  various `task-*-brief.md`/`review-package.txt`, `progress.md`). None of
  these were touched by this task and none are included in this task's
  commit.

## Commit

See final commit hash reported in the wrapping message. Files committed:
`lib/notify/email.ts`, `lib/notify/email.test.ts`,
`lib/rituals/handlers/weeklyAnalytics.ts`,
`lib/rituals/handlers/weeklyAnalytics.test.ts`,
`lib/rituals/handlers/morningBrief.ts`,
`lib/rituals/handlers/morningBrief.test.ts`,
`lib/rituals/handlers/digestHandlers.test.ts`,
`lib/rituals/run.ts`, `lib/rituals/run.test.ts`, `lib/rituals/registry.ts`,
`app/api/rituals/run/route.ts`, `docs/cron-setup.md`,
`.superpowers/sdd/task-10-report.md`.
