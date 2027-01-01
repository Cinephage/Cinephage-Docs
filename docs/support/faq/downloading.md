---
title: Downloading questions
description: Indexers, download clients, categories and paths, quality profiles, custom formats, upgrades and rejections.
---

# Downloading questions

## Why are no downloads starting after I add something?

Automatic grabbing needs four things at once. Missing any one of them fails quietly - the item sits in the library with no file and no error on the page.

| Requirement | Where it is |
|---|---|
| A monitored item | The movie or series, plus episode rows for TV |
| At least one working indexer | **Settings → Acquisition → Indexers** |
| An enabled download client for the protocol | **Settings → Acquisition → Download Clients** |
| A quality profile that allows that protocol | **Settings → Quality & filtering → Quality Settings** |

The fourth one catches people out. A profile's allowed protocols are explicit: the built-in **Streamer** profile allows streaming only, so it never sends anything to a torrent client. A profile restricted to usenet is equally silent when you only have torrents.

You can also trigger a search by hand - the search action on a movie or series - which lists the candidates and marks the rejected ones; **Show rejected** reveals them with the reason. A movie detail page keeps the last week of refusals under **Recent search rejections**, which is often faster than re-running the search.

## What is a quality profile, and how is it different from a custom format?

In Cinephage a quality profile *is* a scoring profile. It assigns points to formats and sets the rules for what may be grabbed.

A **custom format** is a matcher: a set of conditions (resolution, source, codec, HDR, audio, release group, edition, language) that a release name either satisfies or does not. Formats come built in and you can create your own; built-in formats cannot be edited.

A **profile** decides what those matches are worth. The same format can be worth 250 points in one profile and −100 in another, which is the point: "x265" is a virtue in a profile tuned for efficient encodes and a penalty in one tuned for remuxes.

| Profile setting | Decides |
|---|---|
| Format scores | Points per format |
| Minimum score | The floor a release must clear to be grabbed |
| Upgrade until score | The score at which upgrades stop |
| Minimum score increment | How much better a release must be to replace an existing file |
| Prevent downgrades | Whether a lower-scoring file may ever replace a higher one |
| Min/max resolution, allowed and excluded sources | Hard filters applied before scoring |
| Required formats | Formats that must match, combined with AND or OR logic |
| Allowed protocols | Torrent, usenet, streaming - which sources this profile may use |
| Size limits | Movie limits in GB, episode limits in MB |
| Allowed indexers | Restrict this profile to specific indexers |

The built-in profiles are **Quality** (remux and lossless), **Balanced** (the default: efficient encodes with good audio), **Compact** (small files), **Anime** (dual-audio and fansub aware) and **Streamer** (streaming only). You can edit the scores, thresholds and size limits of a built-in profile, or copy one into a custom profile and own it entirely.

## What does the cutoff do, and what counts as an upgrade?

Three numbers, and they are easy to confuse:

- **Minimum score** rejects a release outright. The rejection reason reads `Score N below minimum M`.
- **Upgrade until score** is the target. Once a file's score reaches it, no further upgrades are searched.
- **Minimum score increment** is the margin. A candidate must beat the existing file by at least this many points, so a marginal improvement does not trigger a re-download.

The searches that use them are separate tasks: **Missing Content Search** for monitored items with no file, **Upgrade Search** for items below the upgrade target, and **Cutoff Unmet Search** for items below the profile's cutoff. All three are under **System → Maintenance → Tasks** and can be run, scheduled or disabled individually.

## Where do torrents land, and why does the category matter?

Cinephage files every grab under a category, and the category decides the subdirectory the importer looks in.

| Setting | Default | Meaning |
|---|---|---|
| Movies category | `movies` | Category applied to movie grabs |
| TV category | `tv` | Category applied to episode and season grabs |

Both are per download client, in the client's settings. The importer expects the completed file at:

```text
<Local Path>/<category>/<release folder>
```

So if qBittorrent saves to `/downloads` and Cinephage has that directory mounted at `/downloads`, the movie in category `movies` is looked for under `/downloads/movies/<release>`. Point the client's category save path somewhere else and imports fail with `No video files found in download` even though the torrent completed.

Two ways to keep them aligned: leave the client's category save path empty so it inherits the client's default download folder, or set the category save path to a directory under the path you gave Cinephage as the Local Path.

## What are Client Path and Local Path?

They are the two halves of a path mapping, and they exist because the download client and Cinephage do not necessarily see the same filesystem.

- **Client Path** is the path as the *client* reports it. A seedbox says `/home/user/downloads`; a SABnzbd container says `/complete`.
- **Local Path** is where *Cinephage* sees the same directory. Usually `/downloads` inside the Cinephage container.

Leave both empty when they share a mount and the paths already agree. Set them whenever the strings differ, because Cinephage resolves completed downloads by taking the client's path, substituting the local prefix, and reading from there.

There is a second pair for the temporary/incomplete directory on SABnzbd, which reports those separately. Setting the completed pair and not the temporary one produces imports that work only after the client finishes moving files.

## Why is a finished download not imported?

Open **Activity → Unmatched**. It lists downloads sitting in your clients that Cinephage is not tracking, with the suggested library match and the client, category and save path involved.

From there you have three actions:

- **Track download** - tell Cinephage this download belongs to a title; it imports automatically on completion and the torrent keeps seeding.
- **Link now** - for a title already in the library, so the download is attached as its file.
- **Import** - open the import wizard and correct the match by hand.

The common causes are a category that does not match either of the client's categories, a save path outside the local mapping, and a release name that resolved to a different title than you expected.

## What are delay profiles for?

A delay profile holds a release before grabbing it, so a better one can arrive first. Instead of grabbing the first acceptable release, Cinephage waits.

| Field | Effect |
|---|---|
| Torrent delay / Usenet delay | Minutes to hold a release from that protocol |
| Preferred protocol | Grabs from this protocol immediately, ignoring the delay |
| Bypass at 4K | 2160p releases skip the delay |
| Bypass if score exceeds | Releases scoring above the threshold skip the delay |

A held release shows in the **Waiting for a better release** card, on **Activity** and on the page of the movie or series. From there you can [download it now or remove it](/quality/delay-profiles#see-what-is-waiting). It also shows in **System → Monitoring → Reports** with the reason `Delay profile pending`, and the **Pending Release Processing** task releases it when the delay expires. A delay profile can be assigned to a movie or a series; when none is assigned, the first enabled profile applies as the global default (and with no enabled profile, nothing is held).

## Why was a release rejected?

**System → Monitoring → Reports** records each rejection with the reason and the checks that produced it. The reasons you will see most:

| Reason | Means |
|---|---|
| Quality profile mismatch | The release failed a hard filter: resolution range, excluded source, protocol, size |
| Required format mismatch | A format the profile requires did not match |
| Delay profile pending | The release is being held, not rejected |

The report also offers **Override and grab anyway**, which queues the release without re-scoring. Use it when the profile is wrong for this one title - and then fix the profile, because the same rejection will happen on the next search.

:::tip
If a category of releases is rejected consistently, the diagnostic bundle on that page copies the full decision, including per-format scores. That is the fastest way to see which format lost the points.
:::

## How does Cinephage handle stalled or dead downloads?

Per download client, under the client's **Download Behavior**:

- **Stalled downloads** - a torrent below a progress threshold is removed after a timeout, with a separate timeout above the threshold. Removal is followed by a blocklist entry whose duration you set, and a new search.
- **Dead torrents** - a torrent with no seeds, or less than one full copy, that makes no progress for a set period, or is still fetching metadata after a set wait, is removed, blocklisted and searched again. It takes several consecutive checks, about ten minutes apart, before that happens, and the first few minutes after adding are excluded.
- **Private trackers** - dead-torrent detection can warn only instead of removing, which avoids a hit-and-run on a tracker that counts them.

Blocklisted releases are visible under **Settings → Quality & filtering → Blocklist → Blocked Releases** and can be removed from the list if you want them considered again.

Where to go next: [Quality profiles](/quality/quality-profiles) and [Custom formats](/quality/custom-formats) for the full setting set, and [Download clients](/integrations/download-clients) for per-client connection details.
