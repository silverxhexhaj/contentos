'use client';

import * as React from 'react';
import * as RadixSlider from '@radix-ui/react-slider';
import { cn } from './cn';

export interface SliderProps {
  value: number[];
  onValueChange?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
}

export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  className,
}: SliderProps) {
  return (
    <RadixSlider.Root
      className={cn(
        'relative flex w-full touch-none select-none items-center',
        disabled && 'opacity-50 cursor-not-allowed',
        className || null
      )}
      style={{ height: 16 }}
      value={value}
      onValueChange={onValueChange}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
    >
      <RadixSlider.Track
        className="relative grow bg-[var(--border)]"
        style={{ height: 4, borderRadius: 'var(--radius-pill)' }}
      >
        <RadixSlider.Range
          className="absolute bg-[var(--accent)]"
          style={{ height: 4, borderRadius: 'var(--radius-pill)' }}
        />
      </RadixSlider.Track>
      <RadixSlider.Thumb
        className="block bg-white border-2 border-[var(--accent)] shadow-sm transition-transform duration-100 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1"
        style={{ width: 14, height: 14, borderRadius: '50%' }}
        aria-label="value"
      />
    </RadixSlider.Root>
  );
}

export default Slider;
