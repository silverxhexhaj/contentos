'use client';

import { useMemo, useState } from 'react';
import { usePostsStore } from '@/lib/store/postsStore';
import { useUiStore } from '@/lib/store/uiStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { useActiveBusinessId, useScopedPosts } from '@/lib/store/tenancy';
import { decoratePost } from '@/lib/posts/decorate';
import { addDays, dateFromKey, dateKeyFromDate } from '@/lib/posts/dates';
import type { BizId, StatusId } from '@/lib/seed/types';
import { SearchInput, SegmentedTabs } from '@/components/ui';
import LibraryFilters from '@/components/library/LibraryFilters';
import BulkBar from '@/components/library/BulkBar';
import LibraryGrid from '@/components/library/LibraryGrid';
import LibraryTable from '@/components/library/LibraryTable';

type LibView = 'grid' | 'table';

export default function ContentPage() {
  const allPosts = usePostsStore((s) => s.posts);
  const scopedPosts = useScopedPosts();
  const updatePost = usePostsStore((s) => s.updatePost);
  const removePost = usePostsStore((s) => s.removePost);
  const duplicatePost = usePostsStore((s) => s.duplicatePost);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const showToast = useAppStore((s) => s.showToast);
  const activeBusinessId = useActiveBusinessId();
  const businesses = useBusinessStore((s) => s.businesses);

  const [libStatus, setLibStatus] = useState<StatusId | 'all'>('all');
  const [libSearch, setLibSearch] = useState('');
  const [libView, setLibView] = useState<LibView>('grid');
  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [moveOpen, setMoveOpen] = useState(false);
  const [campaignDraft, setCampaignDraft] = useState('');
  const [filterBiz, setFilterBiz] = useState(activeBusinessId);

  // Reset local filters when the global active business changes.
  if (filterBiz !== activeBusinessId) {
    setFilterBiz(activeBusinessId);
    setSel({});
    setLibStatus('all');
    setLibSearch('');
    setMoveOpen(false);
  }

  const items = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return scopedPosts
      .filter(
        (p) =>
          (libStatus === 'all' || p.status === libStatus) &&
          (!q ||
            p.title.toLowerCase().includes(q) ||
            (p.camp || '').toLowerCase().includes(q) ||
            (p.caption || '').toLowerCase().includes(q))
      )
      .sort((a, b) => b.day - a.day)
      .map(decoratePost);
  }, [scopedPosts, libStatus, libSearch]);

  const selIds = Object.keys(sel).filter((id) => sel[id]);
  const toggleSelect = (id: string) => setSel((s) => ({ ...s, [id]: !s[id] }));
  const clearSel = () => setSel({});

  const otherBusinesses = orderedBusinessIds(businesses).filter((id) => id !== activeBusinessId);

  const bulk = {
    onDuplicate: () => {
      void Promise.all(selIds.map((id) => duplicatePost(id)));
      showToast(`Duplicated ${selIds.length} as drafts`);
      clearSel();
    },
    onMoveBusiness: () => {
      if (!otherBusinesses.length) {
        showToast('Add another business to move content');
        return;
      }
      setMoveOpen(true);
    },
    onReschedule: () => {
      selIds.forEach((id) => {
        const p = allPosts.find((x) => x.id === id);
        if (p) {
          const next = dateKeyFromDate(addDays(dateFromKey(p.day), 2));
          void updatePost(id, { day: next });
        }
      });
      showToast('Rescheduled +2 days');
      clearSel();
    },
    onCampaign: () => {
      const name = campaignDraft.trim();
      if (!name) {
        showToast('Enter a campaign name first');
        return;
      }
      selIds.forEach((id) => void updatePost(id, { camp: name }));
      showToast(`Assigned to ${name}`);
      setCampaignDraft('');
      clearSel();
    },
    onDelete: () => {
      void Promise.all(selIds.map((id) => removePost(id)));
      showToast(`Deleted ${selIds.length} items`);
      clearSel();
    },
    onClear: clearSel,
  };

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '20px 28px 14px',
        }}
      >
        <h1 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Content</h1>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{items.length} items</span>
        <span style={{ flex: 1 }} />
        <input
          value={campaignDraft}
          onChange={(e) => setCampaignDraft(e.target.value)}
          placeholder="Campaign name for bulk…"
          style={{
            width: 180,
            fontSize: 11.5,
            padding: '6px 10px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            color: 'var(--ink)',
          }}
        />
        <div style={{ width: 230 }}>
          <SearchInput value={libSearch} onChange={setLibSearch} placeholder="Search content…" />
        </div>
        <SegmentedTabs
          options={[
            { value: 'grid', label: 'Grid' },
            { value: 'table', label: 'Table' },
          ]}
          value={libView}
          onValueChange={(v) => setLibView(v as LibView)}
        />
      </div>

      <LibraryFilters
        biz={(activeBusinessId as BizId) ?? 'all'}
        status={libStatus}
        onBizChange={() => {
          /* business is controlled globally */
        }}
        onStatusChange={setLibStatus}
        hideBizFilter
      />

      <BulkBar count={selIds.length} {...bulk} />

      {moveOpen ? (
        <div
          style={{
            margin: '0 28px 12px',
            padding: 12,
            border: '1px solid var(--border)',
            borderRadius: 12,
            background: 'var(--surface)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Move to:</span>
          {otherBusinesses.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                selIds.forEach((pid) => void updatePost(pid, { biz: id }));
                showToast(`Moved to ${businesses[id]?.name ?? id}`);
                setMoveOpen(false);
                clearSel();
              }}
              style={{
                padding: '5px 10px',
                borderRadius: 999,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg)',
                fontSize: 11.5,
                cursor: 'pointer',
              }}
            >
              {businesses[id]?.name ?? id}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMoveOpen(false)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: 11.5 }}
          >
            Cancel
          </button>
        </div>
      ) : null}

      <div style={{ padding: '0 28px 40px' }}>
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-muted)', fontSize: 12.5 }}>
            No content for this business yet.
            <br />
            <button
              type="button"
              onClick={() => {
                setLibStatus('all');
                setLibSearch('');
              }}
              style={{
                marginTop: 6,
                color: 'var(--accent)',
                fontWeight: 600,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Clear filters
            </button>
          </div>
        ) : libView === 'grid' ? (
          <LibraryGrid posts={items} selected={sel} onToggleSelect={toggleSelect} onOpen={openDrawer} />
        ) : (
          <LibraryTable posts={items} selected={sel} onToggleSelect={toggleSelect} onOpen={openDrawer} />
        )}
      </div>
    </div>
  );
}
