'use client';

import { Button, Card } from '@/components/ui';
import type { SeedSkill } from '@/lib/seed/types';
import { useBusinessStore } from '@/lib/store/businessStore';

export interface SkillCardProps {
  skill: SeedSkill;
  isFav: boolean;
  onToggleFav: () => void;
  onUse: () => void;
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
}

export function SkillCard({ skill, isFav, onToggleFav, onUse }: SkillCardProps) {
  const biz = useBusinessStore((s) => (skill.biz ? s.businesses[skill.biz] ?? null : null));

  return (
    <Card
      hoverable
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        padding: '15px 16px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div
          style={{
            width: 32,
            height: 32,
            flex: 'none',
            borderRadius: 10,
            background: 'rgba(11,126,133,.09)',
            display: 'grid',
            placeItems: 'center',
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--accent)',
          }}
        >
          {initials(skill.name)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.3 }}>{skill.name}</div>
          <div
            style={{
              fontSize: 9.5,
              color: 'var(--ink-muted)',
              marginTop: 2,
              fontFamily: 'var(--font-geist-mono)',
              letterSpacing: '.04em',
              textTransform: 'uppercase',
            }}
          >
            {skill.category}
          </div>
        </div>
        <span
          onClick={onToggleFav}
          role="button"
          aria-pressed={isFav}
          style={{
            cursor: 'pointer',
            fontSize: 14,
            color: isFav ? 'var(--accent)' : 'var(--border-strong)',
            lineHeight: 1,
          }}
        >
          ★
        </span>
      </div>
      <div style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--ink-secondary)', minHeight: 32 }}>
        {skill.description}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10, color: 'var(--ink-muted)' }}>
        <div>
          <span
            style={{
              fontFamily: 'var(--font-geist-mono)',
              fontSize: 8,
              letterSpacing: '.08em',
              color: 'var(--ink-muted)',
            }}
          >
            IN&nbsp;&nbsp;
          </span>
          {skill.inputs}
        </div>
        <div>
          <span
            style={{
              fontFamily: 'var(--font-geist-mono)',
              fontSize: 8,
              letterSpacing: '.08em',
              color: 'var(--ink-muted)',
            }}
          >
            OUT&nbsp;
          </span>
          {skill.outputs}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 2 }}>
        <Button
          variant="ghost"
          size="sm"
          onClick={onUse}
          fullWidth
          style={{
            color: 'var(--accent)',
            background: 'rgba(11,126,133,.08)',
          }}
        >
          Use skill
        </Button>
        <div
          title={biz ? `Assigned to ${biz.name}` : 'Assign to a business'}
          style={{
            width: 22,
            height: 22,
            flex: 'none',
            borderRadius: 7,
            background: biz ? biz.color : 'transparent',
            color: '#f3f6f6',
            display: 'grid',
            placeItems: 'center',
            fontSize: 8,
            fontWeight: 600,
            border: biz ? '1px dashed transparent' : '1px dashed var(--border-strong)',
          }}
        >
          {biz ? biz.short : '+'}
        </div>
      </div>
    </Card>
  );
}

export default SkillCard;
