# Task 4 — Ritual framework + System Activity log + "Repurpose Winners" ritual

Steal a competitor ("Stanley") signature: **Rituals** — "things the agent does when you're not
looking." Build the reusable framework (config + execution registry + a visible activity log) and
ship ONE real ritual as proof: **Repurpose Winners** (find a top-performing published post, draft an
adapted version for another platform). Keep it honest — no fleaderboard of fake automations; the
catalog shows the one working ritual plus a few clearly-marked "Coming soon" entries.

Execution is **manually triggerable now** ("Run now" button + `POST /api/rituals/run`). A cron will
call the same endpoint in a later task — design `runEnabledRituals` to be cron-callable.

## Global constraints (same as all tasks)
1. **Modified Next.js** — before writing ANY route handler / page / server component, read the
   relevant guide in `node_modules/next/dist/docs/` and heed deprecation notices (`AGENTS.md`).
   Match the existing route-handler style in `app/api/ai/transform/route.ts` (imports `NextResponse`,
   uses `requireUser()`).
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. RLS + migration must follow the **exact** pattern in `supabase/migrations/0007_content_packages.sql`
   (owner-only policies `user_id = (select auth.uid())`, `set_updated_at()` trigger, indexes).

## Build order (do it in this sequence)

### 1. Migration `supabase/migrations/0010_rituals.sql`
Two tables, idempotent, RLS + policies mirroring 0007. Use `biz text not null default ''` where
`''` means account-level (keeps unique constraints simple — no nullable-column uniqueness).
```sql
create table if not exists ritual (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  biz text not null default '',
  type text not null,
  enabled boolean not null default false,
  config jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_ritual_user_biz_type on ritual(user_id, biz, type);

create table if not exists ritual_run (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ritual_type text not null,
  biz text not null default '',
  status text not null default 'ok',           -- 'ok' | 'noop' | 'failed'
  summary text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists idx_ritual_run_user_created on ritual_run(user_id, created_at desc);
```
Add `set_updated_at` trigger on `ritual`, enable RLS on both, and the 4 owner-only policies each
(select/insert/update/delete), copying 0007's policy text exactly.

### 2. Registry — `lib/rituals/registry.ts`
```ts
export interface RitualDefinition {
  type: string; label: string; description: string; group: string; available: boolean;
}
export const RITUAL_DEFINITIONS: RitualDefinition[] = [
  { type: 'repurpose-winners', label: 'Repurpose Winners', group: 'Cross-platform',
    description: 'Turns your best post into a fresh draft for another platform.', available: true },
  // clearly-marked coming-soon entries (available: false) so the catalog looks alive but honest:
  { type: 'weekly-analytics', label: 'Weekly Analytics', group: 'Cross-platform',
    description: 'A weekly digest of what published and what worked.', available: false },
  { type: 'morning-brief', label: 'Morning Brief', group: 'Daily',
    description: 'A morning summary of today’s schedule and pending reviews.', available: false },
];
```

### 3. Winner-selection logic (pure, TDD-first) — `lib/rituals/handlers/repurposeWinners.ts`
Separate the pure decision from the side effects so it is unit-testable:
```ts
import type { SeedPost, PlatformId } from '@/lib/seed/types';
export interface WinnerPlan { source: SeedPost; targetPlatform: PlatformId; }
/** Pick the highest-`er` published post that has a caption, and choose a target
 *  platform different from its own (rotate through PLATFORM_ROTATION). Returns
 *  null when there is no eligible winner. */
export function planRepurpose(posts: SeedPost[], biz: string): WinnerPlan | null;
export const PLATFORM_ROTATION: PlatformId[] = ['ig', 'li', 'x', 'tt', 'fb', 'yt'];
```
`planRepurpose`: filter to `biz`, `status==='published'`, non-empty `caption`, numeric `er`; pick max
`er`; `targetPlatform` = first entry of `PLATFORM_ROTATION` that isn't the source's `pl`.
Test `lib/rituals/handlers/repurposeWinners.test.ts`: picks highest er; skips posts without caption;
returns null when none eligible; target ≠ source platform.

### 4. Optional AI adaptation (gated, degrades without a key) — `lib/ai/adaptCaption.ts`
```ts
/** Adapt a caption to a target platform in the brand voice. Returns the original
 *  caption unchanged when no text-provider key is configured or the call fails. */
export async function adaptCaption(args: {
  caption: string; targetPlatform: string; brand?: {...}; language?: string;
}): Promise<{ caption: string; adapted: boolean }>;
```
Use the existing provider helpers (`hasTextProvider`, `createClient`/`openAIText` from `lib/ai/*`)
and `formatGuidance(...)` for the platform. On no key / any error, return
`{ caption: args.caption, adapted: false }` — never throw. (Yes, this overlaps the `adaptPlatform`
branch in `app/api/ai/transform/route.ts`; do NOT refactor that route — a small dedicated helper is
the lower-risk choice here. Note the overlap in your report.)

### 5. Execution + persistence — `lib/rituals/run.ts` and `lib/rituals/queries.ts`
- `lib/rituals/queries.ts` (Supabase client passed in): `listRituals(supabase, userId)`,
  `upsertRitual(supabase, userId, {biz,type,enabled,config})`, `insertRitualRun(supabase, userId, run)`,
  `listRitualRuns(supabase, userId, limit=30)`. Follow the query style in `lib/packages/queries.ts`.
- `lib/rituals/run.ts`:
  - `runRepurposeWinners(ctx)` — for each of the user's businesses (or the ritual's `biz`): `planRepurpose`
    → `adaptCaption` → create a **draft** `post` (status `'draft'`, the target platform, caption from
    adaptCaption, title noting "Repurposed", `camp: 'Repurposed'`) via the post-insert path used
    elsewhere (see how `content`/calendar insert posts; insert into `post` table with user_id).
    Returns a run record: `{status:'ok'|'noop', summary, detail}` (noop when no winner).
  - `runEnabledRituals(supabase, userId, opts?: {type?; biz?})` — load enabled rituals (or the single
    requested type), dispatch each via a `type → handler` map, `insertRitualRun` for each result,
    return the runs. Unknown/`available:false` types are skipped. This is the cron entry point.
- Test `lib/rituals/run.test.ts`: `runEnabledRituals` inserts one run per enabled ritual and marks
  `noop` correctly; handlers/queries mocked (no real Supabase/AI). Assert the run bookkeeping.

### 6. API routes (match `transform/route.ts` handler style; `requireUser()` guard; return `NextResponse.json`)
- `app/api/rituals/route.ts`: `GET` → `{ definitions: RITUAL_DEFINITIONS, rituals, runs }` for the user
  (merge saved configs onto definitions). `POST` → body `{type,biz?,enabled,config?}` → `upsertRitual`.
- `app/api/rituals/run/route.ts`: `POST` → body `{type?,biz?}` → `runEnabledRituals(...)` → `{ runs }`.
  401 when `requireUser()` returns null.

### 7. UI — `app/(app)/rituals/page.tsx` + nav
- Add `{ id: 'rituals', label: 'Rituals', href: '/rituals', d: '<any reasonable 16px svg path>' }` to
  `components/shell/navItems.ts` (place it after `analytics`).
- Page (client component): on mount `GET /api/rituals`. Render:
  - A **catalog** grouped by `group`: each ritual as a card with label, description, a Radix `Switch`
    (already a dependency — see other components using `@radix-ui/react-switch`) bound to `enabled`
    (POST on change), and a **"Run now"** button (POST `/api/rituals/run` with that `type`). Cards for
    `available:false` are shown disabled with a "Coming soon" tag.
  - A **"System Activity"** section listing recent `ritual_run` rows: status dot, ritual label, summary,
    relative time. Refetch after "Run now".
  Reuse existing UI primitives (`Card`, `Eyebrow`, `Chip`, `SegmentedTabs` from `@/components/ui`) and
  toast via `useAppStore().showToast`. Match the visual language of the analytics/settings pages.

## Notes
- Everything must degrade gracefully if migration 0010 isn't applied yet (wrap ritual queries so a
  missing-table error surfaces as an empty list / a toast, mirroring how `lib/packages/queries.ts`
  and `upsertBusiness` tolerate absent tables). The page must not crash on a fresh DB.
- Keep it honest: "Coming soon" for anything not actually implemented.

## Report
Write full report to `.superpowers/sdd/task-4-report.md` (files, the adaptCaption overlap note, how
you verified graceful degradation, test/lint output). Return only: status, commit hash(es), one-line
test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
