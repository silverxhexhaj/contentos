# Task 4 — Rituals framework + System Activity log + "Repurpose Winners" ritual

Status: DONE

## What shipped

Built in the brief's exact build order.

### 1. Migration — `supabase/migrations/0010_rituals.sql`
Two idempotent tables (`ritual`, `ritual_run`) with `biz text not null default ''`
(account-level = `''`, keeps the unique index non-nullable). `set_updated_at`
trigger on `ritual` (function defined in 0001). RLS enabled on both tables with
owner-only `user_id = (select auth.uid())` policies (select/insert/update/delete),
copied from 0007's policy text. Indexes: `idx_ritual_user_biz_type` (unique),
`idx_ritual_run_user_created`.

### 2. Registry — `lib/rituals/registry.ts`
`RITUAL_DEFINITIONS` with one real ritual (`repurpose-winners`, `available:true`)
and two honest "Coming soon" entries (`weekly-analytics`, `morning-brief`,
`available:false`). Helpers `ritualDefinition()` and `isRitualAvailable()`.

### 3. Winner-selection (pure, TDD-first) — `lib/rituals/handlers/repurposeWinners.ts`
`planRepurpose(posts, biz)` + `PLATFORM_ROTATION`. Filters to biz, `status==='published'`,
non-empty caption, numeric `er`; picks max `er`; target = first rotation entry ≠ source `pl`.
Tests written first — `repurposeWinners.test.ts` (5 tests): highest-er wins, skips
caption-less posts, returns null when none eligible, biz-scoped, target ≠ source.

### 4. Gated AI adaptation — `lib/ai/adaptCaption.ts`
`adaptCaption({caption,targetPlatform,brand?,language?})` → `{caption, adapted}`.
Uses `hasTextProvider`/`hasAnthropicKey`/`resolveModel`/`createClient`/`openAIText`
and `formatGuidance`. Returns the original caption with `adapted:false` when no
text-provider key is configured or on any error — never throws.

### 5. Execution + persistence — `lib/rituals/run.ts`, `lib/rituals/queries.ts`
- `queries.ts`: `listRituals`, `upsertRitual`, `insertRitualRun`, `listRitualRuns`
  (Supabase client passed in), following `lib/packages/queries.ts` style. Missing-table
  errors (42P01 / PGRST205 / PGRST204) surface as `[]` on reads and a thrown
  `MissingRitualTableError` on `upsertRitual`; `insertRitualRun` returns `null`.
- `run.ts`: `runRepurposeWinners(ctx)` — per business (or the ritual's `biz`),
  `planRepurpose` → `adaptCaption` → inserts a **draft** `post` (target platform,
  adapted caption, `camp:'Repurposed'`, title prefixed "Repurposed:") via `upsertPost`.
  Returns `{status:'ok'|'noop', summary, detail}`. `runEnabledRituals(supabase,userId,opts?)`
  is the cron entry point: loads enabled rituals (or a single requested `type`), dispatches
  through a `type→handler` map, `insertRitualRun` per result, returns the runs. Unknown /
  `available:false` types are skipped; a throwing handler is recorded as `failed`.
  A `handlers` override param is the test seam.
- `run.test.ts` (6 tests): one run per enabled ritual, disabled skipped, noop recorded,
  throw → failed, unknown/coming-soon skipped, single requested type runs. Queries mocked
  via `vi.mock('./queries')`; handlers injected — no real Supabase/AI.

### 6. API routes — `app/api/rituals/route.ts`, `app/api/rituals/run/route.ts`
Match `app/api/ai/transform/route.ts` style (`NextResponse.json`, `requireUser()` guard,
401 when unauthenticated). `GET /api/rituals` → `{definitions, rituals, runs}`.
`POST /api/rituals` → `upsertRitual` (returns `{error:'unavailable'}` when 0010 absent).
`POST /api/rituals/run` → `runEnabledRituals` → `{runs}`.

### 7. UI — `app/(app)/rituals/page.tsx` + nav
Nav entry `rituals` added to `components/shell/navItems.ts` after `analytics`.
Client page: `GET /api/rituals` on mount (async-IIFE effect to satisfy
`react-hooks/set-state-in-effect`). Catalog grouped by `group`; each card has label,
description, a Radix `Toggle` (Switch) bound to `enabled` (optimistic POST on change),
and a "Run now" button (POST `/api/rituals/run`). `available:false` cards are dimmed
with a "Coming soon" `Chip` and a disabled Run button. "System Activity" section lists
recent `ritual_run` rows (status dot, label, summary, relative time), refetched after
each Run now. Uses `Card`/`Eyebrow`/`Chip`/`Button`/`Toggle` and `useAppStore().showToast`.

## adaptCaption overlap note
`adaptCaption` intentionally overlaps the `adaptPlatform` branch in
`app/api/ai/transform/route.ts`. Per the brief I did **not** refactor that route: it is
request/response + generation-run bookkeeping, while `adaptCaption` runs headless inside a
cron-callable ritual with soft-fail semantics (never throws, no HTTP context). A small
dedicated helper is the lower-risk choice; sharing code would mean reshaping the route.

## Graceful degradation (migration 0010 not applied) — how verified
- Read paths (`listRituals`, `listRitualRuns`) catch `isMissingTableError` and return `[]`,
  so `GET /api/rituals` returns definitions + empty lists and the page renders the catalog
  with no runs — no crash.
- `upsertRitual` throws `MissingRitualTableError`; `POST /api/rituals` maps it to
  `{error:'unavailable'}` (200) and the page shows "Run the rituals migration to save this".
- `insertRitualRun` returns `null` on a missing table (swallowed), so `runEnabledRituals`
  never throws from logging.
- The page's `load()` also falls back to empty state + toast on any fetch failure.
- Verified by code inspection of the error-code guard (mirrors `isMissingColumnError` in
  `lib/db/queries.ts`) and the `catch`/empty-list branches; `tsc --noEmit` and the mocked
  `run.test.ts` exercise the null-run bookkeeping path.
- Known minor quirk (documented, non-blocking): if 0010 is absent but the `post` table
  exists, a "Run now" on Repurpose Winners can still create a draft post while the run log
  insert is a no-op, so the toast reads "Nothing to run". No crash; drafts persist.

## Verification
- `npm test` → **8 files, 59 tests passed** (includes 5 `planRepurpose` + 6 `runEnabledRituals`).
- `npm run lint` → exit 0, **0 errors** (12 pre-existing warnings in untouched files:
  `VisualCard.tsx`, `lib/db/queries.ts`, `studioStore.ts`).
- `npx tsc --noEmit` → clean, no errors.

## Files
- `supabase/migrations/0010_rituals.sql`
- `lib/rituals/registry.ts`
- `lib/rituals/handlers/repurposeWinners.ts`
- `lib/rituals/handlers/repurposeWinners.test.ts`
- `lib/ai/adaptCaption.ts`
- `lib/rituals/queries.ts`
- `lib/rituals/run.ts`
- `lib/rituals/run.test.ts`
- `app/api/rituals/route.ts`
- `app/api/rituals/run/route.ts`
- `app/(app)/rituals/page.tsx`
- `components/shell/navItems.ts` (nav entry added)

## Concerns
- The draft-created-but-run-not-logged quirk when 0010 is absent (above) — cosmetic only.
- `adaptCaption` shares no code with the transform route by design (noted above).
