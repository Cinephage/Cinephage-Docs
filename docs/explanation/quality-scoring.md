---
title: Quality scoring and upgrades
description: The decision path that turns search candidates into one accepted release, and how Cinephage decides whether a newer file is actually an upgrade.
---

# Quality scoring and upgrades

Search gives you candidates. Scoring decides which of them is acceptable. The grab decision pipeline decides which one is taken, and whether taking it would replace a file you already have.

## The three inputs

Every scoring decision is the product of three things:

| Input | Where it lives | What it provides |
|---|---|---|
| Release attributes | Parsed from the title by `ReleaseParser` | resolution, source, codec, audio, HDR, group, edition |
| Format scores | The active scoring profile's `formatScores` map | points per matched format, positive or negative |
| Format definitions | Built-in formats plus enabled rows in `custom_formats` | how an attribute becomes a match |

The format registry merges built-ins with custom formats at runtime and caches the result until a format is created, edited or disabled. A custom format that is disabled contributes nothing, even if a profile still lists a score for it.

## Attributes, not guesses

`extractAttributes()` normalises the parser output into the shape scoring reads. Only attributes the parser actually detected are set; an unrecognised resolution stays `unknown` rather than being guessed from file size. That is deliberate: a wrong resolution would change the ordering of candidates, and a missing one only costs the release some points.

When scoring an existing file rather than a candidate, `buildExistingAttrs()` prefers the quality stored on the file row - written by ffprobe at import - and falls back to parsing the scene name or relative path. The stored HDR set wins over a re-parse, because a filename often loses HDR10+ but ffprobe does not.

## Additive scoring

Scoring is a sum, not a tier. Every matched format contributes its own points, there is no ceiling and no normalisation. The built-in profiles document their ranges:

| Dimension | Typical range in the built-in profiles |
|---|---|
| Resolution | 0–300 (2160p highest) |
| Source | 0–250 (Remux and BluRay highest) |
| Codec | 0–200 (AV1 highest, x264 lowest) |
| Audio | 0–150 (lossless and Atmos highest) |
| HDR | 0–100 (Dolby Vision highest, SDR zero) |
| Release group | ±100 |
| Editions | 0–50 |

Two rules keep the sum honest:

- **Mutual exclusivity applies to scoring only.** A release with both Dolby Vision and HDR10+ counts as one HDR pick, not two. The full detected set is still used for bans and required-format checks, so collapsing for scoring cannot hide a banned format.
- **Bans are evaluated on every detected format.** A format scored at or below `BANNED_SCORE` (`-999999`) bans the release outright, and the ban list is checked against the whole detection set.

The built-in profiles also share a universal ban list: deceptive release groups, cam/telesync/telecine/screener sources, extras, samples, soundtracks, game repacks, upscales, AI-upscales, full-disc images and XviD.

## Hard constraints

Score is not the only gate. A release is rejected regardless of score when:

- A detected format is banned.
- The file size falls outside the profile's limits. Movies use GB bounds; episodes use MB bounds, evaluated per episode, so a season pack is judged on its average rather than its total.
- Its protocol is not in the profile's `allowedProtocols`.

`meetsMinimum` combines these with the score floor: not banned, not size-rejected, not protocol-rejected, and `totalScore >= minScore`.

## The grab decision pipeline

`GrabDecisionPipeline` runs sixteen stages in a fixed order. Each stage can accept, reject, or be skipped. With default options the pipeline stops at the first rejection and the audit records each evaluated stage's duration and verdict, which is what the UI's rejection badge is reading.

| # | Stage | Rejects when |
|---|---|---|
| 1 | identity | the release does not actually refer to the target media |
| 2 | blocklist | the info hash, GUID or title is blocklisted |
| 3 | scoring | the release cannot be scored against the profile |
| 4 | bannedFormat | a detected format is banned |
| 5 | requiredFormats | a format the profile requires is missing |
| 6 | desiredQuality | movies only: the resolution is outside the movie's declared desired set |
| 7 | language | the audio language does not satisfy the profile |
| 8 | sizeValidation | size is outside the limits |
| 9 | protocol | protocol is not allowed |
| 10 | indexer | indexer is not in the profile's selection |
| 11 | minimumScore | score is below `minScore` |
| 12 | duplicateHash | the same hash is already queued or imported |
| 13 | mediaOccupancy | another acquisition already holds this target |
| 14 | blockedExtension | the download would place a blocked file type in the library |
| 15 | upgrade | upgrades are disabled for the profile, or the candidate is not an improvement (see below) |
| 16 | delay | a delay profile says wait |

Order matters. Identity and blocklist run before any scoring work, and upgrade runs after the candidate has already proven it is acceptable on its own terms - there is no point comparing a release you would never accept to a file you already have.

## How an upgrade is decided

`UpgradeStage` calls `isUpgrade()` with the existing file's attributes and the candidate's:

1. If the candidate is banned, size-rejected, protocol-rejected or below `minScore`, it is not an upgrade. Period.
2. If `preventDowngrades` is on and the candidate's resolution is lower than the existing file's, it is not an upgrade, even if the total score is higher.
3. Otherwise the improvement is `candidate.totalScore - existing.totalScore`. The candidate wins when the improvement is strictly greater than `minScoreIncrement`.

`minScoreIncrement` is the whole anti-churn mechanism. With the Balanced profile's value of `20`, a candidate that scores one point higher is refused: re-downloading a 20 GB file to gain a point is not a trade anyone wants.

Three special cases override parts of this:

- A forced grab (`force: true`, which the grab endpoint defaults to for manual grabs) skips the policy stages; when a file already exists, `UpgradeStage` returns `upgrade` without comparing scores. Manual grabs also skip the blocklist, duplicate-hash and media-occupancy pre-checks, but never slot exclusivity: that is enforced in SQL by `AcquisitionService` and still applies.
- Switching from a `.strm` streaming file to a torrent is allowed; streaming to streaming is refused.
- Multi-quality movies compare inside the candidate's resolution bucket, not against the best file overall.

## Multi-quality libraries

A movie can hold more than one resolution on purpose. When its desired resolutions, clamped to the profile's `min_resolution` and `max_resolution`, produce two or more effective buckets, the movie is in multi-quality mode. Each bucket is then filled independently: a 2160p candidate is compared against the existing 2160p file, and an empty 1080p bucket counts as a new download rather than an upgrade.

Below two buckets nothing changes; behaviour is identical to single-quality mode. See [File management](/quality/file-management) for how the extra files are named and tracked.

## Delay profiles

A delay profile holds a release back so a better one can arrive first. It is applied as the last stage, after the candidate has been accepted on its merits.

| Setting | Effect |
|---|---|
| `usenet_delay`, `torrent_delay` | Minutes to wait, counted from the release's publish date |
| `quality_delays` | Per-resolution overrides; the longer of the two applies |
| `preferred_protocol` | A release on the preferred protocol is grabbed immediately |
| `bypass_if_highest_quality` | A 2160p release is grabbed immediately |
| `bypass_if_above_score` | A release at or above this score is grabbed immediately |

A delayed release is written to `pending_releases` with a `process_at` time and the movie or episodes it is for. All acceptable releases wait side by side; `addToPending()` updates the row of one that is found again. The `pendingRelease` task, which runs every fifteen minutes, starts from the rows whose `process_at` has passed and grabs the highest-scoring row for the same movie or episodes, due or not, through the normal pipeline with the delay stage skipped. The rows that the grab covers are marked `superseded`: a season pack covers those of its episodes, an episode does not cover the pack. For a movie that is wanted in several qualities, each quality has its own wait.

A row is marked `expired` when its movie or series is gone, a movie is no longer monitored, a file came in during the wait, or the pipeline rejects the release. It stays pending while its download client does not answer, or while an episode of its pack is being downloaded. Only a grab that fails although the client answers blocklists the release, for 24 hours. Rows older than 72 hours are cleaned up.

If no delay profile is assigned to the movie or series - or the assigned one has been deleted or disabled - the first enabled delay profile (lowest `sort_order`) is used. If none is enabled, no delay applies.

## Cutoff, honestly

Older builds stopped upgrading once a file crossed `upgrade_until_score`. That is no longer how it works:

- `CutoffUnmetSpecification` returns accepted for any item that has a file and whose profile allows upgrades. There is no numeric comparison.
- `isAtCutoff` is still computed and still displayed, but only as a status indicator.
- The "Cutoff Unmet" and "Upgrade Search" tasks therefore both search items with files; the difference is scheduling intent, not a filter. `minScoreIncrement` is what stops the system from upgrading for trivial gains.

If you are coming from Radarr and expect a hard cutoff to stop searches, this is the behaviour that will surprise you.

## A worked example

Under the built-in Balanced profile, with no release-group or HDR match:

| Release | Points |
|---|---|
| `Movie.2023.1080p.WEB-DL.DDP5.1.H.265` | 1080p 200 + WEB-DL 180 + x265 100 + DD+ 100 = **580** |
| `Movie.2023.2160p.WEB-DL.DDP5.1.H.265` | 2160p 250 + WEB-DL 180 + x265 100 + DD+ 100 = **630** |
| Existing: `Movie.2023.1080p.WEBRip.x264.AAC` | 1080p 200 + WEBRip 140 + x264 10 + AAC 40 = **390** |

Both candidates beat the existing file; the 2160p one beats it by more and ranks first, so it is the one the grab loop tries first. If `minScoreIncrement` were `250`, neither would be taken.

## Tuning without guessing

- Raise `minScore` to reject marginal releases outright, rather than relying on rank order.
- Raise `minScoreIncrement` if upgrades keep landing for small gains; lower it if you want remux-level swaps.
- Use custom formats for preferences, not for bans you also express as `excluded_sources` - a ban is a clearer signal and shows up as `banned` in the rejection.
- Watch the rejection summary in the error text on a monitoring history row before changing anything. `not_upgrade`, `below_minimum` and `desired_quality` point at three different settings.
