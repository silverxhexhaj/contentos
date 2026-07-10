'use client';

import { useAppStore } from '@/lib/store/appStore';
import PostDrawer from '@/components/shared/PostDrawer';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import CommandPalette from './CommandPalette';

export default function Shell({ children }: { children: React.ReactNode }) {
  const toast = useAppStore((s) => s.toast);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100vh', overflow: 'hidden' }}>
        <Topbar />
        <main style={{ flex: 1, overflowY: 'auto' }}>{children}</main>
      </div>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--dark-block)',
            color: '#fff',
            padding: '10px 18px',
            borderRadius: 'var(--radius-pill)',
            fontSize: 12.5,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: 'var(--shadow-hover)',
            zIndex: 100,
            animation: 'fadeUp 0.2s ease',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14">
            <path d="M2.8 7.2 L5.6 10 L11.2 3.6" fill="none" stroke="#4fd1c5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {toast}
        </div>
      )}

      <PostDrawer />
      <CommandPalette />
    </div>
  );
}
