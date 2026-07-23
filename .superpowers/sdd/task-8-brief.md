# Task 8 — Encrypt platform tokens at rest + OAuth scaffolding

Two things:
1. **Fix a real security bug.** `app/api/platform-account/route.ts` stores the LinkedIn access token
   **in plaintext** in `platform_account.access_token_enc` (`access_token_enc: body.accessToken.trim()`),
   while the connect UI claims it's "stored encrypted at rest." Add real AES-256-GCM encryption at rest.
2. **Scaffold real OAuth** connect flows for **X** and **LinkedIn**, gated behind env vars (no secrets
   in this environment — verify the pure parts by unit test + typecheck; the live handshake is out of
   scope). Keep the existing manual-token-paste path working as a fallback.

## Global constraints (same as all tasks)
1. **Modified Next.js** — before writing ANY route handler (including the new dynamic `[provider]`
   routes), read `node_modules/next/dist/docs/` for the current route-handler + **dynamic `params`**
   signature (params may be async / a Promise in this version — do NOT assume the old shape). Match the
   existing handler style in `app/api/platform-account/route.ts`. Ensure these routes run on the **Node
   runtime** (they use `node:crypto`) — do not set `runtime = 'edge'`.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Never log a token or a secret.

## Requirements

### 1. Token cipher (TDD-first) — `lib/crypto/tokenCipher.ts`
Use `node:crypto`, AES-256-GCM. Key from env `TOKEN_ENC_KEY` (32 bytes, base64 or hex — accept either,
validate length; helper `hasTokenKey(): boolean`).
```ts
export function encryptToken(plain: string): string;   // -> "v1:<iv_b64>:<ct_b64>:<tag_b64>"
export function decryptToken(stored: string): string;  // inverse; handles legacy values (below)
export function hasTokenKey(): boolean;
```
Behavior:
- `encryptToken`: when `hasTokenKey()`, return the `v1:` GCM format (random 12-byte IV). When NO key is
  configured, return `"plain:" + plain` (explicit marker; keeps dev working) and `console.warn` once
  that tokens are unencrypted because `TOKEN_ENC_KEY` is unset.
- `decryptToken`: `v1:` → AES-GCM decrypt (throws on auth-tag mismatch / wrong key); `plain:` → strip
  the prefix; **any other/bare value → return as-is** (legacy plaintext rows written before this change).
Test `lib/crypto/tokenCipher.test.ts` (set a valid `TOKEN_ENC_KEY` in the test): round-trips a token;
`v1:` output is not equal to and does not contain the plaintext; a tampered ciphertext throws; a bare
legacy value passes through unchanged; with the key unset, `encryptToken` returns `plain:`-prefixed and
`decryptToken` strips it. (Manage the env var within the test so it doesn't leak to other tests.)

### 2. Wire encryption into the token path
- `app/api/platform-account/route.ts` POST: `access_token_enc: encryptToken(body.accessToken.trim())`.
- `app/api/publish/route.ts`: where it reads `account.access_token_enc` and passes it to LinkedIn
  (`accessToken: account.access_token_enc` ~L105), wrap with `decryptToken(account.access_token_enc)`.
- `components/business/BusinessDetail.tsx`: the connect copy that says "stored encrypted at rest" is now
  accurate **only when a key is set** — update the copy to be honest (e.g. "encrypted at rest when
  TOKEN_ENC_KEY is configured") or keep it if you also surface the unencrypted-dev warning. Your call;
  don't leave a false claim.

### 3. OAuth provider config (TDD-first pure parts) — `lib/oauth/providers.ts`
```ts
export type OAuthProvider = 'x' | 'linkedin';
export function oauthConfigured(p: OAuthProvider): boolean;  // client id+secret+redirect base all set
export function buildAuthorizeUrl(p: OAuthProvider, state: string): string;  // provider authorize endpoint + scopes + redirect_uri + state (+ PKCE challenge for X if you add it)
export function generateState(): string;   // random, URL-safe
export function tokenEndpoint(p: OAuthProvider): string;
export function redirectUri(p: OAuthProvider): string;       // `${OAUTH_REDIRECT_BASE}/api/oauth/${p}/callback`
```
Env: `X_CLIENT_ID`/`X_CLIENT_SECRET`, `LINKEDIN_CLIENT_ID`/`LINKEDIN_CLIENT_SECRET`, `OAUTH_REDIRECT_BASE`.
Use the real authorize/token endpoints and minimal publish scopes (LinkedIn: `w_member_social`,
`openid`, `profile`; X: `tweet.write`, `tweet.read`, `users.read`, `offline.access`).
Test `lib/oauth/providers.test.ts` (set envs in-test): `buildAuthorizeUrl` contains the client id,
correct `redirect_uri`, scopes, and the passed `state`; `oauthConfigured` is false when a var is missing;
`generateState` returns distinct URL-safe strings.

### 4. OAuth routes (gated) — Node runtime, `requireUser()` guard
- `app/api/oauth/[provider]/start/route.ts` GET: validate provider ∈ {x,linkedin}; if
  `!oauthConfigured(p)` → `NextResponse.json({ error: 'unavailable', hint: '<which env vars to set>' })`.
  Else: `state = generateState()`, set an httpOnly, `secure`, short-lived cookie `oauth_state_<p>`
  (also stash the target `businessId` from `?businessId=` in a cookie or in the state), then
  `NextResponse.redirect(buildAuthorizeUrl(p, state))`.
- `app/api/oauth/[provider]/callback/route.ts` GET: verify the `state` cookie matches `?state=`; exchange
  `?code=` at `tokenEndpoint(p)` (server-side fetch with client id/secret + redirect_uri); on success,
  persist via the same encrypted `platform_account` upsert the manual route uses (reuse a shared helper —
  extract the upsert in `platform-account/route.ts` into a small exported function
  `upsertPlatformAccount(...)` and call it from both, encrypting the token), then redirect back to
  `/businesses`. On any failure, redirect to `/businesses?connect=error`. Gated: if not configured, JSON
  `unavailable`. (You cannot complete a live handshake without real secrets — that's expected; make the
  code correct and typecheck-clean.)

### 5. Minimal UI hook — `components/business/BusinessDetail.tsx`
Near the existing manual connect control, add "Connect X" / "Connect LinkedIn" buttons that navigate to
`/api/oauth/<p>/start?businessId=<id>`. Keep the manual token paste as a fallback labeled as such.
Don't over-build; a couple of buttons + the honest encryption copy is enough.

### 6. Docs — `docs/oauth-setup.md`
Short: the env vars required (`TOKEN_ENC_KEY`, the OAuth client vars, `OAUTH_REDIRECT_BASE`), how to
generate `TOKEN_ENC_KEY` (`openssl rand -base64 32`), and the redirect URIs to register with X and
LinkedIn. Note that until these are set, OAuth returns `unavailable` and tokens store as `plain:` in dev.

## Report
Write full report to `.superpowers/sdd/task-8-report.md` (crypto format, what's gated, the shared
upsert helper, test/lint output, and an explicit note that the live OAuth handshake is unverifiable
without secrets). Return only: status, commit hash(es), one-line test summary, concerns. Commit message
ends with `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
