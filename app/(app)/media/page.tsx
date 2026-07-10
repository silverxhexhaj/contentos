'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { SEED } from '@/lib/seed';
import type { BizId, SeedMedia } from '@/lib/seed/types';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { Chip, Button } from '@/components/ui';
import { MediaCard } from '@/components/media';

const KINDS = ['All', 'Image', 'Video', 'Product', 'Logo', 'Template', 'AI'] as const;

export default function MediaPage() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const showToast = useAppStore((s) => s.showToast);

  const [mediaBiz, setMediaBiz] = React.useState<'all' | BizId>('all');
  const [mediaKind, setMediaKind] = React.useState<(typeof KINDS)[number]>('All');
  const [favs, setFavs] = React.useState<Record<string, boolean>>({ m2: true, m9: true });

  const businesses = Object.values(SEED.businesses);

  const filtered = SEED.media.filter(
    (m) => (mediaBiz === 'all' || m.biz === mediaBiz) && (mediaKind === 'All' || m.kind === mediaKind)
  );

  const countFor = (id: 'all' | BizId) =>
    SEED.media.filter((m) => id === 'all' || m.biz === id).length;

  const toastUpload = () => showToast('Upload — auto-tagged with AI, filed by business');

  const handleToggleFav = (id: string) => {
    setFavs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUse = (media: SeedMedia) => {
    loadStudio({ biz: media.biz });
    router.push('/create');
    showToast(`Added to studio canvas — ${media.title}`);
  };

  return (
    <div
      style={{
        maxWidth: 1180,
        margin: '0 auto',
        padding: '20px 28px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 13,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span
          className="text-[var(--ink)]"
          style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}
        >
          Media Library
        </span>
        <span className="text-[var(--ink-muted)]" style={{ fontSize: 11.5 }}>
          {filtered.length} assets
        </span>
        <Button variant="primary" size="sm" onClick={toastUpload} style={{ marginLeft: 'auto' }}>
          ↑ Upload
        </Button>
      </div>

      {/* Folder + kind chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <Chip active={mediaBiz === 'all'} onClick={() => setMediaBiz('all')} dot="#647070">
          All
          <span className="font-mono" style={{ fontSize: 9, opacity: 0.65 }}>
            {countFor('all')}
          </span>
        </Chip>
        {businesses.map((b) => (
          <Chip key={b.id} active={mediaBiz === b.id} onClick={() => setMediaBiz(b.id)} dot={b.color}>
            {b.name === 'Silver Xhexhaj' ? 'Personal' : b.name}
            <span className="font-mono" style={{ fontSize: 9, opacity: 0.65 }}>
              {countFor(b.id)}
            </span>
          </Chip>
        ))}
        <div
          style={{
            width: 1,
            height: 18,
            background: 'var(--border-strong)',
            margin: '0 4px',
          }}
        />
        {KINDS.map((k) => (
          <Chip key={k} active={mediaKind === k} onClick={() => setMediaKind(k)}>
            {k}
          </Chip>
        ))}
      </div>

      {/* Drop zone */}
      <div
        onClick={toastUpload}
        className="text-[var(--ink-muted)] hover:text-[var(--accent)]"
        style={{
          border: '1.5px dashed var(--border-strong)',
          borderRadius: 14,
          padding: 14,
          textAlign: 'center',
          fontSize: 11.5,
          cursor: 'pointer',
        }}
      >
        Drop files here — they&apos;re auto-tagged and filed to the right business
      </div>

      {/* Asset grid */}
      {filtered.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
            gap: 12,
          }}
        >
          {filtered.map((m) => (
            <MediaCard
              key={m.id}
              media={m}
              fav={!!favs[m.id]}
              onToggleFav={handleToggleFav}
              onUse={handleUse}
            />
          ))}
        </div>
      ) : (
        <div
          className="text-[var(--ink-muted)]"
          style={{
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '40px 20px',
            textAlign: 'center',
            fontSize: 12.5,
          }}
        >
          No assets match these filters — try a different business or kind.
        </div>
      )}
    </div>
  );
}
