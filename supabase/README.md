# ContentOS — Supabase

## Applying migrations

Migrations live in `supabase/migrations/`. Apply `0001_init.sql` using either:

**Option A — Supabase SQL editor**
Open your project's SQL editor at https://app.supabase.com, paste the contents of
`supabase/migrations/0001_init.sql`, and run it.

**Option B — Supabase CLI**
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

This creates the six core tables (`business`, `post`, `idea`, `skill`, `media_asset`,
`campaign`), enables Row Level Security with owner-scoped policies, and adds the
supporting indexes and `updated_at` trigger.

## Seeding

Seeding demo data is handled separately by `lib/seed` — this folder only owns the
schema. Point the seed script at a `createServiceClient()` (see `lib/db/supabase.ts`)
to bypass RLS when inserting demo rows.

## Environment variables

Set these in `.env.local` (see `.env.local.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never exposed to the browser)
