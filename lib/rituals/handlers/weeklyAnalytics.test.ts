import { describe, expect, it } from 'vitest';
import { buildWeeklyDigest } from './weeklyAnalytics';
import type { SeedPost } from '@/lib/seed/types';
import { dateKeyFromDate, addDays } from '@/lib/posts/dates';

// Fixed "now" so day-key math is deterministic. Wednesday.
const NOW = new Date(2026, 6, 15); // 2026-07-15 (local)

function key(offsetDays: number): number {
  return dateKeyFromDate(addDays(NOW, offsetDays));
}

function post(overrides: Partial<SeedPost> = {}): SeedPost {
  return {
    id: crypto.randomUUID(),
    biz: 'vento',
    pl: 'ig',
    type: 'Post',
    day: key(0),
    time: '10:00',
    status: 'published',
    title: 'A post',
    camp: '',
    er: '',
    reach: '',
    ...overrides,
  };
}

describe('buildWeeklyDigest', () => {
  it('counts published posts in the last 7 days and scheduled in the next 7', () => {
    const posts: SeedPost[] = [
      post({ status: 'published', day: key(-2), er: '3.0' }),
      post({ status: 'published', day: key(-6), er: '1.0' }),
      post({ status: 'published', day: key(-10), er: '9.0' }), // outside window
      post({ status: 'scheduled', day: key(1) }),
      post({ status: 'scheduled', day: key(7) }),
      post({ status: 'scheduled', day: key(3) }),
      post({ status: 'scheduled', day: key(10) }), // outside window
    ];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('2 posts published');
    expect(digest.summaryLine).toContain('3 scheduled next week');
  });

  it('selects the top post by numeric er within the published window', () => {
    const posts: SeedPost[] = [
      post({ status: 'published', day: key(-1), er: '2.1', title: 'low' }),
      post({ status: 'published', day: key(-2), er: '8.4', title: 'winner' }),
      post({ status: 'published', day: key(-3), er: '5.0', title: 'mid' }),
      post({ status: 'published', day: key(-10), er: '99', title: 'outside window' }),
    ];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('winner');
    expect(digest.html).toContain('winner');
  });

  it('produces a "nothing published" summary for an empty week', () => {
    const posts: SeedPost[] = [post({ status: 'published', day: key(-10) })];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).toMatch(/nothing published/i);
  });

  it('flags a scheduling gap when next week is thin', () => {
    const posts: SeedPost[] = [
      post({ status: 'published', day: key(-1), er: '3.0' }),
      post({ status: 'scheduled', day: key(1) }),
    ];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).toMatch(/schedule looks thin/i);
    expect(digest.html).toMatch(/heads up/i);
  });

  it('does not flag a gap when next week is well-scheduled', () => {
    const posts: SeedPost[] = [
      post({ status: 'published', day: key(-1), er: '3.0' }),
      post({ status: 'scheduled', day: key(1) }),
      post({ status: 'scheduled', day: key(2) }),
      post({ status: 'scheduled', day: key(3) }),
      post({ status: 'scheduled', day: key(4) }),
    ];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).not.toMatch(/schedule looks thin/i);
    expect(digest.html).not.toMatch(/heads up/i);
  });

  it('scopes to the requested business, ignoring other businesses', () => {
    const posts: SeedPost[] = [
      post({ biz: 'vento', status: 'published', day: key(-1), er: '3.0' }),
      post({ biz: 'limited', status: 'published', day: key(-1), er: '9.9', title: 'other biz' }),
    ];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('1 post published');
    expect(digest.summaryLine).not.toContain('other biz');
  });

  it('aggregates across all businesses when biz is empty string', () => {
    const posts: SeedPost[] = [
      post({ biz: 'vento', status: 'published', day: key(-1), er: '3.0' }),
      post({ biz: 'limited', status: 'published', day: key(-1), er: '9.9' }),
    ];
    const digest = buildWeeklyDigest(posts, '', NOW);
    expect(digest.summaryLine).toContain('2 posts published');
  });

  it('ignores posts with a non-numeric er when picking the top post', () => {
    const posts: SeedPost[] = [
      post({ status: 'published', day: key(-1), er: '', title: 'no-er' }),
      post({ status: 'published', day: key(-2), er: '4.0', title: 'has-er' }),
    ];
    const digest = buildWeeklyDigest(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('has-er');
  });
});
