'use client';

import * as React from 'react';
import { cn } from './cn';

export type Status =
  | 'idea'
  | 'draft'
  | 'progress'
  | 'ready'
  | 'scheduled'
  | 'published'
  | 'failed';

export const STATUS_LABELS: Record<Status, string> = {
  idea: 'Idea',
  draft: 'Draft',
  progress: 'In progress',
  ready: 'Ready',
  scheduled: 'Scheduled',
  published: 'Published',
  failed: 'Failed',
};

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: Status;
}

export function StatusPill({ status, className, style, ...rest }: StatusPillProps) {
  return (
    <span
      className={cn('inline-flex items-center whitespace-nowrap', className || null)}
      style={{
        borderRadius: 'var(--radius-pill)',
        padding: '3px 9px',
        fontSize: '10.5px',
        fontWeight: 600,
        background: `var(--status-${status}-bg)`,
        color: `var(--status-${status}-c)`,
        ...style,
      }}
      {...rest}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export default StatusPill;
