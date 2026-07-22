# Task 6 — Studio "Review with AI" chat rail

Steal the competitor ("Stanley") core feel — a persistent chat with your content agent — without
building a messaging platform. Add a **collapsible chat panel inside the Create Studio**, scoped to
the current draft, where the user types freeform instructions ("make hook 2 punchier", "tighten the
CTA", "more playful") and the assistant replies conversationally and, when appropriate, returns a
revised caption the user can apply. It calls a new isolated endpoint (do NOT overload the fixed-kind
`/api/ai/transform` route).

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before writing the route handler / page
   (`AGENTS.md`). Match the handler style + guards in `app/api/ai/transform/route.ts`.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Must **degrade gracefully** with no AI key: the endpoint returns `{ error: 'unavailable' }` and the
   chat shows a friendly "AI is off — add an Anthropic API key" message (mirror how the calendar's
   Plan Week handles `error: 'unavailable'`).

## Requirements

### 1. Pure prompt builder (TDD-first) — `lib/ai/assistantPrompt.ts`
```ts
import type { SeedBusiness } from '@/lib/seed/types';
export interface AssistantContext {
  instruction: string; caption: string; hook?: string; platform?: string; language?: string;
}
/** System prompt: on-brand editor persona, brand voice block, and a strict instruction to reply
 *  conversationally AND, when the user asked for an edit, return the revised caption. Must instruct
 *  the model to return ONLY JSON: {"reply": string, "caption"?: string}. */
export function buildAssistantSystemPrompt(brand: SeedBusiness, ctx: AssistantContext): string;
```
Reuse the brand-voice shaping already used by transform (you may factor the small `brandVoiceBlock`
helper out of `app/api/ai/transform/route.ts` into `lib/ai/assistantPrompt.ts` and import it back into
the route, OR replicate a minimal version — your call; if you refactor the route, keep its behavior
identical and note it). Test `lib/ai/assistantPrompt.test.ts`: includes the brand name/voice, includes
the user instruction and current caption, and instructs JSON-only `{reply, caption?}` output.

### 2. Endpoint — `app/api/ai/assistant/route.ts` (mirror `transform/route.ts`)
`POST` body `{ businessId, instruction, caption, hook?, platform?, language? }`.
- `requireUser()` → 401 if null.
- If `!hasTextProvider()` → `NextResponse.json({ error: 'unavailable' })`.
- Enforce the same budget guards transform uses: `withinBudget`/`recordUsage` (from `lib/ai/client`)
  and `withinUserDailyBudget`/`recordUserUsage` (from `lib/ai/budget`). If over budget, return the
  same shape transform returns in that case.
- Load the brand: `getBusinessBySlug` + `businessRowToApp` (as transform does).
- Build the system prompt via `buildAssistantSystemPrompt`, call the resolved model
  (`resolveModel` + `createClient`/`openAIText`), parse the JSON `{reply, caption?}` defensively
  (strip accidental markdown fences; on parse failure treat the whole output as `reply` with no
  `caption`). Return `{ reply, caption? }`.
- Optionally record a `generation_run` like transform does (`startGenerationRun`/`completeGenerationRun`)
  — nice for the usage/billing task later; keep it best-effort (don't fail the request if it throws).

### 3. Chat component — `components/studio/StudioChat.tsx`
- Local state only (no new store fields): `messages: { role: 'user' | 'assistant'; text: string; caption?: string }[]`, an input, a sending flag.
- Reads current draft context from the studio store: `caption`/`captionLive`, `hooks`/`hook`,
  `preview` (platform), and the active business slug (`biz`). (Read `lib/store/studioStore.ts` for the
  exact selectors.)
- On send: POST `/api/ai/assistant` with the instruction + current caption/hook/platform. Append the
  user message and the assistant's `reply`. If the response includes a `caption`, render an **"Apply
  to caption"** button on that assistant message that calls `useStudioStore.getState().editCaption(newCaption)`
  (the same method `CaptionEditor` uses) and toasts "Caption updated".
- Handle `{ error: 'unavailable' }` and network errors with a friendly inline assistant message; never throw.
- Style with existing CSS vars / UI primitives to match the studio panels.

### 4. Mount in Create Studio — `app/(app)/create/page.tsx`
Add the chat as a **toggleable** panel so the existing inputs|canvas|preview layout still works:
a small "Review with AI" toggle button (in the Canvas header area or as a floating button) that
shows/hides `StudioChat` as a docked right-hand panel (or an overlay drawer on narrow screens).
Default collapsed. Do not break the 3-pane responsive layout when collapsed.

## Notes
- Keep the endpoint isolated; do not change `/api/ai/transform`'s external behavior.
- Verify in the dev server if possible (with or without a key): panel toggles, a message round-trips
  or shows the graceful "AI is off" message. Describe what you saw in the report.

## Report
Write full report to `.superpowers/sdd/task-6-report.md`. Return only: status, commit hash(es),
one-line test summary, concerns. Commit message ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
