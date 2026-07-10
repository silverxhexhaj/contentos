'use client';

import * as React from 'react';
import { cn } from '@/components/ui';

export interface EditableChipListProps {
  items: string[];
  onChange: (next: string[]) => void;
  chipClassName?: string;
  chipStyle?: React.CSSProperties;
  addLabel?: string;
  placeholder?: string;
}

/** Editable list of removable chips + an inline "+ Add" input, used for
 * tones, keywords (use/avoid), and CTAs — all of which persist through
 * updateBusiness so they immediately affect AI generation. */
export function EditableChipList({
  items,
  onChange,
  chipClassName,
  chipStyle,
  addLabel = '+ Add',
  placeholder = 'Add…',
}: EditableChipListProps) {
  const [adding, setAdding] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (adding) inputRef.current?.focus();
  }, [adding]);

  function commit() {
    const value = draft.trim();
    if (value) onChange([...items, value]);
    setDraft('');
    setAdding(false);
  }

  function remove(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  return (
    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
      {items.map((item, idx) => (
        <span
          key={`${item}-${idx}`}
          className={cn('inline-flex items-center gap-1.5', chipClassName)}
          style={{
            padding: '4px 8px 4px 12px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 600,
            ...chipStyle,
          }}
        >
          {item}
          <button
            type="button"
            onClick={() => remove(idx)}
            aria-label={`Remove ${item}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 14,
              height: 14,
              borderRadius: 999,
              opacity: 0.6,
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </span>
      ))}
      {adding ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') {
              setDraft('');
              setAdding(false);
            }
          }}
          placeholder={placeholder}
          style={{
            padding: '4px 10px',
            borderRadius: 999,
            fontSize: 11,
            border: '1px solid var(--border-strong)',
            background: 'var(--surface)',
            color: 'var(--ink)',
            outline: 'none',
            width: 110,
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          style={{
            padding: '4px 10px',
            border: '1px dashed var(--border-strong)',
            borderRadius: 999,
            fontSize: 11,
            color: 'var(--ink-muted)',
            cursor: 'pointer',
            background: 'transparent',
          }}
        >
          {addLabel}
        </button>
      )}
    </div>
  );
}

export default EditableChipList;
