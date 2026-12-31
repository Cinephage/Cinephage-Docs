---
title: Integrations
description: Connect indexers, download clients, captcha solving, subtitles, media servers and notifications to Cinephage.
---

# Integrations

Cinephage does two jobs with other software: it asks for releases, and it hands finished files to
your library. Every page in this section is one of those two jobs, or a service that observes the
result.

## The chain a download follows

1. A monitored movie, episode or album becomes due. Cinephage searches every enabled indexer that
   allows automatic searches.
2. Releases come back with size, seeders, and parsed quality. Your quality profile and custom
   format scores decide which one wins.
3. The chosen release is sent to a download client: magnet, torrent file, NZB, or a debrid provider.
4. The client fetches it. Cinephage polls the client for progress and health.
5. When the download finishes, Cinephage imports the files into the root folder, renaming them to
   your naming scheme, and tells your media server.

Each step depends on the one before it. A search with no indexer returns nothing; a grab with no
download client fails with `No enabled torrent download client configured` or `No enabled usenet
download client configured`; a download whose paths Cinephage cannot see never imports.

## What connects where

| Integration | Role | Configured at | Documentation |
|---|---|---|---|
| Indexers | Ask trackers and Usenet indexers for releases | Settings → Acquisition → Indexers | [Indexers](/integrations/indexers) |
| Download clients | Fetch the release: torrent, Usenet, debrid, Soulseek | Settings → Acquisition → Download Clients | [Download clients](/integrations/download-clients) |
| Captcha solver | Answer Cloudflare and similar challenges on protected indexers | Settings → Acquisition → Captcha Solver | [Captcha solver](/integrations/captcha) |
| NNTP servers | Connect to a Usenet provider directly, for NZB streaming | Settings → Acquisition → NNTP Servers | [Streaming](/integrations/streaming) |
| Metadata providers | Movie, TV and music metadata | Settings → Connections → Metadata Providers | [Metadata](/integrations/metadata) |
| Subtitle providers | Fetch subtitles for imported files | Settings → Library → Languages & subtitles → Subtitle Providers | [Subtitles](/integrations/subtitles) |
| Media servers | Library refresh and playback targets | Settings → Connections → Media Servers | [Media servers](/integrations/media-servers) |
| Notifications | Send events to Discord, webhooks, email and others | Settings → Connections → Notifications | [Notifications](/integrations/notifications) |
| Streaming | Play from hosted or self-run sources without a download client | Settings → Library → File Management → Extraction Cache | [Streaming](/integrations/streaming) |

## The minimum that works

For a working acquisition pipeline you need three things:

1. **One indexer.** Any public tracker definition that ships with the app will do while you set the
   rest up.
2. **One download client.** Pick the client you already run; each client page lists the exact
   fields it needs.
3. **A path both processes can see.** Cinephage imports by reading the finished file from disk. If
   the client writes to `/downloads` inside its own container and Cinephage cannot read that path,
   the import fails even though the download succeeded. The fix is either a shared mount or the
   path mapping on the client entry, explained on [Download clients](/integrations/download-clients).

Everything else is optional. Subtitles, notifications, media servers and streaming can be added
later without touching what already works.

## What you can mix

- **Torrent and Usenet together.** Searches cover both protocols; each grab goes to the client that
  speaks the release's protocol. Nothing needs to be configured twice.
- **Several clients of the same protocol.** Cinephage picks one per grab by priority, so a second
  torrent client is a fallback rather than a load balancer.
- **Debrid instead of a torrent client.** A debrid provider fetches the torrent on its own servers
  and Cinephage writes the finished file straight into the root folder. See
  [Other clients](/integrations/download-clients/others).
- **Soulseek for music only.** slskd is the one client that speaks peer-to-peer file transfer rather
  than BitTorrent or NNTP, and music is the only content type it is used for.

## The order to set them up

Setting integrations up in the wrong order produces confusing results, because the app can only tell
you what is missing once the thing before it exists.

1. **Metadata first.** The TMDB key from the setup wizard is what makes titles searchable. See
   [Metadata](/integrations/metadata).
2. **A download client second.** Connect it and run **Test connection** before anything writes to
   it. A client that fails its test will also fail every grab.
3. **Shared storage third.** Mount the client's download folder into Cinephage at the same path, or
   decide the path mapping now. Both are described on
   [Download clients](/integrations/download-clients).
4. **Indexers fourth.** Add one, test it, and run a manual search from a movie page before adding
   ten more.
5. **Everything else as needed.** Subtitles, notifications, media servers and streaming do not
   affect whether a grab works.

If you already run a full stack, the equivalent of this order is: point Cinephage at your existing
download client and indexer definitions, then let it take over searching and importing rather than
rebuilding the setup from scratch.

## Shared folders

The most common integration problem is a path that exists in one container and not the other.
Cinephage needs to read the folder your client writes to. Mount it at the same path in both, and the
path mapping fields can stay empty:

```yaml
services:
  cinephage:
    volumes:
      - ./config:/config
      - /mnt/media:/mnt/media
      - /mnt/downloads:/mnt/downloads
  qbittorrent:
    volumes:
      - ./qbittorrent:/config
      - /mnt/downloads:/downloads
```

Here the two containers disagree about the name - the client calls it `/downloads`, Cinephage calls
it `/mnt/downloads` - so the client entry needs `Client Path: /downloads` and
`Local Path: /mnt/downloads`. If both mounts used `/mnt/downloads`, no mapping would be needed at
all, which is the simpler arrangement and the one worth choosing when you are setting the stack up
rather than fixing it later.

## Testing and health

Every integration page in this section that has credentials also has a **Test connection** action,
and the behaviour is consistent:

- The test runs against the values currently in the form, saved or not.
- It reports what the service said - version, save path, categories, warnings - rather than a bare
  pass or fail.
- It does not change the service's configuration; the only state it creates is a login session or
  daemon connection on a client that requires one.
- Failures are rewritten into plain sentences, so "connection refused" arrives as an instruction
  rather than an errno.

Once saved, each integration keeps a health state that survives restarts. Indexers and download
clients show **Healthy**, **Degraded**, **Unhealthy** or **Disabled** - an indexer can also show
**Quota reached** - and the hover text carries the failure count and the last failure time. A quiet
`Degraded` badge is worth checking before you debug a grab failure, because an unreachable client
explains it completely.

### All integrations on one page

**System → Monitoring → Integration health** lists every indexer, download client, media server,
notification connection, usenet server, subtitle provider and Live TV account, grouped by type. Each
row shows a status, the last check, the last success, the failures in a row and the last error, and
links to that integration's settings page. **Problems only** hides everything that is fine.

| Status | Meaning |
|---|---|
| **Healthy** | The last test or request worked |
| **Warning** | It answers, but something is wrong: an indexer quota is used up, a subtitle provider is rate limited, or a Live TV account's channel or EPG sync failed |
| **Failing** | The last test failed, or requests to it keep failing |
| **Never tested** | It has a test that has never run |
| **Disabled** | Switched off; the row still shows the last known state |

Opening the page contacts nothing: it reads the state Cinephage already stored. **Test** runs the same
check as the integration's own settings page and saves the result the same way. Testing a notification
connection sends a real test message.

The Radarr and Sonarr compatible `health` endpoints report the same problems, see
[Migration](/system/migration#what-health-reports).

The tasks that use these integrations - searches, grabs, imports, health checks - are listed on
[Tasks and logs](/system/tasks-and-logs), which is also where a failed run leaves its error.

## Where to look when a grab fails

The Activity page keeps the search and grab history, including the indexer that returned a release
and the client it was sent to. See [Activity](/libraries/activity).

The failure is usually one of four things:

| Symptom | Usual cause | Page |
|---|---|---|
| Search returns no results at all | No enabled indexer, or all of them failing health checks | [Indexers](/integrations/indexers) |
| Search returns results but nothing is grabbed | Quality profile rejects every release, or the release is blocklisted | [Blocklist](/quality/blocklist) |
| Grab fails immediately | No client for that protocol, or the client rejected the release as a duplicate | [Download clients](/integrations/download-clients) |
| Download completes but never imports | Path mapping, or the client's category save path is outside the mapped folder | [Download clients](/integrations/download-clients) |

Per-client failure messages and what they mean are on each client page; a general checklist is on
[Troubleshooting](/system/troubleshooting).
