'use client';

import * as React from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Modal, Button, SegmentedTabs } from '@/components/ui';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import type { CarouselSlide } from '@/lib/packages/types';
import { renderSlidesToZip, RATIO_DIMS, type CarouselRatio, type RenderBrand } from '@/lib/carousel/render';

export interface CarouselEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brand: RenderBrand;
}

const RATIO_OPTIONS: { value: CarouselRatio; label: string }[] = [
  { value: '1:1', label: '1:1' },
  { value: '4:5', label: '4:5' },
  { value: '9:16', label: '9:16' },
];

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'carousel'
  );
}

function SlidePreview({
  slide,
  ratio,
  brand,
  index,
  total,
}: {
  slide: CarouselSlide;
  ratio: CarouselRatio;
  brand: RenderBrand;
  index: number;
  total: number;
}) {
  const dims = RATIO_DIMS[ratio];
  const bg1 = brand.colors?.[0] || brand.color || '#0b7e85';
  const bg2 = brand.colors?.[1] || brand.colors?.[0] || brand.color || '#0b7e85';
  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width: 64,
        aspectRatio: `${dims.w} / ${dims.h}`,
        borderRadius: 8,
        background: `linear-gradient(135deg, ${bg1}, ${bg2})`,
        border: '1px solid var(--border)',
      }}
    >
      <div
        className="absolute inset-0 flex flex-col justify-start overflow-hidden text-white"
        style={{ padding: 6, gap: 2 }}
      >
        <div style={{ fontSize: 7, fontWeight: 700, lineHeight: 1.2 }}>
          {slide.headline || 'Headline'}
        </div>
        <div style={{ fontSize: 5.5, lineHeight: 1.3, opacity: 0.85 }}>
          {(slide.body || '').slice(0, 60)}
        </div>
      </div>
      <div
        className="absolute text-white"
        style={{ right: 4, bottom: 3, fontSize: 5.5, fontWeight: 600, opacity: 0.85 }}
      >
        {index + 1}/{total}
      </div>
    </div>
  );
}

function SortableSlideRow({
  slide,
  index,
  total,
  ratio,
  brand,
  onChange,
  onRemove,
}: {
  slide: CarouselSlide;
  index: number;
  total: number;
  ratio: CarouselRatio;
  brand: RenderBrand;
  onChange: (patch: Partial<CarouselSlide>) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: index,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        display: 'flex',
        gap: 10,
        padding: 10,
        borderRadius: 12,
        border: '1px solid var(--border)',
        background: 'var(--surface)',
      }}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder slide ${index + 1}`}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 4,
          cursor: 'grab',
          touchAction: 'none',
          color: 'var(--ink-muted)',
        }}
      >
        <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
          <circle cx="3" cy="3" r="1.3" />
          <circle cx="9" cy="3" r="1.3" />
          <circle cx="3" cy="8" r="1.3" />
          <circle cx="9" cy="8" r="1.3" />
          <circle cx="3" cy="13" r="1.3" />
          <circle cx="9" cy="13" r="1.3" />
        </svg>
      </button>

      <SlidePreview slide={slide} ratio={ratio} brand={brand} index={index} total={total} />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <input
          value={slide.headline}
          onChange={(e) => onChange({ headline: e.target.value })}
          placeholder={`Slide ${index + 1} headline`}
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            padding: '6px 8px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            color: 'var(--ink)',
            fontFamily: 'inherit',
          }}
        />
        <textarea
          value={slide.body}
          onChange={(e) => onChange({ body: e.target.value })}
          placeholder="Body copy"
          rows={2}
          style={{
            fontSize: 11.5,
            padding: '6px 8px',
            borderRadius: 8,
            border: '1px solid var(--border)',
            color: 'var(--ink-secondary)',
            fontFamily: 'inherit',
            resize: 'vertical',
          }}
        />
      </div>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove slide ${index + 1}`}
        style={{
          alignSelf: 'flex-start',
          color: 'var(--ink-muted)',
          padding: 4,
          borderRadius: 6,
        }}
      >
        <svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M2 2l8 8M10 2l-8 8" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

export function CarouselEditor({ open, onOpenChange, brand }: CarouselEditorProps) {
  const slides = useStudioStore((s) => s.slides);
  const setSlide = useStudioStore((s) => s.setSlide);
  const addSlide = useStudioStore((s) => s.addSlide);
  const removeSlide = useStudioStore((s) => s.removeSlide);
  const moveSlide = useStudioStore((s) => s.moveSlide);
  const showToast = useAppStore((s) => s.showToast);

  const [ratio, setRatio] = React.useState<CarouselRatio>('4:5');
  const [rendering, setRendering] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    moveSlide(Number(active.id), Number(over.id));
  }

  async function handleDownload() {
    if (slides.length === 0 || rendering) return;
    setRendering(true);
    try {
      const bytes = await renderSlidesToZip({ slides, ratio, brand });
      const zipBytes = new Uint8Array(bytes);
      const blob = new Blob([zipBytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slugify(brand.short || brand.name)}-carousel.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Carousel images downloaded');
    } catch (err) {
      console.error('Carousel render failed', err);
      showToast('Could not render carousel images');
    } finally {
      setRendering(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Edit carousel"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleDownload()}
            disabled={rendering || slides.length === 0}
          >
            {rendering ? 'Rendering…' : 'Download images (.zip)'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-muted)' }}>
            Aspect ratio
          </span>
          <SegmentedTabs options={RATIO_OPTIONS} value={ratio} onValueChange={(v) => setRatio(v as CarouselRatio)} />
        </div>

        <div className="flex max-h-[360px] flex-col gap-2 overflow-y-auto" style={{ paddingRight: 2 }}>
          {slides.length === 0 ? (
            <div
              className="text-center"
              style={{ padding: '24px 0', fontSize: 12, color: 'var(--ink-muted)' }}
            >
              No slides yet — add one to get started.
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext
                items={slides.map((_, i) => i)}
                strategy={verticalListSortingStrategy}
              >
                {slides.map((slide, i) => (
                  <SortableSlideRow
                    key={i}
                    slide={slide}
                    index={i}
                    total={slides.length}
                    ratio={ratio}
                    brand={brand}
                    onChange={(patch) => setSlide(i, patch)}
                    onRemove={() => removeSlide(i)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}
        </div>

        <button
          type="button"
          onClick={() => addSlide()}
          className="text-center transition-colors duration-150"
          style={{
            padding: '9px 12px',
            borderRadius: 10,
            border: '1px dashed var(--ink-faint)',
            fontSize: 12,
            color: 'var(--ink-muted)',
          }}
        >
          + Add slide
        </button>
      </div>
    </Modal>
  );
}

export default CarouselEditor;
