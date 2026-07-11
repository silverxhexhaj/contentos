'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useAppStore, BUSINESSES } from '@/lib/store/appStore';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { createBrowserClient } from '@/lib/db/supabase';
import { NAV_ITEMS } from './navItems';
import NewBusinessModal from '@/components/business/NewBusinessModal';

function Avatar({ short, color, size = 26 }: { short: string; color: string; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 7,
        background: color,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.4,
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {short}
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { workspace, scope, setWorkspace, setScope } = useAppStore();
  const bizMap = useBusinessStore((s) => s.businesses);
  const [open, setOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  async function handleSignOut() {
    await createBrowserClient().auth.signOut();
    router.push('/login');
    router.refresh();
  }

  // DB-backed workspace list (includes user-created businesses); falls back
  // to the static seed list until hydration completes.
  const workspaces = useMemo(() => {
    const ids = orderedBusinessIds(bizMap);
    if (!ids.length) return BUSINESSES;
    return ids.map((id) => {
      const b = bizMap[id];
      return { id, name: b.name, short: b.short, color: b.color, caption: b.caption || b.industry };
    });
  }, [bizMap]);

  const current = workspaces.find((b) => b.id === workspace) ?? workspaces[0];

  return (
    <aside
      style={{
        width: 224,
        flexShrink: 0,
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-blur)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderRight: '1px solid var(--border)',
        position: 'relative',
      }}
    >
      <NewBusinessModal open={addOpen} onOpenChange={setAddOpen} />
      {/* Workspace switcher */}
      <div style={{ padding: '14px 12px 8px', position: 'relative' }}>
        <button
          onClick={() => setOpen((v) => !v)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '8px 9px',
            borderRadius: 'var(--radius-input)',
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          {scope === 'all' ? (
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 7,
                background: 'rgba(11,126,133,.12)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                flexShrink: 0,
              }}
            >
              ✦
            </div>
          ) : (
            <Avatar short={current.short} color={current.color} />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {scope === 'all' ? 'All businesses' : current.name}
            </div>
            <div
              style={{
                fontSize: 10.5,
                color: 'var(--ink-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {scope === 'all' ? 'Combined view' : current.caption}
            </div>
          </div>
          <svg width="10" height="10" viewBox="0 0 10 10" style={{ flexShrink: 0 }}>
            <path d="M2 3.5 L5 6.5 L8 3.5" stroke="var(--ink-muted)" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {open && (
          <>
            <div
              onClick={() => setOpen(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 20 }}
            />
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 12,
                right: 12,
                marginTop: 6,
                background: 'var(--surface)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-card)',
                boxShadow: 'var(--shadow-hover)',
                padding: 6,
                zIndex: 21,
                animation: 'fadeUp 0.2s ease',
              }}
            >
              {workspaces.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    setWorkspace(b.id);
                    setOpen(false);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    padding: '7px 8px',
                    borderRadius: 9,
                    border: 'none',
                    background: workspace === b.id && scope === 'current' ? 'rgba(11,126,133,.10)' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Avatar short={b.short} color={b.color} size={22} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>{b.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{b.caption}</div>
                  </div>
                </button>
              ))}
              <button
                onClick={() => {
                  setScope('all');
                  setOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '7px 8px',
                  borderRadius: 9,
                  border: 'none',
                  background: scope === 'all' ? 'rgba(11,126,133,.10)' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  marginTop: 2,
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 7,
                    background: 'rgba(11,126,133,.12)',
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    flexShrink: 0,
                  }}
                >
                  ✦
                </div>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--accent)' }}>All businesses</div>
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  setAddOpen(true);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '7px 8px',
                  borderRadius: 9,
                  border: '1px dashed var(--border-strong)',
                  background: 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  marginTop: 6,
                  color: 'var(--ink-muted)',
                  fontSize: 12,
                }}
              >
                + Add business
              </button>
            </div>
          </>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 10px' }}>
        {NAV_ITEMS.map((item) => {
          const active = pathname?.startsWith(item.href);
          return (
            <Link
              key={item.id}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 9,
                marginBottom: 2,
                fontSize: 12.5,
                fontWeight: active ? 600 : 500,
                color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                background: active ? 'rgba(11,126,133,.10)' : 'transparent',
                textDecoration: 'none',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = '#e7eded';
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = 'transparent';
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" style={{ flexShrink: 0 }}>
                <path d={item.d} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.id === 'content' && (
                <span
                  style={{
                    fontFamily: 'var(--font-geist-mono)',
                    fontSize: 9,
                    color: 'var(--ink-muted)',
                    minWidth: 14,
                    textAlign: 'center',
                  }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '10px 12px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 2px', marginBottom: 4 }}>
          <div style={{ display: 'flex' }}>
            {['#0b7e85', '#7c5c3e', '#3f4a54', '#b45309'].map((c, i) => (
              <div
                key={c}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  background: c,
                  border: '1.5px solid var(--surface)',
                  marginLeft: i === 0 ? 0 : -5,
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: 10.5, color: 'var(--ink-muted)', flex: 1 }}>14 accounts</span>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', animation: 'pulseDot 2s ease-in-out infinite' }} />
        </div>
        <Link
          href="/settings"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 8px',
            borderRadius: 8,
            fontSize: 12,
            color: 'var(--ink-secondary)',
            textDecoration: 'none',
          }}
        >
          Settings
        </Link>
        <button
          onClick={handleSignOut}
          title="Sign out"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '7px 8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            textAlign: 'left',
            borderRadius: 8,
          }}
        >
          <Avatar short="SX" color="#3f4a54" size={24} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>Silver Xhexhaj</div>
            <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>Pro plan</div>
          </div>
          <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
