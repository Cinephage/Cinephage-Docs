---
title: TV shows
description: Adding series, monitoring seasons and episodes, and searching for episodes in Cinephage.
---

# TV shows

A TV library is a four-level structure: series, seasons, episodes, episode files. The series row carries the TMDB metadata (and the TVDB id when one is linked); seasons and episodes are their own rows, each with its own monitoring flag. That extra level is where most TV confusion comes from, so this page is explicit about which switch does what.

## Adding a series

Adding starts in [Discover](/libraries/discover): search the show, open it, choose **Add to Library**.

The dialog is longer than the movie one because it has to decide what to monitor before the episodes exist:

| Setting | What it controls |
|---|---|
| Root folder | Where the series folder will live |
| Quality profile | Grading and upgrade rules for episodes |
| Monitor | The initial monitoring scope (table below) |
| Season Selection | Which seasons are ticked; changing it overrides the scope for those seasons |
| Monitor new items | **All** or **None** - whether future episodes and seasons get monitored automatically |
| Monitor specials | Whether season 0 is included |
| Series Type | **Standard** (season/episode numbering), **Anime** (absolute numbering), **Daily** (date-based episodes) |
| Use Season Folders | Whether episodes are filed under `Season NN` subfolders |
| Search immediately | Whether a search runs for missing episodes right after adding |
| Auto-download subtitles | Subtitle acquisition for imported episode files |

### Monitoring scopes

| Scope | What gets monitored |
|---|---|
| All Episodes | Every regular episode, plus specials if **Monitor specials** is on |
| Future | Episodes that have not aired yet |
| Missing | Episodes with no file |
| Existing | Episodes that already have a file |
| First Season | Season 1 only |
| Last Season | The highest-numbered season only |
| Recent | Episodes that have not aired, plus anything aired in the last 90 days |
| Pilot | S1E1 only |
| None | Nothing - the series row exists, nothing is monitored |

**Monitor new items** is a separate switch and it is easy to miss: a series monitored with scope **Missing** and **Monitor new items → None** will not pick up episodes that air next month.

:::warning
Series monitoring does not automatically mean episode monitoring. A freshly added series can be monitored while every episode row is unmonitored, which is exactly the state that leaves the calendar and the missing-episode search empty.
:::

## Series monitoring, seasons and episodes

The detail page turns series monitoring on and off. Turning it on for a series that is currently unmonitored opens a prompt:

> Also enable monitoring for all seasons and episodes?

Two buttons answer it:

- **Series only** - sets the series flag and leaves seasons and episodes as they are.
- **Yes, enable all** - sets the series flag and monitors every season above 0 and every episode in them.

**Series only** is the button that produces the classic "why is nothing happening" library: the series is monitored, the episodes are not, so no episode is eligible for search and none appear on the calendar.

While the series is unmonitored, the season and episode toggles are locked and the page explains why: season and episode toggles unlock when series monitoring is on.

A series can be **partially monitored**: monitored itself, with only some aired episodes monitored. The list page shows that state and its filter separates it from fully monitored and unmonitored shows.

Season toggles cascade to their episodes in the same request. Episode toggles are individual, with a selection mode for bulk episode actions (monitor, search, delete).

## Episode numbering

Some shows are numbered differently depending on the source. *Lupin* is three seasons on TMDB (Parts 1 and 2 merged into season 1) but four on IMDb and TVmaze, so a release named for "season 4" would not match TMDB's season 3. A series can keep TMDB as its metadata source while taking its season and episode **numbering** from another source:

| Numbering | Source | Needs |
|---|---|---|
| TMDB | Default order, or a TMDB episode group | Nothing |
| TVmaze | Numbered as released; usually matches IMDb | Nothing |
| TVDB | Aired (official) order | A TVDB key |
| IMDb | IMDb's numbering, read through OMDb | An OMDb key |

Change it per series under **Edit → Episode Ordering**. Sources that cannot serve the series are listed but disabled, with the reason (not configured, no match, unreachable). For new series, a TV library has a default under **Episode numbering for new series** in its edit dialog; it falls back to TMDB when the source has no match.

Only the numbering changes. Episodes keep their TMDB title, overview, runtime and artwork, and files, subtitles and history stay attached through a switch.

A numbering is only applied when it lines up with TMDB:

- TMDB's episodes are paired with the source's in order, checked against air dates. If the dates drift apart (more than 3 days on more than 10% of dated pairs), or the source is missing an episode TMDB says has aired, the change is refused and nothing is renumbered. The dialog says why.
- Episodes TMDB lists that have not aired yet continue the last season, so new announcements still appear.
- Specials keep TMDB's numbering.
- On refresh, the current numbering is kept if the source is unreachable, its key was removed, or it is briefly out of step with TMDB. Only a show the source no longer knows at all falls back to TMDB order.

Sources do not always agree with each other: TVDB's aired order splits *Lupin* the same way TMDB does. That is why the choice is per series.

## The calendar dependency

The [calendar](/libraries/calendar) builds episode entries with a single query that requires **both** flags:

```text
episodes.monitored = true
AND series.monitored = true
AND episodes.air_date BETWEEN <window start> AND <window end>
```

There is no fallback. A series that is monitored but whose episodes are not contributes nothing; so does a series whose episodes are monitored but which was later unmonitored. If a show is missing from the calendar, check the episode rows before you check the query, the date or the timezone.

Album entries work the same way, one level down: only monitored albums are placed.

## Searching for episodes

Searching TV is scoped, and the header buttons are narrower than they look:

| Control | Scope |
|---|---|
| Season Packs (series header) | Multi-season packs and complete-series releases |
| Auto-grab (series header) | Searches missing episodes and grabs what it finds; the badge is the missing-episode count and the button is disabled at zero |
| Season search | Releases for that season: packs and the episodes inside it |
| Episode search | A single episode |

Automatic episode searches cascade: series packs first, then a season pack for each season that is at least 50% missing, then individual episode searches - capped at 40 episode searches per series in one run, so a large back catalogue cannot burn an indexer's API quota in a single pass. Once an episode is covered by a grabbed pack it is skipped for the rest of the run.

Each episode row reports its own search state, so a failed episode search does not look like a failed series.

## Progress and missing episodes

Series progress is computed from aired episodes only: `episode_file_count / episode_count`, where episodes that have not aired are excluded from both sides. That is why a currently airing show can sit at 100% for weeks and then drop when the next episode airs.

The list page exposes that number directly:

| Filter or sort | Values |
|---|---|
| Progress | Complete (100%), In Progress, Not Started (0%) |
| Missing | Has Missing Episodes, Missing |
| Show Status | Continuing, Ended, Cancelled |
| Sort | Progress, Missing episodes, Missing %, plus title, year, added, size |

The row shows the episode-file count over the episode count, the total size and the quality profile name, so a half-finished season is visible without opening it.

## Files, naming and renaming

Episode files are attached per episode; a season pack import creates one file row per episode it covers. The series header carries the search controls (**Season Packs**, **Auto-grab**, **Auto-download subtitles**), the monitor toggle, **Import**, **Edit**, **Change match** and **Delete**. **Edit** is where **Quality Profile**, **Root Folder** and **Use season folders** are set.

Two file-level operations live on the detail page:

- **Rename files** - re-files every episode file of the series using the current naming settings and the Naming tokens in [Naming](/quality/naming).
- **Import** - opens the import wizard pre-targeted at this series, which is what you want for a folder of episodes sitting outside the library.

Deleting is available per episode, per season, and for the whole series, with the choice of removing only the database rows or the files as well.

## Upgrades and cutoff

Episode upgrades follow the same profile rules as movies: minimum score to accept, minimum improvement to replace, and **Allow Upgrades** as the switch that permits replacement at all. The score panel on an episode file reports **At cutoff**, **Below cutoff**, **No cutoff** or **Upgrades disabled** - the cutoff is the profile's target score and is displayed, not enforced; upgrades keep running while **Allow Upgrades** is on. The **Upgrade Search** task works through monitored episodes that already have a file.

Custom formats are the practical lever here - a profile that scores HDR10 and a specific release group higher will replace a plain 1080p WEB-DL over time, one task run at a time. See [Scoring](/quality/scoring).

## Troubleshooting a series that never downloads

| Symptom | Usual cause |
|---|---|
| No episodes on the calendar | Episodes unmonitored - usually because the series was enabled with **Series only** |
| Episodes exist but nothing searches | **Monitor new items** set to None, or the episode aired before the series was added and the scope was **Future** |
| Search runs, nothing grabbed | Profile rejects every candidate, or no TV indexer is enabled - check [Indexers](/integrations/indexers) |
| Folder imported but episodes show as missing | Season mapping failed on import; see [Import](/libraries/import-existing) |
| Episode file present but the episode shows no file | The file was matched to a different episode number; use **Rename files** or a manual match |
| Series at 100% but still searching | The Upgrade Search task is replacing files below cutoff, not looking for missing ones |
