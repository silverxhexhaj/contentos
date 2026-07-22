'use client';

import * as React from 'react';
import { useIdeasStore } from '@/lib/store/ideasStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { useActiveBusinessId } from '@/lib/store/tenancy';
import { Button, cn } from '@/components/ui';
import type { SeedIdea } from '@/lib/seed/types';

let ideaCounter = 0;

export function CaptureBar() {
  const [text, setText] = React.useState('');
  const addIdea = useIdeasStore((s) => s.addIdea);
  const updateIdea = useIdeasStore((s) => s.updateIdea);
  const businesses = useBusinessStore((s) => s.businesses);
  const activeBusinessId = useActiveBusinessId();
  const showToast = useAppStore((s) => s.showToast);

  const save = React.useCallback(() => {
    const t = text.trim();
    if (!t) {
      showToast('Type an idea first');
      return;
    }

    // The user's real businesses, so AI scoring can file the idea into any
    // workspace (including ones created after seed), not just the SEED four.
    const bizOptions = orderedBusinessIds(businesses)
      .map((id) => businesses[id])
      .filter(Boolean)
      .map((b) => ({ id: b.id, name: b.name, industry: b.industry }));

    if (!activeBusinessId || !businesses[activeBusinessId]) {
      showToast('Select a business before saving an idea');
      return;
    }
    const biz = activeBusinessId;
    ideaCounter += 1;
    const id = `in${Date.now()}${ideaCounter}`;

    const provisional: SeedIdea = {
      id,
      kind: 'note',
      text: t,
      src: 'Quick note · just now',
      score: 0,
      biz: biz as SeedIdea['biz'],
      fmt: 'Post',
      angle: 'AI is scoring this idea…',
    };

    addIdea(provisional);
    setText('');
    showToast('Saved — AI is scoring it…');

    fetch('/api/ai/score-idea', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: t, businessId: biz, businesses: bizOptions }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && !data.error) {
          updateIdea(id, {
            biz: data.biz,
            score: data.score,
            fmt: data.fmt,
            angle: data.angle,
          });
        }
      })
      .catch(() => {
        updateIdea(id, { score: 0, angle: 'Scoring unavailable' });
      });
  }, [text, activeBusinessId, businesses, addIdea, updateIdea, showToast]);

  const onAttach = React.useCallback(
    (kind: string) => {
      if (kind === 'Screenshot') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) return;
          setText((t) => (t ? `${t} ` : '') + `[screenshot: ${file.name}] `);
          showToast('Screenshot noted in idea text — upload the file in Media for tagging');
        };
        input.click();
        return;
      }
      if (kind === 'Voice') {
        const note = window.prompt('Paste a voice transcript or summary');
        if (!note?.trim()) return;
        setText((t) => (t ? `${t}\n` : '') + note.trim());
        showToast('Voice transcript added to idea');
        return;
      }
      showToast('Unknown attach type');
    },
    [showToast]
  );

  return (
    <div
      className="flex items-center gap-2.5 bg-[var(--surface)]"
      style={{
        border: '1px solid rgba(11,126,133,.22)',
        borderRadius: '16px',
        boxShadow:
          '0 0 0 4px rgba(11,126,133,.05), 0 8px 24px rgba(11,15,16,.05)',
        padding: '12px 14px',
      }}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="var(--accent)"
        className="shrink-0"
      >
        <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
      </svg>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
        }}
        placeholder="Drop a thought, link, or observation — AI files and scores it…"
        className="flex-1 border-none outline-none bg-transparent text-[13px] text-[var(--ink)]"
      />
      <button
        type="button"
        onClick={() => onAttach('Voice')}
        className={cn(
          'shrink-0 text-[10.5px] rounded-full px-2.5 py-[3px]',
          'text-[var(--ink-muted)] border border-dashed border-[var(--ink-faint)]',
          'hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors'
        )}
      >
        + Voice
      </button>
      <button
        type="button"
        onClick={() => onAttach('Screenshot')}
        className={cn(
          'shrink-0 text-[10.5px] rounded-full px-2.5 py-[3px]',
          'text-[var(--ink-muted)] border border-dashed border-[var(--ink-faint)]',
          'hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors'
        )}
      >
        + Screenshot
      </button>
      <Button size="sm" onClick={save} className="shrink-0">
        Save idea
      </Button>
    </div>
  );
}

export default CaptureBar;
