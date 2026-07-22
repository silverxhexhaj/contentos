import { describe, expect, it } from 'vitest';
import { dateKeyFromDate } from './dates';
import { SLOT_DEFAULTS, effectiveSlots, nextOpenSlot, openSlotsForDay } from './slots';

describe('effectiveSlots', () => {
  it('falls back to defaults when empty or undefined', () => {
    expect(effectiveSlots(undefined)).toEqual(SLOT_DEFAULTS);
    expect(effectiveSlots([])).toEqual(SLOT_DEFAULTS);
  });

  it('sorts and de-dupes configured slots', () => {
    expect(effectiveSlots(['17:00', '08:00', '08:00', '12:00'])).toEqual([
      '08:00',
      '12:00',
      '17:00',
    ]);
  });

  it('drops invalid HH:MM values', () => {
    expect(effectiveSlots(['9:00', '25:00', '08:60', 'noon', '10:15'])).toEqual(['10:15']);
  });

  it('falls back to defaults when all configured values are invalid', () => {
    expect(effectiveSlots(['not-a-time', ''])).toEqual(SLOT_DEFAULTS);
  });
});

describe('openSlotsForDay', () => {
  it('filters out occupied slot times', () => {
    const slots = ['08:00', '12:00', '17:00'];
    const occupied = new Set(['12:00']);
    expect(openSlotsForDay(slots, occupied)).toEqual(['08:00', '17:00']);
  });

  it('returns all slots when nothing is occupied', () => {
    const slots = ['08:00', '12:00'];
    expect(openSlotsForDay(slots, new Set())).toEqual(['08:00', '12:00']);
  });
});

describe('nextOpenSlot', () => {
  const slots = ['08:00', '12:00', '17:00'];
  const day1 = 20260722; // arbitrary YYYYMMDD
  const day2 = 20260723;
  const day3 = 20260724;

  it('returns the earliest slot on fromDateKey when free', () => {
    const occupiedByDay = new Map<number, Set<string>>();
    expect(nextOpenSlot(slots, occupiedByDay, day1)).toEqual({ day: day1, time: '08:00' });
  });

  it('skips occupied slots on the same day before trying later slots', () => {
    const occupiedByDay = new Map<number, Set<string>>([[day1, new Set(['08:00'])]]);
    expect(nextOpenSlot(slots, occupiedByDay, day1)).toEqual({ day: day1, time: '12:00' });
  });

  it('rolls to the next day when every slot on the starting day is occupied', () => {
    const occupiedByDay = new Map<number, Set<string>>([
      [day1, new Set(['08:00', '12:00', '17:00'])],
    ]);
    expect(nextOpenSlot(slots, occupiedByDay, day1)).toEqual({ day: day2, time: '08:00' });
  });

  it('keeps rolling forward across multiple fully-booked days', () => {
    const occupiedByDay = new Map<number, Set<string>>([
      [day1, new Set(['08:00', '12:00', '17:00'])],
      [day2, new Set(['08:00', '12:00', '17:00'])],
    ]);
    expect(nextOpenSlot(slots, occupiedByDay, day1)).toEqual({ day: day3, time: '08:00' });
  });

  it('returns null when every slot is occupied through the horizon', () => {
    const occupiedByDay = new Map<number, Set<string>>();
    const from = dateKeyFromDate(new Date(2026, 6, 1));
    for (let i = 0; i <= 30; i++) {
      const d = new Date(2026, 6, 1 + i);
      occupiedByDay.set(dateKeyFromDate(d), new Set(slots));
    }
    expect(nextOpenSlot(slots, occupiedByDay, from, 30)).toBeNull();
  });

  it('returns null when there are no slots at all', () => {
    expect(nextOpenSlot([], new Map(), day1)).toBeNull();
  });
});
