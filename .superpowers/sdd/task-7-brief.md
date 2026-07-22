# Task 7 — Visual carousel editor with image download

Steal the competitor ("Stanley") carousel editor: the app already generates carousel `slides[]`
(`CarouselSlide { index, headline, body, visualDirection? }`, in `lib/store/studioStore.ts` as
`slides`, edited via `setSlide`). Add a real editor to **reorder slides, edit them, pick an aspect
ratio, and DOWNLOAD the carousel as images** (a `.zip` of PNGs) — the big agency-handoff value.
Use the existing zip builder; do not add a dependency.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before editing pages/server components
   (`AGENTS.md`). Client components only here.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Reuse existing primitives (`Modal`/`Drawer`, `Button`, `SegmentedTabs`), the dnd-kit dep already
   used by the calendar (`@dnd-kit/core` + `@dnd-kit/sortable`), CSS vars, and `lib/export/zip.ts`.

## Requirements

### 1. Store actions — `lib/store/studioStore.ts`
`slides: CarouselSlide[]` and `setSlide(index, patch)` already exist. Add:
- `addSlide()` — append a blank slide (`{ index: slides.length, headline: '', body: '' }`).
- `removeSlide(index)` — remove and re-index the remaining slides (keep `index` values contiguous).
- `moveSlide(from, to)` — reorder and re-index.
Keep `index` values consistent (0-based, contiguous) after every mutation. Add these to the store's
TypeScript interface too. (No DB change — slides live inside the package/post payload already.)

### 2. Pure text-wrapping core (TDD-first) — `lib/carousel/text.ts`
```ts
/** Word-wrap `text` to lines of at most `maxCharsPerLine`; hard-break words longer than the limit. */
export function wrapText(text: string, maxCharsPerLine: number): string[];
```
Test `lib/carousel/text.test.ts`: wraps on spaces without exceeding the limit; hard-breaks an
over-long single word; empty/whitespace input → `[]` (or `['']` — pick one and assert it); preserves
word order.

### 3. Slide → PNG rendering — `lib/carousel/render.ts` (client-only; canvas)
```ts
export type CarouselRatio = '1:1' | '4:5' | '9:16';
export const RATIO_DIMS: Record<CarouselRatio, { w: number; h: number }>; // e.g. 1080x1080, 1080x1350, 1080x1920
export async function renderSlidesToZip(args: {
  slides: CarouselSlide[];
  ratio: CarouselRatio;
  brand: { name: string; short: string; color: string; colors?: string[] };
}): Promise<Uint8Array>; // a .zip (via buildZip) of slide-01.png, slide-02.png, ...
```
Draw each slide on an offscreen `<canvas>` (`document.createElement('canvas')`): brand-colored
background (use `brand.color` / `colors`), the `headline` in a large bold weight, the wrapped `body`
(via `wrapText`) below it, and a small slide index badge (`1/N`) — legible, centered padding.
Convert each canvas to PNG bytes (`canvas.toBlob` → `arrayBuffer` → `Uint8Array`, or `toDataURL` +
`base64ToBytes` from `lib/export/zip.ts`), then `buildZip([{ name: 'slide-01.png', data }, ...])`.
Keep the drawing simple and robust; this file is not unit-tested (canvas), but `wrapText` (which it
depends on) is.

### 4. Editor component — `components/carousel/CarouselEditor.tsx`
A `Modal`/`Drawer` (reuse the studio's existing primitive) opened from the studio. Contents:
- A **sortable list** of slides (dnd-kit sortable) — drag to reorder → `moveSlide`.
- Per slide: editable `headline` and `body` inputs (→ `setSlide`), a remove button (→ `removeSlide`),
  and a small live preview box showing the slide with the current brand color + aspect ratio.
- An **"Add slide"** button (→ `addSlide`).
- An **aspect ratio** selector (`1:1` / `4:5` / `9:16`) — local state, drives the previews and export.
- A **"Download images (.zip)"** button: calls `renderSlidesToZip(...)`, wraps the returned bytes in a
  `Blob({ type: 'application/zip' })`, creates an object URL, triggers an `<a download>` (filename
  like `<brand>-carousel.zip`), and revokes the URL. Toast on success/failure. Disable while rendering
  and when `slides.length === 0`.

### 5. Mount from the studio — `components/studio/PreviewPanel.tsx` (or `Canvas.tsx`)
Show an **"Edit carousel"** button when `useStudioStore((s) => s.slides).length > 0`, opening the
`CarouselEditor`. Read the active brand from the business store (as `PreviewPanel` already does) to
pass `brand`. Do not disturb the existing preview layout.

## Notes
- Everything is client-side; no API/DB. Guard canvas code so it only runs in the browser.
- Verify in the dev server if possible: generate/seed a few slides, reorder, change ratio, and confirm
  a `.zip` downloads. Describe what you saw in the report (a real download is the key proof).

## Report
Write full report to `.superpowers/sdd/task-7-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
