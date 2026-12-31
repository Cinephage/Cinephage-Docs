---
title: Performance
description: The knobs that actually change Cinephage's speed and disk load, with their real defaults.
---

# Performance

Cinephage is a single Node process over a single SQLite file. Most of its wall-clock time goes into
three things: probing media files, waiting on other servers, and writing to disk. There is no magic
setting that makes a scan of 40,000 files instant; there are a handful of limits that decide how much
work happens at once.

## Where time actually goes

In rough order of cost on a real library:

| Work | Cost driver | Limit |
|---|---|---|
| First library scan | One `ffprobe` per file, serial by default | `FFPROBE_CONCURRENCY` (1) |
| Subtitle sync / embedded track extraction | Reads the whole video file | `SUBTITLE_MAX_VIDEO_READS` (1) |
| Metadata refresh | One TMDB request per movie or series | Task interval, not concurrency |
| Search tasks | One request per indexer per item | Task interval, `WORKER_MAX_SEARCH` |
| Imports | Copy or move of each file; hardlink is free | `WORKER_MAX_IMPORTS` (5) |
| Streaming playback | Proxying segments (RAR-only releases are rejected) | `WORKER_MAX_STREAMS` (10) |
| Captcha solving | A full headless Firefox per solve | `CAPTCHA_MAX_BROWSERS` (2) |
| EPG sync | One download and parse per portal | `WORKER_MAX_CHANNEL_SYNCS` (3) |

If the app feels slow, identify which row you are waiting on before changing a limit. Raising imports
does nothing for a scan, and raising scans does nothing for a stalled download.

## Worker concurrency

Seven pools run background work. Each has a maximum number of concurrent workers, read once at startup
from the environment.

| Variable | Default | Pool |
|---|---|---|
| `WORKER_MAX_STREAMS` | 10 | HLS/usenet stream proxying |
| `WORKER_MAX_IMPORTS` | 5 | Moving and copying downloaded files |
| `WORKER_MAX_SCANS` | 2 | Library folder scanning |
| `WORKER_MAX_MONITORING` | 5 | Automated search tasks |
| `WORKER_MAX_SEARCH` | 3 | Indexer searches |
| `WORKER_MAX_PORTAL_SCANS` | 2 | Live TV portal scans |
| `WORKER_MAX_CHANNEL_SYNCS` | 3 | Live TV channel sync |
| `WORKER_CLEANUP_MS` | 1800000 | How long a finished worker is kept in memory (30 min) |
| `WORKER_MAX_LOGS` | 1000 | Log lines buffered per worker |

Exceeding a limit does not queue: the spawn throws a concurrency error at the call site. That is why a
pool set too low can look like work silently not happening - the log line to look for is a
`ConcurrencyLimitError` naming the pool and the limit.

:::note
`WORKER_MAX_SUBTITLE_SEARCH` appears in `.env.example` but nothing in the source reads it. Subtitle
searches run on the search pool. Setting it has no effect.
:::

A value of `0` is documented in the code as "unlimited", and the worker manager does treat `0` that way -
but the environment parser falls back to the default when the parsed number is falsy, so `0` in `.env`
gives you the default, not unlimited. Leave these at defaults unless you have measured a reason.

## Media probing

`ffprobe` is what reads duration, codecs, languages and embedded subtitle tracks. It is a separate
process per file and it is the slowest part of a scan.

```ini
# How many ffprobe processes may run at once. Default 1.
FFPROBE_CONCURRENCY=1
# Path to the binary, when it is not on PATH.
FFPROBE_PATH=/usr/bin/ffprobe
```

The default of 1 is deliberate: it suits spinning disks and small hosts, and it keeps a scan from
saturating CPU while playback is happening. On SSD/NVMe storage with spare cores, 2–4 is a reasonable
increase. Above the number of physical cores there is no gain, because each probe is mostly process
start-up and I/O.

The scan itself runs **one root folder at a time**; a second scan request while one is in progress is
skipped with a debug log rather than queued. Large `IN (...)` queries are chunked at 500 rows, which is
a SQLite parameter limit workaround, not a tunable.

Files that `ffprobe` cannot read are not imported. A file that is still being written, or is a fragment
adopted by mistake, fails at the probe and the import is marked failed - that is intentional, and it is
the reason a "finished" download with a partial file does not land in the library.

## Subtitle work

```ini
# Whole-video reads at once: extracting an embedded track, or decoding audio for sync. Default 1.
SUBTITLE_MAX_VIDEO_READS=1
```

Both operations read every byte of the file. One at a time is right for a single disk; raise it only on
storage that handles parallel reads well, and only if you are not also streaming from the same disk.

## Captcha browsers

Each solve is a full headless Firefox process, 300 MB to 1 GB resident. Concurrency is hard-capped:

```ini
CAPTCHA_MAX_BROWSERS=2          # default 2, minimum 1
CAPTCHA_BROWSER_MAX_AGE_MS=120000
```

Lower `CAPTCHA_MAX_BROWSERS` to 1 on a small LXC or a Raspberry Pi. Each browser also needs shared
memory; the compose file sets `shm_size: 256m`, and containers that leave the default 64 MB crash the
browser instead of solving anything. On Proxmox, `/dev/shm` inside the container may need the same
treatment.

The solver caches solved cookies per domain for an hour by default (configurable 30 minutes to 24 hours
on the Captcha settings page). For a tracker you hit constantly, a longer cache is the single biggest
saving, because it removes the browser from the path entirely.

## Streaming

These matter for playback start time and for how hard the app leans on the source:

| Variable | Default | Effect |
|---|---|---|
| `PROXY_FETCH_TIMEOUT_MS` | 30000 | Give up on a segment fetch after 30 s |
| `PROXY_SEGMENT_MAX_SIZE` | 52428800 | Refuse segments above 50 MB |
| `PROXY_MAX_RETRIES` | 2 | Retries on 5xx before failing the segment |
| `DEFAULT_PROXY_REFERER` | empty | Referer for the legacy URL-based proxy only; empty is the safe default |
| `STREAMING_API_KEY_RATE_LIMIT_MAX` | 10000 | Requests per hour per streaming key |
| `STREAMING_API_KEY_RATE_LIMIT_WINDOW_MS` | 3600000 | Window for the above |

:::note
`.env.example` also lists `PROVIDER_MAX_FAILURES`, `PROVIDER_CIRCUIT_HALF_OPEN_MS`,
`PROVIDER_CIRCUIT_RESET_MS`, `PROVIDER_CACHE_TTL_MS` and `PROVIDER_PARALLEL_COUNT`. Nothing in the
source reads them; they are leftovers from an earlier provider-selection design. Setting them
changes nothing.
:::

The extraction cache directory and its cleanup service exist, with retention fixed at 48 hours - the
selector on **Settings → Library → File Management → Extraction Cache** is disabled and the page says custom configuration
is coming. In this build the streaming path rejects RAR-only releases and its extracted-file lookup is
a stub that always returns null, so nothing is served from the cache; the **Settings → Library → File Management → Extraction Cache** extraction-cache card shows empty counts. Budget disk only for what the cache cleanup sees
left behind.

## Polling

Two loops poll constantly, and they are the source of most steady-state load:

| Loop | Default | Variable |
|---|---|---|
| Download monitor, active queue | 5 s | `DOWNLOAD_MONITOR_POLL_ACTIVE_MS` |
| Download monitor, idle queue | 30 s | `DOWNLOAD_MONITOR_POLL_IDLE_MS` |
| Monitoring scheduler | 30 s | not configurable |

Each poll is one API call per configured download client. With five clients and an active queue, that is
roughly one request per second across the clients, which is fine, but it is also why a misconfigured client
shows up as constant log noise rather than one error.

## The scheduler's contribution

Search tasks are the only thing in Cinephage that generates outbound requests on a timer, so their
intervals are effectively a rate limit on your indexers.

- The scheduler polls every 30 seconds and runs tasks one at a time per task.
- Nothing runs for the first 5 minutes after startup (`MONITORING_STARTUP_GRACE_MINUTES`).
- Minimum interval is 15 minutes.
- `newEpisode` defaults to hourly, `pendingRelease` to every 15 minutes, `missing` and `cutoffUnmet` to
  daily, `upgrade` to weekly. Those defaults are already conservative; making them tighter is the most
  common cause of an indexer temporarily banning an account.

Live TV has its own startup grace for EPG work (`EPG_STARTUP_GRACE_MS`, 30 seconds).

## SQLite

The application opens one connection, shared by the data layer and the auth layer, with these pragmas:

| Pragma | Value | Why |
|---|---|---|
| `journal_mode` | WAL | Readers do not block the writer during EPG sync or imports |
| `synchronous` | NORMAL | Correct with WAL; a power cut can lose the last transaction, not the database |
| `busy_timeout` | 5000 | A competing write waits up to 5 s before failing |
| `wal_autocheckpoint` | 4000 | Pages before an automatic checkpoint |
| `temp_store` | MEMORY | Sorts and temp tables stay off disk |
| `foreign_keys` | ON | Referential integrity is enforced |
| `cache_size` | -32000 | 32 MB page cache, so hot tables are not re-read during reconcile |

There is nothing to tune here from the UI. The numbers are chosen for a mixed read/write workload on a
small host, and changing them requires a code change.

### VACUUM

Space is reclaimed automatically, not by a button:

- On the first database initialization after upgrading from a database with `auto_vacuum = NONE`
  (the first HTTP request after the process starts), the app runs a one-time full `VACUUM` to switch
  to `INCREMENTAL`. On a large library this takes a while, and the log says so: "Running one-time
  VACUUM to reclaim freelist space…".
- On every later initialization (each process start, again triggered by the first request),
  `PRAGMA incremental_vacuum` frees pages back to the filesystem.
- Initialization maintenance is wrapped in a try/catch: if a `VACUUM` fails (out of memory, pre-existing
  corruption), the app logs it and keeps booting rather than refusing to start.

Deleting a library or purging history therefore shrinks the file over time; it does not shrink it
instantly.

## Read/write patterns worth knowing

- **Hardlinks are free.** With Move mode on a filesystem shared by downloads and library, an import is an
  `link()` call, not a copy. Splitting downloads and library across filesystems turns every import into a
  full copy and is the biggest avoidable import cost.
- **Symlink mode moves nothing**, so it is the fastest import and the most fragile: the library entry
  breaks when the source is deleted.
- **`.strm` files are not probed** the same way as real files; they get synthetic media info, which is why
  a library of streams scans in seconds.
- **The TMDB image cache** (`data/cache/tmdb-images`) is what makes the Discover grid load instantly on a
  second visit. Clearing it costs one full re-fetch.

## A short tuning checklist

1. Measure first: is the slow part a scan, an import, a search, or playback?
2. On SSD with spare cores, raise `FFPROBE_CONCURRENCY` to 2–4. Otherwise leave it.
3. Keep downloads and library on one filesystem so imports are hardlinks.
4. Lower `CAPTCHA_MAX_BROWSERS` to 1 on hosts under ~2 GB of free RAM; raise the cookie cache duration for
   trackers you use constantly.
5. Do not shorten search intervals to make things "faster". They make indexers rate-limit you, which is
   slower.
6. If the database has grown far beyond the size of your library data, check that the one-time `VACUUM`
   ran after upgrading - its log line appears once; the regular incremental pass on later
   initializations is silent.

Environment variables are listed in full, with defaults, in
[Environment variables](/reference/environment-variables).
