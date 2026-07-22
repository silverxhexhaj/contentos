# Final review fixes — 2026-07-22

## 1. IMPORTANT — `publishNow` marked posts `published` on queued-only outcomes

`app/api/publish/route.ts` returns `mode: 'live'` whenever *any* platform has a
connected `platform_account`, including platforms with no real adapter (job
`status: 'queued'`). `lib/store/studioStore.ts` `publishNow` was gating on
`data.mode === 'live'` alone, so a queued-only publish (nothing actually sent)
got marked `status: 'published'`.

Fix: `publishNow` now checks `data.jobs?.some(j => j.status === 'published')`.
- At least one job `published` → post set to `published` (unchanged LinkedIn
  success path).
- `mode === 'live'` but no job `published` (queued-only) → post set to
  `scheduled` instead, with an honest toast ("Queued for publishing — not
  sent yet."). This mirrors `app/api/cron/publish/route.ts`, which already
  leaves queued-only posts as `scheduled` rather than `published`.
- No route response shape changes were needed.

File: `lib/store/studioStore.ts` (`publishNow`).

## 2. MINOR — consolidated duplicated `isMissingTableError`

Created `lib/db/errors.ts` exporting `isMissingTableError` and
`isMissingColumnError` (moved from `lib/db/queries.ts:~549`, was previously
unexported/local). Updated call sites:
- `lib/rituals/queries.ts` — imports from `lib/db/errors`, local definition
  removed.
- `lib/billing/usage.ts` — imports from `lib/db/errors` and re-exports
  `isMissingTableError` so `app/api/billing/webhook/route.ts` (which imports
  it from `@/lib/billing/usage`) keeps working unchanged.
- `lib/db/queries.ts` — imports `isMissingColumnError` from `lib/db/errors`,
  local definition removed.

No behavior changes — codes checked (`42P01` / `PGRST205` / `PGRST204` for
tables, `42703` / `PGRST204` for columns) are identical to the originals.

## Verification

- `npm test` — 19 test files, 169 tests, all passed.
- `npm run lint` — 0 errors, 12 pre-existing warnings (unused vars, unrelated
  to this change).
- `npx tsc --noEmit` — clean, no output.
- No dedicated test exists for `publishNow` or `/api/publish`; verified via
  typecheck + reading the cron path (`app/api/cron/publish/route.ts`) to
  confirm the `scheduled` vs `published` semantics now match.

## Concerns

- None blocking. `publishNow`'s queued-only branch calls
  `persistPackageAndPosts` a third time in the same flow (draft/ready →
  scheduled); this is consistent with the existing pattern in the function
  (it already re-persists on the live-publish branch) and adds one extra
  Supabase round trip only for the queued-only case, which is not the hot
  path today (LinkedIn is the only live adapter).
