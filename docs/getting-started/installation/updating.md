---
title: Updating
description: Upgrade Cinephage, understand when database migrations run, and roll back to a previous version.
---

# Updating

Cinephage upgrades in place. The container is replaced, the data volume is kept, and the database
schema is brought up to date by the application on the first request after the new version starts.

## Before you upgrade

Three things prevent most upgrade problems:

1. **Back up the database.** Take a backup in **Settings → System → Backup & Restore**, or copy the
   whole config volume while the container is stopped:

   ```bash
   docker compose stop
   sudo tar czf cinephage-config-$(date +%F).tar.gz ./config
   docker compose start
   ```

2. **Note the version you are on.** The current version is printed at the bottom of the sidebar, and
   `/api/system/status` returns it as `version`. Record it so you can pin it again for a rollback.
3. **Read the release notes.** [Releases](/support/releases) lists behaviour changes, and any release
   that needs manual attention says so there.

## Docker

```bash
cd /path/to/cinephage
docker compose pull
docker compose up -d
docker compose logs -f
```

`up -d` recreates the container with the new image and keeps both volumes. Nothing else is required:
the entrypoint re-runs on every start and re-syncs the bundled indexer definitions.

Expected log lines on a schema upgrade:

```text
[DbBackup] Running pre-update backup...
[SchemaSync] Applying migrations
[SchemaSync] Schema synchronization complete
```

If the container restarts in a loop, check the log for the failing migration before doing anything
else; the database is unchanged until a migration commits.

### Pin or unpin a tag

The shipped Compose file reads the tag from a variable:

```yaml
image: ghcr.io/cinephage/cinephage:${IMAGE_TAG:-latest}
```

So either set it in `.env`:

```ini
IMAGE_TAG=0.18.5
```

or edit the line. Available tags:

| Tag | Meaning |
|---|---|
| `latest` | Latest stable release |
| `X.Y.Z`, `X.Y`, `X` | Stable semver, e.g. `0.18.4`, `0.18`, `0` |
| `dev` | Latest build from the `dev` branch |
| `dev-YYYYMMDD-RUN` | A specific preview build |

Pin an exact version if you want upgrades to be a deliberate act. `dev` builds move daily and their
schema may be newer than the last stable release.

## When migrations run

Migrations are not run by the entrypoint. The database is opened and synchronised lazily, on the
**first HTTP request** that reaches the app after it starts:

1. The request handler calls the service initialiser.
2. The initialiser opens the SQLite database at `DATA_DIR/cinephage.db`, creating it if this is a
   fresh install.
3. If the `schema_migrations` table exists and any registered migration is unapplied or previously
   failed, a pre-update backup is written to `DATA_DIR/backups/pre-update/` first.
4. `syncSchema` creates missing tables and indexes, applies pending migrations in version order, and
   records the schema version (currently 210).
5. Only after that do the workers and schedulers start.

Two consequences are worth knowing:

- A container that passes its health check but has served no request may still be on the old schema.
  The bundled health check calls `/api/health`, which is enough to trigger initialisation, so in
  practice this resolves within 30 seconds of start.
- Migrations run once per process. If a migration fails, the error is logged and the request fails;
  fix the cause and restart rather than editing the database by hand.

Pre-update backups are named `cinephage-pre-update-<version>-schema<N>-<YYYYMMDD>.db` and the five
most recent are kept. They are a safety net, not a backup strategy - keep your own copies.

## Bare metal

```bash
cd /opt/cinephage
sudo systemctl stop cinephage
sudo -u cinephage git fetch --tags
sudo -u cinephage git checkout <tag>
sudo -u cinephage npm ci
sudo -u cinephage npm run build
sudo systemctl start cinephage
```

The schema path is identical: the first request after the restart triggers the migration and the
pre-update backup. Back up `data/` before switching tags.

## Rolling back

An older build does not downgrade a schema it finds newer than itself. A rollback is therefore two
steps - old image, old data:

1. Stop the container and restore the config volume from the backup you took before the upgrade (or
   only the database file, from `DATA_DIR/backups/pre-update/`):

   ```bash
   docker compose down
   sudo tar xzf cinephage-config-2026-12-05.tar.gz
   ```

2. Pin the previous version and start:

   ```ini
   IMAGE_TAG=0.18.5
   ```

   ```bash
   docker compose up -d
   ```

If you skip step 1, the app will start but may fail on columns or tables it does not know about, and
any downgrade-specific code path does not exist. Restoring the matching database is the supported
route.

## After an upgrade

Check these in order:

1. **Version** in the sidebar footer matches what you pulled.
2. **Settings → Monitoring → Logs** for errors in the last few minutes, especially `[SchemaSync]` and
   any worker that failed to start.
3. **Settings → Monitoring → Tasks** to confirm the scheduled jobs are registered.
4. **Activity** for downloads that were mid-import during the restart. The download monitor re-checks
   the client's queue on its next poll, so a completed download that missed its import is picked up
   again rather than stranded.

If something is clearly broken, restore the backup and pin the old tag before investigating - a
working instance is a better place to debug from.
