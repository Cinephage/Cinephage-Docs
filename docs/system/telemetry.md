---
title: Telemetry
description: The optional weekly report Cinephage can send, what every field means and how to turn it on or off.
---

# Telemetry

Cinephage does not send usage data unless an administrator turns telemetry on. The setting is in
**Settings → System → General**, in the **Telemetry** section. It is off by default, and turning it
off deletes the installation ID.

When it is on, Cinephage sends one small JSON report a week to
`https://api.cinephage.net/api/v1/count`. The exact report is shown in the settings section before
and after you turn it on.

## What is in the report

| Field | Value |
|---|---|
| `schema_version` | Always `1` |
| `report_id` | Random UUID for this report; repeated if the send is retried |
| `install_id` | Random UUID for this install, created when telemetry is turned on and deleted when it is turned off |
| `version` | Release number such as `1.2.3`; development builds send `dev` |
| `install` | `docker`, `unraid`, `proxmox`, `podman`, `kubernetes`, `native` or `other` |
| `age` | `0-1w`, `1-4w`, `1-6m` or `6m+`, from the first account's creation date |
| `platform` | `linux`, `windows`, `macos` or `other` |
| `arch` | `x64`, `arm64` or `other` |
| `system.distro` | `debian`, `ubuntu`, `unraid`, `alpine`, `truenas`, `synology`, `fedora`, `rhel`, `arch`, `windows`, `macos` or `other` |
| `system.os_version` | Simple version from os-release such as `13` or `24.04`; null when unknown |
| `system.kernel` | Linux kernel major.minor such as `6.18`; null off Linux |
| `system.cpu_model` | First CPU model string, capped at 80 characters |
| `system.cores` | Logical CPUs available to the process |
| `system.memory_gb` | Total memory rounded to whole GB |
| `system.gpu` | GPU vendors with a device visible to the app (`intel`, `amd`, `nvidia`); may be empty |
| `features.cinephage_network` | Whether the Cinephage Network connection is enabled and has a key |
| `features.indexers` | Whether at least one indexer is configured |
| `features.download_clients` | Whether at least one download client is configured |
| `features.media_servers.jellyfin` | Whether a Jellyfin server is connected |
| `features.media_servers.plex` | Whether a Plex server is connected |
| `features.media_servers.emby` | Whether an Emby server is connected |
| `features.subtitles` | Whether at least one subtitle provider is configured |
| `features.notifications` | Whether at least one notification channel is configured |
| `features.live_tv` | Whether at least one Live TV account is configured |
| `features.music` | Whether a music library or track is present |

## What is never sent

- Titles, filenames or file paths
- Library sizes, catalog counts or watch history
- User names, email addresses, passwords or API keys
- Indexer, download client, media server, subtitle provider or notification names or addresses
- Downloads, requests, watchlists, smart lists or cleanup rules
- Host names, machine IDs, serial numbers or MAC addresses
- Your IP address is not included in the report

## Sending and retries

The app checks hourly and sends at most one report per calendar week (UTC), at a random time in the
first five days of the week. A failed send is retried the next day with the same `report_id`. The
last time a report was accepted is shown in the settings section.

## Turning it off

Turn off **Telemetry** in **Settings → System → General**. The installation ID is deleted and no
further reports are sent. Turning it back on creates a new installation ID.
