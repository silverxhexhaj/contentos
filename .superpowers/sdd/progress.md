# Stanley Adoption — Progress Ledger

Branch: feature/stanley-adoption
Baseline: 4c734e6 (checkpoint on main)

## Tasks
Task 1 (Brand Brain B1+B3): complete (commit 510a2d8, review clean, spec ✅)
  - Minor (final-review triage): AutosaveAreaWithLimit dupes AutosaveTextarea — fold into optional maxLength prop.
  - Requires migration 0008_brand_brain.sql applied in Supabase to persist.
Task 2 (Calendar slots A3): complete (commit bc1f2c1, review clean, spec ✅, quality Approved)
  - Requires migration 0009_posting_slots.sql applied in Supabase to persist slots.
Task 3 (Milestones E2): complete (commit cbbe240, review clean, spec ✅, quality Approved)
  - Minor (final-review): scope predicate duped in analytics page; MilestonesGrid Chips are inert buttons.
Task 4 (Ritual framework C3+C4): complete (commit 5013d9b, review clean, spec ✅, Approved, RLS/auth clean)
  - Minor (final-review): partial-migration toast quirk (acceptable); adaptCaption dupes transform adaptPlatform branch (intentional).
  - Requires migration 0010_rituals.sql applied in Supabase.
Task 5 (Studio previews D1): implementer DONE (commit 46d5f15, 65 tests) — under review
Task 5 (Studio previews D1): complete (commit 46d5f15, review clean, spec ✅, Approved, live-verified)
  - Minor (final-review): double .filter(Boolean) in renderScript; PhoneFrame missing explicit React import (cosmetic).
Task 6 (Studio chat rail D2): implementer DONE (commit 62ea927, 73 tests) — under review; refactored transform route to share brandVoiceBlock (verify unchanged behavior)
Task 6 (Studio chat rail D2): complete (commit 62ea927, review clean, spec ✅, Approved, transform refactor byte-equivalent)
Task 7 (Carousel editor D3): implementer DONE (commit 02d2dd8, 79 tests, live zip verified) — under review
Task 7 (Carousel editor D3): complete (commit 02d2dd8, review clean, spec ✅, Approved, live zip verified)
  - Minor (final-review): hardcoded accent rgba in PreviewPanel:458; index-as-key in sortable; Modal width tight.
--- Pure-code phase (Tasks 1-7) COMPLETE. Remaining 8-11 = credential-gated scaffolding. ---
Task 8 (Token encryption + OAuth A1): implementer DONE (commit c851e57, 96 tests) — under review (security-critical)
Task 8 (Token encryption + OAuth A1): complete (commits c851e57 + fix 101e1c8, spec ✅, 100 tests)
  - Fixed IMPORTANT: X PKCE now S256 w/ independent verifier cookie (was plain==state). Added biz-ownership check + wrong-key test.
  - Requires env: TOKEN_ENC_KEY, X_/LINKEDIN_ CLIENT_ID/SECRET, OAUTH_REDIRECT_BASE. See docs/oauth-setup.md.
Task 9 (Publish cron A2): implementer DONE (commit 958920d, 107 tests) — under review; flagged: non-LI 'queued' -> post 'published' may mislead
Task 9 (Publish cron A2): complete (commits 958920d + fix 7cc2283, spec ✅, 107 tests)
  - Fixed CRITICAL: queued != published (post stays scheduled); bounded query; constant-time secret compare.
  - Known limitation (future work): adapter-less connected platforms (e.g. X) re-queue a publish_job each cron run until a real adapter ships. Low impact (X has no publish adapter yet).
  - Requires env CRON_SECRET + Vercel cron (vercel.json added).
Task 10 (Email + digest rituals C1+C2): implementer DONE (commit 4773689, 140 tests) — under review
Task 10 (Email + digest rituals C1+C2): complete (commit 4773689, review clean, spec ✅, Approved, 140 tests)
  - Minor (final-review): duplicated windowing logic; asymmetric noop reasons.
  - CROSS-CUTTING KNOWN ISSUE (pre-existing, flag to user): lib/posts/dates.ts uses LOCAL-time getters, not UTC, despite app being UTC-labeled. Cron due-logic + calendar can skew on non-UTC servers. Deploy with TZ=UTC or fix dates.ts. Out of scope for tasks 1-11.
Task 11 (Stripe billing E1): implementer DONE (commit 5c0f034, 164 tests) — under review (webhook signature security)
Task 11 (Stripe billing E1): complete (commits 5c0f034 + fix 448600d, spec ✅, 169 tests)
  - Fixed IMPORTANT: webhook returns 500 (Stripe retries) on real DB errors, 200 only when table missing. Added multi-v1 rotation + replay window.
  - Requires env STRIPE_SECRET_KEY/PRICE_ID/WEBHOOK_SECRET, APP_URL, migration 0011_billing.sql.
=== ALL 11 TASKS COMPLETE ===
FINAL whole-branch review (opus): cross-task-clean except 1 IMPORTANT seam — FIXED in c2b3b06.
  - Fixed: interactive publishNow marked queued-only posts 'published' (X now connectable); now matches cron (queued->scheduled).
  - Consolidated duplicated isMissingTableError into lib/db/errors.ts.
  - Deferred Minors: all cosmetic/single-file, safe to defer (see per-task lines above).
  - Deploy note: run cron host with TZ=UTC (dates.ts local getters == UTC there).
--- FOLLOW-UP (post-PR, X testing) ---
X publish adapter: committed 8f68fac (text). OAuth Basic-auth fix: 5fdc49a. X connect + text tweets VERIFIED working live.
Task 12 (server-side image persist): implementer DONE (commit 0a72bf6, 176 tests) — under review
Task 12 (server-side image persist): complete (commit 0a72bf6, review clean, spec ✅, Approved, 176 tests)
Task 13 (X image publishing): implementer DONE (commit 8d54885, 182 tests) — under review. Requires user to reconnect X for media.write scope.
Task 13 (X image publishing): complete (commit 8d54885, review clean, spec ✅, Approved, 182 tests)
Task 14 (demo cleanup): BLOCKED — destructive auth.users delete denied by safety classifier. Needs user to delete demo user in Supabase dashboard OR grant permission.
