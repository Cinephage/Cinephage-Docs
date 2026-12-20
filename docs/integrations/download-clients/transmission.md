---
title: Transmission
description: Connect Transmission over its RPC interface, and understand how labels, download directories and seed limits behave.
---

# Transmission

Transmission has no category system. Cinephage works with what it does have: labels, and a download
directory per torrent. That is enough to keep movies and TV apart, but the mechanics differ from
qBittorrent in ways that matter when you are debugging an import.

## Connection

Add it at **Settings → Integrations → Download Clients → Add Download Client → Transmission**.

| Field | Value |
|---|---|
| **Name** | Anything; defaults to `Transmission` |
| **Host** | Hostname or IP, no scheme |
| **Port** | `9091` by default |
| **Username** | RPC username, if you set one |
| **Password** | RPC password |
| **Use SSL** | On if you front it with HTTPS |
| **Enabled** | Keep on |
| **Use URL Base** / **URL Base** | For reverse proxies and subfolder installs |

The URL base is joined with the RPC path, so the real endpoint depends on what you enter:

| URL Base | Endpoint used |
|---|---|
| empty | `http://host:9091/transmission/rpc` |
| `transmission` | `http://host:9091/transmission/rpc` |
| `proxy/transmission` | `http://host:9091/proxy/transmission/rpc` |
| `…/rpc` | used as given |

If Transmission answers a request with `409` - which is how it issues its session id - Cinephage
retries once with the `X-Transmission-Session-Id` it received. You do not need to do anything
about this; it is normal on the first request of a connection.

## Categories as labels

**Movies** and **TV Shows** are sent as the torrent's label list, one label per torrent:

- On add, the label is set to the category value.
- On an imported download, the label is replaced by the post-import category, if one is configured.

Transmission does not register labels anywhere, so there is no category creation step and nothing to
pre-create. The category list shown during a connection test is every label already in use on
the client, which is why a fresh Transmission shows an empty list.

The client form's **Movies** and **TV Shows** values default to `movies` and `tv`. Changing them
does not rename labels on existing torrents; it only affects what new grabs send.

## Download directories

This is where Transmission differs most from qBittorrent. Cinephage derives a directory per grab:

1. If a save path was resolved for the grab, it is sent as `download-dir`.
2. Otherwise, if the category is set, Cinephage reads Transmission's own `download-dir` and appends
   the category: `/downloads` plus `movies` becomes `/downloads/movies`.
3. If the default cannot be read, the torrent is added with no directory and Cinephage logs that it
   fell back to a label-only grab.

The second case is the one to plan for: it means the torrent lands in a subfolder named after the
category whether or not that folder exists yet, and that folder is inside Transmission's default
download directory. Point **Client Path** at that default directory and the importer sees every
category subfolder without extra mapping.

:::note
Because the directory is derived from the category, renaming a category in Cinephage does not move
existing torrents. New grabs go to the new folder, and old ones stay where they are until you move
them yourself.
:::

## What Cinephage sends when it adds a torrent

| Argument | Value |
|---|---|
| `metainfo` | The `.torrent` file, base64-encoded, when one is available |
| `filename` | The magnet URI or download URL, when there is no torrent file |
| `download-dir` | The resolved save path, or the default directory plus the category |
| `labels` | One label: the category name |
| `paused` | True when **Start As** is Pause |
| `seedRatioMode` / `seedRatioLimit` | Single-torrent ratio, or unlimited |
| `seedIdleMode` / `seedIdleLimit` | Single-torrent idle limit in minutes, or unlimited |

If **Start As** is Pause, `paused` is true; **Force** in the form is not forwarded for a torrent.

Optional **Recent** priority is sent as `bandwidthPriority = 1` for High or Force.

File selection for episode grabs is sent as `files-wanted` and `files-unwanted`, which requires the release to have file indices - a magnet still fetching metadata has none yet, and the client says so rather than guessing.

## Seeding and removal

Cinephage maps Transmission's own seed settings rather than inventing its own:

- A ratio limit is applied as `seedRatioMode: SINGLE` with `seedRatioLimit`, or `UNLIMITED` when the
  resolved goal is negative.
- A time limit is applied as `seedIdleMode: SINGLE` with `seedIdleLimit` in minutes, or `UNLIMITED`.

A torrent that is still seeding is never removable, and its files are not moved: the import
hardlinks or copies instead. Once it is finished and no longer seeding, and its limits are met, the
queue row becomes removable and **Remove completed downloads from client once seed goals are met**
decides whether Cinephage deletes it.

Transmission has no "stalled" state of its own. Cinephage infers one: a download that is still
fetching metadata, or whose peers and web seeds are sending nothing, is treated as stalled so the
stalled timeouts and the dead-torrent check apply. Without that, a dead torrent in Transmission
would sit at 0% forever.

## Test connection

The test calls `session-get` and `torrent-get`, and reports:

- Transmission's version and RPC version.
- The session `download-dir`, which is the value **Client Path** should match.
- Every label currently in use, sorted.

There is no write during a test: no label is created, no directory is touched.

## Common failures

| What you see | Cause and fix |
|---|---|
| `Authentication failed. Check username/password or API key.` | RPC credentials wrong, or `rpc-authentication-required` is on and Cinephage has no username |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Wrong port, RPC disabled, or HTTPS against a plain RPC port |
| `Download client API endpoint not found. Check host, port, and URL base path.` | **URL Base** producing `/proxy/transmission/transmission/rpc` when the proxy already strips the prefix |
| `Transmission session negotiation failed` | Something between Cinephage and Transmission is stripping the `X-Transmission-Session-Id` response header - usually a proxy that caches or rewrites headers |
| Files arrive in `/downloads/movies` but never import | **Client Path** points at `/downloads/movies` instead of `/downloads`, so the category subfolder is not part of the mapped path |
| Torrents vanish from the queue as failures | Transmission is set to remove torrents when goals are met; Cinephage cannot track a torrent it can no longer see |

The last one is worth setting deliberately: give Transmission no ratio limit of its own, and let the
per-torrent limits Cinephage sends decide, so removal happens on Cinephage's terms.
