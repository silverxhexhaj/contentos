'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import NewBusinessModal from '@/components/business/NewBusinessModal';

/**
 * Shown when the user has no businesses yet. Blocks operational pages until
 * they create their first workspace.
 */
export default function FirstBusinessGate({ children }: { children: React.ReactNode }) {
  const hydrated = useBusinessStore((s) => s.hydrated);
  const businesses = useBusinessStore((s) => s.businesses);
  const activeBusinessId = useAppStore((s) => s.activeBusinessId);
  const [addOpen, setAddOpen] = useState(false);
  const router = useRouter();

  const count = Object.keys(businesses).length;

  if (!hydrated) return <>{children}</>;

  if (count === 0 || !activeBusinessId) {
    return (
      <div
        style={{
          maxWidth: 480,
          margin: '80px auto',
          padding: '0 24px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <NewBusinessModal
          open={addOpen}
          onOpenChange={setAddOpen}
          onCreated={() => router.push('/settings')}
        />
        <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--ink)', letterSpacing: '-0.02em' }}>
          Create your first business
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          ContentOS organizes content, ideas, and media per business. Add a brand to get started —
          nothing is pre-filled for you.
        </p>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          style={{
            alignSelf: 'center',
            marginTop: 8,
            padding: '10px 18px',
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: 'var(--shadow-accent)',
          }}
        >
          + Add business
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
