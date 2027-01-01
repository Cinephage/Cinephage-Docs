---
title: Delay profiles
description: Holding a release for a while before grabbing it, so a better version can arrive first, and what happens during the wait.
---

# Delay profiles

A delay profile tells Cinephage to wait before grabbing a release it has already decided is good
enough. The point is not to slow things down; it is to give the scene a few hours to do what it
usually does. A PROPER, a fixed subtitle track, a better group's encode - all of these tend to appear
within a day of the original release. Grabbing the first acceptable candidate means downloading one
of those twice.

During the wait the release is recorded in a pending queue. Nothing is sent to a download client,
nothing is downloaded, and no bandwidth is spent.

## Where they live

**Settings → Quality & filtering → Quality Settings → Delay Profiles**.

The tab lists each profile with its torrent and usenet delay ("Immediate" when zero), its preferred
protocol if set, and a disabled badge if it is switched off. The row actions edit and delete; **Add
Profile** creates one. A fresh install has no delay profiles, and nothing is delayed until you create
one or [import those of Radarr or Sonarr](/system/migration#what-changes-for-delay-profiles).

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

The stored profile carries more than the editor exposes - a per-resolution delay map, tags, and a
quality-profile link exist in the data model. The editor writes only the fields above, so treat
per-resolution delays as unavailable rather than as a hidden setting.

## Which profile applies to an item

Assignment is per item. In a movie or series edit dialog, the **Scheduling** section has a **Delay
Profile** select with **None** plus every profile.

The lookup runs in this order:

1. The item's assigned delay profile, if it is still enabled.
2. Otherwise the first enabled profile by sort order - the oldest one, effectively a global default.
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
- Every acceptable release for the item waits, each as its own entry. A release that a later search
  finds again keeps its place: only its score and download link are brought up to date.
- The wait ends when the **first** of them is due. Cinephage then takes the **best one that waits**,
  also when its own time has not come yet: the delay was there to let it appear. The others are
  marked superseded.
- A season pack waits for the whole season. When it is grabbed, the entries of the single episodes
  that it brings are superseded with it. An episode that is grabbed on its own leaves the pack
  waiting for the rest of the season.
- Entries have one of four statuses: **pending**, **superseded**, **grabbed**, **expired**.

The **Pending Release Processing** task runs every 15 minutes by default. Before it grabs, the release
goes through the same checks as any other, except for the delay. When nothing needs to be grabbed any
more, the entry expires: the item was deleted, a movie is no longer monitored, or a file came in
during the wait. The same goes for a release that is turned down at this point, for instance because
the item is downloading already. That is not held against the release, which a later search may pick
again. An item that had a file from the start is fine: the release that waits is an upgrade for it.

A release goes on waiting while its download client does not answer, and a season pack while one of its
episodes is being downloaded. Neither is held against it: it is tried again in the next run.

When the client answers but the download could not be started, the release is blocklisted for 24
hours - a short expiry, because a failure at this point is usually transient. The next best release has
its turn in the next run.

Pending entries older than 72 hours are expired and cleaned up, so an abandoned queue does not grow
without bound.

## See what is waiting

The **Waiting for a better release** card lists the releases that wait, each with its size, protocol,
indexer and score, and the time left. It is on **Activity** for every title, and on the page of a movie
or series for that title. Only administrators see it, and it disappears when nothing waits.

**Download now** skips the rest of the wait, and nothing else. The release still goes through the
checks listed above, so it is refused when, for instance, the movie is no longer monitored or a file
came in meanwhile. Cinephage then shows the reason, and the release goes on waiting. When it works, the
other releases that waited for the same thing are superseded, as at the end of a normal wait.

**Remove** takes a release off the list, so it is not downloaded when the wait ends. A later search may
find it again. To prevent that, tick **Also blocklist this release so it won't be grabbed again**: the
[blocklist](/quality/blocklist) entry is permanent until you delete it.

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
  the delay, so it is grabbed now - even though it scores lower. Preference beats score here, which
  is the point of the setting.
- Had the second release also been a torrent, it would have waited too, and lost: when the first
  one is due, 640 beats 600.
- A torrent scoring 700 that comes ten minutes before the first one is due is the one that gets
  grabbed, at that moment. It does not wait for two hours of its own.

## Delay and the rest of the pipeline

The delay stage runs last in the grab decision. By the time a release reaches it, identity, the
blocklist, scoring, banned formats, required formats, desired qualities, language, size, protocol,
indexer, minimum score, duplicate hashes and the upgrade comparison have all passed. A delayed
release is therefore a release Cinephage would have grabbed; it is only waiting.

A manual grab skips the delay stage along with the other policy gates, so selecting a release in
interactive search downloads it immediately even when a delay profile would have held it.

Once a pending release is grabbed, the rest of the path is unchanged: the import, the naming scheme
and the file management settings all apply exactly as they would for an immediate grab.
