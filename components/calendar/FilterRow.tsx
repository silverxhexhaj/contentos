'use client';

import { SEED } from '@/lib/seed';
import type { PlatformId } from '@/lib/seed/types';
import { cn } from '@/components/ui';

export function FilterRow({
  calPlats,
  onTogglePlat,
  onCal,
  unsched,
}: {
  calPlats: Set<PlatformId>;
  onTogglePlat: (id: PlatformId) => void;
  onCal: number;
  unsched: number;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '0 28px 16px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {SEED.platforms.map((pl) => {
          const active = calPlats.has(pl.id);
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => onTogglePlat(pl.id)}
              aria-pressed={active}
              title={pl.name}
              className={cn('inline-flex items-center justify-center transition-colors duration-150')}
              style={{
                width: 28,
                height: 28,
                borderRadius: 'var(--radius-pill)',
                border: `1px solid ${active ? pl.color : 'var(--border)'}`,
                background: active ? pl.color : 'var(--surface)',
                cursor: 'pointer',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12">
                <path
                  d={pl.glyph}
                  fill="none"
                  stroke={active ? '#fff' : 'var(--ink-muted)'}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1 }} />

      <span style={{ fontSize: 12, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
        {onCal} scheduled · {unsched} unscheduled
      </span>
    </div>
  );
}

export default FilterRow;
