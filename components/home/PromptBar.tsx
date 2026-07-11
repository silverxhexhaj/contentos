'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStudioStore, type StudioState } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';

const ATTACH_CHIPS = ['+ Image', '+ URL', '+ Voice note', '+ Document'];

export default function PromptBar() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const showToast = useAppStore((s) => s.showToast);
  const bizId = useAppStore((s) => (s.scope === 'all' ? s.lastBiz : s.workspace)) as BizId;
  const storeBiz = useBusinessStore((s) => s.businesses[bizId]);
  const bizName = storeBiz?.name ?? SEED.businesses[bizId]?.name ?? bizId;
  const [value, setValue] = useState('');

  const submit = () => {
    loadStudio({ prompt: value, generate: true } as Partial<StudioState> & { generate: true });
    router.push('/create');
  };

  return (
    <div
      className="flex flex-col gap-[11px] p-[14px_16px]"
      style={{
        background: 'var(--surface)',
        border: '1px solid rgba(11,126,133,.22)',
        borderRadius: 18,
        boxShadow: '0 0 0 4px rgba(11,126,133,.05), 0 8px 24px rgba(11,15,16,.05)',
        padding: '14px 16px',
      }}
    >
      <div className="flex items-center gap-[11px]">
        <svg width="17" height="17" viewBox="0 0 16 16" fill="var(--accent)" style={{ flex: 'none' }}>
          <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
        </svg>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          placeholder="What do you want to create?"
          className="flex-1 border-none outline-none bg-transparent"
          style={{ fontSize: 15, color: 'var(--ink)' }}
        />
        <span
          className="flex-none"
          style={{
            padding: '5px 10px',
            background: 'var(--border-hairline)',
            borderRadius: 999,
            fontSize: 11.5,
            fontWeight: 500,
            color: 'var(--ink-secondary)',
            cursor: 'pointer',
          }}
        >
          Claude Sonnet 4.5
        </span>
        <button
          type="button"
          onClick={submit}
          className="flex-none"
          style={{
            padding: '8px 16px',
            background: 'var(--accent)',
            color: '#fff',
            borderRadius: 11,
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: 'var(--shadow-accent)',
          }}
        >
          Generate
        </button>
      </div>
      <div className="flex items-center gap-1.5" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
        {ATTACH_CHIPS.map((label) => (
          <span
            key={label}
            onClick={() => showToast('Attached — AI will use it as context')}
            style={{
              padding: '3px 10px',
              background: 'var(--bg)',
              border: '1px solid var(--border-strong)',
              borderRadius: 999,
              cursor: 'pointer',
            }}
          >
            {label}
          </span>
        ))}
        <span className="ml-auto">Uses {bizName} brand voice + pillars</span>
      </div>
    </div>
  );
}
