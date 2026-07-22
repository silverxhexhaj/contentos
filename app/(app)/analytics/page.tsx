'use client';

import { useMemo, useState } from 'react';
import { useAppStore } from '@/lib/store/appStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { useActiveBusinessId } from '@/lib/store/tenancy';
import { decoratePost } from '@/lib/posts/decorate';
import { Card, Eyebrow, SegmentedTabs, Chip } from '@/components/ui';
import { TopPosts } from '@/components/analytics/TopPosts';
import { ByBusinessTable } from '@/components/analytics/ByBusinessTable';
import { MilestonesGrid } from '@/components/analytics/MilestonesGrid';
import { parseFollowers } from '@/lib/milestones';
import type { MilestoneStats } from '@/lib/milestones';

const RANGE_OPTIONS = [
  { value: '7d', label: '7D' },
  { value: '28d', label: '28D' },
  { value: '90d', label: '90D' },
];

const RANGE_LABEL: Record<string, string> = { '7d': '7d', '28d': '28d', '90d': '90d' };

export default function AnalyticsPage() {
  const activeBusinessId = useActiveBusinessId();
  const posts = usePostsStore((s) => s.posts);
  const businesses = useBusinessStore((s) => s.businesses);
  const setActiveBusiness = useAppStore((s) => s.setActiveBusiness);
  const [range, setRange] = useState<'7d' | '28d' | '90d'>('28d');
  /** Explicit aggregate mode — only Analytics may opt into all-business view. */
  const [aggregate, setAggregate] = useState(false);

  const scopeId = aggregate ? 'all' : activeBusinessId;
  const scopeLabel = aggregate
    ? 'All businesses'
    : (scopeId && businesses[scopeId]?.name) || 'Select a business';

  const scopedPublished = useMemo(() => {
    return posts.filter(
      (p) =>
        p.status === 'published' &&
        (aggregate || !scopeId || p.biz === scopeId)
    );
  }, [posts, aggregate, scopeId]);

  const topPosts = useMemo(
    () =>
      scopedPublished
        .filter((p) => p.er)
        .slice()
        .sort((a, b) => parseFloat(b.er) - parseFloat(a.er))
        .slice(0, 5)
        .map(decoratePost),
    [scopedPublished]
  );

  const postsInScope = useMemo(() => {
    return posts.filter((p) => aggregate || !scopeId || p.biz === scopeId);
  }, [posts, aggregate, scopeId]);

  const milestoneStats: MilestoneStats = useMemo(() => {
    const scopedBizIds = aggregate ? orderedBusinessIds(businesses) : scopeId ? [scopeId] : [];
    const followersSum = scopedBizIds.reduce((sum, id) => {
      const raw = businesses[id]?.followers;
      return sum + (raw ? parseFollowers(raw) : 0);
    }, 0);

    return {
      postsPublished: scopedPublished.length,
      postsTotal: postsInScope.length,
      brands: aggregate ? scopedBizIds.length : scopeId ? 1 : 0,
      approvals: postsInScope.filter((p) => p.status === 'approved').length,
      followers: followersSum > 0 ? followersSum : undefined,
    };
  }, [aggregate, scopeId, businesses, scopedPublished, postsInScope]);

  const publishedCount = scopedPublished.length;
  const withReach = scopedPublished.filter((p) => p.reach).length;
  const avgEr =
    scopedPublished.filter((p) => p.er).length > 0
      ? (
          scopedPublished
            .filter((p) => p.er)
            .reduce((sum, p) => sum + parseFloat(p.er), 0) /
          scopedPublished.filter((p) => p.er).length
        ).toFixed(1) + '%'
      : '—';

  const bizIds = orderedBusinessIds(businesses);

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
      <div className="flex items-center" style={{ gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Analytics</span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          {scopeLabel} · last {RANGE_LABEL[range]}
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          <Chip active={!aggregate} onClick={() => setAggregate(false)}>
            Active business
          </Chip>
          <Chip active={aggregate} onClick={() => setAggregate(true)}>
            All businesses
          </Chip>
          <SegmentedTabs
            options={RANGE_OPTIONS}
            value={range}
            onValueChange={(v) => setRange(v as typeof range)}
          />
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        <Card>
          <Eyebrow>Published posts</Eyebrow>
          <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
            {publishedCount}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
            In this scope
          </div>
        </Card>
        <Card>
          <Eyebrow>Avg engagement rate</Eyebrow>
          <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
            {avgEr}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
            From posts with recorded ER
          </div>
        </Card>
        <Card>
          <Eyebrow>With reach data</Eyebrow>
          <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
            {withReach}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
            Platform metrics appear once publishing is connected
          </div>
        </Card>
      </div>

      {publishedCount === 0 ? (
        <Card style={{ borderRadius: 18, padding: '28px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            No published posts with metrics yet. Publish content or connect accounts to see
            analytics.
          </div>
        </Card>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 14 }}>
          <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
            <TopPosts posts={topPosts} />
          </Card>
          {aggregate ? (
            <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
              <ByBusinessTable
                businessIds={bizIds}
                posts={posts}
                onSelectBusiness={(id) => {
                  setActiveBusiness(id);
                  setAggregate(false);
                }}
              />
            </Card>
          ) : (
            <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
              <Eyebrow>Note</Eyebrow>
              <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 8, lineHeight: 1.5 }}>
                Live reach charts and platform heatmaps will appear here once publishing
                integrations report metrics. Until then, engagement is derived from posts you
                marked as published.
              </p>
            </Card>
          )}
        </div>
      )}

      <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
        <Eyebrow>Milestones</Eyebrow>
        <div style={{ marginTop: 10 }}>
          <MilestonesGrid stats={milestoneStats} />
        </div>
      </Card>
    </div>
  );
}
