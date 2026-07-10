'use client';

import * as React from 'react';
import { cn } from './cn';

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  kbd?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  kbd,
  className,
  style,
  ...rest
}: SearchInputProps) {
  return (
    <div
      className={cn(
        'group flex items-center gap-2 bg-[var(--surface)] border border-[var(--border)] transition-colors duration-150 focus-within:border-[var(--border-strong)] hover:border-[var(--border-strong)]',
        className || null
      )}
      style={{ borderRadius: 'var(--radius-input)', padding: '7px 10px', height: 34, ...style }}
    >
      <MagnifierIcon />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
        style={{ fontSize: '11.5px' }}
        {...rest}
      />
      {kbd ? (
        <span
          className="shrink-0 text-[var(--ink-muted)] border border-[var(--border)] bg-[var(--border-hairline)]"
          style={{
            fontSize: '9px',
            padding: '2px 5px',
            borderRadius: '5px',
            fontFamily: 'var(--font-geist-mono)',
          }}
        >
          {kbd}
        </span>
      ) : null}
    </div>
  );
}

function MagnifierIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <circle cx="7" cy="7" r="5" stroke="var(--ink-muted)" strokeWidth="1.4" />
      <path d="M11 11L14.5 14.5" stroke="var(--ink-muted)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default SearchInput;
