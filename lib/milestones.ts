// Pure derivation of truthful milestone/badge progress from real in-app
// activity. No fabricated metrics — every number the caller passes in must
// come from actual store data (posts, businesses, approvals, followers).

export interface MilestoneStats {
  postsPublished: number;
  postsTotal: number;
  brands: number;
  approvals: number; // client-approved posts
  followers?: number; // optional; only include the Followers group when > 0
}

export interface MilestoneTier {
  value: number;
  reached: boolean;
}

export interface MilestoneGroup {
  key: string; // 'published' | 'created' | 'brands' | 'approvals' | 'followers'
  label: string; // 'Posts published', etc.
  current: number;
  tiers: MilestoneTier[];
  reachedCount: number; // tiers reached
  total: number; // tiers.length
  next: number | null; // next unreached tier value, or null if all reached
}

export const PUBLISHED_TIERS = [1, 10, 25, 50, 100, 250, 500, 1000] as const;
export const CREATED_TIERS = [1, 10, 50, 100, 250, 500] as const;
export const BRANDS_TIERS = [1, 3, 5, 10] as const;
export const APPROVALS_TIERS = [1, 5, 10, 25, 50] as const;
export const FOLLOWERS_TIERS = [100, 500, 1000, 5000, 10000, 50000, 100000] as const;

function buildGroup(
  key: string,
  label: string,
  current: number,
  tierValues: readonly number[]
): MilestoneGroup {
  const tiers: MilestoneTier[] = tierValues.map((value) => ({
    value,
    reached: current >= value,
  }));
  const reachedCount = tiers.filter((t) => t.reached).length;
  const nextTier = tiers.find((t) => !t.reached);
  return {
    key,
    label,
    current,
    tiers,
    reachedCount,
    total: tiers.length,
    next: nextTier ? nextTier.value : null,
  };
}

export function computeMilestones(stats: MilestoneStats): MilestoneGroup[] {
  const groups: MilestoneGroup[] = [
    buildGroup('published', 'Posts published', stats.postsPublished, PUBLISHED_TIERS),
    buildGroup('created', 'Posts created', stats.postsTotal, CREATED_TIERS),
    buildGroup('brands', 'Brands managed', stats.brands, BRANDS_TIERS),
    buildGroup('approvals', 'Client approvals', stats.approvals, APPROVALS_TIERS),
  ];

  if (stats.followers && stats.followers > 0) {
    groups.push(buildGroup('followers', 'Followers', stats.followers, FOLLOWERS_TIERS));
  }

  return groups;
}

/**
 * Parses follower-count strings like "12.4k", "1,240", "9.4K", "1.2m" into a
 * plain number. Returns 0 for unparseable input rather than throwing, so
 * callers can safely sum across businesses and treat 0 as "omit this group".
 */
export function parseFollowers(input: string): number {
  const trimmed = input.trim().toLowerCase().replace(/,/g, '');
  if (!trimmed) return 0;

  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(k|m)?$/);
  if (!match) return 0;

  const value = parseFloat(match[1]);
  if (Number.isNaN(value)) return 0;

  const suffix = match[2];
  if (suffix === 'k') return Math.round(value * 1_000);
  if (suffix === 'm') return Math.round(value * 1_000_000);
  return Math.round(value);
}
