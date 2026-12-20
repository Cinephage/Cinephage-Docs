---
title: Adding media
description: Add a movie, a TV series and a music artist, choose what to monitor, and follow the download through to import.
---

# Adding media

Titles are added from **Discover**. Adding a title creates the library entry with a root folder, a
quality profile and a monitoring choice; whether a file is fetched immediately is up to the options
in the add dialog.

Only administrators see the add actions. Users with the User role browse Discover and submit
requests instead.

## Before the first add

Three things must exist, or the add dialog stops you:

- A **root folder** for the media type - otherwise the dialog shows **No root folders configured**.
- A **TMDB API key** - without it, search returns nothing and adding fails.
- For automatic downloads, at least one **indexer** and one **download client**.

## Add a movie

1. Open **Discover**.
2. Search for the title, or browse the rows on the page.
3. Select the poster to open its detail page, or select the plus on the card to open the add dialog
   directly.
4. Review the options:

   | Option | What it decides |
   |---|---|
   | **Root Folder** | Where the file goes. Only folders of the matching media type are offered. |
   | **Quality Profile** | Which releases are acceptable and when an upgrade stops (the cutoff). |
   | **Search immediately** | Run a search as soon as the title is added. Off means it waits for the next scheduled search or a manual one. |
   | **Minimum availability** | **Announced**, **In Theaters** or **Released** - the release state at which searching starts. |
   | **Availability Delay** | Days to wait after release before searching. 0–365. |
   | **Monitored** | Monitored titles are searched and upgraded; unmonitored titles are listed but never fetched. |
   | **Desired Qualities** | Optional multi-quality targets, when the profile allows more than one. |
   | **Auto-download subtitles** | Fetch subtitles for this title after import, using its language profile. |
   | **Add entire collection** | Shown when the movie belongs to a collection with missing entries. |

5. Select **Add**. The dialog closes and the movie appears in **Library → Movies**.

:::tip
Leave **Search immediately** on for a title you want now, and off when you are adding a large batch of
unreleased films - otherwise every add spends indexer queries on releases that do not exist yet.
:::

## Add a TV series

The dialog is the same until the TV-specific options:

1. Open **Discover**, find the series, open the add dialog.
2. Choose the root folder and quality profile.
3. Choose **Monitor**:

   | Value | Monitors |
   |---|---|
   | **All Episodes** | Every episode in every season |
   | **Future** | Episodes that have not aired yet |
   | **Missing** | Episodes that have aired and have no file |
   | **Existing** | Only episodes that already have files |
   | **First Season** | Season 1 only |
   | **Last Season** | The most recent season only |
   | **Recent** | Episodes aired recently |
   | **Pilot** | The first episode only |
   | **None** | Nothing - the series is a placeholder |

4. Set **Monitor new items** to **All** or **None**. This decides what happens to episodes that air
   after the series is added; with **None**, a currently airing show stops growing.
5. Optionally enable **Monitor specials**, and set **Series type** - **Standard**
   (season/episode numbering), **Anime** (absolute numbering) or **Daily** (date-based).
6. Season selection lets you pick individual seasons; the dialog shows a **Monitoring Preview** with
   the episode count it will monitor.
7. Select **Add**.

The calendar shows episodes only once both the series and its episodes are monitored, and library
movies appear from their release events. If **Calendar** looks empty, check monitoring and the
calendar preferences first.

## Add a music artist or album

1. Open **Discover** and switch to music, or search for the artist.
2. Select the plus on an artist or album row.
3. Choose the root folder and quality profile, decide whether to search immediately, and set
   **Monitored**.
4. Add it.

Music is organised as artist folder, then album folder named `Album Title (Year)`. A monitored artist
picks up new albums; album completeness is shown in the artist grid and drives missing-album searches.
See [Music](/libraries/music).

## Manual search

When automatic search finds nothing acceptable, or you want a specific release:

- **Movie detail → Auto-grab** runs the normal search and grabs the best scored release.
- **Movie detail → Manual** (tooltip **Manual search**) opens the interactive search: every release
  from every indexer with its score, size, age and rejections. Select **Grab** on the one you want.
- **Episode rows** have an **Interactive search** action that works the same way for a single episode.
- **Activity → Searches** shows past searches, including releases that were rejected and why, which is
  the fastest way to understand a profile that never grabs anything.

Grabbing from the interactive search lets you override the automatic choice; blocklisted releases stay
blocked.

## What happens after the grab

1. The release is sent to the download client and appears in **Activity → Active Downloads** with
   progress and speed.
2. When the client reports completion, Cinephage imports the file: it renames according to the naming
   settings, moves or hardlinks it into the root folder, and writes the media info it probes.
3. The item moves to **Activity → History**, and the library entry shows a file, its quality and its
   size.
4. If subtitles are enabled for the item, subtitle search runs after import.
5. An upgrade repeats the loop when a better release appears, until the profile's cutoff is reached.

A file that cannot be matched to a title lands in **Library → Unmatched Files**, where you can match
it by hand. Files already on disk that were never added can be brought in through **Library →
Import**; see [Import existing files](/libraries/import-existing).

## When nothing downloads

| Symptom | Check first |
|---|---|
| Search returns no results | Indexers configured and enabled? The indexer's test button in Settings → Integrations → Indexers. |
| Results found, nothing grabbed | Quality profile and custom format scores - every release may be rejected. **Activity → Searches** lists the rejections. |
| Grabbed, never progresses | Download client connection and its category/save path. |
| Downloaded, never imports | Path mismatch between the client and Cinephage, or a root folder the process cannot write to. |
| Imported to the wrong place | The item's root folder on its detail page, and the library's default root folder. |

Deeper causes and log locations are covered in [Troubleshooting](/system/troubleshooting).
