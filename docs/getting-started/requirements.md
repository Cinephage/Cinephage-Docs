---
title: Requirements
description: Runtime, disk, network, API keys and client support needed to run Cinephage.
---

# Requirements

Cinephage is a single application with no external database and no message queue. What it does need
is a runtime, a TMDB API key, writable storage and a network path to your indexers and download
clients.

## Runtime

| Item | Requirement |
|---|---|
| Docker | Any current Docker Engine or Podman with Compose v2 - the supported default |
| Node.js (bare metal only) | 22.17.0 or newer; the project declares `>=22.17.0` in `package.json` |
| Architecture | `linux/amd64` and `linux/arm64` images are published |
| Database | None to install - SQLite is embedded and stored in the data directory |
| Reverse proxy | Optional. Nginx, Caddy, Traefik and similar work; see the notes on the Docker page |

A bare-metal build compiles a native SQLite module, so the host also needs Python 3, `make` and a C++
compiler (`g++`) for `better-sqlite3`. The Docker image already contains them at build time.

## Hardware

There is no fixed hardware specification because the load depends on library size and how many
concurrent searches and streams you run. The following numbers come from the application itself and
are the ones that bite first:

| Resource | What the app does |
|---|---|
| Memory | The image caps the Node heap at 2 GB (`NODE_OPTIONS=--max-old-space-size=2048`). Each Cloudflare-solving headless browser is a full Firefox process using roughly 300 MB to 1 GB; the concurrency cap defaults to 2. |
| Shared memory | `/dev/shm` must be at least 256 MB when captcha solving is enabled; the shipped Compose file sets `shm_size: 256m`. The container default of 64 MB crashes the browser. |
| CPU | Metadata refreshes, `ffprobe` runs and subtitle work are the CPU-heavy paths. Whole-file subtitle reads default to one at a time (`SUBTITLE_MAX_VIDEO_READS=1`), which suits spinning disks. |
| Disk | The database and metadata cache are small compared with the media. Plan media space separately, plus room for the captcha browser download (several hundred MB, on first boot). |

As a practical floor, 4 GB of RAM runs a normal library comfortably at the default worker counts.

## TMDB API key

A TMDB API key is required. Movie and TV metadata, images, search and Discover all come from TMDB,
and the API client fails with `TMDB API Key not configured` until a key is stored.

1. Create a free account at [themoviedb.org](https://www.themoviedb.org/settings/api).
2. Request an API key (the free developer tier is enough).
3. Paste the **API Key (v3 auth)** value into
   **Settings → Connections → Metadata Providers → TMDB**.

TheTVDB is optional and supplies the broadcast air time TMDB does not carry, so the calendar and
episode tables can show a local start time. Music metadata uses MusicBrainz, which needs no key.

## Media folder layout

Cinephage writes into **root folders**: one directory per media type. Nothing else in the tree is
managed by the app, so you can point a root folder at an existing library and let a scan match what
is already there.

With the default naming settings, an imported movie and series look like this:

```text
/media
  movies/                                  root folder, Media Type: Movies
    Movie Title (2024) {tmdb-12345}/       {CleanTitle} ({Year}) {MediaId}
      Movie Title (2024) [Bluray-1080p][DTS-HD MA 5.1][x265]-GROUP.mkv
  tv/                                      root folder, Media Type: TV Shows
    Series Title (2024) {tvdb-12345}/
      Season 01/
        Series Title (2024) - S01E01 - Episode Title [Bluray-1080p][x265]-GROUP.mkv
  music/                                   root folder, Media Type: Music
    Artist Name/
      Album Name (2024)/                    album folder is generated as "Title (Year)"
        01 - Track Title.flac               track files keep their filenames from the release
```

Root folders can be marked **Read-only** (catalogue only, no imports) for virtual mounts, and can
carry a **Library Subtype** of Standard or Anime so anime titles land on their own shelf. Naming is
configurable per media type; see [Naming](/quality/naming).

:::warning
The path must be visible to the Cinephage process at the same path the download client reports.
In Docker that means mounting the downloads directory into the Cinephage container as well as the
download client container. Imports fail, or stall at 0%, when the two disagree.
:::

## Network and ports

| Port | Purpose |
|---|---|
| 3000 | Web UI and HTTP API (change with `PORT`) |

Outbound access is needed to TMDB, MusicBrainz, your indexers, your download clients, subtitle
providers and - unless you disable it - the hosted Cinephage Streaming service. Live TV adds outbound
access to your IPTV portal.

The image also exposes health endpoints for orchestrators: `/api/health`, `/api/ready` and `/health`.
They need no authentication.

## Optional tools

| Tool | Needed for | Notes |
|---|---|---|
| `ffprobe` | Media info (codecs, resolution, HDR) during scan and import | Bundled in the image; on bare metal install `ffmpeg`. Without it, library scans are slower and quality detection is less accurate - the app logs a warning at startup. |
| `ffmpeg` | Remuxing and audio extraction for subtitle work | Bundled in the image |
| Tesseract OCR | Subtitle extraction from image-based (PGS/VOBSUB) tracks | Bundled in the image with English, French, German, Spanish and Russian data |
| `yt-dlp` | Resolving audio for stream-backed albums | Optional; owned files never need it |
| Headless browser | Solving Cloudflare and DDoS-Guard challenges | Provisioned automatically on first boot (into `/config/cache` in Docker) |

## Supported clients

**Download clients** - qBittorrent, Transmission, Deluge, rTorrent, aria2, SABnzbd, NZBGet, debrid
services (download and streaming) and slskd for Soulseek.

**Indexers** - any Cardigann-compatible definition, the bundled definition set, your own YAML
definitions, and sync from an existing Prowlarr or Jackett install.

**Media servers** - Jellyfin, Emby and Kodi play `.strm` files that Cinephage generates; Plex is
served Live TV through the built-in HDHomeRun emulation. A Jellyfin plugin is served by the app from
`/api/jellyfin-plugin/` so servers can install it from a repository URL.

**Subtitles** - OpenSubtitles, OpenSubtitles.org (Legacy VIP), SubDL, Addic7ed, Betaseries,
Podnapisi, Subf2m, YIFY Subtitles, Assrt, Gestdown, LegendasDivx, Napiprojekt and Super Subtitles.

## Browsers

Cinephage does not publish a browser support matrix. The UI is a Svelte 5 application that needs
JavaScript and first-party cookies (sign-in stores a session cookie), and it uses server-sent events
for live progress such as search results and logo downloads. Any current version of Chrome, Firefox,
Safari or Edge works; browsers that block first-party cookies cannot keep you signed in.

## Next step

Install it: [Docker](/getting-started/installation/docker) or
[Bare metal](/getting-started/installation/bare-metal).
