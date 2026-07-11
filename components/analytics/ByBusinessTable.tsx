'use client';

import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { useAppStore } from '@/lib/store/appStore';

const BEST_FORMAT: Record<BizId, string> = {
  vento: 'Reels · 09:30',
  limited: 'LinkedIn · 12:00',
  amvisa: 'Shorts · 17:45',
  personal: 'Threads · 09:00',
};

export function ByBusinessTable() {
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const bizIds = Object.keys(SEED.businesses) as BizId[];

  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>By business</div>
      <div
        className="font-[family-name:var(--font-geist-mono)] grid"
        style={{
          gridTemplateColumns: '1.4fr 0.8fr 0.8fr 0.8fr 1fr',
          gap: 8,
          padding: '6px 0',
          fontSize: 8,
          letterSpacing: '0.1em',
          color: 'var(--ink-muted)',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <span>BUSINESS</span>
        <span>FOLLOWERS</span>
        <span>ENG.</span>
        <span>REACH</span>
        <span>BEST FORMAT</span>
      </div>
      {bizIds.map((id) => {
        const biz = SEED.businesses[id];
        const kpis = SEED.analytics.kpis[id];
        return (
          <div
            key={id}
            onClick={() => setWorkspace(id)}
            className="grid items-center cursor-pointer hover:bg-[var(--bg)]"
            style={{
              gridTemplateColumns: '1.4fr 0.8fr 0.8fr 0.8fr 1fr',
              gap: 8,
              padding: '9px 0',
              borderBottom: '1px solid var(--border-hairline)',
              fontSize: 12,
            }}
          >
            <span className="flex items-center" style={{ gap: 7, fontWeight: 500 }}>
              <span
                className="grid place-items-center"
                style={{
                  width: 15,
                  height: 15,
                  borderRadius: 5,
                  background: biz.color,
                  color: 'var(--bg)',
                  fontSize: 7,
                  fontWeight: 600,
                }}
              >
                {biz.short}
              </span>
              {biz.name}
            </span>
            <span className="font-[family-name:var(--font-geist-mono)]" style={{ fontSize: 11 }}>
              {kpis?.fol ?? '—'}
            </span>
            <span className="font-[family-name:var(--font-geist-mono)]" style={{ fontSize: 11, color: 'var(--accent)' }}>
              {kpis?.er ?? '—'}
            </span>
            <span className="font-[family-name:var(--font-geist-mono)]" style={{ fontSize: 11 }}>
              {kpis?.reach ?? '—'}
            </span>
            <span style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>{BEST_FORMAT[id]}</span>
          </div>
        );
      })}
    </div>
  );
}

export default ByBusinessTable;
