---
title: Library questions
description: Root folders, libraries, scans, matching, monitoring, renaming, sidecar files and the calendar.
---

# Library questions

## What is the difference between a library and a root folder?

A library is a container; a root folder is a path on disk.

- **Libraries** are created under **Settings → Library & Storage → Libraries**. Each has a media type (movies, TV, music), a classification (standard or anime), and a set of attached root folders. Each media type has one default library, and you can add more when you want a separate shelf.
- **Root folders** are the directories Cinephage may write to, configured on the **Root Folders** tab. A root folder belongs to exactly one library at a time, and each carries a media type: a TV root holds series, and adding a movie with no movie root folder is refused rather than filed in the wrong place.

The split matters because the library carries the defaults: **Monitor by default**, **Search on add**, and **Want subtitles** are library properties, so a second library can behave differently from the first without touching global settings.

## How do I adopt media I already have?

Three steps, in this order:

1. Add a root folder under **Settings → Library & Storage → Root Folders** and attach it to the library for that media type.
2. Run a scan - **Scan now** on the Root Folders tab, or the **Library Scan** task under **Settings → Monitoring → Tasks**.
3. Review what the scan could not place: **Library → Unmatched Files** lists files it found but could not match to a title.

The scanner walks the root folder, parses each file name, and matches it against TMDB or MusicBrainz. What it cannot match stays on disk, untouched, and appears in Unmatched Files with a manual-match action.

For a collection with an unusual layout, **Library → Import** is the alternative: it lets you pick a source directory, shows what it detected per file, and lets you correct the match before anything is filed.

## Why is my media not showing up after a scan?

Check these in order, because each one fails silently rather than with an error:

| Cause | How to confirm |
|---|---|
| The folder is not a root folder attached to a library | Settings → Library & Storage → Root Folders shows the path and its library |
| The container cannot see the path | The root folder is marked inaccessible; the host path and the container path differ |
| The file was found but not matched | Library → Unmatched Files lists it |
| The scan has not finished | Scan status on the Root Folders tab; a large library with no ffprobe is slow |
| The media type is wrong | A movie file inside a TV root is rejected, not filed |

The most common version of this is a Docker path mistake: the host directory is mounted at `/media`, but the root folder was entered as the host path (`/mnt/user/media`). Cinephage can only see what the container can see.

## Why are files landing in Unmatched Files?

Because the name did not resolve to a title with enough confidence. Matching is name-driven:

- **Movies:** a folder or file carrying the title and a year (`The Thing (1982)/The Thing (1982).mkv`) resolves most reliably.
- **TV:** the file name needs an episode marker - `S01E02`, `1x02`, a separated air date (`2026.11.17`), or absolute numbering (`Show - 05`). A season pack name does not stop a file inside it from being read as a single episode.

Anything ambiguous goes to Unmatched rather than to a guess, which is deliberate: filing a file under the wrong movie is worse than leaving it visible for review. From Unmatched you can search, match it manually, and the file moves into place.

## What does monitored actually change?

Everything automatic. An unmonitored item is never searched, never upgraded, and never appears in the calendar.

| Media | Monitored means |
|---|---|
| Movie | The movie row is monitored: missing-content and upgrade searches include it |
| TV | The series **and** the episode rows are monitored; both flags are required |
| Music | The album is monitored; the artist drives discography searches |

The defaults come from the library (**Monitor by default**), and the add dialogs let you override per item - including season selection for a series, and whether specials are included.

:::note
Monitoring is not the same as having a file. A monitored movie with no file is the normal state right after you add it, and it is what the missing-content search exists to fix.
:::

## Why is my calendar empty?

The calendar is not a release feed for everything you own; it draws on different sources per media type.

- **Episodes** appear only when the series is monitored, the episode is monitored, **and** the episode has an air date from the metadata provider. An unmonitored series contributes nothing, which is the usual cause of an empty TV calendar.
- **Movies** come from two places: TMDB's now-playing and upcoming lists, and release events for titles in your library. Library titles are dated by their digital, physical or TV release, not the theatrical date. **Library movies only** hides everything that is not already in your library.
- **Music** needs a monitored album with a full release date. Partial dates (`YYYY-MM`) from MusicBrainz cannot be placed on a day and are skipped.

The filters on the page narrow this further: content type, minimum rating, genres, certification and adult exclusion. Rating, content rating and genre filters apply to releases that are *not* in your library - the page says so next to **Library movies only** - so turning them up will not hide your own titles.

There is also a subscribable feed. Each account has its own calendar key and iCalendar URL, minted on first request from the calendar settings, with its own options for which media types to publish and how far back and forward to look. Revoking the key revokes the feed.

## Can Cinephage write `.nfo` files and artwork for Jellyfin or Kodi?

Yes, under **Settings → Library & Storage → File Management → Metadata Sidecar Files**. It writes Kodi-compatible `.nfo` metadata and, optionally, poster and fanart images fetched from TMDB.

The options that matter:

| Option | Effect |
|---|---|
| Sidecar files enabled | Master switch for writing sidecars at all |
| Overwrite existing files | Regenerate every sidecar on import, or only write the ones that are missing |
| Download poster & fanart artwork | Fetch images from TMDB; off means `.nfo` only, with no image requests |
| Write files for TV shows | Per-level switches for show, season and episode sidecars |

Movies always get an `.nfo`. If the files already exist from another tool, leave overwrite off - otherwise an import replaces them with Cinephage's version. To backfill a library that predates the setting, run the **Regenerate Sidecar Files** task.

## Should I move, copy, hardlink or symlink?

Under **Settings → Library & Storage → File Management**, the import method decides what happens to the file in the download directory.

| Method | Behaviour | Cost |
|---|---|---|
| Move (default) | Moved into the library. On the same filesystem it is a hardlink and instantaneous; across filesystems it is a copy then a delete | No extra space, no seeding after import |
| Copy | Copied, originals kept in place. Hardlinked when possible | Needs space for both copies unless hardlinked |
| Symlink | A link points at the source. Nothing is copied or moved | The library entry breaks if the source is removed |

**Use Hardlinks When Possible** is on by default and applies to Move and Copy. A hardlink shares the inode, so the torrent keeps seeding while the library sees the file, and no space is used twice. The catch is that hardlinks require both paths to be on the same filesystem - a download directory on one mount and a library on another silently fall back to a copy.

:::warning
Symlink mode is for setups that need it, not a space-saving default. If your download client removes completed torrents, or you clean the download directory, every symlinked library entry becomes a dangling link. Root folders used by symlink mode also need **Preserve symlinks** enabled.
:::

## How do I fix file names in bulk?

Renaming lives with naming: **Settings → Library & Storage → Naming** holds the presets and the token list. Library-level rename actions preview the result before touching anything, and the preview distinguishes three states - correct, will change, and collision - because two files resolving to the same name is the failure mode that matters.

A mass rename changes paths on disk. Plex, Jellyfin and Emby will re-match the affected items, so read the preview rather than confirming through it.

## Why did a file import but show no media info?

Because ffprobe is not available to the process. Media info - codecs, resolution, audio tracks, embedded subtitles - is read with ffprobe; without it, the import still succeeds but the file's technical details are missing or guessed from the name.

The Docker image includes ffmpeg, so this is almost always a bare-metal install. Install ffmpeg (`ffmpeg`/`ffprobe` on `PATH`, or set `FFPROBE_PATH`), then rescan. The startup log states whether ffprobe was found, and says so explicitly when it is missing.

Where to go next: [Libraries](/libraries) for how titles and files are stored, [Calendar](/libraries/calendar) for the feed and its filters, and [Naming](/quality/naming) for the token reference behind renames.
