'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { SEED } from '@/lib/seed';
import { useIdeasStore } from '@/lib/store/ideasStore';
import { useAppStore } from '@/lib/store/appStore';
import { useStudioStore } from '@/lib/store/studioStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import type { BizId, SeedIdea } from '@/lib/seed/types';
import { Card } from '@/components/ui';

const GLYPHS: Record<string, string> = {
  note: 'M3 2.5 H9 V11.5 H3 Z M4.8 5 H7.2 M4.8 7 H7.2',
  url: 'M3 9 L9 3 M5.5 3 H9 V6.5',
  voice:
    'M4.8 2 H7.2 V6 A1.2 1.2 0 0 1 4.8 6 Z M3.5 5.5 A2.5 2.5 0 0 0 8.5 5.5 M6 8.5 V10.5',
  shot: 'M2 4 H4 L5 2.8 H7 L8 4 H10 V9.5 H2 Z M6 7.6 a1.4 1.4 0 1 0 0 -0.01',
  doc: 'M3 2 H7.5 L9.5 4 V11 H3 Z M7.5 2 V4',
};

const FORMAT_MAP: Record<string, string> = {
  Reel: 'Short video',
  Short: 'Short video',
  Carousel: 'Carousel',
  'LinkedIn post': 'LinkedIn post',
  'X thread': 'X thread',
  Post: 'Social post',
};

const PLATFORM_MAP: Record<string, string[]> = {
  Reel: ['ig'],
  Short: ['tt'],
  Carousel: ['ig'],
  'LinkedIn post': ['li'],
  'X thread': ['x'],
  Post: ['ig'],
};

function scoreColors(score: number): { bg: string; color: string } {
  if (score >= 85) return { bg: 'var(--accent)', color: '#f3f6f6' };
  if (score >= 75) return { bg: 'rgba(11,126,133,.12)', color: 'var(--accent)' };
  return { bg: 'var(--border-hairline)', color: 'var(--ink-muted)' };
}

export interface IdeaCardProps {
  idea: SeedIdea;
}

export function IdeaCard({ idea }: IdeaCardProps) {
  const router = useRouter();
  const removeIdea = useIdeasStore((s) => s.removeIdea);
  const showToast = useAppStore((s) => s.showToast);
  const loadStudio = useStudioStore((s) => s.loadStudio);

  // Resolve from the DB-backed store (user-created businesses too), SEED fallback.
  const biz =
    useBusinessStore((s) => s.businesses[idea.biz as BizId]) ?? SEED.businesses[idea.biz as BizId];
  const scoreStyle = scoreColors(idea.score);
  const glyph = GLYPHS[idea.kind] || GLYPHS.note;

  const onCreate = () => {
    const format = FORMAT_MAP[idea.fmt] ?? 'Social post';
    const plats = PLATFORM_MAP[idea.fmt] ?? ['ig'];
    loadStudio({
      prompt: idea.text,
      biz: idea.biz,
      format,
      plats,
      generate: true,
    });
    router.push('/create');
  };

  const onPlan = () => {
    showToast(`Slotted into ${biz?.name ?? idea.biz}'s weekly plan`);
  };

  const onDismiss = () => {
    removeIdea(idea.id);
  };

  return (
    <Card
      hoverable
      className="flex flex-col gap-[9px]"
      style={{ borderRadius: '15px', padding: '13px 15px' }}
    >
      <div className="flex items-start gap-2.5">
        <div
          className="shrink-0 grid place-items-center"
          style={{
            width: 28,
            height: 28,
            borderRadius: 9,
            background: 'var(--border-hairline)',
          }}
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 12 12"
            fill="none"
            stroke="var(--ink-secondary)"
            strokeWidth={1.2}
            strokeLinejoin="round"
          >
            <path d={glyph} />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold leading-[1.35] text-[var(--ink)]">
            {idea.text}
          </div>
          <div className="text-[10.5px] mt-0.5 text-[var(--ink-muted)]">
            {idea.src} · <span className="text-[var(--accent)]">{idea.angle}</span>
          </div>
        </div>
        <span
          title="Content potential score"
          className="shrink-0 font-[family-name:var(--font-geist-mono)] text-[11px] font-semibold"
          style={{
            borderRadius: 8,
            padding: '4px 8px',
            background: scoreStyle.bg,
            color: scoreStyle.color,
          }}
        >
          {idea.score}
        </span>
      </div>
      <div className="flex items-center gap-[7px]">
        <span
          className="inline-grid place-items-center text-[7px] font-semibold shrink-0"
          style={{
            width: 15,
            height: 15,
            borderRadius: 5,
            background: biz?.color ?? '#647070',
            color: '#f3f6f6',
          }}
        >
          {biz?.short ?? '?'}
        </span>
        <span className="text-[10.5px] text-[var(--ink-muted)]">{biz?.name ?? idea.biz}</span>
        <span
          className="text-[10px] font-semibold"
          style={{
            padding: '2px 9px',
            background: 'var(--border-hairline)',
            borderRadius: 999,
            color: 'var(--ink-secondary)',
          }}
        >
          {idea.fmt}
        </span>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onCreate}
          className="text-[11px] font-semibold rounded-full transition-colors"
          style={{
            color: '#f3f6f6',
            background: 'var(--accent)',
            padding: '4px 12px',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
        >
          Create content
        </button>
        <button
          type="button"
          onClick={onPlan}
          className="text-[11px] font-semibold rounded-full transition-colors"
          style={{
            color: 'var(--accent)',
            border: '1px solid rgba(11,126,133,.35)',
            padding: '4px 11px',
          }}
        >
          Plan
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss idea"
          className="text-[12px] transition-colors"
          style={{ color: 'var(--ink-muted)', padding: '2px 5px' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--danger)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--ink-muted)')}
        >
          ✕
        </button>
      </div>
    </Card>
  );
}

export default IdeaCard;
