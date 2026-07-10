'use client';

import * as React from 'react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
  children?: React.ReactNode;
}

const base =
  'inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1';

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12px]',
  md: 'h-9 px-4 text-[13px]',
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] shadow-[var(--shadow-accent)]',
  secondary:
    'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)] hover:bg-[var(--border-hairline)] hover:border-[var(--border-strong)]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)] hover:text-[var(--ink)]',
  danger:
    'text-white bg-[var(--danger)] hover:opacity-90',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  fullWidth,
  disabled,
  className,
  children,
  style,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={cn(
        base,
        sizeClasses[size],
        variantClasses[variant],
        fullWidth && 'w-full',
        className || null
      )}
      style={{ borderRadius: 'var(--radius-input)', ...style }}
      {...rest}
    >
      {leftIcon ? <span className="inline-flex shrink-0 items-center">{leftIcon}</span> : null}
      {children}
    </button>
  );
}

export default Button;
