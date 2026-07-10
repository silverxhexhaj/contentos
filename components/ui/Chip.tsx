'use client';

import * as React from 'react';
import { cn } from './cn';

export interface ChipProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  active?: boolean;
  onClick?: () => void;
  dot?: string;
  leadingSwatch?: string;
  children?: React.ReactNode;
}

export function Chip({
  active = false,
  onClick,
  dot,
  leadingSwatch,
  className,
  style,
  children,
  ...rest
}: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 border transition-colors duration-150 whitespace-nowrap',
        active
          ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]'
          : 'bg-[var(--surface)] text-[var(--ink-secondary)] border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--border-hairline)]',
        className || null
      )}
      style={{
        borderRadius: 'var(--radius-pill)',
        padding: '5px 12px',
        fontSize: '11.5px',
        fontWeight: 500,
        ...style,
      }}
      {...rest}
    >
      {leadingSwatch ? (
        <span
          className="inline-block shrink-0 rounded-full"
          style={{ width: 8, height: 8, background: leadingSwatch }}
        />
      ) : null}
      {dot ? (
        <span
          className="inline-block shrink-0 rounded-full"
          style={{ width: 6, height: 6, background: dot }}
        />
      ) : null}
      {children}
    </button>
  );
}

export default Chip;
