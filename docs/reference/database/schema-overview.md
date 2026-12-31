---
title: Schema overview
description: How Cinephage builds and upgrades its SQLite schema at runtime, without external migration files.
---

# Schema overview

Cinephage stores everything in one SQLite database. There is no separate database server and no external migration tool: the schema is defined in TypeScript, created lazily on the first HTTP request, and upgraded in place by numbered migrations that run in order.

## The database file

| Setting | Value |
|---|---|
| Engine | SQLite through `better-sqlite3` (synchronous) |
| Path precedence | `AUTH_DATABASE_URL` → `DATABASE_URL` → `DATA_DIR/cinephage.db` |
| Default path | `data/cinephage.db` (Docker: under the mounted config directory) |
| File mode | `0600`, with `-wal` and `-shm` companions also restricted |

One connection is shared by the data layer and the auth layer. They used to open separate handles with different pragmas, which risked lock contention and, when the path variables diverged, two different databases. There is now a single owner of the handle, and every consumer uses it.

Pragmas applied at open:

```sql
PRAGMA journal_mode      = WAL;
PRAGMA synchronous       = NORMAL;
PRAGMA busy_timeout      = 5000;
PRAGMA wal_autocheckpoint = 4000;
PRAGMA temp_store        = MEMORY;
PRAGMA foreign_keys      = ON;
PRAGMA cache_size        = -32000;  -- 32 MB
```

A pragma failure is logged and initialization continues with SQLite defaults: a read-only or odd filesystem should not make the app unstartable.

## Two definitions of the schema

There are two sources, and they serve different purposes.

| File | Role |
|---|---|
| `src/lib/server/db/schema.ts` | Drizzle table objects and TypeScript types. This is what application code imports. |
| `src/lib/server/db/schema-sync.ts` | The DDL that actually creates tables and indexes at runtime. |

They are kept in parity by tests, but neither file alone is the whole runtime schema: migrations also create tables and add columns. `schema-sync.ts` defines the base tables, while `src/lib/server/db/migrations/` adds the rest (for example `arr_id_mappings`, `built_in_profile_score_overrides`, and `userApiKeySecrets`). At runtime the DDL plus the applied migrations are authoritative: a column missing from both will not exist in the database, and a query selecting it fails.

`schema-sync.ts` contains:

- `TABLE_DEFINITIONS` - the base `CREATE TABLE IF NOT EXISTS` strings (a handful of tables are created only by migrations)
- `INDEX_DEFINITIONS` - 181 `CREATE INDEX` / `CREATE UNIQUE INDEX` statements
- `CURRENT_SCHEMA_VERSION` - `210`

## What happens on the first request

Database initialization is lazy. The first HTTP request goes through the server hook, which calls `ensureServicesInitialized()`; that opens the database and runs the sync once, behind a promise so concurrent requests wait instead of racing. During a build the initializer returns before it opens the database.

The sync itself runs in a fixed order:

1. **Create `schema_migrations`** if it does not exist.
2. **Backfill migration records** for databases that predate the current migration table.
3. **Detect and repair schema drift** - columns that the recorded version says should exist but do not.
4. **Clean up legacy Live TV tables** left by an older feature rewrite.
5. **Create every table** with `CREATE TABLE IF NOT EXISTS`.
6. **Create every index**, logging a warning rather than failing if one cannot be created.
7. **Apply pending migrations** in version order, skipping versions already recorded as successful.
8. **Ensure the Better Auth indexes** exist after any auth schema repair.
9. **Verify schema integrity** and record the schema version.

Before step 7, if the database already has a `schema_migrations` table and pending migrations, a pre-update backup is written. If an upgrade goes wrong, that file is what you restore.

After the sync, database maintenance runs: the first sync after an upgrade switches SQLite to `auto_vacuum = INCREMENTAL` with a one-time `VACUUM`, and every later sync reclaims freed pages. A failure here is logged and ignored - a VACUUM that runs out of memory must not leave the instance unstartable.

### `schema_migrations`

| Column | Meaning |
|---|---|
| `version` | Integer migration number, primary key |
| `name` | Human-readable migration name |
| `checksum` | Hash of the migration's source, stored with the record |
| `applied_at` | Timestamp |
| `execution_time_ms` | Duration |
| `success` | `0` marks a failed migration, which is retried on the next sync |

207 migrations are registered, numbered `v002` through `v210` (versions 99 and 172 were never used). Version 1 is the initial schema and is handled entirely by `TABLE_DEFINITIONS`. A fresh install creates every table from the DDL and then applies all 207 registered migrations, because none are recorded in `schema_migrations` yet; the migrations are written to be idempotent and mostly no-op on a database that already has the current shape.

A fresh install and an upgraded install therefore converge on the same schema by different paths: the new one gets every table from the DDL and replays every migration against it, while the old one gets its tables from history plus any DDL added since.

## Migrations

Migrations live in `src/lib/server/db/migrations/`, one file per version, and are registered in `migrations/index.ts`. They are plain TypeScript functions that receive the SQLite handle:

```ts
export const migration_v210: MigrationDefinition = {
  version: 210,
  name: 'media_browser_jellyfin_emby_sign_in',
  apply: (sqlite) => {
    // ALTER TABLE, CREATE INDEX, data backfill
  }
};
```

Conventions that matter when reading them:

- Additive changes use `ALTER TABLE … ADD COLUMN` and check `tableExists` / column presence first, because a fresh install may already have the column from `TABLE_DEFINITIONS`.
- Destructive rebuilds (changing a constraint, renaming a column) create a new table, copy rows, drop the old one, and rename - SQLite cannot alter constraints in place.
- Data migrations are versioned the same way as structure. A migration that rewrites `subtitles.relative_path` is not separable from one that adds a column.
- A migration that throws is recorded with `success = 0` and retried on the next sync, so migrations must be written to be re-runnable.

## Domains

The schema is easier to navigate by domain than alphabetically. The [table reference](/reference/database/table-reference) lists every table; this is the shape.

| Domain | What it covers |
|---|---|
| Auth and access | Users, sessions, accounts, API keys, per-user secrets, rate limits, media-server links |
| Configuration | Key/value settings, language profiles and settings, naming, monitoring, task settings, captcha solver, Cinephage Network |
| Library | Movies, series, seasons, episodes, files, alternate titles, unmatched files, libraries and root folders |
| Scanning and jobs | Scan history, library jobs and job items, naming pattern config, duplicate suppression |
| Acquisition | Indexers and their status, download clients, queue, history, blocklist, pending releases, acquisition intents and reservations |
| Quality | Scoring profiles, size limits, custom formats, resolution categories, delay profiles |
| Subtitles | Providers, subtitle rows, search state, history, blacklist |
| Requests and discovery | Requests, per-user request settings, request notifications, smart lists and their items |
| Notifications | Connections, deliveries, release events |
| Media servers | Server configs, per-user links, synced items and runs, plugin state |
| Storage | Storage items, server links, insights, reconciliation state |
| Live TV | Stalker portals and accounts, channel caches and lineups, EPG programs, backups |
| Music | Artists, albums, tracks, track files, import jobs, lookup cache, scan issues, stream cache |
| History and diagnostics | Rename history, rejected releases, import and renaming failures, metadata conflicts, task history |

## Growth and maintenance

SQLite handles a large library comfortably, but the file does grow.

- WAL mode means the `-wal` file can be large during heavy scanning; it is checkpointed automatically at 4000 pages and truncated when the last connection closes cleanly.
- Deleted rows leave free pages. Incremental auto-vacuum reclaims them each sync; a one-time full `VACUUM` runs when the mode is first enabled.
- Database backups are available from **System → Maintenance → Backup & Restore**, and a backup is taken automatically before applying pending migrations.
- Restoring an older file is safe as long as the schema version is not ahead of the running build; an older schema has pending migrations, which run on the next request.

## Related

- [Table reference](/reference/database/table-reference) for every table and its key columns
- [Backup and restore](/system/backup-restore) for scheduled backups and restore steps
- [Architecture](/explanation/architecture) for how services sit around the database
