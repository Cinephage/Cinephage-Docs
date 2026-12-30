---
title: Recordings
description: Record a programme from the guide, every airing of a show, or a channel between two times, and where the files go.
---

# Recordings

Cinephage can record the channels of your lineup to files. Open **Live TV → Recordings**
(`/livetv/recordings`, administrators only).

## Choose a folder first

Nothing can be recorded before a folder is set under **Recording settings**, at the bottom of the page.

| Setting                  | Default | Notes                                                         |
| ------------------------ | ------- | ------------------------------------------------------------- |
| Folder                   | None    | Must exist, be writable, and be **outside** your root folders |
| Minutes before the start | 2       | 0–60                                                          |
| Minutes after the end    | 10      | 0–180. Programmes often run late                              |

A folder inside a library is refused: recordings would show up there as unmatched files. To watch them, add the folder to Plex, Jellyfin or Emby as a library of its own. When that server is connected to Cinephage, it is told about each new file.

## What you can record

- **One programme.** Click it in **Live TV → EPG → Guide**, or open a channel's schedule, and select **Record**.
- **Every airing.** **Record every airing** also adds a rule: each later programme of that title on that channel is recorded, as the guide learns about it. When the guide numbers episodes, the same episode is not recorded twice. Cancelling one airing does not stop the others; remove the rule under **Every airing** for that.
- **A channel between two times.** **Record a channel** on the Recordings page, for channels without a guide. 24 hours at most.

Programmes to be recorded carry a red dot in the guide.

## What happens while it records

| Event                                           | Result                                                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| The guide moves the programme, by up to 6 hours | The recording moves with it                                                                          |
| The guide extends it                            | The recording goes on until the new end                                                              |
| The stream is lost                              | The channel is opened again, in the same file. **Stream lost 2×** tells how often a bit is missing   |
| The channel never answers                       | Its [backup sources](/live-tv/channels) are tried in turn. Another channel is never recorded instead |
| Cinephage restarts                              | It goes on in the same file                                                                          |
| Cinephage was off the whole time                | The recording is marked failed: **Cinephage was not running**                                        |
| Less than 1 GB is left on the disk              | The recording stops, and keeps what it has                                                           |

A failed recording also sends the `task_failed` [notification](/integrations/notifications).

## Several at the same time

Each recording takes one stream of the account. No more run at once than the account's **Simultaneous streams** setting allows (the provider's own limit when empty, 2 when it gives none). A programme over that limit is marked **Too many at once**, and starts when another recording ends. The minutes added after a programme are cut when the next one needs the stream.

People watching a channel use streams too, and Cinephage cannot see those of other apps.

## Files

```text
<folder>/The Show/The Show - S01E02 - Episode title.ts
<folder>/The Film/The Film - 2026-12-24 20.55.ts
```

The stream is saved as the provider sends it, in MPEG-TS. Nothing is converted, so the size follows the channel's bitrate: count 2 to 5 GB per hour in HD.

From the page you can download a recording, stop one and keep what it has, or delete one with its file. Recordings are never deleted by themselves, and are not part of the library: no quality profile, no renaming, no subtitle search.

A channel whose stream is encrypted, or sent as fragmented MP4, gives a file that does not play. Such a channel does not play from the M3U [export](/live-tv/exports) either, so try that first.
