---
title: Download clients
description: Supported download clients, the fields each one needs, and how categories, path mapping and client selection work.
---

# Download clients

A download client does the fetching. Cinephage talks to it over its own HTTP API, adds releases,
polls progress, and imports what lands on disk.

Configure them at **Settings → Integrations → Download Clients**.

## Supported clients

| Client | Protocol | Default port | Authentication | Categories | Per-grab priority | Seeding limits |
|---|---|---|---|---|---|---|
| [qBittorrent](/integrations/download-clients/qbittorrent) | Torrent | 8080 | Username + password | Yes | Yes | Yes |
| [Transmission](/integrations/download-clients/transmission) | Torrent | 9091 | Username + password | Labels | Yes | Yes |
| [Deluge](/integrations/download-clients/deluge) | Torrent | 8112 | Password (username optional) | Labels | Yes | Yes |
| [rTorrent](/integrations/download-clients/rtorrent) | Torrent | 8080 | Username + password | Custom field | No | Yes, app-side |
| aria2 | Torrent | 6800 | RPC secret | No | No | Yes, ratio and time at add |
| [SABnzbd](/integrations/download-clients/sabnzbd) | Usenet | 8080 | API key | Yes | Yes | No |
| [NZBGet](/integrations/download-clients/nzbget) | Usenet | 6789 | Username + password | Yes, must exist | Yes | No |
| slskd | Soulseek | 5030 | API key | Destination folder | No | No |
| Debrid providers | Debrid | 443 | API token | No | No, provider order instead | No |

The five debrid providers — Real-Debrid, TorBox, Debrid-Link, AllDebrid and Premiumize — are covered
on [Other clients](/integrations/download-clients/others), along with aria2 and slskd.

Streaming is not a download client. `.strm` playback and direct NZB streaming are configured on
[Streaming](/integrations/streaming), and the NNTP servers used for streaming are under
**Settings → Integrations → NNTP Servers**.

## What each protocol can do

| Capability | Torrent clients | Usenet clients | Debrid | slskd |
|---|---|---|---|---|
| Add by magnet or info hash | Yes | No | Yes | No |
| Add by file (`.torrent`, `.nzb`) | Yes | Yes | No | No |
| Report swarm health (seeders, availability) | Yes | No | No | No |
| Per-file selection inside a pack | Yes, varies | No | Provider-side | No |
| Retry a failed download | No | SABnzbd | No | Yes, re-requests the batch |
| Leaves files with the client after import | Yes, while seeding | No | No, files are written into the library | No |

Two rows are worth explaining. **Per-file selection** is how an episode grab takes one file out of a
season pack. **Debrid** never leaves a copy behind: the provider downloads the torrent on its own
servers and Cinephage writes the finished file into the root folder.

## Add a client

1. Select **Add Download Client**.
2. Pick the client type from the grid; the port and name fill with that client's defaults.
3. Fill **Connection**: **Name**, **Host**, **Port**, credentials, **Use SSL**, **Enabled**, and
   **Use URL Base** if the client is served under a path prefix. The **URL Base** field takes the
   prefix only, not a full URL — `sabnzbd`, not `http://host:8080/sabnzbd`.
4. Fill **Categories** — which category name a movie and a TV grab should use.
5. Fill **Path Mapping** — what the client calls the download folder, and what Cinephage calls it.
6. Adjust **Download Behavior**, **Stalled downloads** and **Dead torrents** as needed.
7. Select **Test connection**, then save.

Credentials are shown in the form the client actually uses. SABnzbd and slskd get a single **API
Key** field; every other client gets **Username** and **Password**. When editing, a blank password
field keeps the stored one.

### Connection fields

| Field | Notes |
|---|---|
| **Name** | Free text, used everywhere the client is referenced. Length is capped and the counter turns red one character over |
| **Host** | Hostname or IP as Cinephage sees it. Do not include `http://` |
| **Port** | Defaults per client; change it if the client listens elsewhere |
| **Use SSL** | Switches the URL scheme to HTTPS. This is not the same as trusting a self-signed certificate |
| **Enabled** | A disabled client is skipped for grabs but keeps its queue rows |
| **Use URL Base** / **URL Base** | Path prefix added after host and port, for reverse proxies and subfolder installs |

## Categories

A category is the name Cinephage attaches to a release in the client. It serves two purposes: the
client can apply its own save path and post-processing per category, and the download monitor can
filter the client's queue by it.

The form has **Movies** and **TV Shows** fields, defaulting to `movies` and `tv`. The value is sent
with every grab; whether the client needs it to exist beforehand depends on the client:

| Client | Category mechanism | Created by Cinephage |
|---|---|---|
| qBittorrent | Category, with its own save path | No, it must already exist |
| Transmission | First label on the torrent | No, labels are free-form |
| Deluge | Label plugin | Yes, through `label.add` |
| rTorrent | The `d.custom1` field, the label ruTorrent shows | No, there is nothing to register |
| SABnzbd | Category | No, it must already exist in SABnzbd |
| NZBGet | Category name | No, it must already exist in NZBGet |
| aria2 | None | Not applicable |
| slskd | The destination folder under its downloads directory | Created on first transfer |

:::warning
A category's save path in the client is only honoured if the client is configured to apply it. In
qBittorrent that means automatic torrent management; with it off, the torrent uses its own save path
and the category's path is ignored. See [qBittorrent](/integrations/download-clients/qbittorrent).
:::

Music is the exception. Music grabs read a music category from the client's category map, and the
client form has no field for it; a music grab through a torrent or Usenet client therefore
fails with `Download client "…" has no music category configured`. Soulseek grabs avoid the problem
because slskd takes an explicit destination folder instead of a category.

## Path mapping

Cinephage imports by opening the finished file. When the client runs in a different container or on
a different machine, the path it reports (`/downloads/Movie.2024/…`) does not exist on the Cinephage
host (`/mnt/media/downloads/Movie.2024/…`). Path mapping bridges the two.

| Field | Filled with |
|---|---|
| **Client Path** | The folder as the client reports it, e.g. `/downloads` |
| **Local Path** | The same folder as Cinephage sees it, e.g. `/mnt/media/downloads` |

For SABnzbd the section is labelled **Completed Download Folder**, and a second **Temporary
Download Folder** pair appears for its incomplete directory. The temp pair disappears in mount mode,
where there is no separate incomplete location.

Behaviour, in order:

1. Both paths set and the client's path starts with the remote path: exact mapping, the remainder is
   appended to the local path.
2. Both set but the client reports a path already under the local path: passed through unchanged,
   which is the normal case for a client on the same host.
3. Neither matching: Cinephage falls back to a heuristic that aligns common folder names
   (`/downloads`, `/data`, `/torrents`, `/complete`, `/finished`, `/media`) and logs that it guessed.
   A guess can import from the wrong directory, so it is worth fixing rather than living with.

One caveat belongs with this: a category in the client that points outside the mapped folder hides
the files from the importer, which is why music grabs send an explicit save path instead.

## How a client is chosen for a grab

Each release has a protocol. Cinephage asks for an enabled client that speaks it:

- **Torrent** releases go to an enabled torrent client.
- **Usenet** releases go to an enabled Usenet client.
- **Debrid** is offered separately: the enabled provider with the lowest priority number wins, after
  excluding providers restricted away from the release's content type (Movies or TV Shows).
- **Soulseek** requests always go to slskd, since it is the only client that can serve them.

For torrents and Usenet, the client with the lowest priority is used. The priority field is only
shown in the form for debrid providers, so with several torrent clients the one added first wins;
the others are spares. If no enabled client exists for the protocol, the grab fails with
`No enabled torrent download client configured` or the Usenet equivalent, and nothing is queued.

Retries stay on the client that held the download, and debrid retries stay on the provider that
started them, so a failed grab does not silently move to a different client mid-flight.

## Seeding and removal

Torrent clients leave the data in place after the download finishes. Cinephage treats a torrent
differently depending on its state:

| Torrent state | Can Cinephage move the files? | Can it remove the torrent? |
|---|---|---|
| Downloading | No | No |
| Completed, still seeding | No, the import hardlinks or copies instead | No |
| Paused after reaching its seed goal | Yes | Yes, if removal is allowed |

The import therefore hardlinks when the filesystem allows it and falls back to a copy, logging
`Copied instead of hardlinked: …`, so a seeding torrent keeps its source and the library gets a path
of its own.

Once a torrent has met its goals and paused, **Remove completed downloads from client once seed goals
are met** decides what happens next. New clients are created with this on; debrid clients are
created with it off. When it is on, Cinephage deletes the torrent and asks the client to delete its
data — the imported file is already in the library and is not affected.

Seed goals come from the first of these that applies:

1. A minimum the release itself declares (a tracker's stated requirement).
2. The indexer's **Seed Ratio** / **Seed Time** / **Pack Seed Time**.
3. The larger of the definition's declared floor and the client's own **Seed ratio goal** and **Seed
   time goal (minutes)**. Empty client goals mean the tracker's rule governs.

:::note
rTorrent is the exception: it has no per-torrent stop-at-ratio command, so its goals are evaluated
app-side from the client's own fields and indexer-level overrides are not applied.
:::

## Download behaviour

| Field | Effect |
|---|---|
| **Recent** | Priority for newly added grabs: Default, High or Force |
| **Older** | Stored for older releases; the grab path currently sends **Recent** only |
| **Start As** | Start the torrent immediately or **Pause** it. The form also offers **Force**, but the grab path only acts on **Pause**; use **Recent** priority Force to force-start |
| **Download pieces sequentially** | qBittorrent only: adds the torrent with sequential download enabled, which matters for streaming a file while it downloads |

## Stalled and dead downloads

The thresholds below are global settings, not per-client ones: they are edited from the download
client dialog, where both sections are marked **global**, and they apply to every client. A slow
private tracker cannot be given a gentler timeout than a public one.

**Stalled downloads** judge a download that is making no progress:

| Field | Default |
|---|---|
| **Progress threshold (%)** | 1 |
| **Timeout ≤ threshold (min)** | 4320 (3 days) |
| **Timeout > threshold (min)** | 20160 (14 days) |
| **Blocklist duration (hours)** | 72, or permanent |

A download at or below the threshold gets three days because torrents routinely resume when a
seeder returns. One above it gets two weeks. When the timeout passes, the download is removed, the
release is blocklisted for the configured period, and the title is searched again.

**Dead torrents** judge a download that cannot finish at all:

| Field | Default |
|---|---|
| **Detect dead torrents** | On |
| **Grace after adding (min)** | 60 |
| **Metadata wait (min)** | 60 |
| **No progress for (min)** | 360 |
| **Checks in a row** | 3 |
| **Private trackers** | Warn only |

A torrent with no seeds, or with less than one full copy in the swarm, that moves no bytes for six
hours is failed, blocklisted and searched again. Checks are about ten minutes apart, and nothing is
judged in the first hour. Private trackers default to **Warn only** because removing early is a hit
and run; switch it to **Remove like public torrents** only on trackers that allow it.

The blocklist itself is on [Blocklist](/quality/blocklist).

## Test connection

**Test connection** saves nothing and answers three questions at once: can Cinephage reach the
client, are the credentials accepted, and does the client report a usable save path and category
list. Most clients return their version, API version and save path; SABnzbd adds disk space and its
own warnings, shown verbatim.

The messages are normalised before they reach the UI:

| Message | Usual cause |
|---|---|
| `Authentication failed. Check username/password or API key.` | Wrong credentials, or a reverse proxy answering the login page |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Client not listening on that interface, wrong port, or SSL where the client speaks plain HTTP |
| `Connection timed out. Verify the service is online and reachable.` | Firewall dropping packets, or the client hung |
| `Download client API endpoint not found. Check host, port, and URL base path.` | URL base missing or wrong — `sabnzbd` vs `/sabnzbd/` |
| `Download client returned a server error. Check service health and try again.` | The client is up but failing internally |

## Health

The client list keeps a per-client health state, persisted across restarts:

| Badge | Meaning |
|---|---|
| **Healthy** | Last checks succeeded |
| **Degraded** | One or more recent failures, last failure time on hover |
| **Unhealthy** | Three or more consecutive failures |
| **Disabled** | Switched off by you |

A client that fails repeatedly is not disabled automatically: grabs still go to it and the failure
shows on the queue row, so a `Degraded` badge with a recent failure means the client is unreachable
rather than the release being bad.
