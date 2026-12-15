---
title: Delay profiles
description: Holding a release for a while before grabbing it, so a better version can arrive first, and what happens during the wait.
---

# Delay profiles

A delay profile tells Cinephage to wait before grabbing a release it has already decided is good
enough. The point is not to slow things down; it is to give the scene a few hours to do what it
usually does. A PROPER, a fixed subtitle track, a better group's encode — all of these tend to appear
within a day of the original release. Grabbing the first acceptable candidate means downloading one
of those twice.

During the wait the release is recorded in a pending queue. Nothing is sent to a download client,
nothing is downloaded, and no bandwidth is spent.

## Where they live

**Settings → Library & Storage → Quality Settings → Delay Profiles**.

The tab lists each profile with its torrent and usenet delay ("Immediate" when zero), its preferred
protocol if set, and a disabled badge if it is switched off. The row actions edit and delete; **Add
Profile** creates one. A fresh install has no delay profiles, and nothing is delayed until you create
one.

## The fields

| Field | What it does |
|---|---|
| **Name** | Label used in the list and in rejection reasons |
| **Enabled** | Off means the profile is ignored entirely |
| **Torrent delay (minutes)** | How long to hold a torrent release |
| **Usenet delay (minutes)** | How long to hold a usenet release |
| **Preferred protocol (grabs immediately)** | None, Torrent or Usenet. A release on this protocol bypasses the delay outright |
| **Bypass delay for 4K (2160p) releases** | On by default. A 2160p candidate is grabbed immediately |
| **Bypass delay if score exceeds** | A score threshold. Leave empty to disable. Any candidate at or above it is grabbed immediately |

Zero minutes means immediate: a profile with both delays at 0 and no bypasses does nothing.

The stored profile carries more than the editor exposes — a per-resolution delay map, tags, and a
quality-profile link exist in the data model. The editor writes only the fields above, so treat
per-resolution delays as unavailable rather than as a hidden setting.

## Which profile applies to an item

Assignment is per item. In a movie or series edit dialog, the **Scheduling** section has a **Delay
Profile** select with **None** plus every profile.

The lookup runs in this order:

1. The item's assigned delay profile, if it is still enabled.
2. Otherwise the first enabled profile by sort order — the oldest one, effectively a global default.
3. Otherwise nothing is delayed.

:::warning
Step 2 is the trap. If you create a single delay profile and leave it enabled, every item without an
explicit assignment uses it. If you want a delay to apply to one show only, either assign it
explicitly everywhere it belongs and disable surprises by keeping the profile count to what you
actually intend, or accept that the first enabled profile is your global default.
:::

## What happens during the wait

When a candidate reaches the grab decision and a delay applies, the release is written to the pending
queue with its title, info hash, download and magnet URL, indexer, score, size, protocol, detected
quality, publish date and a process time.

- The delay is measured **from the release's publish date**, not from when Cinephage found it. A
  release published three hours ago with a four-hour delay waits one hour. This matches how Radarr
  and Sonarr behave, and it means a backlog search does not restart the clock on old releases.
- A newer candidate for the same item with a **higher score supersedes** the pending one. The older
  entry is marked superseded and will not be grabbed. A candidate that scores no higher does not
  supersede it — it is still added as its own pending entry, so the better one stays, but a
  lower-scoring entry whose process time arrives first can still be grabbed; entries ready in the
  same run are processed best score first, and once the item has a file the remaining entries
  expire.
- Entries have one of four statuses: **pending**, **superseded**, **grabbed**, **expired**.

The **Pending Release Processing** task runs every 15 minutes by default. For each entry whose
process time has passed, it checks that the item still exists, still has no file for the target (and,
for a movie, is still monitored), and that the release has not been blocklisted since. Only then
does it grab. If the grab fails, the release is blocklisted for 24 hours — a short expiry, because a
failure at this point is usually transient — and the pending entry expires.

Pending entries older than 72 hours are expired and cleaned up, so an abandoned queue does not grow
without bound.

## Bypasses, in the order they are checked

1. **Preferred protocol.** If the release's protocol matches, grab immediately. This is how you say
   "always take usenet without waiting, but give torrents a day".
2. **4K.** If the bypass is enabled and the candidate is 2160p, grab immediately.
3. **Score.** If a score threshold is set and the candidate is at or above it, grab immediately.

Everything else waits for its protocol delay. A per-resolution delay, where one exists in the data,
can only lengthen the wait: the effective delay is the larger of the protocol delay and the
resolution's delay.

## A worked example

A profile named **Usenet first** with usenet delay 0, torrent delay 120, preferred protocol usenet,
4K bypass on, score bypass 900.

- A 1080p torrent scoring 640 arrives. No bypass applies, so it waits 120 minutes from its publish
  date.
- Twenty minutes later a 1080p usenet release scoring 600 arrives. The preferred protocol bypasses
  the delay, so it is grabbed now — even though it scores lower. Preference beats score here, which
  is the point of the setting.
- Had the second release also been a torrent, it would not have replaced the pending one: 600 is not
  an improvement over 640.

## Delay and the rest of the pipeline

The delay stage runs last in the grab decision. By the time a release reaches it, identity, the
blocklist, scoring, banned formats, required formats, desired qualities, language, size, protocol,
indexer, minimum score, duplicate hashes and the upgrade comparison have all passed. A delayed
release is therefore a release Cinephage would have grabbed; it is only waiting.

A manual grab skips the delay stage along with the other policy gates, so selecting a release in
interactive search downloads it immediately even when a delay profile would have held it.

Once a pending release is grabbed, the rest of the path is unchanged: the import, the naming scheme
and the file management settings all apply exactly as they would for an immediate grab.
