'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useUiStore } from '@/lib/store/uiStore';
import { createBrowserClient } from '@/lib/db/supabase';

function initialsFromEmail(email: string | undefined): string {
  if (!email) return '?';
  const local = email.split('@')[0] ?? email;
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return local.slice(0, 2).toUpperCase();
}

export default function Topbar() {
  const { activeBusinessId, theme, toggleTheme } = useAppStore();
  const openPalette = useUiStore((s) => s.openPalette);
  const currentBiz = useBusinessStore((s) =>
    activeBusinessId ? s.businesses[activeBusinessId] : undefined
  );
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    void createBrowserClient()
      .auth.getUser()
      .then(({ data }) => setUserEmail(data.user?.email ?? null));
  }, []);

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

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {currentBiz ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 12px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              fontSize: 11.5,
              fontWeight: 500,
              color: 'var(--ink-secondary)',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: currentBiz.color,
                flexShrink: 0,
              }}
            />
            {currentBiz.name}
          </div>
        ) : null}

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

        <div
          title={userEmail ?? undefined}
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
          {initialsFromEmail(userEmail ?? undefined)}
        </div>
      </div>
    </header>
  );
}
