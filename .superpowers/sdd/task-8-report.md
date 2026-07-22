# Task 8 report — Encrypt platform tokens at rest + OAuth scaffolding

**Status: DONE**

## Security bug fixed
`app/api/platform-account/route.ts` previously stored the access token verbatim
(`access_token_enc: body.accessToken.trim()`) while the UI claimed it was
"stored encrypted at rest." Tokens are now encrypted via a shared upsert helper
that always calls `encryptToken()`.

## Crypto format — `lib/crypto/tokenCipher.ts`
- **AES-256-GCM**, `node:crypto`. Key from `TOKEN_ENC_KEY` (32 bytes, **base64 or
  hex**, length-validated; hex detected as 64-char hex, else base64-decoded).
- Encrypted stored format: `v1:<iv_b64>:<ct_b64>:<tag_b64>` (random 12-byte IV per call).
- No key configured → `encryptToken` returns `plain:<token>` and `console.warn`s
  **once** that tokens are unencrypted.
- `decryptToken`: `v1:` → GCM decrypt (throws on auth-tag mismatch / wrong key);
  `plain:` → strip prefix; **any bare value → returned as-is** (legacy plaintext rows).
- `hasTokenKey(): boolean`.
- Never logs token or key material.

## What's gated
- OAuth is gated on `oauthConfigured(p)` = client id + secret + `OAUTH_REDIRECT_BASE`
  all set. When not configured, both `/api/oauth/[provider]/start` and `/callback`
  return `NextResponse.json({ error: 'unavailable', hint })` with HTTP 503.
- Encryption is gated on `TOKEN_ENC_KEY`; without it, dev writes use `plain:`.

## Shared upsert helper
`lib/platform/upsertPlatformAccount.ts` exports `upsertPlatformAccount(svc, input)`.
It lowercases the platform, **always** encrypts via `encryptToken()`, and merges
extra `meta`. Called by both the manual route (`platform-account`) and the OAuth
callback (`app/api/oauth/[provider]/callback`).

## OAuth — `lib/oauth/providers.ts` (pure, TDD-first)
- Real endpoints/scopes: LinkedIn `w_member_social openid profile`;
  X `tweet.write tweet.read users.read offline.access` with PKCE (`plain` method,
  state doubles as the code_verifier so the callback verifies against the state
  cookie it already holds).
- `buildAuthorizeUrl`, `oauthConfigured`, `generateState` (base64url),
  `tokenEndpoint`, `redirectUri`, plus helpers (`isOAuthProvider`, `configHint`,
  `clientId/clientSecret`, `usesPkce`).

## Routes (Node runtime)
- Dynamic-route signature confirmed from `node_modules/next/dist/docs/` and the
  existing `app/api/review/[token]/route.ts`: **`ctx: { params: Promise<{ provider: string }> }`,
  `await ctx.params`** (params are async in this Next 16.2.10). Both new routes and
  the two modified routes set `export const runtime = 'nodejs'` (they use `node:crypto`).
- `start`: auth guard → validate provider → gate → set short-lived httpOnly/secure
  `oauth_state_<p>` + `oauth_biz_<p>` cookies → redirect to authorize URL.
- `callback`: auth guard → gate → verify state cookie == `?state` → exchange code
  at token endpoint (client_secret_post + `code_verifier` for X) → resolve LinkedIn
  author URN via `/v2/userinfo` (best-effort) → persist via shared encrypting upsert
  → redirect `/businesses?connect=ok`; any failure → `/businesses?connect=error`.
  One-time cookies cleared on every path.

## UI + docs
- `components/business/BusinessDetail.tsx`: added "Connect X" / "Connect LinkedIn"
  buttons linking to `/api/oauth/<p>/start?businessId=<id>`; manual paste relabeled
  as a fallback; encryption copy made honest ("encrypted at rest when TOKEN_ENC_KEY
  is set; stored as plain: in dev").
- `docs/oauth-setup.md`: env vars, `openssl rand -base64 32`, redirect URIs, scopes, flow.

## Verification
- `npm test` → **12 files, 96 tests passed** (includes 7 tokenCipher + 10 provider tests).
- `npm run lint` → **0 errors** (only pre-existing warnings in unrelated files).
- `npx tsc --noEmit` → **exit 0** (clean).

## Concerns
- The **live OAuth handshake is unverifiable** without real provider secrets —
  expected per brief. The pure URL/config logic and cipher are unit-tested; the
  token-exchange/network code is written to be correct and typechecks clean but
  has not executed against a live provider.
- X token exchange uses `client_secret_post` + PKCE `plain`. Confidential X apps
  can alternatively require HTTP Basic auth; if the registered app is confidential
  and rejects `client_secret` in the body, switch to a Basic `Authorization` header.

---

## Fix pass — security review findings (follow-up)

### 1. X PKCE now uses S256 with an independent verifier (was `plain`, verifier == state)
- `lib/oauth/providers.ts`: added `generateCodeVerifier()` (32 random bytes →
  43-char base64url, URL-safe, within RFC 7636's 43-128 range) and
  `codeChallengeS256(verifier)` = `base64url(sha256(verifier))` via `node:crypto`.
  `generateState()` is now documented as a pure CSRF token. `buildAuthorizeUrl`
  takes an optional `codeChallenge`; for PKCE providers it sends
  `code_challenge=<S256>` + `code_challenge_method=S256` and throws if no
  challenge is supplied. The raw verifier is never placed in the URL.
- `app/api/oauth/[provider]/start/route.ts`: for X, mints an independent
  `code_verifier`, stores it in its own short-lived httpOnly+secure+sameSite=lax
  cookie `oauth_pkce_x` (10 min), and uses its S256 challenge in the authorize URL.
- `app/api/oauth/[provider]/callback/route.ts`: reads `code_verifier` from the
  `oauth_pkce_<provider>` cookie (no longer from `state`), rejects PKCE callbacks
  whose verifier cookie is missing, sends the verifier in the token exchange, and
  clears the pkce cookie on every return path.
- `lib/oauth/providers.test.ts`: X authorize test now asserts
  `code_challenge_method=S256`, that the challenge != state and != verifier, and
  equals `codeChallengeS256(verifier)`; added a throws-without-challenge test, a
  `generateCodeVerifier` shape test, and a `codeChallengeS256` known-vector test
  (RFC 7636 App. B: verifier `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk` →
  `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`).

### 2. Business ownership verified in the OAuth callback
`callback/route.ts` now queries `business` by `user_id = auth.user.id` + `slug =
businessId` (from the start cookie) via the service client before upserting. If
the business is not owned (or the query errors), it clears cookies and redirects
to `/businesses?connect=error` without writing any platform_account row.

### 3. Explicit wrong-key decrypt test
`lib/crypto/tokenCipher.test.ts`: added a test that encrypts under `KEY_B64`,
swaps `TOKEN_ENC_KEY` to an independent 32-byte key, and asserts `decryptToken`
throws (GCM auth-tag mismatch).

### Verification
- `npx vitest run lib/oauth/providers.test.ts lib/crypto/tokenCipher.test.ts`
  → **2 files, 21 tests passed**.
- `npm test` → **12 files, 100 tests passed**.
- `npm run lint` → **0 errors** (only pre-existing warnings in unrelated files).
- `npx tsc --noEmit` → **exit 0**.

No tokens/secrets are logged; no existing passing behavior was weakened.
