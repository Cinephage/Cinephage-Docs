---
title: Migration
description: Moving from Radarr and Sonarr, and what the Radarr, Sonarr and Prowlarr compatible APIs do and do not cover.
---

# Migration

"Migrate to Cinephage" means two separate things, and it is worth deciding which one you want before you
start:

1. **Replace** Radarr and Sonarr. Cinephage takes over the libraries, the indexers and the download
   clients, and the old apps get switched off.
2. **Coexist.** Cinephage runs alongside them, and satellite tools that speak the arr API talk to
   Cinephage through the compatibility layer instead.

For the first, **System → Maintenance → Imports** does most of the work, from the running apps. It
does not read a backup file, so import before you switch them off.

## What carries over

Being explicit about this saves a wasted afternoon:

| Thing | Carried over? |
|---|---|
| Media files and folder layout on disk | Yes - it is the same disk |
| Hardlinks shared with your download folders | Yes, if the container paths are identical |
| Titles, years, TMDB IDs from folder names | Yes, read during the library scan |
| `.nfo` and artwork sidecars | Yes, but Cinephage regenerates rather than reads them |
| Root folders | Yes, with the import |
| Titles with their folder, quality profile and monitoring | Yes, with the import |
| Quality profiles with the custom formats they score | Yes, with the import. Formats Cinephage cannot express are listed and left out |
| Download clients | Yes, with the import, but you type their passwords again: the apps do not give them away |
| Naming formats | Yes, with the import. Parts without an equivalent are listed and left out |
| Delay profiles | Yes, with the import. What works differently is listed |
| Blocklist | Yes, with the import, for the titles that are in Cinephage |
| Indexers | No - re-enter them (Cardigann-format YAML definitions are supported) |
| Tags, size limits | No - recreate them. Tags only decide which title gets which delay profile |
| History, queue | No |
| Radarr/Sonarr database, backup zip, API keys | No - nothing reads them |
| Request history of Seerr | Yes, from a copy of its database: see [Coming from Seerr](/libraries/requests#coming-from-seerr) |

The `Backup` command in the arr API is accepted for compatibility and reported as completed, but it does
nothing: Cinephage's own backup needs a passphrase that an automated command cannot supply.

## Replacing Radarr and Sonarr

### 1. Note what you have

From the outgoing apps, write down:

- The address and API key of Radarr and of Sonarr (**Settings → General** there).
- The passwords or API keys of the download clients.
- Indexers, with their API keys and any per-indexer limits.

### 2. Install Cinephage with the same path mapping

This is the step people skip, and it is the one that decides whether imports are instant or copy
everything. Mount downloads and media at the **same container paths** the old app used. If Radarr saw
`/downloads` and `/movies`, give Cinephage `/downloads` and `/movies` too - same paths, same filesystem.

If the paths differ, every import becomes a full copy across filesystems, and an existing library built
from hardlinks becomes two copies of everything.

### 3. Import from Radarr and Sonarr

**System → Maintenance → Imports**, one app at a time.

1. Enter the address and the API key, and select **See what can be imported**. The app is only read, and
   neither is kept.
2. **Root folders**: tick those to take over. If Cinephage sees a folder under another path, change it here.
   A folder that holds none of the files the old app has is reported and not added.
3. **Quality profiles**: tick those to take over. The order of the qualities becomes points, so the same
   release wins as before. Under each one, the custom formats that will be left out are listed with the
   reason. A profile of the same name that exists already is left as it is, and the titles use it.
4. **Download clients**: tick them once the old app has nothing left to download, and type their password or
   API key again. Cinephage uses the same category, and takes finished downloads it did not start off the
   list of the client: the old app could no longer import them.
5. **Naming**: tick the settings to take over. Each one shows its format here, an example, and what is left
   out or comes out another way. They replace the naming settings of Cinephage, which movies and shows
   share. Files keep their names until you rename them.
6. **Delay Profiles**: tick those to take over. See [below](#what-changes-for-delay-profiles).
7. **Blocklist**: tick **Block** to take over the blocked releases. A release is blocked by its name, on every
   indexer, until you remove it from the [blocklist](/quality/blocklist). Those of titles that are not in
   Cinephage, and that this import does not add, are left out and counted in the report.
8. Leave **Add titles** ticked to add the titles in those folders, with their folder, profile and
   monitoring.

Naming, delay profiles and the blocklist are not ticked when the page opens.

Files stay where they are and nothing is downloaded during the import. Searches for missing titles wait until
the files are matched. The import goes on when you leave the page, and ends with a report of what was added
and what could not be: a title that should have files but whose folder is not there is listed, not added.
Running it again adds what is new and changes nothing that is there, except the naming settings you tick.

#### What changes for delay profiles

An imported profile goes to the titles that used it, if they are in Cinephage and have no delay profile yet.
It is named after the app and its tags, such as `Radarr: 4k`. The page lists what works differently:

- **Preferred protocol.** In Cinephage the preferred protocol does not wait at all. It is taken over only when
  it had no delay in the old app. Otherwise both protocols wait as long as set, and neither is preferred.
- **Highest quality.** A release skips the wait when it is in 4K, not when it is the best quality of the
  profile.
- **Custom format score.** The score that skips the wait is not taken over, because the two apps count
  scores differently.
- **A protocol that is switched off** in the old profile is still used.

:::warning
The first delay profile of Cinephage also applies to every title without one, movies and shows alike. If you
had none before, an imported profile becomes that default. See
[Which profile applies to an item](/quality/delay-profiles#which-profile-applies-to-an-item).
:::

### 4. Check libraries and quality profiles

**Settings → Library → Libraries** should list each folder, and **Quality Settings** the
profiles. Compare the scores of the profiles you rely on, above all when custom formats were left out.

### 5. Add indexers

**Settings → Acquisition → Indexers**. They are not part of the import: the old apps usually get them
from Prowlarr or Jackett, which Cinephage can [sync](/integrations/indexers) too.

If your download client sorts by category, use the same category/label the old app used - otherwise
in-flight torrents stay in the old category and Cinephage will not see them until they finish.

Indexer definitions are Cardigann-derived YAML, and the ones shipped with the app are adapted from the
Prowlarr/Jackett community definitions rather than copied from them - a definition you wrote for Prowlarr
is close, but expect to adjust fields. Custom definitions go in the `custom/` subfolder of the definitions
directory that Cinephage already loads: `/config/data/indexers/definitions/custom` in the Docker image,
`data/indexers/definitions/custom` on bare metal. See
[Indexer definitions](/reference/yaml/indexer-definitions).

### 6. Scan the library

**System → Maintenance → Tasks → Library Scan**, or wait for the scheduled scan. What happens:

- Files in the folder of a title that is already in the library, such as an imported one, are matched to
  that title first.
- Each root folder is walked, files are parsed for title, year and identifiers.
- A folder name containing `{tmdb-12345}` or `{tvdb-12345}` matches that ID directly, with no fuzzy
  search. If you renamed folders in the old app with IDs in them, this is exact.
- Everything else is matched against TMDB by title and year, and only accepted above the **auto-match
  confidence threshold** (0–1, on the Libraries tab).
- Files that do not clear the threshold are not guessed at. They land in **Unmatched Files**.

Large libraries take a while: one `ffprobe` per file, one at a time by default. See
[Performance](/system/performance).

### 7. Clear the unmatched list

[Unmatched files](/libraries/unmatched) lists what the scan would not commit to, with a suggested match
and the reason. Fix them there rather than renaming files by hand; the fix sticks, and the next scan picks
up the change.

### 8. Decide about sidecars

Existing `.nfo` and artwork files are left alone during a normal import unless **Overwrite existing
files** is enabled in File Management. **Regenerate Sidecar Files** rewrites them all regardless of that
setting. If your media server reads `.nfo` rather than the API, do this after the library is matched,
not before.

### 9. Switch off the old apps

Stop Radarr and Sonarr, but do not delete their configuration for a month. If something turns out to be
missing, you still have the profile definitions and the history to look at.

:::warning
Do not run both apps against the same root folders for long. Both will import the same download, both will
rename files, and the second one to act will fight the first.
:::

## The arr-compatible API layer

Cinephage exposes a subset of the Radarr v3 and Sonarr v3 API under two prefixes:

```text
http://<your-host>:3000/api/radarr
http://<your-host>:3000/api/sonarr
```

The **Settings → Instance → General** page shows both URLs, built from your External URL, with a copy button
for each, and the [Prowlarr one](#the-prowlarr-compatible-api) under them. The toggle above them is marked
*WIP* because the layer covers a part of the two APIs: it exists so existing tools keep working, not because
Cinephage is trying to be Radarr. What is known to work, and kept working, is the
[list for Seerr](#what-works-with-seerr) below.

With the toggle off, every route under these prefixes answers `404 Not Found` rather than `403`. That is
deliberate - an off feature should not advertise itself to a probing client.

### Authentication

| Method | Where it works |
|---|---|
| `X-Api-Key: <key>` | Every route, including these |
| `?apikey=<key>` or `?api_key=<key>`, with the Radarr / Sonarr / Prowlarr key or the main key | **Only** on `/api/radarr/*`, `/api/sonarr/*` and `/api/prowlarr/*` |
| Streaming key | Refused everywhere on this layer |

Prefer the Radarr / Sonarr / Prowlarr key over the main one. It opens this layer and nothing else, so an app
that leaks it does not expose your settings or accounts. Create it in the **Radarr / Sonarr / Prowlarr
Compatibility** section;
[API authentication](/reference/api/authentication#radarr--sonarr--prowlarr-api-key) lists what it still allows.

The query-parameter form exists because Seerr/Jellyseerr and autobrr send the key that way. It is not
accepted on the general API, because a key in a URL ends up in proxy logs and browser history.

`GET /api/radarr/ping`, `GET /api/sonarr/ping` and `GET /api/prowlarr/ping` are unauthenticated,
matching the real apps - that is what a client uses to check reachability before it has a key configured.

### Endpoints

Movies, on `/api/radarr/api/v3`:

| Path | Methods | Notes |
|---|---|---|
| `movie` | GET, POST, PUT | Adding needs `tmdbId` and a `rootFolderPath` that matches a configured root folder |
| `movie/{id}` | GET, PUT, DELETE | Monitor toggle, quality profile, delete |
| `movie/editor` | PUT, DELETE | Bulk edit (monitored, quality profile) and bulk delete |
| `movie/lookup`, `movie/lookup/tmdb` | GET | Search for a title to add |
| `qualityprofile`, `customfilter`, `language`, `releaseprofile`, `indexerflag` | GET | Read-only reference data |
| `rootfolder` | GET | Your configured root folders |
| `queue`, `queue/details`, `queue/status` | GET | Current downloads |
| `queue/bulk` | DELETE | Remove several queue items at once, as Decypharr does when cleaning up |
| `release` | GET, POST | Manual search |
| `release/push` | POST | Accepts a release from an external indexer grab |
| `history`, `blocklist`, `wanted/missing`, `wanted/cutoff` | GET | Read-only |
| `blocklist/bulk` | DELETE | Remove several blocklist entries at once |
| `calendar` | GET | Release calendar |
| `command` | GET, POST | See below; `command/{id}` is GET only |
| `manualimport`, `parse`, `rename`, `diskspace`, `health` | GET | Import and housekeeping |
| `notification` | GET, POST | Notification agents; PUT and DELETE on `notification/{id}`, GET on `notification/schema` |
| `tag` | GET, POST | Tags a client creates, such as the ones of **Tag Requests** in Seerr. They are not stored on movies or series, and Cinephage does not show them |
| `importlist`, `importlist/schema`, `exclusions/paged`, `remotepathmapping`, `tag/detail`, `collection`, `credit`, `extrafile` | GET | Accepted so clients do not fail on them |
| `system/status` | GET | Identity and version |

Outside the v3 prefix, `/api/radarr/movie/{slug}` (legacy) and `/api/radarr/ping` exist for
compatibility; Sonarr has `/api/sonarr/series/{slug}` and `/api/sonarr/ping`.

Series, on `/api/sonarr/api/v3`, mirrors it with `series`, `series/{id}`, `series/editor`, `series/lookup`, `episode`,
`episode/monitor`, `languageprofile`, `importlistexclusion/paged`, and the same shared resources.

### What `health` reports

`health` returns one entry per enabled integration that has a problem, from the same data as
[System → Monitoring → Integration health](/integrations#all-integrations-on-one-page): `type` is `error`
when it is failing and `warning` when it is degraded. An empty list means nothing is wrong. Disabled
and never-tested integrations are left out.

| Integration | `source` |
|---|---|
| Indexer | `IndexerStatusCheck` |
| Download client | `DownloadClientCheck` |
| Notification connection | `NotificationStatusCheck` |
| Media server | `MediaServerCheck` |
| Usenet server | `UsenetServerCheck` |
| Subtitle provider | `SubtitleProviderCheck` |
| Live TV account | `LiveTvAccountCheck` |

The first three are Radarr's own check names; the others are specific to Cinephage.

### What `system/status` claims

A client that validates a connection reads this first, so it has to look like what the client expects:

```json
{"appName":"Radarr","instanceName":"Cinephage","version":"0.18.4",
 "databaseType":"sqLite","authentication":"forms","runtimeName":"node"}
```

`appName` is the honest difference between the two prefixes - Radarr under `/api/radarr`, Sonarr under
`/api/sonarr`. Everything else reports Cinephage's actual version and runtime.

### IDs

Your old arr IDs mean nothing here. Cinephage's own entities use UUIDs, and the arr contract types every id
as an integer, so the layer assigns a stable surrogate integer per entity the first time it is exposed and
reuses it forever after. Consequence: an ID you noted in Radarr will not address the same movie in
Cinephage. Resolve titles by TMDB ID (`movie/lookup`) instead of by remembered numeric id.

### Commands

`POST command` maps real trigger names onto Cinephage's own services, asynchronously, like the real thing:

| Command name | Effect |
|---|---|
| `MoviesSearch`, `MissingMoviesSearch` | Search one movie, or the whole missing list |
| `SeriesSearch`, `EpisodeSearch`, `MissingEpisodeSearch` | Search one series, one episode, or everything missing |
| `CutOffUnmetMoviesSearch`, `CutOffUnmetEpisodeSearch` | Cutoff-unmet search |
| `RescanMovie`, `RescanSeries` | Rescan that item's root folder |
| `RefreshMovie`, `RefreshSeries` | Refresh metadata for the item |
| `RenameMovie`, `RenameSeries` | Execute pending renames |
| `ClearBlocklist` | Delete every blocklist entry |

Anything else is accepted and reported as `completed` with nothing behind it. A client that sends
`Backup`, `RssSync` or `ApplicationUpdate` gets a valid response and no effect. `GET command` returns a
real history (last 200), so a client polling for completion sees a settled status instead of an empty list.

## The Prowlarr-compatible API

Apps that search through Prowlarr, such as Shelfmark, can search the indexers of Cinephage instead. The
toggle and the key are those of the [arr-compatible layer](#the-arr-compatible-api-layer), and the address is:

```text
http://<your-host>:3000/api/prowlarr
```

**Settings → Instance → General** shows it as **Prowlarr-Compatible URL**. It only reads: an app cannot add,
change or remove an indexer through it.

| Path, under `/api/prowlarr` | What it answers |
|---|---|
| `api/v1/search` | Releases that match `query`, as JSON. `indexerIds`, `categories`, `limit` and `offset` narrow it down. `-1` stands for all Usenet indexers and `-2` for all torrent ones |
| `api/v1/indexer`, `api/v1/indexer/{id}` | The indexers, without their keys and passwords |
| `api/v1/indexerstatus` | Indexers that are paused after failures |
| `{id}/api`, `api/v1/indexer/{id}/newznab` | A Torznab or Newznab feed of one indexer |
| `{id}/download`, `api/v1/indexer/{id}/download` | The torrent, magnet link or NZB of a release. Use the links of a search |
| `api/v1/system/status`, `ping` | Identity and version, and a reachability check |

An indexer takes part only if it is enabled and its **Automatic Search** is on. Its rate limit, its daily limits
and its pause after failures apply as in any other search.

Download links lead back to Cinephage, under the address the app used to reach it. The download client has to
reach that address too. They contain the API key of the app, but never a passkey or the key of an indexer.

:::warning
A Radarr / Sonarr key you created earlier works here too, so an app that already holds it can search your
indexers.
:::

What does not work:

- **Search by ID.** Only text searches are answered, not those by IMDb, TMDB or TVDB ID.
- **The latest releases.** A feed asked without a search text answers with an error. Radarr and Sonarr ask for
  both, so they cannot use Cinephage as an indexer.

Tested with Shelfmark 1.9.2, from the search to the finished download in qBittorrent. Other apps may well
work, but nobody checked them.

## Pointing satellite tools at Cinephage

| Tool | What to configure |
|---|---|
| Seerr | Add a Radarr server: host name and port of Cinephage, **URL Base** `/api/radarr`, the Radarr / Sonarr / Prowlarr API key. Select **Test**, then pick a profile and a root folder |
| Series in Seerr | Add a Sonarr server the same way, with the **URL Base** `/api/sonarr` and the same key |
| Jellyseerr / Overseerr | As Seerr, which replaces both. Not tested |
| autobrr | Radarr/Sonarr connection with the same key; `release/push` accepts the grab |
| Bazarr | Not applicable - subtitles are built in, see [Subtitles](/integrations/subtitles) |
| Shelfmark | A Prowlarr connection with the URL `http://<your-host>:3000/api/prowlarr` and the same key |
| Prowlarr | Not needed - indexers are managed here, and apps written for Prowlarr can [search them](#the-prowlarr-compatible-api) |

If a request fails with "No root folder configured for path: X", the tool is sending a path that is
not one of your root folders. Fix the path in the tool, not in Cinephage; the compat layer refuses to
invent one.

If Cinephage runs under a path of its own (`BASE_PATH`), put it in front: `/cinephage/api/radarr`.

### What works with Seerr

Tested with **Seerr 3.5.2**. The requests it sent were recorded, and the test suite replays them on every
change to Cinephage. If something in this table stops working, it is a bug: please report it.

| In Seerr | What happens in Cinephage |
|---|---|
| **Test** a server, then pick a profile and a root folder | Offers your quality profiles and root folders. A profile or folder picked in a single request is used too |
| Request a movie | Added and monitored once approved, then searched for, unless **Enable Automatic Search** is off |
| Request a movie that is there but not monitored | Monitored and searched for. It is not added twice |
| Request seasons of a series | Added with only these seasons monitored. Seasons requested later are monitored too, with their episodes, and the others stay as they are |
| Request an anime | Added with the series type anime |
| **Tag Requests** | Accepted. The tag is not stored on the title and Cinephage does not show it |
| Download progress | Shown until the import, also for a season pack |
| Availability | **Available** once the files are there; a season with only some of its episodes is **Partially Available**. Seerr learns this from its scan, which needs **Enable Scan** on the server |
| A title or its files removed in Cinephage | Seerr notices at its next availability check |
| **Remove from Radarr / Sonarr** | Removes the title from Cinephage **and deletes its files** |
| **Open in Radarr / Sonarr** | Opens the title in Cinephage, for an admin who is signed in there. If the browser cannot reach the address Seerr uses, enter the public one as **External URL**, such as `https://cinephage.example.com/api/radarr` |

What does not work:

- **A second server for 4K.** Cinephage has each title once, so a 4K request for a movie it already has
  changes nothing and stays in progress in Seerr. Use a
  [quality profile](/quality/quality-profiles) that takes 4K instead.
- **Series TMDB has no TVDB ID for.** Seerr asks you to pick the series by name, and Cinephage has no TVDB ID
  to offer for it either. Add such a series in Cinephage.
- **More than ten downloads at once.** Seerr asks for the first ten only, so the others show no progress.
  This is the same with Radarr and Sonarr.

Other versions of Seerr and other apps may well work, but nobody checks them on each change.

## A migration checklist

1. Write down root folders, profiles, indexers and client settings from the old apps.
2. Install Cinephage with identical container paths for downloads and media.
3. Add root folders, libraries, quality profiles, download clients, indexers.
4. Run a library scan, then clear Unmatched Files.
5. Regenerate sidecars if your media server reads them.
6. Point satellite tools at `/api/radarr`, `/api/sonarr` and `/api/prowlarr` with the Radarr / Sonarr /
   Prowlarr key.
7. Leave the old apps installed but stopped for a month.
8. Keep a configuration export from Cinephage once it is configured - see
   [Backup and restore](/system/backup-restore).
