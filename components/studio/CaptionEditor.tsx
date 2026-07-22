'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import type { TransformKind } from '@/lib/ai/types';
import { platformCharLimit } from '@/lib/packages/structured';
import { Card, cn } from '@/components/ui';

const CAP_ACTIONS: Array<{ kind: TransformKind; label: string }> = [
  { kind: 'rewrite', label: '↻ Rewrite' },
  { kind: 'shorten', label: 'Shorten' },
  { kind: 'expand', label: 'Expand' },
  { kind: 'bold', label: 'Bold tone' },
  { kind: 'translate', label: 'Translate' },
  { kind: 'improveCta', label: 'Improve CTA' },
  { kind: 'hashtags', label: '# Hashtags' },
];

export function CaptionEditor() {
  const caption = useStudioStore((s) => s.caption);
  const captionLive = useStudioStore((s) => s.captionLive);
  const capKey = useStudioStore((s) => s.capKey);
  const preview = useStudioStore((s) => s.preview);
  const transforming = useStudioStore((s) => s.transforming);
  const applyTransform = useStudioStore((s) => s.applyTransform);
  const editCaption = useStudioStore((s) => s.editCaption);

  const charCount = captionLive.length;
  const wordCount = captionLive.trim().length > 0 ? captionLive.trim().split(/\s+/).length : 0;
  const limit = platformCharLimit(preview);
  const overLimit = limit != null && charCount > limit;

  return (
    <Card padded={false} className="overflow-hidden">
      <div className="flex flex-wrap gap-[5px] border-b border-[var(--border-hairline)] px-3.5 py-2.5">
        {CAP_ACTIONS.map((a) => (
          <button
            key={a.kind}
            type="button"
            disabled={transforming}
            onClick={() => void applyTransform(a.kind)}
            className={cn(
              'rounded-full px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors duration-150',
              'bg-[var(--bg)] hover:bg-[rgba(11,126,133,.08)] hover:text-[var(--accent)] disabled:opacity-50'
            )}
          >
            {a.label}
          </button>
        ))}
      </div>
      <textarea
        key={capKey}
        aria-label="Caption"
        defaultValue={caption}
        onChange={(e) => editCaption(e.target.value)}
        className="w-full cursor-text px-4 py-3.5 text-[13.5px] leading-[1.6] text-[var(--ink)] outline-none bg-transparent resize-y border-none"
        style={{ whiteSpace: 'pre-wrap', minHeight: 120, fontFamily: 'inherit' }}
      />
      <div className="flex items-center border-t border-[var(--border-hairline)] px-3.5 py-2 text-[10.5px] text-[var(--ink-muted)]">
        <span className={overLimit ? 'font-semibold text-[#b91c1c]' : undefined}>
          {charCount} chars
          {limit != null ? ` / ${limit} ${preview.toUpperCase()} limit` : ''} · {wordCount} words
          {transforming ? ' · transforming…' : ''}
        </span>
        <span className="ml-auto flex items-center gap-[5px]">
          <svg width="11" height="11" viewBox="0 0 16 16" fill="var(--accent)">
            <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
          </svg>
          Edit — preview updates live
        </span>
      </div>
    </Card>
  );
}

export default CaptionEditor;
