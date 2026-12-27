---
title: Architecture
description: "How a Cinephage process is built: SvelteKit routes, the server modules behind them, one SQLite handle, and the background services they share."
---

# Architecture

Cinephage is one Node process that serves a SvelteKit application, answers an HTTP API, and runs its own background work on the same event loop. There is no worker container, no message broker and no second process to keep alive. That single decision explains most of what follows.

## The process

The production entry point is `server.js`. It loads `.env`, raises the keep-alive timeout so reverse proxies do not see spurious 502s, sets a 10 MB request body limit, and then imports `build/index.js` from adapter-node. The server listens on `PORT`, which defaults to `3000`.

```text
one Node process
├── HTTP server (adapter-node, port 3000)
│   ├── SvelteKit pages      src/routes/**/+page.server.ts, +page.svelte
│   ├── HTTP API             src/routes/api/**/+server.ts
│   ├── arr-compat API       src/routes/api/radarr/**, src/routes/api/sonarr/**
│   └── SSE streams          src/lib/server/sse.ts
├── background services      src/lib/server/services/service-manager.ts
│   ├── schedulers           monitoring, library, EPG, Prowlarr/Jackett sync
│   ├── loops                download monitor, import service
│   └── on-demand pools      import/search/portal-scan workers, NNTP, extraction cache
└── one SQLite handle        src/lib/server/db/connection.ts
```

Runtime requirements are in `package.json`: Node `>=22.17.0`, SvelteKit with adapter-node, Svelte 5, Drizzle ORM over `better-sqlite3`. The published container image builds on a Debian slim Node base and ships the compiled `build/` output plus `server.js`; the source tree is not needed at runtime.

## Layers

| Layer | Location | Responsibility |
|---|---|---|
| Pages | `src/routes/**` | Server-rendered UI. `+page.server.ts` loads data, `+page.svelte` renders it, `+page.server.ts` actions mutate. |
| HTTP API | `src/routes/api/**/+server.ts` | JSON endpoints used by the UI and by external tools. Most call `requireAdmin(event)` before doing anything. |
| arr compatibility | `src/routes/api/radarr/api/v3/**`, `src/routes/api/sonarr/api/v3/**` | Radarr/Sonarr-shaped endpoints so existing tools can talk to Cinephage. |
| Domain services | `src/lib/server/*` | Singleton services holding the real logic: `QualityFilter`, `IndexerManager`, `GrabService`, `ImportService`, `MonitoringScheduler`. |
| Data access | `src/lib/server/db` | Drizzle schema (`schema.ts`), runtime DDL (`schema-sync.ts`), one shared connection. |
| Cross-cutting | `src/hooks.server.ts` | CSRF, locale, correlation IDs, authentication, authorisation, rate limiting, security headers. |

A page load is not required to go through a service. `src/routes/library/movies/+page.server.ts` builds its own Drizzle query against `movies`, `movie_files`, `root_folders`, `libraries` and `scoring_profiles` because the page needs a shaped list, not a domain operation. Services exist where logic is shared, stateful, or runs outside a request.

## Request lifecycle

`src/hooks.server.ts` composes four handlers with `sequence(originGuard, localeHandler, apiCompression, customHandler)`. In order:

1. **CSRF** - unsafe methods with a cross-site `Origin` are rejected unless the origin is trusted by the environment or is the External URL. A missing `Origin` means a non-browser client and is allowed through.
2. **Locale** - Paraglide resolves the request language and rewrites `%sveltekit.lang%` in the page chunk.
3. **Compression** - API responses are compressed when the client accepts it.
4. **Main handler** - assigns a correlation ID and a support ID, opens a request log context, and calls `ensureServicesInitialized()` so the first request of a cold start begins service startup.

The main handler then decides access. Health routes and `/login` are public. Before setup completes, everything redirects to `/setup`. After that, a request without a session is redirected to `/login`, or answered with a `401` JSON body if it is under `/api/`. API keys are accepted through `x-api-key`, and on arr-compat routes also as an `apikey` query parameter, because Seerr-style clients use the query form. Only full-access keys can bridge to their owner's session; streaming-scoped keys are confined to playback routes.

Two further gates sit here rather than in layouts: `/settings/**` and `/livetv/**` require the `admin` role, and non-admin sessions are restricted to a narrow API allowlist (read-only library, discover, calendar and search surfaces, plus a few self-scoped user actions such as own requests and preferences). A layout load is not an authorisation boundary in SvelteKit, so these checks live where a crafted `__data.json` request cannot skip them.

Responses get a correlation header, rate-limit headers on `/api/`, security headers, and cookie hardening. Streaming routes get a sandboxed content policy instead of the page policy.

## Server modules

Everything under `src/lib/server` is grouped by domain:

| Directory | Contains |
|---|---|
| `indexers/` | Definition loading, the search orchestrator, parser, protocol clients, rate limits, status tracking |
| `quality/` | Quality filter, release enrichment, TMDB matching, multi-quality buckets |
| `scoring/` | Format registry, matcher, scorer, built-in profiles |
| `filters/` | Decision and content pipelines, including the grab decision stages |
| `acquisition/` | Acquisition intents and reservations, media occupancy locks |
| `downloads/`, `downloadClients/` | Grab handlers, queue, client adapters, import pipeline, stalled-download rules |
| `monitoring/` | Scheduler, tasks, specifications, monitoring search |
| `tasks/`, `workers/` | Task registry, task settings and history, worker base classes and pools |
| `library/` | Scans, matching, naming, file organisation, library jobs |
| `subtitles/`, `streaming/`, `livetv/`, `music/` | Media-specific subsystems |
| `db/`, `auth/`, `logging/`, `settings/`, `services/` | Storage, identity, logs, configuration, service lifecycle |

## Database

There is exactly one SQLite connection per process. `src/lib/server/db/connection.ts` resolves the path in one order - `AUTH_DATABASE_URL`, then `DATABASE_URL`, then `DATA_DIR/cinephage.db` - opens it with `better-sqlite3`, and applies pragmas: WAL journal, `synchronous=NORMAL`, a 5 s busy timeout, `foreign_keys=ON`, a 32 MB page cache. It also chmods the database and its `-wal`/`-shm` companions to `0600`, because the file holds sessions and password hashes.

Types and runtime schema are two different files on purpose:

- `src/lib/server/db/schema.ts` declares the Drizzle tables. Queries are typed from it.
- `src/lib/server/db/schema-sync.ts` contains the DDL that actually runs. When the database is initialised - lazily, on the first HTTP request (see [Startup and shutdown](#startup-and-shutdown)) - it creates `schema_migrations`, backfills migration records for older databases, repairs column drift, runs every `CREATE TABLE IF NOT EXISTS`, applies pending migrations and then verifies integrity. `CURRENT_SCHEMA_VERSION` is `210`.

The tables are created by `schema-sync.ts` rather than by a separate migration tool, so a fresh database and an upgraded one take the same code path. Before applying pending migrations on an existing install, the app writes a pre-update database backup.

## Background work

Services implement a `BackgroundService` interface with `start()`, `stop()` and a status. `src/lib/server/services/initializer.ts` registers them and calls `startAll()`, which returns immediately; each service then initialises on its own. Among them:

- `MonitoringScheduler` - the task scheduler described in [Workers and tasks](/explanation/workers-and-tasks).
- `DownloadMonitorService` - polls download clients and moves queue items forward.
- `ImportService` - copies or links completed downloads into the library.
- `LibraryScheduler` plus `LibraryJobWorker` instances - scans and library jobs.
- `EpgScheduler`, `LiveTvAccountManager`, `StalkerPortalManager` - Live TV.
- `ProwlarrSyncScheduler`, `JackettSyncScheduler` - mirror indexers from upstream managers.
- `CaptchaSolver`, `NntpManager`, `ExtractionCacheManager`, `MediaBrowserNotifier`, `ReconciliationService`, `DebridPollService`, `CinephageApiService` - infrastructure.

Long operations that a browser is waiting on report progress over Server-Sent Events (`text/event-stream`), not WebSockets. The library scan status, job events and auto-search endpoints all use the shared helpers in `src/lib/server/sse.ts`.

## Startup and shutdown

Startup is lazy: the process starts listening without touching the database, and the first HTTP request calls `ensureServicesInitialized()` without waiting for it. That kicks off database initialisation (schema sync, then a VACUUM pass that is allowed to fail, then keyword blocklist defaults), seeds the default scoring profiles, and registers and starts the background services. Because `/api/health` is itself a request, the Docker healthcheck triggers this path; the route answers immediately and reports `"starting"` until `ServiceManager` has started the services. Nothing runs before the first request arrives.

Shutdown handles `SIGTERM` and `SIGINT`. It stops the import service, stops all registered services, checkpoints the WAL and closes the connection. If that takes longer than 30 seconds the process exits anyway, so a stuck service cannot block a container restart forever.

## Following one action end to end

Pressing Search on a movie detail page touches most of the layers in order. This is the actual path through the code:

1. The browser calls `GET /api/search` with the movie's TMDB ID and title.
2. `hooks.server.ts` resolves the session, checks the admin role, and applies the API rate limit.
3. The route builds `SearchCriteria`, resolves title variants through `AlternateTitleService`, and asks `IndexerManager` for an enhanced search.
4. `SearchOrchestrator` filters indexers, fans out with per-indexer timeouts, deduplicates, filters, parses and scores.
5. The response returns sorted releases with a score and a `parsed` block, plus per-indexer and rejection diagnostics.
6. The user picks one, and the UI posts to the grab endpoint, which calls `GrabService.grab()`.
7. `GrabService` runs `GrabDecisionPipeline`, reserves the target through `AcquisitionService` using the pipeline's decision, and hands the release to the protocol handler.
8. The handler adds the torrent, NZB or stream to the download client and writes a `download_queue` row.
9. `DownloadMonitorService` polls the client, updates the row, and hands completed downloads to `ImportService`.
10. `ImportService` moves or links the file into the library, records it in `movie_files`, and emits `file:imported`.
11. `MediaBrowserNotifier` queues a targeted library update so Jellyfin, Emby or Plex rescans that path.

Every step leaves a record: a log entry with the correlation ID, a queue row, a history row. When something does not happen, the first question is which of the eleven steps stopped.

## What this architecture does not have

- No separate worker process, so a long import and an API request share one event loop. `better-sqlite3` is synchronous, which is why individual queries are kept short and why heavy jobs yield between items.
- No message broker. Durable work is rows in SQLite (`library_jobs`, `download_queue`, `pending_releases`), claimed by in-process workers.
- No multi-instance support. Two containers against one database file would both run schedulers and both poll the same clients.
