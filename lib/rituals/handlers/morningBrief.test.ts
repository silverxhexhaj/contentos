import { describe, expect, it } from 'vitest';
import { buildMorningBrief } from './morningBrief';
import type { SeedPost } from '@/lib/seed/types';
import { dateKeyFromDate, addDays } from '@/lib/posts/dates';

// Fixed "now" so day-key math is deterministic.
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
    status: 'scheduled',
    title: 'A post',
    camp: '',
    er: '',
    reach: '',
    ...overrides,
  };
}

describe('buildMorningBrief', () => {
  it('counts today\'s scheduled posts and drafts awaiting review', () => {
    const posts: SeedPost[] = [
      post({ status: 'scheduled', day: key(0), title: 'today 1' }),
      post({ status: 'scheduled', day: key(0), title: 'today 2' }),
      post({ status: 'scheduled', day: key(1), title: 'tomorrow' }), // not today
      post({ status: 'approval', day: key(0), title: 'needs review' }),
    ];
    const digest = buildMorningBrief(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('2 posts scheduled today');
    expect(digest.summaryLine).toContain('1 awaiting review');
  });

  it('flags stale approvals (scheduled day more than 2 days in the past)', () => {
    const posts: SeedPost[] = [
      post({ status: 'approval', day: key(-3), title: 'stale' }),
      post({ status: 'approval', day: key(-1), title: 'fresh' }),
    ];
    const digest = buildMorningBrief(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('2 awaiting review');
    expect(digest.summaryLine).toMatch(/1 stale/i);
  });

  it('does not flag an approval exactly 2 days old as stale', () => {
    const posts: SeedPost[] = [post({ status: 'approval', day: key(-2), title: 'borderline' })];
    const digest = buildMorningBrief(posts, 'vento', NOW);
    expect(digest.summaryLine).not.toMatch(/stale/i);
  });

  it('produces a "nothing" summary when there is nothing today and nothing to review', () => {
    const posts: SeedPost[] = [
      post({ status: 'scheduled', day: key(1) }),
      post({ status: 'published', day: key(0) }),
    ];
    const digest = buildMorningBrief(posts, 'vento', NOW);
    expect(digest.summaryLine).toMatch(/nothing scheduled today and nothing awaiting review/i);
  });

  it('scopes to the requested business', () => {
    const posts: SeedPost[] = [
      post({ biz: 'vento', status: 'scheduled', day: key(0), title: 'vento post' }),
      post({ biz: 'limited', status: 'scheduled', day: key(0), title: 'limited post' }),
    ];
    const digest = buildMorningBrief(posts, 'vento', NOW);
    expect(digest.summaryLine).toContain('1 post scheduled today');
    expect(digest.html).toContain('vento post');
    expect(digest.html).not.toContain('limited post');
  });

  it('aggregates across all businesses when biz is empty string', () => {
    const posts: SeedPost[] = [
      post({ biz: 'vento', status: 'scheduled', day: key(0) }),
      post({ biz: 'limited', status: 'scheduled', day: key(0) }),
    ];
    const digest = buildMorningBrief(posts, '', NOW);
    expect(digest.summaryLine).toContain('2 posts scheduled today');
  });
});
