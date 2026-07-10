'use client';

import { useMemo, useState } from 'react';
import { usePostsStore } from '@/lib/store/postsStore';
import { useUiStore } from '@/lib/store/uiStore';
import { useAppStore } from '@/lib/store/appStore';
import { decoratePost } from '@/lib/posts/decorate';
import type { BizId, StatusId } from '@/lib/seed/types';
import { SearchInput, SegmentedTabs } from '@/components/ui';
import LibraryFilters from '@/components/library/LibraryFilters';
import BulkBar from '@/components/library/BulkBar';
import LibraryGrid from '@/components/library/LibraryGrid';
import LibraryTable from '@/components/library/LibraryTable';

type LibView = 'grid' | 'table';

export default function ContentPage() {
  const posts = usePostsStore((s) => s.posts);
  const updatePost = usePostsStore((s) => s.updatePost);
  const removePost = usePostsStore((s) => s.removePost);
  const duplicatePost = usePostsStore((s) => s.duplicatePost);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const showToast = useAppStore((s) => s.showToast);

  const [libBiz, setLibBiz] = useState<BizId | 'all'>('all');
  const [libStatus, setLibStatus] = useState<StatusId | 'all'>('all');
  const [libSearch, setLibSearch] = useState('');
  const [libView, setLibView] = useState<LibView>('grid');
  const [sel, setSel] = useState<Record<string, boolean>>({});

  const items = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return posts
      .filter(
        (p) =>
          (libBiz === 'all' || p.biz === libBiz) &&
          (libStatus === 'all' || p.status === libStatus) &&
          (!q || p.title.toLowerCase().includes(q) || (p.camp || '').toLowerCase().includes(q)),
      )
      .sort((a, b) => b.day - a.day)
      .map(decoratePost);
  }, [posts, libBiz, libStatus, libSearch]);

  const selIds = Object.keys(sel).filter((id) => sel[id]);
  const toggleSelect = (id: string) => setSel((s) => ({ ...s, [id]: !s[id] }));
  const clearSel = () => setSel({});

  const bulk = {
    onDuplicate: () => {
      selIds.forEach((id) => duplicatePost(id));
      showToast(`Duplicated ${selIds.length} as drafts`);
      clearSel();
    },
    onMoveBusiness: () => {
      const to: BizId = libBiz === 'vento' ? 'limited' : 'vento';
      selIds.forEach((id) => updatePost(id, { biz: to }));
      showToast('Moved — voice will be re-checked');
      clearSel();
    },
    onReschedule: () => {
      selIds.forEach((id) => {
        const p = posts.find((x) => x.id === id);
        if (p) updatePost(id, { day: Math.min(p.day + 2, 31) });
      });
      showToast('Rescheduled +2 days');
      clearSel();
    },
    onCampaign: () => {
      selIds.forEach((id) => updatePost(id, { camp: 'Summer Refresh' }));
      showToast('Assigned to Summer Refresh');
      clearSel();
    },
    onDelete: () => {
      selIds.forEach((id) => removePost(id));
      showToast(`Deleted ${selIds.length} items`);
      clearSel();
    },
    onClear: clearSel,
  };

  const resetFilters = () => {
    setLibBiz('all');
    setLibStatus('all');
    setLibSearch('');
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
        biz={libBiz}
        status={libStatus}
        onBizChange={setLibBiz}
        onStatusChange={setLibStatus}
      />

      <BulkBar count={selIds.length} {...bulk} />

      <div style={{ padding: '0 28px 40px' }}>
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-muted)', fontSize: 12.5 }}>
            Nothing matches these filters.
            <br />
            <button
              type="button"
              onClick={resetFilters}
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
