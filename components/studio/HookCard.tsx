'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Card, Eyebrow } from '@/components/ui';

export function HookCard() {
  const hooks = useStudioStore((s) => s.hooks);
  const hookIdx = useStudioStore((s) => s.hookIdx);
  const biz = useStudioStore((s) => s.biz);
  const regenHook = useStudioStore((s) => s.regenHook);

  const fallback = SEED.generations[biz as BizId]?.hook ?? '';
  const hookText = hooks.length > 0 ? hooks[hookIdx % 3] : fallback;

  return (
    <Card
      className="flex items-start gap-2.5"
      style={{ padding: '13px 16px' }}
    >
      <div className="min-w-0 flex-1">
        <Eyebrow className="mb-[5px] block text-[var(--accent)]">HOOK</Eyebrow>
        <div className="text-[14px] font-semibold leading-[1.35] tracking-[-0.01em] text-[var(--ink)]">
          {hookText}
        </div>
      </div>
      <button
        type="button"
        onClick={() => regenHook()}
        title="Regenerate this section"
        className="shrink-0 rounded-full border border-[var(--border-strong)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--ink-muted)] transition-colors duration-150 hover:border-[rgba(11,126,133,.4)] hover:text-[var(--accent)]"
      >
        ↻ Section
      </button>
    </Card>
  );
}

export default HookCard;
