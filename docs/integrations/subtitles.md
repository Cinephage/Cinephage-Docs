---
title: Subtitles
description: Subtitle providers, language profiles, per-item language choices, and where Cinephage writes subtitle files.
---

# Subtitles

Cinephage searches subtitle providers, scores the results against the file it already has, and writes the winner next to the video as a sidecar file. Which languages it looks for is decided by a language profile, with per-item overrides when one title needs something different.

## Providers that ship in the app

Thirteen providers are registered at build time. Each one carries its own language list, so a provider that only serves Portuguese will not be asked for Japanese.

| Provider | Access | Notes |
|---|---|---|
| OpenSubtitles | API key | Largest catalogue; hash matching against the video file |
| OpenSubtitles.org (Legacy VIP) | VIP account | Older XML-RPC API; deprecated for non-VIP accounts |
| Addic7ed | Optional account | TV only; an account raises download limits |
| SubDL | API key | Broad language coverage |
| Subf2m | None | Movies and TV, no key |
| YIFY Subtitles | None | Movies only |
| Gestdown | None | TV only, matched through TVDB |
| Podnapisi | None | Slovenian, Croatian, and English |
| Super Subtitles | None | Hungarian and English, from feliratok.eu |
| Napiprojekt | None | Polish, hash matching only |
| Legendasdivx | Account | Portuguese, frame-rate matching |
| Betaseries | API token | French, TV only, matched through TVDB |
| Assrt | API token | Chinese |

A fresh install has no provider configured. Add the ones whose coverage you want under **Settings → Library → Languages & subtitles → Subtitle Providers**; a provider that needs a key stays unusable until one is entered.

### Provider settings

| Field | Meaning |
|---|---|
| **Name** | Label shown in the table and in search results |
| **Enabled** | Disabled providers are skipped entirely |
| **Priority** | Lower numbers are searched first; drag rows to reorder |
| **Requests/min** | Per-provider rate limit; defaults to the provider's own declared default, otherwise 60 (OpenSubtitles 40, Assrt 30) |
| **API Key**, **Username**, **Password** | Only the fields that provider needs are shown |

Each row shows a health state: **Healthy**, **Throttled** (with the time it resumes), **Unhealthy** after consecutive failures, or **Disabled**. A throttled provider is skipped until its window expires; it is not treated as broken. When it is paused because its key or password was refused, saving a corrected one ends the pause at once. **Test** performs one search against the provider using the stored credentials.

## Language profiles

A language profile is a reusable pair of lists:

- **Audio languages** - most wanted first, optionally with *Prefer original audio* and a require mode that rejects releases whose audio contradicts the list after download.
- **Subtitle requirements** - ordered entries, each with a language, a variant (regular, forced, or both), and a hearing-impaired policy (any, prefer, require, or exclude).

A requirement may be marked as the **cutoff**. Subtitles are acquired for every listed language in order, but once the cutoff requirement is satisfied, later requirements are not pursued. Each requirement can carry its own **minimum score**; the profile-level default is 70.

Profiles are managed under **Settings → Library → Languages & subtitles**. One profile is the instance default and applies to any item without a more specific assignment. Assignment order, most specific first:

1. A subtitle requirement override stored on the movie, series, or episode.
2. A language profile assigned to the item.
3. The default language profile of the item's library.
4. The instance default profile.

The profile also decides whether missing subtitles count against an item: a requirement is satisfied only when a subtitle row exists **and** its file is present on disk. A row whose file was deleted in the file manager therefore shows as missing again on the next check. The one exception is [**Count Embedded Subtitles as Present**](#embedded-subtitles), which lets a track inside the video satisfy a requirement too.

### Per-item choices

A movie or series detail page has its own language settings. Changing the library's default profile offers to apply the new profile to existing items and clear their per-item choices; declining leaves those items on their current profile.

Per-item overrides are stored on the item, not copied into a separate table, so a profile edit is visible everywhere the profile is used.

## How a search is decided

Results are scored on a 0–100 scale shared by movies and episodes.

| Signal | Movie weight | Episode weight |
|---|---|---|
| Hash match | 100 (always wins, clamped) | 100 |
| Title / series+season+episode | 40 title | 30 + 10 + 10 |
| Year | 15 | 10 |
| Release group | 12 | 12 |
| Source (Blu-ray, WEB, …) | 10 | 10 |
| Codec | 5 | 5 |
| Hearing impaired when not wanted | −10 | −10 |
| Forced when wanted | +10 | +10 |
| Popularity (downloads) | up to 10 | up to 8 |
| Rating | up to 5 | up to 5 |

A result below the requirement's minimum score is not downloaded. The default of 70 accepts a good title-and-year match; 100 means only a hash match passes.

When a download fails - a season pack without the episode, an archive that will not open - the next candidate is tried. **Download Attempts per Subtitle** (default 3) caps how many provider downloads one requirement may consume, and the failure is remembered in `subtitle_search_state` so the same dead candidate is not retried on every scan. A season pack is downloaded once for all the episodes that need it, and an episode it does not hold is remembered for a week.

## Where subtitles are written

Sidecars go next to the video file they belong to:

```text
Movies/Heat (1995)/Heat (1995) [Bluray-1080p].mkv
Movies/Heat (1995)/Heat (1995) [Bluray-1080p].en.srt
Movies/Heat (1995)/Heat (1995) [Bluray-1080p].en.forced.srt
TV/Andor (2022)/Season 01/Andor (2022) - S01E01 - Kassa [WEB-1080p].en.hi.srt
```

The pattern is `{video base name}.{language tag}[.forced][.hi].{extension}`. The extension is the format that was actually detected in the downloaded content, not a hardcoded `.srt`: SRT, ASS, SSA, VTT, and SUB are all kept in their own format.

Text subtitles are converted to UTF-8 on write, because providers frequently serve Windows-1252 and every later reader - the sync engine, the media server - expects UTF-8. Character-set problems are fixed at download time, not at playback time.

Storage rules for the database row:

- Movie rows store the path relative to the movie folder.
- Episode rows store the path relative to the directory of the owning episode file, which includes the season folder when the library uses one.
- Paths outside the media folder are refused, and a symlinked target is not followed for a destructive write.

## Embedded subtitles

The library scan runs ffprobe over each file and records the subtitle streams it finds - codec and language - in the file's media info. Those languages are visible on the file card and are used when deciding whether extraction is worth trying.

Three settings under **Settings → Library → Languages & subtitles** change what happens next:

| Setting | Effect |
|---|---|
| **Use Embedded Text Subtitles** | A full text track (SRT, ASS, WebVTT) in a wanted language is written out as a sidecar instead of being downloaded. It is timed against that exact video, so no sync is needed. |
| **Read Embedded Image Subtitles (OCR)** | Blu-ray PGS image tracks are read with Tesseract. Roughly a minute per video, and a few characters may be misread. Needs Tesseract and its language data on the server. |
| **Count Embedded Subtitles as Present** | A track inside the video satisfies a requirement by itself. Nothing is searched, downloaded or extracted for that language. |

All are off by default. Without them, embedded tracks are recorded but nothing is extracted, and subtitles are searched on providers as usual. A requirement that only an embedded track would meet then shows as **Embedded only** instead of **Missing** on the movie page, and the *x of y* counter adds how many are embedded.

### Extract or count?

- **Extract** when you want a separate file: a player that handles sidecars better, or a subtitle you can edit or re-sync.
- **Count** when your player already reads the tracks inside the video and you only want Cinephage to stop looking for them. This also covers image tracks, without OCR.

With both on, counting wins: a language the video already carries is not missing, so there is nothing to extract.

A counted track still has to match the requirement's variant and hearing-impaired policy, and commentary tracks never count. Cinephage decides from the track's language, flags and title, without reading the video, so:

- A track without a language tag never counts.
- A forced track that is neither flagged nor named as forced is taken for a full one. Extraction does not have this problem, because it checks how many lines the track holds.
- Hearing-impaired and commentary flags are only recorded for files probed after upgrading to a version with this setting. For older files, the track title (for example *English SDH*) is used.
- When a movie has several files, one per quality, the track must be in every one of them.

## Automatic and manual search

**Auto-Sync Subtitles** is on by default. It runs a search for new and upgraded files after import, and when a language profile changes for an item.

A manual search from a movie or episode page uses the same providers, scoring, and storage path. The results list shows provider, language, score, and whether the match was by hash, so a wrong pick can be overridden with a specific result.

## Sync and offset

Downloaded subtitles are sometimes timed for a different release. The sync engine can realign a subtitle to the video and stores the applied offset on the subtitle row, so a later re-check does not re-apply it.

The engine prefers an embedded subtitle track as its timing reference: an embedded track was authored for that exact video, so it holds through music and effects where speech detection does not. When there is no usable embedded track it falls back to audio analysis. Forced subtitles are excluded from automatic sync, because a forced track deliberately covers only part of the film.

## Unknown languages

A file tagged with an undetermined language is handled by **Unknown Subtitle Language**:

- **Treat as unknown** (default) keeps it as `und` and never guesses.
- **Assume a language** applies the configured assumed language to untagged files.

The same normalisation applies to provider results: a non-canonical language value becomes `und` rather than an invented tag.

## Troubleshooting

| Symptom | Check |
|---|---|
| No results at all | At least one provider enabled; provider **Test** passes; the requirement language is in that provider's list |
| Results found, nothing downloaded | Score below the minimum; lower it on the requirement or profile |
| Subtitles appear in the folder, media server ignores them | The media server scans the folder on its own schedule; trigger a scan or check the file is a supported format |
| Same bad subtitle keeps failing | The failure is recorded per requirement; clear the item's search state or blacklist the provider result |
| OCR extraction produced garbage | Tesseract language data missing for that language; install the matching traineddata |
| Timing drifts after a rename | Re-run sync for the item; the stored offset belongs to the old file name |

## Related

- [Quality profiles](/quality/quality-profiles) for how the video file itself is chosen
- [Media servers](/integrations/media-servers) for notifying a server after a subtitle is written
