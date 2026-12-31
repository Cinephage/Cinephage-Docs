---
title: Activity
description: The download queue, import history and search history, and what each status means.
---

# Activity

Activity is the record of what Cinephage actually did: what it grabbed, what the download clients are doing, what imported, what failed, and what the indexers answered. It is the first place to look when something did not arrive.

The page is admin-only.

## Four tabs

| Tab | Shows |
|---|---|
| Active Downloads | Queue rows still in play - downloading, seeding, paused, waiting |
| History | Finished rows: imported, streaming, failed, rejected, removed |
| Unmatched | Downloads sitting in a client that Cinephage cannot tie to a library item |
| Searches | What the searches returned, including the ones that returned nothing |

The page opens on **Active Downloads** when the queue is not empty - or when a manual import job is running, since an import has no queue row of its own - and on **History** otherwise.

## Row states

Each row carries one status badge. The badge is the same for a queued download and one being recovered, so the finer-grained client state is collapsed for display:

| Status | Meaning |
|---|---|
| Downloading | Handed to the client and not finished: queued, transferring, stalled, or awaiting recovery after vanishing from the client |
| Importing | Transfer finished; the file is in the import pipeline, including usenet post-processing |
| Seeding | Complete and still seeding |
| Paused | Paused, by you or by a rule |
| Failed | Download or import failed; the reason is on the row |
| Removed | Removed from the queue |
| Imported | Filed into the library; a torrent that is imported while still seeding shows **Seeding**, not Imported |
| Rejected | Refused before or during the grab - quality, upgrade rules, blocklist |
| Streaming | Served as a stream rather than a file |

The Active tab filters by **status** (all, downloading, seeding, paused), **media type**, **protocol** (torrent, usenet, streaming), **indexer**, **download client**, release group, resolution, and a date range. **Upgrades only** narrows to rows that replace an existing file.

## Row actions

| Action | Effect |
|---|---|
| Pause / Resume | Pauses or resumes the download in the client |
| Remove | Removes the queue row, optionally deleting the downloaded files |
| Retry | Re-queues a failed row. Client-side failures retry the download; completed-but-unimported failures retry the import first |
| Retry Import | Retries only the import step, for a file that is already on disk |
| Mark failed, blocklist and search | Gives up: removes the torrent and its files, blocklists the release, and starts a new search |
| Add to blocklist | Blocklists the release without touching the download |

Bulk actions mirror those: pause, resume, cancel (with partial-file deletion), remove failed, retry failed, and **Clear All Failed**. **Re-link Orphans** scans the download clients for downloads that are still active but have no queue row - typically after **Clear All Failed** was used while the download was running - and recreates those rows from the failed history, matched by info hash, keeping the media association.

:::warning
"Remove" and "Cancel" can delete data on disk. The confirmation says how many downloads and whether their files go with them. Read it before confirming - there is no undo, and a hardlinked file that is deleted is only gone from the library if no other link exists.
:::

## Swarm health

Torrent rows carry a **Swarm** panel that explains why a download is about to be dropped:

| Reading | Meaning |
|---|---|
| No seeds | The client sees no seeds at all |
| Stuck fetching metadata | The magnet has produced no metadata for the recorded duration |
| No progress | Nothing downloaded for the recorded duration |
| `check 2 of 3` | Consecutive failed checks, and how many are needed |
| dead, will be replaced | The row has reached the strike limit and will be re-searched |
| dead, kept because it is from a private tracker | Private-tracker torrents are not dropped automatically |

Seeds, peers and availability percentages come from the client where it can report them; a client that cannot is shown without them rather than with a fabricated zero.

## History

History rows record outcomes, not processes:

| Status | Meaning |
|---|---|
| Imported | Filed into the library |
| Streaming | Served as a stream rather than a file |
| Failed | Download or import failed, with a reason |
| Rejected | Refused before or during the grab - quality, upgrade rules, blocklist |
| Removed | Removed from the queue or the library |

Each row keeps the release name, indexer, protocol, size, quality, release group, the timestamps that matter (grabbed, completed, imported) and the import method:

| Import method | Meaning |
|---|---|
| Hardlinked | Same filesystem, no second copy |
| Copied | Copied instead of linked; the file is duplicated on disk |
| Moved | Moved into the library |
| Symlinked | A link was created |
| Already in library | The target existed and the transfer was skipped |

A "Copied" row on a setup that expects hardlinks is the fastest signal that the download folder and the library folder are on different filesystems or different mounts - which is a configuration problem, not a download problem.

History filters add **Include no results** and the date range to the active-tab set. **History Management** offers **Purge Older** (7, 14, 30, 60 or 90 days), **Purge All**, and **Delete Selected**, with an option to also remove the corresponding downloads from the client. How long entries are kept is set under **Settings → Instance → Data retention**.

## Searches

The Searches tab is the indexer side of the story:

| Status | Meaning |
|---|---|
| Grabbed | A release was found and grabbed |
| Searched | The search ran and something was returned, but nothing was grabbed |
| No Results | Every indexer answered with nothing |
| Skipped | The search did not run - monitoring, availability, or a rule |

No-results rows are hidden by default because they are noisy. **Include no results** turns them on, which is exactly what you want when diagnosing a title that never downloads: a wall of "No Results" means indexers, a wall of rejected candidates means the quality profile.

The tab is also where searches are controlled. **Pause All** / **Resume All** stop and restart every automatic search task - including a manual Run Now - until resumed, and each row's detail panel shows the search type, the indexers queried and the recent attempts. Selecting rows gives **Search Now**, **Reset Failure Count**, **Pause** / **Resume** for one item's auto-search, and **Delete Selected**; **Paused only** narrows the list to items whose auto-search is paused.

## Unmatched

The Unmatched tab lists downloads that exist in a download client but are not tracked by Cinephage - typically a torrent you added by hand, or one whose grab record was lost. Each row can be:

- **Attach** - links the download to an existing library item, if the title is already there,
- **Track download** - tracks it for auto-import, which imports it on completion, or
- **Import** - opens the wizard, with full review.

That is a different problem from files the library scan could not identify; those are on [Unmatched files](/libraries/unmatched).

## Live updates

The queue refreshes over a live channel, so progress, status changes and new rows appear without reloading. The refresh control forces a poll if the stream has dropped. A queue row that never moves while the client shows progress usually means the client connection broke - check [Download clients](/integrations/download-clients).

## Reading a stuck queue

Work top-down:

1. **Status.** A row stuck on **Downloading** whose status reason says `Stalled`, `No seeds` or `Stuck fetching metadata` is client-side; a row on **Importing** that never becomes **Imported** is an import-side problem.
2. **Swarm panel.** If it says the torrent is dead, the retry will re-search; if it is a private tracker, nothing will happen automatically.
3. **History for the same title.** A failed import row there explains why a completed download never landed.
4. **Import method.** Repeated "Copied" rows point at a filesystem layout problem.
5. **Blocklist.** A release that keeps coming back and keeps failing is usually blocklisted already; if not, blocklist it so the next search picks something else.
6. **Searches tab.** If there is no grab at all, the problem is earlier than the queue.
