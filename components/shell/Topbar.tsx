'use client';

import { useAppStore, BUSINESSES } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useUiStore } from '@/lib/store/uiStore';

export default function Topbar() {
  const { workspace, scope, setScope, theme, toggleTheme } = useAppStore();
  const openPalette = useUiStore((s) => s.openPalette);
  const currentBiz = useBusinessStore((s) => s.businesses[workspace]);
  const current = currentBiz
    ? { id: currentBiz.id, name: currentBiz.name, short: currentBiz.short, color: currentBiz.color }
    : (BUSINESSES.find((b) => b.id === workspace) ?? BUSINESSES[0]);

  return (
    <header
      style={{
        height: 56,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '0 18px',
        background: 'var(--surface-blur)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      {/* Search */}
      <button
        onClick={openPalette}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          width: 320,
          maxWidth: '40vw',
          padding: '7px 10px',
          borderRadius: 'var(--radius-pill)',
          border: '1px solid var(--border)',
          background: 'var(--surface)',
          color: 'var(--ink-muted)',
          cursor: 'pointer',
          fontSize: 12.5,
        }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" style={{ flexShrink: 0 }}>
          <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M9.2 9.2 L12.5 12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <span style={{ flex: 1, textAlign: 'left' }}>Search or jump to…</span>
        <span
          style={{
            fontFamily: 'var(--font-geist-mono)',
            fontSize: 9.5,
            padding: '2px 5px',
            borderRadius: 5,
            border: '1px solid var(--border-strong)',
            color: 'var(--ink-faint)',
          }}
        >
          ⌘K
        </span>
      </button>

      {/* Right controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* Scope toggle */}
        <div
          style={{
            display: 'flex',
            padding: 2,
            borderRadius: 'var(--radius-pill)',
            border: '1px solid var(--border)',
            background: 'var(--surface)',
          }}
        >
          <button
            onClick={() => setScope('current')}
            style={{
              padding: '5px 12px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              cursor: 'pointer',
              fontSize: 11.5,
              fontWeight: 500,
              background: scope === 'current' ? 'var(--accent)' : 'transparent',
              color: scope === 'current' ? '#fff' : 'var(--ink-secondary)',
              transition: 'all 0.15s ease',
            }}
          >
            {current.name}
          </button>
          <button
            onClick={() => setScope('all')}
            style={{
              padding: '5px 12px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              cursor: 'pointer',
              fontSize: 11.5,
              fontWeight: 500,
              background: scope === 'all' ? 'var(--accent)' : 'transparent',
              color: scope === 'all' ? '#fff' : 'var(--ink-secondary)',
              transition: 'all 0.15s ease',
            }}
          >
            All businesses
          </button>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--ink-secondary)',
          }}
        >
          {theme === 'light' ? (
            <svg width="15" height="15" viewBox="0 0 15 15">
              <circle cx="7.5" cy="7.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path
                d="M7.5 1.2 V2.6 M7.5 12.4 V13.8 M1.2 7.5 H2.6 M12.4 7.5 H13.8 M3.2 3.2 L4.2 4.2 M10.8 10.8 L11.8 11.8 M3.2 11.8 L4.2 10.8 M10.8 4.2 L11.8 3.2"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 15 15">
              <path
                d="M12.8 9.4 A5.6 5.6 0 1 1 5.6 2.2 A4.4 4.4 0 0 0 12.8 9.4 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>

        {/* Notifications */}
        <button
          aria-label="Notifications"
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--ink-secondary)',
            position: 'relative',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 15 15">
            <path
              d="M7.5 2.4 a3 3 0 0 1 3 3 v2.3 l1.1 1.9 H3.4 L4.5 7.7 V5.4 a3 3 0 0 1 3-3 Z M6.2 12 a1.3 1.3 0 0 0 2.6 0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
          <span
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--danger)',
            }}
          />
        </button>

        {/* Avatar */}
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            background: '#3f4a54',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          SX
        </div>
      </div>
    </header>
  );
}
