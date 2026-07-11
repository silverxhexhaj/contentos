'use client';

import { Button, SegmentedTabs, Chip } from '@/components/ui';

export type CalView = 'month' | 'week';

export function CalendarHeader({
  view,
  onViewChange,
  label,
  best,
  onToggleBest,
  onPrev,
  onNext,
  onToday,
  onNewPost,
  onPlanWeek,
  planning,
}: {
  view: CalView;
  onViewChange: (v: CalView) => void;
  label: string;
  best: boolean;
  onToggleBest: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onNewPost: () => void;
  onPlanWeek: () => void;
  planning: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        padding: '0 28px 16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous"
            style={{
              width: 28,
              height: 28,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-input)',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--ink-secondary)',
              cursor: 'pointer',
            }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next"
            style={{
              width: 28,
              height: 28,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-input)',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--ink-secondary)',
              cursor: 'pointer',
            }}
          >
            ›
          </button>
        </div>
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{label}</span>
        <Button size="sm" variant="secondary" onClick={onToday}>
          Today
        </Button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <SegmentedTabs
          options={[
            { value: 'month', label: 'Month' },
            { value: 'week', label: 'Week' },
          ]}
          value={view}
          onValueChange={(v) => onViewChange(v as CalView)}
        />
        <Chip active={best} onClick={onToggleBest}>
          Best times
        </Chip>
        <Button size="sm" variant="primary" disabled={planning} onClick={onPlanWeek}>
          {planning ? 'Planning…' : '✨ Plan my week'}
        </Button>
        <Button size="sm" onClick={onNewPost}>
          + New post
        </Button>
      </div>
    </div>
  );
}

export default CalendarHeader;
