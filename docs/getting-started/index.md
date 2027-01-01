---
title: Getting started
description: Install Cinephage, complete the setup wizard, and add your first titles.
---

# Getting started

This section takes you from nothing to a library that downloads by itself. It is written in the
order you should do the steps, but each page stands alone if you come back later.

## Before you start

Three things decide whether the install goes smoothly:

1. **Where the data lives.** Cinephage keeps its database inside one data directory (`/config/data`
   in Docker, `./data` on bare metal). Point that at persistent storage and back it up.
2. **Where the media lives.** You need at least one writable folder per media type you use - movies,
   TV and music. Cinephage writes into these folders; it does not manage the disk for
   you.
3. **A TMDB API key.** All movie and TV metadata comes from TMDB, and the app cannot add or search
   for a title without it. The key is free.

Everything else - indexers, download clients, subtitles, notifications - can be added later from the
dashboard and Settings.

## Choose an installation method

| Method | Use it when | Page |
|---|---|---|
| One command | You want everything installed and connected for you, without editing a file | [One command](/getting-started/installation/one-command) |
| Docker | You want the supported default: one container, all runtime dependencies included | [Docker](/getting-started/installation/docker) |
| Proxmox | You have a Proxmox server: everything goes in an LXC container, without Docker | [Proxmox](/getting-started/installation/proxmox) |
| Unraid | You have an Unraid server: it is in Community Applications | [Unraid](/getting-started/installation/unraid) |
| Synology | You have a Synology NAS: it runs as a Container Manager project | [Synology](/getting-started/installation/synology) |
| Bare metal | You already run Node.js services on the host, or want the app outside a container | [Bare metal](/getting-started/installation/bare-metal) |

All of them run the same application and read the same environment variables. The one-command
installer uses Docker too. Docker is the recommended path: the image ships `ffmpeg`, `ffprobe` and OCR tooling, and provisions the headless
browser used for Cloudflare challenges on first boot - all of which you would otherwise install
yourself.

The minimums are on [Requirements](/getting-started/requirements): a TMDB API key, Docker or
Node.js 22.17+, and a media directory.

## The path through this section

1. **Check the requirements.** [Requirements](/getting-started/requirements) lists the runtime,
   the optional tools, the media folder layout and the clients that work with the app.
2. **Install it.** Follow [One command](/getting-started/installation/one-command), [Docker](/getting-started/installation/docker) or
   [Bare metal](/getting-started/installation/bare-metal). Start the app and open
   `http://<host>:3000`.
3. **Complete the setup wizard.** On a fresh install every request is redirected to `/setup`, where
   you create the first administrator account. See [First run](/getting-started/first-run).
4. **Configure the three things the app needs to function.** Still in
   [First run](/getting-started/first-run): the TMDB API key, at least one root folder, and
   optionally an indexer and download client so it can fetch releases.
5. **Add titles.** [Adding media](/getting-started/adding-media) walks through a movie, a series and
   a music artist, the monitoring choices, and what happens after the grab.
6. **Learn the layout.** [Interface](/getting-started/interface) maps the navigation and the
   Settings groups so you can find a setting again next month.
7. **Keep it current.** [Updating](/getting-started/installation/updating) explains the upgrade
   path, when database migrations run, and how to roll back.

## If you already run the old stack

**System → Maintenance → Imports** reads a running Radarr or Sonarr and takes over its folders,
quality profiles, download clients, naming, delay profiles, blocklist and titles. What it does not
cover can be re-established:

- Existing media files are catalogued by pointing a root folder at the library and running a scan. See
  [Import existing files](/libraries/import-existing).
- Indexer definitions can be synced from Prowlarr or Jackett instead of re-entered by hand.
- Downloads already in a client are picked up by the monitor; finished ones import like any other.
- Radarr, Sonarr and Prowlarr API compatibility means tools that talk to those applications can be
  pointed at Cinephage.

[Migration](/system/migration) covers the order to do this in.

## What lives where

| Data | Location | Backed up with |
|---|---|---|
| Database, settings, users, sessions | `DATA_DIR/cinephage.db` (`/config/data` in Docker) | The `/config` volume, or **System → Maintenance → Backup & Restore** |
| Pre-update and scheduled backups | `DATA_DIR/backups/` | Same volume |
| Indexer definitions and list presets | `DATA_DIR/indexers`, `DATA_DIR/external-lists` | Same volume; the bundled set is re-copied on every boot, custom files are not |
| Media | Your root folders | Your own media backups |
| Logs | `DATA_DIR/logs` and container stdout | Nothing - they are diagnostic |

The database is the only thing that cannot be rebuilt from the filesystem, so it is the thing to back
up first.

## URLs you will use

| URL | What it is |
|---|---|
| `http://<host>:3000` | The app. Redirects to `/setup` on a fresh install, `/login` afterwards. |
| `/login` | Username and password sign-in; Plex, Jellyfin, Emby and OIDC buttons appear once configured. |
| `/setup` | The one-shot first-run wizard. Redirects to the dashboard once setup is complete. |
| `/api/health`, `/api/ready`, `/health` | Unauthenticated health endpoints for containers and orchestrators. |
| `/api/...` | The HTTP API, documented under [API](/reference/api). |

The version you are running is printed at the bottom of the sidebar.

## What "working" looks like

After step 4 the dashboard stops showing the **Get Started** row of warning buttons and offers
Discover, Import and View Activity instead. After step 5 a grabbed release appears under
**Activity → Active Downloads**, then moves to **History** once it is imported, and the item in
**Library** shows a file with its quality and size.

If a download is grabbed but never imports, the usual causes are a path mismatch between the
download client and Cinephage, or a root folder the process cannot write to. Both are covered in
[Docker](/getting-started/installation/docker) and in
[Troubleshooting](/system/troubleshooting).

## Where to go next

- Day-to-day use: [Libraries](/libraries) and [Quality](/quality).
- Connecting services: [Integrations](/integrations).
- IPTV and channel lineups: [Live TV](/live-tv).
- Environment variables, API and schemas: [Reference](/reference).
