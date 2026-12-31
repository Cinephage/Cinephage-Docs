---
title: Concepts
description: The vocabulary Cinephage uses, defined as the app implements it, with the table and screen behind each term.
---

# Concepts

Most support questions are vocabulary problems. "It downloaded but it is not in my library" is a grab that never imported. "The cutoff is met but it keeps upgrading" is an expectation left over from another app. These are the terms as this codebase uses them.

## The short version

| Term | One line |
|---|---|
| Library | A named scope over a root folder: which files belong to movies, TV or music, and what defaults new items inherit |
| Indexer | A configured search source, driven by a YAML definition |
| Release | One candidate a search returned: a title, a size, a protocol, a download link |
| Grab | The decision to send one release to a download client |
| Download client | The external program that actually transfers the release |
| Queue item | A row tracking one grab through the client until it is imported |
| Import | Moving or linking the finished file into the library and recording it |
| Quality profile | A named scoring policy; called a scoring profile in the code |
| Custom format | A named condition set that adds or subtracts score |
| Monitor | The flag that makes an item eligible for automatic searches |
| Cutoff | The point at which a file is "good enough", used for upgrade status |
| Smart list | A saved query or imported list that refreshes its own matches |
| Request | A household member asking for a title, queued for approval |
| Media server | Jellyfin, Emby or Plex, notified when files change |
| Streaming source | A playable remote source used instead of a download |

## Library

A library is a row in `libraries` that binds a media type (`movie` or `tv`), an optional sub-type (`standard`, `anime`, `custom`), a default root folder, a default quality profile and default monitor/search-on-add flags. `library_root_folders` maps libraries to root folders; `root_folders` holds the paths and their read-only and symlink settings.

Libraries are how the same instance can keep a 4K movie library and a 1080p one, or route anime into its own folder with its own defaults. Manage them under [Libraries](/libraries); the per-type pages are [Movies](/libraries/movies), [TV](/libraries/tv) and [Music](/libraries/music).

## Indexer

An indexer is a row in `indexers` plus a YAML definition. The row holds what is yours: the name, the base URL, priority, enable toggles for automatic and interactive search, credentials (encrypted at rest), and optional per-indexer rate and daily limits. The definition holds what the site is: how to build a search request, which categories it exposes, how to parse its response.

Nothing in the search path is hard-coded per site. `src/lib/server/indexers/IndexerManager.ts` loads definitions from `data/indexers/definitions` (override with `INDEXER_DEFINITIONS_PATH`) and instantiates them. Prowlarr and Jackett can also be attached as sources, and their indexers are mirrored into the same table with `upstream_enabled` and `orphaned` tracking.

See [Indexers](/integrations/indexers) for setup and [Indexer definitions](/reference/yaml/indexer-definitions) for the format.

## Release

A release is one search result, not a stored download. It carries a title, an indexer, a protocol, a size, seeders where the protocol has them, a publish date and one or more download URLs. Releases only become rows once something happens to them: a grab writes a `download_queue` row, a refused grab candidate is written to `rejected_releases`, and a delayed candidate goes to `pending_releases`.

Release titles are parsed, not trusted. `src/lib/server/indexers/parser/ReleaseParser.ts` extracts resolution, source, codec, audio, HDR formats, release group, edition and episode information from the name.

## Grab

A grab is the transition from "candidate" to "queued download". `GrabService.grab()` resolves the release's identity (info hash, indexer GUID or provider hash), reserves the target through `acquisition_intents` and `acquisition_reservations`, runs the [grab decision pipeline](/explanation/quality-scoring), and hands the release to the handler for its protocol: torrent, usenet, streaming, NZB streaming or debrid.

A grab can be refused. The pipeline returns a decision with a `rejectionType` such as `not_upgrade`, `below_minimum`, `blocklisted`, `duplicate_hash` or `media_occupied`, and the release is not sent.

## Download client

A download client is a row in `download_clients`: qBittorrent, Transmission, Deluge, rTorrent, aria2, SABnzbd, NZBGet, slskd (Soulseek), or a debrid provider (Real-Debrid, TorBox, Debrid-Link, AllDebrid, Premiumize). It stores connection details, a category or save path, optional temp paths for SABnzbd's dual-folder mode, mount mode, and health tracking columns.

Clients are the only part of the pipeline Cinephage does not implement itself. If the client is unreachable the grab fails and the failure is recorded. Queue rows track `import_attempts`, and monitoring searches stop retrying an item after five consecutive failures (`DEFAULT_MAX_CONSECUTIVE_FAILURES`).

## Queue item

A queue item is a row in `download_queue`. It records which client holds the download, the client-side ID, the hash, the title, the indexer, the protocol, the linked movie/series/episodes, progress, status and the import outcome. Status runs through `queued`, `downloading`, `paused`, `completed`, `postprocessing`, `importing`, `imported`, `failed`, `seeding` and `removed`.

The queue is not the client's queue. It is Cinephage's record of what it asked for, reconciled against the client on every poll.

## Import

An import is the step that puts bytes in your library: choose the destination path from the naming settings, copy, hardlink, move or symlink the file, probe it with ffprobe, record it in `movie_files` or `episode_files`, and write sidecars if configured. `import_operations` journals each multi-step import so a crash mid-way can be recovered instead of leaving a half-imported item.

Import is separate from download on purpose. A completed download that cannot be matched to a movie or episode stays visible under [Unmatched](/libraries/unmatched) rather than being dumped into a folder.

## Quality profile

A quality profile - `scoring_profiles` in the database, "Profiles" under **Settings → Quality & filtering → Quality Settings** - is the policy that turns a release into a score and a decision. It carries `upgradesAllowed`, `minScore`, `minScoreIncrement`, `upgradeUntilScore`, `preventDowngrades`, resolution bounds, allowed sources and protocols, size limits, and a map of format IDs to points.

Five profiles ship built in: Quality, Balanced, Compact, Anime and Streamer. They are seeded on first start and marked `is_built_in`. See [Quality profiles](/quality/quality-profiles) and [Scoring](/quality/scoring).

## Custom format

A custom format is a row in `custom_formats`: a name, a category, and a list of conditions matched against parsed release attributes. Formats are what profiles assign points to, so "prefer x265" or "avoid this release group" is expressed as a format plus a score, not as a checkbox.

The format registry merges built-in formats with enabled custom formats at runtime, and the merged list is what scoring matches against. See [Custom formats](/quality/custom-formats).

## Scoring

A score is an integer sum. Every matched format contributes its configured points, positive or negative, and the total is compared against `minScore` and against the existing file's score. There is no cap and no normalisation: the numbers in a profile are relative to each other.

`BANNED_SCORE` is `-999999`. A format scored at or below it bans the release outright rather than merely lowering its total.

## Monitor

Monitoring is a per-item boolean (`monitored` on `movies`, `series`, `seasons`, `episodes`, `artists`, `albums`, `media_items`). It does not download anything by itself; it makes the item eligible for the automatic search tasks.

The distinction matters for the [Calendar](/libraries/calendar): the calendar is empty until series and episodes are monitored, because there is nothing scheduled to show.

## Cutoff

Cutoff is the score at which a file is considered good enough, stored as `upgrade_until_score` on the profile. In this version it is informational: hard cutoffs have been removed, and a profile with upgrades enabled will keep searching for better releases regardless of the current score. What prevents pointless churn is `minScoreIncrement`, which requires a candidate to beat the existing file by a margin.

So the "Cutoff Unmet" task means "items that have a file and whose profile allows upgrades", not "items below a numeric threshold". [Quality scoring](/explanation/quality-scoring) has the detail.

## Smart list

A smart list is a row in `smart_lists` holding a media type, a list source (TMDB discover filters by default; also external JSON or Trakt lists, manual/CSV imports, music playlists or MusicBrainz new releases), a refresh interval and an auto-add policy. Refresh writes the current matches to `smart_list_items`, and the list can add matches to the library automatically.

Smart lists are stored filters, not stored titles. Nothing is added to a library until the list is refreshed and, if auto-add is on, the item passes the library's own rules. See [Smart lists](/libraries/smart-lists).

## Request

A request is a row in `requests`: a title a non-admin user asked for, with a status, an optional season or episode scope, and a link to the library row created on approval. `user_request_settings` holds quotas, approval policy and quality limits per user.

Requests are a separate workflow from monitoring. Approval is what creates or re-monitors the library item; the request then tracks whether that item became available. See [Requests](/libraries/requests).

## Media server

A media server is a row in `media_browser_servers`: Jellyfin, Emby or Plex, with a host, an encrypted API key, path mappings, and per-event toggles for import, upgrade, rename and delete. When a file changes, `MediaBrowserNotifier` queues a library update so the server rescans that path instead of the whole library.

Plex, Jellyfin and Emby accounts can also be linked to Cinephage users for sign-in (Plex, Jellyfin and Emby sign-in). See [Media servers](/integrations/media-servers).

## Streaming source

A streaming source is a playable remote file used in place of a download. Two things carry this name:

- The Cinephage Streaming provider, exposed as an internal indexer (`cinephage-stream`) whose results are played through the streaming routes rather than downloaded.
- Your own Live TV and IPTV accounts in `livetv_accounts`, which feed channels and EPG but are not part of the movie/TV download pipeline.

In the library, a streaming item is a `.strm` file pointing at a Cinephage URL. Media servers play it like any other file; Cinephage resolves and proxies the bytes. See [Streaming](/integrations/streaming).

## Related terms

- **Blocklist** - releases that must not be grabbed again, with a reason and an expiry. Stored in `blocklist`.
- **Delay profile** - a hold period before an automatic grab, so a better release can arrive first. Stored in `delay_profiles`, queued in `pending_releases`.
- **Task** - a scheduled or manual unit of work with its own history. See [Workers and tasks](/explanation/workers-and-tasks).
- **History** - `download_history` is the durable record of completed, failed and rejected downloads; `monitoring_history` is the per-item result of a monitoring search.
