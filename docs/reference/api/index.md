---
title: HTTP API
description: Base URL, content type, versioning and the two API surfaces Cinephage exposes - the native JSON API and the Radarr/Sonarr-compatible layer.
---

# HTTP API

Cinephage serves its own JSON API and, optionally, a Radarr- and Sonarr-compatible API from the
same process and port as the web UI. The two surfaces share authentication but nothing else: the
native API uses Cinephage's own field names and envelopes, while the compatibility layer exists
only so existing \*arr clients can talk to it.

Everything ships in one SvelteKit server. There is no separate API service, no GraphQL, and no
WebSocket endpoint - real-time updates are Server-Sent Events.

## Quick start

1. Open **Settings → Instance → General** in Cinephage and create a **Main API key**.
2. Send it in the `x-api-key` header on native routes:

   ```bash
   curl -s -H "x-api-key: YOUR_KEY" http://localhost:3000/api/library/movies
   ```

3. Browse the [API reference](/api) for every endpoint and its schemas, or import
   [/openapi.json](/openapi.json) into Postman, Insomnia or a client generator.

Sessions (cookie auth), streaming keys and what each key can reach are covered in
[API authentication](/reference/api/authentication); enforced limits and response headers are in
[Rate limits](/reference/api/rate-limiting).

## Base URL

The API is rooted at `/api` on whatever host and port serves the UI:

```text
http://HOST:PORT/api
```

If the image was built with <code>BASE_PATH</code> support, that prefix comes first:
`https://example.com/cinephage/api/library/movies`. Nothing in the API itself changes; only the
prefix does.

| Environment | Typical base URL |
|---|---|
| Docker, default | `http://localhost:3000/api` |
| Bare metal, default | `http://localhost:3000/api` |
| Behind a reverse proxy | `https://cinema.example.com/api` |

The UI's External URL setting and `BETTER_AUTH_URL` affect generated links (playlists, `.strm`
files, password reset mails), not where the API listens.

## Content type

Request bodies are JSON. Send `Content-Type: application/json`; the server parses with
`request.json()` and answers `400` with `Invalid JSON body` when the body cannot be parsed.

Most responses are `application/json` (pages and UI assets aside). Nineteen routes can stream Server-Sent Events as `text/event-stream`, and return JSON instead when they are conditional and the client does not send `Accept: text/event-stream`:

- Always SSE: `/api/tasks/stream`, `/api/activity/stream`, `/api/dashboard/stream`, `/api/settings/logs/stream`, `/api/requests/stream`, `/api/storage/insights/stream`, `/api/livetv/accounts/stream`, `/api/livetv/channels/stream`, `/api/livetv/epg/stream`, `/api/logos/download/stream`, `/api/library/movies/[id]/stream`, `/api/library/series/[id]/stream`, `/api/library/movies/[id]/auto-search`, `/api/library/series/[id]/auto-search`, `/api/library/series/[id]/refresh`, `/api/subtitles/auto-search/batch`.
- SSE only on `Accept: text/event-stream`: `/api/library/jobs/events`, `/api/library/scan/status`, `/api/media-server-stats/sync/status`.

Media-proxy and streaming routes return the proxied bytes (not JSON or SSE), image and logo routes return image bytes, and the Live TV playlist and EPG exports are `text/plain` M3U or XMLTV.

Every SSE stream sends `connected` first and `heartbeat` periodically, so a client can tell a quiet
stream from a dead one.

## Two surfaces

| | Native API | Radarr/Sonarr compatibility |
|---|---|---|
| Prefix | `/api/...` | `/api/radarr/api/v3/...`, `/api/sonarr/api/v3/...` |
| Shape | Cinephage's own: `success`, `error`, `code` | The \*arr shape the client expects, including `system/status`, `movie`, `series`, `queue`, `release` |
| Versioning | None in the path | Fixed `v3` |
| Key in query string | Only on token playback/calendar routes (`api_key`) | Yes - `apikey` or `api_key`, because Seerr-style clients send it that way |
| Can be disabled | No | Yes - Settings → Instance → General |
| When disabled | - | Every route answers `404` with `{"message":"Not Found"}` |

The arr layer is off by default, and it is a convenience rather than a product goal: the source
file that owns the setting says plainly that arr-client expectations never override Cinephage
behaviour, so treat these routes as best-effort, apart from
[what is tested with Seerr](/system/migration#what-works-with-seerr). Turning it on is covered in
[System settings](/system/settings) - the toggle is **Radarr / Sonarr / Prowlarr Compatibility** under
**Settings → Instance → General**, stored in the database and read on every request, so it takes
effect without a restart.

Leaving it off is worth considering: those routes are admin-only and expose write access to your
library, so an install that nothing calls should not advertise them. When it is on, a disabled
layer deliberately looks absent - probing `/api/radarr/api` returns `404`, not a `403` that would
confirm the feature exists.

Two arr routes sit outside the `v3` tree because real Radarr and Sonarr do:

```bash
# Version discovery; NZBDav and similar clients call this first.
curl -s http://localhost:3000/api/radarr/api
# {"current":"v3","deprecated":[]}

# Liveness probe; no API key required.
curl -s http://localhost:3000/api/radarr/ping
# {"status":"OK"}
```

Both are still gated on the compatibility layer being enabled. `ping` is the only
unauthenticated arr route.

The same toggle opens `/api/prowlarr`, for apps that search through Prowlarr. See
[The Prowlarr-compatible API](/system/migration#the-prowlarr-compatible-api).

## Response conventions

Native routes mostly answer with an envelope:

```json
{
  "success": true,
  "movies": [],
  "total": 0
}
```

Failures carry a message and, on nearly every route, a machine-readable code:

```json
{
  "success": false,
  "error": "Movie not found",
  "code": "NOT_FOUND"
}
```

Exceptions to the envelope, all documented on their endpoint pages:

| Route | Shape |
|---|---|
| `GET /api/download-clients` | bare array of clients |
| `GET /api/settings/arr-compat`, `GET /api/settings/acquisition` | single-field object, no `success` |
| `GET /api/search` | `releases` plus `meta` |
| `GET /api/library/search` | the search result object, unwrapped |
| Live TV playlist and EPG exports | `text/plain` M3U or XMLTV, not JSON |

Uncaught errors are normalized by the server hook: `5xx` responses return a generic message plus
`code: "INTERNAL_ERROR"` and don't leak internal paths or SQL; the `x-support-id` header carries
the support id. Application errors keep their own code - `VALIDATION_ERROR`, `NOT_FOUND`,
`CONFIGURATION_ERROR`, `EXTERNAL_SERVICE_ERROR`, `LIBRARY_CONFIGURATION_STALE`, `RATE_LIMITED`,
`UNAUTHORIZED`, `FORBIDDEN`, `API_KEY_REQUIRED`, `INVALID_API_KEY`.

## Pagination and filtering

There is no shared pagination convention. Where a route paginates, it uses `limit` and `offset`
query parameters and returns a `pagination` object:

```json
{
  "success": true,
  "taskId": "missing",
  "history": [],
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 0,
    "hasMore": false
  }
}
```

List routes that return everything - the movie and series libraries, indexers, download clients -
do not paginate. They are fast because the underlying SQLite queries are indexed and the UI loads
the whole list, which is fine for the tens of thousands of rows a personal library holds.

## Health and readiness

Two public endpoints exist for orchestrators and monitoring. Neither requires a key or a session.

```bash
curl -s http://localhost:3000/api/health
```

```json
{
  "status": "healthy",
  "version": "0.18.4",
  "timestamp": "2026-12-13T18:22:04.511Z",
  "runtime": { "uptimeSeconds": 1830, "servicesStarted": true },
  "checks": { "database": { "status": "healthy", "latencyMs": 1 } }
}
```

`status` is `healthy`, `starting`, or `unhealthy`. `starting` still returns `200`; only an
unhealthy database returns `503`. `/api/ready` is the stricter variant: it returns `503` with
`"status": "starting"` until the service manager has started, and reports the individual
`database`, `servicesStarted` and `servicesReady` checks.

The container health check polls `/api/health`, not `/api/ready`, so a slow first boot does not
restart a container that is merely warming up.

## What the reference covers

The reference at [`/api`](/api) is generated at build time from `openapi.json`, one static page per
group linked from an index table of every endpoint. Method, path, query parameters, request bodies
and status codes are read from the route handlers. Each endpoint shows its auth level, a curl
example, and a request body example built from the zod schema; response bodies carry a schema for the
most-used endpoints (health, library lists, adding a movie, the queue, grab, search), and for the
rest the reference lists the status codes and you read the shape from the handler or the database
table it selects. The pages are plain HTML - no client-side renderer parses the spec on your phone.

## Where to go next

| Topic | Page |
|---|---|
| Sessions, keys, permissions | [API authentication](/reference/api/authentication) |
| Limits and headers | [Rate limits](/reference/api/rate-limiting) |
| Every route, by group | [API reference](/api) |
| Import into Postman/Insomnia | [OpenAPI 3.1 document](/openapi.json) |
