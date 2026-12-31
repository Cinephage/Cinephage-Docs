---
title: Quality and files
description: "How Cinephage turns a search result into a file on disk: scoring, grab gates, delays, naming and import."
---

# Quality and files

Every release Cinephage finds is judged twice. First on whether it is good enough: its resolution,
source, codec, HDR and audio are compared against a profile that you control, and the result is a
number. Then on everything else: has this release been blocked, does the profile require a format
it lacks, is a better version already queued, has the delay expired. Only after both tests does it
reach a download client. What lands on disk afterwards is decided by the naming and file management
settings.

This section covers both halves, from the scoring engine to the folder your media server reads.

## Formats detect, profiles score

The distinction matters more than it first appears, and it is the reason the settings are split
across tabs:

- A **custom format** is a rule that answers one question: does this release match? It holds
  conditions (resolution, source, codec, audio, HDR, release group, streaming service, indexer,
  language, a title regex) and nothing else. Formats ship with Cinephage - 267 of them - and you can
  add your own.
- A **quality profile** assigns points to formats. "A Remux is worth 250 to me, a 2160p encode 300,
  a micro encode less than nothing, CAM is not allowed at all." The profile also holds the
  thresholds: what score is acceptable, how much better a release must be to replace a file, which
  indexers it may search.

A release that matches no format scores 0. That is not automatically a rejection: the profile's
**Minimum Score** decides where the floor sits.

## The path from a search hit to a file

1. **Search.** Indexers return release titles. The parser reads the title into attributes:
   resolution, source, codec, HDR format, audio codec and channels, release group, edition,
   languages, flags such as PROPER or REPACK.
2. **Format matching.** Every active format is evaluated against those attributes. Required
   conditions must all match; optional conditions are OR-ed.
3. **Scoring.** Each matched format contributes the score your profile gives it. Scores add up, in
   both directions - negative scores are allowed and are how penalties are expressed.
4. **Gates.** The candidate goes through the grab decision pipeline (below), in order. The first
   gate that refuses it wins, with a reason you can read in the UI.
5. **Delay.** If a delay profile applies, the release is parked in a pending queue instead of being
   grabbed, and re-checked when the delay expires.
6. **Grab.** The release is sent to a download client, with the target item, score and protocol
   recorded.
7. **Import.** The naming settings decide the folder and file names. File management decides how
   bytes move (move, copy, symlink, hardlink), what permissions the result gets, whether sidecars
   are written, and whether there is enough free space to try.
8. **Afterwards.** A failed import or a dead download can be blocklisted automatically. An existing
   file is re-scored, and an upgrade repeats the whole path with the old file as the baseline.

## The gates a release has to pass

The pipeline runs in this fixed order. "Force" means you grabbed the release yourself: the
profile-level policy gates, the blocklist, the duplicate-hash check and the occupancy check are all
skipped. Identity and slot exclusivity still apply.

| Gate | It refuses a release when | Applies to |
|---|---|---|
| identity | the release does not actually refer to the target movie or series | every grab |
| blocklist | its title, info hash or indexer matches an entry for this item | automatic grabs |
| scoring | never - this step computes attributes, matched formats and the total score | every grab |
| banned format | a matched format carries the banned score | automatic grabs |
| required formats | the profile lists required formats (AND/OR) and one is missing | automatic grabs |
| desired quality | the movie declares desired qualities and the resolution is outside that list | movies, automatic grabs |
| language | the target's language preference is set to require, and the release fails it | automatic grabs |
| size validation | the file size is outside the profile's movie or per-episode limits | automatic grabs |
| protocol | the release protocol is not in the profile's allowed list | automatic grabs |
| indexer | the profile restricts indexers and this one is not selected | automatic grabs |
| minimum score | the total score is below the profile's Minimum Score | automatic grabs |
| duplicate hash | the same info hash is already queued or imported | automatic grabs |
| media occupancy | the target already has an active acquisition, or already has a file it is not replacing | automatic grabs |
| blocked extension | a matched file carries a blocked extension | enforced at scan, torrent pre-grab check and import |
| upgrade | there is an existing file and this candidate is not enough of an improvement | every grab |
| delay | a delay profile says to wait | every grab unless forced |

Two of these deserve a warning, because both surprise people coming from Radarr or Sonarr:

:::warning
There is no hard cutoff. A file that reaches the profile's target score does not stop upgrade
searching. What stops pointless grabs is **Minimum Improvement** - a candidate must beat the
existing file's score by more than that many points. A cutoff value still exists on the profile and
is shown on the item as "At cutoff", but it is an indicator, not a brake.
:::

:::note
A manual grab is your decision, so it skips the blocklist, duplicate-hash and occupancy gates as
well as the profile's policy gates. It cannot skip identity: the release still has to be the thing
you asked for.
:::

## Where the settings live

| Setting | Path |
|---|---|
| Profiles, custom formats, delay profiles | **Settings → Quality & filtering → Quality Settings** (tabs: Profiles, Custom Formats, Delay Profiles) |
| File and folder naming, rename review | **Settings → Library → Naming** |
| Import mode, permissions, sidecars, recycle bin, default import folder | **Settings → Library → File Management** |
| Folders to import into, per-folder overrides | **Settings → Library → Libraries → Root Folders** |
| Blocked releases, media, keywords, extensions | **Settings → Quality & filtering → Blocklist** |
| Language and subtitle preferences | **Settings → Library → Languages & subtitles** |

Quality settings are admin-only. A user-role account can browse the library and see scores, but
cannot change the profiles those scores come from.

## The pages in this section

| Page | Covers |
|---|---|
| [Quality profiles](/quality/quality-profiles) | What a profile is here, the five built-in ones, and how to build your own |
| [Custom formats](/quality/custom-formats) | Conditions, matching logic, testing, and how a format gets scored |
| [Scoring](/quality/scoring) | How points add up, minimum score, upgrades, ties, and where per-profile scores are edited |
| [Delay profiles](/quality/delay-profiles) | Holding releases so a better one can arrive first |
| [Blocklist](/quality/blocklist) | The four blocklists, what fills them automatically, and how to undo an entry |
| [Naming](/quality/naming) | File and folder schemes, tokens, presets, and renaming what is already on disk |
| [File management](/quality/file-management) | Import mode, permissions, sidecar files, free space, default import folder, and the recycle bin |

## Choosing a starting point

If you have no strong opinion yet, leave the **Balanced** profile as the default and change one
thing at a time. Both mistakes are common and both are cheap to make: a profile that is too strict
produces empty searches, and a profile whose scores are too close together produces upgrades that
replace a file with its own equivalent. The scoring page explains how to tell the two apart from
the numbers.

For the reasoning behind the design - why additive scores instead of a quality ladder, why formats
and profiles are separate - see [how quality scoring works](/explanation/quality-scoring).
