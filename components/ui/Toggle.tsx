'use client';

import * as React from 'react';
import * as RadixSwitch from '@radix-ui/react-switch';
import { cn } from './cn';

export interface ToggleProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export function Toggle({ checked, onCheckedChange, disabled, className, id }: ToggleProps) {
  return (
    <RadixSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center transition-colors duration-150 data-[state=checked]:bg-[var(--accent)] data-[state=unchecked]:bg-[var(--border-strong)] data-[state=unchecked]:hover:bg-[var(--ink-faint)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1',
        className || null
      )}
      style={{ width: 26, height: 15, borderRadius: 'var(--radius-pill)' }}
    >
      <RadixSwitch.Thumb
        className="block bg-white shadow-sm transition-transform duration-150 data-[state=checked]:translate-x-[11px] data-[state=unchecked]:translate-x-[2px]"
        style={{ width: 11, height: 11, borderRadius: '50%' }}
      />
    </RadixSwitch.Root>
  );
}

export default Toggle;
