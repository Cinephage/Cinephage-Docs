---
title: Scoring
description: How Cinephage adds up a release score, what the thresholds mean, and how upgrades and ties are decided.
---

# Scoring

A release's score is one integer. Everything the grab decision does with quality - accepting,
rejecting, upgrading, ranking - is a comparison between integers. This page explains how that
number is built and which of the profile's settings change it.

## The arithmetic

Scoring is additive and uncapped. There is no 0–100 normalisation step and no clamping:

1. **Match.** Every active format is evaluated against the release's parsed attributes.
2. **Collapse HDR.** Only the best HDR format counts. A Dolby Vision + HDR10+ release is worth
   Dolby Vision's points, not both. This is the only category where matches are mutually exclusive.
3. **Add.** Each remaining matched format contributes the score your profile gives it. A format the
   profile does not mention contributes 0. Negative scores subtract.
4. **Add the extras.** A few fixed components are added on top, outside the profile's format table:

| Component | Value | When |
|---|---|---|
| Enhancement bonus | +20 | The release is PROPER or REPACK and no matched format already scored it |
| Complete series pack | +100 | TV release is a complete-series pack |
| Multi-season pack | +75 | TV release covers two or more seasons |
| Single season pack | +50 | TV release is a season pack |
| Hardcoded subtitles | −50 | Burned-in subtitles detected in the release name |

5. **Round.** The total is rounded to an integer.

The pack bonuses are the reason a season pack usually beats a handful of individual episodes when
both are available. They are fixed values, applied when scoring search results, and are not exposed
in the profile editor.

A negative total is meaningful rather than an error: it means "worse than neutral", and the grab
decision compares it like any other number. The one exception is a ban - a matched format whose
score is at or below the banned value makes the total negative infinity, and the release is
rejected rather than ranked.

## What a typical release scores

A release usually matches between four and eight formats. The **Quality** profile's own numbers show
the shape of it, and other built-in profiles re-weight the same categories:

| Category | Range in the Quality profile | Example |
|---|---|---|
| Resolution | 50–300 | 2160p 300, 1080p 200, 720p 100, 480p 50 |
| Source | 50–250 | Remux 250, BluRay 200, WEB-DL 180, WEBRip 150, HDTV 100, DVD 50 |
| Codec | 10–50 | AV1 50, x265 30, x264 10 |
| Audio | 20–150 | TrueHD and DTS:X 150, DTS-HD MA 140, DD+ 100, AAC 40, MP3 20 |
| HDR | 0–100 | Dolby Vision 100, HDR10+ 90, HDR10 80, HLG 50 |
| Release group | +100 down to negative | Top remux groups 100, mid-tier groups 30–60, low-quality groups penalised |
| Editions and repairs | 5–50 | IMAX Enhanced 50, Criterion 40, Repack3 40, Director's Cut 20 |
| Penalties | negative | 3D −100, x264 at 2160p −150 |

Those numbers are a scale, not a verdict. A 2160p Remux with TrueHD and Dolby Vision lands around
800 in the Quality profile before group, codec and edition adjustments; a 1080p x265 WEB-DL lands
a little over 400 before audio. Whether that gap matters is decided by the thresholds, not by the gap
itself.

## The thresholds

Both live on the profile's **General** tab, under **Score Thresholds**.

| Setting | Meaning | Effect when wrong |
|---|---|---|
| **Minimum Score** | Releases scoring below this are rejected in grabs and search | Too high and searches come back empty even though releases exist; too low and junk slips through. The Compact profile ships at −5000 precisely because its negative scores are normal |
| **Minimum Improvement** | An upgrade must beat the current file by more than this many points (the comparison is strict) | 0 means any improvement triggers a replacement. The Quality profile uses 50, Balanced 20, Compact 10 |

Minimum Score is checked after size and protocol validation, and it is skipped for a forced grab.
Minimum Improvement is checked against the existing file's score, which is computed with the same
engine from the stored scene name and quality data.

:::warning
Two thresholds set to values that suit neither the profile nor your library produce the two classic
failures: an endless upgrade loop (Minimum Improvement too low, so equivalent releases keep
replacing each other) or a library that never upgrades (Minimum Improvement higher than the total
gap between your best and worst acceptable release).
:::

## Where the per-profile scoring settings live

**Settings → Quality & filtering → Quality Settings → Profiles**, then edit a profile.

| Tab | What you change there |
|---|---|
| General → **Score Thresholds** | Minimum Score, Minimum Improvement |
| General → **Size Limits** | Movie and per-episode size bounds, checked before the score is trusted |
| Format Scores | The score for every format, grouped by category, plus the required formats list |
| Indexers | Which indexers this profile may search |

Format scores are stored per profile, so the same format can be worth 40 in one and −100 in another.
Built-in profiles accept score edits and keep them across restarts; **Reset scores to defaults**
clears the stored format scores, and the built-in definitions reapply the shipped values on the next
start-up sync.

## Bans

A ban is a score, not a separate mechanism. The banned value is `-999999`; set a format's score to
that and any release matching it is rejected, with the format's name as the reason. The UI shows the
total as banned rather than as a number. Use the number rather than something merely very negative -
anything above it is only a penalty.

The universal banned formats ship pre-scored that way in every built-in profile: deceptive groups,
CAM/Telesync/Telecine/Screener sources, upscaled and AI-upscaled releases, full disc images, XviD,
extras, samples, soundtracks and game repacks. Bans are evaluated against every detected format, so
a release that also matches a good format is still banned.

## How upgrades are decided

For an item that already has a file, an automatic candidate is compared against the existing file's
score:

1. If **Allow Upgrades** is off, stop.
2. If the candidate is banned, size-rejected, protocol-rejected, or below Minimum Score, refuse.
3. If **Prevent resolution downgrades** is on and the candidate's resolution is lower than the
   existing file's, refuse even if the score is higher.
4. Compute `improvement = candidate score − existing score`.
5. Accept only if `improvement` is strictly greater than **Minimum Improvement**.

A forced or manual grab skips this comparison and is accepted against the existing file.

### Files whose name identifies no release

A file found by a library scan often has a clean name such as `The Mummy (1999).mkv`, with no source
and no release group. It would score close to nothing, and almost any release would look like an
upgrade. For such a file steps 4 and 5 are replaced by one rule: only a **higher resolution** than the
file's known resolution is an upgrade. If the resolution is unknown too, the file is left alone.

A refused candidate shows "Existing file name does not identify a release - only a higher resolution
counts as an upgrade". Streaming `.strm` files keep their own rules.

When only the release group is missing, as in `Movie (2020) Bluray-1080p.mkv`, scores are compared as
usual, but the candidate gets no points for its own group: the file may well come from the same one. A
better resolution, source or audio still counts.

### Equal scores and missing data

Note the strict comparison. With Minimum Improvement at 0, a candidate that scores exactly the same
as the existing file is not an upgrade. That is what prevents a library from churning between
equally-scored releases.

An existing file is scored from its stored quality data and its scene name, with the rest re-parsed
from the name. Two consequences: an existing file has no indexer, so indexer-condition formats add
nothing to its score, and a file whose stored quality is missing is scored entirely from its name.

## Ties

Ties are possible and are resolved by order, not by luck of the draw:

- When several releases have the same total score, the first one encountered with that score wins -
  the comparison used while picking the best candidate is strictly greater-than, so a later
  equal-scoring release does not displace an earlier one.
- Ranking a list sorts by score descending, and rejected releases (banned, size, protocol) are pushed
  to the end regardless of score, so a high-scoring rejected release never appears above a
  lower-scoring acceptable one.

If you see the same release grabbed repeatedly in preference to an apparently identical one, the two
are not identical to the scorer: group, edition, audio or HDR is breaking the tie.

## Reading a score in the UI

A movie's page carries a score badge showing the score; its tooltip reads **At cutoff**, **Below
cutoff**, **Upgrades disabled**, or a loading state. Selecting the badge opens a score detail
dialog. That dialog is the ground truth for "why this number":

- the normalised score and raw score, and the profile they were computed against
- the upgrade status: upgrades enabled or disabled, cutoff state (with the current score and cutoff
  value, or **No cutoff**), whether the minimum score is met, and the minimum upgrade increment
- the score breakdown by category and the matched formats with the points each contributed
- the detected attributes the match ran on: resolution, source, codec, HDR, audio, release group,
  streaming service, edition, remux/repack flags, and the scene name

When a file is rejected rather than scored low, a **Rejection Status** section in the dialog lists
the reason for a ban, a size rejection, or a protocol rejection. Other grab gates - a missing
required format, a disallowed indexer, a pending delay - are reported in the search result's own
rejection reason instead of this dialog.
