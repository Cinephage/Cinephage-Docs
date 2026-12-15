---
title: Design decisions
description: "The trade-offs visible in the Cinephage source: one SQLite file, one process, the database as a queue, kind-specific tables and arr compatibility."
---

# Design decisions

Every architecture is a set of bets about where complexity belongs. These are the ones this codebase makes visibly, what they buy, and where they cost you.

## One SQLite file

**The decision:** the entire application state lives in one SQLite database, opened through `better-sqlite3` and queried through Drizzle.

The evidence is in `src/lib/server/db/connection.ts`. One connection is created lazily and shared by Drizzle and the auth layer, because they used to open separate connections with different pragmas and could silently split into two databases when `AUTH_DATABASE_URL` and `DATA_DIR` disagreed. The pragmas are chosen for a single-writer workload: WAL journalling, `synchronous=NORMAL`, a 5 s busy timeout, a 32 MB page cache, foreign keys on. The file and its WAL companions are chmodded to `0600` on every open.

**What it buys**

- No database server to run, expose or back up separately. A backup is a file copy, which is why `DbBackupService` can take a pre-update snapshot before migrations run.
- Transactions are cheap and synchronous, which is what makes the atomic claim patterns elsewhere in the code possible without extra machinery.
- The whole app is one directory (`DATA_DIR`, default `./data`) you can move between hosts.

**What it costs**

- One writer. Concurrent writes serialise; a long transaction blocks every other write for up to the busy timeout.
- `better-sqlite3` is synchronous, so a slow query blocks the event loop for everyone, including HTTP requests. The code compensates by keeping statements short and by yielding between items in long jobs, not by threading.
- No horizontal scaling. Two instances against one file would both run schedulers.
- Maintenance is real: the database initialisation path (run by the first HTTP request, not at process boot) runs an incremental vacuum every time and a one-time full `VACUUM` to switch `auto_vacuum` mode. That `VACUUM` is deliberately wrapped in a try/catch, because on a constrained host it can fail and previously left the app unstartable.

**When it hurts:** large libraries during a full metadata refresh, or a host with slow storage. Both show up as request latency, not as database errors.

## One process, one container

**The decision:** the web server, the API, the schedulers and the workers all run in one Node process. `docker-compose.yaml` defines exactly one service.

`server.js` starts adapter-node's server and nothing else. Background services are registered with `ServiceManager` and started in-process by `initializer.ts`. Worker concurrency is capped by counters in `WorkerManager`, not by a pool of processes. Shutdown is a single handler that stops services, checkpoints the WAL and closes the connection.

**What it buys**

- No IPC, no shared cache invalidation, no serialisation boundary. A scheduler can call the same singleton the request path uses.
- Deployment is one image and one volume. There is no "did you start the worker?" class of misconfiguration.
- Resource limits are one container's limits, which is what most self-hosters actually want to reason about.

**What it costs**

- A long import competes with page loads for the same event loop.
- A crash takes the scheduler with it. Recovery depends on state being in the database, not in memory — which is why queue rows, pending releases, acquisition intents and library jobs are all persisted.
- You cannot scale the API separately from the workers, and you cannot run a second copy for redundancy.

## The database is the queue

**The decision:** durable work is a row, not a message. There is no Redis, no RabbitMQ, no job server.

| Work | Table | Claim mechanism |
|---|---|---|
| Library scans, imports, matches | `library_jobs`, `library_job_items` | atomic select plus guarded update in `claimNextJob()` |
| Downloads in flight | `download_queue` | unique hash handling and status transitions |
| Delayed grabs | `pending_releases` | `process_at` timestamp, swept by a task |
| Acquisition exclusivity | `acquisition_intents`, `acquisition_reservations` | partial unique indexes on target keys |
| Task runs | `task_history` | single-flight set in `TaskHistoryService` |
| Removed downloads | `download_queue_tombstones` | suppression window so a removed item is not re-added |

`LibraryJobWorker` is explicit about why: the claim runs as one synchronous select-and-update, so two worker loops cannot take the same job. `AcquisitionService` goes further and enforces slot exclusivity in SQL rather than with an in-process lock, so it holds across restarts, concurrent tasks and every entry point.

**What it buys**

- Restart safety without a broker. A crash leaves rows in `queued` or `running`, and recovery is a query.
- Everything is inspectable with `sqlite3` and visible in the UI, because it is the same data the UI reads.
- Exclusivity is a database constraint, not a convention that one code path can forget.

**What it costs**

- Latency is poll-based. The library job loop waits a second when idle; the scheduler ticks every 30 seconds. Nothing is pushed the instant work appears.
- Polling has to be cheap, so claims and their indexes are written carefully.
- A stuck `running` row needs a recovery path. The code has one for imports (`import_operations`) and for queue items, but it is per-subsystem, not a general lease framework.

## Kind-specific tables with a shared spine

**The decision:** movies, series and music each get their own tables, and a `media_items` row exists only for kinds that have no tree of their own.

The schema comment on `media_items` is the clearest statement of the trade-off in the codebase: albums are its first client, and cross-cutting tables (`download_queue`, `requests`, monitoring) reach an album through `media_item_id` "instead of growing another nullable FK pair per kind". Movies and series keep their own trees. `kind` is deliberately unconstrained, with the note that adding a value "must not be a table rebuild (that is the trap the five `media_type` CHECKs already set)".

**What it buys**

- Real foreign keys and real column types per kind. `episodes` can require `season_id`; `albums` can key on a MusicBrainz ID; neither pays for the other's columns.
- Queries for one kind stay simple and indexed, which matters when a library page reads tens of thousands of rows.
- New kinds do not require migrating existing tables.

**What it costs**

- Cross-kind features become unions or joins. "Search everything" is not one query.
- Two conventions coexist: `movieId`/`seriesId` columns and a `mediaItemId` spine. Every new cross-cutting table has to decide which to use.
- The comment admits the end state: movies and series are meant to be backfilled onto the spine eventually. That has not happened, so the mixed model is the current one.

## An embedded browser instead of a proxy container

**The decision:** Cloudflare and DDoS-Guard challenges are solved by a headless browser inside the app, not by an external FlareSolverr.

`CaptchaSolver` drives Camoucat (the project was renamed from Camoufox), a hardened Firefox build, and the app provisions and updates it in the background once services start; the `CAMOUFOX_*` environment variable names stay for compatibility. Session cookies are persisted per indexer in `indexer_status`, so a solved challenge is reused rather than re-solved.

**What it buys**

- One less container and one less integration to configure. There is no solver URL to point at.
- Cookies can be stored and reused per indexer, which a stateless solver proxy cannot do as naturally.

**What it costs**

- Memory. Each browser is a full Firefox process; the app hard-caps concurrency (`CAPTCHA_MAX_BROWSERS`, default 2, minimum 1) and `docker-compose.yaml` raises `shm_size` to 256 MB because the default 64 MB crashes it. Proxmox LXC hosts may need the same change at the host level.
- A cold solve is slow, which is why search timeouts are generous and why timeouts are not counted as indexer failures.

This is a case where the trade-off is clearly stated in the config, not hidden: the environment file tells you to lower the cap on a memory-constrained host.

## YAML indexer definitions

**The decision:** indexers are data, not code. `IndexerManager` describes itself as a "YAML-only architecture".

Definitions live under `data/indexers/definitions` (overridable with `INDEXER_DEFINITIONS_PATH`), declare their capabilities, categories, request templates and response mappings, and are loaded at runtime. Prowlarr and Jackett are not special-cased integrations but sources whose indexers are mirrored into the same `indexers` table, with `upstream_enabled` and `orphaned` tracking when they disappear upstream.

**What it buys**

- A new tracker is a file, not a release. Users can add or fix one without waiting for a build.
- Capabilities are declarative, so the search layer can decide whether an indexer supports ID search, which episode formats it understands, and which categories it covers, before making a request.
- The same mechanism covers an internal indexer: `cinephage-stream` is a definition whose query executor reads the local database.

**What it costs**

- A bad definition looks like an application bug. Most "indexer returns nothing" reports are a definition or a category mismatch, which is why the search response reports per-indexer rejections.
- Behaviour varies by definition, so tests have to cover individual ones rather than one generic path.
- The capability declaration has to be maintained alongside the site, and a wrong capability silently excludes an indexer from a search type.

## Additive scoring, not quality tiers

**The decision:** a release's quality is the sum of independent format scores, with no cap and no fixed ladder of quality names.

`src/lib/server/scoring/profiles.ts` states the philosophy at the top: "Clean Additive Scoring (0-1000+ scale, no cap)" and "NO combo formats — resolution and source are scored SEPARATELY". A 1080p WEB-DL and a 1080p BluRay differ by the source points alone; a release is never forced into a single named bucket.

**What it buys**

- Any dimension can be tuned without disturbing the others. Custom formats compose into the same sum, so "prefer this group" and "avoid this codec" do not need new tiers.
- A release that is excellent in one dimension and poor in another gets a proportional score rather than being sorted into a coarse bucket.

**What it costs**

- The numbers are large and only meaningful relative to each other. A profile's `minScore` of `300` says nothing without knowing the format table.
- Scores from two different profiles are not comparable, which is why indexer allowlists and protocol rules live on the profile rather than globally.
- Cutoffs stopped being meaningful. A fixed threshold on an unbounded sum was arbitrary, so hard cutoffs were removed and `minScoreIncrement` took over the job of preventing churn. That is a smaller mechanism doing a bigger job, and it is the behaviour most likely to surprise someone arriving from Radarr.

## An arr-compatible API surface

**The decision:** Cinephage answers Radarr and Sonarr-shaped requests under `/api/radarr/api/v3/**` and `/api/sonarr/api/v3/**`, in addition to its own API.

The routes mirror the arr resources — `movie`, `series`, `queue`, `history`, `release`, `command`, `qualityprofile`, `system/status`, `rootfolder`, `manualimport` — so an existing tool can be pointed at Cinephage. Compatibility extends to authentication details: `apikey` is accepted as a query parameter on those routes only, because Seerr-style clients send it that way, and `/api/radarr/ping` is unauthenticated like the real thing.

**What it buys**

- Existing ecosystem tools (request managers, dashboards, automation) work without a Cinephage-specific connector.
- The mapping forces the internal model to be explicit: every arr field has to be answered from a real column or computed, which is a useful pressure on the schema.

**What it costs**

- Two API shapes to keep consistent as the app changes. A change to queue semantics has to be reflected in both.
- Credentials in a query string are a real risk, which is why the exception is scoped to those routes and not the general API.
- Some arr concepts do not map cleanly (`qualityprofile`, `releaseprofile`), so the compatible surface is necessarily approximate.

## What the decisions add up to

| Decision | Buys | Costs | Hurts most when |
|---|---|---|---|
| SQLite, one file | Zero-ops storage, cheap transactions, trivial backup | One writer, synchronous queries, no HA | Large libraries, slow disks |
| One process, one container | No IPC, simple deployment | Shared event loop, no partial scaling | Heavy imports during interactive use |
| Database as queue | Restart safety, inspectable work, SQL-enforced exclusivity | Poll latency, per-subsystem recovery | Very high grab rates |
| Kind tables plus spine | Real constraints, indexed queries | Cross-kind joins, two conventions | Cross-media features |
| Embedded browser | One less container, cookie reuse | Memory, shm requirements | Small hosts, many challenged indexers |
| YAML definitions | New sites without a build | Definition bugs look like app bugs | Niche trackers |
| Additive scoring | Tunable, composable | Unintuitive numbers, no natural cutoff | Migrating from tier-based apps |
| arr-compatible API | Existing tools work | Two surfaces, approximate mapping | When arr semantics diverge |
