import { describe, expect, it } from 'vitest';
import { computeMilestones, parseFollowers } from '@/lib/milestones';
import type { MilestoneStats } from '@/lib/milestones';

function baseStats(overrides: Partial<MilestoneStats> = {}): MilestoneStats {
  return {
    postsPublished: 0,
    postsTotal: 0,
    brands: 0,
    approvals: 0,
    ...overrides,
  };
}

describe('computeMilestones', () => {
  it('marks a tier reached exactly at its boundary value, not below', () => {
    const groups = computeMilestones(baseStats({ postsPublished: 10 }));
    const published = groups.find((g) => g.key === 'published')!;
    const tier10 = published.tiers.find((t) => t.value === 10)!;
    const tier25 = published.tiers.find((t) => t.value === 25)!;
    expect(tier10.reached).toBe(true);
    expect(tier25.reached).toBe(false);
  });

  it('computes reachedCount and next correctly for a partial group', () => {
    const groups = computeMilestones(baseStats({ postsPublished: 10 }));
    const published = groups.find((g) => g.key === 'published')!;
    // tiers [1, 10, 25, 50, 100, 250, 500, 1000] -> 1 and 10 reached
    expect(published.reachedCount).toBe(2);
    expect(published.total).toBe(8);
    expect(published.next).toBe(25);
  });

  it('sets next to null when all tiers in a group are reached', () => {
    const groups = computeMilestones(baseStats({ brands: 999 }));
    const brands = groups.find((g) => g.key === 'brands')!;
    expect(brands.reachedCount).toBe(brands.total);
    expect(brands.next).toBeNull();
    expect(brands.tiers.every((t) => t.reached)).toBe(true);
  });

  it('sets next to the smallest tier value when nothing is reached', () => {
    const groups = computeMilestones(baseStats());
    const created = groups.find((g) => g.key === 'created')!;
    expect(created.reachedCount).toBe(0);
    expect(created.next).toBe(1);
  });

  it('includes created, brands, and approvals groups with correct current values', () => {
    const groups = computeMilestones(
      baseStats({ postsPublished: 3, postsTotal: 12, brands: 2, approvals: 4 })
    );
    expect(groups.find((g) => g.key === 'published')?.current).toBe(3);
    expect(groups.find((g) => g.key === 'created')?.current).toBe(12);
    expect(groups.find((g) => g.key === 'brands')?.current).toBe(2);
    expect(groups.find((g) => g.key === 'approvals')?.current).toBe(4);
  });

  it('omits the followers group entirely when followers is falsy or zero', () => {
    const withoutFollowers = computeMilestones(baseStats({ followers: 0 }));
    expect(withoutFollowers.find((g) => g.key === 'followers')).toBeUndefined();

    const withUndefined = computeMilestones(baseStats());
    expect(withUndefined.find((g) => g.key === 'followers')).toBeUndefined();
  });

  it('includes the followers group only when followers > 0, with correct tiers', () => {
    const groups = computeMilestones(baseStats({ followers: 1200 }));
    const followers = groups.find((g) => g.key === 'followers')!;
    expect(followers).toBeDefined();
    expect(followers.current).toBe(1200);
    // tiers [100, 500, 1000, 5000, 10000, 50000, 100000] -> 100, 500, 1000 reached
    expect(followers.reachedCount).toBe(3);
    expect(followers.next).toBe(5000);
  });

  it('always returns groups in a stable order: published, created, brands, approvals, (followers)', () => {
    const groups = computeMilestones(baseStats({ followers: 100 }));
    expect(groups.map((g) => g.key)).toEqual([
      'published',
      'created',
      'brands',
      'approvals',
      'followers',
    ]);
  });

  it('gives every group a human-readable label', () => {
    const groups = computeMilestones(baseStats());
    for (const group of groups) {
      expect(group.label.length).toBeGreaterThan(0);
    }
  });
});

describe('parseFollowers', () => {
  it('parses plain integers', () => {
    expect(parseFollowers('1240')).toBe(1240);
  });

  it('parses comma-separated integers', () => {
    expect(parseFollowers('1,240')).toBe(1240);
  });

  it('parses k suffix as thousands', () => {
    expect(parseFollowers('12.4k')).toBe(12400);
    expect(parseFollowers('9.4K')).toBe(9400);
  });

  it('parses m suffix as millions', () => {
    expect(parseFollowers('1.2m')).toBe(1200000);
    expect(parseFollowers('2M')).toBe(2000000);
  });

  it('returns 0 for unparseable input', () => {
    expect(parseFollowers('')).toBe(0);
    expect(parseFollowers('n/a')).toBe(0);
    expect(parseFollowers('---')).toBe(0);
  });

  it('returns 0 for whitespace-only input', () => {
    expect(parseFollowers('   ')).toBe(0);
  });
});
