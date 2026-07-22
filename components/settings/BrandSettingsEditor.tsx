'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { orderedBusinessIds, useBusinessStore } from '@/lib/store/businessStore';
import { useAppStore } from '@/lib/store/appStore';
import { useStudioStore } from '@/lib/store/studioStore';
import type { BizId } from '@/lib/seed/types';
import { Card, Eyebrow, Button, Chip } from '@/components/ui';
import { EditableChipList } from './EditableChipList';
import {
  requestBrandAutofill,
  draftToPatch,
  countPatchedFields,
} from '@/lib/ai/brandAutofillClient';

const SparkleIcon = (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
  </svg>
);

/** Native color inputs need #rrggbb — expand #rgb and fall back for bad values. */
function toColorInputValue(hex: string): string {
  const v = (hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v;
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  return '#888888';
}

export default function BrandSettingsEditor() {
  const businesses = useBusinessStore((s) => s.businesses);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const showToast = useAppStore((s) => s.showToast);
  const activeBusinessId = useAppStore((s) => s.activeBusinessId);

  const bizOrder = React.useMemo<BizId[]>(() => {
    return orderedBusinessIds(businesses);
  }, [businesses]);

  const [setBiz, setSetBiz] = React.useState<BizId>(
    activeBusinessId && businesses[activeBusinessId] ? activeBusinessId : bizOrder[0] ?? ''
  );
  const [lastActiveBusinessId, setLastActiveBusinessId] = React.useState(activeBusinessId);
  if (activeBusinessId !== lastActiveBusinessId) {
    setLastActiveBusinessId(activeBusinessId);
    if (activeBusinessId && businesses[activeBusinessId]) setSetBiz(activeBusinessId);
  }
  const [suggesting, setSuggesting] = React.useState(false);

  const biz = businesses[setBiz];

  async function suggestWithAI() {
    if (!biz || suggesting) return;
    setSuggesting(true);
    const resp = await requestBrandAutofill({
      name: biz.name,
      industry: biz.industry,
      website: biz.site || undefined,
      description: biz.summary || biz.mission || undefined,
    });

    if (resp.error === 'unavailable') {
      showToast('AI setup is off — add an Anthropic API key to enable suggestions');
    } else if (resp.error === 'failed') {
      showToast('Could not draft suggestions — try again');
    } else {
      const patch = draftToPatch(resp.profile, biz, 'fill');
      const n = countPatchedFields(patch);
      if (n === 0) {
        showToast('Brand is already complete — nothing empty to fill');
      } else {
        updateBusiness(setBiz, patch);
        showToast(
          resp.sourced
            ? `Filled ${n} empty section${n > 1 ? 's' : ''} from ${biz.site}`
            : `Filled ${n} empty section${n > 1 ? 's' : ''} with AI`
        );
      }
    }
    setSuggesting(false);
  }

  if (!biz) return null;

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '4px 28px 48px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header row: business tabs + AI suggest */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {bizOrder.map((id) => {
          const b = businesses[id];
          if (!b) return null;
          return (
            <Chip
              key={id}
              active={id === setBiz}
              leadingSwatch={b.color}
              onClick={() => {
                setSetBiz(id);
                useAppStore.getState().setActiveBusiness(id);
              }}
            >
              {b.name}
            </Chip>
          );
        })}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 10.5, color: 'var(--ink-faint)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#15803d' }} />
            Changes save automatically
          </span>
          <Button
            size="sm"
            variant="primary"
            leftIcon={suggesting ? null : SparkleIcon}
            disabled={suggesting}
            onClick={suggestWithAI}
          >
            {suggesting ? (biz.site ? 'Reading your website…' : 'Drafting…') : 'Suggest with AI'}
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'start' }}>
        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <BrandBasicsCard bizId={setBiz} />
          <VisualIdentityCard bizId={setBiz} />
          <ToneOfVoiceCard bizId={setBiz} />
          <VoiceExamplesCard bizId={setBiz} />
          <StandingInstructionsCard bizId={setBiz} />
          <BrandContextCard bizId={setBiz} />
          <PostingScheduleCard bizId={setBiz} />
          <AudienceCard bizId={setBiz} />
        </div>

        {/* RIGHT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <AiUsesCard name={biz.name} onSuggest={suggestWithAI} suggesting={suggesting} />
          <ClientApprovalCard bizId={setBiz} />
          <WorkspaceCard />
          <PillarsCard bizId={setBiz} />
          <OffersCard bizId={setBiz} />
          <CtasCard bizId={setBiz} />
          <HashtagGroupsCard bizId={setBiz} />
          <DefaultPromptsCard bizId={setBiz} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared inline field
// ---------------------------------------------------------------------------

function textFieldStyle(): React.CSSProperties {
  return {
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
    boxSizing: 'border-box',
  };
}

/** Textarea that keeps a local draft and persists on blur. */
function AutosaveTextarea({
  value,
  onCommit,
  rows = 3,
  placeholder,
}: {
  value: string;
  onCommit: (next: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  // Sync the draft when the committed value changes (business switch or AI
  // fill) without an effect — the React-endorsed "adjust state during render"
  // pattern. Typing doesn't change `value` (we commit on blur), so it's safe.
  const [draft, setDraft] = React.useState(value);
  const [lastValue, setLastValue] = React.useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }
  return (
    <textarea
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onCommit(draft)}
      rows={rows}
      style={textFieldStyle()}
    />
  );
}

const smallInput: React.CSSProperties = {
  fontSize: 12,
  padding: '6px 10px',
  borderRadius: 8,
  border: '1px solid var(--border-strong)',
  background: 'var(--surface)',
  color: 'var(--ink)',
  boxSizing: 'border-box',
};

const removeBtn: React.CSSProperties = {
  color: 'var(--ink-muted)',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: 14,
  lineHeight: 1,
  flexShrink: 0,
};

const addBtn: React.CSSProperties = {
  marginTop: 2,
  padding: '4px 10px',
  border: '1px dashed var(--border-strong)',
  borderRadius: 999,
  fontSize: 11,
  color: 'var(--ink-muted)',
  cursor: 'pointer',
  background: 'transparent',
  alignSelf: 'flex-start',
};

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function BrandBasicsCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Brand summary</Eyebrow>
      <AutosaveTextarea
        value={biz.summary}
        onCommit={(next) => updateBusiness(bizId, { summary: next })}
        rows={2}
        placeholder="What this business is and does…"
      />
      <div style={{ ...sectionLabel(), marginTop: 12 }}>Mission / positioning</div>
      <AutosaveTextarea
        value={biz.mission}
        onCommit={(next) => updateBusiness(bizId, { mission: next })}
        rows={2}
        placeholder="The belief behind the brand…"
      />
    </Card>
  );
}

function sectionLabel(): React.CSSProperties {
  return {
    fontFamily: 'var(--font-geist-mono)',
    fontSize: 8.5,
    letterSpacing: '.12em',
    color: 'var(--ink-muted)',
    marginBottom: 6,
    textTransform: 'uppercase',
  };
}

function VisualIdentityCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  // Resync local drafts when the store value changes (business switch or AI
  // fill) via the adjust-state-during-render pattern — no effect needed.
  const font = biz?.font ?? '';
  const short = biz?.short ?? '';
  const [fontDraft, setFontDraft] = React.useState(font);
  const [shortDraft, setShortDraft] = React.useState(short);
  const [lastFont, setLastFont] = React.useState(font);
  const [lastShort, setLastShort] = React.useState(short);
  if (font !== lastFont) {
    setLastFont(font);
    setFontDraft(font);
  }
  if (short !== lastShort) {
    setLastShort(short);
    setShortDraft(short);
  }

  if (!biz) return null;

  const setColor = (idx: number, hex: string) =>
    updateBusiness(bizId, { colors: biz.colors.map((c, i) => (i === idx ? hex : c)) });
  const removeColor = (idx: number) =>
    updateBusiness(bizId, { colors: biz.colors.filter((_, i) => i !== idx) });
  const addColor = () => updateBusiness(bizId, { colors: [...biz.colors, '#7c5c3e'] });

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Visual identity</Eyebrow>

      {/* Brand palette — editable swatches */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        {biz.colors.map((hex, idx) => (
          <div key={idx} style={{ position: 'relative', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => removeColor(idx)}
              aria-label={`Remove ${hex}`}
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                width: 16,
                height: 16,
                borderRadius: '50%',
                border: 'none',
                background: 'var(--surface)',
                boxShadow: '0 1px 3px rgba(0,0,0,.2)',
                color: 'var(--ink-muted)',
                fontSize: 11,
                lineHeight: '14px',
                cursor: 'pointer',
                zIndex: 1,
              }}
            >
              ×
            </button>
            <label style={{ cursor: 'pointer', display: 'block' }}>
              <input
                type="color"
                value={toColorInputValue(hex)}
                onChange={(e) => setColor(idx, e.target.value)}
                style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }}
              />
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 11,
                  background: hex,
                  border: '1px solid var(--border-hairline)',
                }}
              />
            </label>
            <div style={{ fontSize: 7.5, fontFamily: 'var(--font-geist-mono)', color: 'var(--ink-muted)', marginTop: 4 }}>
              {hex}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={addColor}
          aria-label="Add a brand color"
          style={{
            width: 40,
            height: 40,
            borderRadius: 11,
            border: '1.5px dashed var(--border-strong)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--ink-muted)',
            cursor: 'pointer',
            background: 'transparent',
          }}
        >
          +
        </button>
      </div>

      {/* Typography — editable */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginBottom: 9 }}>
        <span style={{ color: 'var(--ink-muted)', width: 74, flexShrink: 0 }}>Typography</span>
        <input
          value={fontDraft}
          onChange={(e) => setFontDraft(e.target.value)}
          onBlur={() => fontDraft !== biz.font && updateBusiness(bizId, { font: fontDraft })}
          placeholder="e.g. Geist · Canela"
          style={{ ...smallInput, flex: 1 }}
        />
      </div>

      {/* Logo — editable initials + brand color (what renders across the app) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
        <span style={{ color: 'var(--ink-muted)', width: 74, flexShrink: 0 }}>Logo</span>
        <label style={{ cursor: 'pointer', position: 'relative' }}>
          <input
            type="color"
            value={toColorInputValue(biz.color)}
            onChange={(e) => updateBusiness(bizId, { color: e.target.value })}
            style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }}
          />
          <span
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: biz.color,
              color: '#f3f6f6',
              display: 'inline-grid',
              placeItems: 'center',
              fontSize: 10,
              fontWeight: 600,
            }}
          >
            {biz.short}
          </span>
        </label>
        <input
          value={shortDraft}
          maxLength={3}
          onChange={(e) => setShortDraft(e.target.value.toUpperCase())}
          onBlur={() => shortDraft !== biz.short && updateBusiness(bizId, { short: shortDraft })}
          placeholder="Initials"
          style={{ ...smallInput, width: 78 }}
        />
        <span style={{ fontSize: 10, color: 'var(--ink-faint)' }}>Tap the mark to recolor</span>
      </div>

      <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
        <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 8 }}>Visual production kit</div>
        <input
          value={biz.logoUrl ?? ''}
          onChange={(e) => updateBusiness(bizId, { logoUrl: e.target.value || undefined })}
          placeholder="Logo URL (https://…)"
          style={{ ...smallInput, width: '100%', marginBottom: 8 }}
        />
        <input
          value={biz.visualKit?.photographyStyle ?? ''}
          onChange={(e) =>
            updateBusiness(bizId, {
              visualKit: { ...biz.visualKit, photographyStyle: e.target.value },
            })
          }
          placeholder="Photography style (e.g. natural light, editorial)"
          style={{ ...smallInput, width: '100%', marginBottom: 8 }}
        />
        <textarea
          value={biz.visualKit?.artDirection ?? ''}
          onChange={(e) =>
            updateBusiness(bizId, {
              visualKit: { ...biz.visualKit, artDirection: e.target.value },
            })
          }
          placeholder="Art direction notes…"
          rows={2}
          style={{ ...smallInput, width: '100%', marginBottom: 8, resize: 'vertical' }}
        />
        <input
          value={(biz.visualKit?.bannedPatterns ?? []).join(', ')}
          onChange={(e) =>
            updateBusiness(bizId, {
              visualKit: {
                ...biz.visualKit,
                bannedPatterns: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              },
            })
          }
          placeholder="Banned patterns (comma-separated)"
          style={{ ...smallInput, width: '100%' }}
        />
      </div>
    </Card>
  );
}

function ToneOfVoiceCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Tone of voice</Eyebrow>

      <div style={{ marginBottom: 10 }}>
        <EditableChipList
          items={biz.tones}
          onChange={(next) => updateBusiness(bizId, { tones: next })}
          chipStyle={{ background: 'rgba(11,126,133,.08)', color: 'var(--accent)' }}
        />
      </div>

      <AutosaveTextarea value={biz.style} onCommit={(next) => updateBusiness(bizId, { style: next })} placeholder="Writing style guidance…" />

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

function VoiceExamplesCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const examples = biz.examples ?? [];
  const setExample = (idx: number, value: string) =>
    updateBusiness(bizId, { examples: examples.map((e, i) => (i === idx ? value : e)) });

  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 6 }}>
        <Eyebrow>Voice examples — best posts</Eyebrow>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-geist-mono)', fontSize: 10, color: 'var(--ink-muted)' }}>
          {examples.filter((e) => e.trim()).length}/3 used
        </span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.55, marginBottom: 10 }}>
        Paste 2–3 real posts this brand loved (yours or the client&apos;s). The AI studies their
        rhythm and voice before every generation — this is the single biggest quality lever.
      </div>
      {examples.map((ex, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 7 }}>
          <AutosaveTextarea
            value={ex}
            onCommit={(next) => setExample(idx, next)}
            rows={3}
            placeholder="Paste a post that nailed the voice…"
          />
          <button
            onClick={() => updateBusiness(bizId, { examples: examples.filter((_, i) => i !== idx) })}
            aria-label={`Remove example ${idx + 1}`}
            style={removeBtn}
          >
            ×
          </button>
        </div>
      ))}
      <button onClick={() => updateBusiness(bizId, { examples: [...examples, ''] })} style={addBtn}>
        + Add example post
      </button>
    </Card>
  );
}

const MAX_INSTRUCTIONS = 15;

function StandingInstructionsCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const instructions = biz.instructions ?? [];
  const setInstruction = (idx: number, value: string) =>
    updateBusiness(bizId, {
      instructions: instructions.map((r, i) => (i === idx ? value : r)),
    });

  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 6 }}>
        <Eyebrow>Standing instructions</Eyebrow>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-geist-mono)', fontSize: 10, color: 'var(--ink-muted)' }}>
          {instructions.length} / {MAX_INSTRUCTIONS} rules
        </span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.55, marginBottom: 10 }}>
        Non-negotiable rules the AI applies to every generation — e.g. &ldquo;post Mon/Wed/Fri
        only&rdquo;, &ldquo;never use emojis&rdquo;, &ldquo;keep hooks to one line&rdquo;.
      </div>
      {instructions.map((rule, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
          <input
            value={rule}
            onChange={(e) => setInstruction(idx, e.target.value)}
            placeholder="e.g. never use emojis"
            style={{ ...smallInput, flex: 1 }}
          />
          <button
            onClick={() => updateBusiness(bizId, { instructions: instructions.filter((_, i) => i !== idx) })}
            aria-label={`Remove rule ${idx + 1}`}
            style={removeBtn}
          >
            ×
          </button>
        </div>
      ))}
      {instructions.length < MAX_INSTRUCTIONS && (
        <button
          onClick={() => updateBusiness(bizId, { instructions: [...instructions, ''] })}
          style={addBtn}
        >
          + Add rule
        </button>
      )}
    </Card>
  );
}

const MAX_CONTEXT_NOTES = 50000;

function BrandContextCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const contextNotes = biz.contextNotes ?? '';

  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 6 }}>
        <Eyebrow>Brand context</Eyebrow>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-geist-mono)', fontSize: 10, color: 'var(--ink-muted)' }}>
          {contextNotes.length.toLocaleString()} / {MAX_CONTEXT_NOTES.toLocaleString()}
        </span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.55, marginBottom: 10 }}>
        Everything the AI should know about this brand — history, products, quirks, things to
        avoid. Appended to every generation&apos;s prompt.
      </div>
      <AutosaveAreaWithLimit
        value={contextNotes}
        maxLength={MAX_CONTEXT_NOTES}
        onCommit={(next) => updateBusiness(bizId, { contextNotes: next })}
        rows={8}
        placeholder="Everything the AI should know about this brand…"
      />
    </Card>
  );
}

/** Like AutosaveTextarea, but clamps to a max length before committing. */
function AutosaveAreaWithLimit({
  value,
  onCommit,
  rows,
  placeholder,
  maxLength,
}: {
  value: string;
  onCommit: (next: string) => void;
  rows?: number;
  placeholder?: string;
  maxLength: number;
}) {
  const [draft, setDraft] = React.useState(value);
  const [lastValue, setLastValue] = React.useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }
  return (
    <textarea
      value={draft}
      placeholder={placeholder}
      maxLength={maxLength}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onCommit(draft)}
      rows={rows}
      style={textFieldStyle()}
    />
  );
}

function PostingScheduleCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const slots = biz.postingSlots ?? [];
  const setSlot = (idx: number, value: string) =>
    updateBusiness(bizId, { postingSlots: slots.map((t, i) => (i === idx ? value : t)) });

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 6 }}>Posting schedule</Eyebrow>
      <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.55, marginBottom: 10 }}>
        Preferred posting times — shown as open slots on the calendar and used by &ldquo;Add to
        queue&rdquo;. Empty = default 8:00 / 12:00 / 17:00.
      </div>
      {slots.map((time, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
          <input
            type="time"
            value={time}
            onChange={(e) => setSlot(idx, e.target.value)}
            style={{ ...smallInput, flex: 1 }}
          />
          <button
            onClick={() => updateBusiness(bizId, { postingSlots: slots.filter((_, i) => i !== idx) })}
            aria-label={`Remove posting time ${idx + 1}`}
            style={removeBtn}
          >
            ×
          </button>
        </div>
      ))}
      <button onClick={() => updateBusiness(bizId, { postingSlots: [...slots, '09:00'] })} style={addBtn}>
        + Add time
      </button>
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

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Audience</Eyebrow>
      {biz.aud.map((a, idx) => (
        <div
          key={`${a.n}-${idx}`}
          style={{ border: '1px solid var(--border)', borderRadius: 11, padding: '9px 12px', marginBottom: 7, display: 'flex', alignItems: 'flex-start', gap: 8 }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{a.n}</div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>{a.d}</div>
          </div>
          <button
            onClick={() => updateBusiness(bizId, { aud: biz!.aud.filter((_, i) => i !== idx) })}
            aria-label={`Remove ${a.n}`}
            style={removeBtn}
          >
            ×
          </button>
        </div>
      ))}
      {adding ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Segment name" style={smallInput} />
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description" style={smallInput} />
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="sm" onClick={addAudience}>Add</Button>
            <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setName(''); setDesc(''); }}>Cancel</Button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} style={addBtn}>+ Add segment</button>
      )}
    </Card>
  );
}

function AiUsesCard({ name, onSuggest, suggesting }: { name: string; onSuggest: () => void; suggesting: boolean }) {
  return (
    <Card style={{ background: '#0b0f10', color: '#f3f6f6', border: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
        <svg width="13" height="13" viewBox="0 0 16 16" fill="#4fd1c5">
          <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
        </svg>
        What the AI uses automatically
      </div>
      <div style={{ fontSize: 11.5, lineHeight: 1.7, color: 'rgba(243,246,246,.75)', marginTop: 8 }}>
        Voice &amp; tone · best-post examples · content pillars · audience segments · keyword rules ·
        active offers · preferred CTAs — applied to every generation for {name}, no prompting needed.
      </div>
      <button
        onClick={onSuggest}
        disabled={suggesting}
        style={{
          marginTop: 11,
          fontSize: 11,
          fontWeight: 600,
          color: '#4fd1c5',
          background: 'rgba(79,209,197,.1)',
          border: '1px solid rgba(79,209,197,.3)',
          borderRadius: 999,
          padding: '5px 12px',
          cursor: suggesting ? 'default' : 'pointer',
          opacity: suggesting ? 0.6 : 1,
        }}
      >
        {suggesting ? 'Drafting…' : '✨ Fill blanks with AI'}
      </button>
    </Card>
  );
}

function ClientApprovalCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const showToast = useAppStore((s) => s.showToast);
  if (!biz) return null;

  const token = biz.shareToken;
  const reviewUrl = token
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/review/${token}`
    : '';

  function enableLink() {
    const newToken = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '');
    updateBusiness(bizId, { shareToken: newToken });
    showToast('Client review link created');
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(reviewUrl);
      showToast('Review link copied — send it to your client');
    } catch {
      showToast('Could not copy — select the link manually');
    }
  }

  function disableLink() {
    updateBusiness(bizId, { shareToken: undefined });
    showToast('Review link disabled');
  }

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Client approval</Eyebrow>
      <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.55, marginBottom: 10 }}>
        Share a private link where your client reviews upcoming posts and taps Approve or
        Request changes — no login needed. Send posts there with &ldquo;Send for approval&rdquo; in the Studio.
      </div>
      {token ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            style={{
              fontSize: 10.5,
              fontFamily: 'var(--font-geist-mono)',
              color: 'var(--accent)',
              background: 'var(--border-hairline)',
              borderRadius: 9,
              padding: '8px 10px',
              wordBreak: 'break-all',
            }}
          >
            {reviewUrl}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="sm" variant="primary" onClick={copyLink}>Copy link</Button>
            <Button size="sm" variant="ghost" onClick={disableLink}>Disable</Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="primary" onClick={enableLink}>
          Create review link
        </Button>
      )}
    </Card>
  );
}

function WorkspaceCard() {
  const showToast = useAppStore((s) => s.showToast);
  const [busy, setBusy] = React.useState(false);
  const [info, setInfo] = React.useState<{ name: string; role: string; memberCount: number } | null>(
    null
  );

  async function ensureWorkspace() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/workspace', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        workspace?: { name: string };
        role?: string;
        memberCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || 'failed');
      setInfo({
        name: data.workspace?.name || 'Agency workspace',
        role: data.role || 'owner',
        memberCount: data.memberCount ?? 1,
      });
      showToast('Workspace ready — roles: owner / editor / viewer');
    } catch {
      showToast('Could not create workspace (apply migration 0007 if needed)');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Agency workspace</Eyebrow>
      <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.55, marginBottom: 10 }}>
        Minimal roles for agencies: owner, editor, viewer. Brands stay isolated per business; AI
        budgets and audit events can scope to the workspace.
      </div>
      {info ? (
        <div style={{ fontSize: 12, lineHeight: 1.5 }}>
          <div>
            <strong>{info.name}</strong>
          </div>
          <div style={{ color: 'var(--ink-muted)', fontSize: 11 }}>
            Your role: {info.role} · {info.memberCount} member{info.memberCount === 1 ? '' : 's'}
          </div>
        </div>
      ) : (
        <Button size="sm" variant="primary" onClick={() => void ensureWorkspace()} disabled={busy}>
          {busy ? 'Setting up…' : 'Enable workspace'}
        </Button>
      )}
    </Card>
  );
}

function PillarsCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const total = biz.pillars.reduce((sum, p) => sum + (Number(p.pct) || 0), 0);
  const setPillar = (idx: number, patch: Partial<{ n: string; pct: number }>) =>
    updateBusiness(bizId, { pillars: biz.pillars.map((p, i) => (i === idx ? { ...p, ...patch } : p)) });

  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 9 }}>
        <Eyebrow>Content pillars</Eyebrow>
        <span
          style={{
            marginLeft: 'auto',
            fontFamily: 'var(--font-geist-mono)',
            fontSize: 10,
            color: Math.abs(total - 100) <= 1 ? 'var(--ink-muted)' : '#b45309',
          }}
        >
          {total}%
        </span>
      </div>
      {biz.pillars.map((p, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
          <input
            value={p.n}
            onChange={(e) => setPillar(idx, { n: e.target.value })}
            placeholder="Pillar"
            style={{ ...smallInput, flex: 1 }}
          />
          <input
            type="number"
            min={0}
            max={100}
            value={p.pct}
            onChange={(e) => setPillar(idx, { pct: Number(e.target.value) })}
            style={{ ...smallInput, width: 58, textAlign: 'right' }}
          />
          <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>%</span>
          <button
            onClick={() => updateBusiness(bizId, { pillars: biz.pillars.filter((_, i) => i !== idx) })}
            aria-label={`Remove ${p.n}`}
            style={removeBtn}
          >
            ×
          </button>
        </div>
      ))}
      <button onClick={() => updateBusiness(bizId, { pillars: [...biz.pillars, { n: '', pct: 0 }] })} style={addBtn}>
        + Add pillar
      </button>
    </Card>
  );
}

function OffersCard({ bizId }: { bizId: BizId }) {
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const setOffer = (idx: number, patch: Partial<{ n: string; d: string; s: string }>) =>
    updateBusiness(bizId, { offers: biz.offers.map((o, i) => (i === idx ? { ...o, ...patch } : o)) });

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Offers &amp; products</Eyebrow>
      {biz.offers.map((o, idx) => {
        const isLive = o.s === 'Live';
        return (
          <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: 11, padding: '9px 12px', marginBottom: 7, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input value={o.n} onChange={(e) => setOffer(idx, { n: e.target.value })} placeholder="Offer name" style={{ ...smallInput, flex: 1 }} />
              <button
                onClick={() => setOffer(idx, { s: isLive ? 'Draft' : 'Live' })}
                style={{
                  padding: '3px 9px',
                  borderRadius: 999,
                  fontSize: 9.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: '1px solid transparent',
                  background: isLive ? '#e9f6ee' : 'var(--border-hairline)',
                  color: isLive ? '#15803d' : 'var(--ink-muted)',
                }}
              >
                {o.s}
              </button>
              <button onClick={() => updateBusiness(bizId, { offers: biz.offers.filter((_, i) => i !== idx) })} aria-label={`Remove ${o.n}`} style={removeBtn}>
                ×
              </button>
            </div>
            <input value={o.d} onChange={(e) => setOffer(idx, { d: e.target.value })} placeholder="Description · price" style={smallInput} />
          </div>
        );
      })}
      <button onClick={() => updateBusiness(bizId, { offers: [...biz.offers, { n: '', d: '', s: 'Draft' }] })} style={addBtn}>
        + Add offer
      </button>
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
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  if (!biz) return null;

  const setGroup = (idx: number, patch: Partial<{ n: string; tags: string }>) =>
    updateBusiness(bizId, { tagGroups: biz.tagGroups.map((g, i) => (i === idx ? { ...g, ...patch } : g)) });

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Hashtag groups</Eyebrow>
      {biz.tagGroups.map((g, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
          <input value={g.n} onChange={(e) => setGroup(idx, { n: e.target.value })} placeholder="Name" style={{ ...smallInput, width: 90, flexShrink: 0 }} />
          <input
            value={g.tags}
            onChange={(e) => setGroup(idx, { tags: e.target.value })}
            placeholder="#tag #tag"
            style={{ ...smallInput, flex: 1, fontFamily: 'var(--font-geist-mono)', fontSize: 10.5, color: 'var(--accent)' }}
          />
          <button onClick={() => updateBusiness(bizId, { tagGroups: biz.tagGroups.filter((_, i) => i !== idx) })} aria-label={`Remove ${g.n}`} style={removeBtn}>
            ×
          </button>
        </div>
      ))}
      <button onClick={() => updateBusiness(bizId, { tagGroups: [...biz.tagGroups, { n: '', tags: '' }] })} style={addBtn}>
        + Add group
      </button>
    </Card>
  );
}

function DefaultPromptsCard({ bizId }: { bizId: BizId }) {
  const router = useRouter();
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const updateBusiness = useBusinessStore((s) => s.updateBusiness);
  const setActiveBusiness = useAppStore((s) => s.setActiveBusiness);
  const loadStudio = useStudioStore((s) => s.loadStudio);
  if (!biz) return null;

  const setPrompt = (idx: number, value: string) =>
    updateBusiness(bizId, { prompts: biz.prompts.map((p, i) => (i === idx ? value : p)) });

  const runPrompt = (p: string) => {
    setActiveBusiness(bizId);
    loadStudio({ biz: bizId, prompt: p, generate: true });
    router.push('/create');
  };

  return (
    <Card>
      <Eyebrow style={{ display: 'block', marginBottom: 9 }}>Default prompts</Eyebrow>
      {biz.prompts.map((p, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="var(--accent)" style={{ flexShrink: 0 }}>
            <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
          </svg>
          <input value={p} onChange={(e) => setPrompt(idx, e.target.value)} placeholder="Prompt idea" style={{ ...smallInput, flex: 1 }} />
          <button
            onClick={() => runPrompt(p)}
            disabled={!p.trim()}
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              color: 'var(--accent)',
              cursor: p.trim() ? 'pointer' : 'default',
              border: '1px solid rgba(11,126,133,.35)',
              borderRadius: 999,
              padding: '3px 10px',
              background: 'none',
              opacity: p.trim() ? 1 : 0.4,
              flexShrink: 0,
            }}
          >
            Use
          </button>
          <button onClick={() => updateBusiness(bizId, { prompts: biz.prompts.filter((_, i) => i !== idx) })} aria-label="Remove prompt" style={removeBtn}>
            ×
          </button>
        </div>
      ))}
      <button onClick={() => updateBusiness(bizId, { prompts: [...biz.prompts, ''] })} style={addBtn}>
        + Add prompt
      </button>
    </Card>
  );
}
