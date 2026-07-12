'use client';

import { useBusinessStore } from '@/lib/store/businessStore';
import type { BizId, SeedPost } from '@/lib/seed/types';

export function ByBusinessTable({
  businessIds,
  posts,
  onSelectBusiness,
}: {
  businessIds: BizId[];
  posts: SeedPost[];
  onSelectBusiness: (id: BizId) => void;
}) {
  const businesses = useBusinessStore((s) => s.businesses);

  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>By business</div>
      <div
        className="font-[family-name:var(--font-geist-mono)] grid"
        style={{
          gridTemplateColumns: '1.4fr 0.8fr 0.8fr 0.8fr',
          gap: 8,
          padding: '6px 0',
          fontSize: 8,
          letterSpacing: '0.1em',
          color: 'var(--ink-muted)',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <span>BUSINESS</span>
        <span>PUBLISHED</span>
        <span>AVG ER</span>
        <span>DRAFTS</span>
      </div>
      {businessIds.map((id) => {
        const biz = businesses[id];
        if (!biz) return null;
        const bizPosts = posts.filter((p) => p.biz === id);
        const published = bizPosts.filter((p) => p.status === 'published');
        const drafts = bizPosts.filter((p) => p.status === 'draft' || p.status === 'idea').length;
        const withEr = published.filter((p) => p.er);
        const avgEr =
          withEr.length > 0
            ? (
                withEr.reduce((sum, p) => sum + parseFloat(p.er), 0) / withEr.length
              ).toFixed(1) + '%'
            : '—';

        return (
          <div
            key={id}
            onClick={() => onSelectBusiness(id)}
            className="grid items-center cursor-pointer hover:bg-[var(--bg)]"
            style={{
              gridTemplateColumns: '1.4fr 0.8fr 0.8fr 0.8fr',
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
              {published.length}
            </span>
            <span
              className="font-[family-name:var(--font-geist-mono)]"
              style={{ fontSize: 11, color: 'var(--accent)' }}
            >
              {avgEr}
            </span>
            <span className="font-[family-name:var(--font-geist-mono)]" style={{ fontSize: 11 }}>
              {drafts}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default ByBusinessTable;
