'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Skeleton, cn } from '@/components/ui';
import { HookCard } from './HookCard';
import { CaptionEditor } from './CaptionEditor';
import { VisualCard } from './VisualCard';

function SparkleIcon({ size = 22, color = 'var(--accent)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill={color}>
      <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
    </svg>
  );
}

function EmptyState() {
  const biz = useStudioStore((s) => s.biz);
  const setField = useStudioStore((s) => s.setField);
  const generate = useStudioStore((s) => s.generate);

  const storeBiz = useBusinessStore((s) => s.businesses[biz as BizId]);
  const business = storeBiz ?? SEED.businesses[biz as BizId];
  const examples = business?.prompts ?? [];

  function useExample(text: string) {
    setField({ prompt: text });
    generate();
  }

  return (
    <div className="animate-[fadeIn_.3s_ease] px-5 pb-6 pt-[88px] text-center">
      <div
        className="mx-auto mb-4 grid place-items-center rounded-2xl bg-[var(--surface)]"
        style={{ width: 52, height: 52, boxShadow: 'var(--shadow-card)' }}
      >
        <SparkleIcon />
      </div>
      <div className="text-[15px] font-semibold text-[var(--ink)]">
        Describe your idea, then Generate
      </div>
      <div
        className="mx-auto mt-[5px] text-[12px] text-[var(--ink-muted)]"
        style={{ maxWidth: 340 }}
      >
        The AI writes in {business?.name ?? biz}&apos;s voice using its pillars, audience and offers.
      </div>
      <div
        className="mx-auto mt-[22px] flex flex-col gap-[7px]"
        style={{ maxWidth: 380 }}
      >
        {examples.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => useExample(t)}
            className="flex items-center gap-2 rounded-[11px] border border-[var(--border)] bg-[var(--surface)] px-[13px] py-[9px] text-left text-[12px] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[rgba(11,126,133,.4)] hover:text-[var(--ink)]"
          >
            <span className="text-[var(--accent)]">→</span>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

function GeneratingState() {
  const biz = useStudioStore((s) => s.biz);
  const model = useStudioStore((s) => s.model);
  const storeBiz = useBusinessStore((s) => s.businesses[biz as BizId]);
  const business = storeBiz ?? SEED.businesses[biz as BizId];

  return (
    <div className="flex animate-[fadeIn_.2s_ease] flex-col gap-3 pt-4">
      <div className="flex items-center gap-[9px] text-[12px] font-semibold text-[var(--accent)]">
        <span
          className="inline-block rounded-full bg-[var(--accent)]"
          style={{ width: 7, height: 7, animation: 'pulseDot 1s infinite' }}
        />
        Writing in {business?.name ?? biz}&apos;s voice — {model}
      </div>
      <Skeleton height={64} radius={14} />
      <Skeleton height={150} radius={14} />
      <Skeleton height={92} radius={14} />
    </div>
  );
}

function GeneratedState() {
  const version = useStudioStore((s) => s.version);
  const model = useStudioStore((s) => s.model);
  const lang = useStudioStore((s) => s.lang);
  const setVersion = useStudioStore((s) => s.setVersion);
  const generate = useStudioStore((s) => s.generate);
  const setField = useStudioStore((s) => s.setField);
  const showToast = useAppStore.getState().showToast;

  return (
    <div className="flex animate-[fadeUp_.3s_ease] flex-col gap-3.5">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3].map((n) => {
          const active = version === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => setVersion(n as 1 | 2 | 3)}
              className={cn(
                'rounded-full px-3 py-[5px] text-[11.5px] font-semibold border transition-colors duration-150',
                active
                  ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]'
                  : 'bg-transparent text-[var(--ink-secondary)] border-[var(--border)] hover:border-[var(--border-strong)]'
              )}
            >
              V{n}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => generate()}
          className="rounded-full border border-dashed border-[var(--ink-faint)] px-2.5 py-[5px] text-[11.5px] font-semibold text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          ↻ Regenerate
        </button>
        <span className="ml-auto text-[10.5px] text-[var(--ink-muted)]">
          {model} · {lang}
        </span>
      </div>

      <HookCard />
      <CaptionEditor />
      <VisualCard />

      <div className="flex items-center gap-2 px-1 py-0.5">
        <span className="shrink-0 text-[11px] text-[var(--ink-muted)]">Adapt for</span>
        {SEED.platforms.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setField({ preview: p.id });
              showToast(`Adapted for ${p.name}`);
            }}
            className="flex items-center gap-[5px] rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[rgba(11,126,133,.4)] hover:text-[var(--accent)]"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Canvas() {
  const generating = useStudioStore((s) => s.generating);
  const generated = useStudioStore((s) => s.generated);

  let content: React.ReactNode;
  if (generating) {
    content = <GeneratingState />;
  } else if (generated) {
    content = <GeneratedState />;
  } else {
    content = <EmptyState />;
  }

  return (
    <div
      className="flex-1 overflow-auto"
      style={{ minWidth: 430, background: 'var(--bg)' }}
    >
      <div
        className="mx-auto flex flex-col gap-3.5"
        style={{ maxWidth: 600, padding: '24px 24px 48px' }}
      >
        {content}
      </div>
    </div>
  );
}

export default Canvas;
