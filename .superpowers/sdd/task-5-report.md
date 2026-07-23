# Task 5 report — Studio pixel-native previews: phone frame + Reel Script/Caption tabs

## Status: DONE

## Commit
`46d5f15` — "Add phone-native previews: PhoneFrame chrome + Script/Caption tabs"
(branch `feature/stanley-adoption`)

Files committed:
- `lib/packages/structured.ts`
- `lib/packages/structured.test.ts`
- `components/studio/previews/PhoneFrame.tsx` (new)
- `components/studio/previews/Vertical.tsx`
- `components/studio/PreviewPanel.tsx`

`lib/store/studioStore.ts` was temporarily edited during manual verification
(to expose the store on `window` for console testing) and fully reverted
before commit — `git diff` on that file is empty, it was not staged.

## What changed

### 1. `platformCharLimit` (`lib/packages/structured.ts`)
Added `tt` → 2200, `fb` → 63206 (was 5000 — corrected to the real per-post
limit per the brief), `yt` → 100. `x`/`li`/`ig` unchanged. Unknown platforms
still return `null`. Extended `lib/packages/structured.test.ts` with one
`it` per platform plus an explicit "unknown platform → null" case.

### 2. `PhoneFrame` (`components/studio/previews/PhoneFrame.tsx`, new)
Presentational device-chrome wrapper: dark gradient bezel (padding 9,
radius 32), an inner 216px-wide screen (radius 24, `overflow: hidden`) with
an absolutely-positioned status bar overlay ("9:41" + inline SVG
signal/wifi/battery glyphs, `pointer-events: none`) and a home-indicator
pill at the bottom. `{ children: React.ReactNode }` only — no external CSS,
inline styles matching the sibling previews' style (raw hex, no new color
tokens).

### 3. Wrapping vertical/reel previews (`PreviewPanel.tsx` + `Vertical.tsx`)
- `Vertical.tsx`: `variant` extended from `'tt' | 'yt'` to `'tt' | 'yt' |
  'ig'` (Instagram Reels reuse the same component instead of introducing a
  new one). Added optional `framed?: boolean` — when true, drops Vertical's
  own `boxShadow`/`borderRadius` (so `PhoneFrame` alone owns the outer
  chrome, avoiding a double bezel) and nudges the top platform label down
  (`top: 26` vs `10`) to clear the frame's status bar. `topLabel` now reads
  "Reels" for the `ig` variant. The prop is optional and defaults to
  falsy, so the existing unwrapped usage in `app/review/[token]/ReviewClient.tsx`
  (which doesn't pass `framed`) is untouched and keeps its own floating-card
  look — verified via `git diff` showing no changes needed there.
- `PreviewPanel.tsx`: computes `isReel = preview === 'ig' && format ===
  'Short video'` and `isPhoneFormat = preview === 'tt' || preview === 'yt'
  || isReel`. The `ig` case in the mockup switch now renders `<Vertical
  variant="ig" framed />` when `isReel`, else the existing `<Instagram />`
  feed card unchanged. `tt`/`yt` pass `framed` too. `li`/`x`/`fb` cases are
  untouched (still plain cards, never phone-framed).

### 4. Script vs Caption toggle (`PreviewPanel.tsx`)
`hasScript = Boolean(video) || frames.length > 0` (both read from
`useStudioStore`). When true, a `SegmentedTabs` (`Caption` | `Script`,
reused from `@/components/ui`) renders above the preview; local
`useState` tracks the active tab (no new store state, per the brief). When
`hasScript` is false the toggle doesn't render at all and the tab is
forced back to `caption`.

A new `renderScript(video, frames, dark)` helper (module-level function in
`PreviewPanel.tsx`) renders the read-only script:
- **Video** (priority when both are present): Hook, numbered Value beats
  (`<ol>`, explicit `listStyleType: 'decimal'` — Tailwind's preflight
  resets list markers globally in this app, so this had to be set
  explicitly or the numbers were invisible), On-screen text, bulleted Shot
  list (`listStyleType: 'disc'`, same reasoning), Spoken script.
- **Frames** (Story format): ordered frame lines with `stickerHint` shown
  in the accent teal.

When `isPhoneFormat` is true the script view renders inside the same
`PhoneFrame` (dark themed, 216×384, scrollable, padded to clear the status
bar/home indicator) so it visually replaces just the video content, same
chrome. Otherwise it renders as a plain white card matching the existing
feed-preview look (same radius/shadow/font as `Instagram.tsx`).

## Verification

**`npm test`** — 8 test files, 65 tests, all passing (includes the new
`platformCharLimit` cases).

**`npm run lint`** — 0 errors, 12 pre-existing warnings unrelated to this
change (unused vars in `VisualCard.tsx`, `lib/db/queries.ts`,
`lib/store/studioStore.ts` — all present before this task).

**`npx tsc --noEmit -p tsconfig.json`** — clean, no output.

**Dev server (manual, via browser automation):**
- Business "NanaCare", format "Short video", platform Instagram: the
  preview correctly rendered inside `PhoneFrame` — visible "9:41" status
  bar, signal/wifi/battery glyphs, "Reels" label, home-indicator pill —
  confirming the IG-Reel path reuses `Vertical` with `variant="ig"`.
- AI generation itself failed in this sandbox (`POST /api/ai/generate` →
  `{"error":"failed"}`, no model API key configured here — unrelated to
  this task). To verify the Script/Caption toggle and script rendering
  end-to-end without live generation, I temporarily exposed the zustand
  store on `window` (`lib/store/studioStore.ts`), set `video`/`frames`
  directly from the console, and reverted that temporary change before
  committing (confirmed via empty `git diff` on that file).
  - With `video` set: the `Caption | Script` toggle appeared; `Script`
    showed Hook, a properly numbered Value-beats list (1/2/3), On-screen
    text, a bulleted Shot list, and Spoken script, all inside the same
    phone frame with the status bar still visible.
  - Switched `preview` to `tt`: phone frame persisted, label correctly
    read "For You" (vs "Reels" for `ig`), caption/audio line rendered.
  - Set `format: 'Story'` + `frames` with `preview: 'ig'` (non-Short-video,
    so not a Reel): confirmed the mockup stayed the plain Instagram feed
    card (no phone frame — feed-style formats are never wrapped), while
    the `Caption | Script` toggle still appeared (since `frames.length >
    0`) and `Script` rendered each frame's text with its `stickerHint` in
    the accent teal, styled as a plain white card matching the other feed
    previews.
- Confirmed no double-bezel: `Vertical`'s own shadow/radius is suppressed
  via `framed` only when nested in `PhoneFrame`; the untouched
  `ReviewClient.tsx` usage (no `framed` prop) still gets Vertical's
  original floating-card look.

## Concerns
- None blocking. Two judgment calls worth flagging for review:
  1. The brief's "currently returns... 2200 (ig), null otherwise" summary
     didn't mention `fb` already returning 5000 in the codebase, but the
     brief's explicit instruction ("Add: ... fb → 63206") was followed as
     the literal spec, overriding the stale summary.
  2. There is no dedicated "Instagram Reel" preview component in the
     codebase; per the brief's instruction to reuse existing preview
     components, Instagram Reels were implemented by extending
     `Vertical`'s `variant` union to include `'ig'` rather than adding a
     new component or restyling `Instagram.tsx`.
