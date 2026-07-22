# Task 2 — Calendar posting slots + "Add to queue"

Steal a competitor ("Stanley") mechanic: **recurring posting slots**. Each business defines preferred
posting times (e.g. 08:00, 12:00, 17:00). The week calendar shows the empty ones as clickable
"Open" slots, and an **"Add to queue"** action drops an unscheduled draft into the *next open slot*
(scanning forward day by day), setting it to scheduled at that day+time.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before editing any route/page/server
   component; heed deprecation notices (`AGENTS.md`). Calendar page/components are client components.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. **Reuse the existing brand field-flow pattern.** The just-merged Task 1 added `instructions` /
   `context_notes` across `lib/seed/types.ts`, `supabase/migrations/0008_brand_brain.sql`, and the
   5 mapping spots in `lib/db/queries.ts` (row type, row→intermediate, intermediate→app, app→row,
   graceful-degradation fallback). Copy that pattern exactly for the new `postingSlots` field. Read
   commit `510a2d8` (`git show 510a2d8`) to see it.

## Requirements

### 1. Brand field `postingSlots` (per business)
- `lib/seed/types.ts` → `SeedBrandSettings`: `/** Preferred posting times, "HH:MM" 24h, sorted. */ postingSlots?: string[];`
- Migration `supabase/migrations/0009_posting_slots.sql` (idempotent, 0008 style):
  `alter table business add column if not exists posting_slots text[] not null default '{}';`
- `lib/db/queries.ts`: add `postingSlots` / `posting_slots` at all 5 mapping layers (mirror `instructions`).

### 2. Pure slot logic + tests — `lib/posts/slots.ts` (build this first, TDD)
Date keys are `YYYYMMDD` numbers; use the helpers in `lib/posts/dates.ts` (`dateFromKey`,
`dateKeyFromDate`, `addDays`, `dateKeyFromDate(dateFromKey(...))` to normalize). Times are `"HH:MM"`.
```ts
export const SLOT_DEFAULTS = ['08:00', '12:00', '17:00']; // used when a business has none configured
export function effectiveSlots(configured?: string[]): string[]; // sorted, de-duped, valid HH:MM; falls back to SLOT_DEFAULTS when empty
export function openSlotsForDay(slots: string[], occupiedTimes: Set<string>): string[]; // slot times with no post
export function nextOpenSlot(
  slots: string[],
  occupiedByDay: Map<number, Set<string>>, // dateKey -> set of "HH:MM" already taken
  fromDateKey: number,
  horizonDays = 30,
): { day: number; time: string } | null; // first (day,time) open, scanning fromDateKey forward; null if none within horizon
```
`nextOpenSlot` iterates day = fromDateKey .. +horizonDays, and within each day the sorted slots, returning the first not in `occupiedByDay.get(day)`.
Write `lib/posts/slots.test.ts` covering: falls back to defaults when empty; sorts/dedupes; skips occupied slots and rolls to the next day; returns the earliest slot on `fromDateKey` when free; returns null when every slot is occupied through the horizon; `openSlotsForDay` filters occupied.

### 3. WeekView open slots — `components/calendar/WeekView.tsx` + `app/(app)/calendar/page.tsx`
- Pass the active business's `effectiveSlots(brand.postingSlots)` into `WeekView`.
- In each `DayColumn`, after the posts, render the day's **open slots** (`openSlotsForDay(slots, occupiedTimesForThatDay)`) as dashed "Open" chips labeled like `8:00 AM · Open` (format the 24h time to 12h am/pm — add a small `formatSlotLabel` helper in `lib/posts/dates.ts` or `slots.ts`). Style them like the existing `Best:` dashed chip already in `WeekView.tsx`. Reuse, don't reinvent the visual.
- Clicking an open slot calls a new `onSlotClick(dateKey, time)` prop → in the page, seed a new draft for that day/time: call the existing `newPost(dateKey)` flow and show a toast including the time (keep it consistent with current behavior; do not build a new composer). Occupied times = the times of posts already in `postsByDay` for that day.
- The existing `best`/`Best:` chip behavior stays untouched.

### 4. "Add to queue" on unscheduled drafts — `components/calendar/UnscheduledSidebar.tsx` + page
- Add an **"Add to queue"** button to each unscheduled draft card (small, reuses existing button styles in that file). It calls an `onQueue(postId)` prop.
- In `app/(app)/calendar/page.tsx`, implement `queuePost(postId)`:
  - Build `occupiedByDay` from the active business's on-calendar posts (`ON_CAL` statuses): map each post's normalized dateKey → set of its `time`.
  - `slot = nextOpenSlot(effectiveSlots(brand.postingSlots), occupiedByDay, dateKeyFromDate(new Date()))`.
  - If `slot`: `await updatePost(postId, { day: slot.day, time: slot.time, status: 'scheduled' })`; toast `Queued for <formatDateLabel(slot.day)> at <formatSlotLabel(slot.time)>`; switch to week view on that week (like `approvePlan` does).
  - If no slot: toast `No open slots in the next 30 days — add posting times in Brand Settings`.

### 5. Slots editor — `components/settings/BrandSettingsEditor.tsx`
Add a "Posting schedule" card: an editable list of `HH:MM` time inputs (`<input type="time">`), add/remove, that persists to `business.postingSlots` via the same `updateBusiness(bizId, { postingSlots })` path the other fields use. Show a hint: "Empty = default 8:00 / 12:00 / 17:00." Reuse the array-editor styling already in the file.

## Report
Write full report to `.superpowers/sdd/task-2-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
