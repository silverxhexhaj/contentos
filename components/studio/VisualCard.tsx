'use client';

import * as React from 'react';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { useActiveBusinessId, useScopedMedia } from '@/lib/store/tenancy';
import { Card, Eyebrow, Modal, Button, cn } from '@/components/ui';

const RATIOS: Array<{ id: string; label: string; pad: string }> = [
  { id: '1:1', label: '1:1', pad: '100%' },
  { id: '4:5', label: '4:5', pad: '125%' },
  { id: '9:16', label: '9:16', pad: '165%' },
];

const STRIPE_BG =
  'repeating-linear-gradient(-45deg, var(--border) 0px, var(--border) 6px, var(--bg) 6px, var(--bg) 12px)';

function SparkleIcon({ color = 'var(--accent)' }: { color?: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill={color}>
      <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
    </svg>
  );
}

export function VisualCard() {
  const format = useStudioStore((s) => s.format);
  const imgRatio = useStudioStore((s) => s.imgRatio);
  const imgGen = useStudioStore((s) => s.imgGen);
  const imgUrl = useStudioStore((s) => s.imgUrl);
  const imgGenLoading = useStudioStore((s) => s.imgGenLoading);
  const imgPersisting = useStudioStore((s) => s.imgPersisting);
  const imageProvider = useStudioStore((s) => s.imageProvider);
  const imgBrief = useStudioStore((s) => s.imgBrief);
  const imageVariants = useStudioStore((s) => s.imageVariants);
  const slides = useStudioStore((s) => s.slides);
  const captionLive = useStudioStore((s) => s.captionLive);
  const setRatio = useStudioStore((s) => s.setRatio);
  const genImage = useStudioStore((s) => s.genImage);
  const selectImageVariant = useStudioStore((s) => s.selectImageVariant);
  const setField = useStudioStore((s) => s.setField);
  const setSlide = useStudioStore((s) => s.setSlide);
  const attachMedia = useStudioStore((s) => s.attachMedia);

  const showToast = useAppStore((s) => s.showToast);
  const media = useScopedMedia();
  const activeBusinessId = useActiveBusinessId();

  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [cropOpen, setCropOpen] = React.useState(false);
  const [focal, setFocal] = React.useState({ x: 50, y: 50 });

  const activeRatio = RATIOS.find((r) => r.id === imgRatio) ?? RATIOS[1];
  const isCarousel = format === 'Carousel';
  const displaySlides =
    slides.length > 0
      ? slides
      : captionLive
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
          .slice(0, 5)
          .map((text, i) => ({
            index: i,
            headline: text.slice(0, 40),
            body: text,
          }));

  async function downloadImage() {
    if (!imgUrl) {
      showToast('Generate or select an image first');
      return;
    }
    try {
      const a = document.createElement('a');
      a.href = imgUrl;
      a.download = `contentos-${imgRatio.replace(':', 'x')}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Image downloaded');
    } catch {
      showToast('Could not download image');
    }
  }

  return (
    <Card className="flex flex-col gap-2.5" style={{ padding: '14px 16px' }}>
      <div className="flex items-center">
        <Eyebrow>VISUAL</Eyebrow>
        <div className="ml-auto flex gap-1">
          {RATIOS.map((r) => {
            const active = r.id === imgRatio;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setRatio(r.id)}
                aria-label={`Aspect ratio ${r.label}`}
                aria-pressed={active}
                className={cn(
                  'rounded-full px-[9px] py-[3px] text-[10.5px] font-semibold transition-colors duration-150',
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'bg-[var(--bg)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
                )}
                style={{ fontFamily: 'var(--font-geist-mono)' }}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className="block text-[11px] text-[var(--ink-muted)]">
        Image direction
        <input
          value={imgBrief}
          onChange={(e) => setField({ imgBrief: e.target.value })}
          placeholder="e.g. warm morning light, product hero, no faces…"
          className="mt-1 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[12px] text-[var(--ink)] outline-none focus:border-[rgba(11,126,133,.5)]"
        />
      </label>

      <div className="flex items-start gap-3">
        <div className="w-[190px] shrink-0">
          <div
            className="relative w-full overflow-hidden rounded-xl"
            style={{
              paddingTop: activeRatio.pad,
              background: imgUrl ? 'var(--bg)' : STRIPE_BG,
            }}
          >
            {imgUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imgUrl}
                alt="Generated brand visual"
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: `${focal.x}% ${focal.y}%` }}
              />
            ) : (
              <div
                className="absolute inset-0 grid place-items-center text-center px-2"
                style={{
                  fontFamily: 'var(--font-geist-mono)',
                  fontSize: 9,
                  letterSpacing: '0.08em',
                  color: 'rgba(11,15,16,.45)',
                }}
              >
                {imgGen ? 'AI IMAGE · BRAND PRESET' : 'IMAGE PLACEHOLDER'}
              </div>
            )}
            {imgGenLoading || imgPersisting ? (
              <div
                className="absolute inset-0 grid place-items-center"
                style={{ background: 'rgba(243,246,246,.72)' }}
              >
                <span
                  className="animate-pulse text-[9px] font-semibold"
                  style={{
                    fontFamily: 'var(--font-geist-mono)',
                    letterSpacing: '0.08em',
                    color: 'var(--accent)',
                  }}
                >
                  {imgPersisting ? 'SAVING…' : 'GENERATING…'}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'gemini' as const, label: 'Gemini' },
                { id: 'openai' as const, label: 'ChatGPT Image' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setField({ imageProvider: p.id })}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[10.5px] font-semibold border transition-colors',
                  imageProvider === p.id
                    ? 'border-[var(--accent)] bg-[rgba(11,126,133,.1)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => genImage()}
            disabled={imgGenLoading}
            className="flex items-center gap-[7px] rounded-[10px] px-[11px] py-1.5 text-left text-[11.5px] font-semibold text-[var(--accent)] transition-colors duration-150 disabled:opacity-60"
            style={{ background: 'rgba(11,126,133,.08)' }}
          >
            <SparkleIcon />
            {imgGenLoading
              ? 'Generating…'
              : imgUrl
                ? `Regenerate · ${imageProvider === 'openai' ? 'ChatGPT' : 'Gemini'}`
                : `Generate · ${imageProvider === 'openai' ? 'ChatGPT Image' : 'Gemini'}`}
          </button>
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="rounded-[10px] bg-[var(--bg)] px-[11px] py-1.5 text-left text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--border-hairline)]"
          >
            Replace from Media Library
          </button>
          <div className="flex flex-wrap gap-[5px]">
            <button
              type="button"
              onClick={() => setCropOpen(true)}
              disabled={!imgUrl}
              className="rounded-full bg-[var(--bg)] px-[9px] py-1 text-[10.5px] text-[var(--ink-secondary)] disabled:opacity-40"
            >
              Focal point
            </button>
            <button
              type="button"
              onClick={() => downloadImage()}
              disabled={!imgUrl}
              className="rounded-full bg-[var(--bg)] px-[9px] py-1 text-[10.5px] text-[var(--ink-secondary)] disabled:opacity-40"
            >
              Download
            </button>
            <button
              type="button"
              onClick={() => {
                if (!imgUrl) return showToast('Generate an image first');
                setField({
                  imgBrief: `${imgBrief ? imgBrief + '; ' : ''}add subtle brand-safe text overlay space at bottom third`,
                });
                void genImage();
              }}
              className="rounded-full bg-[var(--bg)] px-[9px] py-1 text-[10.5px] text-[var(--ink-secondary)]"
            >
              Text-safe regen
            </button>
          </div>
        </div>
      </div>

      {imageVariants.length > 1 ? (
        <div>
          <Eyebrow className="mb-2 block">VARIANTS</Eyebrow>
          <div className="flex gap-2 overflow-auto pb-1">
            {imageVariants.map((v, i) => (
              <button
                key={i}
                type="button"
                onClick={() => selectImageVariant(i)}
                className="shrink-0 overflow-hidden rounded-[9px] border-2"
                style={{
                  width: 56,
                  height: 56,
                  borderColor: imgUrl === v.url ? 'var(--accent)' : 'var(--border)',
                }}
                title={v.concept || `Variant ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {isCarousel ? (
        <div className="border-t border-[var(--border-hairline)] pt-2.5">
          <Eyebrow className="mb-2 block">SLIDES</Eyebrow>
          <div className="flex gap-[7px] overflow-auto pb-1">
            {displaySlides.map((slide, i) => (
              <div key={i} className="w-[120px] shrink-0">
                <div
                  className="flex flex-col rounded-[9px] border-[1.5px] border-[var(--border-strong)] bg-[var(--bg)] p-1.5"
                  style={{ minHeight: 110 }}
                >
                  <input
                    value={slide.headline}
                    onChange={(e) => setSlide(i, { headline: e.target.value })}
                    className="mb-1 w-full border-none bg-transparent text-[10px] font-semibold text-[var(--ink)] outline-none"
                  />
                  <textarea
                    value={slide.body}
                    onChange={(e) => setSlide(i, { body: e.target.value })}
                    className="w-full flex-1 resize-none border-none bg-transparent text-[9px] leading-[1.35] text-[var(--ink-secondary)] outline-none"
                    rows={4}
                  />
                </div>
                <div
                  className="mt-1 text-center text-[8.5px] text-[var(--ink-muted)]"
                  style={{ fontFamily: 'var(--font-geist-mono)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setField({
                  slides: [
                    ...displaySlides.map((s, i) => ({
                      index: i,
                      headline: s.headline,
                      body: s.body,
                      visualDirection:
                        'visualDirection' in s && typeof s.visualDirection === 'string'
                          ? s.visualDirection
                          : undefined,
                      imageUrl:
                        'imageUrl' in s && typeof s.imageUrl === 'string' ? s.imageUrl : undefined,
                    })),
                    {
                      index: displaySlides.length,
                      headline: 'New slide',
                      body: '',
                    },
                  ],
                })
              }
              className="grid shrink-0 place-items-center rounded-[9px] border-[1.5px] border-dashed border-[var(--ink-faint)] text-[18px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              style={{ width: 76, height: 110 }}
            >
              +
            </button>
          </div>
        </div>
      ) : null}

      <Modal
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        title="Media Library"
        footer={
          <Button variant="secondary" onClick={() => setLibraryOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="grid grid-cols-3 gap-2 max-h-[360px] overflow-auto">
          {media.length === 0 ? (
            <div className="col-span-3 text-[12px] text-[var(--ink-muted)] py-6 text-center">
              No media for {activeBusinessId ?? 'this business'} yet.
            </div>
          ) : (
            media.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  attachMedia(m);
                  setLibraryOpen(false);
                }}
                className="rounded-[10px] border border-[var(--border)] overflow-hidden text-left hover:border-[var(--accent)]"
              >
                <div
                  className="aspect-square bg-[var(--bg)]"
                  style={{
                    backgroundImage: m.url ? `url(${m.url})` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
                <div className="px-2 py-1.5 text-[10px] font-medium truncate">{m.title}</div>
              </button>
            ))
          )}
        </div>
      </Modal>

      <Modal
        open={cropOpen}
        onOpenChange={setCropOpen}
        title="Focal point"
        footer={
          <Button variant="primary" onClick={() => setCropOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[12px] text-[var(--ink-muted)]">
            Adjust where the image focuses inside the {imgRatio} frame.
          </p>
          <label className="text-[11px]">
            Horizontal {focal.x}%
            <input
              type="range"
              min={0}
              max={100}
              value={focal.x}
              onChange={(e) => setFocal((f) => ({ ...f, x: Number(e.target.value) }))}
              className="w-full"
            />
          </label>
          <label className="text-[11px]">
            Vertical {focal.y}%
            <input
              type="range"
              min={0}
              max={100}
              value={focal.y}
              onChange={(e) => setFocal((f) => ({ ...f, y: Number(e.target.value) }))}
              className="w-full"
            />
          </label>
        </div>
      </Modal>
    </Card>
  );
}

export default VisualCard;
