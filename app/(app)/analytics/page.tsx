'use client';

import { useMemo, useState } from 'react';
import { SEED } from '@/lib/seed';
import { useAppStore } from '@/lib/store/appStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { decoratePost } from '@/lib/posts/decorate';
import { Card, Eyebrow, SegmentedTabs } from '@/components/ui';
import { ReachChart } from '@/components/analytics/ReachChart';
import { PlatformBars } from '@/components/analytics/PlatformBars';
import { Heatmap } from '@/components/analytics/Heatmap';
import { TopPosts } from '@/components/analytics/TopPosts';
import { ByBusinessTable } from '@/components/analytics/ByBusinessTable';

const RANGE_OPTIONS = [
  { value: '7d', label: '7D' },
  { value: '28d', label: '28D' },
  { value: '90d', label: '90D' },
];

const RANGE_LABEL: Record<string, string> = { '7d': '7d', '28d': '28d', '90d': '90d' };

const BEST_SLOT: Record<string, string> = {
  amvisa: 'Sun 20:00',
};
const DEFAULT_BEST_SLOT = 'Thu 12:00';

const KPI_LABELS = [
  { key: 'fol', deltaKey: 'folD', label: 'Followers' },
  { key: 'er', deltaKey: 'erD', label: 'Engagement rate' },
  { key: 'reach', deltaKey: 'reachD', label: 'Reach' },
  { key: 'clicks', deltaKey: 'clicksD', label: 'Link clicks' },
] as const;

export default function AnalyticsPage() {
  const workspaceBiz = useAppStore((s) => s.workspace);
  const appScope = useAppStore((s) => s.scope);
  const posts = usePostsStore((s) => s.posts);
  const wsBiz = useBusinessStore((s) => s.businesses[workspaceBiz]);
  const [range, setRange] = useState<'7d' | '28d' | '90d'>('28d');

  const workspace = appScope === 'all' ? 'all' : workspaceBiz;

  const scopeLabel =
    workspace === 'all'
      ? 'All businesses'
      : wsBiz?.name ?? SEED.businesses[workspace as keyof typeof SEED.businesses]?.name ?? workspace;

  const kpis =
    SEED.analytics.kpis[workspace as keyof typeof SEED.analytics.kpis] ?? SEED.analytics.kpis.all;

  const topPosts = useMemo(() => {
    const scoped = posts.filter(
      (p) => p.status === 'published' && p.er && (workspace === 'all' || p.biz === workspace)
    );
    return scoped
      .slice()
      .sort((a, b) => parseFloat(b.er) - parseFloat(a.er))
      .slice(0, 3)
      .map(decoratePost);
  }, [posts, workspace]);

  const bestSlot = workspace !== 'all' ? BEST_SLOT[workspace] ?? DEFAULT_BEST_SLOT : DEFAULT_BEST_SLOT;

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
      <div className="flex items-center" style={{ gap: 12 }}>
        <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Analytics</span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          {scopeLabel} · last {RANGE_LABEL[range]}
        </span>
        <div style={{ marginLeft: 'auto' }}>
          <SegmentedTabs
            options={RANGE_OPTIONS}
            value={range}
            onValueChange={(v) => setRange(v as typeof range)}
          />
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
        {KPI_LABELS.map(({ key, deltaKey, label }) => (
          <Card key={key}>
            <Eyebrow>{label}</Eyebrow>
            <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
              {kpis[key]}
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--success)', marginTop: 3 }}>
              {kpis[deltaKey]} vs previous
            </div>
          </Card>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)', gap: 14 }}>
        <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
          <ReachChart series={SEED.analytics.series} />
        </Card>
        <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
          <PlatformBars plats={SEED.analytics.plats} rangeLabel={RANGE_LABEL[range]} />
        </Card>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.5fr)', gap: 14 }}>
        <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
          <Heatmap heat={SEED.analytics.heat} bestSlot={bestSlot} />
        </Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
            <TopPosts posts={topPosts} />
          </Card>
          {workspace === 'all' && (
            <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
              <ByBusinessTable />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
