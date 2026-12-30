---
title: Importing an existing library
description: Adopting media already on disk, with the import wizard and the library scan.
---

# Importing an existing library

There are three ways to bring media you already have into Cinephage, and they solve different problems:

| Route | Use when |
|---|---|
| Import from Radarr and Sonarr | Those apps manage the collection today and still run |
| Library scan | A large collection already sits under a folder you are about to make a root folder |
| Import wizard (**Library → Import**) | One folder, a season, or a batch you want to review title by title |

The wizard files and renames as it goes, and can move, copy or link. The scan reads files where they already are and attaches them to library rows; it renames nothing, and deleting is never part of it.

## Coming from Radarr or Sonarr

**Settings → System → Radarr / Sonarr** reads a running Radarr or Sonarr and takes over its root folders, quality profiles, download clients and titles, each title with its folder, profile and monitoring. You see what will be taken over before anything is written. Files stay where they are and nothing is downloaded during the import, and you can run it again later to add what is new.

Indexers, history and the blocklist are not part of it, and the passwords of the download clients have to be typed again.

[Migration](/system/migration#3-import-from-radarr-and-sonarr) goes through it step by step. Afterwards, run a library scan as described below, so that the files are matched to the imported titles.

## Route one: scan a root folder

This is the path for an existing collection that is already organised the way you want it.

1. Create the library under **Settings → Library & Storage → Libraries**, or use the default one for that media kind.
2. Add the folder as a root folder and attach it to the library. One root folder belongs to one library.
3. Start a scan with **Scan Libraries** on **Settings → Monitoring → Storage Status** (per folder from the root folder list), or let the **Library Scan** task in **Settings → Monitoring → Tasks** run it on its schedule.

The scan walks the folder, parses each filename, matches it to TMDB, and writes file rows against the matching movies and series. It also records counters (`episode_count`, `episode_file_count`, season counts) as it goes.

What it does not do is create library entries it is not confident about. Anything below the **Auto-match confidence threshold** goes to [Unmatched files](/libraries/unmatched) with the reason, and you resolve it there. That is the intended division of labour: the scan is a bulk operation, the unmatched list is the exception queue.

:::note
The scan only reads inside root folders. Moving a folder into a root folder is what makes it visible; pointing Cinephage at a parent folder that contains root folders is rejected as an overlapping root folder.
:::

### Scan settings that change the outcome

| Setting | Effect |
|---|---|
| Auto-match confidence threshold | How sure the matcher must be to file a file automatically (0–1) |
| Scan interval (hours) | How often the periodic scan runs (1–168) |
| Scan on startup | Runs a scan when the app starts |
| Watch filesystem for changes | Reacts to filesystem changes between scans |

These sit with the library's scan settings under **Settings → Library & Storage → Libraries**, whose own description notes that they are global for now. Watch mode is the difference between "new files appear within a minute" and "new files appear after the next scan interval". Both work; only one is quiet.

## Route two: the import wizard

**Library → Import** (or **Import** on a movie or series detail page) opens a four-step wizard:

```text
Select Path  →  Review Matches  →  Import  →  Complete
```

### Step 1 - Select Path

Browse the server's filesystem: **Go to /** for the root, **Show root folders** to jump to a configured root, or walk down from the current directory. Choose a media type - it is locked when the wizard was opened from a library item, because the item already knows what it is.

Then detect:

- **Auto Detect** reads the folder and proposes items.
- **Detect Selected** limits detection to the folders or files you ticked.

Detection groups files into items (a movie folder, a season folder, a single episode) and reports what it read: the parsed title and year, the seasons it found, the file count, and a confidence percentage for the proposed match. A file whose name contains a season/episode pattern is flagged **Looks like TV** instead of being guessed as a movie.

### How detection reads a folder

Detection is filename work, not tag work. Each file's stem goes through the release parser, which extracts title, year, season/episode markers, resolution, source, codec and release group. The parsed title is then matched against TMDB, and the confidence score is the similarity between the two.

Three consequences follow, and they explain almost every "why did it pick that" moment:

- A file named after its release (`Show.S02E04.1080p.WEB-DL.x264-GROUP.mkv`) parses well; a file named `ep4.mkv` parses to nothing.
- A folder that carries the title (`The Wire/Season 2/04 - Duck and Cover.mkv`) is helped by its parent folder name, which is why grouping by folder beats matching file by file.
- Tags are not consulted for video. An MP4 with a perfect title tag and a filename of `movie.mp4` is still an unmatched file.

### Step 2 - Review Matches

Each detected item gets a row with a status: **Ready**, **Needs Input**, **Imported** or **Skipped**. You can filter by status and by media type, and search the detected list.

For an item that needs input:

1. Search TMDB (**Search TMDB titles…**) and pick the right title.
2. Choose the target: **Match Existing Library Item** (the title must already be in the library) or **Create / Import as New** (creates the library entry and imports into a chosen root folder).
3. Set the **Destination Root Folder** - only writable root folders of the right media type are offered.
4. For TV, confirm the season. If a season in the folder does not map to a season on the series, the wizard says so and asks for a **Season Override**; episodes without a detected season number use the override too.

Bulk helpers exist because an unorganised collection is mostly the same problem repeated: **Apply Match to Season**, **Apply Match to All Seasons**, **Apply to All Movies**, **Apply to All TV Shows**, and bulk destination assignment per media type. Items you do not want are skipped with **Skip Item**, **Skip Season** or **Skip Series**, and a skipped item is excluded from the import rather than failing it.

**Needs Input** items block the next step: the wizard reports how many are unresolved and refuses to import past them.

### Step 3 - Import

This is where the transfer settings live:

| Method | Behaviour |
|---|---|
| Move | Moves the file into the library; hardlinked instantly on the same filesystem |
| Copy | Copies, or hardlinks when possible; the original stays where it is |
| Symlink | Creates symbolic links to the originals |

**Use Hardlinks When Possible** is a per-import override of the File Management default. On the same filesystem a hardlink costs nothing and keeps the download seeding; across filesystems it silently becomes a copy, which is why the import records the method it actually used.

Files are renamed on the way in, using the naming settings and the tokens in [Naming](/quality/naming). Episode imports respect the series' season-folder setting.

Small imports run in the foreground with a progress bar. Tick **Run in background** and the import is handed to the job runner instead: the page says it is running in the background and you can leave - watch it in [Activity](/libraries/activity), where a manual import appears as its own job.

### Step 4 - Complete

The last step lists what was imported, per item, with the imported path and the transfer method. **Import Another** restarts the wizard at step 1 with the same session.

## Sub-libraries, anime and root folder types

A root folder belongs to one library, and a library can be a sub-library of its media kind. When an instance has both a standard and an anime library for TV, the two are separate shelves with separate root folders, and the import asks which one a series belongs to.

If **Enforce Anime Root Folders** is on in the root folder settings, anime media can only be added to root folders whose subtype is Anime, and a standard series only to a standard folder. A root folder's subtype defaults to Standard, so a folder left on the default only satisfies standard series, and the setting disables itself when no anime root folder exists. That check runs at import time, so a mismatch is refused with the reason instead of being filed in the wrong library.

The same rule applies to adding from Discover: the add dialog filters the root folder list to the compatible subtype.

## Which route to pick

| Situation | Route |
|---|---|
| A collection managed by Radarr or Sonarr | Import from those apps, then scan |
| 400 films already in `Movies/Title (Year)/Title.mkv` | Scan the root folder, then clear the unmatched list |
| A show folder with seasons named properly | Scan, or one folder match in the wizard |
| A folder of episodes with no season numbers | Wizard, with a season override |
| One downloaded season you want to review before filing | Wizard, opened from the series page |
| Media that should be renamed into your convention | Wizard - the scan attaches files in place and renames nothing |
| A collection in a foreign language with localized titles | Wizard - the per-item review is worth it |

## Adopting without re-downloading

The point of every route is that existing files count as owned. Once imported, a movie shows **Has File**, the series' episode count fills, and the missing-content search stops looking for them. Nothing is re-downloaded, and the upgrade search only considers replacing a file when the profile allows upgrades and a candidate beats it by the profile's **Minimum Improvement**.

The scan and the wizard do not read another tool's database: what a previous installation knew about a file exists here only if it is in the filename, in the file's own tags, or re-read from TMDB. The import from Radarr and Sonarr brings titles, not what those apps knew about each file. A subtitle track inside the video is not a subtitle file: with **Use Embedded Text Subtitles** (or **Read Embedded Image Subtitles (OCR)**) enabled under the language settings, the subtitle pipeline writes a wanted track out next to the video before it searches providers. To accept those tracks as they are instead, turn on [**Count Embedded Subtitles as Present**](../integrations/subtitles.md#embedded-subtitles).

## Common import problems

| Symptom | Cause |
|---|---|
| "No writable root folders configured for this media type" | The root folder is read-only, full, or attached to a library of another kind |
| Items detected but every match wrong | The folder names carry a release-group prefix; search TMDB for the parsed title instead |
| Season numbers are wrong | Season override not set, or the series uses absolute numbering and needs **Series Type: Anime** |
| "This group is already imported in this session" | The same folder was imported twice in one wizard run |
| Files imported but episodes still missing | The file matched a season that does not exist on the series; check the season mapping |
| Import failed on a large batch | Disk space, permissions, or a file that disappeared mid-run. The per-item result says which |
| Everything copied when you wanted hardlinks | Download folder and library folder are different mounts |

The scan and the wizard share their rename logic, so a file imported today and a file scanned tomorrow end up with the same naming. If they do not, the naming settings changed in between - see [File management](/quality/file-management).
