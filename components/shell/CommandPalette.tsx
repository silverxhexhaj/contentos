'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUiStore } from '@/lib/store/uiStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useIdeasStore } from '@/lib/store/ideasStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { SEED } from '@/lib/seed';
import { cn } from '@/components/ui';

type NavItem = { label: string; path: string };

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', path: '/home' },
  { label: 'Create', path: '/create' },
  { label: 'Content', path: '/content' },
  { label: 'Calendar', path: '/calendar' },
  { label: 'Ideas', path: '/ideas' },
  { label: 'AI Skills', path: '/skills' },
  { label: 'Media Library', path: '/media' },
  { label: 'Analytics', path: '/analytics' },
  { label: 'Businesses', path: '/businesses' },
  { label: 'Brand Settings', path: '/settings' },
];

type PaletteItem = {
  key: string;
  label: string;
  tag: string;
  glyph: React.ReactNode;
  onSelect: () => void;
};

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontFamily: 'var(--font-geist-mono)',
        fontSize: 8.5,
        letterSpacing: '.12em',
        textTransform: 'uppercase',
        color: 'var(--ink-faint)',
        padding: '10px 14px 6px',
      }}
    >
      {children}
    </div>
  );
}

function NavGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13">
      <path d="M6.5 1.5 L11.5 5.8 V11.5 H1.5 V5.8 Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

function DotGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13">
      <circle cx="6.5" cy="6.5" r="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default function CommandPalette() {
  const { paletteOpen, closePalette, togglePalette } = useUiStore();
  const openDrawer = useUiStore((s) => s.openDrawer);
  const posts = usePostsStore((s) => s.posts);
  const ideas = useIdeasStore((s) => s.ideas);
  const media = useMediaStore((s) => s.media);
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [wasPaletteOpen, setWasPaletteOpen] = useState(paletteOpen);

  if (paletteOpen !== wasPaletteOpen) {
    setWasPaletteOpen(paletteOpen);
    if (paletteOpen) {
      setQuery('');
      setHighlight(0);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePalette();
        return;
      }
      if (e.key === 'Escape') {
        closePalette();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePalette, closePalette]);

  useEffect(() => {
    if (paletteOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [paletteOpen]);

  const q = query.trim().toLowerCase();

  const sections = useMemo(() => {
    const nav: PaletteItem[] = NAV_ITEMS.filter((n) => n.label.toLowerCase().includes(q)).map((n) => ({
      key: `nav_${n.path}`,
      label: n.label,
      tag: 'Go to',
      glyph: <NavGlyph />,
      onSelect: () => {
        router.push(n.path);
        closePalette();
      },
    }));

    const result: { title: string; items: PaletteItem[] }[] = [{ title: 'Navigation', items: nav }];

    if (q.length > 0) {
      const matchedPosts = posts.filter((p) => p.title.toLowerCase().includes(q)).slice(0, 5);
      const postItems: PaletteItem[] = matchedPosts.map((p) => ({
        key: `post_${p.id}`,
        label: p.title,
        tag: 'Post',
        glyph: <DotGlyph />,
        onSelect: () => {
          closePalette();
          openDrawer(p.id);
        },
      }));

      const matchedIdeas = ideas.filter((i) => i.text.toLowerCase().includes(q)).slice(0, 3);
      const ideaItems: PaletteItem[] = matchedIdeas.map((i) => ({
        key: `idea_${i.id}`,
        label: i.text,
        tag: 'Idea',
        glyph: <DotGlyph />,
        onSelect: () => {
          router.push('/ideas');
          closePalette();
        },
      }));

      const matchedSkills = SEED.skills.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 3);
      const skillItems: PaletteItem[] = matchedSkills.map((s) => ({
        key: `skill_${s.id}`,
        label: s.name,
        tag: 'Skill',
        glyph: <DotGlyph />,
        onSelect: () => {
          router.push('/skills');
          closePalette();
        },
      }));

      const matchedMedia = media.filter((m) => m.title.toLowerCase().includes(q)).slice(0, 3);
      const mediaItems: PaletteItem[] = matchedMedia.map((m) => ({
        key: `media_${m.id}`,
        label: m.title,
        tag: 'Media',
        glyph: <DotGlyph />,
        onSelect: () => {
          router.push('/media');
          closePalette();
        },
      }));

      result.push({ title: 'Posts', items: postItems });
      result.push({ title: 'Ideas', items: ideaItems });
      result.push({ title: 'Skills', items: skillItems });
      result.push({ title: 'Media', items: mediaItems });
    }

    return result.filter((s) => s.items.length > 0);
  }, [q, posts, ideas, media, router, closePalette, openDrawer]);

  const flatItems = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  if (highlight >= flatItems.length && flatItems.length > 0) {
    setHighlight(flatItems.length - 1);
  }

  if (!paletteOpen) return null;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (flatItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = flatItems[highlight];
      item?.onSelect();
    }
  }

  let runningIndex = -1;

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closePalette();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(11,15,16,.32)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '12vh',
      }}
    >
      <div
        style={{
          width: 560,
          maxWidth: '90vw',
          maxHeight: '70vh',
          background: 'var(--surface)',
          borderRadius: 'var(--radius-modal)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-hover)',
          animation: 'fadeUp 0.16s ease',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 14 14" style={{ flexShrink: 0, color: 'var(--ink-muted)' }}>
            <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M9.2 9.2 L12.5 12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlight(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search or jump to…"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14,
              color: 'var(--ink)',
            }}
          />
        </div>

        <div style={{ overflowY: 'auto', flex: 1, padding: '4px 0' }}>
          {flatItems.length === 0 && (
            <div style={{ padding: '24px 16px', fontSize: 12.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
              No results
            </div>
          )}
          {sections.map((section) => (
            <div key={section.title}>
              <SectionHeader>{section.title}</SectionHeader>
              {section.items.map((item) => {
                runningIndex += 1;
                const idx = runningIndex;
                const isActive = idx === highlight;
                return (
                  <div
                    key={item.key}
                    onMouseEnter={() => setHighlight(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      item.onSelect();
                    }}
                    className={cn()}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 14px',
                      margin: '0 6px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: isActive ? 'rgba(79,209,197,0.14)' : 'transparent',
                      color: 'var(--ink)',
                    }}
                  >
                    <span style={{ display: 'flex', color: 'var(--ink-muted)', flexShrink: 0 }}>{item.glyph}</span>
                    <span style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.label}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        color: 'var(--ink-faint)',
                        flexShrink: 0,
                      }}
                    >
                      {item.tag}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border)',
            padding: '8px 16px',
            fontSize: 10.5,
            color: 'var(--ink-faint)',
          }}
        >
          ↑↓ navigate · ↵ select · esc close
        </div>
      </div>
    </div>
  );
}
