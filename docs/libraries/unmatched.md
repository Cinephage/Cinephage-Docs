---
title: Unmatched files
description: Files the library scan could not identify, and how to match them by hand.
---

# Unmatched files

The library scan walks a root folder, reads every media file, and tries to attach each one to a movie or an episode. When it cannot, the file is not dropped and not guessed at - it is recorded as an unmatched file, with what the parser managed to read from its name.

Most libraries accumulate a handful. A folder of episodes with no season numbers, a movie filed under a foreign title, a file named `video.mkv`: all of them end up here rather than in the wrong place.

## What produces an unmatched file

| Producer | Reason |
|---|---|
| Disk scan finds a file inside a root folder that matches no movie or episode | `no_match` |
| The best TMDB candidate scores below the confidence threshold | `low_confidence` |
| Several candidates score close to each other | `multiple_matches` |
| The candidates are a near tie and cannot be resolved safely | `ambiguous` |
| A suggestion was explicitly rejected | `rejected` |
| The filename could not be parsed at all | `parse_error`, `parse_failed` |
| A rule routed the file to human review | `manual_review` |
| The file sits under a root folder that conflicts with its library's type | `root_folder_conflict` |

The confidence threshold is the **Auto-match confidence threshold** under **Settings → Library & Storage → Libraries**, a 0–1 value. Raising it moves more borderline matches into this list; lowering it files more files automatically, some of them wrongly. The scan interval and **Scan on startup** are on the same page.

Only files inside a configured root folder are scanned. A download sitting in a completed-downloads folder is not an unmatched file - that is the [Activity → Unmatched](/libraries/activity) list, which handles downloads a client still holds.

## Reading the list

Files are grouped by folder, because that is how they exist on disk: one show folder with twelve unmatched episodes is one problem, not twelve.

| Column | Meaning |
|---|---|
| Path | The file's location under the root folder |
| Parsed title, year, season, episode | What the parser read out of the filename |
| Size | File size |
| Discovered | When the scan first saw it |
| Suggested match | TMDB candidates, when the matcher found any, and why they were not taken |

Grouping can be by immediate folder or by show folder. **Expand All** and **Collapse All** apply to the whole group list, and the header counts how many files need attention. The toolbar also switches between **Folder View** and **List View**, filters by media type, and paginates at 25, 50 or 100 files per page.

The page also lists **library issues**: movies and series whose root folder is missing or invalid. Those are not unmatched files, but they block imports in the same way, so they are reported in the same place with a control to pick a replacement root folder.

## Matching one file

**Match** opens a two-step dialog:

1. Search TMDB for the title. Results show the poster, title and year, and the result count.
2. Choose the target. For a movie, that is the film. For a TV show, pick the series, then set **Season** and **Episode** - pre-filled from what the parser read, and editable, because the parser is frequently half right.

Confirming attaches the file to that row immediately. If another file already covers that episode under the coverage rule, the manual match displaces it rather than leaving a duplicate, and the unmatched row disappears.

## Matching a folder

**Match folder** does the same for every file in a folder, with a season override and a per-file list showing what will happen to each one. For a show folder, the season is applied to the files that have no season in their name, and files that already parse a season keep theirs.

This is the efficient path for a season pack that was dropped into the root folder by hand.

## Batch operations

| Operation | Scope | Safety |
|---|---|---|
| Batch match | Selected files | You pick the target once; season/episode come from each file's parsed numbers |
| Force match | One file | Takes the top suggestion regardless of the confidence threshold |
| Force match all | Every eligible file | Only files whose reason is `multiple_matches` **and** whose top candidate scores at or above the threshold (0.9 by default) |

Force match all deliberately skips `ambiguous` rows. A near-tie between two candidates is exactly the case where an automatic decision is most likely to be wrong, so it stays manual.

:::warning
A forced match wins over the matcher, not over reality. If a file is attached to the wrong movie, the library will report a file for a title you do not have, and the real title will keep showing as missing. Check the parsed title before forcing, especially on foreign-language releases.
:::

## Deleting instead of matching

If the file does not belong in the library at all - a sample, an extras featurette, a duplicate - **Delete** opens a confirmation that removes the row from the list; the **Also delete file from disk** checkbox decides whether the file itself goes. Ticked, the file is permanently deleted and cannot be recovered; unticked, only the unmatched row is removed, so the next scan will find the file again. If a file should stay on disk but out of the library, move it outside the root folder.

**Re-process Files** in the toolbar re-runs detection over the whole unmatched list, which is the way to retry a batch of files after changing the threshold or a series type.

## Why a match can be wrong in the other direction

Two failure modes produce bad libraries rather than unmatched files:

- **Threshold too low.** A file matches a plausible but wrong title, so it never appears here and never gets noticed. The symptom is a movie with a file you did not expect, or a series whose episode count is right but whose episode titles are wrong.
- **Wrong series type.** Daily shows and anime with absolute numbering parse differently. A daily episode named with a date will not match a standard season/episode pattern, and lands here as `no_match`.

For the second case, setting **Series Type** correctly on the series - **Daily** or **Anime** - makes the scan parse those files the way they are actually named.

## After a match

A match writes a file row against the chosen title and clears the unmatched row. Everything downstream then behaves as if the file had been imported normally:

- The movie or episode shows **Has File**, and the series' file counters move.
- The file is eligible for the upgrade search, so a below-cutoff file will be replaced when a better release appears.
- Subtitles are searched for it on the next subtitle task run.
- If the file is still on disk but the library entry is later removed, the next scan re-adds it here rather than losing it.

A match does not move or rename the file. If the path is outside the naming convention, **Rename** on the media detail page re-files it once the match exists.

## Preventing the next batch

Unmatched files are cheap to fix one at a time and expensive in bulk, so a little naming discipline goes a long way:

| Habit | Why it matters |
|---|---|
| Keep the title and year in movie filenames | The parser needs both to match confidently |
| Keep `SxxExx` in episode filenames | Absolute numbering or bare numbers parse as something else |
| Set **Series Type** correctly on the series | Daily and anime numbering parse differently from standard |
| Let the import rename on the way in | The naming settings are more consistent than hand-editing |
| Do not hand-edit files inside a root folder without re-scanning | The scan heals renames, but only when it runs |

Raising the confidence threshold is the other lever, and it cuts both ways: fewer wrong matches, more files here. Tune it once, after a first import, when you can see which failure you actually have.

## Music is separate

Album folders the music scanner cannot identify do not appear on this page. Music has its own list: **Folders needing attention** on the music library, which reports folders that could not be resolved on MusicBrainz and lets you search for the release group or ignore the folder. See [Music](/libraries/music).

## A practical cleanup order

1. **Sort by folder.** One folder usually explains all its files.
2. **Fix the obvious ones by folder** - a season folder with a known show is one folder match, not twelve file matches.
3. **Look at the parsed titles** for the rest. If the parser got the title wrong because of a release-group prefix or a foreign title, search TMDB for the parsed title, not the filename.
4. **Force match** only what you have inspected. **Force match all** is for a bulk import you already trust.
5. **Delete** what should not be in the library, then re-run the scan to confirm the list is empty.
