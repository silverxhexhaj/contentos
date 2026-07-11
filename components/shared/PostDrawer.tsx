'use client';

import { useRouter } from 'next/navigation';
import { SEED } from '@/lib/seed';
import { decoratePost } from '@/lib/posts/decorate';
import { addDays, dateFromKey, dateKeyFromDate } from '@/lib/posts/dates';
import { useUiStore } from '@/lib/store/uiStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { Drawer, Button, StatusPill } from '@/components/ui';
import type { Status } from '@/components/ui';

export default function PostDrawer() {
  const router = useRouter();
  const drawerPostId = useUiStore((s) => s.drawerPostId);
  const closeDrawer = useUiStore((s) => s.closeDrawer);
  const posts = usePostsStore((s) => s.posts);
  const duplicatePost = usePostsStore((s) => s.duplicatePost);
  const updatePost = usePostsStore((s) => s.updatePost);
  const removePost = usePostsStore((s) => s.removePost);
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const showToast = useAppStore((s) => s.showToast);

  const rawPost = drawerPostId ? posts.find((p) => p.id === drawerPostId) : undefined;
  const post = rawPost ? decoratePost(rawPost) : null;

  const open = Boolean(drawerPostId && post);

  const generation = post ? SEED.generations[post.biz] : undefined;
  // Prefer the post's own saved content; seed generations are only a fallback
  // for demo posts that predate content persistence.
  const captionPreview = post?.caption ?? generation?.short ?? generation?.cap ?? '';

  function handleEditInStudio() {
    if (!post) return;
    const caption = post.caption ?? generation?.cap ?? '';
    loadStudio({
      biz: post.biz,
      plats: [post.pl],
      generated: true,
      generating: false,
      version: 1,
      caption,
      captionLive: caption,
      clientFeedback: post.feedback?.trim() || null,
      ...(post.hook ? { hooks: [post.hook], hookIdx: 0 } : {}),
      ...(post.hashtags?.length ? { hashtags: post.hashtags } : {}),
      ...(post.cta ? { ctaLine: post.cta } : {}),
      ...(post.imageUrl ? { imgUrl: post.imageUrl, imgGen: true } : { imgUrl: '', imgGen: false }),
    });
    closeDrawer();
    router.push('/create');
  }

  function handleDuplicate() {
    if (!post) return;
    duplicatePost(post.id);
    showToast('Post duplicated');
    closeDrawer();
  }

  function handlePlusOneDay() {
    if (!post) return;
    const next = dateKeyFromDate(addDays(dateFromKey(post.day), 1));
    updatePost(post.id, { day: next });
    showToast('Moved +1 day');
  }

  function handleDelete() {
    if (!post) return;
    removePost(post.id);
    showToast('Post deleted');
    closeDrawer();
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) closeDrawer();
      }}
      title="Post preview"
      headerRight={
        post ? (
          <div className="flex items-center gap-2">
            <StatusPill status={post.status as Status} />
            <button
              onClick={closeDrawer}
              aria-label="Close"
              className="text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              style={{ fontSize: 16, lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        ) : null
      }
      footer={
        post ? (
          <div className="flex w-full flex-col gap-2">
            <Button fullWidth onClick={handleEditInStudio}>
              Edit in Studio
            </Button>
            <div className="flex w-full gap-2">
              <Button variant="secondary" size="sm" fullWidth onClick={handleDuplicate}>
                Duplicate
              </Button>
              <Button variant="secondary" size="sm" fullWidth onClick={handlePlusOneDay}>
                +1 day
              </Button>
              <Button variant="danger" size="sm" fullWidth onClick={handleDelete}>
                Delete
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      {post ? (
        <div className="flex flex-col gap-4">
          <div
            className="relative flex items-center justify-between rounded-[var(--radius-card)] overflow-hidden"
            style={{ height: 96, background: post.thumb, padding: 12 }}
          >
            <span
              className="inline-flex items-center justify-center rounded-full"
              style={{ width: 28, height: 28, background: post.pColor }}
            >
              <svg width="14" height="14" viewBox="0 0 12 12">
                <path d={post.pGlyph} fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span
              className="inline-flex items-center rounded-[var(--radius-pill)] bg-white/85"
              style={{ padding: '3px 9px', fontSize: 11, fontWeight: 600, color: post.pColor }}
            >
              {post.pName}
            </span>
          </div>

          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{post.title}</div>

          {post.feedback?.trim() ? (
            <div
              className="rounded-[var(--radius-card)]"
              style={{
                background: 'color-mix(in srgb, #c2620b 10%, transparent)',
                border: '1px solid color-mix(in srgb, #c2620b 28%, transparent)',
                padding: 12,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: '#c2620b',
                  marginBottom: 6,
                }}
              >
                CLIENT FEEDBACK
              </div>
              <div style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--ink)', whiteSpace: 'pre-wrap' }}>
                {post.feedback.trim()}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3" style={{ fontSize: 12 }}>
            <div>
              <div className="text-[var(--ink-tertiary)]" style={{ fontSize: 10.5 }}>
                When
              </div>
              <div>{post.dateLabel} · {post.time}</div>
            </div>
            <div>
              <div className="text-[var(--ink-tertiary)]" style={{ fontSize: 10.5 }}>
                Type
              </div>
              <div>{post.type}</div>
            </div>
            <div>
              <div className="text-[var(--ink-tertiary)]" style={{ fontSize: 10.5 }}>
                Business
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block rounded-full"
                  style={{ width: 8, height: 8, background: post.bizColor }}
                />
                {post.bizName}
              </div>
            </div>
            <div>
              <div className="text-[var(--ink-tertiary)]" style={{ fontSize: 10.5 }}>
                Campaign
              </div>
              <div>{post.camp || '—'}</div>
            </div>
          </div>

          {captionPreview ? (
            <div
              className="rounded-[var(--radius-card)]"
              style={{ background: 'var(--border-hairline)', padding: 12, fontSize: 12, whiteSpace: 'pre-line' }}
            >
              {captionPreview}
            </div>
          ) : null}

          {post.er ? (
            <div style={{ fontSize: 12, color: 'var(--success)' }}>
              Engagement {post.er} · Reach {post.reach}
            </div>
          ) : null}
        </div>
      ) : null}
    </Drawer>
  );
}
