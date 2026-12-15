---
title: Naming tokens
description: Every naming token the rename engine supports, with examples, format specifiers, and sample schemes.
---

# Naming tokens

Cinephage builds file and folder names from a format string. The string is plain text plus tokens in braces; each token is replaced by a value read from the movie, series, episode, or file. Token names are case-insensitive, and a handful have aliases kept for compatibility with Sonarr and Radarr schemes.

```text
{CleanTitle} ({Year}) [{QualityFull}]{[{HDR}]}{-{ReleaseGroup}}
```

produces:

```text
Heat (1995) [Bluray-1080p][HDR10]-GRP
```

## Grammar

| Form | Meaning |
|---|---|
| `{Token}` | Replaced by the token's value; empty if the value is missing |
| `{Token:00}` | Format specifier; everything after the first colon belongs to the token |
| `{[Token]}` | Conditional: the brackets and everything inside vanish when the token is empty |
| `{prefix{Token}suffix}` | Conditional with literal text around the token |
| `{[{AudioCodec} {AudioChannels}]}` | Several tokens inside one conditional block; the block renders only if at least one has a value |

Conditional blocks are what keep names clean. `{edition-{Edition}}` renders `edition-Directors Cut` when an edition exists and nothing at all when it does not, so there is no double space or dangling dash.

Empty brackets, empty parentheses, doubled spaces, and repeated dashes are cleaned up after substitution, so a scheme full of optional blocks still produces a tidy name.

## Tokens

The example values come from *Heat* (1995), Bluray 1080p, x265, DTS-HD MA 5.1, release group `GRP`; and from *Andor* S01E01 "Kassa", aired 2022-09-21.

### Core

| Token | Aliases | Movie example | Episode example |
|---|---|---|---|
| `{Title}` | `SeriesTitle`, `Movie Title`, `Series Title` | `Heat` | `Andor` |
| `{CleanTitle}` | `MovieCleanTitle`, `SeriesCleanTitle`, `Movie CleanTitle`, `Series CleanTitle` | `Heat` | `Andor` |
| `{OriginalTitle}` | `SeriesOriginalTitle`, `MovieOriginalTitle`, `Movie OriginalTitle`, `Series OriginalTitle` | `Heat` | `Andor` |
| `{OriginalCleanTitle}` | `SeriesOriginalCleanTitle`, `MovieOriginalCleanTitle` | `Heat` | `Andor` |
| `{Year}` | `Release Year`, `Series Year` | `1995` | `2022` |

`Title` keeps punctuation as-is; `CleanTitle` removes `<> " / \ | ? *` and collapses whitespace. Neither touches colons the way the final clean-up pass does — that is `colonReplacement`, applied afterwards to the whole name.

### Quality

| Token | Aliases | Movie example | Notes |
|---|---|---|---|
| `{Quality}` | — | `Bluray-1080p` | Source and resolution |
| `{QualityFull}` | `Quality Full`, `Quality Source` | `Proper Bluray-1080p` | Adds `Proper` / `Repack` |
| `{Resolution}` | `Quality Title` | `1080p` | Resolution only |
| `{Source}` | `Quality Type` | `Bluray` | Source only |
| `{Proper}` | — | `PROPER` | Empty when not a proper |
| `{Repack}` | — | `REPACK` | Empty when not a repack |

Sources are normalised: `blu-ray`, `bdrip`, and `brrip` all render `Bluray`; `web-dl` renders `WEB-DL`; `webrip` renders `WEBRip`. An unknown source renders nothing rather than the literal word "unknown".

All quality tokens render empty when **Include Quality** is off.

### Video

| Token | Aliases | Movie example |
|---|---|---|
| `{VideoCodec}` | `Codec`, `MediaInfo VideoCodec` | `x264` |
| `{HDR}` | `MediaInfo VideoDynamicRangeType` | `HDR10` |
| `{BitDepth}` | `MediaInfo VideoBitDepth` | `10` |
| `{3D}` | — | `3D` (empty when not 3D) |

Codecs normalise to `x264`, `x265`, `AV1`, `VP9`, `XviD`, `DivX`, `MPEG2`. HDR normalises to `DV`, `HDR10`, `HDR10+`, or `HLG`; Dolby Vision profiles with an HDR10 base layer still render `DV`. Video, audio, and bit-depth tokens render empty when **Include Media Info** is off.

### Audio

| Token | Aliases | Movie example |
|---|---|---|
| `{AudioCodec}` | `MediaInfo AudioCodec` | `DTS-HD MA` |
| `{AudioChannels}` | `Audio`, `Audio Channels`, `MediaInfo AudioChannels`, `MediaInfo AudioChannelsFriendly` | `5.1` |
| `{AudioLanguages}` | — | `en` |

`AudioLanguages` lists canonical language tags once each, space-separated, skipping duplicates and unknown tracks. A file with only unknown tracks renders `und`.

### Release and ids

| Token | Aliases | Movie example | Episode example |
|---|---|---|---|
| `{ReleaseGroup}` | `Group`, `Release Group` | `GRP` | `GRP` |
| `{Edition}` | `Edition Tags` | `Directors Cut` | — |
| `{TmdbId}` | `TMDB Id` | `949` | `83867` |
| `{TvdbId}` | `TVDb Id` | — | `393189` |
| `{ImdbId}` | `IMDb Id` | `tt0113277` | — |
| `{MediaId}` | `MovieId` | `{tmdb-949}` | — |
| `{SeriesId}` | — | — | `{tvdb-393189}` |

`MediaId` and `SeriesId` include their own braces, because Plex and Emby read them as an id hint. With **Media Server ID Format** set to Jellyfin they render `[tmdbid-949]` and `[tvdbid-393189]` instead. Use `{TmdbId}` when you want the bare number.

`SeriesId` prefers the TVDB id and falls back to TMDB.

### Episode

| Token | Aliases | Example |
|---|---|---|
| `{Season}` | — | `1` — `S{Season:00}` gives `S01` |
| `{Episode}` | — | `1` — `E{Episode:00}` gives `E01` |
| `{EpisodeTitle}` | `Episode Title` | `Kassa` |
| `{EpisodeCleanTitle}` | — | `Kassa` |
| `{Absolute}` | `Absolute Episode` | `1` — `{Absolute:000}` gives `001` |
| `{SeasonYear}` | — | `2022`, the year the season first aired |
| `{AirDate}` | `Air Date` | `2022-09-21` |

`Season` and `Episode` are bare numbers: the `S` and `E` are literal text in the scheme, not part of the token. Multi-episode files render according to **Multi-Episode Style**:

| Style | `{Episode:00}` for episodes 1–3 |
|---|---|
| `range` (default) | `01-E03` |
| `extend` | `01E02E03` |
| `duplicate` | `01-E02-E03` |
| `repeat` | `01 - 02 - 03` |
| `scene` | `01E2E3`, extra episodes unpadded |

With `S{Season:00}E{Episode:00}` and `range`, a three-episode file becomes `S01E01-E03`.

### Collection

| Token | Aliases | Movie example |
|---|---|---|
| `{Collection}` | `Movie Collection` | `Spider-Man Collection` |
| `{CleanCollectionTitle}` | — | `Spider-Man Collection` |

Collection tokens need a TMDB collection id on the movie. Without one they render empty, which is what makes `{edition-{Edition}}`-style conditionals useful for folder schemes too.

## Format specifiers

| Specifier | Applies to | Effect |
|---|---|---|
| `:00` | `Season`, `Episode`, `Absolute` | Zero-pad to two digits |
| `:000` | `Absolute` | Zero-pad to three digits |
| `:ES`, `:pt-BR`, `:zh-Hans` | `Title`, `CleanTitle` | Use the localized title for that language |
| `:First` | `Title`, `CleanTitle` | First alphanumeric character, uppercased, for `A/`, `B/` folder trees |

Localized titles come from the metadata lookups already stored for the item; a language with no stored title falls back to the default title rather than rendering empty.

## Naming options that change the output

| Option | Values | Effect |
|---|---|---|
| **Colon Replacement** | `smart`, `delete`, `dash`, `spaceDash`, `spaceDashSpace` | `smart` turns `: ` into ` - ` and drops a bare `:`; `delete` removes it; `dash` gives `A-B` |
| **Replace Spaces With** | any string | Applied to every space, after token substitution |
| **Include Quality** | on/off | Gates `Quality`, `QualityFull`, `Resolution`, `Source`, `Proper`, `Repack` |
| **Include Media Info** | on/off | Gates `VideoCodec`, `HDR`, `BitDepth`, `3D`, `AudioCodec`, `AudioChannels`, `AudioLanguages` |
| **Include Release Group** | on/off | Gates `ReleaseGroup` |
| **Media Server ID Format** | `plex`, `jellyfin` | Chooses `{tmdb-…}` or `[tmdbid-…]` for `MediaId` / `SeriesId` |
| **Multi-Episode Style** | five styles above | Formats `{Episode}` for multi-episode files |

Illegal filesystem characters (`< > " \ | ? * /` and control characters) are always removed, as are leading dots and trailing dashes and spaces. A name that would start with `.` is stripped because it becomes a hidden file on Linux and the media server never sees it.

## Sample schemes

The default for a new install:

```text
Movie folder:  {CleanTitle} ({Year}) {MediaId}
Movie file:    {CleanTitle} ({Year}) {edition-{Edition}} [{QualityFull}]{[{HDR}]}{[{AudioCodec} {AudioChannels}]}{[{VideoCodec}]}{-{ReleaseGroup}}
Series folder: {CleanTitle} ({Year}) {SeriesId}
Season folder: Season {Season:00}
Episode file:  {SeriesCleanTitle} ({Year}) - S{Season:00}E{Episode:00} - {EpisodeCleanTitle} [{QualityFull}]{[{HDR}]}{[{AudioCodec} {AudioChannels}]}{[{VideoCodec}]}{-{ReleaseGroup}}
```

Example output:

```text
Heat (1995) {tmdb-949}/Heat (1995) [Bluray-1080p][HDR10][DTS-HD MA 5.1][x265]-GRP.mkv
Andor (2022) {tvdb-393189}/Season 01/Andor (2022) - S01E01 - Kassa [WEB-DL-1080p][DD+ 5.1][x264]-GRP.mkv
```

Scene-style, dot-separated, no server id:

```text
Movie file:  {CleanTitle}.{Year}.{QualityFull}{.{HDR}}{.{AudioCodec}}{.{AudioChannels}}{.{VideoCodec}}{-{ReleaseGroup}}
Episode file:{SeriesCleanTitle}.{Year}.S{Season:00}E{Episode:00}.{EpisodeCleanTitle}{.{QualityFull}}{-{ReleaseGroup}}
```

```text
Heat.1995.Bluray-1080p.HDR10.DTS-HD.MA.5.1.x265-GRP.mkv
```

Compact, for people who dislike long names:

```text
Movie file:   {CleanTitle} ({Year}) [{QualityFull}]{-{ReleaseGroup}}
Episode file: {SeriesCleanTitle} ({Year}) - S{Season:00}E{Episode:00} - {EpisodeCleanTitle} [{QualityFull}]{-{ReleaseGroup}}
```

Anime, which keeps absolute numbering in the name so a long-running show is still sortable:

```text
{SeriesCleanTitle} ({Year}) - S{Season:00}E{Episode:00} - {Absolute:000} - {EpisodeCleanTitle} [{QualityFull}]{[{HDR}]}{[{BitDepth}bit]}{[{VideoCodec}]}{[{AudioCodec} {AudioChannels}]}{-{ReleaseGroup}}
```

```text
One Piece (1999) - S01E01 - 001 - I'm Luffy! The Man Who's Gonna Be King of the Pirates! [WEBRip-1080p][x264][AAC 2.0]-GRP.mkv
```

The naming settings page offers a three-part picker — server (Plex, Jellyfin, Emby, Kodi, generic), style (recommended, compact, scene, original release title, anime-focused), and detail (minimal, balanced) — and combines them into one scheme. Every component remains editable afterwards under **Settings → Library & Storage → Naming**.

## Validation

The naming editor resolves the format as you type and reports unknown tokens, malformed braces, and blocks that can never render. A token that exists but has no value for a given item is not an error; it renders empty, as do its conditional blocks.

| Symptom | Cause |
|---|---|
| A token renders empty in every file | Its gate is off: `Include Quality`, `Include Media Info`, or `Include Release Group` |
| `{HDR}` empty on 1080p files | Correct; there is no HDR format to report |
| `{MediaId}` empty | The item has no TMDB id, which should not happen for a matched movie |
| Braces appear literally in output | The name was produced by a nested conditional the parser could not resolve; simplify to one token per block |
| Folder names collide | Two movies share title and year and the scheme has no id; add `{MediaId}` or `{TmdbId}` |

## Related

- [Naming and file management](/quality/naming) for the settings page and rename preview
- [File management](/quality/file-management) for hardlinks, permissions, and imports
- [Table reference](/reference/database/table-reference) for where naming settings are stored
