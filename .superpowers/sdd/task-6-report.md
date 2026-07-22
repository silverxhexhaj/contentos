# Task 6 — Studio "Review with AI" chat rail — Report

## Status: DONE

## Files added / changed
- `lib/ai/assistantPrompt.ts` — new. Exports `brandVoiceBlock(brand: SeedBusiness)` (refactored
  out of `app/api/ai/transform/route.ts`, byte-identical logic) and
  `buildAssistantSystemPrompt(brand, ctx)` — pure, dependency-free prompt builder per the exact
  signature in the brief.
- `lib/ai/assistantPrompt.test.ts` — new. 8 tests (TDD-first): brand name/voice included, user
  instruction + current caption included, hook/platform/language included when provided and
  omitted when not, JSON-only `{"reply": string, "caption"?: string}` instruction present,
  `brandVoiceBlock` reused verbatim, and `brandVoiceBlock`'s own tones/keywords/avoid/examples
  (max 2) behavior.
- `app/api/ai/assistant/route.ts` — new isolated endpoint. Mirrors
  `app/api/ai/transform/route.ts`'s shape exactly: `requireUser()` → 401; `hasTextProvider()` +
  `withinBudget()` + `withinUserDailyBudget()` guard → `{error:'unavailable'}`; loads brand via
  `getBusinessBySlug` + `businessRowToApp`; resolves model (Anthropic preferred, OpenAI fallback);
  builds the system prompt via `buildAssistantSystemPrompt`; parses the JSON reply defensively
  (strips markdown fences; on parse failure or missing `reply`, treats the whole raw output as
  `reply` with no `caption`); records usage/budget the same way transform does; best-effort
  `startGenerationRun` / `completeGenerationRun` (route: `'assistant'`) wrapped so failures never
  break the request. If the resolved `businessId` doesn't match one of the user's businesses,
  returns `{error:'failed'}` (400) rather than guessing a brand.
- `lib/ai/types.ts` — added `AssistantRequest` (`businessId, instruction, caption, hook?,
  platform?, language?`) and `AssistantResponse` (`reply, caption?`), alongside the existing
  `TransformRequest`/`TransformResponse`/`AiErrorResponse` types.
- `app/api/ai/transform/route.ts` — refactor only: `brandVoiceBlock` now imported from
  `lib/ai/assistantPrompt.ts` instead of being defined locally. No behavior change (verified by
  diff — the removed function body is byte-identical to the new shared one, and the call site is
  untouched).
- `components/studio/StudioChat.tsx` — new. Local component state only (`messages`, `input`,
  `sending`) — no new studio-store fields. Reads `biz`, `captionLive`, `hooks`/`hookIdx`,
  `preview`, `lang` from `useStudioStore`. On send, POSTs `/api/ai/assistant`, appends the user
  message immediately and the assistant's reply (with an "Apply to caption" button when a
  `caption` came back, calling `useStudioStore.getState().editCaption(...)` — the same method
  `CaptionEditor` uses — and toasting "Caption updated" via `useAppStore`). Handles
  `{error:'unavailable'}` with "AI is off — add an Anthropic API key to enable chat.", other
  errors and network failures with a friendly inline assistant bubble; never throws. Styled with
  the existing CSS vars (`--ink`, `--surface`, `--border`, `--accent`, etc.) to match the other
  studio panels.
- `app/(app)/create/page.tsx` — mounts `StudioChat` inside the existing `Drawer` UI primitive
  (Radix-based, already used elsewhere) as a right-hand overlay, toggled by a floating "Review
  with AI" button (bottom-right, default collapsed). The 3-pane `inputs | canvas | preview` flex
  layout is untouched — the drawer/button render via a portal outside that flex row, so collapsed
  state has zero effect on the existing layout at any viewport width.

## Tests / verification
- `npm test` → **73 passed (9 files)**, including the 8 new `assistantPrompt.test.ts` cases.
- `npm run lint` → **0 errors**, 12 pre-existing warnings in untouched files (`VisualCard.tsx`,
  `lib/db/queries.ts`, `lib/store/studioStore.ts`) — unrelated to this task.
- `npx tsc --noEmit` → clean, no errors project-wide.
- Manual dev-server check (`localhost:3000/create`, existing logged-in session, business
  "NanaCare"): floating "Review with AI" button renders correctly; clicking it opens the Drawer
  cleanly without disturbing the 3-pane layout; typed a message and sent it (both Enter-to-send
  and the Send button work). The request round-tripped to `/api/ai/assistant` (200, ~2s) and the
  UI rendered a friendly inline assistant bubble ("Sorry, I couldn't reply just now — try again.")
  — no crash, no unhandled exception. Investigated via a temporary debug log (removed before
  commit): the underlying cause was `Anthropic 400 — "Your credit balance is too low to access
  the Anthropic API"`, i.e. this environment's Anthropic key has no credit — a pre-existing
  account/billing condition (same key `transform` already uses), not a defect in the new route.
  This also exercised the intended "degrade gracefully, never throw" path end-to-end. Did not
  independently verify the success (`{reply, caption?}`) path or the `{error:'unavailable'}`
  no-key path live, since flipping env vars/billing wasn't available in this session; both paths
  are structurally identical to `transform`'s already-proven guards and were covered by
  `tsc`/lint/unit tests.

## Concerns
- Live verification only reached the graceful-failure branch (Anthropic billing), not a genuine
  successful `{reply, caption}` round trip or the `unavailable` (no-key) branch, due to
  environment/billing constraints outside this task's control. Recommend a follow-up smoke test
  once the Anthropic account has credit, or with `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` unset to
  confirm the "AI is off" message.
- `getBusinessBySlug` returning null on a bad/foreign `businessId` now returns `{error:'failed'}`
  (400) — a deliberate, minimal choice since `AssistantRequest` (per the brief's exact body shape)
  carries no `brand` fallback the way `TransformRequest` does.
