---
title: Workers and tasks
description: The two scheduling layers in Cinephage, every task that ships, their default intervals, and how concurrency is bounded.
---

# Workers and tasks

Cinephage has two different mechanisms that both look like "background jobs" from the UI, and confusing them makes the Tasks page hard to read:

- **Tasks** are scheduled or manual units of work with a row in `task_history`, an interval, an enable toggle and an HTTP endpoint that runs them. They are coordinated by `MonitoringScheduler` from a single registry.
- **Workers** are in-process trackers for long-running operations such as an import or a portal scan. They are spawned through `WorkerManager`, which enforces a per-type concurrency cap.

Tasks decide *when* something runs. Workers bound *how much* runs at once.

## The task registry

`src/lib/server/tasks/UnifiedTaskRegistry.ts` is the single list. Every entry declares an id, a name, a description, a category, the endpoint that runs it, and for scheduled tasks an interval key, a default interval and a minimum interval.

### Scheduled tasks

| Id | Name | Default interval | Editable |
|---|---|---|---|
| `missing` | Missing Content Search | 24 h | yes |
| `upgrade` | Upgrade Search | 168 h (weekly) | yes |
| `newEpisode` | New Episode Check | 1 h | yes |
| `cutoffUnmet` | Cutoff Unmet Search | 24 h | yes |
| `releaseFeedSync` | Release Feed Sync | 15 min | yes |
| `pendingRelease` | Pending Release Processing | 15 min | yes |
| `smartListRefresh` | Smart List Refresh | 1 h | yes |
| `missingSubtitles` | Missing Subtitles Search | 6 h | yes |
| `subtitleUpgrade` | Subtitle Upgrade Search | 24 h | yes |
| `library-reconcile` | Library Reconciliation | 6 h | yes |
| `request-sweep` | Request Sweep | 1 h | yes |
| `music-stream-match` | Match Streamed Music | 24 h | yes |
| `recycle-bin-cleanup` | Recycle Bin Cleanup | 24 h | yes |
| `watchlist-sync` | Watchlist Sync | 1 h | yes |
| `library-cleanup` | Library Cleanup | 24 h | yes |
| `historyCleanup` | History Cleanup | 24 h | no |
| `dbBackup` | Database Backup | 24 h | no |
| `metadata-refresh` | Metadata Refresh | 24 h | yes (floor of 24 h) |
| `series-airtime-backfill` | Broadcast Times | 24 h | yes |

The two intervals that cannot be edited, and the one with a floor, have a reason: a full metadata refresh fetches TMDB data per episode across the whole library, so 24 hours is a floor rather than a suggestion; history cleanup and database backup are cheap and safe at a fixed cadence.

`smartListRefresh` runs hourly but does not refresh every list hourly. Each smart list carries its own `refresh_interval_hours` and the task checks which ones are due.

`releaseFeedSync` starts disabled. Every run sends at least one request to each indexer it asks, which an account with a daily request limit has to be able to afford. [The release feed](/explanation/search-system#the-release-feed) describes what a run does.

### Maintenance tasks

Manual tasks have no interval and no enable state. They appear on the same page and run when you press the button, or when you `POST` their endpoint.

| Id | Name |
|---|---|
| `library-scan` | Library Scan |
| `update-strm-urls` | Update .strm URLs |
| `reprobe-strm-media-info` | Reprobe .strm Media Info |
| `regenerate-sidecars` | Regenerate Sidecar Files |
| `fix-media-permissions` | Fix Media File Permissions |
| `original-language-backfill` | Original Language Backfill |
| `release-event-backfill` | Release Events Backfill |
| `rotate-credentials` | Rotate Credential Encryption |

The backfill tasks only look at titles that still lack the data, so cancelling one is safe: the next run goes on with the others. Release Events Backfill and Broadcast Times take a limited number of titles per run, in random order, so that titles without any data to find do not keep the others out.

## How scheduling works

`MonitoringScheduler` follows the Sonarr pattern rather than cron:

1. On start it loads last-run times from `task_settings`, falling back to the legacy `last_run_<task>` keys in `monitoring_settings`.
2. It starts one timer that fires every 30 seconds.
3. On each tick, a task runs when it is enabled, not already running, and `now - lastRun >= interval`.
4. The scheduler clamps any interval to a minimum of 15 minutes (0.25 h); the settings API additionally enforces each task's own declared floor from the registry - 1 h for `library-reconcile`, `request-sweep`, `music-stream-match`, `historyCleanup` and `dbBackup`, and 24 h for `metadata-refresh`.
5. After a run, both `task_settings` and the legacy key are updated, so a restart does not re-run everything.

There is no cron expression to get wrong and no missed-run queue. A task that should have run while the app was down runs on the first tick after the startup grace period.

### Startup grace

No automated task runs for five minutes after start, so a restart does not immediately hammer indexers while the library and clients are still settling. Override with `MONITORING_STARTUP_GRACE_MINUTES`; `0` disables the wait.

### Single flight and cancellation

`MonitoringScheduler` keeps a `runningTasks` set and marks a task as running before it starts, so a slow run and the next poll cannot overlap. `TaskHistoryService` enforces the same rule across manual and automatic runs: asking for a task that is already running returns "Task is already running" rather than starting a second copy.

Every run gets a `TaskExecutionContext` with an `AbortSignal`. Tasks call `ctx.checkCancelled()` at boundaries and iterate items through `ctx.iterate()`, so cancelling a long scan takes effect between items rather than at the end. A cancelled run is recorded as cancelled, not failed.

### History and notifications

Each run writes a row to `task_history` with status, results JSON, errors and timestamps. Monitoring tasks additionally write one `monitoring_history` row per item, including skipped items with their skip reason - without those rows, a movie skipped by a cooldown or an availability gate would look like it was never searched.

A task that throws publishes a `taskFailed` event, which surfaces in the notification feed the same way an arr app's health warning would.

## The worker layer

`WorkerManager` is a registry of `TaskWorker` instances. It exists to bound concurrency and to give the UI something to show while a long operation runs.

Seven types are defined, with these defaults:

| Type | Default | Environment override |
|---|---|---|
| `stream` | 10 | `WORKER_MAX_STREAMS` |
| `import` | 5 | `WORKER_MAX_IMPORTS` |
| `scan` | 2 | `WORKER_MAX_SCANS` |
| `monitoring` | 5 | `WORKER_MAX_MONITORING` |
| `search` | 3 | `WORKER_MAX_SEARCH` |
| `portal-scan` | 2 | `WORKER_MAX_PORTAL_SCANS` |
| `channel-sync` | 3 | `WORKER_MAX_CHANNEL_SYNCS` |

Two further settings apply to all types:

- `WORKER_CLEANUP_MS` (default `1800000`, 30 minutes) - how long a completed worker stays in the registry. `0` keeps them forever.
- `WORKER_MAX_LOGS` (default `1000`) - log lines retained per worker in memory.

Exceeding a cap throws `ConcurrencyLimitError` instead of silently queueing. A caller that hits it is expected to surface "wait for existing workers to complete", and the UI does.

### What actually spawns workers

The worker classes are not all used equally, and it is worth knowing which have live call sites in this version:

| Worker | Spawned by |
|---|---|
| `ImportWorker` | `ImportService`, to track one import from start to finish |
| `SearchWorker` | `LibraryAddService`, when a newly added item searches immediately |
| Library scan jobs | No `WorkerManager` worker - `LibraryJobService` queues `scan_root_folder` / `scan_all_root_folders` rows in `library_jobs`, and `LibraryJobWorker` claims them |
| `PortalScanWorker` | `PortalScannerService`, for Stalker portal scanning |

`StreamWorker` and `ChannelSyncWorker` exist as classes and as configuration entries but have no call sites in this version. They cost nothing when unused; the caps are still read at startup.

## Library jobs

Library work has its own small pool, separate from `WorkerManager`. `LibraryJobWorker` claims rows from `library_jobs` - an atomic select-plus-guarded-update, so two loops cannot take the same job - runs them, and writes the result back. A worker with `jobTypes` set only claims those types.

The default registration is one general worker plus three `manual_import` workers, because bulk imports queue up and do not touch the disk scanner, so they can run alongside scans without racing them.

When idle the loop waits one second; after an unexpected error it waits five. Nothing polls the database hot.

## Other loops

Not everything is a task. These run on their own timers:

| Loop | Cadence | Notes |
|---|---|---|
| Download monitor | 5 s while downloads are active, 30 s idle | `DOWNLOAD_MONITOR_POLL_ACTIVE_MS`, `DOWNLOAD_MONITOR_POLL_IDLE_MS` |
| EPG scheduler | 60 s poll | Sync interval per account, default 6 h; cleanup hourly |
| Prowlarr sync | 30 s poll | Per-connection `syncIntervalHours` |
| Jackett sync | 30 s poll | Per-connection `syncIntervalHours` |
| Debrid poll | 15 s poll | Polls submitted debrid items and hands off to import exactly once |
| Request availability projector | event-driven | Flips active requests to fulfilled when media appears |

## Reading the Tasks page

Settings → Monitoring → Tasks lists every task with its last run, next run, interval and a run button. That page reads `task_history` and `task_settings`; it does not show worker state.

For a task that ran and did nothing, the useful data is one level down:

- **Monitoring tasks** - open the item's history. `releasesFound` and the recorded `errorMessage` (which includes a rejection breakdown such as `2 rejected (1 x not_upgrade, 1 x below_minimum)`) tell you whether the search was empty or every candidate was refused.
- **Library tasks** - the job row and its items carry the per-file outcome.
- **Anything else** - Settings → Monitoring → Logs, filtered by the task's log domain (`monitoring`, `scans`, `imports`, `indexers`, `livetv`, `streams`).

## Tuning

- Raise an interval rather than disabling a task. A disabled missing-search task is the most common reason a monitored movie never downloads.
- Lower `WORKER_MAX_IMPORTS` on spinning disks or slow storage; the default of 5 assumes a queue that benefits from parallelism.
- Leave `WORKER_MAX_STREAMS` alone unless you are limited by bandwidth; each stream worker is a proxy session, not a process.
- Do not reduce the 30-second scheduler poll. It is a due-check, not a search.
