'use client';

import * as React from 'react';
import { SEED } from '@/lib/seed';
import { useAppStore } from '@/lib/store/appStore';
import type { BizId } from '@/lib/seed/types';
import { Card } from '@/components/ui';

type PlanRow = [string, string, string];

const PLANS: Record<'vento' | 'limited' | 'amvisa' | 'personal', PlanRow[]> = {
  vento: [
    ['Mon', 'Reel — morning ritual POV', 'Ritual'],
    ['Tue', 'Carousel — brew education', 'Education'],
    ['Wed', 'Story — subscriber repost', 'Ritual'],
    ['Thu', 'Post — Yirgacheffe origin', 'Origin'],
    ['Fri', 'Offer — roast drop reminder', 'Offers'],
  ],
  limited: [
    ['Mon', 'LinkedIn — case study teardown', 'Case studies'],
    ['Tue', 'X thread — 14-day playbook', 'Process'],
    ['Wed', 'LinkedIn — contrarian POV', 'POV'],
    ['Thu', 'Story — team culture', 'Culture'],
    ['Fri', 'LinkedIn — hiring push', 'Culture'],
  ],
  amvisa: [
    ['Mon', 'Short — blender demo', 'Utility'],
    ['Tue', 'Post — home hack', 'Hacks'],
    ['Wed', 'Carousel — para & pas', 'Proof'],
    ['Thu', 'Short — restock ASMR', 'Utility'],
    ['Fri', 'Post — weekend deals', 'Offers'],
  ],
  personal: [
    ['Mon', 'X — weekly numbers', 'Build in public'],
    ['Tue', 'LinkedIn — lesson learned', 'Lessons'],
    ['Wed', 'YT Short — system tour', 'AI systems'],
    ['Thu', 'X thread — breakdown', 'AI systems'],
    ['Fri', 'LinkedIn — reflection', 'Lessons'],
  ],
};

export function WeeklyPlan() {
  const workspace = useAppStore((s) => s.workspace);
  const showToast = useAppStore((s) => s.showToast);

  const pb = (workspace === 'all' ? 'vento' : workspace) as BizId;
  const biz = SEED.businesses[pb];
  const rows = PLANS[pb as keyof typeof PLANS] ?? PLANS.vento;

  return (
    <Card style={{ borderRadius: '16px', padding: '15px 17px' }}>
      <div className="flex items-center gap-2 mb-[9px]">
        <span
          className="inline-grid place-items-center text-[8px] font-semibold"
          style={{
            width: 18,
            height: 18,
            borderRadius: 6,
            background: biz?.color ?? '#647070',
            color: '#f3f6f6',
          }}
        >
          {biz?.short ?? '?'}
        </span>
        <span className="text-[13px] font-semibold text-[var(--ink)]">
          Weekly plan — {biz?.name ?? pb}
        </span>
      </div>
      {rows.map(([d, t, p], idx) => (
        <div
          key={idx}
          className="flex items-center gap-2.5"
          style={{
            padding: '8px 0',
            borderTop: '1px solid var(--border-hairline)',
          }}
        >
          <span
            className="font-[family-name:var(--font-geist-mono)] text-[9.5px] text-[var(--ink-muted)]"
            style={{ width: 32 }}
          >
            {d}
          </span>
          <span className="flex-1 text-[12px] font-medium text-[var(--ink)]">{t}</span>
          <span
            className="text-[9px] font-semibold"
            style={{
              padding: '2px 8px',
              background: 'rgba(11,126,133,.08)',
              color: 'var(--accent)',
              borderRadius: 999,
            }}
          >
            {p}
          </span>
        </div>
      ))}
      <button
        type="button"
        onClick={() => showToast("Draft plan for next week created from pillars + best times")}
        className="w-full mt-2.5 text-center text-[11.5px] font-semibold transition-colors"
        style={{
          border: '1px dashed rgba(11,126,133,.45)',
          borderRadius: 10,
          padding: 8,
          color: 'var(--accent)',
        }}
      >
        Build next week&apos;s plan with AI
      </button>
    </Card>
  );
}

export default WeeklyPlan;
