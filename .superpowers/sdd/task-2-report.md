# Task 2 — Calendar posting slots + "Add to queue"

## Status
DONE

## Summary
Implemented per-business posting slots end to end:

1. **`postingSlots` brand field** — mirrored the `instructions`/`context_notes` pattern from
   `510a2d8` exactly:
   - `lib/seed/types.ts` — `SeedBrandSettings.postingSlots?: string[]`
   - `supabase/migrations/0009_posting_slots.sql` — idempotent `alter table business add column
     if not exists posting_slots text[] not null default '{}'`
   - `lib/db/types.ts` — `DbBusiness.postingSlots: string[]`
   - `lib/db/queries.ts` — all 5 mapping layers: `BusinessRow.posting_slots`, `mapBusiness`,
     `businessRowToApp`, `appBusinessToRow`, and the pre-migration graceful-degradation
     destructure in `upsertBusiness` (`posting_slots: _postingSlots`).

2. **Pure slot logic (TDD)** — `lib/posts/slots.ts` + `lib/posts/slots.test.ts` (12 tests,
   written and run red before implementation, then green). Implements `SLOT_DEFAULTS`,
   `effectiveSlots`, `openSlotsForDay`, `nextOpenSlot` per the brief's exact signatures.
   `formatSlotLabel` (24h → 12h am/pm) added to `lib/posts/dates.ts` alongside the other
   `format*` helpers.

3. **WeekView open slots** — `components/calendar/WeekView.tsx` now takes `slots` and
   `onSlotClick(dateKey, time)` props; each `DayColumn` renders `openSlotsForDay(slots,
   occupiedTimes)` as dashed "8:00 AM · Open" chip buttons below the day's posts, styled to
   match the existing `Best:` dashed chip. `app/(app)/calendar/page.tsx` computes
   `effectiveSlots(activeBusiness?.postingSlots)` and wires `onSlotClick` to the existing
   `newPost(dateKey)` flow (extended with an optional `time` arg so the toast reads "New post
   for Jul 24 at 8:00 AM…" without a new composer).

4. **"Add to queue"** — `components/calendar/UnscheduledSidebar.tsx` adds a small dashed
   "Add to queue" button under each draft card, calling a new `onQueue(postId)` prop.
   `app/(app)/calendar/page.tsx` implements `queuePost(postId)`: builds `occupiedByDay` from
   the active business's `ON_CAL`-status posts, calls `nextOpenSlot(effectiveSlots(...),
   occupiedByDay, dateKeyFromDate(new Date()))`, and either `updatePost(postId, { day, time,
   status: 'scheduled' })` + toast + switch to week view on that week, or a "No open slots…"
   toast when the 30-day horizon is exhausted.

5. **Slots editor** — `components/settings/BrandSettingsEditor.tsx` adds a `PostingScheduleCard`
   (placed after the Brand Context card) with `<input type="time">` rows, add/remove using the
   file's existing `smallInput`/`addBtn`/`removeBtn` styles, persisting via
   `updateBusiness(bizId, { postingSlots })` — same autosave path as every other field in that
   file. Hint text: "Empty = default 8:00 / 12:00 / 17:00."

## Files changed
- `lib/posts/slots.ts` (new)
- `lib/posts/slots.test.ts` (new)
- `supabase/migrations/0009_posting_slots.sql` (new)
- `lib/posts/dates.ts`
- `lib/seed/types.ts`
- `lib/db/types.ts`
- `lib/db/queries.ts`
- `components/calendar/WeekView.tsx`
- `components/calendar/UnscheduledSidebar.tsx`
- `app/(app)/calendar/page.tsx`
- `components/settings/BrandSettingsEditor.tsx`

## Verification
- `npm test` — 5 test files, 33 tests, all passed (12 new in `lib/posts/slots.test.ts`,
  covering: falls back to defaults on empty/undefined, sorts+dedupes, drops invalid HH:MM,
  `openSlotsForDay` filters occupied, `nextOpenSlot` returns earliest free slot on the start
  day, skips occupied slots same-day, rolls to next day, rolls across multiple fully-booked
  days, returns null past the horizon, returns null with no slots configured).
- `npm run lint` — 0 errors, 12 warnings (all pre-existing `no-unused-vars` style, same
  underscore-prefixed destructure pattern as the existing `_examples`/`_token`/etc.; 2 are
  unrelated pre-existing warnings in `VisualCard.tsx` / `studioStore.ts` untouched by this task).
- `npx tsc --noEmit -p .` — clean, no errors.

## Concerns
- Migration `0009_posting_slots.sql` still needs to be applied in Supabase (same as the
  pending `0005`/`0008` migrations noted in memory) — until then, `upsertBusiness`'s
  pre-migration fallback silently drops `posting_slots` on save, matching existing behavior
  for `instructions`/`context_notes`.
- No test coverage was added for the React components (WeekView/UnscheduledSidebar/
  BrandSettingsEditor) — none existed for their siblings either (e.g. no existing test for
  `Best:` chip or `StandingInstructionsCard`), so this follows repo convention of testing only
  the pure `lib/` logic.
- Did not run the app in a browser to visually confirm the new chips/buttons; relied on
  matching existing style patterns exactly (dashed border chip styling copied from the `Best:`
  chip; button styling copied from the sidebar's existing "+ Create new draft" button).
