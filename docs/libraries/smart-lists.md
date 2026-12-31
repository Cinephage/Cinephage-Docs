---
title: Smart lists
description: Build lists that refill from filters or an external source, and optionally add matches to the library automatically.
---

# Smart lists

A smart list is a saved query with a refresh schedule. It caches the items it matches, shows them on its own page, and can add new matches to a library without you being there.

Smart lists are admin-only: the page and its server actions require an admin account.

## How a list is defined

A list is stored as one row with these parts:

| Part | What it holds |
|---|---|
| Name, description | What the list is called and why it exists |
| Media type | Movie, TV or music |
| Source | TMDB Discover, an external list, a CSV export, manual curation, or one of the music sources |
| Filters | The query itself (see below) |
| Sort and item limit | How many items to keep, and in what order |
| Library awareness | Exclude items already in the library; show only upgradeable items |
| Auto-add | Disabled, add only, or add and search |
| Add defaults | Root folder, quality profile, monitored, minimum availability, subtitles, language profile |
| Refresh interval | 1 to 168 hours; 24 is the default |
| State | Last refresh time, status, error, next refresh, cached counts |

The item limit defaults to 100. A list with 100 items and a weekly refresh is cheap; a list with 2,000 items and an hourly refresh is not.

## Filtering a TMDB list

The editor exposes the TMDB discover parameters as controls:

| Group | Filters |
|---|---|
| Quick Presets | **Popular**, **Top Rated**, **New Releases** (recently released), **New Episodes** (recently aired) |
| Basic Filters | Genres (include and exclude, with **Match all** / **Match any**), Year From / Year To, Min Rating, Min Votes |
| Content | Keywords, Original Language, Min / Max Runtime, Age Rating |
| People | Cast & Crew |
| Streaming Platforms | Region and Watch Providers |
| TV Show Status (TV only) | Show Status: Returning Series, Planned, In Production, Ended, Canceled, Pilot |

Quick presets fill the common cases in one click; **Clear Preset** removes the preset's settings again. A list can also be manual curation (`custom-manual`, a source type accepted by the API), which stores no query at all and is labelled **Custom** on its own page and **Manual Curation** in the Smart Lists table - that is a holding list, not a query, and refreshing it does not invent items.

## Sources other than TMDB

| Source | Input |
|---|---|
| TMDB Discover | The filter set above |
| Custom URL | A JSON endpoint returning movie/TV entries, with optional custom headers |
| TMDB list | A public TMDB list id, slug or URL |
| IMDb list | An IMDb list id such as `ls060044601`, or the list URL |
| Trakt list | The address of a public Trakt list. Needs a Trakt client ID under **Settings → Connections → Metadata Providers** |
| Steven Lu | A curated preset list |
| CSV import | A Letterboxd or IMDb export; titles are matched to TMDB on upload |
| Playlist (music) | A Spotify, Deezer, Apple Music or Tidal playlist URL |
| New releases (music) | New release groups by your monitored artists |

A CSV import is a snapshot, not a live link: the import stores the resolved titles, and you upload a new export to update it. The importer reports how many rows matched, how many were skipped (wrong media type or no title), and how many duplicates it removed.

:::note
Import lists show all content types at once. The media type selector at the top of the editor only changes what a **TMDB Discover** list queries - it does not filter an imported list.
:::

## Preview

A TMDB-backed list has a live preview in the editor: it runs the current filters against TMDB and pages through the results, marking items that are already in the library. The preview is capped by the item limit, so what you see is what the list will store after the first refresh.

Music lists have no live preview, and the editor says so: tracks must be resolved to MusicBrainz release groups first, which happens on the first refresh. The list fills as soon as you save, then repeats on its interval.

## Auto-add

Auto-add is opt-in and has three settings:

| Setting | Behaviour |
|---|---|
| Disabled | The list refreshes and shows items; nothing is added |
| Add to library only | New matches become library rows, unsearched |
| Add and search for downloads | New matches become library rows and a search runs |

What a new row looks like is decided by the add defaults on the list: root folder, scoring profile, monitored (on by default), minimum availability (`released` by default), subtitles (on by default) and language profile. Auto Search requires a root folder, and the editor refuses to save a search-enabled list without one.

Only items that survive the library-awareness filter are added, so **Exclude items already in library** is what keeps an auto-add list from re-adding the same title every refresh.

## Refresh, and what "refresh" costs

Lists refresh on the interval you choose: every hour, every 6 or 12 hours, daily, every 2 days, or weekly. The **Smart List Refresh** task in **System → Maintenance → Tasks** walks the lists whose next refresh is due; disabling that task freezes every list.

Each refresh writes a status: `success`, `partial`, `failed` or `running`, plus an error when there is one.

## Working with a list

The list page shows the cached items with badges for **In Library** and **Excluded**, and a filter for either state.

| Action | Effect |
|---|---|
| Refresh (labelled **Sync** on an imported list) | Runs the refresh outside the schedule; in the empty state it reads **Refresh Now** |
| Add to Library | Adds one item, using the list's add defaults |
| Add All | Adds every visible item that is eligible |
| Exclude / Include | Hides an item from this list permanently, or undoes it |
| Show excluded | Makes excluded items visible so they can be restored |

Exclusions are stored as excluded TMDB ids on the list, so an excluded title does not come back on the next refresh. That is the difference between excluding an item and filtering it: a filter re-evaluates, an exclusion sticks.

## Music lists in detail

**Playlist** lists resolve a playlist URL to tracks, then to MusicBrainz release groups. Track resolution is one lookup at a time against a rate-limited API, so the first refresh of a long playlist takes a while; the track limit per refresh defaults to 50 and can be raised to 200.

**New releases** lists only query monitored artists that have a MusicBrainz id, and check a random sample of up to the artist limit each refresh - 30 artists by default. That rotation is deliberate: a watched list of 300 artists would otherwise mean 300 lookups every refresh. Release types default to Album and EP, and the lookback window defaults to 30 days, which keeps the list to things that actually came out recently.

## When a list is empty or stale

| Symptom | Cause |
|---|---|
| "No items found" and no refresh time | The list has never refreshed; run **Refresh Now** |
| Items counted but none shown | **Exclude items already in library** is on and everything matched is owned |
| Auto-add added nothing | Auto-add is disabled, or every item was already in the library |
| A refresh fails every time | The external source moved, changed shape, or started requiring auth |
| Same titles keep coming back | They were filtered, not excluded - filters re-evaluate on every refresh |
| The list stopped updating entirely | The **Smart List Refresh** task is disabled or the list itself is disabled |
