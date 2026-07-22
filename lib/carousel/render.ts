/**
 * Client-only canvas renderer that turns a package's carousel `slides[]`
 * into a downloadable `.zip` of slide PNGs. Not unit tested (canvas is not
 * available in the vitest/node environment) — the text layout it depends on
 * (`wrapText`) is tested in `lib/carousel/text.test.ts`.
 */
import type { CarouselSlide } from '@/lib/packages/types';
import { buildZip } from '@/lib/export/zip';
import { wrapText } from '@/lib/carousel/text';

export type CarouselRatio = '1:1' | '4:5' | '9:16';

export const RATIO_DIMS: Record<CarouselRatio, { w: number; h: number }> = {
  '1:1': { w: 1080, h: 1080 },
  '4:5': { w: 1080, h: 1350 },
  '9:16': { w: 1080, h: 1920 },
};

export interface RenderBrand {
  name: string;
  short: string;
  color: string;
  colors?: string[];
}

export interface RenderSlidesToZipArgs {
  slides: CarouselSlide[];
  ratio: CarouselRatio;
  brand: RenderBrand;
}

/** Pads a hex color's shorthand form and clamps malformed input to a safe default. */
function normalizeHex(color: string | undefined): string {
  if (!color) return '#0b7e85';
  let c = color.trim();
  if (!c.startsWith('#')) return '#0b7e85';
  if (c.length === 4) {
    c = `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
  }
  return /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#0b7e85';
}

/** Relative luminance → pick black or white text for contrast against `hex`. */
function contrastText(hex: string): string {
  const h = normalizeHex(hex);
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#0b0f10' : '#ffffff';
}

function drawSlide(
  canvas: HTMLCanvasElement,
  slide: CarouselSlide,
  slideNumber: number,
  total: number,
  brand: RenderBrand
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const padding = Math.round(width * 0.08);

  const bg1 = normalizeHex(brand.colors?.[0] ?? brand.color);
  const bg2 = normalizeHex(brand.colors?.[1] ?? brand.colors?.[0] ?? brand.color);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, bg1);
  gradient.addColorStop(1, bg2);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const textColor = contrastText(bg1);
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'alphabetic';

  const contentWidth = width - padding * 2;
  let cursorY = padding + width * 0.06;

  // Headline — large bold weight.
  const headlineSize = Math.round(width * 0.075);
  ctx.font = `700 ${headlineSize}px Arial, sans-serif`;
  const headlineCharsPerLine = Math.max(6, Math.floor(contentWidth / (headlineSize * 0.56)));
  const headlineLines = wrapText(slide.headline || '', headlineCharsPerLine);
  for (const line of headlineLines) {
    cursorY += headlineSize;
    ctx.fillText(line, padding, cursorY);
  }

  // Body — regular weight, below the headline.
  const bodySize = Math.round(width * 0.036);
  ctx.font = `400 ${bodySize}px Arial, sans-serif`;
  cursorY += bodySize * 1.2;
  const bodyCharsPerLine = Math.max(10, Math.floor(contentWidth / (bodySize * 0.52)));
  const bodyLines = wrapText(slide.body || '', bodyCharsPerLine);
  for (const line of bodyLines) {
    cursorY += bodySize * 1.4;
    if (cursorY > height - padding) break;
    ctx.fillText(line, padding, cursorY);
  }

  // Slide index badge, e.g. "1/5" — small, bottom-right.
  const badgeSize = Math.round(width * 0.028);
  ctx.font = `600 ${badgeSize}px Arial, sans-serif`;
  ctx.globalAlpha = 0.82;
  const badgeText = `${slideNumber}/${total}`;
  const badgeMetrics = ctx.measureText(badgeText);
  ctx.fillText(badgeText, width - padding - badgeMetrics.width, height - padding);
  ctx.globalAlpha = 1;

  // Brand mark — small, bottom-left.
  ctx.font = `600 ${badgeSize}px Arial, sans-serif`;
  ctx.globalAlpha = 0.82;
  ctx.fillText((brand.short || brand.name || '').toUpperCase(), padding, height - padding);
  ctx.globalAlpha = 1;
}

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas toBlob returned null'));
        return;
      }
      blob
        .arrayBuffer()
        .then((buf) => resolve(new Uint8Array(buf)))
        .catch(reject);
    }, 'image/png');
  });
}

/**
 * Renders every slide to a PNG on an offscreen canvas and bundles the
 * results into a `.zip` (via `buildZip`) as `slide-01.png`, `slide-02.png`, …
 * Browser-only — throws if called where `document` is unavailable.
 */
export async function renderSlidesToZip({
  slides,
  ratio,
  brand,
}: RenderSlidesToZipArgs): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    throw new Error('renderSlidesToZip can only run in the browser');
  }

  const dims = RATIO_DIMS[ratio];
  const total = slides.length;
  const entries: { name: string; data: Uint8Array }[] = [];

  for (let i = 0; i < total; i += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = dims.w;
    canvas.height = dims.h;
    drawSlide(canvas, slides[i], i + 1, total, brand);
    const data = await canvasToPngBytes(canvas);
    const name = `slide-${String(i + 1).padStart(2, '0')}.png`;
    entries.push({ name, data });
  }

  return buildZip(entries);
}
