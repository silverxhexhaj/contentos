# ContentOS — Supabase

## Applying migrations

Migrations live in `supabase/migrations/` and are applied in order. Apply each
using either:

**Option A — Supabase SQL editor**
Open your project's SQL editor at https://app.supabase.com, paste the contents of
the migration file, and run it.

**Option B — Supabase CLI**
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Migrations (idempotent — safe to re-run):

- `0001_init.sql` — core tables `business`, `post`, `idea` with owner-scoped Row
  Level Security policies, indexes, and the `updated_at` trigger.
- `0002_media.sql` — the `media` table plus a public Storage bucket (`media`) for
  uploaded assets, with RLS on both the table and `storage.objects` (per-user
  folder isolation). Required for the Media Library upload feature; until it's
  applied, the app tolerates its absence and shows only the demo placeholders.
- `0005_examples_review.sql` — `business.example_posts` (the "best posts" voice
  bank injected as few-shot examples into generations), `business.share_token`
  (the public client review link `/review/<token>`), and `post.feedback` (client
  comments from "Request changes"). Until it's applied, the app tolerates its
  absence: brand/post saves still work, but voice examples and the review link
  don't persist.

## Seeding

Seeding demo data is handled separately by `lib/seed` — this folder only owns the
schema. Point the seed script at a `createServiceClient()` (see `lib/db/supabase.ts`)
to bypass RLS when inserting demo rows.

## Environment variables

Set these in `.env.local` (see `.env.local.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never exposed to the browser)
