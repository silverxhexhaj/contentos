'use client';

import * as React from 'react';
import type { SeedMedia } from '@/lib/seed/types';
import { SEED } from '@/lib/seed';
import { useBusinessStore } from '@/lib/store/businessStore';

export interface MediaCardProps {
  media: SeedMedia;
  fav: boolean;
  onToggleFav: (id: string) => void;
  onUse: (media: SeedMedia) => void;
}

export function MediaCard({ media, fav, onToggleFav, onUse }: MediaCardProps) {
  // Resolve from the DB-backed store (has user-created businesses) then SEED.
  const biz =
    useBusinessStore((s) => s.businesses[media.biz]) ?? SEED.businesses[media.biz];
  const bizColor = biz?.color ?? '#3f4a54';
  const bizShort = biz?.short ?? '';
  const thumbPair = SEED.thumbs[media.biz] ?? [bizColor, bizColor];

  const isImageUpload = !!media.url && media.kind !== 'Video';

  let thumbBg: string;
  if (media.kind === 'Logo') {
    thumbBg = bizColor;
  } else if (media.kind === 'AI') {
    thumbBg = 'repeating-linear-gradient(45deg, #cfe5e4 0 6px, #dcecea 6px 12px)';
  } else {
    thumbBg = `repeating-linear-gradient(45deg, ${thumbPair[0]} 0 6px, ${thumbPair[1]} 6px 12px)`;
  }

  const mark = media.kind === 'Video' ? '▶' : media.kind === 'Logo' ? bizShort : '';

  return (
    <div
      className="bg-[var(--surface)] border border-[var(--border)] transition-shadow duration-150 cursor-pointer"
      style={{
        borderRadius: 14,
        overflow: 'hidden',
        boxShadow: '0 1px 2px rgba(11,15,16,.04), 0 6px 18px rgba(11,15,16,.04)',
      }}
    >
      <div
        style={{
          height: 96,
          background: thumbBg,
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {isImageUpload ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={media.url}
            alt={media.title}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : null}
        <span
          className="font-mono uppercase"
          style={{
            position: 'absolute',
            top: 7,
            left: 7,
            padding: '2px 7px',
            background: 'rgba(243,246,246,.92)',
            borderRadius: 999,
            fontSize: 7.5,
            letterSpacing: '.07em',
            color: '#4f5a5b',
          }}
        >
          {media.kind}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav(media.id);
          }}
          aria-pressed={fav}
          aria-label={fav ? 'Remove favorite' : 'Add favorite'}
          style={{
            position: 'absolute',
            top: 5,
            right: 7,
            fontSize: 13,
            cursor: 'pointer',
            color: fav ? 'var(--accent)' : 'rgba(11,15,16,.25)',
            textShadow: '0 1px 3px rgba(243,246,246,.9)',
            background: 'transparent',
            border: 'none',
            lineHeight: 1,
          }}
        >
          ★
        </button>
        {mark ? (
          <span style={{ fontSize: 16, color: media.kind === 'Logo' ? '#fff' : 'rgba(11,15,16,.28)' }}>
            {mark}
          </span>
        ) : null}
      </div>
      <div style={{ padding: '9px 11px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div
          className="text-[var(--ink)]"
          style={{
            fontSize: 11.5,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {media.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: 4,
              background: bizColor,
              flexShrink: 0,
            }}
          />
          <span className="text-[var(--ink-muted)]" style={{ fontSize: 9.5 }}>
            {media.tag}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUse(media);
            }}
            className="text-[var(--accent)]"
            style={{
              marginLeft: 'auto',
              fontSize: 10,
              fontWeight: 600,
              cursor: 'pointer',
              background: 'transparent',
              border: 'none',
            }}
          >
            Use →
          </button>
        </div>
      </div>
    </div>
  );
}

export default MediaCard;
