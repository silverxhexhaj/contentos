# OAuth & token encryption setup

ContentOS encrypts platform access tokens at rest and can connect X / LinkedIn
via OAuth. Both features are **gated behind env vars** — the app runs fine
without them (tokens fall back to a `plain:` dev marker, OAuth returns
`{ "error": "unavailable" }`).

## Environment variables

| Var | Purpose |
| --- | --- |
| `TOKEN_ENC_KEY` | 32-byte AES-256-GCM key (base64 **or** hex). Encrypts `platform_account.access_token_enc` at rest. |
| `OAUTH_REDIRECT_BASE` | Public base URL of the app, e.g. `https://app.example.com`. Used to build redirect URIs. |
| `X_CLIENT_ID` / `X_CLIENT_SECRET` | X (Twitter) OAuth 2.0 app credentials. |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | LinkedIn OAuth 2.0 app credentials. |

### Generate `TOKEN_ENC_KEY`

```bash
openssl rand -base64 32
```

(A 64-char hex string is also accepted.) Without it, tokens are stored as
`plain:<token>` and a one-time warning is logged. **Legacy plaintext rows**
written before this change still decrypt (they pass through unchanged), so no
migration is required — new writes are encrypted once the key is set.

## Redirect URIs to register

Register these callback URLs with each provider (they must match
`OAUTH_REDIRECT_BASE`):

- X: `${OAUTH_REDIRECT_BASE}/api/oauth/x/callback`
- LinkedIn: `${OAUTH_REDIRECT_BASE}/api/oauth/linkedin/callback`

## Scopes

- **X:** `tweet.write tweet.read users.read offline.access media.write` (PKCE, `plain` method).
  `media.write` is required to upload images for X posts. **Users who connected X before
  this scope was added must disconnect and reconnect X** (Business Settings → Connections)
  to obtain a token that can upload media — existing tokens without `media.write` will keep
  posting text-only (image upload fails gracefully and the tweet still goes out).
- **LinkedIn:** `w_member_social openid profile` (member URN resolved via
  `/v2/userinfo`).

## Flow

1. UI links to `/api/oauth/<provider>/start?businessId=<id>`.
2. `start` sets short-lived httpOnly/secure cookies (`oauth_state_*`,
   `oauth_biz_*`) and redirects to the provider authorize URL.
3. `callback` verifies `state`, exchanges the code at the provider token
   endpoint, then persists an **encrypted** `platform_account` via the shared
   `upsertPlatformAccount` helper and redirects to `/businesses?connect=ok`
   (`?connect=error` on any failure).

The manual paste path (`POST /api/platform-account`) remains as a fallback and
uses the same encrypting upsert helper.

> The live handshake requires real provider secrets and cannot be exercised in
> a secret-less environment; the pure URL/config logic is covered by unit tests.
