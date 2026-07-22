import { describe, expect, it } from 'vitest';
import { formatUsd, planLabel } from '@/lib/billing/usage';

describe('formatUsd', () => {
  it('formats a two-decimal value', () => {
    expect(formatUsd(1.23)).toBe('$1.23');
  });

  it('formats zero', () => {
    expect(formatUsd(0)).toBe('$0.00');
  });

  it('rounds to two decimals', () => {
    expect(formatUsd(1.238)).toBe('$1.24');
    expect(formatUsd(2.349)).toBe('$2.35');
  });

  it('pads a single-decimal value', () => {
    expect(formatUsd(3.5)).toBe('$3.50');
  });

  it('handles larger amounts', () => {
    expect(formatUsd(1234.5)).toBe('$1234.50');
  });

  it('treats non-finite or negative input as zero', () => {
    expect(formatUsd(Number.NaN)).toBe('$0.00');
    expect(formatUsd(-4)).toBe('$0.00');
  });
});

describe('planLabel', () => {
  it('capitalizes free', () => {
    expect(planLabel('free')).toBe('Free');
  });

  it('capitalizes pro', () => {
    expect(planLabel('pro')).toBe('Pro');
  });

  it('falls back to Free for unknown/empty input', () => {
    expect(planLabel('')).toBe('Free');
    expect(planLabel('mystery')).toBe('Mystery');
  });
});
