---
title: Tasks and logs
description: How the Cinephage scheduler works, every task and interval, task states, and reading the logs.
---

# Tasks and logs

Two pages answer almost every "is it doing anything?" question: **Settings → Monitoring → Tasks**, which
owns the scheduler, and **Settings → Monitoring → Logs**, which shows what the process is actually
saying.

## How the scheduler works

One scheduler drives all automated work. It wakes every **30 seconds**, asks which tasks are due, and
runs them one at a time per task. A few properties follow from that design:

- **Last-run times are in the database.** A restart does not re-run everything, and a task that was due
  while the process was down runs at the next poll.
- **Nothing runs immediately when the scheduler starts.** There is a **5-minute grace period** by
  default (`MONITORING_STARTUP_GRACE_MINUTES`) before the first automated task fires, so a container
  restart loop does not hammer your indexers.
- **A task cannot run twice concurrently.** Starting one that is already running is refused with
  `Task '<id>' is already running`.
- **Intervals have a floor of 15 minutes** (0.25 hours) for every scheduled task, so no setting can ask
  for a tighter loop than that.

Scheduled tasks are the ones with an interval. Maintenance tasks are the ones you run by hand, and they
have no schedule at all (Library Scan is the exception, described below).

## Scheduled tasks

Intervals are editable per task on the Tasks page, within each task's minimum, except **History
Cleanup** and **Database Backup**, which are system tasks with fixed intervals.

| Task | id | Default interval | Minimum | What it does |
|---|---|---|---|---|
| Missing Content Search | `missing` | 24 h | 15 min | Searches for monitored movies and episodes without a file |
| Upgrade Search | `upgrade` | 168 h (weekly) | 15 min | Searches for better releases to replace existing files |
| New Episode Check | `newEpisode` | 1 h | 15 min | Searches for recently aired episodes of monitored series |
| Cutoff Unmet Search | `cutoffUnmet` | 24 h | 15 min | Searches for content below the quality profile cutoff |
| Release Feed Sync | `releaseFeedSync` | 15 min | 15 min | Checks the newest releases of the indexers for missing content and upgrades. Off until you turn it on, see [the release feed](/explanation/search-system#the-release-feed) |
| Pending Release Processing | `pendingRelease` | 15 min | 15 min | Releases held by a delay profile, once their delay passes |
| Smart List Refresh | `smartListRefresh` | 1 h | 15 min | Refreshes smart lists whose own interval is due |
| Missing Subtitles Search | `missingSubtitles` | 6 h | 15 min | Downloads subtitles for files missing a required language |
| Subtitle Upgrade Search | `subtitleUpgrade` | 24 h | 15 min | Replaces subtitles with better-scoring ones |
| Library Reconciliation | `library-reconcile` | 6 h | 1 h | Reconciles library ↔ root folder assignments, heals drift |
| Request Sweep | `request-sweep` | 1 h | 1 h | Expires stale pending requests, re-checks request availability |
| Match Streamed Music | `music-stream-match` | 24 h | 1 h | Remembers a provider upload per streamed track |
| Recycle Bin Cleanup | `recycle-bin-cleanup` | 24 h | 1 h | Deletes what was in the [recycle bin](/quality/file-management#folder-cleanup-and-the-recycle-bin) longer than its retention. Nothing while that is 0 |
| Watchlist Sync | `watchlist-sync` | 1 h | 1 h | Requests what users add to their linked [watchlists](/libraries/requests#watchlists) |
| Library Cleanup | `library-cleanup` | 24 h | 1 h | Announces and deletes what the [cleanup rules](/libraries/cleanup) match. Nothing until a rule is turned on |
| History Cleanup | `historyCleanup` | 24 h | 1 h (fixed) | Purges history older than the retention setting, and with it old import failures, rejected releases and renaming failures from **Reports** |
| Database Backup | `dbBackup` | 24 h | 1 h (fixed) | Writes a daily database backup |
| Metadata Refresh | `metadata-refresh` | 24 h | 24 h | Refreshes TMDB metadata for the whole library |
| Broadcast Times | `series-airtime-backfill` | 24 h | 1 h | Fetches air times and days from TheTVDB for series missing them, up to 200 series per run. Nothing without a TheTVDB key |

Turning a task off stops it running on schedule; it can still be started by hand.

## Maintenance tasks

These run when you press **Run Now**. The one exception is Library Scan, which additionally runs on its
own timer from the scan interval in **Settings → Library & Storage → Libraries**.

| Task | What it does |
|---|---|
| Library Scan | Walks root folders for media files |
| Update .strm URLs | Rewrites every `.strm` file with the current streaming base URL |
| Reprobe .strm Media Info | Re-extracts media info for `.strm` files |
| Regenerate Sidecar Files | Rewrites `.nfo` and artwork, overwriting existing files |
| Fix Media File Permissions | Repairs files left `0700`/`0600` by a restrictive umask |
| Original Language Backfill | Fills missing original-language values from TMDB; safe to re-run |
| Release Events Backfill | Populates per-region release events for movies that have none; resumable |
| Rotate Credential Encryption | Re-encrypts stored credentials under the current master key |

The backfill tasks only look at titles that still lack the data, so cancelling mid-way is safe and the
next run goes on with the others. Run them after a large import or after migrating from another app.

## Task states

| State | Meaning |
|---|---|
| running | Started and not finished. Only one run per task at a time |
| completed | Finished; results count what it processed and grabbed |
| failed | Ended with an error; the message is stored with the run |
| cancelled | Stopped by **Cancel** |

Two details explain most confusing states:

- When the process restarts while a task is running, the row is rewritten as **failed** with
  "Server restarted while task was running". A `failed` entry with that message is not a bug in the
  task; it is the restart.
- A cancelled task stops at its next checkpoint, so files already imported stay imported. Cancelling is
  not a rollback.

The Tasks page keeps the last five runs per task, expandable, and offers **Run now** and **Cancel** on
each row. The interactive tasks report progress as they go: a search task shows processed and grabbed
counts, a batch task shows `updated/total files`.

## When a task looks stuck

Work down this list; each item is a real state the code produces.

1. **Is it actually running?** A task with no `running` marker and no new history entry has not been
   picked up. Check the scheduler is alive: any log line from the monitoring domain in the last few
   minutes proves polling is happening.
2. **Did it start inside the grace period?** Nothing runs for five minutes after the scheduler starts.
   If you restarted the container to "kick" the task, you pushed it further away.
3. **Is another run of the same task blocking it?** The second start is refused outright, and the UI
   shows "Failed to start task". Cancel the running one first.
4. **Is it waiting on a network call?** Search, metadata and subtitle tasks block on indexers and
   providers. The Logs page with the domain filter set to `Indexers`, `Monitoring` or `Subtitles` shows
   the request and its failure.
5. **Is the database locked?** `busy_timeout` is 5 seconds; a long-running write from an import or a scan
   can make another task fail fast. Look for `SQLITE_BUSY` in `System` logs.
6. **Was the process restarted mid-run?** Then the run is already `failed` with the restart message and
   the task will run again on schedule.
7. **Is the task disabled?** A disabled task is skipped silently by the scheduler - it produces no error
   because it never ran.

If a task keeps failing with the same message, **Settings → Monitoring → Report a Bug** assembles
diagnostics and log excerpts for an issue, and **Reports** shows structured failures for imports and
grabs.

## Logs

The Logs page is a live stream, seeded with recent history.

| Control | Behaviour |
|---|---|
| Search | Matches message, source, path and payload; also scopes to a correlation ID |
| Domain | Narrows to one subsystem: Auth, Client, Downloads, HTTP, Imports, Indexers, Live TV, Monitoring, Scans, Streams, Subtitles, System |
| Level pills | Toggle `debug`, `info`, `warn`, `error` |
| Time | Quick ranges 1 h, 6 h, 24 h, 7 d, or a custom range |
| Download | Exports the filtered history as `cinephage-logs-history.jsonl` |

Click any entry to expand its structured details - request path, status, correlation ID, support ID, and
the fields the logger attached. Every response carries `x-correlation-id`; error responses produced by
the request pipeline also carry `x-support-id`, and the error page shows the same support ID. Either
value makes a user-reported failure findable: paste it into the search box.

### Retention and level

Two settings in the retention menu at the top of the page control what is kept on disk in `data/logs/`:

| Setting | Default | Range |
|---|---|---|
| Log Retention | 7 days | 1–90 days |
| Minimum Level Captured | info | debug, info, warn, error |

Setting the minimum level to `debug` is the standard way to diagnose a stubborn problem; it multiplies
log volume, so put it back afterwards. Nothing is truncated by the viewer - the download gives you the
same rows the filters matched.

### Reading a log line

```text
2026-12-05T18:22:41.118Z WARN  [ImportService] Import failed for queue item 41
  {"logDomain":"imports","failureStage":"path_resolution","failureReason":"path_unavailable",
   "path":"/downloads/Movie.2024.1080p","correlationId":"0f3c…","supportId":"a91b…"}
```

The domain tells you which filter to use next, `failureStage`/`failureReason` are the same enums the
Reports page groups by, and the correlation ID ties the line to the HTTP request that caused it. See
[Troubleshooting](/system/troubleshooting) for what each stage means.

## Worker-level detail

Some work is not a task but a worker: streams, imports, scans, searches, portal scans and channel
syncs. Workers have their own concurrency limits, their own log domains, and an in-memory log buffer of
1,000 entries each. Their limits are environment variables, covered in
[Performance](/system/performance); the lifecycle is described in
[Workers and tasks](/explanation/workers-and-tasks).
