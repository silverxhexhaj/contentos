'use client';

import type { PlannedPost } from '@/app/api/ai/plan-week/route';
import type { PlatformId } from '@/lib/seed/types';
import { Button } from '@/components/ui';

const PLATFORMS: PlatformId[] = ['ig', 'li', 'x', 'tt', 'fb', 'yt'];

export interface PreviewPost extends PlannedPost {
  included: boolean;
}

export default function PlanWeekPreview({
  posts,
  brandName,
  busy,
  onChange,
  onCancel,
  onApprove,
}: {
  posts: PreviewPost[];
  brandName: string;
  busy: boolean;
  onChange: (next: PreviewPost[]) => void;
  onCancel: () => void;
  onApprove: () => void;
}) {
  const includedCount = posts.filter((p) => p.included).length;

  function patch(idx: number, patch: Partial<PreviewPost>) {
    onChange(posts.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(11,15,16,.45)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: 'min(720px, 100%)',
          maxHeight: '88vh',
          overflow: 'auto',
          background: 'var(--surface)',
          borderRadius: 16,
          border: '1px solid var(--border)',
          boxShadow: '0 24px 64px rgba(11,15,16,.24)',
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 6 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Review week plan</h2>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{brandName}</span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--ink-muted)', margin: '0 0 14px', lineHeight: 1.5 }}>
          Edit or uncheck posts before they enter the calendar. Nothing is scheduled until you approve.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {posts.map((p, idx) => (
            <div
              key={idx}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 12,
                opacity: p.included ? 1 : 0.55,
                background: 'var(--bg)',
              }}
            >
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input
                  type="checkbox"
                  checked={p.included}
                  onChange={(e) => patch(idx, { included: e.target.checked })}
                  aria-label="Include post"
                />
                <select
                  value={p.platform}
                  onChange={(e) => patch(idx, { platform: e.target.value })}
                  style={{ fontSize: 11, borderRadius: 8, padding: '4px 8px' }}
                >
                  {PLATFORMS.map((pl) => (
                    <option key={pl} value={pl}>
                      {pl.toUpperCase()}
                    </option>
                  ))}
                </select>
                <input
                  value={p.type || 'Post'}
                  onChange={(e) => patch(idx, { type: e.target.value })}
                  style={{ width: 90, fontSize: 11, borderRadius: 8, padding: '4px 8px' }}
                />
                <span style={{ fontSize: 11, color: 'var(--ink-muted)', marginLeft: 'auto' }}>
                  Day +{p.dayOffset ?? 0} · {p.time || '10:00'}
                </span>
              </div>
              <input
                value={p.title || ''}
                onChange={(e) => patch(idx, { title: e.target.value })}
                placeholder="Title"
                style={{
                  width: '100%',
                  fontSize: 12.5,
                  fontWeight: 600,
                  border: 'none',
                  background: 'transparent',
                  marginBottom: 6,
                  outline: 'none',
                }}
              />
              <textarea
                value={p.caption || ''}
                onChange={(e) => patch(idx, { caption: e.target.value })}
                rows={3}
                style={{
                  width: '100%',
                  fontSize: 12,
                  lineHeight: 1.45,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 8,
                  resize: 'vertical',
                  background: 'var(--surface)',
                }}
              />
              <input
                value={p.hook || ''}
                onChange={(e) => patch(idx, { hook: e.target.value })}
                placeholder="Hook"
                style={{
                  width: '100%',
                  fontSize: 11,
                  marginTop: 6,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '5px 8px',
                }}
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={onApprove}
            disabled={busy || includedCount === 0}
          >
            {busy ? 'Adding…' : `Approve ${includedCount} post${includedCount === 1 ? '' : 's'}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
