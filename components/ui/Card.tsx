'use client';

import * as React from 'react';
import { cn } from './cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  padded?: boolean;
}

export function Card({
  hoverable = false,
  padded = true,
  className,
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'bg-[var(--surface)] border border-[var(--border)] transition-shadow duration-150',
        hoverable && 'hover:shadow-[var(--shadow-hover)]',
        className || null
      )}
      style={{
        borderRadius: 'var(--radius-card)',
        boxShadow: 'var(--shadow-card)',
        padding: padded ? '16px' : undefined,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface CardTitleProps extends React.HTMLAttributes<HTMLDivElement> {}

export function CardTitle({ className, style, children, ...rest }: CardTitleProps) {
  return (
    <div
      className={cn('text-[var(--ink)]', className || null)}
      style={{ fontSize: '13.5px', fontWeight: 600, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface EyebrowProps extends React.HTMLAttributes<HTMLSpanElement> {}

export function Eyebrow({ className, style, children, ...rest }: EyebrowProps) {
  return (
    <span
      className={cn(
        'font-[family-name:var(--font-geist-mono)] uppercase text-[var(--ink-muted)]',
        className || null
      )}
      style={{ fontSize: '8.5px', letterSpacing: '0.12em', ...style }}
      {...rest}
    >
      {children}
    </span>
  );
}

export default Card;
