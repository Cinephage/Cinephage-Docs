---
title: rTorrent
description: Connect rTorrent through its XML-RPC endpoint, and understand how labels, directories and seed goals are handled app-side.
---

# rTorrent

rTorrent has no web interface of its own; what you connect to is its XML-RPC endpoint, usually
published by ruTorrent or a similar front end. Cinephage speaks XML-RPC over HTTP, which is what
that endpoint gives it.

## Connection

Add it at **Settings → Integrations → Download Clients → Add Download Client → rTorrent**.

| Field | Value |
|---|---|
| **Name** | Anything; defaults to `rTorrent` |
| **Host** | Hostname or IP of the RPC endpoint |
| **Port** | `8080` by default, the usual ruTorrent port |
| **Username** | HTTP basic auth user for the endpoint |
| **Password** | HTTP basic auth password |
| **Use SSL** | On if the endpoint is served over HTTPS |
| **Enabled** | Keep on |
| **Use URL Base** / **URL Base** | For a ruTorrent install under a path, or a custom RPC path |

The path is built from the URL base:

| URL Base | Endpoint used |
|---|---|
| empty | `http://host:8080/RPC2` |
| `rutorrent` | `http://host:8080/rutorrent/RPC2` |
| `…/RPC2` | used as given |
| `…/action.php` | used as given, for ruTorrent installs that expose the RPC through PHP |

Credentials are sent as HTTP basic auth on every call, so they are the ones protecting the RPC
endpoint, not any rTorrent user configuration.

:::note
This client talks HTTP XML-RPC. A bare rTorrent listening on an SCGI socket, with no HTTP front end,
is not reachable this way: put ruTorrent (or another HTTP-to-SCGI bridge) in front of it first.
:::

## Categories

rTorrent has no category registry. Cinephage uses the `d.custom1` field, which is the label ruTorrent
shows and filters on:

- On load, `d.custom1.set=<category>` is passed as an extra command, so the torrent has its label
  from the moment it starts.
- If the hash is not known at load time, the label is also applied afterwards once the torrent
  appears.
- The category list Cinephage shows is the set of `d.custom1` values already present on the
  client. There is nothing to create, and an empty list is normal on a fresh rTorrent.

Because the label lives in `d.custom1`, other tools that use that field - ruTorrent's own label
plugin, ratio rules, autotools - will see Cinephage's categories. That is usually what you want, but
it does mean renaming a category in Cinephage does not rename anything already loaded.

## Directories

rTorrent's default download directory comes from `directory.default`. A per-grab directory is
applied differently from the other clients, and the difference matters:

:::warning
`d.directory.set` after a torrent is loaded does not move data that has already been written. So
Cinephage sets the directory as part of the load command itself, at the same moment the torrent is
added, instead of adjusting it afterwards.
:::

The order is:

1. An explicitly resolved save path wins.
2. Otherwise the category is appended to `directory.default`: `/downloads` plus `movies` becomes
   `/downloads/movies`.
3. If the default cannot be read, the load goes ahead without a directory and Cinephage logs that it
   fell back to label-only - the torrent then lands in rTorrent's own default, which may be outside
   your mapping.

Point **Client Path** at `directory.default` so every category subfolder sits inside the mapped
path.

## Seeding goals

rTorrent is the odd one out on seeding. It has no per-torrent stop-at-ratio command over XML-RPC, so
Cinephage cannot push a ratio into the client the way it does for qBittorrent or Transmission.

Instead:

- The **Seed ratio goal** and **Seed time goal (minutes)** on the client entry are read by
  Cinephage and evaluated app-side against the values rTorrent reports.
- Per-grab overrides from an indexer are not applied to this client. A tracker with a strict ratio
  floor needs that floor entered on the client entry itself.
- While the torrent seeds, the import hardlinks or copies, so the library is never at risk from the
  client's own cleanup.

For a private tracker where the ratio matters, set the goal here explicitly. Leaving it empty means
nothing enforces the tracker's rule.

## Test connection

The test calls four things and reports what they return:

- `system.client_version` - the rTorrent version.
- `system.api_version` - informational, and tolerated if the build does not answer.
- `directory.default` - the default save path.
- The existing torrents' labels, as the category list.

rTorrent builds differ in method names; where `system.client_version` fails, the client retries the
`.get` variant before giving up.

## Common failures

| What you see | Cause and fix |
|---|---|
| `rTorrent authentication failed: Invalid credentials` | The RPC endpoint wants basic auth that Cinephage did not send, or sent wrongly |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Wrong port, the web front end is down, or HTTPS against plain HTTP |
| `Download client API endpoint not found. Check host, port, and URL base path.` | **URL Base** not matching where the front end publishes `RPC2` |
| `No supported rTorrent RPC method succeeded` | The endpoint answers but does not accept the load methods this client uses; usually an SCGI or PHP bridge that is not passing XML-RPC through |
| `rTorrent RPC fault: …` | rTorrent rejected the command itself; the fault text is from rTorrent |
| Torrents load but have no label | `d.custom1` is being cleared by a ruTorrent plugin or autotools rule |
| Files land in the default directory, not a category folder | `directory.default` could not be read, so the load went ahead without a directory |

rTorrent reports no priority, so the **Recent** and **Start As** values have no effect beyond pausing
a torrent that was added to start immediately.
