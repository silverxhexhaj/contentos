'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useActiveBusiness, useActiveBusinessId } from '@/lib/store/tenancy';

export default function PromptBar() {
  const router = useRouter();
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const showToast = useAppStore((s) => s.showToast);
  const bizId = useActiveBusinessId();
  const biz = useActiveBusiness();
  const bizName = biz?.name ?? 'your business';
  const [value, setValue] = useState('');

  const submit = () => {
    if (!bizId) {
      showToast('Create a business first');
      return;
    }
    const prompt = value.trim();
    if (!prompt) {
      showToast('Describe what you want to create');
      return;
    }
    loadStudio({ prompt, biz: bizId, generate: true });
    setValue('');
    router.push('/create');
  };

  return (
    <div
      className="flex items-center gap-2.5 bg-[var(--surface)]"
      style={{
        border: '1px solid rgba(11,126,133,.22)',
        borderRadius: 16,
        boxShadow: '0 0 0 4px rgba(11,126,133,.05), 0 8px 24px rgba(11,15,16,.05)',
        padding: '12px 14px',
      }}
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="var(--accent)" className="shrink-0">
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
      <span style={{ fontSize: 11, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
        Uses {bizName}
      </span>
      <button
        type="button"
        onClick={submit}
        style={{
          padding: '7px 14px',
          background: 'var(--accent)',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Create
      </button>
    </div>
  );
}
