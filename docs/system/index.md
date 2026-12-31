---
title: System
description: Configuration, accounts, tasks, backups, tuning and migration for the Cinephage instance itself.
---

# System

The pages in this section are about the instance rather than the media: who can sign in, where
settings live, what the scheduler is doing, how to get your configuration back after a disk dies, and
what to change when the app is slower than it should be.

Everything here requires an **admin** account. A user-role account never sees the Administration menu.

## The two layers of configuration

Cinephage reads configuration from two places, and it helps to know which one you are changing:

| Layer | Where it lives | Changed by | Examples |
|---|---|---|---|
| Application settings | The `settings` table in the database, plus one table per feature (indexers, download clients, root folders, quality profiles) | The UI, immediately | External URL, TMDB key, root folders, indexers, quotas |
| Process environment | The container environment or `.env` file | Restart | `BETTER_AUTH_SECRET`, `DATA_DIR`, `PORT`, worker limits |

A few values exist in both layers. Environment variables win where they are set, and the UI marks
fields supplied by the environment as **Set by …** rather than silently ignoring your input.

Settings written through the UI are covered by the configuration backup; environment variables are
not. Keep your `.env` under version control or in your compose file.

Most of the UI-written values end up as rows in one of the tables described in
[Schema overview](/reference/database/schema-overview): a single `settings` key/value table for scalar
options, and a dedicated table per feature (`indexers`, `download_clients`, `root_folders`,
`scoring_profiles`, `libraries`, and so on). That is why a configuration export is a row-level dump rather
than a copy of the file.

## Where the instance keeps its files

Everything mutable lives under `DATA_DIR` (`/config/data` in the official Docker image, `./data` on
bare metal):

```text
data/
  cinephage.db          SQLite database (plus -wal and -shm while running)
  backups/
    pre-update/         Automatic snapshot taken before schema migrations
    scheduled/          Daily backups, or the folder you choose
  logs/                 Captured log files, 7 days by default
  avatars/              Uploaded profile pictures
  channel-logos/        Live TV channel logos
  cache/tmdb-images/    Poster and backdrop cache
```

The database file and its companions are created with mode `0600`; the backup files are tightened to
`0600` too. Nothing in this directory is disposable - losing it means losing every setting, every
indexer and every account.

Database initialization - including schema migrations and the pre-update backup - is lazy: it runs on
the first HTTP request after the process starts, not at process boot.

## The pages in this section

| Page | Covers |
|---|---|
| [Settings](/system/settings) | The full settings tree, group by group, and what each toggle does |
| [Users and authentication](/system/users-and-auth) | Roles, sessions, bans, avatars, API keys, sign-in providers, media-server user import |
| [Tasks and logs](/system/tasks-and-logs) | The scheduler, every task and its interval, task states, and the log viewer |
| [Backup and restore](/system/backup-restore) | Configuration export, database backups, and how to restore either |
| [Performance](/system/performance) | Worker limits, probe concurrency, scan behaviour, SQLite tuning, what actually costs time |
| [Migration](/system/migration) | Moving from Radarr and Sonarr, and the arr-compatible API layer |
| [Troubleshooting](/system/troubleshooting) | Symptom, cause, fix - for the failures the code actually produces |

Environment variables are documented separately, in
[Environment variables](/reference/environment-variables), because the list is long and most of it
never needs touching.

## Watching the instance from outside

Two unauthenticated endpoints exist so you do not have to scrape the UI:

| Endpoint | Returns |
|---|---|
| `GET /api/health` | A status of `healthy`, `starting` or `unhealthy`, with `503` when the database check fails |
| `GET /api/ready` | A status of `ready` or `starting`, plus the version and per-check details; `503` until the database and services are up |

`/api/health` is the liveness probe: the process is running and can read the database. `/api/ready` is the
readiness probe: the database is readable **and** the background services have started. Database
initialization, migrations and service startup happen on the first HTTP request after the process starts,
so a fresh container reports `starting` until that request has finished initializing. Point a container
healthcheck at `/api/health` and a reverse proxy or orchestrator gate at `/api/ready`.

The running version is also in the sidebar footer, read from `/api/system/status` at runtime. A build
without a stamped version reports `dev-local`.

## The five things that break fresh installs

If you are here because something is not working, these account for most of it:

1. **The External URL is unset behind a reverse proxy.** Sign-in redirects go to the wrong host,
   password reset links are never offered, and `arr` clients get a URL they cannot reach. Set it under
   **Settings → Instance → General**.
2. **Paths do not match between the download client and Cinephage.** The download client reports
   `/downloads/foo`, Cinephage looks for `/downloads/foo` inside its own container and finds nothing.
   Imports fail at the `path_resolution` stage.
3. **Root folders are not writable by the process.** Imports fail with reason
   `root_folder_unavailable`, and the fix is `PUID`/`PGID` or the folder's group, not a restart.
4. **No indexer, or an indexer that cannot be reached.** Automatic search returns nothing and the
   queue never fills. The indexer's own test tells you which half is broken.
5. **A restore was done by copying a database file over a running instance.** The old WAL is still on
   disk and the app reads a mix of both. Stop the app, replace `cinephage.db` *and* remove
   `cinephage.db-wal` and `cinephage.db-shm`, then start.

## Common administrative jobs

| I want to | Go to |
|---|---|
| Change the public address or port the app is reached on | [Settings](/system/settings), External URL; then run **Update .strm URLs** |
| Add a household member who can browse but not configure | [Users and authentication](/system/users-and-auth) |
| Hand a key to Seerr, autobrr or a media server | [Users and authentication](/system/users-and-auth), API keys |
| Take a copy of the configuration before upgrading | [Backup and restore](/system/backup-restore) |
| Find out why a task never finishes | [Tasks and logs](/system/tasks-and-logs) |
| Make scans stop saturating the disk | [Performance](/system/performance) |
| Replace Radarr and Sonarr without re-downloading anything | [Migration](/system/migration) |
