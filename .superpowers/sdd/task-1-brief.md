# Task 1 — Brand Brain: standing instructions + context box

Stealing two mechanics from a competitor ("Stanley"): **standing instructions** (a short list of
non-negotiable rules the AI applies to *every* generation, e.g. "post Mon/Wed/Fri only", "never use
emojis", "keep hooks to one line") and a **brand context box** (a large free-text field —
"everything the AI should know about this brand" — appended to every generation's system prompt).

Both are **per-business** brand settings that must flow all the way from a DB column → into the
system prompt built by `composeBrandPrompt` → and be editable in Brand Settings.

## Global constraints (apply to every task in this project)

1. **This is a modified Next.js.** Before writing/editing any route handler, page, or server
   component, read the relevant guide under `node_modules/next/dist/docs/` and heed deprecation
   notices (per `AGENTS.md`). This task is mostly a client component + pure functions, but respect it.
2. **Verification:** `npm test` (vitest) must pass, and `npm run lint` must pass. Typecheck your
   changed files. Include the command output in your report.
3. **Scope:** commit only the files this task requires. The working tree is clean on branch
   `feature/stanley-adoption` — do not touch unrelated files.
4. **Follow the existing field-flow pattern exactly.** Mimic how the `examples` / `example_posts`
   field (added in migration `0005_examples_review.sql`) flows through the codebase. Do not invent a
   new pattern.

## The exact field-flow pattern to copy (trace `examples` / `example_posts`)

The app business object uses **camelCase app keys**; the DB uses **snake_case columns**;
`lib/db/queries.ts` maps between them in several places. For `examples`:

- **Migration** `supabase/migrations/0005_examples_review.sql`: `example_posts text[] not null default '{}'`
- **`lib/db/queries.ts`**:
  - Row type (~L66-69): `example_posts: string[];`
  - row → intermediate (~L157): `examplePosts: row.example_posts ?? [],`
  - intermediate → app business (~L265): `examples: row.examplePosts,`
  - app business → DB row for writes (~L306): `example_posts: biz.examples ?? [],`
  - **graceful-degradation fallback (~L555-565):** a path that strips the newer columns so saves
    still work if the migration hasn't been applied — the new columns must be added here too.
- **App type** `lib/seed/types.ts` → `SeedBrandSettings` interface: `examples: string[];`

Read `lib/db/queries.ts` fully around those line numbers before editing — line numbers are
approximate. Add your two new fields at **every** spot `examples`/`example_posts` appears.

## Requirements

### 1. Type (`lib/seed/types.ts`, `SeedBrandSettings` interface)
Add:
```ts
/** Standing rules applied to EVERY generation. One line each, max 15. */
instructions?: string[];
/** Free-text "everything the AI should know about this brand", max 50000 chars. */
contextNotes?: string;
```

### 2. Migration `supabase/migrations/0008_brand_brain.sql`
Idempotent, same header/style as `0005`:
```sql
alter table business add column if not exists instructions text[] not null default '{}';
alter table business add column if not exists context_notes text;
```

### 3. `lib/db/queries.ts` — add `instructions` and `contextNotes` at every mapping spot
- Row type: `instructions: string[];` and `context_notes: string | null;`
- row → intermediate: `instructions: row.instructions ?? [], contextNotes: row.context_notes,`
- intermediate → app: `instructions: row.instructions ?? [], contextNotes: row.contextNotes ?? undefined,`
- app → DB row: `instructions: biz.instructions ?? [], context_notes: biz.contextNotes ?? null,`
- graceful-degradation fallback: strip `instructions` and `context_notes` too (mirror how
  `example_posts` / `share_token` are stripped there).
Match the surrounding code's exact key names and null-handling.

### 4. `lib/ai/composeBrandPrompt.ts` — inject both into the system prompt
- **Standing rules** — high priority. Immediately after the opening line (before `BRAND IDENTITY`),
  if `biz.instructions` has any non-empty entries, push:
  ```
  NON-NEGOTIABLE STANDING RULES (the brand set these — follow every one, on every generation):
  - <rule 1>
  - <rule 2>
  ...
  ```
  Cap at the first 15 non-empty, trimmed rules.
- **Context notes** — after the `VOICE` / `VOICE EXAMPLES` block and before `AUDIENCE`, if
  `biz.contextNotes?.trim()`, push a `BRAND CONTEXT (everything the brand told us about themselves):`
  header followed by the trimmed notes verbatim.
- Keep the existing conditional style (`if (...) lines.push(...)`) — do not restructure the function.

### 5. `components/settings/BrandSettingsEditor.tsx` — two editors
Read the file first and reuse its existing patterns (it already has array-of-string editors for
`examples`, `ctas`, keywords, etc., and textarea fields).
- **Standing Instructions editor:** a list of one-line rule inputs with add/remove, capped at 15,
  showing a `N / 15 rules` counter. Persists to `business.instructions`.
- **Context / Brain editor:** a large textarea bound to `business.contextNotes`, `maxLength=50000`,
  with a `N / 50,000` character counter.
Wire both through whatever update/save mechanism the other brand fields use in this component, so
they persist via the same path (verify `instructions` and `contextNotes` reach the update payload).

### 6. Test
Add a focused vitest unit test (e.g. `lib/ai/composeBrandPrompt.test.ts` — check if one already
exists first and extend it) asserting that:
- given a brand with `instructions: ['never use emojis', 'keep hooks to one line']`, the composed
  prompt contains a `STANDING RULES` section listing both;
- given `contextNotes: 'We only serve wholesale clients.'`, the prompt contains `BRAND CONTEXT` and
  that sentence;
- given neither, neither section header appears;
- more than 15 instructions → only 15 appear.
`composeBrandPrompt` requires a `req.brand` and other `req` fields — construct a minimal valid
`GenerateRequest` (see `lib/ai/types.ts` and existing tests for the shape).

## Report
Write your full report to `.superpowers/sdd/task-1-report.md` (files changed, decisions, how you
verified persistence, test + lint command output). Return only: status, commit hash(es), one-line
test summary, and any concerns. Commit with a clear message ending in the Co-Authored-By trailer:
`Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
