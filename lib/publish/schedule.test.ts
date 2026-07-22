import { describe, expect, it } from 'vitest';
import { duePosts, isPostDue } from './schedule';

describe('isPostDue', () => {
  it('is due when scheduled in the past', () => {
    const post = { day: 20260101, time: '09:00', status: 'scheduled' as const };
    const now = new Date(Date.UTC(2026, 0, 2, 0, 0, 0));
    expect(isPostDue(post, now)).toBe(true);
  });

  it('is not due when scheduled in the future', () => {
    const post = { day: 20260101, time: '09:00', status: 'scheduled' as const };
    const now = new Date(Date.UTC(2025, 11, 31, 0, 0, 0));
    expect(isPostDue(post, now)).toBe(false);
  });

  it('never treats non-scheduled statuses as due, even if the time has passed', () => {
    const now = new Date(Date.UTC(2026, 0, 2, 0, 0, 0));
    const nonScheduled = [
      'idea',
      'draft',
      'progress',
      'ready',
      'approval',
      'approved',
      'published',
      'failed',
    ] as const;
    for (const status of nonScheduled) {
      expect(isPostDue({ day: 20260101, time: '09:00', status }, now)).toBe(false);
    }
  });

  it('is due at the exact boundary (scheduled time equals now)', () => {
    const post = { day: 20260101, time: '09:00', status: 'scheduled' as const };
    const now = new Date(Date.UTC(2026, 0, 1, 9, 0, 0, 0));
    expect(isPostDue(post, now)).toBe(true);
  });

  it('treats legacy day-of-month rows (<=31) as seeded July 2026, in UTC', () => {
    const post = { day: 15, time: '09:00', status: 'scheduled' as const };
    const justBefore = new Date(Date.UTC(2026, 6, 15, 8, 59, 0));
    const atOrAfter = new Date(Date.UTC(2026, 6, 15, 9, 0, 0));
    expect(isPostDue(post, justBefore)).toBe(false);
    expect(isPostDue(post, atOrAfter)).toBe(true);
  });
});

describe('duePosts', () => {
  it('filters a mixed list down to only the due scheduled posts', () => {
    const now = new Date(Date.UTC(2026, 0, 2, 0, 0, 0));
    const posts = [
      { id: 'past-scheduled', day: 20260101, time: '09:00', status: 'scheduled' as const },
      { id: 'future-scheduled', day: 20260103, time: '09:00', status: 'scheduled' as const },
      { id: 'past-published', day: 20260101, time: '09:00', status: 'published' as const },
      { id: 'past-draft', day: 20260101, time: '09:00', status: 'draft' as const },
    ];
    expect(duePosts(posts, now).map((p) => p.id)).toEqual(['past-scheduled']);
  });

  it('returns an empty array when nothing is due', () => {
    const now = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));
    const posts = [{ id: '1', day: 20260201, time: '09:00', status: 'scheduled' as const }];
    expect(duePosts(posts, now)).toEqual([]);
  });
});
