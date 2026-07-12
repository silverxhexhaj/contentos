# Platform integrity notes

## Demo cleanup (migration `0006_integrity_cleanup`)

Dry-run before apply (2026-07-12):

- Exact demo posts matched by content fingerprint: **49**
- Exact demo ideas matched: **16**
- Demo businesses with exact seed names/slugs: **8**
- Ambiguous (preserved, not deleted): 1 post titled `3 gabime që bëni me espresson` whose status was changed from `draft` → `scheduled`

After apply:

- Demo posts/ideas removed when fingerprints matched exactly
- Demo businesses deleted only when they had no remaining non-demo dependents
- Several demo businesses intentionally remain because they still own user media, modified posts, or non-seed ideas

## Ownership

`post`, `idea`, and `media` rows now require `biz` and reference `business(user_id, slug)` with `ON DELETE CASCADE`.

## Security advisors

Resolved by `0006_integrity_cleanup`:

- Mutable `set_updated_at` search_path
- Public media bucket listing policy
- `increment_ai_usage` executable by anon/authenticated (now service-role only with explicit `p_user_id`)
- RLS `auth.uid()` initplan wrappers

### Intentionally remaining / manual

- **Leaked password protection** — enable in Supabase Dashboard → Authentication → Providers → Email → “Leaked password protection” (HaveIBeenPwned). This cannot be toggled via SQL migrations.
- **Public media bucket** — objects remain publicly fetchable by direct URL for `<img>` rendering; listing was revoked. If private media is required later, switch the bucket to private and use signed URLs.
