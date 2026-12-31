---
title: Installation questions
description: Requirements, container layout, image tags, updates and backups for a Cinephage install.
---

# Installation questions

## What are the system requirements?

| Requirement | Detail |
|---|---|
| Node.js | 22.17.0 or newer (`engines` in `package.json`); the container ships Node 26 |
| Metadata key | A TMDB API key. Required - no key, no catalogue |
| Database | SQLite, bundled with the app. Nothing to install |
| ffmpeg / ffprobe | Optional. Without ffprobe, scans are slower and media info is less accurate |
| Docker | Not required, but it is the path most installs use |

The Docker image also carries alass (subtitle sync), Xvfb and the libraries the captcha browser needs. Those are not something you install separately if you use the image; Tesseract OCR for image-based subtitles is also bundled.

## Do I need Docker?

No. Bare metal works and is documented in [Bare metal](/getting-started/installation/bare-metal): clone the repository, `npm ci`, `npm run build`, set `.env`, `npm start`. The differences that bite are path-related rather than functional:

- Data goes to `./data` relative to the working directory instead of `/config/data`.
- You own the service lifecycle, so use a systemd unit and point `EnvironmentFile` at your `.env`.
- `.env` is loaded by `server.js` through dotenv, so variables must be in that file or in the unit's environment, not in your shell profile.

Docker gets you the entrypoint's permission handling, the bundled ffmpeg and the browser dependencies in one step. That is the reason it is the recommended path.

## Where does my data live, and why can I not mount `/app`?

Everything mutable is under `/config`. The rest of the image is application code.

| Path | Holds |
|---|---|
| `/config/data/cinephage.db` | The database (plus `-wal` and `-shm` while running) |
| `/config/data/logs/app-YYYY-MM-DD.jsonl` | Persisted log files, one per day |
| `/config/data/backups/pre-update` | Automatic pre-migration snapshots, last five kept |
| `/config/data/backups/scheduled` | Daily backups, if you enable them |
| `/config/data/indexers/definitions` | Indexer YAML, seeded from the image on start; `custom/` for your own |
| `/config/cache/home` | Home directory for the captcha browser, kept on the volume |

A single `./config:/config` mount is enough. Mounting `/app` would overlay the built server and the entrypoint with your host directory - the container then cannot start, and an image update silently fails to replace the code. There is no reason to mount it.

:::note
If you are coming from an older layout that mounted `/app/data`, the entrypoint detects it and migrates the contents into `/config/data` on the first run where both are mounted. It prints what it did; check the logs after that upgrade and then drop the old mount.
:::

## Why is the database missing after the container starts?

Because it is created on the first HTTP request, not at process start. Service initialisation runs from the request pipeline: the first request to any route creates the schema, applies migrations and seeds default profiles.

A container that has been up for thirty seconds with no request served has an empty `data` directory. Load the UI - or hit `GET /api/health` - and the file appears. This also means a health check that only inspects the filesystem tells you nothing; use `/api/health`, which the image's own health check does.

## What happens on the first start?

The entrypoint does a fixed sequence before the server starts. Knowing it shortens a lot of confusion, because one of these steps is slow and looks like a hang.

| Step | What you see |
|---|---|
| Pick a UID/GID and drop privileges | `Configuring runtime UID/GID: 1000:1000` |
| Create and check write access to the data directories | `Checking directory permissions… Directory permissions OK`, or an error with the exact `chown` command and exit |
| Copy bundled indexer definitions and list presets into `/config/data` | Nothing unless the copy fails; bundled files are refreshed from the image on start, while your own files in `custom/` are untouched |
| Provision the captcha browser | `Downloading Camoucat (first run only; large download, may take several minutes)` |
| Start the server | `Starting Cinephage...` followed by the app version |

The browser download is the one that surprises people: a first start can sit there for several minutes with no UI yet. It is provisioning a headless Firefox for Cloudflare challenges, it happens once, and it is stored under `/config/cache` so a restart skips it. Air-gapped installs set `CAMOUFOX_AUTO_FETCH=false` and provide the browser themselves.

## What do the image tags mean?

| Tag | Built from | Use |
|---|---|---|
| `latest` | Latest stable release | Normal installs |
| `X.Y.Z`, `X.Y`, `X` | A specific stable release | Pinning, rollback |
| `dev` | Tip of the `dev` branch | Preview of the next release |
| `dev-YYYYMMDD-RUN` | One CI build of `dev` | Reproducing a report against an exact build |

`latest` moves. If you want a stable box, pin a minor tag (`0.18`) and bump it deliberately.

## Does Cinephage update itself?

No. The app never replaces its own code: updates arrive by pulling a new image or rebuilding from a new checkout.

```bash
docker compose pull
docker compose up -d
docker logs cinephage --tail 50
```

The **Auto-update to latest release** toggle under **Settings → Connections → Cinephage Network** is not app self-update. It controls whether the install refreshes the release identity (version and commit) it reports to the network gateway. Turning it off does not freeze your version and turning it on does not upgrade you.

## How do I back up, and how do I roll back?

Two different backups, and it is worth knowing which one you need:

| Backup | Where | Contains |
|---|---|---|
| Database | `System → Maintenance → Backup & Restore` → Database Backup | The SQLite file itself: libraries, queue, history, settings, credentials |
| Configuration | Same page, Export | A JSON file of settings, integrations, indexers, clients and profiles. No queue, no history, no generated API keys |

Before any update that changes the schema, the app writes a pre-update snapshot to `data/backups/pre-update`, tagged with the app and schema versions, keeping the last five. A failed upgrade is recovered by copying one of those files back as `cinephage.db` and restarting - the UI states the same instruction next to the list.

:::warning
`BETTER_AUTH_SECRET` is not in either backup in usable form. Changing or losing it invalidates every session and makes stored API keys and credentials undecryptable unless you set a separate `ENCRYPTION_MASTER_KEY` (see [Configuration](/support/faq/configuration)). Keep it somewhere other than the container.
:::

## Can I run two instances on the same data?

No. The database is SQLite with one writer, and the app assumes it owns the directory: workers, log files, the browser cache and the backup rotation all write to the same paths. Two containers on one `/config` will corrupt the database or produce duplicate grabs.

A second instance needs its own `/config` and its own port. If you want a staging copy, restore a database backup into a fresh directory and point it at a separate media path so the two do not fight over files.

## What port does it listen on, and how do I change it?

3000 by default, both in the container and on bare metal. Two ways to move it:

```yaml
services:
  cinephage:
    ports:
      - '8080:3000'
```

That changes the host side only, which is what you want behind a reverse proxy. Setting `PORT` inside the container changes the listening port too, and then the mapping must match (`8080:8080`). The image's health check reads `PORT`, so a mismatch between the two shows up as an unhealthy container rather than a broken page.

Where to go next: [Docker installation](/getting-started/installation/docker) for the full compose file, [Environment variables](/reference/environment-variables) for every variable, and [Backup and restore](/system/backup-restore) for the two backup types.
