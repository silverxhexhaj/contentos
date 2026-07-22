'use client';

import { Chip } from '@/components/ui';
import { computeMilestones } from '@/lib/milestones';
import type { MilestoneStats } from '@/lib/milestones';

export interface MilestonesGridProps {
  stats: MilestoneStats;
}

/** Compact formatting for large tier values: 1000 -> 1K, 100000 -> 100K. */
function formatTierValue(value: number): string {
  if (value >= 1_000_000 && value % 1_000_000 === 0) {
    return `${value / 1_000_000}M`;
  }
  if (value >= 1_000 && value % 1_000 === 0) {
    return `${value / 1_000}K`;
  }
  return String(value);
}

export function MilestonesGrid({ stats }: MilestonesGridProps) {
  const groups = computeMilestones(stats);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {groups.map((group) => (
        <div key={group.key}>
          <div className="flex items-center" style={{ gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>{group.label}</span>
            <span
              className="font-[family-name:var(--font-geist-mono)]"
              style={{ fontSize: 10, color: 'var(--ink-muted)' }}
            >
              {group.reachedCount} of {group.total} reached
            </span>
          </div>
          <div className="flex flex-wrap" style={{ gap: 6 }}>
            {group.tiers.map((tier) => (
              <Chip
                key={tier.value}
                active={tier.reached}
                className={tier.reached ? undefined : 'opacity-60'}
                style={
                  tier.reached
                    ? {
                        background: 'var(--accent)',
                        borderColor: 'var(--accent)',
                        color: 'var(--bg)',
                      }
                    : {
                        background: 'transparent',
                        borderColor: 'var(--border)',
                        color: 'var(--ink-muted)',
                      }
                }
              >
                {formatTierValue(tier.value)}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default MilestonesGrid;
