'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { SeedMedia } from '@/lib/seed/types';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { useActiveBusinessId, useScopedMedia } from '@/lib/store/tenancy';
import { createBrowserClient } from '@/lib/db/supabase';
import { uploadMediaFile } from '@/lib/db/queries';
import { Chip, Button } from '@/components/ui';
import { MediaCard } from '@/components/media';

const KINDS = ['All', 'Image', 'Video', 'Product', 'Logo', 'Template', 'AI'] as const;

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

let uploadCounter = 0;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function MediaPage() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const attachMedia = useStudioStore((s) => s.attachMedia);
  const showToast = useAppStore((s) => s.showToast);
  const activeBusinessId = useActiveBusinessId();

  const uploaded = useScopedMedia();
  const addMedia = useMediaStore((s) => s.addMedia);
  const updateMedia = useMediaStore((s) => s.updateMedia);
  const userId = useMediaStore((s) => s.userId);

  const bizMap = useBusinessStore((s) => s.businesses);

  const [mediaKind, setMediaKind] = React.useState<(typeof KINDS)[number]>('All');
  const [favs, setFavs] = React.useState<Record<string, boolean>>({});
  const [dragOver, setDragOver] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [filterBiz, setFilterBiz] = React.useState(activeBusinessId);

  if (filterBiz !== activeBusinessId) {
    setFilterBiz(activeBusinessId);
    setMediaKind('All');
    setFavs({});
  }

  const businesses = React.useMemo(() => {
    const ids = orderedBusinessIds(bizMap);
    return ids.map((id) => bizMap[id]).filter(Boolean);
  }, [bizMap]);

  const filtered = uploaded.filter((m) => mediaKind === 'All' || m.kind === mediaKind);

  const bizOptionsPayload = React.useMemo(
    () => businesses.map((b) => ({ id: b.id, name: b.name, industry: b.industry })),
    [businesses]
  );

  const handleFiles = React.useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;

      if (!userId) {
        showToast('Sign in to upload media');
        return;
      }

      if (!activeBusinessId) {
        showToast('Create a business first');
        return;
      }

      const defaultBiz = activeBusinessId;

      for (const file of list) {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        if (!isImage && !isVideo) {
          showToast(`Skipped ${file.name} — images and video only`);
          continue;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          showToast(`${file.name} is over 15 MB`);
          continue;
        }

        uploadCounter += 1;
        const id = `up${Date.now()}${uploadCounter}`;
        const provisionalTitle = file.name.replace(/\.[a-z0-9]+$/i, '');

        try {
          const client = createBrowserClient();
          const { storagePath, url } = await uploadMediaFile(client, file, userId, id);

          const provisional: SeedMedia = {
            id,
            biz: defaultBiz,
            kind: isVideo ? 'Video' : 'Image',
            title: provisionalTitle || 'Untitled asset',
            tag: 'tagging…',
            url,
            storagePath,
          };
          await addMedia(provisional, { mime: file.type, sizeBytes: file.size });
          showToast(`Uploaded ${provisional.title} — AI is tagging it…`);

          const imageBase64 = isImage ? await fileToBase64(file) : undefined;
          fetch('/api/ai/tag-media', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64,
              mediaType: file.type,
              filename: file.name,
              businessId: defaultBiz,
              businesses: bizOptionsPayload,
            }),
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
              if (!data || data.error) {
                void updateMedia(id, { tag: 'asset' });
                return;
              }
              void updateMedia(id, {
                kind: data.kind,
                tag: data.tag,
                title: data.title,
                biz: data.biz,
              });
            })
            .catch(() => {
              void updateMedia(id, { tag: 'asset' });
            });
        } catch (err) {
          console.error('Upload failed', err);
          showToast(`Could not upload ${file.name}`);
        }
      }
    },
    [userId, activeBusinessId, bizOptionsPayload, addMedia, updateMedia, showToast]
  );

  const openFilePicker = () => fileInputRef.current?.click();

  const handleToggleFav = (id: string) => {
    setFavs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUse = (media: SeedMedia) => {
    attachMedia(media);
    if (media.biz) {
      loadStudio({ biz: media.biz });
    }
    router.push('/create');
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
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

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
        <Button variant="primary" size="sm" onClick={openFilePicker} style={{ marginLeft: 'auto' }}>
          ↑ Upload
        </Button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {KINDS.map((k) => (
          <Chip key={k} active={mediaKind === k} onClick={() => setMediaKind(k)}>
            {k}
          </Chip>
        ))}
      </div>

      <div
        onClick={openFilePicker}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files) void handleFiles(e.dataTransfer.files);
        }}
        className="text-[var(--ink-muted)] hover:text-[var(--accent)]"
        style={{
          border: `1.5px dashed ${dragOver ? 'var(--accent)' : 'var(--border-strong)'}`,
          background: dragOver ? 'rgba(11,126,133,.05)' : 'transparent',
          borderRadius: 14,
          padding: 14,
          textAlign: 'center',
          fontSize: 11.5,
          cursor: 'pointer',
          transition: 'border-color .12s, background .12s',
        }}
      >
        Drop files here — they&apos;re auto-tagged for the active business
      </div>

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
          No media for this business yet. Upload your first asset above.
        </div>
      )}
    </div>
  );
}
