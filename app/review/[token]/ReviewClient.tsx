'use client';

import * as React from 'react';
import type { SeedBusiness, SeedPost } from '@/lib/seed/types';
import { SEED } from '@/lib/seed';
import { formatDateLabel } from '@/lib/posts/dates';
import { Instagram } from '@/components/studio/previews/Instagram';
import { LinkedIn } from '@/components/studio/previews/LinkedIn';
import { XPost } from '@/components/studio/previews/XPost';
import { Vertical } from '@/components/studio/previews/Vertical';
import { Facebook } from '@/components/studio/previews/Facebook';

/**
 * Public client-approval page. No login — the share token in the URL is the
 * credential. Clients see platform-accurate previews and tap Approve or
 * Request changes per post.
 */

type Decision = 'approved' | 'changes' | null;

export function ReviewClient({
  token,
  business,
  initialPosts,
}: {
  token: string;
  business: SeedBusiness;
  initialPosts: SeedPost[];
}) {
  const [decisions, setDecisions] = React.useState<Record<string, Decision>>(() => {
    const initial: Record<string, Decision> = {};
    for (const p of initialPosts) if (p.status === 'approved') initial[p.id] = 'approved';
    return initial;
  });

  const pending = initialPosts.filter((p) => decisions[p.id] == null).length;

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#f4f6f6',
        fontFamily: 'var(--font-geist-sans), sans-serif',
        color: '#0b0f10',
        paddingBottom: 60,
      }}
    >
      {/* Header */}
      <header
        style={{
          background: '#fff',
          borderBottom: '1px solid #e3e9e8',
          padding: '18px 22px',
          position: 'sticky',
          top: 0,
          zIndex: 5,
        }}
      >
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: business.color,
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {business.short}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{business.name}</div>
            <div style={{ fontSize: 11.5, color: '#647070' }}>Content review</div>
          </div>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              color: pending > 0 ? '#c2620b' : '#15803d',
              background: pending > 0 ? '#fdf1e3' : '#e9f6ee',
              borderRadius: 999,
              padding: '4px 12px',
            }}
          >
            {pending > 0 ? `${pending} awaiting your review` : 'All reviewed ✓'}
          </span>
        </div>
      </header>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '22px 18px' }}>
        {initialPosts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', color: '#647070' }}>
            <div style={{ fontSize: 34, marginBottom: 10 }}>✨</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#0b0f10', marginBottom: 6 }}>
              Nothing to review right now
            </div>
            <div style={{ fontSize: 12.5 }}>New content will appear here when it&apos;s ready for you.</div>
          </div>
        ) : (
          initialPosts.map((post) => (
            <ReviewPostCard
              key={post.id}
              token={token}
              post={post}
              business={business}
              decision={decisions[post.id] ?? null}
              onDecided={(d) => setDecisions((prev) => ({ ...prev, [post.id]: d }))}
            />
          ))
        )}
        <div style={{ textAlign: 'center', marginTop: 28, fontSize: 10.5, color: '#94a3ad' }}>
          Powered by ContentOS
        </div>
      </div>
    </main>
  );
}

function ReviewPostCard({
  token,
  post,
  business,
  decision,
  onDecided,
}: {
  token: string;
  post: SeedPost;
  business: SeedBusiness;
  decision: Decision;
  onDecided: (d: Decision) => void;
}) {
  const [showFeedback, setShowFeedback] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');
  const [copyNote, setCopyNote] = React.useState('');
  const [imageNote, setImageNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);

  const platform = SEED.platforms.find((p) => p.id === post.pl);
  const caption = post.caption || post.title || '';
  const previewProps = {
    business,
    caption,
    hashtags: post.hashtags ?? [],
    imgRatio: '4:5',
    imgGen: Boolean(post.imageUrl),
    imgUrl: post.imageUrl,
  };

  let mockup: React.ReactNode;
  switch (post.pl) {
    case 'li':
      mockup = <LinkedIn {...previewProps} />;
      break;
    case 'x':
      mockup = <XPost {...previewProps} />;
      break;
    case 'tt':
      mockup = <Vertical {...previewProps} variant="tt" />;
      break;
    case 'yt':
      mockup = <Vertical {...previewProps} variant="yt" />;
      break;
    case 'fb':
      mockup = <Facebook {...previewProps} />;
      break;
    default:
      mockup = <Instagram {...previewProps} />;
  }

  async function decide(action: 'approve' | 'changes') {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const comments = [
        copyNote.trim()
          ? { targetKind: 'copy' as const, targetId: post.id, comment: copyNote.trim() }
          : null,
        imageNote.trim()
          ? { targetKind: 'image' as const, targetId: post.id, comment: imageNote.trim() }
          : null,
      ].filter(Boolean);

      const res = await fetch(`/api/review/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          action,
          feedback: feedback.trim() || undefined,
          packageId: post.packageId,
          comments,
        }),
      });
      if (!res.ok) throw new Error('failed');
      onDecided(action === 'approve' ? 'approved' : 'changes');
      setShowFeedback(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      style={{
        background: '#fff',
        border: '1px solid #e3e9e8',
        borderRadius: 16,
        padding: 18,
        marginBottom: 16,
        boxShadow: '0 1px 4px rgba(11,15,16,.04)',
      }}
    >
      {/* Meta row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 600,
            color: '#fff',
            background: platform?.color ?? '#647070',
            borderRadius: 999,
            padding: '3px 10px',
          }}
        >
          {platform?.name ?? post.pl}
        </span>
        <span style={{ fontSize: 11, color: '#647070' }}>
          {post.type} · planned {formatDateLabel(post.day)} · {post.time}
        </span>
        <span style={{ marginLeft: 'auto' }}>
          {decision === 'approved' ? (
            <Badge bg="#e9f6ee" color="#15803d">Approved ✓</Badge>
          ) : decision === 'changes' ? (
            <Badge bg="#fdecec" color="#b91c1c">Changes requested</Badge>
          ) : (
            <Badge bg="#fdf1e3" color="#c2620b">Awaiting review</Badge>
          )}
        </span>
      </div>

      {/* Preview + caption side by side on wide, stacked on mobile */}
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flexShrink: 0 }}>{mockup}</div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.1em', color: '#94a3ad', marginBottom: 6 }}>
            FULL CAPTION
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.65, whiteSpace: 'pre-wrap', color: '#1c2426' }}>
            {caption}
          </div>
          {post.hashtags?.length ? (
            <div style={{ fontSize: 12, color: '#0b7e85', marginTop: 10, lineHeight: 1.6 }}>
              {post.hashtags.join(' ')}
            </div>
          ) : null}
        </div>
      </div>

      {/* Actions */}
      {decision !== 'approved' && decision !== 'changes' ? (
        <div style={{ marginTop: 16 }}>
          {showFeedback ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <textarea
                autoFocus
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Overall feedback (e.g. shorter, mention weekend offer…)"
                rows={2}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  fontSize: 13,
                  lineHeight: 1.5,
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: '1px solid #e3e9e8',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                }}
              />
              <input
                value={copyNote}
                onChange={(e) => setCopyNote(e.target.value)}
                placeholder="Comment on copy (optional)"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  fontSize: 12.5,
                  padding: '8px 12px',
                  borderRadius: 11,
                  border: '1px solid #e3e9e8',
                  fontFamily: 'inherit',
                }}
              />
              <input
                value={imageNote}
                onChange={(e) => setImageNote(e.target.value)}
                placeholder="Comment on image (optional)"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  fontSize: 12.5,
                  padding: '8px 12px',
                  borderRadius: 11,
                  border: '1px solid #e3e9e8',
                  fontFamily: 'inherit',
                }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <ActionButton onClick={() => decide('changes')} disabled={busy} variant="danger">
                  {busy ? 'Sending…' : 'Send feedback'}
                </ActionButton>
                <ActionButton onClick={() => setShowFeedback(false)} disabled={busy} variant="ghost">
                  Cancel
                </ActionButton>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <ActionButton onClick={() => decide('approve')} disabled={busy} variant="approve">
                {busy ? 'Saving…' : '✓ Approve'}
              </ActionButton>
              <ActionButton onClick={() => setShowFeedback(true)} disabled={busy} variant="ghost">
                Request changes
              </ActionButton>
            </div>
          )}
          {error ? (
            <div style={{ fontSize: 11.5, color: '#b91c1c', marginTop: 8 }}>
              Couldn&apos;t save — check your connection and try again.
            </div>
          ) : null}
        </div>
      ) : decision === 'changes' ? (
        <div style={{ marginTop: 14, fontSize: 12, color: '#647070' }}>
          Your feedback was sent — the team will revise this post.
        </div>
      ) : null}
    </section>
  );
}

function Badge({ bg, color, children }: { bg: string; color: string; children: React.ReactNode }) {
  return (
    <span style={{ fontSize: 10.5, fontWeight: 600, background: bg, color, borderRadius: 999, padding: '3px 10px' }}>
      {children}
    </span>
  );
}

function ActionButton({
  onClick,
  disabled,
  variant,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  variant: 'approve' | 'danger' | 'ghost';
  children: React.ReactNode;
}) {
  const styles: Record<string, React.CSSProperties> = {
    approve: { background: '#0b7e85', color: '#fff', border: '1px solid #0b7e85' },
    danger: { background: '#b91c1c', color: '#fff', border: '1px solid #b91c1c' },
    ghost: { background: '#fff', color: '#4f5a5b', border: '1px solid #e3e9e8' },
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles[variant],
        fontSize: 12.5,
        fontWeight: 600,
        borderRadius: 999,
        padding: '9px 18px',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}
