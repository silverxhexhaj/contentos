'use client';

import { useStudioStore } from '@/lib/store/studioStore';
import { Card, Eyebrow } from '@/components/ui';

export function HookCard() {
  const hooks = useStudioStore((s) => s.hooks);
  const hookIdx = useStudioStore((s) => s.hookIdx);
  const transforming = useStudioStore((s) => s.transforming);
  const regenHook = useStudioStore((s) => s.regenHook);

  const hookText = hooks.length > 0 ? hooks[hookIdx % hooks.length] : '';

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
        onClick={() => void regenHook()}
        disabled={transforming}
        title="Regenerate this hook with AI"
        aria-label="Regenerate hook"
        className="shrink-0 rounded-full border border-[var(--border-strong)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--ink-muted)] transition-colors duration-150 hover:border-[rgba(11,126,133,.4)] hover:text-[var(--accent)] disabled:opacity-50"
      >
        {transforming ? '…' : '↻ Regen'}
      </button>
    </Card>
  );
}

export default HookCard;
