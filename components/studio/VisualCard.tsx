'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Card, Eyebrow, cn } from '@/components/ui';

const RATIOS: Array<{ id: string; label: string; pad: string }> = [
  { id: '1:1', label: '1:1', pad: '100%' },
  { id: '4:5', label: '4:5', pad: '125%' },
  { id: '9:16', label: '9:16', pad: '165%' },
];

const STRIPE_BG =
  'repeating-linear-gradient(-45deg, var(--border) 0px, var(--border) 6px, var(--bg) 6px, var(--bg) 12px)';

function SparkleIcon({ color = 'var(--accent)' }: { color?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill={color}>
      <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
    </svg>
  );
}

const QUICK_EDITS = ['Crop', 'Remove BG', 'Text overlay', 'Style preset'];

export function VisualCard() {
  const biz = useStudioStore((s) => s.biz);
  const format = useStudioStore((s) => s.format);
  const imgRatio = useStudioStore((s) => s.imgRatio);
  const imgGen = useStudioStore((s) => s.imgGen);
  const imgUrl = useStudioStore((s) => s.imgUrl);
  const imgGenLoading = useStudioStore((s) => s.imgGenLoading);
  const captionLive = useStudioStore((s) => s.captionLive);
  const setRatio = useStudioStore((s) => s.setRatio);
  const genImage = useStudioStore((s) => s.genImage);

  const showToast = useAppStore.getState().showToast;

  const activeRatio = RATIOS.find((r) => r.id === imgRatio) ?? RATIOS[1];
  const isCarousel = format === 'Carousel';

  const fallbackCap = SEED.generations[biz as BizId]?.cap ?? '';
  const source = captionLive || fallbackCap;
  const slides = source
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 5);

  return (
    <Card className="flex flex-col gap-2.5" style={{ padding: '14px 16px' }}>
      <div className="flex items-center">
        <Eyebrow>VISUAL</Eyebrow>
        <div className="ml-auto flex gap-1">
          {RATIOS.map((r) => {
            const active = r.id === imgRatio;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setRatio(r.id)}
                className={cn(
                  'rounded-full px-[9px] py-[3px] text-[10.5px] font-semibold transition-colors duration-150',
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'bg-[var(--bg)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
                )}
                style={{ fontFamily: 'var(--font-geist-mono)' }}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-start gap-3">
        <div className="w-[190px] shrink-0">
          <div
            className="relative w-full overflow-hidden rounded-xl"
            style={{
              paddingTop: activeRatio.pad,
              background: imgUrl ? 'var(--bg)' : STRIPE_BG,
            }}
          >
            {imgUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imgUrl}
                alt="Generated brand visual"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div
                className="absolute inset-0 grid place-items-center text-center px-2"
                style={{
                  fontFamily: 'var(--font-geist-mono)',
                  fontSize: 9,
                  letterSpacing: '0.08em',
                  color: 'rgba(11,15,16,.45)',
                }}
              >
                {imgGen ? 'AI IMAGE · BRAND PRESET' : 'IMAGE PLACEHOLDER'}
              </div>
            )}
            {imgGenLoading ? (
              <div
                className="absolute inset-0 grid place-items-center"
                style={{ background: 'rgba(243,246,246,.72)' }}
              >
                <span
                  className="animate-pulse text-[9px] font-semibold"
                  style={{
                    fontFamily: 'var(--font-geist-mono)',
                    letterSpacing: '0.08em',
                    color: 'var(--accent)',
                  }}
                >
                  GENERATING…
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <button
            type="button"
            onClick={() => genImage()}
            disabled={imgGenLoading}
            className="flex items-center gap-[7px] rounded-[10px] px-[11px] py-1.5 text-left text-[11.5px] font-semibold text-[var(--accent)] transition-colors duration-150 disabled:opacity-60"
            style={{ background: 'rgba(11,126,133,.08)' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(11,126,133,.14)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(11,126,133,.08)')}
          >
            <SparkleIcon />
            {imgGenLoading
              ? 'Generating…'
              : imgUrl
                ? 'Regenerate image'
                : 'Generate image — brand style'}
          </button>
          <button
            type="button"
            onClick={() => showToast('Opening Media Library…')}
            className="rounded-[10px] bg-[var(--bg)] px-[11px] py-1.5 text-left text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--border-hairline)]"
          >
            Replace from Media Library
          </button>
          <div className="flex flex-wrap gap-[5px]">
            {QUICK_EDITS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => showToast(`${label} applied`)}
                className="rounded-full bg-[var(--bg)] px-[9px] py-1 text-[10.5px] text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--border-hairline)]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isCarousel ? (
        <div className="border-t border-[var(--border-hairline)] pt-2.5">
          <Eyebrow className="mb-2 block">SLIDES</Eyebrow>
          <div className="flex gap-[7px] overflow-auto pb-1">
            {slides.map((text, i) => (
              <div key={i} className="w-[76px] shrink-0 cursor-pointer">
                <div
                  className="flex items-end rounded-[9px] border-[1.5px] border-[var(--border-strong)] bg-[var(--bg)] p-1.5"
                  style={{ width: 76, height: 95 }}
                >
                  <span
                    className="overflow-hidden text-[7.5px] leading-[1.3] text-[rgba(11,15,16,.6)]"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {text}
                  </span>
                </div>
                <div
                  className="mt-1 text-center text-[8.5px] text-[var(--ink-muted)]"
                  style={{ fontFamily: 'var(--font-geist-mono)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => showToast('Slide added')}
              className="grid shrink-0 place-items-center rounded-[9px] border-[1.5px] border-dashed border-[var(--ink-faint)] text-[18px] text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]"
              style={{ width: 76, height: 95 }}
            >
              +
            </button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

export default VisualCard;
