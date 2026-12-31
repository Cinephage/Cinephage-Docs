---
title: Movies
description: Adding, monitoring and upgrading movies in a Cinephage movie library.
---

# Movies

The movie library is one row per film. A row holds the TMDB metadata (title, year, overview, poster, collection), the acquisition settings (root folder, quality profile, minimum availability), and the monitoring flag. The files attached to it are separate rows, so a movie can be in the library and still have no file.

![Movie detail page with monitoring and quality](/img/screens/movie-detail.webp)

## Adding a movie

Adding happens in [Discover](/libraries/discover), not in the library. Search for the title, open it, and choose **Add to Library**.

The add dialog offers these settings:

| Setting | What it controls |
|---|---|
| Root folder | Where the file will be filed. Only writable movie root folders are listed |
| Quality profile | Which releases are accepted and when upgrading stops. The default profile is marked **(Default)** |
| Monitor | Whether the movie is eligible for automatic search and upgrades |
| Search immediately | Whether a search runs as soon as the row is created |
| Minimum availability | **Announced**, **In Theaters** or **Released** - the earliest state in which a search is allowed |
| Availability Delay | Extra days to wait after the release date before searching |
| Auto-download subtitles | Whether imported files get subtitle searches |
| Language Profile | Audio and subtitle requirements for this title; blank inherits the library or instance default |
| Desired Qualities | Pick two or more resolutions (`2160p`, `1080p`, `720p`, `480p`) to keep multiple quality versions of the movie. Fewer than two keeps the single-best behaviour |
| Add entire collection | Present when the film belongs to a TMDB collection with titles you do not own; adds the rest of the collection in the same pass, with the same desired qualities, language profile and subtitle requirements |

The dialog has a second submit button, **Add + Manual Search**, that adds the title **without** searching so you can pick a release yourself from the detail page. It is hidden when **Add entire collection** is ticked.

:::tip
Leave **Search immediately** off when you are adding a large batch. The Missing Content Search task will pick the titles up on its next run, which avoids a burst of indexer queries while you are still clicking.
:::

## Monitoring

Monitoring is per movie and is the only thing that makes the row eligible for automatic work. While it is off, the detail page says **Monitoring is disabled.** and adds that automatic downloads and upgrades will not occur.

Two bulk controls sit on the list page header, behind the admin-only monitoring menu:

- **Monitor All** / **Unmonitor All** - applies to the whole visible library scope, not only the selected rows.
- Selecting rows enables the bulk bar: **Monitor**, **Unmonitor**, **Quality Profile**, **Language Profile**, **Delete**.

The single-row toggle lives on the card, in the row, and on the detail page.

## Quality profiles

A movie's quality profile is set at add time and can be changed later. The detail page's **Details** panel shows the current **Quality Profile**; change it with **Edit**, or for many rows at once through the list page bulk bar.

Profiles grade a release on resolution, source, codec, HDR, audio, release group and any custom formats you have scored. Four settings decide the outcome:

| Profile field | Effect |
|---|---|
| Minimum Score | Releases below it are rejected in searches and grabs |
| Allow Upgrades | Whether a better file may replace an existing one at all |
| Minimum Improvement | How many points a candidate must beat the current file by |
| Upgrade until score | The target score shown in the score panel. It is a display target, not a hard stop |

Profiles are built under **Settings → Quality & filtering → Quality Settings → Profiles**; the scoring model is in [Scoring](/quality/scoring) and the editor in [Quality profiles](/quality/quality-profiles).

## Cutoff and upgrading

The score panel on a movie's file compares the file's score with the profile's **Upgrade until score** (`upgrade_until_score`, −1 meaning no target) and reports one of four states:

- **No cutoff** - the profile has no target score, so every better release is a candidate.
- **Below cutoff** - the file scores under the profile's target.
- **At cutoff** - the file has reached the profile's target score.
- **Upgrades disabled** - **Allow Upgrades** is off for the profile.

Reaching the target does not stop upgrade searches: as long as **Allow Upgrades** is on, Cinephage keeps looking for releases that beat the current file by at least **Minimum Improvement**. Turning **Allow Upgrades** off is the only way to stop replacements entirely. On a new installation it is off for every built-in profile except **Streamer**, so turn it on if you want better releases to replace your files.

Two scheduled tasks look for better releases for monitored movies that already have a file: **Upgrade Search**, and **Cutoff Unmet Search**, which restricts itself to items whose profile still allows upgrades (the name predates the removal of the hard cutoff). Both are tasks you can disable in **System → Maintenance → Tasks**.

A candidate also has to survive the pipeline before it is grabbed - deduplication across indexers, relevance filters (title, year, category), quality scoring, and the profile's size limits. Interactive search lists each candidate's score, its score breakdown and its rejection reasons, and the footer can download the full debug JSON for the search.

## Manual search

The detail page has two search controls:

- **Auto-grab** - searches every eligible indexer and grabs the best accepted release. The tooltip reads "Automatically search and grab movie".
- **Manual search** - opens the interactive search with every candidate listed, accepted or not.

In interactive search each row shows the indexer, size, seeders, parsed quality and the profile score. Rejected candidates stay on the list with their rejection reasons, which is the fastest way to find out why nothing was grabbed. Row actions are **Grab** and **Block**; blocking adds the release to the blocklist so it is not offered again.

The detail page also keeps a **Recent search rejections** panel: it reports how many candidates were refused in the last seven days, so a title that never grabs anything explains itself.

:::note
Manual searches bypass the monitoring check - you can search an unmonitored movie. Automatic searches do not, so an unmonitored row stays quiet no matter how many times the scheduled task runs.
:::

## Reading a movie row

The list page is dense on purpose. Per row you get the poster, title and year, a monitored indicator, the file state (**Has File** / **Missing File**), resolution, video codec, HDR format, size, the quality profile and the date added.

Sorting covers title, date added, year, size and collection. Filtering covers monitored state, file state, quality profile, resolution, video codec and HDR (including an explicit **SDR** value), plus a **Library** filter when a second movie library exists. **Collections** groups the grid by TMDB collection when any row has one.

The list renders progressively - a screenful at a time as you scroll - so a large library does not block on painting every card.

## The detail page

Beyond monitoring and searching, the detail page is where file work happens:

| Action | What it does |
|---|---|
| Import | Opens the import wizard pre-targeted at this movie |
| Rename | Re-files the existing file using the current naming settings |
| Delete file | Removes the file and leaves the movie row in place with no file |
| Sync Subtitles | Re-runs subtitle matching for the files |

File rows carry the parsed quality, media info (codec, resolution, HDR, audio), size, release group, edition and the relative path. The connection indicator at the top (**Live**, **Reconnecting...**, **Connecting...**) reports the live update channel: while it says Live, queue and file changes appear without a refresh.

## Movies and the calendar

Release dates for movies do not depend on monitoring. The [calendar](/libraries/calendar) builds movie entries from two sources: TMDB's in-theatres and upcoming lists for anything not yet released, and recorded release events for titles in the library.

Library movies are dated by the event that actually makes them obtainable - digital, physical, or TV - not by the theatrical date. A film that hit cinemas in March and digital in May appears in May.

The iCalendar feed is stricter than the page: it publishes only monitored movies, with the first downloadable release event in the feed window. If a title is missing from your subscribed calendar but visible on the calendar page, check its monitoring flag before anything else.

## When a movie never gets a file

Work down this list; each step is a different failure:

1. **Is it monitored?** An unmonitored movie is never searched automatically.
2. **Has it reached minimum availability?** A movie set to **Released** with a delay will not be searched while it is still in theatres.
3. **Does a writable root folder exist?** The row shows a missing-root-folder state, and imports fail rather than guessing a path.
4. **Did the indexers return anything?** Check [Activity → Searches](/libraries/activity) for a no-results row, and the recent rejections panel for candidates that were refused.
5. **Was the release rejected on quality?** The interactive search lists why: score below minimum, size out of bounds, protocol not allowed, indexer not allowed by the profile.
6. **Did the import fail?** A completed download that could not be imported leaves a failed history row with a reason, and often an [unmatched file](/libraries/unmatched).
