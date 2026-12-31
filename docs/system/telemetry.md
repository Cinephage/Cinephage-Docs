---
title: Telemetry
description: The optional weekly report Cinephage can send, what every field means and how to turn it on or off.
---

# Telemetry

Cinephage does not send usage data unless an administrator turns telemetry on. The setting is in
**Settings → Instance → General**, in the **Telemetry** section. It is off by default. Every install
has its own random installation ID from first start, before any account exists; it stays with the
install and is only sent while telemetry is on.

When it is on, Cinephage sends one small JSON report a week to
`https://api.cinephage.net/api/v1/count`. The exact report is shown in the settings section before
and after you turn it on.

## What is in the report

| Field | Value |
|---|---|
| `schema_version` | Always `1` |
| `report_id` | Random UUID for this report; repeated if the send is retried |
| `install_id` | Random UUID for this install, created on first server start before any account exists; stays with the install and is sent with every report while telemetry is on |
| `version` | Release number such as `1.2.3`; development builds send `dev` |
| `install` | `docker`, `unraid`, `proxmox`, `podman`, `kubernetes`, `native` or `other` |
| `age` | `0-1w`, `1-4w`, `1-6m` or `6m+`, from the first account's creation date |
| `platform` | `linux`, `windows`, `macos` or `other` |
| `arch` | `x64`, `arm64` or `other` |
| `omitted` | Present when optional rows were left out: their keys in preview order; those values are absent from the JSON |
| `system.distro` | `debian`, `ubuntu`, `unraid`, `alpine`, `truenas`, `synology`, `fedora`, `rhel`, `arch`, `windows`, `macos` or `other` |
| `system.os_version` | Simple version from os-release such as `13` or `24.04`; null when unknown |
| `system.kernel` | Linux kernel major.minor such as `6.18`; null off Linux |
| `system.cpu_model` | First CPU model string, capped at 80 characters |
| `system.cores` | Logical CPUs available to the process |
| `system.memory_gb` | Total memory rounded to whole GB |
| `system.gpu` | One entry per graphics card visible to the app; may be empty |
| `system.gpu[].vendor` | `intel`, `amd`, `nvidia` or `other` |
| `system.gpu[].model` | Card product name such as `NVIDIA GeForce RTX 4070 SUPER`; null for a bare make |
| `system.gpu[].encoder` | `nvenc` or `vaapi` |
| `system.gpu[].works` | Whether the test encode passes |
| `system.gpu[].tonemap` | Whether the driver converts HDR to SDR |
| `runtime.node` | Node.js version, e.g. `v22.11.0`; null when unavailable |
| `runtime.ffmpeg` | ffmpeg version string, e.g. `7.1.2-0+deb13u1`; null when unavailable |
| `runtime.database_schema_version` | Applied database schema number |
| `playback.transcode_acceleration` | `auto`, `nvenc`, `vaapi` or `off` |
| `playback.hardware_decode` | Whether hardware decoding is enabled |
| `playback.hardware_tonemap` | Whether hardware tone mapping is enabled |
| `playback.adaptive_bitrate` | `auto`, `on` or `off` |
| `features.cinephage_network` | Whether the Cinephage Network connection is enabled and has a key |
| `features.indexers` | Whether at least one indexer is configured |
| `features.download_clients` | Sorted implementation ids configured, such as `qbittorrent` or `sabnzbd`; empty list when none |
| `features.media_servers.jellyfin` | Whether a Jellyfin server is connected |
| `features.media_servers.plex` | Whether a Plex server is connected |
| `features.media_servers.emby` | Whether an Emby server is connected |
| `features.subtitles` | Sorted subtitle provider ids configured, such as `opensubtitles`; empty list when none |
| `features.notifications` | Sorted notification provider ids configured, such as `discord`; empty list when none |
| `features.live_tv` | Sorted Live TV provider types configured, such as `m3u` or `stalker`; empty list when none |
| `features.music` | Whether a music library or track is present |

## What is never sent

- Titles, filenames or file paths
- Library sizes, catalog counts or watch history
- User names, email addresses, passwords or API keys
- Indexer, download client, media server, subtitle provider or notification names or addresses
- Downloads, requests, watchlists, smart lists or cleanup rules
- GPU serial numbers, device paths, host names, machine IDs, serial numbers or MAC addresses
- Your IP address is not included in the report

## Choosing what to send

Only the base install metadata (`schema_version`, `report_id`, `version`, `install`, `age`,
`platform` and `arch`) and `install_id` are always included. Every install gets its installation ID
when Cinephage first starts, before any account exists; it stays with the install and is what ties
weekly reports from one install together, so it cannot be omitted. Every other row
in the settings preview has a checkbox, and sections with more than one optional row have
**Omit all**: untick a row to leave it out.

An omitted row is absent from the JSON and its key is listed in `omitted`. The preview shows
**User omitted** in its place. If every field in a group is omitted, that group's object is left
out too. The keys are:

- `system.os` (covers `distro` and `os_version`), `system.kernel`, `system.cpu_model`,
  `system.cores`, `system.memory_gb`, `system.gpu`
- `runtime.node`, `runtime.ffmpeg`, `runtime.database_schema_version`
- `playback.transcode_acceleration`, `playback.hardware_decode`, `playback.hardware_tonemap`,
  `playback.adaptive_bitrate`
- `features.cinephage_network`, `features.indexers`, `features.download_clients`,
  `features.media_servers`, `features.subtitles`, `features.notifications`, `features.live_tv`,
  `features.music`

Changing a checkbox is saved immediately and the preview and exact message update to match.

## Sending and retries

The app checks hourly and sends at most one report per calendar week (UTC), at a random time in the
first five days of the week. A failed send is retried the next day with the same `report_id`. The
last time a report was accepted is shown in the settings section.

## Turning it off

Turn off **Telemetry** in **Settings → Instance → General**. No further reports are sent; the
installation ID stays with the install and your omitted-row choices are remembered. Turning it back
on resumes reports with the same installation ID.
