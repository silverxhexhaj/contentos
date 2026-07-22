'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useBusinessStore, orderedBusinessIds } from '@/lib/store/businessStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { createBrowserClient } from '@/lib/db/supabase';
import { uploadMediaFile } from '@/lib/db/queries';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Eyebrow, Select, SelectItem, Toggle, Slider, cn } from '@/components/ui';
import { TEXT_MODEL_OPTIONS } from '@/lib/ai/models';

const FORMAT_OPTS = ['Social post', 'Carousel', 'Story', 'Short video', 'LinkedIn post', 'X thread'];
const AUDIENCE_OPTS = ['Brand default', 'Core audience', 'New followers', 'Past customers'];
const OBJECTIVE_OPTS = ['Engagement', 'Reach', 'Clicks', 'Follows', 'Sales'];
const TONE_OPTS = ['Brand voice', 'Warm', 'Bold', 'Professional', 'Playful'];
const LANG_OPTS = ['SQ', 'EN', 'SQ + EN'];
const CTA_OPTS = ['Soft ask', 'Direct', 'Link in bio', 'Comment bait'];
const LENGTH_OPTS = ['Short', 'Medium', 'Long'];
const MODEL_OPTS = TEXT_MODEL_OPTIONS;

const CAMPAIGN_OPTS: Record<string, string[]> = {
  vento: ['None', 'July Roast Drop'],
  limited: ['None', 'Agency Authority'],
  amvisa: ['None', 'Summer Refresh'],
  personal: ['None'],
};

const ATTACH_CHIPS = ['+ Image', '+ Video', '+ URL', '+ Voice'];

const CTX_ROWS: Array<{ key: 'ctxProduct' | 'ctxPillars' | 'ctxOffer'; label: string }> = [
  { key: 'ctxProduct', label: 'Products & offers' },
  { key: 'ctxPillars', label: 'Content pillars' },
  { key: 'ctxOffer', label: 'Active promotion' },
];

interface SelectRowDef {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}

function SelectRow({ label, value, options, onChange }: SelectRowDef) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[76px] shrink-0 text-[11px] text-[var(--ink-muted)]">{label}</span>
      <Select value={value} onValueChange={onChange} className="w-full flex-1">
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </Select>
    </div>
  );
}

function PlatformGlyph({ path, stroke }: { path: string; stroke: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke={stroke} strokeWidth={1.2} strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="#f3f6f6">
      <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
    </svg>
  );
}

export function InputsPanel() {
  const prompt = useStudioStore((s) => s.prompt);
  const biz = useStudioStore((s) => s.biz);
  const plats = useStudioStore((s) => s.plats);
  const format = useStudioStore((s) => s.format);
  const campaign = useStudioStore((s) => s.campaign);
  const audience = useStudioStore((s) => s.audience);
  const objective = useStudioStore((s) => s.objective);
  const tone = useStudioStore((s) => s.tone);
  const lang = useStudioStore((s) => s.lang);
  const cta = useStudioStore((s) => s.cta);
  const length = useStudioStore((s) => s.length);
  const creativity = useStudioStore((s) => s.creativity);
  const model = useStudioStore((s) => s.model);
  const ctxProduct = useStudioStore((s) => s.ctxProduct);
  const ctxPillars = useStudioStore((s) => s.ctxPillars);
  const ctxOffer = useStudioStore((s) => s.ctxOffer);
  const generating = useStudioStore((s) => s.generating);
  const generated = useStudioStore((s) => s.generated);
  const skill = useStudioStore((s) => s.skill);
  const clientFeedback = useStudioStore((s) => s.clientFeedback);
  const attachments = useStudioStore((s) => s.attachments);

  const setField = useStudioStore((s) => s.setField);
  const setBiz = useStudioStore((s) => s.setBiz);
  const togglePlat = useStudioStore((s) => s.togglePlat);
  const toggleCtx = useStudioStore((s) => s.toggleCtx);
  const setCreativity = useStudioStore((s) => s.setCreativity);
  const generate = useStudioStore((s) => s.generate);

  const bizMap = useBusinessStore((s) => s.businesses);
  const businesses = React.useMemo(() => {
    const ids = orderedBusinessIds(bizMap);
    return ids.map((id) => bizMap[id]);
  }, [bizMap]);
  const currentBiz = bizMap[biz as BizId];
  const campaignOpts = CAMPAIGN_OPTS[biz] ?? ['None'];

  const selectRows: SelectRowDef[] = [
    { label: 'Format', value: format, options: FORMAT_OPTS, onChange: (v) => setField({ format: v }) },
    { label: 'Campaign', value: campaign, options: campaignOpts, onChange: (v) => setField({ campaign: v }) },
    { label: 'Audience', value: audience, options: AUDIENCE_OPTS, onChange: (v) => setField({ audience: v }) },
    { label: 'Objective', value: objective, options: OBJECTIVE_OPTS, onChange: (v) => setField({ objective: v }) },
    { label: 'Tone', value: tone, options: TONE_OPTS, onChange: (v) => setField({ tone: v }) },
    { label: 'Language', value: lang, options: LANG_OPTS, onChange: (v) => setField({ lang: v }) },
    { label: 'CTA', value: cta, options: CTA_OPTS, onChange: (v) => setField({ cta: v }) },
    { label: 'Length', value: length, options: LENGTH_OPTS, onChange: (v) => setField({ length: v }) },
    { label: 'Model', value: model, options: MODEL_OPTS, onChange: (v) => setField({ model: v }) },
  ];

  function handleAttach(kind: string) {
    if (kind === '+ Image' || kind === '+ Video') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = kind === '+ Video' ? 'video/*' : 'image/*';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        const userId = useMediaStore.getState().userId;
        const bizId = useStudioStore.getState().biz;
        if (!userId || !bizId) {
          useAppStore.getState().showToast('Sign in and select a business first');
          return;
        }
        try {
          const client = createBrowserClient();
          const id = `att${Date.now()}`;
          const { storagePath, url } = await uploadMediaFile(client, file, userId, id);
          const media = {
            id,
            biz: bizId as BizId,
            kind: file.type.startsWith('video/') ? 'Video' : 'Image',
            title: file.name.replace(/\.[a-z0-9]+$/i, ''),
            tag: 'attachment',
            url,
            storagePath,
          };
          await useMediaStore.getState().addMedia(media, {
            mime: file.type,
            sizeBytes: file.size,
          });
          useStudioStore.getState().attachMedia(media);
        } catch {
          useAppStore.getState().showToast('Could not attach file');
        }
      };
      input.click();
      return;
    }
    if (kind === '+ URL') {
      const url = window.prompt('Paste a URL to use as context');
      if (!url?.trim()) return;
      useStudioStore.getState().setField({
        attachments: [
          ...useStudioStore.getState().attachments,
          { kind: 'URL', url: url.trim(), note: url.trim() },
        ],
      });
      useAppStore.getState().showToast('URL attached as context');
      return;
    }
    useAppStore.getState().showToast('Voice attach — paste a transcript via the prompt for now');
  }

  return (
    <div
      className="flex w-[268px] shrink-0 flex-col gap-[14px] overflow-auto bg-[var(--surface)] border-r border-[var(--border)] p-4"
      style={{ height: '100%' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2">
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink)]">Create</span>
        {skill ? (
          <button
            type="button"
            onClick={() => setField({ skill: null })}
            className="ml-auto rounded-full px-[9px] py-[3px] text-[10.5px] font-semibold text-[var(--accent)] transition-colors duration-150 hover:opacity-80"
            style={{ background: 'rgba(11,126,133,.09)' }}
          >
            {skill} ×
          </button>
        ) : null}
      </div>

      {clientFeedback ? (
        <div
          className="rounded-[12px]"
          style={{
            background: 'color-mix(in srgb, #c2620b 10%, transparent)',
            border: '1px solid color-mix(in srgb, #c2620b 28%, transparent)',
            padding: '10px 12px',
          }}
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: '#c2620b',
              }}
            >
              CLIENT FEEDBACK
            </span>
            <button
              type="button"
              onClick={() => setField({ clientFeedback: null })}
              className="text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Dismiss
            </button>
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--ink)', whiteSpace: 'pre-wrap' }}>
            {clientFeedback}
          </div>
        </div>
      ) : null}

      {/* Prompt */}
      <div className="flex flex-col gap-[7px]">
        <textarea
          value={prompt}
          onChange={(e) => setField({ prompt: e.target.value })}
          placeholder="Describe the post — idea, angle, or paste a link…"
          className="resize-y bg-[var(--bg)] border border-[var(--border)] text-[var(--ink)] outline-none transition-colors duration-150 focus:border-[rgba(11,126,133,.5)]"
          style={{ minHeight: 88, borderRadius: 12, padding: '10px 12px', fontSize: 12.5, lineHeight: 1.5 }}
        />
        <div className="flex flex-wrap gap-[5px] text-[10.5px] text-[var(--ink-muted)]">
          {ATTACH_CHIPS.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => handleAttach(label)}
              className="rounded-full border border-dashed border-[var(--ink-faint)] px-2 py-[3px] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {label}
            </button>
          ))}
          {attachments.length > 0 ? (
            <span className="text-[10px] text-[var(--accent)] font-semibold">
              {attachments.length} attached
            </span>
          ) : null}
        </div>
      </div>

      {/* Business */}
      <div className="flex flex-col gap-1.5">
        <Eyebrow>Business</Eyebrow>
        <div className="grid grid-cols-2 gap-1.5">
          {businesses.map((b) => {
            const active = biz === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setBiz(b.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-[9px] border px-2 py-1.5 text-left transition-colors duration-150 hover:border-[var(--ink-faint)]',
                )}
                style={{
                  borderColor: active ? 'rgba(11,126,133,.5)' : 'var(--border)',
                  background: active ? 'rgba(11,126,133,.07)' : 'var(--surface)',
                }}
              >
                <span
                  className="grid shrink-0 place-items-center rounded-[5px] font-semibold"
                  style={{ width: 16, height: 16, background: b.color, color: 'var(--bg)', fontSize: 7 }}
                >
                  {b.short}
                </span>
                <span className="truncate text-[11px] font-semibold text-[var(--ink)]">{b.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Platforms */}
      <div className="flex flex-col gap-1.5">
        <Eyebrow>Platforms</Eyebrow>
        <div className="flex gap-1.5">
          {SEED.platforms.map((p) => {
            const on = plats.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                title={p.name}
                onClick={() => togglePlat(p.id)}
                className="grid place-items-center rounded-[9px] border transition-colors duration-150 hover:border-[var(--ink-faint)]"
                style={{
                  width: 32,
                  height: 32,
                  background: on ? p.color : 'var(--surface)',
                  borderColor: on ? p.color : 'var(--border)',
                }}
              >
                <PlatformGlyph path={p.glyph} stroke={on ? '#ffffff' : 'var(--ink-muted)'} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Select rows + creativity */}
      <div className="flex flex-col gap-[9px]">
        {selectRows.map((row) => (
          <SelectRow key={row.label} {...row} />
        ))}
        <div className="flex items-center gap-2">
          <span className="w-[76px] shrink-0 text-[11px] text-[var(--ink-muted)]">Creativity</span>
          <div className="flex-1">
            <Slider value={[creativity]} onValueChange={(v) => setCreativity(v[0])} min={0} max={100} step={1} />
          </div>
          <span
            className="w-[30px] text-right text-[10px] text-[var(--ink-secondary)]"
            style={{ fontFamily: 'var(--font-geist-mono)' }}
          >
            {creativity}
          </span>
        </div>
      </div>

      {/* Brand context */}
      <div className="flex flex-col gap-1.5 border-t border-[var(--border)] pt-3">
        <Eyebrow>Brand context</Eyebrow>
        {CTX_ROWS.map((row) => {
          const checked = row.key === 'ctxProduct' ? ctxProduct : row.key === 'ctxPillars' ? ctxPillars : ctxOffer;
          return (
            <div key={row.key} className="flex items-center gap-2 py-[3px]">
              <Toggle checked={checked} onCheckedChange={() => toggleCtx(row.key)} />
              <span className="text-[11.5px] text-[var(--ink-secondary)]">{row.label}</span>
            </div>
          );
        })}
      </div>

      <div className="flex-1" />

      {/* Sticky footer */}
      <div className="sticky bottom-0 -mx-0.5 bg-[var(--surface)] pt-2">
        <button
          type="button"
          onClick={() => generate()}
          disabled={generating}
          className="flex w-full items-center justify-center gap-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-70"
          style={{
            background: 'var(--accent)',
            borderRadius: 12,
            padding: 11,
            boxShadow: 'var(--shadow-accent)',
          }}
        >
          <SparkleIcon />
          {generating ? 'Generating…' : generated ? 'Regenerate' : 'Generate content'}
        </button>
        <div className="mt-1.5 text-center text-[10px] text-[var(--ink-muted)]">
          Uses {currentBiz?.name ?? biz} voice · {model}
        </div>
      </div>
    </div>
  );
}

export default InputsPanel;
