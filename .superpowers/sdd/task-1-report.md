# Task 1 report — Brand Brain: standing instructions + context box

## Status: DONE

## Files changed

- `lib/seed/types.ts` — added `instructions?: string[]` and `contextNotes?: string` to
  `SeedBrandSettings`.
- `supabase/migrations/0008_brand_brain.sql` (new) — idempotent `alter table business add column
  if not exists instructions text[] not null default '{}'` and `context_notes text`, mirroring
  the `0005_examples_review.sql` header/style.
- `lib/db/types.ts` — added `instructions: string[]` and `contextNotes: string | null` to
  `DbBusiness`.
- `lib/db/queries.ts` — added both fields at every spot `examples`/`example_posts` appears:
  - `BusinessRow` row type (`instructions: string[]; context_notes: string | null;`)
  - `mapBusiness` (row → intermediate): `instructions: row.instructions ?? [], contextNotes:
    row.context_notes,`
  - `businessRowToApp` (intermediate → app): `instructions: row.instructions ?? [], contextNotes:
    row.contextNotes ?? undefined,`
  - `appBusinessToRow` (app → DB row): `instructions: biz.instructions ?? [], context_notes:
    biz.contextNotes ?? null,`
  - `upsertBusiness` graceful-degradation fallback: added `instructions` and `context_notes` to
    the destructured/stripped set alongside `example_posts`/`share_token`/`logo_url`/`visual_kit`,
    so saves still work pre-migration. Updated the adjacent comment to mention 0008 too.
- `lib/ai/composeBrandPrompt.ts`:
  - Standing rules: immediately after the opening line and before `BRAND IDENTITY`, if
    `biz.instructions` has non-empty entries (trimmed, capped at 15), pushes the
    `NON-NEGOTIABLE STANDING RULES (...)` header + one `- <rule>` per line.
  - Context notes: after the `VOICE EXAMPLES` block and before `AUDIENCE`, if
    `biz.contextNotes?.trim()`, pushes `BRAND CONTEXT (everything the brand told us about
    themselves):` followed by the trimmed notes verbatim.
  - Kept the existing `if (...) lines.push(...)` conditional style; no restructuring.
- `lib/ai/composeBrandPrompt.test.ts` (new) — 4 tests: standing-rules section present + both
  rules listed; brand-context section present + sentence present verbatim; neither header appears
  when neither field is set; >15 instructions caps at 15 (trimmed).
- `components/settings/BrandSettingsEditor.tsx`:
  - New `StandingInstructionsCard`: one-line rule inputs with add/remove, capped at
    `MAX_INSTRUCTIONS = 15` (add button hidden at cap), `N / 15 rules` counter, wired through
    `updateBusiness(bizId, { instructions: ... })` — same store/persist path as `examples`, `ctas`,
    etc.
  - New `BrandContextCard`: large textarea (`AutosaveAreaWithLimit`, a small variant of the
    existing `AutosaveTextarea` that also sets `maxLength`), bound to `biz.contextNotes`,
    `maxLength={50000}`, with an `N / 50,000` character counter. Commits on blur via
    `updateBusiness(bizId, { contextNotes: ... })`.
  - Both cards inserted in the left column between `VoiceExamplesCard` and `AudienceCard`.

## Persistence verification

Traced the full write path statically (no live Supabase instance in this sandbox):
`BrandSettingsEditor` → `useBusinessStore.updateBusiness(bizId, patch)` → merges patch into
`businesses[id]` → `upsertBusiness(client, businesses[id], userId)` → `appBusinessToRow` (includes
`instructions`/`context_notes`) → Supabase upsert. Read path: `getBusinesses` /
`getBusinessBySlug` → `mapBusiness` (includes `instructions`/`contextNotes`) → `businessRowToApp`
(includes both) → consumed by `composeBrandPrompt` as `biz.instructions` / `biz.contextNotes`.
`updateBusiness` is generic (`Partial<SeedBusiness>`), so no store code changes were needed beyond
the type addition — this is the identical mechanism `examples` already uses.

Also confirmed the pre-migration fallback path strips both new columns (alongside the existing
ones) so saves keep working if `0008_brand_brain.sql` hasn't been applied yet, matching the
`isMissingColumnError` retry behavior already in place for `example_posts`/`share_token`.

## Test + lint output

```
$ npx tsc --noEmit -p .
(clean, no output)

$ npm test
 RUN  v4.1.10 .../app-web
 Test Files  4 passed (4)
      Tests  21 passed (21)

$ npm run lint
✖ 11 problems (0 errors, 11 warnings)
```

All 11 lint warnings are pre-existing / expected patterns (unused-var warnings on the
intentionally-discarded `_examples`/`_token`/`_logo`/`_kit`/`_feedback`/`_pkg`/`_item` destructure
keys in the graceful-degradation fallbacks — my two new keys, `_instructions` and
`_contextNotes`, follow the exact same established pattern — plus two pre-existing unused-import
warnings in `VisualCard.tsx` and `studioStore.ts` unrelated to this task). Zero errors.

## Decisions

- Migration numbered `0008` (next available after `0007_content_packages.sql`).
- New editor cards placed directly after `VoiceExamplesCard` (both are "what the AI is told about
  this brand" fields) and before `AudienceCard`, keeping the same visual card idiom as the rest of
  the left column.
- Reused `smallInput`/`removeBtn`/`addBtn`/`textFieldStyle()` and the existing
  add/remove/counter idioms verbatim rather than introducing new styling primitives.
- Added a small `AutosaveAreaWithLimit` (not reusing `AutosaveTextarea` as-is) because the brief
  required a hard `maxLength=50000` on the textarea itself, which the existing component doesn't
  take a prop for.

## Concerns

- None blocking. The `0008` migration has not been applied to any live Supabase instance as part
  of this task (per the existing project pattern — e.g. `0005` was noted as "still needs to be run
  in Supabase" in project memory); the graceful-degradation fallback keeps saves working either
  way, and `contextNotes`/`instructions` will simply not persist until it's run.
