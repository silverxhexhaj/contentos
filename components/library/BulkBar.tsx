'use client';

import { Button } from '@/components/ui';

export interface BulkBarProps {
  count: number;
  onDuplicate: () => void;
  onMoveBusiness: () => void;
  onReschedule: () => void;
  onCampaign: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export function BulkBar({
  count,
  onDuplicate,
  onMoveBusiness,
  onReschedule,
  onCampaign,
  onDelete,
  onClear,
}: BulkBarProps) {
  if (count < 1) return null;

  return (
    <div
      className="flex items-center gap-3"
      style={{
        background: '#0b0f10',
        borderRadius: 'var(--radius-input)',
        padding: '10px 14px',
        margin: '0 28px 14px',
        animation: 'fadeUp 0.2s ease',
        boxShadow: 'var(--shadow-hover)',
      }}
    >
      <span
        style={{ fontSize: 12.5, fontWeight: 600, color: '#fff', whiteSpace: 'nowrap' }}
      >
        {count} selected
      </span>
      <div className="flex items-center gap-2" style={{ marginLeft: 'auto' }}>
        <Button size="sm" variant="secondary" onClick={onDuplicate}>
          Duplicate
        </Button>
        <Button size="sm" variant="secondary" onClick={onMoveBusiness}>
          Move to business
        </Button>
        <Button size="sm" variant="secondary" onClick={onReschedule}>
          Reschedule +2d
        </Button>
        <Button size="sm" variant="secondary" onClick={onCampaign}>
          Campaign
        </Button>
        <Button size="sm" variant="danger" onClick={onDelete}>
          Delete
        </Button>
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear selection"
          className="inline-flex items-center justify-center transition-colors duration-150"
          style={{
            width: 28,
            height: 28,
            borderRadius: 'var(--radius-pill)',
            background: 'rgba(255,255,255,0.08)',
            color: '#fff',
            fontSize: 13,
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export default BulkBar;
