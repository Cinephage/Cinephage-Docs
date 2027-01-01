---
title: Reference
description: Lookup material for Cinephage - environment variables, the HTTP API, YAML definitions and the database schema.
---

# Reference

This section is lookup material rather than explanation. Each page describes what exists in the
application and what it does; the conceptual pages live under [Explanation](/explanation).

Unlike the guides, these pages assume you are comfortable reading JSON, running `curl`, and
editing a compose file. They are organized so you can jump straight to the part you need.

## What is here

| Page | Covers |
|---|---|
| [Environment variables](/reference/environment-variables) | Every variable the app reads, its default, and what breaks when it is wrong |
| [HTTP API](/reference/api) | Base URL, content type, versioning, and how the native API relates to the Radarr/Sonarr-compatible layer |
| [API authentication](/reference/api/authentication) | Session cookies, API keys, streaming keys, and what each can reach |
| [Rate limits](/reference/api/rate-limiting) | The limits actually enforced, their windows, and the headers returned |
| [API reference](/api) | Every route the app serves, one page per group, generated from the OpenAPI document |
| [OpenAPI document](/openapi.json) | The same route set as OpenAPI 3.1, for Postman or a client generator |
| [Indexer definitions](/reference/yaml/indexer-definitions) | The Cardigann-compatible YAML schema |
| [Naming tokens](/reference/yaml/naming-tokens) | Tokens available in file and folder naming formats |
| [Schema overview](/reference/database/schema-overview) | Tables, relationships and migration state |
| [Table reference](/reference/database/table-reference) | Column-level detail for each table |

## Versioning

The native HTTP API carries no version segment in its paths: `/api/library/movies` is the path
across versions. Breaking changes are avoided where possible, but the native API is not covered by
a compatibility promise the way the arr layer is.

The Radarr and Sonarr compatibility routes under `/api/radarr/api/v3` and `/api/sonarr/api/v3` are
a different matter. Their shapes are dictated by the clients that call them, so they change only
when Radarr or Sonarr changes. The same goes for the
[Prowlarr-compatible routes](/system/migration#the-prowlarr-compatible-api) under `/api/prowlarr`.

## Conventions used here

Response bodies are JSON unless stated otherwise. Nearly every native route answers with an
object carrying `success`, and failures carry `error` plus, on most routes, a `code`. A handful of
list routes return a bare array or an unwrapped object; where that is the case, the endpoint page
says so.

Placeholders in paths are written in square brackets the way SvelteKit does: `[id]`, `[taskId]`,
`[tmdbId]`. They are opaque strings unless a page says otherwise - library ids are UUIDs, TMDB ids
are integers.

Timestamps are ISO 8601 strings in UTC. Sizes are bytes. Progress is a percentage between 0 and
100.

## Getting a key before you start

Almost every route needs either a session cookie or an API key. The shortest path is:

1. Sign in to the web UI as an admin.
2. Open **Settings → Instance → General**.
3. Copy the **Main API Key**, or select **Generate API Keys** if none exists yet.

Then send it as `x-api-key` on every request. Full detail, including the difference between the
main key and the streaming key, is on [API authentication](/reference/api/authentication).

```bash
curl -s -H "x-api-key: $CINEPHAGE_KEY" \
  http://localhost:3000/api/library/movies | jq '.total'
```

## When a call fails

| Status | Usual cause |
|---|---|
| 401 | No credentials, an invalid key, or a streaming-scoped key used outside a playback route |
| 403 | Signed in as a viewer (non-admin) and the route is admin-only, or the account is banned |
| 404 | Unknown id, or the arr compatibility layer is switched off |
| 409 | The item already exists, or a search for it is already running |
| 422 | The grab was rejected: category mismatch, missing protocol, or a quality decision refused it |
| 429 | Rate limited; check `Retry-After` |
| 503 | Metadata provider not configured, or the app is still starting |

Every response carries `x-correlation-id`. Error and rejected responses also carry
`x-support-id`. Both appear in the logs, and either is what to quote when you ask for help in
[Getting help](/support/getting-help).

## Security headers

Page, API and error responses carry the full set below. Streaming routes and token-authentication failures carry the base subset without `Permissions-Policy`, and streaming routes add a sandbox CSP:

| Header | Value |
|---|---|
| `X-Frame-Options` | `SAMEORIGIN` |
| `X-Content-Type-Options` | `nosniff` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` (non-streaming responses) |
| `Content-Security-Policy` | `default-src 'self'` with no `unsafe-inline` in `script-src`; `/api/streaming/*` and other streaming responses get `default-src 'none'; sandbox` |

HSTS is sent unconditionally, which is safe because browsers ignore it over plain HTTP. The CSP
allows `https:` and `http:` images and media because library artwork and streaming segments can be
remote, but scripts are restricted to the app's own origin.

If an integration embeds Cinephage in an iframe on another host, `X-Frame-Options: SAMEORIGIN`
blocks it. That is deliberate; there is no setting to relax it.

## How these pages were written

Everything here was read out of the application source tree rather than from an older description
of the app. The method, so you can repeat it against your own checkout:

- Route lists come from `find src/routes/api -name '+server.ts'` and the exported method handlers in
  each file; the [API reference overview](/api) shows the current counts.
- Request bodies come from the Zod schemas in `src/lib/validation/schemas.ts`, which are what the
  routes actually parse.
- Response shapes come from the `Response.json(...)` calls in the handlers and the types they
  build.
- Environment variables come from `process.env` reads in `src/`, `server.js` and
  `docker-entrypoint.sh`, plus `.env.example`, with each default taken from the code that applies
  it.
- Rate limits come from `src/lib/server/rate-limit.ts` and the Better Auth configuration in
  `src/lib/server/auth/auth.ts`.

Where the code and an older doc disagreed, the code won. Two examples worth knowing, because they
are easy to get wrong from memory: the login endpoint is `/api/auth/sign-in/username` (not
`sign-in/credential`), and `GET /api/library/movies/[id]` takes the internal UUID, not a TMDB id.
