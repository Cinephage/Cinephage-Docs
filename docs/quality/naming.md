---
title: Naming
description: "File and folder naming schemes in Cinephage: defaults, tokens, presets, and renaming files already on disk."
---

# Naming

Naming decides what an imported file is called and where it sits under its root folder. It runs on
every import - automatic or manual - and it can be re-run over the existing library when you change
your mind.

Everything on this page lives under **Settings → Library & Storage → Naming**.

## The schemes

Seven format strings produce every path Cinephage writes.

| Field | Produces |
|---|---|
| Movie Folder Format | The folder a movie lives in |
| Movie File Format | The movie's file name |
| Series Folder Format | The show's folder |
| Season Folder Format | The season folder inside it |
| Episode File Format | A standard episode's file name |
| Daily Episode Format | The file name for a daily/dated show |
| Anime Episode Format | The file name for an anime episode, with absolute numbering |

The effective layout is root folder → movie or series folder → season folder (TV) → file.

A format string may contain `/`, which creates subfolders. That is how a scheme like
`{Studio}/{CleanTitle} ({Year})` works for movies without changing any other setting.

## The defaults

These are the shipped values. They follow the TRaSH Guides recommended schemes.

```text
Movie folder:   {CleanTitle} ({Year}) {MediaId}
Movie file:     {CleanTitle} ({Year}) {edition-{Edition}} [{QualityFull}]{[{HDR}]}{[{AudioCodec} {AudioChannels}]}{[{VideoCodec}]}{-{ReleaseGroup}}

Series folder:  {CleanTitle} ({Year}) {SeriesId}
Season folder:  Season {Season:00}
Episode file:   {SeriesCleanTitle} ({Year}) - S{Season:00}E{Episode:00} - {EpisodeCleanTitle} [{QualityFull}]{[{HDR}]}{[{AudioCodec} {AudioChannels}]}{[{VideoCodec}]}{-{ReleaseGroup}}

Daily episode:  {SeriesCleanTitle} ({Year}) - {AirDate} - {EpisodeCleanTitle} [{QualityFull}]{[{VideoCodec}]}{-{ReleaseGroup}}
Anime episode:  {SeriesCleanTitle} ({Year}) - S{Season:00}E{Episode:00} - {Absolute:000} - {EpisodeCleanTitle} [{QualityFull}]{[{HDR}]}{[{BitDepth}bit]}{[{VideoCodec}]}{[{AudioCodec} {AudioChannels}]}{-{ReleaseGroup}}
```

Rendered, a movie folder becomes `The Film (2024) {tmdb-12345}` and its file becomes something like
`The Film (2024) [Bluray-1080p][DV][DTS-HD MA 7.1][x265]-GROUP.mkv`. The media-server ID format
setting switches the ID between `{tmdb-12345}` (Plex style) and `[tmdbid-12345]` (Jellyfin style).

`{MediaId}` and `{SeriesId}` render the appropriate ID for the configured media server; that is the
only reason the two ID settings exist.

## Tokens

Tokens are the `{...}` placeholders. They fall into categories: movie, collection, series, episode,
quality, video, audio, release, and conditional patterns. The full table, with descriptions, is in
[the token reference](/reference/yaml/naming-tokens) - it is long and worth reading there rather
than here.

Three things about tokens are worth knowing before you edit a format:

- **Format specifiers** work where a number benefits from padding: `{Season:00}` renders `01`,
  `{Absolute:000}` renders `001`.
- **Conditional patterns** include a segment only when the token has a value. `{[{HDR}]}` produces
  `[DV]` for a Dolby Vision release and nothing at all for an SDR one, brackets included.
  `{prefix{Token}suffix}` is the general form, and `{edition-{Edition}}` is the common special case.
- **Tokens are sanitised.** Illegal characters - including `/`, `<`, `>`, `|`, `?`, `*` - are
  stripped from token values, so a title can never inject a path separator. A segment that renders
  to nothing, or to `.`/`..`, is dropped rather than written.

The format editor has a token picker with search, grouped by category, and a live preview under each
field. The preview updates as you type; the rename plan does not, because it uses saved settings.

## Options

Under **Advanced Options** on the naming page:

| Setting | Values | What it changes |
|---|---|---|
| **Multi-Episode Style** | Range `S01E01-E03`, Extend `S01E01E02E03`, Duplicate `S01E01.S01E02`, Repeat `S01E01.E02.E03`, Scene `S01E01-S01E03` | How a file covering several episodes is named |
| **Colon Replacement** | Smart, Delete, Dash, Space Dash, Space Dash Space | How `:` in a title is handled. Smart turns `Title: Subtitle` into `Title - Subtitle` and drops bare colons |
| **Media Server ID Format** | Plex style (curly braces), Jellyfin style (square brackets) | How TMDB/TVDB IDs are embedded in folder names |
| **Replace Spaces With** | any string | Substitutes spaces in the rendered name |
| **Use 'Specials' folder for season 0** | on/off | Season 0 goes to `Specials` instead of `Season 00` |
| **Include quality tokens** | on/off | Off makes `{QualityFull}`, `{Resolution}`, `{Source}` and PROPER/REPACK render empty |
| **Include media info** | on/off | Off makes the codec, HDR, bit-depth and audio tokens render empty |
| **Include release group** | on/off | Off makes `{ReleaseGroup}` render empty |

All options in the **Advanced Options** panel are preset-aware: applying a setup preset rewrites
them as well (server presets set the ID format and folder fields, style presets set the name fields
and spacing/colon/multi-episode options, detail presets set the include-quality, media-info and
release-group switches, and the preset defaults cover the rest). Changing one here afterwards
overrides the preset value for the current draft.

:::warning
"Use 'Specials' folder" only affects new writes. Existing specials stay where they are until a
rename job runs, which is exactly what the rename review page is for.
:::

## Presets

The page opens with three dropdowns that together describe a scheme:

- **Server Preset** - Plex, Jellyfin, Emby and similar targets.
- **Naming Style** - the shape of the name.
- **Detail Level** - how much quality, media-info and group detail is appended.

Choosing any of them rewrites the draft formats; it does not save. The card below the dropdowns
shows the **Current Saved Setup**, so you can always see what is actually in force versus what you
are editing. If you hand-edit a field afterwards, the page says the preset dropdowns no longer
describe the formats.

**Custom Presets** are yours: **Save Current as Preset** stores the current draft under a name and
optional description, and loading one replaces the draft (with a confirmation, because it discards
unsaved edits). Delete a preset from the same panel.

Format validation runs as you type. A field with a syntax error must be fixed before saving, and
the panel reports it with a count (`N format field(s) have syntax errors that must be fixed before
saving`); fields with warnings are flagged but saveable.

## Renaming files already on disk

**Review Rename Plan**, in the naming page header, opens a preview of what the last **saved** naming
settings would do to your library. Save first if you have an unsaved draft; the review page tells you
which state it is using.

The page reports:

| Figure | Meaning |
|---|---|
| Total Files | Every file considered |
| Will Change | Files whose path differs under the current scheme |
| Already Correct | Files that already match |
| Collisions | Two files that would end up at the same path |
| Errors | Files that cannot be processed |

Filter between those categories, filter by media type (**All**, **Movies**, **TV**), and read each
row's current path against its proposed one.

1. Open **Review Rename Plan**; the preview builds automatically (select **Refresh** to rebuild it
   later).
2. Check **Collisions** and **Errors** first. A collision means two files would land on the same
   name; renaming into it would lose one. Fix the scheme or the source files before proceeding.
3. Select the **Will Change** rows you want, or select all.
4. Select **Rename Selected (n)** and confirm.

:::danger
A mass rename changes library paths. Plex, Jellyfin and Emby will have to re-match the affected
items, and torrent hardlinks can be affected. Preview the list before confirming; the review page
exists so that this is a decision rather than an accident.
:::

Two behaviours worth knowing while the page is open:

- Renaming is paused while a library scan is running, and the page says so. Wait for the scan.
- Renaming only touches paths. Files that are correctly named are left alone, so running the plan
  twice is harmless.
- **Reorganize Folders**, next to the tabs, renames the top-level movie or series folder for each
  selected **Will Change** row using the saved folder formats - separate from renaming the files
  themselves. It updates the stored path, moves the folder on disk with its companion files, and
  refuses an item tracked at the root folder level. Like renaming, it is paused during a library
  scan.

## Where naming meets the rest of the pipeline

- Naming runs at import time, after the file lands and before the library row is written. It is not
  applied to downloads in progress.
- The scheme applies to file and folder names only. Root folders are chosen at import time from the
  library or item assignment, never from a format.
- A movie that keeps several [desired qualities](/libraries/movies#adding-a-movie) has one file per
  resolution. If the format gives two of them the same name, the second one gets its resolution added,
  as in `The Film (2024)-GROUP - 1080p.mkv`, and a rename keeps it. The default format contains the
  quality, so its names already differ.
- Sidecar files are written alongside the media with matching names; that behaviour belongs to
  [File management](/quality/file-management).
- A renamed file keeps its quality metadata; the score does not change because the name did.
