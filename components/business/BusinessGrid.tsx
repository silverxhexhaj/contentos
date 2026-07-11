'use client';

import { useMemo, useState } from 'react';
import { useBusinessStore } from '@/lib/store/businessStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Card } from '@/components/ui';
import NewBusinessModal from './NewBusinessModal';

interface BusinessGridProps {
  onSelect: (id: BizId) => void;
}

const SPARK_HEIGHTS = [40, 55, 48, 62, 58, 70, 66, 82, 76, 92];

function platformMeta(pl: string) {
  return SEED.platforms.find((p) => p.id === pl);
}

export default function BusinessGrid({ onSelect }: BusinessGridProps) {
  const businesses = useBusinessStore((s) => s.businesses);
  const posts = usePostsStore((s) => s.posts);
  const [addOpen, setAddOpen] = useState(false);

  const ids = Object.keys(businesses) as BizId[];
  const totalAccounts = useMemo(
    () => ids.reduce((sum, id) => sum + (businesses[id]?.accounts?.length ?? 0), 0),
    [ids, businesses]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <NewBusinessModal open={addOpen} onOpenChange={setAddOpen} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Businesses</span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          {ids.length} workspaces · {totalAccounts} connected accounts
        </span>
        <span style={{ flex: 1 }} />
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          style={{
            marginLeft: 'auto',
            padding: '7px 14px',
            background: 'var(--accent)',
            color: '#f3f6f6',
            borderRadius: 10,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            border: 'none',
            boxShadow: '0 2px 10px rgba(11,126,133,.3)',
          }}
        >
          + Add business
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {ids.map((id) => {
          const biz = businesses[id];
          const kpi = SEED.analytics.kpis[id];
          const weekPosts = posts.filter((p) => p.biz === id);
          const scheduled = weekPosts.filter(
            (p) => p.status === 'scheduled' || p.status === 'ready' || p.status === 'progress'
          ).length;
          const drafts = weekPosts.filter(
            (p) => p.status === 'draft' || p.status === 'idea' || p.status === 'failed'
          ).length;

          return (
            <Card
              key={id}
              hoverable
              onClick={() => onSelect(id)}
              style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 13, cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    flex: 'none',
                    borderRadius: 12,
                    background: biz.color,
                    color: '#f3f6f6',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 16,
                    fontWeight: 600,
                  }}
                >
                  {biz.short}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600, letterSpacing: '-0.01em' }}>{biz.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 1 }}>{biz.industry}</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {biz.accounts.map((acc, i) => {
                    const plat = platformMeta(acc.pl);
                    return (
                      <div
                        key={`${acc.pl}-${i}`}
                        style={{
                          width: 19,
                          height: 19,
                          borderRadius: 6,
                          background: plat?.color ?? '#101013',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <svg width={10} height={10} viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round">
                          <path d={plat?.glyph ?? ''} />
                        </svg>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div style={{ background: 'var(--border-hairline)', borderRadius: 11, padding: '9px 11px' }}>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>{scheduled}</div>
                  <div style={{ fontSize: 9.5, color: 'var(--ink-muted)', marginTop: 1 }}>Scheduled / wk</div>
                </div>
                <div style={{ background: 'var(--border-hairline)', borderRadius: 11, padding: '9px 11px' }}>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>{drafts}</div>
                  <div style={{ fontSize: 9.5, color: 'var(--ink-muted)', marginTop: 1 }}>Drafts</div>
                </div>
                <div style={{ background: 'var(--border-hairline)', borderRadius: 11, padding: '9px 11px' }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--accent)' }}>{kpi?.er ?? '—'}</div>
                  <div style={{ fontSize: 9.5, color: 'var(--ink-muted)', marginTop: 1 }}>Engagement</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 30 }}>
                {SPARK_HEIGHTS.map((h, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: h * 0.32,
                      background: biz.color,
                      opacity: 0.16 + (i / SPARK_HEIGHTS.length) * 0.35,
                      borderRadius: 2.5,
                    }}
                  />
                ))}
                <span style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginLeft: 8, whiteSpace: 'nowrap' }}>
                  reach · 30d
                </span>
                <span style={{ marginLeft: 'auto', fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}>
                  Open →
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
