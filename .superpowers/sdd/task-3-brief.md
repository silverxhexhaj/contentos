# Task 3 — Milestones / gamification badges

Steal a competitor ("Stanley") retention mechanic: a **badge grid of achievement milestones**
("0 of 14 reached", tiers that light up as you hit them). Keep ours **truthful** — derive from real
in-app activity, not fabricated follower counts. No new DB, no migration; pure derivation from stores.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before editing any page/server code
   (`AGENTS.md`). The analytics page is a client component.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.

## Requirements

### 1. Pure milestone logic + tests — `lib/milestones.ts` (build TDD-first)
```ts
export interface MilestoneStats {
  postsPublished: number;
  postsTotal: number;
  brands: number;
  approvals: number;      // client-approved posts
  followers?: number;     // optional; only include the Followers group when > 0
}
export interface MilestoneTier { value: number; reached: boolean; }
export interface MilestoneGroup {
  key: string;            // 'published' | 'created' | 'brands' | 'approvals' | 'followers'
  label: string;          // 'Posts published', etc.
  current: number;
  tiers: MilestoneTier[];
  reachedCount: number;   // tiers reached
  total: number;          // tiers.length
  next: number | null;    // next unreached tier value, or null if all reached
}
export function computeMilestones(stats: MilestoneStats): MilestoneGroup[];
```
Tiers per group (define as named consts):
- published: `[1, 10, 25, 50, 100, 250, 500, 1000]`
- created (postsTotal): `[1, 10, 50, 100, 250, 500]`
- brands: `[1, 3, 5, 10]`
- approvals: `[1, 5, 10, 25, 50]`
- followers (only if `stats.followers && stats.followers > 0`): `[100, 500, 1000, 5000, 10000, 50000, 100000]`
A tier is `reached` when `current >= value`. `reachedCount` counts reached tiers; `next` is the
smallest unreached tier value (null if all reached). Omit the followers group entirely when
`followers` is falsy/0.
Write `lib/milestones.test.ts`: reached flags correct at boundary (e.g. current=10 → tier 10 reached,
25 not), `reachedCount`/`next` correct, followers group present only when followers>0, all-reached →
`next === null`.

### 2. Component — `components/analytics/MilestonesGrid.tsx`
Renders the groups from `computeMilestones`. For each group: a header row with the label and a
`{reachedCount} of {total} reached` counter (mirrors Stanley), then a row of badge chips — one per
tier — reached tiers styled filled/accent, unreached styled muted/locked. Format large tier values
compactly (`1000 → 1K`, `10000 → 10K`, `100000 → 100K`) via a small local helper. Use the existing
UI primitives (`Card`, `Eyebrow`, `Chip` from `@/components/ui`) and CSS variables (`--accent`,
`--ink-muted`, `--border`) already used across the analytics components — match that visual language,
do not introduce new color literals.

### 3. Mount on the analytics page — `app/(app)/analytics/page.tsx`
Add a "Milestones" section (a `Card` with an `Eyebrow`) below the existing content. Compute the stats
from the stores already in that page, respecting its existing scope toggle (`aggregate` vs
`activeBusinessId`):
- `postsPublished` = posts with `status === 'published'` in scope.
- `postsTotal` = posts in scope (all statuses).
- `brands` = number of businesses (when aggregate) or 1 (when a single business is active).
- `approvals` = posts with `status === 'approved'` in scope.
- `followers` = optional; parse `business.followers` (strings like "12.4k", "1,240") to a number and
  sum across the in-scope businesses. If parsing yields 0/none, omit (pass `undefined`). Add a small
  `parseFollowers(s: string): number` helper (in `lib/milestones.ts`, tested) that handles the `k`/`m`
  suffixes and commas; return 0 on unparseable input.
Pass the stats to `<MilestonesGrid />`.

Keep it scoped and honest: do not fabricate metrics; every number must come from real store data.

## Report
Write full report to `.superpowers/sdd/task-3-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
