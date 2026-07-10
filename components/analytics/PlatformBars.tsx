'use client';

import { SEED } from '@/lib/seed';
import type { AnalyticsPlatformShare } from '@/lib/seed/types';
import { platformMeta } from '@/lib/posts/decorate';

export interface PlatformBarsProps {
  plats: AnalyticsPlatformShare[];
  rangeLabel: string;
}

export function PlatformBars({ plats, rangeLabel }: PlatformBarsProps) {
  const maxV = Math.max(...plats.map((p) => p.v), 1);

  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 11 }}>Engagement by platform</div>
      {plats.map((p) => {
        const meta = platformMeta(p.pl) ?? SEED.platforms.find((x) => x.id === p.pl);
        const color = meta?.color ?? '#101013';
        const glyph = meta?.glyph ?? '';
        return (
          <div key={p.pl} className="flex items-center" style={{ gap: 9, marginBottom: 9 }}>
            <div
              className="grid place-items-center flex-none"
              style={{ width: 19, height: 19, borderRadius: 6, background: color }}
            >
              <svg width={10} height={10} viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round">
                <path d={glyph} />
              </svg>
            </div>
            <div className="flex-1" style={{ height: 7, background: 'var(--border-hairline)', borderRadius: 99 }}>
              <div style={{ height: 7, width: `${(p.v / maxV) * 100}%`, background: color, borderRadius: 99 }} />
            </div>
            <span
              className="font-[family-name:var(--font-geist-mono)] text-right"
              style={{ width: 34, fontSize: 10, color: 'var(--ink-secondary)' }}
            >
              {p.v}%
            </span>
          </div>
        );
      })}
      <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 4 }}>
        Share of total engagement, {rangeLabel}
      </div>
    </div>
  );
}

export default PlatformBars;
