# Task 3 report — Milestones / gamification badges

## Status: DONE

## Commit

- `cbbe240` — "Add truthful milestones/badges section to analytics page"
  (ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`)

## Files changed

- `lib/milestones.ts` (new) — pure `computeMilestones(stats): MilestoneGroup[]` per the spec
  interface, named tier consts (`PUBLISHED_TIERS`, `CREATED_TIERS`, `BRANDS_TIERS`,
  `APPROVALS_TIERS`, `FOLLOWERS_TIERS`), plus a tested `parseFollowers(s): number` helper
  handling `k`/`m` suffixes, commas, and returning `0` on unparseable input. Followers group is
  appended only when `stats.followers > 0`; group order is always
  published → created → brands → approvals → (followers).
- `lib/milestones.test.ts` (new, written first/TDD) — 15 tests: boundary reached-flag exactness,
  `reachedCount`/`next` correctness (partial, all-reached → `next === null`, none-reached),
  followers group presence/absence, group ordering, labels, and `parseFollowers` parsing
  (plain/int, comma, `k`/`m` suffix upper+lower, unparseable/empty/whitespace → `0`).
- `components/analytics/MilestonesGrid.tsx` (new) — renders each group from `computeMilestones`:
  header row (`label` + `{reachedCount} of {total} reached`, mono ink-muted counter) then a row of
  `Chip` badges, one per tier. Reached tiers use `--accent` fill; unreached use transparent +
  `--border`/`--ink-muted` (dimmed via `opacity-60`), matching the Chip active/inactive pattern
  already used on the page. A local `formatTierValue` compacts `1000→1K`, `10000→10K`,
  `100000→100K` (and `1_000_000→1M` for completeness, unused by current tiers).
- `app/(app)/analytics/page.tsx` — added a `postsInScope` memo (all statuses, same scope filter as
  the existing `scopedPublished`) and a `milestoneStats` memo that derives `MilestoneStats` from
  `usePostsStore`/`useBusinessStore`, respecting the page's existing `aggregate` /
  `activeBusinessId` toggle: `postsPublished`/`postsTotal` from the two scoped post lists,
  `brands` = `orderedBusinessIds(businesses).length` when aggregate else `1` (or `0` if no active
  business), `approvals` = scoped posts with `status === 'approved'`, `followers` = sum of
  `parseFollowers(business.followers)` over in-scope businesses, `undefined` if the sum is 0.
  Mounted a new `Card`/`Eyebrow` "Milestones" section with `<MilestonesGrid stats={milestoneStats} />`
  below the existing published/top-posts/by-business content. This page is a client component
  (`'use client'`, already so before this change); no server/page-config APIs were touched, so no
  behavior from `node_modules/next/dist/docs/` applied beyond what the file already used.

## Verification

- `npm test` — 6 test files, 48 tests, all passed (15 new in `lib/milestones.test.ts`, 33
  pre-existing unaffected).
- `npm run lint` — 0 errors, 12 pre-existing warnings in unrelated files
  (`components/studio/VisualCard.tsx`, `lib/db/queries.ts`, `lib/store/studioStore.ts`) — none in
  files touched by this task.
- `npx tsc --noEmit -p .` — no errors.
- Manually verified in the running dev server (localhost:3000/analytics, real seeded data):
  Milestones section renders under existing content; "Active business" scope showed
  `Posts created 2 of 6`, `Brands managed 1 of 4`, no Followers group (that business's summed
  followers computed to 0 in current seed/session state); switching to "All businesses" correctly
  updated `Brands managed` to `2 of 4` and surfaced a `Followers 5 of 7 reached` group with
  compact-formatted chips (100, 500, 1K, 5K, 10K filled; 50K, 100K muted) — confirming scope
  reactivity and the parse/sum/omit-if-zero logic all work against live store data, not fabricated
  numbers.

## Concerns

- None blocking. Minor note: `Brands managed` only reached 1 of 4 tiers even in aggregate mode in
  the manual check because the dev session only had 2 real businesses with data at the time — this
  is correct/expected behavior (truthful, not a bug), not a defect.
- The `Chip` component renders as a `<button>` with no `onClick` supplied for badge chips (matches
  the spec's requirement to reuse the existing `Chip` primitive); they're inert but keyboard-
  focusable/clickable no-ops, same as any other decorative Chip usage elsewhere in the codebase.
