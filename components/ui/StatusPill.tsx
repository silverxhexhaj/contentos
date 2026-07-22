'use client';

import * as React from 'react';
import { cn } from './cn';

export type Status =
  | 'idea'
  | 'draft'
  | 'progress'
  | 'ready'
  | 'approval'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'failed';

export const STATUS_LABELS: Record<Status, string> = {
  idea: 'Idea',
  draft: 'Draft',
  progress: 'In progress',
  ready: 'Ready',
  approval: 'Pending approval',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
  failed: 'Failed',
};

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: Status;
}

export function StatusPill({ status, className, style, ...rest }: StatusPillProps) {
  const safe = STATUS_LABELS[status] ? status : 'draft';
  return (
    <span
      className={cn('inline-flex items-center whitespace-nowrap', className || null)}
      style={{
        borderRadius: 'var(--radius-pill)',
        padding: '3px 9px',
        fontSize: '10.5px',
        fontWeight: 600,
        background: `var(--status-${safe}-bg)`,
        color: `var(--status-${safe}-c)`,
        ...style,
      }}
      {...rest}
    >
      {STATUS_LABELS[safe]}
    </span>
  );
}

export default StatusPill;
