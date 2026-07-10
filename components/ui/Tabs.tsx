'use client';

import * as React from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from './cn';

export interface TabItem {
  value: string;
  label: string;
}

export interface TabsProps {
  tabs: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

export function Tabs({ tabs, value, onValueChange, className }: TabsProps) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange} className={className}>
      <RadixTabs.List className="flex items-center gap-5 border-b border-[var(--border)]">
        {tabs.map((tab) => (
          <RadixTabs.Trigger
            key={tab.value}
            value={tab.value}
            className={cn(
              'relative -mb-px cursor-pointer border-b-2 border-transparent text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink)] data-[state=active]:border-[var(--accent)] data-[state=active]:text-[var(--accent)] focus:outline-none'
            )}
            style={{ padding: '8px 2px', fontSize: 12.5, fontWeight: 500 }}
          >
            {tab.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
    </RadixTabs.Root>
  );
}

export interface SegmentedOption {
  value: string;
  label: string;
}

export interface SegmentedTabsProps {
  options: SegmentedOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

export function SegmentedTabs({ options, value, onValueChange, className }: SegmentedTabsProps) {
  return (
    <div
      className={cn('inline-flex items-center bg-[var(--border)]', className || null)}
      style={{ borderRadius: 'var(--radius-pill)', padding: 3, gap: 2 }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onValueChange(opt.value)}
            className={cn(
              'cursor-pointer transition-colors duration-150',
              active
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                : 'bg-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
            )}
            style={{
              borderRadius: 'var(--radius-pill)',
              padding: '5px 12px',
              fontSize: 11.5,
              fontWeight: 500,
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
