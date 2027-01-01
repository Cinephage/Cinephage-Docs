---
title: Overview
description: What Cinephage is, what it replaces, and how its parts fit together.
---

# Overview

Cinephage is a self-hosted application for movies, TV shows, music and live TV. It keeps one
database, one web interface and one set of indexer, download-client and quality settings for all
four media types.

These pages describe Cinephage as it exists in the application source: its behaviour,
configuration and API. Published versions are listed on [Releases](/support/releases), and the
[Roadmap](/support/roadmap) shows what is in flight.

The name comes from *cine* (motion pictures) and *phage* (to devour).

## What it does

- **Movies and TV** - libraries with per-item monitoring, a calendar of upcoming releases and
  episodes, quality profiles and automatic search, grabbing and import from your download folders.
- **Music** - artist and album libraries, monitored artists, album completeness and searches for
  missing albums.
- **Live TV** - IPTV portal accounts, a curated numbered channel lineup, EPG matching, M3U/XMLTV
  export and HDHomeRun emulation for Plex.
- **Discover and requests** - searchable catalogues for movies, TV and music, with a request queue
  that household members submit to and an administrator approves.
- **Smart lists** - dynamic lists built from catalogue filters that refresh themselves, optionally
  adding new matches to the library.
- **Subtitles** - automatic subtitle search and download across multiple providers, plus subtitle
  synchronisation.

Underneath those, one search pipeline serves every media type: several indexers in parallel,
deduplication, quality scoring against your profiles, then a grab into a download client.

## What it replaces

The usual stack for this work is several separate applications. Cinephage covers the same ground in
one codebase, which is the point: nothing has to be kept in sync between tools.

| Common setup | What Cinephage does instead |
|---|---|
| Radarr, Sonarr | Movie and TV libraries, monitoring, quality profiles, automatic grabbing, and a compatible API surface for existing tools |
| Lidarr | Artist and album libraries with monitoring and missing-album searches |
| Prowlarr | Indexer management with Cardigann-compatible definitions; Prowlarr and Jackett sync are also supported, and apps written for Prowlarr can search these indexers |
| Bazarr | Subtitle search and download across providers, with per-item language choices |
| Seerr / Overseerr | Discover catalogue plus a shared request queue with approval |
| Separate live TV tooling | Portal accounts, channel curation, EPG, M3U/XMLTV export, HDHomeRun emulation |

If you already run those applications and they work for you, there is no reason to switch. Cinephage
exists for setups where keeping them in sync is the painful part.

## One database, one process

Cinephage stores everything in a single SQLite database:

```text
DATA_DIR/cinephage.db
```

`DATA_DIR` is `/config/data` in the Docker image and `./data` for a bare-metal install. The database
holds libraries, media rows, indexer and download-client settings, quality profiles, users, sessions
and API keys. Schema changes are applied by the application itself when it starts (on the first
HTTP request it handles) - there are no migration files to run by hand, and no external database
server to install.

```text
/config                     container data volume
  data/cinephage.db         the database
  data/backups/             pre-update and scheduled backups
  data/indexers/            indexer definitions (bundled set is copied here on boot)
  data/external-lists/      smart list presets
  data/logs/                log history
  cache/                    captcha browser files, temp files
```

The Docker image runs as one container on port 3000. A bare-metal install runs as one Node process
that serves the same UI and API. Both read the same environment variables; see
[Environment variables](/reference/environment-variables).

:::note
Cinephage does not host or distribute media. Every file comes from an indexer, download client or
streaming source you configure yourself.
:::

## What a media item goes through

The flow is the same for a movie, a series and an album:

1. You add the title from Discover. The add dialog records a root folder, a quality profile, a
   monitored flag and an optional **Search immediately** setting.
2. If monitoring and searching are on, the search pipeline queries your indexers, scores the
   releases against the quality profile and grabs the best one.
3. The download client fetches it. Cinephage watches the client's queue.
4. When the download finishes, Cinephage imports the file into the root folder using the naming
   format, and the item shows a file in the library.
5. Upgrades repeat the same loop until the item reaches the profile's cutoff.

Everything that happens in steps 2 to 4 is visible in **Activity**, and every scheduled job is
listed in **System → Maintenance → Tasks**.

## Requirements at a glance

| Requirement | Detail |
|---|---|
| TMDB API key | Required for all movie and TV metadata. Free from themoviedb.org. |
| Runtime | Docker (recommended) or Node.js 22.17 or newer for a bare-metal install |
| Disk | Space for the database and metadata, plus your media |
| Media paths | At least one writable root folder per media type you use |
| Download client | Optional if you only stream, required for downloading |

The full list, including optional tools such as `ffprobe`, is on
[Requirements](/getting-started/requirements).

## Documentation map

- [Getting started](/getting-started) - install, first-run wizard, adding your first titles, and a
  tour of the interface.
- [Libraries](/libraries) - movies, TV, music, Discover, calendar, smart lists, requests and
  activity.
- [Integrations](/integrations) - indexers, download clients, media servers, subtitles,
  notifications, metadata providers and streaming.
- [Live TV](/live-tv) - portal accounts, channel lineups, EPG and exports.
- [Reference](/reference) - environment variables, HTTP API, YAML schemas and the database schema.

Quality profiles, custom formats, scoring, delay profiles and naming live under
[Quality](/quality); installation and operational topics such as backups, logs and troubleshooting
are under [System](/system).

## Getting help

- [FAQ](/support/faq) answers the questions that come up most often after an install.
- [Getting help](/support/getting-help) explains what to include in a bug report - a support ID from
  the UI or logs makes the first reply useful.
- [Releases](/support/releases) lists what changed between versions.

The project source, issue tracker and release downloads are at
[github.com/Cinephage/Cinephage](https://github.com/Cinephage/Cinephage).
