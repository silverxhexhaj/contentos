'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '@/lib/store/appStore';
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

function initialsFromEmail(email: string | undefined): string {
  if (!email) return '?';
  const local = email.split('@')[0] ?? email;
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return local.slice(0, 2).toUpperCase();
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const activeBusinessId = useAppStore((s) => s.activeBusinessId);
  const setActiveBusiness = useAppStore((s) => s.setActiveBusiness);
  const bizMap = useBusinessStore((s) => s.businesses);
  const [open, setOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    void createBrowserClient()
      .auth.getUser()
      .then(({ data }) => setUserEmail(data.user?.email ?? null));
  }, []);

  async function handleSignOut() {
    await createBrowserClient().auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const workspaces = useMemo(() => {
    return orderedBusinessIds(bizMap).map((id) => {
      const b = bizMap[id];
      return { id, name: b.name, short: b.short, color: b.color, caption: b.caption || b.industry };
    });
  }, [bizMap]);

  const current = workspaces.find((b) => b.id === activeBusinessId) ?? workspaces[0];
  const accountCount = workspaces.reduce((sum, w) => sum + (bizMap[w.id]?.accounts?.length ?? 0), 0);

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
          {current ? (
            <Avatar short={current.short} color={current.color} />
          ) : (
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
              +
            </div>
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
              {current?.name ?? 'Add a business'}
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
              {current?.caption ?? 'Get started'}
            </div>
          </div>
          <svg width="10" height="10" viewBox="0 0 10 10" style={{ flexShrink: 0 }}>
            <path d="M2 3.5 L5 6.5 L8 3.5" stroke="var(--ink-muted)" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {open && (
          <>
            <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 20 }} />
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
                    setActiveBusiness(b.id);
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
                    background: activeBusinessId === b.id ? 'rgba(11,126,133,.10)' : 'transparent',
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
            >
              <svg width="16" height="16" viewBox="0 0 16 16" style={{ flexShrink: 0 }}>
                <path d={item.d} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span style={{ flex: 1 }}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div style={{ borderTop: '1px solid var(--border)', padding: '10px 12px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 2px', marginBottom: 4 }}>
          <div style={{ display: 'flex' }}>
            {workspaces.slice(0, 4).map((w, i) => (
              <div
                key={w.id}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  background: w.color,
                  border: '1.5px solid var(--surface)',
                  marginLeft: i === 0 ? 0 : -5,
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: 10.5, color: 'var(--ink-muted)', flex: 1 }}>
            {accountCount} {accountCount === 1 ? 'account' : 'accounts'}
          </span>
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
          <Avatar short={initialsFromEmail(userEmail ?? undefined)} color="#3f4a54" size={24} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {userEmail ?? 'Signed in'}
            </div>
          </div>
          <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
