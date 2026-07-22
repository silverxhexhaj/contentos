'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import type { StoryFrame, VideoScript } from '@/lib/packages/types';

/** Editors for story frames, X threads, and short-video scripts. */
export function FormatEditors() {
  const format = useStudioStore((s) => s.format);
  const frames = useStudioStore((s) => s.frames);
  const thread = useStudioStore((s) => s.thread);
  const video = useStudioStore((s) => s.video);
  const setField = useStudioStore((s) => s.setField);

  if (format === 'Story' || format === 'Stories') {
    const list: StoryFrame[] = frames.length
      ? frames
      : [
          { index: 0, text: '', stickerHint: '' },
          { index: 1, text: '', stickerHint: '' },
        ];
    return (
      <EditorCard title="Story frames">
        {list.map((f, i) => (
          <div key={i} className="mb-2 rounded-[10px] border border-[var(--border)] p-2.5">
            <textarea
              className="mb-1 w-full resize-none border-none bg-transparent text-[12px] font-semibold outline-none"
              rows={2}
              value={f.text}
              placeholder={`Frame ${i + 1} text`}
              onChange={(e) => {
                const next = list.map((x, idx) =>
                  idx === i ? { ...x, index: i, text: e.target.value } : { ...x, index: idx }
                );
                setField({ frames: next });
              }}
            />
            <input
              className="w-full border-none bg-transparent text-[10.5px] text-[var(--ink-muted)] outline-none"
              value={f.stickerHint || ''}
              placeholder="Sticker / interactive hint"
              onChange={(e) => {
                const next = list.map((x, idx) =>
                  idx === i
                    ? { ...x, index: i, stickerHint: e.target.value }
                    : { ...x, index: idx }
                );
                setField({ frames: next });
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className="text-[11px] font-semibold text-[var(--accent)]"
          onClick={() =>
            setField({
              frames: [
                ...list.map((x, i) => ({ ...x, index: i })),
                { index: list.length, text: '', stickerHint: '' },
              ],
            })
          }
        >
          + Add frame
        </button>
      </EditorCard>
    );
  }

  if (format === 'X thread') {
    const list = thread.length ? thread : [{ index: 0, text: '' }];
    return (
      <EditorCard title="Thread posts">
        {list.map((t, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <span className="mt-1 text-[10px] font-semibold text-[var(--ink-muted)]">{i + 1}/</span>
            <textarea
              className="flex-1 resize-y rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[12px] outline-none"
              rows={2}
              value={t.text}
              onChange={(e) => {
                const next = list.map((x, idx) =>
                  idx === i ? { index: i, text: e.target.value } : { ...x, index: idx }
                );
                setField({ thread: next });
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className="text-[11px] font-semibold text-[var(--accent)]"
          onClick={() =>
            setField({
              thread: [...list.map((x, i) => ({ ...x, index: i })), { index: list.length, text: '' }],
            })
          }
        >
          + Add tweet
        </button>
      </EditorCard>
    );
  }

  if (format === 'Short video') {
    const empty: VideoScript = {
      hook: '',
      valueBeats: [''],
      cta: '',
      onScreenText: [''],
      shotList: [''],
      spokenScript: '',
    };
    const v: VideoScript = video ?? empty;
    return (
      <EditorCard title="Video script & shot list">
        <label className="mb-1 block text-[10.5px] font-semibold text-[var(--ink-muted)]">Hook</label>
        <input
          className="mb-3 w-full rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[12px] outline-none"
          value={v.hook}
          onChange={(e) => setField({ video: { ...v, hook: e.target.value } })}
        />
        <label className="mb-1 block text-[10.5px] font-semibold text-[var(--ink-muted)]">
          Spoken script
        </label>
        <textarea
          className="mb-3 w-full resize-y rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[12px] outline-none"
          rows={4}
          value={v.spokenScript}
          onChange={(e) => setField({ video: { ...v, spokenScript: e.target.value } })}
        />
        <label className="mb-1 block text-[10.5px] font-semibold text-[var(--ink-muted)]">
          Value beats (one per line)
        </label>
        <textarea
          className="mb-3 w-full resize-y rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[12px] outline-none"
          rows={2}
          value={(v.valueBeats || []).join('\n')}
          onChange={(e) =>
            setField({
              video: { ...v, valueBeats: e.target.value.split('\n') },
            })
          }
        />
        <label className="mb-1 block text-[10.5px] font-semibold text-[var(--ink-muted)]">
          Shot list (one per line)
        </label>
        <textarea
          className="mb-3 w-full resize-y rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[12px] outline-none"
          rows={3}
          value={(v.shotList || []).join('\n')}
          onChange={(e) =>
            setField({
              video: { ...v, shotList: e.target.value.split('\n') },
            })
          }
        />
        <label className="mb-1 block text-[10.5px] font-semibold text-[var(--ink-muted)]">
          On-screen text (one per line)
        </label>
        <textarea
          className="mb-3 w-full resize-y rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[12px] outline-none"
          rows={2}
          value={(v.onScreenText || []).join('\n')}
          onChange={(e) =>
            setField({
              video: { ...v, onScreenText: e.target.value.split('\n') },
            })
          }
        />
        <label className="mb-1 block text-[10.5px] font-semibold text-[var(--ink-muted)]">CTA</label>
        <input
          className="w-full rounded-[9px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[12px] outline-none"
          value={v.cta}
          onChange={(e) => setField({ video: { ...v, cta: e.target.value } })}
        />
      </EditorCard>
    );
  }

  return null;
}

function EditorCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)]">
      <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--ink-muted)]">
        {title}
      </div>
      {children}
    </div>
  );
}
