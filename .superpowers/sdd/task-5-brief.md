# Task 5 — Studio pixel-native previews: phone frame + Reel Script/Caption tabs

The Studio already has per-platform preview mockups (`components/studio/previews/*`) and a working
per-platform character counter (`CaptionEditor.tsx` via `platformCharLimit`). The gap vs the
competitor ("Stanley") is: (1) a **phone device frame** around the vertical/reel/story previews (their
signature look — status bar "9:41", notch, home indicator), and (2) **Script vs Caption tabs** for
Reels/Shorts/Stories so the user can flip between the on-screen script and the caption. Also extend
the char-limit coverage to the platforms currently returning `null`.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before editing pages/server components
   (`AGENTS.md`). These are client components.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Reuse existing preview components and CSS vars — do not restyle the feed previews or introduce a
   new color system. Match the existing visual language.

## Requirements

### 1. Extend char-limit coverage — `lib/packages/structured.ts` (`platformCharLimit`)
Currently returns 280 (x), 3000 (li), 2200 (ig), null otherwise. Add: `tt` → 2200, `fb` → 63206,
`yt` → 100 (Shorts title). Add/extend the existing test for `platformCharLimit` in
`lib/packages/structured.test.ts` asserting the new values and that an unknown platform still returns
null. (The `CaptionEditor` counter picks these up automatically — no editor change needed.)

### 2. `PhoneFrame` component — `components/studio/previews/PhoneFrame.tsx`
A device-chrome wrapper: outer rounded bezel (dark), a status bar row showing `9:41` on the left and
signal/wifi/battery glyphs on the right, the preview content in the middle, and a home-indicator pill
at the bottom. Props: `{ children: React.ReactNode }` (fixed width matching the vertical previews,
~216–240px). Pure presentational, inline styles like the sibling previews (no external CSS).
Use small inline SVGs for the status glyphs; keep it lightweight.

### 3. Wrap the vertical-format previews in the phone frame — `components/studio/PreviewPanel.tsx` + `Vertical.tsx`
- The `Vertical` preview (TikTok/YouTube Shorts, variant `tt`/`yt`) and Instagram **Reel** rendering
  are the "in-app phone" formats. Render these inside `<PhoneFrame>` in `PreviewPanel`.
- Read `PreviewPanel.tsx` to see how it currently selects which preview to show based on `preview`
  (active platform) and format. Feed-style previews (IG feed, LinkedIn, X, Facebook) stay as cards —
  do NOT wrap those in a phone frame.
- If `Vertical.tsx` already has its own rounded dark background, adjust so it nests cleanly inside the
  frame (avoid a double bezel) — the frame owns the outer chrome, the preview owns the content.

### 4. Script vs Caption tabs — `components/studio/PreviewPanel.tsx`
The studio store (`lib/store/studioStore.ts`) already holds `video: VideoScript | null`,
`frames: StoryFrame[]`, `slides`, and `preview` (active platform). When the current format has a
video script (`video` present) or story frames, show a small **`Script | Caption`** segmented toggle
above the preview (reuse `SegmentedTabs` from `@/components/ui` if it fits, else a minimal inline
toggle matching the app's pill style):
- **Caption** (default): the existing preview, unchanged.
- **Script**: render the script readably inside the same frame — for `video`: the `hook`, numbered
  `valueBeats`, `onScreenText`, `shotList`, and `spokenScript`; for `frames`: the ordered frame lines
  with any `stickerHint`. Read the `VideoScript` / `StoryFrame` shapes from the store/types before
  rendering. When neither exists, don't show the toggle at all.
This mirrors the competitor's Reel editor (Script/Caption tabs). Keep it read-only (it's a preview).

## Notes
- No new store state is strictly required; the toggle can be local `useState` in `PreviewPanel`.
- Verify in the dev server that: a video/reel format shows the phone frame + working Script/Caption
  toggle, a feed format shows the normal card, and the char counter shows a limit for tt/fb/yt now.
  Include a screenshot or a clear description of what you saw in your report.

## Report
Write full report to `.superpowers/sdd/task-5-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
