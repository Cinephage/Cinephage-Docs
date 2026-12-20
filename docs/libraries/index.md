---
title: Libraries and content
description: How Cinephage organises movies, TV and music into libraries, and how content gets in.
---

# Libraries and content

A library is a set of root folders plus the media Cinephage has recorded against them. Movies, TV shows and music are separate libraries with separate root folders, quality profiles and list pages under **Library** in the sidebar. Live TV is its own section; this section covers on-disk media.

Every title in a library is a database row that points at TMDB (movies, series) or MusicBrainz (artists, albums). The files on disk are separate rows - a movie can exist in the library with no file, which is the normal state right after you add it.

## The three shelves

| Shelf | Sidebar entry | Holds | Page |
|---|---|---|---|
| Movies | **Library → Movies** | One row per film, with zero or more files | [Movies](/libraries/movies) |
| TV Shows | **Library → TV Shows** | Series, seasons, episodes, episode files | [TV shows](/libraries/tv) |
| Music | **Library → Music** | Artists, albums, tracks, track files | [Music](/libraries/music) |

Library lists show what is already recorded. They do not search the catalogue: the search box on a library page filters the rows you already have by title.

## How content gets in

There are four doors, and they do different things:

| Door | What it does | Use it when |
|---|---|---|
| [Discover](/libraries/discover) | Searches the TMDB catalogue (Deezer charts for music) and adds a title to a library | Adding something you do not have |
| [Import](/libraries/import-existing) | Reads folders already on disk, matches them to TMDB, files them under a root folder | Adopting an existing collection |
| [Smart lists](/libraries/smart-lists) | Keeps a list filled from TMDB filters and optionally adds new matches automatically | You want the library to grow on its own |
| [Requests](/libraries/requests) | Lets household members ask for a title, which an admin approves into the library | Other people use the server |

All four end in the same place: a library row, a root folder, a quality profile, and a monitored flag.

## Libraries and root folders

A library is a container; a root folder is a path. Libraries are created under **Settings → Library & Storage → Libraries**, where you also attach the root folders the library may write to. One root folder can belong to only one library at a time, and Cinephage refuses to add a title when no writable root folder exists for its media type.

Each media kind has one default library. You can create additional libraries for the same kind when you want a separate shelf - an anime library beside a standard one, for example - and the movie and TV list pages then expose a **Library** filter. That filter only appears when a sub-library exists.

:::note
A root folder's media type is fixed at creation. A TV root folder cannot hold movies, and an import that targets the wrong type is rejected rather than filed somewhere unexpected.
:::

## What a library row holds

Whatever the media kind, a row carries four groups of fields:

| Group | Fields |
|---|---|
| Identity | TMDB id (movies, series), TVDB id (series), MusicBrainz ids (artists, albums), optional IMDb id |
| Metadata | Title, original title, year, overview, poster, backdrop, genres, network or studio |
| Acquisition | Library, root folder, quality profile, monitored flag, minimum availability and delay (movies), language profile and subtitle preference |
| State | Path, file counts, size, added date, and for series the episode and season counters |

Files are separate rows with their own quality, media info, size and relative path, which is what makes "in the library, no file yet" a normal state rather than an error.

## Reading the list header

Each list page header reports two numbers: how many rows are shown and the unfiltered total for the library scope. A filter that hides everything reads "0 of 412", not "0" - the difference between an empty library and an over-narrow filter.

The counters are the same data the tasks use. A series with `12/24` episodes is a series the missing-content search will keep working on, and one with `24/24` is one only the upgrade search will touch.

## Where to start

1. Create the library and attach a root folder: **Settings → Library & Storage → Libraries**.
2. Add one title from [Discover](/libraries/discover) and watch it move through [Activity](/libraries/activity).
3. Set up an indexer and a download client if you have not already: [Indexers](/integrations/indexers) and [Download clients](/integrations/download-clients).
4. Bring in what you already have: [Import an existing library](/libraries/import-existing).
5. Fill the gaps with a [smart list](/libraries/smart-lists) or a [request queue](/libraries/requests).

## Naming and paths

Where a file lands is decided by the naming settings, not by the add dialog. The root folder is the base; the movie folder, season folder and filename come from the tokens configured under **Settings → Library & Storage → Naming**. Import, rename and scan all use the same service, so a file imported today and a file renamed next year end up in the same shape.

## Monitoring is the switch

Nothing is downloaded unless the thing being downloaded is monitored. For movies that means the movie row; for TV it means the series **and** the episode rows; for music it means the album (and the artist, for discography searches).

Monitoring is what the background tasks read:

| Task | What it searches for |
|---|---|
| Missing Content Search | Monitored items with no file |
| Upgrade Search | Better-quality releases for items that already have a file |
| Cutoff Unmet Search | Upgrades for items with a file whose profile still allows upgrades |
| New Episode Check | Recently aired episodes of monitored series |

All four run from **Settings → Monitoring → Tasks**, and each can be disabled there. The calendar reads the same flags, which is why an unmonitored series produces no episodes on it - see [Calendar](/libraries/calendar).

The profile's **Upgrade until score** is a target shown in a file's score panel; it no longer stops upgrades. **Allow Upgrades** on the profile is the switch that decides whether a file is ever replaced - see [Movies](/libraries/movies#cutoff-and-upgrading).

## Two things that look like libraries but are not

**Live TV** is not a shelf. Channels, EPG and exports come from portal accounts and playlists, have no files on disk, and never appear in the movie, TV or music lists. They are covered in [Live TV](/live-tv).

**Streams** are files the library does not own. A `.strm` file or an album served by the streaming profile makes a title playable without a local copy, and the library counts it as present - which is why a streaming-only album can show as in-library with zero bytes on disk. See [Streaming](/integrations/streaming).

## Quality profiles per kind

Video profiles grade movies and episodes with custom formats and a score. Music profiles use an ordered audio ladder instead, because "2160p HDR10" has no meaning for a FLAC file. Both live under **Settings → Library & Storage → Quality Settings**, and a profile is assigned per item, per library, or left to the default.

Profiles decide three things that matter day to day: whether a release is accepted at all, whether a better release is worth grabbing, and whether upgrades are allowed at all. Those rules are covered in [Quality profiles](/quality/quality-profiles) and [Scoring](/quality/scoring).

## Where the switches live

Almost every complaint about a library turns out to be a switch in one of four places, so it is worth knowing which one owns which decision:

| Decision | Lives in |
|---|---|
| Where files go | Root folder, attached to a library |
| What counts as a good release | Quality profile and custom formats |
| Whether anything is searched at all | Monitoring, on the item or its episodes |
| Whether a search becomes a file | Indexers and download clients |

If a title is in the library with no file, the first two are already answered. The question is which of the last two is missing.

## Watching what happened

| Page | Shows |
|---|---|
| [Activity](/libraries/activity) | The download queue, import history, search history and untracked downloads |
| [Calendar](/libraries/calendar) | Release dates, air dates and album dates for what you follow |
| [Unmatched files](/libraries/unmatched) | Files the library scan could not attach to a title |

## Accounts

Admin accounts can add, monitor, edit and delete. Non-admin accounts browse the library read-only; the monitoring toggles and add buttons are hidden for them, and the server rejects the corresponding write requests. Requesting is the exception: a non-admin account can file requests if requests are enabled. See [Users and authentication](/system/users-and-auth) and [Requests](/libraries/requests).
