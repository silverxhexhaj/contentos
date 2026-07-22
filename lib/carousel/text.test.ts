import { describe, expect, it } from 'vitest';
import { wrapText } from '@/lib/carousel/text';

describe('wrapText', () => {
  it('wraps on spaces without exceeding the limit', () => {
    const lines = wrapText('the quick brown fox jumps over the lazy dog', 12);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(12);
    }
  });

  it('hard-breaks a single word longer than the limit', () => {
    const longWord = 'supercalifragilisticexpialidocious';
    const lines = wrapText(longWord, 10);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(10);
    }
    // Rejoining the hard-broken chunks reconstructs the original word.
    expect(lines.join('')).toBe(longWord);
  });

  it('returns an empty array for empty input', () => {
    expect(wrapText('', 10)).toEqual([]);
  });

  it('returns an empty array for whitespace-only input', () => {
    expect(wrapText('   \n\t  ', 10)).toEqual([]);
  });

  it('preserves word order', () => {
    const text = 'alpha beta gamma delta epsilon zeta';
    const lines = wrapText(text, 15);
    const words = lines.join(' ').split(/\s+/).filter(Boolean);
    expect(words).toEqual(text.split(' '));
  });

  it('never exceeds maxCharsPerLine for mixed short and long words', () => {
    const text = 'short words then a veryveryveryveryverylongwordindeed then more';
    const lines = wrapText(text, 10);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(10);
    }
  });
});
