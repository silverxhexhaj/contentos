/**
 * Pure slot-scheduling helpers for per-business "posting slots" (preferred
 * posting times, e.g. 08:00 / 12:00 / 17:00). No React, no store, no I/O —
 * everything here is deterministic given its inputs so it's cheap to test.
 */

import { addDays, dateFromKey, dateKeyFromDate } from './dates';

/** Used when a business has no posting slots configured. */
export const SLOT_DEFAULTS = ['08:00', '12:00', '17:00'];

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Sorted, de-duped, valid "HH:MM" slot times; falls back to SLOT_DEFAULTS when empty. */
export function effectiveSlots(configured?: string[]): string[] {
  const valid = (configured ?? []).filter((t) => HHMM_RE.test(t));
  const unique = Array.from(new Set(valid)).sort();
  return unique.length ? unique : [...SLOT_DEFAULTS];
}

/** Slot times with no post scheduled at them. */
export function openSlotsForDay(slots: string[], occupiedTimes: Set<string>): string[] {
  return slots.filter((t) => !occupiedTimes.has(t));
}

/**
 * First (day, time) that's open, scanning forward from `fromDateKey` through
 * `horizonDays` inclusive, day by day and — within each day — in sorted slot
 * order. Returns null if nothing is open within the horizon (or if there are
 * no slots at all).
 */
export function nextOpenSlot(
  slots: string[],
  occupiedByDay: Map<number, Set<string>>,
  fromDateKey: number,
  horizonDays = 30
): { day: number; time: string } | null {
  if (!slots.length) return null;
  const sorted = [...slots].sort();

  let cursor = dateFromKey(fromDateKey);
  for (let i = 0; i <= horizonDays; i++) {
    const dayKey = dateKeyFromDate(cursor);
    const occupied = occupiedByDay.get(dayKey);
    for (const time of sorted) {
      if (!occupied || !occupied.has(time)) {
        return { day: dayKey, time };
      }
    }
    cursor = addDays(cursor, 1);
  }
  return null;
}
