'use client';

import { useMemo } from 'react';
import { SEED } from '@/lib/seed';
import type { BizId, StatusId } from '@/lib/seed/types';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { Chip } from '@/components/ui';

const STATUS_ORDER: StatusId[] = [
  'idea',
  'draft',
  'progress',
  'ready',
  'approval',
  'approved',
  'scheduled',
  'published',
  'failed',
];

export interface LibraryFiltersProps {
  biz: BizId | 'all';
  status: StatusId | 'all';
  onBizChange: (biz: BizId | 'all') => void;
  onStatusChange: (status: StatusId | 'all') => void;
  hideBizFilter?: boolean;
}

export function LibraryFilters({
  biz,
  status,
  onBizChange,
  onStatusChange,
  hideBizFilter = false,
}: LibraryFiltersProps) {
  const bizMap = useBusinessStore((s) => s.businesses);
  const businesses = useMemo(() => {
    const ids = orderedBusinessIds(bizMap);
    return ids.map((id) => bizMap[id]).filter(Boolean);
  }, [bizMap]);

  return (
    <div className="flex flex-wrap items-center gap-2" style={{ padding: '0 28px 14px' }}>
      {!hideBizFilter ? (
        <>
          <Chip active={biz === 'all'} onClick={() => onBizChange('all')}>
            All
          </Chip>
          {businesses.map((b) => (
            <Chip
              key={b.id}
              active={biz === b.id}
              leadingSwatch={b.color}
              onClick={() => onBizChange(b.id)}
            >
              {b.name}
            </Chip>
          ))}
          <span
            aria-hidden
            style={{
              width: 1,
              height: 18,
              background: 'var(--border)',
              margin: '0 4px',
              flexShrink: 0,
            }}
          />
        </>
      ) : null}

      <Chip active={status === 'all'} onClick={() => onStatusChange('all')}>
        All
      </Chip>
      {STATUS_ORDER.map((sId) => {
        const s = SEED.statuses.find((x) => x.id === sId);
        if (!s) return null;
        const active = status === sId;
        return (
          <Chip
            key={sId}
            active={active}
            onClick={() => onStatusChange(sId)}
            style={active ? { background: s.bg, color: s.color, borderColor: s.bg } : undefined}
          >
            {s.label}
          </Chip>
        );
      })}
    </div>
  );
}

export default LibraryFilters;
