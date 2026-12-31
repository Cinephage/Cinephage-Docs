---
title: Quality profiles
description: How scoring profiles work in Cinephage, the five built-in ones, building your own, and assigning profiles to media.
---

# Quality profiles

A quality profile is the set of opinions Cinephage uses to judge a release: how many points each
format is worth to you, what score is acceptable, how much better a new release has to be before it
replaces an existing file, and which indexers the profile is allowed to search.

If you are coming from Radarr or Sonarr, the shape is different. There is no ordered checklist of
allowed qualities with a cutoff at the end. A profile here is a scoring model:

- Every format a release matches contributes points, positive or negative.
- The points add up to a single number, which is compared against thresholds.
- The profile's own hard restrictions are few: a resolution range and an allowed/excluded source
  list, both fixed for the built-in profiles and unset on custom ones.
- There is no hard "stop here" cutoff. A target score exists and is displayed, but upgrade searching
  continues past it.

The advantage is that you can express preferences a ladder cannot: "DTS-HD MA is worth more to me
than DD+", "nothing from these three release groups", "keep 1080p remuxes but never a 2160p micro
encode". The cost is that you have to think in numbers.

## Editing a profile

Profiles live under **Settings → Quality & filtering → Quality Settings**, on the **Profiles** tab.
The list shows every profile with its tags and a default marker; the row actions open the editor,
set the profile as default, or delete it.

The editor has three tabs (the **Indexers** tab appears only when indexers are configured or the
profile already restricts them).

| Tab | Contains |
|---|---|
| General | Name, description, **Copy From**, **Allow Upgrades**, **Prevent resolution downgrades**, **Set as Default**, **Size Limits**, **Score Thresholds** |
| Indexers | **All indexers** or **Only selected indexers** with a per-indexer checklist and protocol labels |
| Format Scores | Every format grouped by category, with a score input, a search box, and the list of required formats |

Field by field, on the General tab:

- **Copy From** copies the format scores of an existing profile into the new one. **Start from
  scratch** leaves everything at 0, which is a valid starting point only if you intend to fill in
  scores yourself - a profile where every format scores 0 ranks all releases equally.
- **Allow Upgrades** decides whether existing files are ever replaced. It is checked before any
  upgrade search runs; turning it off makes the profile acquire-and-keep.
- **Prevent resolution downgrades** refuses an upgrade whose resolution is lower than the current
  file's, even if the score is higher. This is what stops a 2160p remux being replaced by a
  1080p remux with a big audio bonus.
- **Size Limits** are per media type: **Movie Min (GB)**, **Movie Max (GB)**, **Episode Min (MB)**,
  **Episode Max (MB)**. Blank means no limit. If a limit is set and a release has no size to check,
  the release is rejected - an unverifiable size is treated as a failure, not a pass. For season
  packs the per-episode figure is the pack size divided by the episode count.
- **Score Thresholds**: **Minimum Score** - "Releases scoring below this are rejected in grabs and
  search" - and **Minimum Improvement** - "An upgrade must beat the current file by at least this
  many points". Set Minimum Improvement to 0 and any score improvement at all will trigger a
  replacement.

The **Indexers** tab restricts which indexers the profile may search. Releases from other indexers
are rejected unless you force the grab. The editor refuses to save an empty selection: either pick
at least one indexer or switch back to all indexers. An indexer that has since been deleted is
shown as no longer configured rather than silently dropped.

:::tip
Restricting indexers per profile is the cheapest way to keep a private tracker's encodes from being
replaced by a public tracker's larger file. Score them differently instead of excluding the public
indexer outright, and the upgrade logic will still prefer the private release on merit.
:::

## The five built-in profiles

These ship with the app and are seeded into the database on first start.

| Profile | What it is for | Distinguishing scores |
|---|---|---|
| **Quality** | Maximum quality - Remux, lossless audio, HDR, no compromise | 2160p 300, Remux 250, TrueHD and DTS:X 150, Dolby Vision 100, Minimum Improvement 50 |
| **Balanced** (default) | High quality with efficient encoding - x265/AV1, quality groups | 2160p 250, 1080p 200, Remux 150 (below BluRay's 200), DD+ 100, Minimum Improvement 20 |
| **Compact** | Small files with decent quality - micro encoders, efficient codecs | 1080p 200 above 2160p 100, Remux −50, AAC 80 and Opus 100, Minimum Score −5000 |
| **Anime** | Dual-audio bonus, fansub group awareness, x265 efficient encodes | Dual audio +180, 2160p 210, 1080p 200, Minimum Improvement 20 |
| **Streamer** | Streaming-only via `.strm` files - instant playback, no downloads | Only the streaming protocol is allowed; the streaming format itself is worth 500 |

Four of the five exclude CAM, Telesync, Telecine and Screener sources; **Streamer** has no source
list because it accepts nothing but the streaming protocol. All five carry the universal banned
formats at the banned score - deceptive groups, upscaled sources, AI-upscaled releases, full discs,
XviD, extras, samples and soundtracks. **Compact** additionally enforces a 480p floor, and
**Streamer** replaces any non-`.strm` file with a streaming release without comparing scores at all.

On a new installation **Allow Upgrades** is off for Quality, Balanced, Compact and Anime, so a file
you already have is never replaced until you turn it on. **Streamer** ships with it on. Installations
created before this default keep the setting they had.

## What you can and cannot change on a built-in profile

Built-in profiles are editable, but not completely. Saving changes to **name**, **description**,
resolution order or allowed protocols is refused with an explicit error. Everything that is a
judgement rather than an identity is fair game:

- Allow Upgrades, Prevent resolution downgrades
- Minimum Score and Minimum Improvement
- Size limits
- Format scores, and the required formats list
- Indexer allowlist
- Whether the profile is the default

Format score edits on built-in profiles survive restarts: the built-in definitions are re-applied
on start, and your stored scores are merged over them rather than overwritten. **Reset scores to
defaults**, at the bottom of the editor, clears the stored format scores; the shipped values are
re-applied from the built-in definitions on the next start-up sync.

A built-in profile cannot be deleted. Custom ones can, and deleting one is confirmed first. Media
that was using it is not left pointing at nothing: an item with no profile falls back to the default
profile - **Balanced** unless you have marked another as default.

## Creating a profile

1. Open **Settings → Quality & filtering → Quality Settings → Profiles**.
2. Select **Add Profile**.
3. Give it a name and, if you like, a description. Names must be unique; a duplicate is rejected
   with "Profile with name '…' already exists".
4. Choose a **Copy From** source - a built-in or custom profile - or **Start from scratch**.
5. Set **Minimum Score** and **Minimum Improvement** before you touch individual format scores.
   Thresholds decide how much the numbers matter; individual scores decide the ordering.
6. On **Format Scores**, search for the formats you care about and set values. Negative values are
   how you push a format down without banning it; a score at or below the banned value is a ban.
7. On **Indexers**, decide whether the profile may use every indexer or only some.
8. Save, then assign the profile to media that should use it.

A custom profile has no resolution range and no source allow/exclude list of its own. If you need to
exclude sources, do it with format scores (the built-in source formats exist for this) or add a
required format. If you need a resolution floor, use the movie's desired qualities rather than the
profile.

## Assigning profiles to media

| Where | What it does |
|---|---|
| The profile marked default | Used for media added without an explicit choice when the owning library has no quality profile of its own, and as the fallback when an item's profile is missing |
| Library edit dialog, **Quality Profile** | Sets the default for media added to that library; an item's own profile still takes precedence |
| Movie edit dialog, **Quality Profile** | "Quality profile to use for this movie" |
| Series edit dialog, **Quality Profile** | "Quality profile to use for this series" |
| Movie add flow and movie edit dialog, **Desired Qualities** | Separately from the profile: declares which resolutions this particular movie should keep |
| Bulk edit on the library list | Changes the profile for many items at once |

Desired qualities are not a profile setting and do not need a profile change. Picking two or more
resolutions for a movie puts it into multi-quality mode: Cinephage keeps a separate file for each
resolution tier, and upgrades only replace the file at the same tier. Picking one resolution, or
none, keeps the ordinary single-best-file behaviour. A resolution outside the profile's range is
ignored until the profile allows it, and the picker says so.

## Cutoff behaviour, precisely

- Each profile carries a target score. When an existing file reaches it, the item shows **At
  cutoff** in its score badge; below it, **Below cutoff**.
- Neither state blocks searching. If **Allow Upgrades** is on, upgrade searches run regardless.
- A candidate is grabbed only if it is not banned, not size-rejected, not protocol-rejected, meets
  the profile's Minimum Score, and beats the current file by more than **Minimum Improvement** (the
  comparison is strict).
- If the existing file's name does not identify a release, scores are not compared and only a higher
  resolution counts; see [How upgrades are decided](/quality/scoring#how-upgrades-are-decided).
- With **Prevent resolution downgrades** on, a higher-scoring lower-resolution candidate is
  rejected as a downgrade.
- Setting **Allow Upgrades** off is the only way to stop automatic replacements entirely; a manual
  grab can still replace a file.

## Music profiles

The same page has a second list, **Music quality profiles**, for albums and artists. A music profile
is a ladder rather than a score table: ordered tiers of kind **Lossless**, **Lossy** or
**Streaming**, each with optional formats. Lossy tiers can set a minimum bitrate, Lossless tiers a
minimum bit depth, and Streaming tiers take no format filters; the profile also has size bounds in
MB for the whole album.

The profile marked default applies to every album and artist that does not name one - the
instance-wide fallback after album, artist and library assignments. A streaming tier is what allows
Streamer playback for that profile - without one, streaming is refused. The fallback switch decides
whether a lower rung is acceptable when nothing better exists. Music profiles are used by the music
library only; see [Music](/libraries/music).
