/**
 * Pure text-wrapping core for the carousel renderer. No DOM/canvas
 * dependency so it can be unit tested directly (canvas rendering in
 * `lib/carousel/render.ts` calls this to lay out slide body copy).
 */

/**
 * Word-wrap `text` to lines of at most `maxCharsPerLine`; hard-breaks words
 * longer than the limit. Empty or whitespace-only input returns `[]`.
 */
export function wrapText(text: string, maxCharsPerLine: number): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const limit = Math.max(1, Math.floor(maxCharsPerLine));
  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > limit) {
      // Flush whatever we were building, then hard-break this long word.
      if (current) {
        lines.push(current);
        current = '';
      }
      let remaining = word;
      while (remaining.length > limit) {
        lines.push(remaining.slice(0, limit));
        remaining = remaining.slice(limit);
      }
      current = remaining;
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= limit) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines;
}
