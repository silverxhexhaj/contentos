'use client';

import { useMemo } from 'react';
import { SEED } from '@/lib/seed';
import type { BizId, PlatformId } from '@/lib/seed/types';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { Chip, cn } from '@/components/ui';

export function FilterRow({
  calBiz,
  onBizChange,
  calPlats,
  onTogglePlat,
  onCal,
  unsched,
}: {
  calBiz: BizId | 'all';
  onBizChange: (id: BizId | 'all') => void;
  calPlats: Set<PlatformId>;
  onTogglePlat: (id: PlatformId) => void;
  onCal: number;
  unsched: number;
}) {
  // DB-backed businesses (includes user-created); seed as pre-hydration fallback.
  const bizMap = useBusinessStore((s) => s.businesses);
  const businesses = useMemo(() => {
    const ids = orderedBusinessIds(bizMap);
    return ids.length ? ids.map((id) => bizMap[id]) : Object.values(SEED.businesses);
  }, [bizMap]);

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
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <Chip active={calBiz === 'all'} onClick={() => onBizChange('all')}>
          All
        </Chip>
        {businesses.map((biz) => (
          <Chip
            key={biz.id}
            active={calBiz === biz.id}
            onClick={() => onBizChange(biz.id)}
            leadingSwatch={biz.color}
          >
            {biz.id === 'personal' ? 'Personal' : biz.name}
          </Chip>
        ))}
      </div>

      <div style={{ width: 1, height: 20, background: 'var(--border)', flexShrink: 0 }} />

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
              className={cn(
                'inline-flex items-center justify-center transition-colors duration-150'
              )}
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
