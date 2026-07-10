'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useStudioStore } from '@/lib/store/studioStore';

export function PatternInsight() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);

  const onGroup = () => {
    loadStudio({
      biz: 'vento',
      format: 'Carousel',
      prompt: 'Seria "Fuel your focus" — kafe × produktivitet, 5 pjesë',
      plats: ['ig'],
      generate: true,
    });
    router.push('/create');
  };

  return (
    <div
      style={{
        background: '#0b0f10',
        borderRadius: '16px',
        padding: '15px 17px',
        color: '#f3f6f6',
      }}
    >
      <div className="flex items-center gap-[7px] text-[12.5px] font-semibold">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="var(--accent-on-dark)">
          <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
        </svg>
        AI noticed a pattern
      </div>
      <div
        className="text-[11.5px] mt-[7px]"
        style={{ lineHeight: 1.55, color: 'rgba(243,246,246,.75)' }}
      >
        Two coffee-education ideas could become a 5-part &quot;Fuel your focus&quot; series for
        Vento Caffè.
      </div>
      <button
        type="button"
        onClick={onGroup}
        className="inline-block mt-2.5 text-[11px] font-semibold transition-colors"
        style={{
          padding: '6px 13px',
          background: 'var(--accent)',
          borderRadius: 9,
        }}
      >
        Group &amp; create carousel series
      </button>
    </div>
  );
}

export default PatternInsight;
