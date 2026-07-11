'use client';

import * as React from 'react';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useAppStore } from '@/lib/store/appStore';
import type { BizId } from '@/lib/seed/types';
import { Card, Eyebrow, Button, Chip } from '@/components/ui';
import { EditableChipList } from './EditableChipList';

const SEED_ORDER: BizId[] = ['vento', 'limited', 'amvisa', 'personal'];

export default function BrandSettingsEditor() {
  const businesses = useBusinessStore((s) => s.businesses);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const showToast = useAppStore((s) => s.showToast);
  const workspace = useAppStore((s) => s.workspace);

  // Seeded businesses first (stable demo order), then user-created ones.
  const bizOrder = React.useMemo<BizId[]>(() => {
    const ids = Object.keys(businesses);
    return [
      ...SEED_ORDER.filter((id) => ids.includes(id)),
      ...ids.filter((id) => !SEED_ORDER.includes(id as (typeof SEED_ORDER)[number])),
    ];
  }, [businesses]);

  const [setBiz, setSetBiz] = React.useState<BizId>(
    businesses[workspace] ? workspace : 'vento'
  );

  const biz = businesses[setBiz];

  if (!biz) return null;

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '4px 28px 48px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header row: business tabs + save */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {bizOrder.map((id) => {
          const b = businesses[id];
          if (!b) return null;
          const active = id === setBiz;
          return (
            <Chip
              key={id}
              active={active}
              leadingSwatch={b.color}
              onClick={() => setSetBiz(id)}
            >
              {b.name}
            </Chip>
          );
        })}
        <Button
          size="sm"
          className="ml-auto"
          style={{ marginLeft: 'auto' }}
          onClick={() => showToast(`Saved — AI context updated for ${biz.name}`)}
        >
          Save changes
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'start' }}>
        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <VisualIdentityCard bizId={setBiz} />
          <ToneOfVoiceCard bizId={setBiz} />
          <AudienceCard bizId={setBiz} />
        </div>

        {/* RIGHT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <AiUsesCard name={biz.name} />
          <CtasCard bizId={setBiz} />
          <HashtagGroupsCard bizId={setBiz} />
          <DefaultPromptsCard bizId={setBiz} />
        </div>
      </div>
    </div>
  );
}

function VisualIdentityCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const showToast = useAppStore((s) => s.showToast);
  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Visual identity</Eyebrow>
      <div style={{ display: 'flex', gap: 8, marginBottom: 11, flexWrap: 'wrap' }}>
        {biz.colors.map((hex) => (
          <div key={hex} onClick={() => showToast(`Edit color ${hex} (coming soon)`)} style={{ cursor: 'pointer' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                background: hex,
                border: '1px solid var(--border-hairline)',
              }}
            />
            <div style={{ fontSize: 7.5, fontFamily: 'var(--font-geist-mono)', color: 'var(--ink-muted)', textAlign: 'center', marginTop: 4 }}>
              {hex}
            </div>
          </div>
        ))}
        <div
          onClick={() => showToast('Add a brand color (coming soon)')}
          style={{
            width: 40,
            height: 40,
            borderRadius: 11,
            border: '1.5px dashed var(--border-strong)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--ink-muted)',
            cursor: 'pointer',
          }}
        >
          +
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
        <span style={{ color: 'var(--ink-muted)' }}>Typography</span>
        <span style={{ fontWeight: 600 }}>{biz.font}</span>
        <button
          onClick={() => showToast('Change typography (coming soon)')}
          style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer', background: 'none', border: 'none' }}
        >
          Change
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginTop: 7 }}>
        <span style={{ color: 'var(--ink-muted)' }}>Logo</span>
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 7,
            background: biz.color,
            color: '#f3f6f6',
            display: 'inline-grid',
            placeItems: 'center',
            fontSize: 9,
            fontWeight: 600,
          }}
        >
          {biz.short}
        </span>
        <button
          onClick={() => showToast('Upload a new logo (coming soon)')}
          style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer', background: 'none', border: 'none' }}
        >
          Upload
        </button>
      </div>
    </Card>
  );
}

function ToneOfVoiceCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const [styleDraft, setStyleDraft] = React.useState(biz?.style ?? '');

  React.useEffect(() => {
    setStyleDraft(biz?.style ?? '');
  }, [bizId, biz?.style]);

  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Tone of voice</Eyebrow>

      {/* Tones — editable, persisted */}
      <div style={{ marginBottom: 10 }}>
        <EditableChipList
          items={biz.tones}
          onChange={(next) => updateBusiness(bizId, { tones: next })}
          chipStyle={{ background: 'rgba(11,126,133,.08)', color: 'var(--accent)' }}
        />
      </div>

      {/* Writing style — editable textarea, persisted */}
      <textarea
        value={styleDraft}
        onChange={(e) => setStyleDraft(e.target.value)}
        onBlur={() => updateBusiness(bizId, { style: styleDraft })}
        rows={3}
        style={{
          width: '100%',
          fontSize: 12,
          lineHeight: 1.6,
          color: 'var(--ink-secondary)',
          background: 'var(--surface-muted, var(--border-hairline))',
          borderRadius: 11,
          padding: '10px 12px',
          border: '1px solid var(--border)',
          resize: 'vertical',
          fontFamily: 'inherit',
        }}
      />

      {/* Keyword use/avoid — editable, persisted */}
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <div style={{ flex: 1, background: 'var(--border-hairline)', borderRadius: 11, padding: '10px 12px' }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#15803d', marginBottom: 5 }}>ALWAYS</div>
          <EditableChipList
            items={biz.kw}
            onChange={(next) => updateBusiness(bizId, { kw: next })}
            chipStyle={{ background: '#e9f6ee', color: '#15803d', fontSize: 10, padding: '2px 6px 2px 8px' }}
          />
        </div>
        <div style={{ flex: 1, background: 'var(--border-hairline)', borderRadius: 11, padding: '10px 12px' }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: '#b91c1c', marginBottom: 5 }}>NEVER</div>
          <EditableChipList
            items={biz.avoid}
            onChange={(next) => updateBusiness(bizId, { avoid: next })}
            chipStyle={{ background: '#fdecec', color: '#b91c1c', fontSize: 10, padding: '2px 6px 2px 8px' }}
          />
        </div>
      </div>
    </Card>
  );
}

function AudienceCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const [adding, setAdding] = React.useState(false);
  const [name, setName] = React.useState('');
  const [desc, setDesc] = React.useState('');

  if (!biz) return null;

  function addAudience() {
    if (!name.trim()) return;
    updateBusiness(bizId, { aud: [...biz!.aud, { n: name.trim(), d: desc.trim() }] });
    setName('');
    setDesc('');
    setAdding(false);
  }

  function removeAudience(idx: number) {
    updateBusiness(bizId, { aud: biz!.aud.filter((_, i) => i !== idx) });
  }

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Audience</Eyebrow>
      {biz.aud.map((a, idx) => (
        <div
          key={`${a.n}-${idx}`}
          style={{
            border: '1px solid var(--border)',
            borderRadius: 11,
            padding: '9px 12px',
            marginBottom: 7,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{a.n}</div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>{a.d}</div>
          </div>
          <button
            onClick={() => removeAudience(idx)}
            aria-label={`Remove ${a.n}`}
            style={{ color: 'var(--ink-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}
          >
            ×
          </button>
        </div>
      ))}
      {adding ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Segment name"
            style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--ink)' }}
          />
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description"
            style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--ink)' }}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="sm" onClick={addAudience}>Add</Button>
            <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setName(''); setDesc(''); }}>Cancel</Button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          style={{
            marginTop: 2,
            padding: '4px 10px',
            border: '1px dashed var(--border-strong)',
            borderRadius: 999,
            fontSize: 11,
            color: 'var(--ink-muted)',
            cursor: 'pointer',
            background: 'transparent',
          }}
        >
          + Add segment
        </button>
      )}
    </Card>
  );
}

function AiUsesCard({ name }: { name: string }) {
  return (
    <Card style={{ background: '#0b0f10', color: '#f3f6f6', border: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
        <svg width="13" height="13" viewBox="0 0 16 16" fill="#4fd1c5">
          <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
        </svg>
        What the AI uses automatically
      </div>
      <div style={{ fontSize: 11.5, lineHeight: 1.7, color: 'rgba(243,246,246,.75)', marginTop: 8 }}>
        Voice &amp; tone · content pillars · audience segments · keyword rules · active offers · preferred
        CTAs — applied to every generation for {name}, no prompting needed.
      </div>
    </Card>
  );
}

function CtasCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Preferred CTAs</Eyebrow>
      <EditableChipList
        items={biz.ctas}
        onChange={(next) => updateBusiness(bizId, { ctas: next })}
        chipStyle={{ background: 'var(--border-hairline)', border: '1px solid var(--border)', color: 'var(--ink)', fontWeight: 500 }}
      />
    </Card>
  );
}

function HashtagGroupsCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Hashtag groups</Eyebrow>
      {biz.tagGroups.map((g, idx) => (
        <div
          key={`${g.n}-${idx}`}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 10,
            padding: '7px 0',
            borderTop: idx === 0 ? 'none' : '1px solid var(--border-hairline)',
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 600, width: 64, flexShrink: 0 }}>{g.n}</span>
          <span style={{ flex: 1, fontFamily: 'var(--font-geist-mono)', fontSize: 10, color: 'var(--accent)' }}>{g.tags}</span>
        </div>
      ))}
    </Card>
  );
}

function DefaultPromptsCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const showToast = useAppStore((s) => s.showToast);
  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 5 }}>Default prompts</Eyebrow>
      {biz.prompts.map((p, idx) => (
        <div
          key={`${p}-${idx}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 0',
            borderTop: idx === 0 ? 'none' : '1px solid var(--border-hairline)',
          }}
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="var(--accent)" style={{ flexShrink: 0 }}>
            <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
          </svg>
          <span style={{ flex: 1, fontSize: 12, fontWeight: 500 }}>{p}</span>
          <button
            onClick={() => showToast(`Using prompt: "${p}"`)}
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              color: 'var(--accent)',
              cursor: 'pointer',
              border: '1px solid rgba(11,126,133,.35)',
              borderRadius: 999,
              padding: '3px 10px',
              background: 'none',
            }}
          >
            Use
          </button>
        </div>
      ))}
    </Card>
  );
}
