'use client';

import * as React from 'react';
import * as RadixSelect from '@radix-ui/react-select';
import { cn } from './cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  options?: SelectOption[];
  placeholder?: string;
  children?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Select…',
  children,
  className,
  disabled,
}: SelectProps) {
  return (
    <RadixSelect.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <RadixSelect.Trigger
        className={cn(
          'inline-flex items-center justify-between gap-2 bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] transition-colors duration-150 hover:border-[var(--border-strong)] data-[placeholder]:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]',
          className || null
        )}
        style={{
          borderRadius: 'var(--radius-input)',
          padding: '7px 10px',
          fontSize: '11.5px',
          height: 34,
        }}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronIcon />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          className="z-50 overflow-hidden bg-[var(--surface)] border border-[var(--border)]"
          style={{
            borderRadius: 'var(--radius-input)',
            boxShadow: 'var(--shadow-hover)',
          }}
        >
          <RadixSelect.Viewport className="p-1">
            {options
              ? options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))
              : children}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}

export function SelectItem({
  value,
  children,
  className,
}: {
  value: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <RadixSelect.Item
      value={value}
      className={cn(
        'relative flex cursor-pointer select-none items-center text-[var(--ink)] outline-none transition-colors duration-100 data-[highlighted]:bg-[var(--border-hairline)] data-[state=checked]:text-[var(--accent)]',
        className || null
      )}
      style={{
        borderRadius: 'calc(var(--radius-input) - 4px)',
        padding: '7px 10px',
        fontSize: '11.5px',
      }}
    >
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
    </RadixSelect.Item>
  );
}

function ChevronIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M2 3.5L5 6.5L8 3.5"
        stroke="var(--ink-muted)"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default Select;
