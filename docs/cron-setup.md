# Publish-queue cron worker

Scheduling a post only sets its `status`/`day`/`time` — something still has to
notice when that time arrives and actually publish it. `/api/cron/publish`
is that worker: it drains due `status = 'scheduled'` posts through the same
`publishToPlatform` helper the manual "Publish" button uses
(`lib/publish/execute.ts`), so both paths behave identically.

## Environment variable

| Var | Purpose |
| --- | --- |
| `CRON_SECRET` | Shared secret required to call `/api/cron/publish`. |

The endpoint is **gated behind this env var**, same pattern as the OAuth /
token-encryption features in `docs/oauth-setup.md`:

- `CRON_SECRET` unset → the route returns `{ "error": "unavailable" }` with
  status `503`. The app runs fine without it — scheduled posts simply stay
  `scheduled` until it's configured.
- `CRON_SECRET` set → the route requires `Authorization: Bearer <CRON_SECRET>`
  on every request. A missing or mismatched header returns `401`.

### Generate a value

```bash
openssl rand -base64 32
```

Set it in the Vercel project's environment variables. **Vercel Cron sends
this header automatically** — when `CRON_SECRET` is set on the project,
Vercel includes `Authorization: Bearer $CRON_SECRET` on every invocation of a
route listed in `vercel.json`'s `crons` array, so no extra wiring is needed
beyond setting the env var.

## Schedule

`vercel.json` runs the worker every 5 minutes:

```json
{ "crons": [{ "path": "/api/cron/publish", "schedule": "*/5 * * * *" }] }
```

Each run:

1. Loads `status = 'scheduled'` posts and filters to those whose UTC
   `day` + `time` is at or before now (`lib/publish/schedule.ts#duePosts`).
2. Caps the batch (currently 50 posts) so one run stays bounded.
3. For each due post, checks whether a connected `platform_account` exists
   for that post's `(user, business, platform)`. **Only platforms with a
   connected, encrypted account auto-publish** — LinkedIn is the one
   production adapter today (`lib/publish/linkedin.ts`); everything else
   queues a `publish_job` for a future adapter. Posts on any platform with no
   connected account are **skipped** (left `scheduled` for manual handoff) —
   a missing connection never counts as a failure.
4. Publishes via `publishToPlatform`, then marks the post `published` or
   `failed`. Each post runs in its own `try/catch` so one bad post can't
   abort the batch.

The route responds with `{ ok, processed, published, failed, skipped }` and
logs a one-line summary (no secrets, no post content).

Both `GET` and `POST` are accepted — Vercel Cron invokes cron routes with
`GET`; `POST` is available for manual/curl triggering during setup.
