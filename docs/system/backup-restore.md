---
title: Backup and restore
description: Configuration exports, daily database backups, pre-update snapshots, and how to restore each.
---

# Backup and restore

There are two different backups in Cinephage, with different contents and different restore paths. They
live on the same settings tab, **System → Maintenance → Backup & Restore**, and confusing them is the most
common way to lose a day.

| | Configuration export | Database backup |
|---|---|---|
| File | `cinephage-config-backup-<timestamp>.json` | `cinephage-backup-<timestamp>.db`, `cinephage-pre-update-<version>-schema<n>-<date>.db` |
| Contains | User-managed configuration rows, with secrets encrypted under your passphrase | The entire SQLite database, byte for byte |
| Includes accounts and sessions | No | Yes |
| Includes library contents (movies, series, files) | No | Yes |
| Restore path | The UI, with the same passphrase | Replace the database file and restart |
| Portable to a fresh install | Yes | Only with the same encryption key |

## Configuration export

**Export configuration** writes one JSON file containing the setting rows that are required to rebuild
the instance, grouped into seven sections you can restore independently:

| Section | Tables |
|---|---|
| System & Libraries | `settings`, monitoring settings, captcha settings, task settings, root folders, libraries, library ↔ root folder links, library settings, naming settings and presets |
| Profiles & Formats | Quality (scoring) profiles, custom formats, delay profiles, language profiles, language settings |
| Download Clients | Download clients, NNTP servers |
| Indexers | Indexer definitions and credentials |
| Subtitles | Subtitle providers |
| External Integrations | Media server connections, smart lists |
| Live TV | Portals, accounts, categories, channel lineup and lineup backups |

Credentials inside those rows are stripped out and moved into a separate `secrets` object, which is
encrypted with AES-256-GCM under a key derived from your passphrase with scrypt. The file is therefore
safe to store anywhere, and useless without the passphrase. The passphrase must be at least 16
characters and is not stored anywhere.

One option applies: **Include indexer session cookies**. Cookies from solved challenges are more
sensitive than saved credentials and expire quickly; include them only if you need indexers to come back
logged in. Restoring such a file attempts to reuse those sessions while they are still valid.

The export deliberately excludes runtime state: caches, download queue, import history, task history,
and the generated API keys. Those are recreated or regenerated, not restored.

:::warning
The configuration export does not contain user accounts. It cannot recreate an admin account, sessions
or passwords. For a full-instance restore you need a database backup; for a move to a new server you
need a database backup *and* the same `BETTER_AUTH_SECRET`.
:::

## Restoring a configuration export

1. **System → Maintenance → Backup & Restore → Restore configuration**.
2. Choose the `.json` file. A preview appears with the file's format version, the section count and a
   summary count for each section.
3. Select the sections to apply. Restoring one section leaves the others alone.
4. Type the passphrase used at export time. It is required even for sections that hold no secrets,
   because the file is validated as a whole.
5. Confirm. The dialog states how many sections will be applied and that the action cannot be undone.

Restore is a merge, not a replace: rows are upserted by primary key. Anything in the current instance
that is not in the backup file stays where it is. That is usually what you want - restoring indexers
onto a working install should not delete the download clients.

Two things to expect afterwards:

- **API keys do not come back.** Keys are not in the file. Any `.strm` file, playlist or satellite app
  holding the old key needs the new one.
- **A wrong passphrase fails the whole restore** with `Invalid backup passphrase or corrupted secret
  payload`. It does not partially apply.

Warnings returned by the restore (for example, a section whose table no longer exists in this version)
are shown in a **Restore warnings** panel rather than failing silently.

## Database backups

The database backup is a hot copy of the SQLite file, taken with `sqlite.backup()` while the app runs.
WAL frames are included, then the copy is checkpointed and switched to `journal_mode = DELETE` so it is a
single self-contained `.db`, its integrity is verified with `PRAGMA integrity_check`, and its permissions
are tightened to `0600`.

There are two kinds, and only one of them is optional.

### Scheduled backups

On by default, once a day, run by the `dbBackup` task.

| Setting | Default | Notes |
|---|---|---|
| Scheduled backups | on | Runs daily with the `dbBackup` task interval |
| Copies to keep | 7 | Oldest files are pruned when the limit is reached |
| Backup folder | blank | Blank means `data/backups/scheduled`; an absolute path is used as given |

**Back Up Now** runs one immediately, without waiting for the schedule. A failed integrity check deletes
the file and reports an error rather than leaving a corrupt backup behind.

### Pre-update backups

Always on, not configurable. Before any pending schema migration is applied, the app writes a
snapshot to `data/backups/pre-update/` and keeps the last **5**. Database initialization - including
migrations and this snapshot - runs lazily on the first HTTP request after the process starts, not at
process boot, so the snapshot is taken then. Only existing databases with pending migrations get one;
a fresh install has nothing to migrate. The filename carries the app version and the schema version
(the schema version before the migration), so you can tell exactly which build a file belongs to:

```text
cinephage-pre-update-0.18.4-schema169-20261205.db
```

This is the file to restore if an upgrade goes wrong. It is written before the migration runs, so it is
the pre-upgrade state, not a copy of a half-migrated database.

## Restoring a database backup

The database backup is not restored through the UI. It is a file replacement:

1. Stop the container or service.
2. Rename or move the current `cinephage.db` out of the way.
3. Delete `cinephage.db-wal` and `cinephage.db-shm` if they exist. Leaving them means the app opens the
   old WAL against the new database and you get a mix of both or a corruption error.
4. Copy the backup `.db` into the data directory as `cinephage.db`.
5. Start the app.

With the official image the data directory is `/config/data`, so the result is `/config/data/cinephage.db`.
On bare metal it is `./data/cinephage.db`.

:::warning
A database backup carries credentials encrypted with the instance's master key, which is
`ENCRYPTION_MASTER_KEY` if set, otherwise derived from `BETTER_AUTH_SECRET`. Restoring onto an install
with a different secret leaves the app running with indexer and download-client credentials it cannot
decrypt, and every session invalid. Restore onto the same secret, or be prepared to re-enter every
credential.
:::

After a restore, check **System → Maintenance → Tasks** that the scheduler is running, and open
**Activity** to confirm queued items look sane. A queue that references files which no longer exist clears
itself on the next download-client poll.

## A manual copy, without the UI

If the app will not start, or you want a copy on a schedule you control, use SQLite's own tools. Both of
these are safe against a running instance and produce a consistent single file:

```bash
# VACUUM INTO writes a compacted, consistent copy (SQLite 3.27+)
docker exec -t <container> sqlite3 /config/data/cinephage.db \
  "VACUUM INTO '/config/data/manual-$(date +%F).db'"
```

```bash
# .backup is the same mechanism better-sqlite3 uses internally
docker exec -t <container> sqlite3 /config/data/cinephage.db \
  ".backup '/config/data/manual-$(date +%F).db'"
```

If the image has no `sqlite3` binary, stop the app and copy the files together - `cinephage.db` **and**
`cinephage.db-wal`, if present:

```bash
docker compose stop cinephage
cp -a ./config/data/cinephage.db* /path/to/backup/
docker compose start cinephage
```

A plain `cp` of only `cinephage.db` while the app is running is the one thing not to do: recent commits
still in the WAL are missing from the copy, and the copy looks fine until you restore it.

## What a backup does not cover

| Not in any backup | Where it lives | How to protect it |
|---|---|---|
| Media files, `.strm` files | Your media folders | Your normal file backup |
| `.env` / compose file | The host | Version control or a copy off-box |
| `BETTER_AUTH_SECRET`, `ENCRYPTION_MASTER_KEY` | The host environment | A password manager; without it a database backup is only partly useful |
| Poster cache, extracted usenet cache | `data/cache`, streaming cache | Nothing to do - both rebuild |

## A restore plan worth writing down

1. Keep the last two configuration exports and the passphrase somewhere other than the server.
2. Keep `.env` (or the compose file with its environment) alongside them.
3. Let the daily database backup run, and copy `data/backups/` off the machine weekly.
4. Before any upgrade, note the version. The pre-update snapshot is named after it, which is how you pick
   the right file six months later.
5. Test the restore once on a spare instance. An untested backup is a guess.
