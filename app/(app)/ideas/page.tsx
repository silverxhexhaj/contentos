'use client';

import { useIdeasStore } from '@/lib/store/ideasStore';
import { CaptureBar, IdeaCard, WeeklyPlan, PatternInsight } from '@/components/ideas';

export default function IdeasPage() {
  const ideas = useIdeasStore((s) => s.ideas);

  return (
    <div
      style={{
        maxWidth: 1180,
        margin: '0 auto',
        padding: '20px 32px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div className="flex items-center gap-3">
        <span className="text-[18px] font-semibold text-[var(--ink)]" style={{ letterSpacing: '-0.015em' }}>
          Ideas
        </span>
        <span className="text-[11.5px] text-[var(--ink-muted)]">{ideas.length} in inbox</span>
        <span className="ml-auto text-[11px] text-[var(--ink-muted)]">
          AI scores potential, suggests the business &amp; format
        </span>
      </div>

      <CaptureBar />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1.55fr) minmax(0,1fr)',
          gap: 14,
          alignItems: 'start',
        }}
      >
        <div className="flex flex-col gap-[9px]">
          {ideas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} />
          ))}
        </div>
        <div className="flex flex-col gap-3.5">
          <WeeklyPlan />
          <PatternInsight />
        </div>
      </div>
    </div>
  );
}
