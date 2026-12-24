---
title: File management
description: Import mode, permissions, sidecar files, free space, folder cleanup, the recycle bin and the default import folder for files Cinephage writes.
---

# File management

Naming decides what a file is called. File management decides how the bytes get there and what
happens to what was there before.

**Settings → Library & Storage → File Management**. The settings on this page apply to both
automatic imports from download clients and manual imports.

## Import method

Three choices, radio buttons under **File Transfer**:

| Method | What happens | When to use it |
|---|---|---|
| **Move** | The file is moved into the library. On the same filesystem a hardlink is created instantly with no extra disk usage; across filesystems the file is copied and then deleted from the source | Default. One copy on disk, seeding stops when the torrent is removed |
| **Copy** | Files are copied or hardlinked to the library; the original stays in the source location | Read-only sources, or when you want to keep seeding from the original |
| **Symlink** | A symbolic link in the library points at the source file. Nothing is moved or copied | Sources you never want duplicated, such as a mount |

**Use Hardlinks When Possible** is a separate toggle that applies to Move and Copy. On the same
filesystem, a hardlink is created instead of a copy: the file appears in both locations instantly
and occupies one file's worth of space. Turn it off if your media server reports hardlinked files as
duplicates.

:::warning
Symlink mode is fragile by design: the library entry breaks if the source file is moved, deleted, or
your download folder is cleaned up. It also needs **Preserve symlinks** on the root folder - selecting
symlink mode enables that on the affected root folders automatically and reverts it if you switch
back, and the page tells you how many folders it changed.
:::

Hardlinks only work within one filesystem. A root folder on a different mount from your downloads
directory will fall back to a copy even in Move mode, which doubles the space used until the source
is removed.

## Waiting for files

**Wait before failing an import**, in minutes. Default 60, maximum 1440, and 0 to fail on the first
attempt. The section explains why the field exists: a download client can report a download as
finished before the files are visible to Cinephage - a seedbox syncing over the network, or a slow
mount.

While the wait runs, Cinephage keeps checking for files. When it gives up, the import is treated as
failed and an automatic grab is blocklisted. Lower the value if you want failures reported faster;
raise it if your downloads arrive late and get marked failed while they are still being written.

## Disk space

**Minimum Free Space** in GB, default 1, with 0 disabling the check. An import is rejected when the
destination drive has less free space than this. Without the check, a large import can fill a drive
and take the database and the OS down with it.

## Folder cleanup and the recycle bin

**Delete Empty Folders** - after a successful move, remove folders left empty up to the download
root. Default off. It has no effect in Copy or Symlink mode, because the source is not emptied.

**Enable Recycle Bin** - default off. When a file is deleted or replaced, it is moved to a hidden
`.trash` folder inside the library root, keeping its relative path, instead of being unlinked. That
covers upgrade replacements, redundant-file cleanup when you change a movie's desired qualities, and
files you delete from the library UI.

**Delete after (days)** - default 0, which keeps the files until you empty the bin. With a number of
days, a daily task deletes what has been in the bin for longer. A file is dated by the moment it
entered the bin, not by its own modification time.

The section shows how many files the bin holds and how much room they take, and **Empty now** deletes
them all for good.

To delete titles after they were watched, see [Library cleanup](/libraries/cleanup).

## Sidecar files

Two separate mechanisms, often confused:

### Import extra files

**Extra File Extensions** copies non-video files that belong to a download - subtitles, an existing
`.nfo`, an image - alongside the media when importing from a download client. Enter extensions with
the dot (`.srt`, `.nfo`, `.jpg`); leave the list empty to disable. Nothing is generated; only files
that already exist next to the media are carried over.

### Metadata sidecars

**Metadata Sidecar Files (NFO & Artwork)** writes Kodi-compatible `.nfo` files and poster/fanart
artwork for what it imports. It is off by default.

| Setting | Default | Notes |
|---|---|---|
| Sidecar files enabled | off | Master switch |
| **Overwrite existing files** | off | When off, only missing sidecars are written; existing ones are left alone |
| **Download poster & fanart artwork** | on | Fetches images from TMDB. Turn it off to write only `.nfo` metadata with no network calls |
| Write files for TV shows - Show (`tvshow.nfo`) | on | Each level is independent |
| Write files for TV shows - Season (`season.nfo`) | on | |
| Write files for TV shows - Episode (`episode .nfo`) | on | |

Movies always get an `.nfo` (and artwork, when artwork is on) once the master switch is enabled.
Episode and movie sidecars use the media file's stem; show and season sidecars use the fixed
`tvshow.nfo` and `season.nfo` names in their folders. A rename carries the `.nfo` with the media
rather than leaving the old one behind.

## File permissions

Three modes for imported files:

| Mode | Result |
|---|---|
| **Default** | Files are written with mode `0644`. This is set explicitly rather than inherited from the process umask, because the container runs with a restrictive umask that would otherwise leave files unreadable to a media server running as another user |
| **Preserve source permissions** | The source file's own mode is applied. Useful when the download client runs as a different user and you want the library to match it |
| **Custom chmod** | An explicit octal mode, 3 or 4 digits - `664`, `0664`. Invalid input is rejected with "Must be 3 or 4 octal digits (0–7)" |

Custom chmod takes precedence over Preserve source, which takes precedence over the default.

:::note
The **Default** option is described in the UI as "use the process umask", but the code applies `0644`
explicitly. That is deliberate: the container sets a `077` umask to keep its own files private, and
letting it reach media files would leave them readable only by the app's own user. Expect `0644`,
not whatever your shell would produce.
:::

Permissions are resolved before the transfer, not after. That matters for Move: the source is gone
by the time a post-transfer `chmod` could read it, so reading the mode afterwards would silently
leave the destination at the wrong one.

**Fix File Permissions**, at the bottom of the page, scans your root folders and repairs files and
folders that ended up with restrictive, owner-only permissions that Plex or Jellyfin cannot read.
Only owner-only entries are changed, read-only roots are skipped, and the run reports how many
folders and files it repaired and how many entries it could not fix. It runs in the background, so
large libraries can take a while.

## Root folder settings that interact with this page

Manage these on **Settings → Library & Storage → Root Folders**:

- **Read only** marks a folder as catalog-only: media can be scanned and matched there, but nothing is
  imported into it. Useful for virtual mounts.
- **Preserve symlinks** recreates symlinks instead of copying content. Symlink import mode depends on
  it.
- **Monitor new content** decides whether content added by a scan or a manual match is monitored. Off
  means new arrivals are added unmonitored, so no missing episodes are searched.
- **Blocked video extensions** per folder override the global list on the
  [blocklist](/quality/blocklist) page.

## Deleting files, and what happens next

Deleting a file does not unmonitor the item. If the movie or series is monitored, the item now has no
file, and the missing-content search will look for a replacement on its next run - which is usually
the opposite of what someone deleting a file wants.

Unmonitor the item first if the deletion is meant to be permanent. The recycle bin setting decides
whether the file is unlinked or moved to `.trash`; it has no effect on monitoring either way.

## Default import folder

**Default Import Folder**, near the bottom of the page, sets the folder the manual importer's file
browser opens at. Type a path or use **Browse**, and select **Clear** to go back to the root. It
only changes the starting location - you can still navigate anywhere from there - and it does not
affect automatic imports from download clients.

## A sane default setup

For most installs, with downloads and the library on the same filesystem:

1. **Import Method: Move**, with **Use Hardlinks When Possible** on. One copy on disk, instant
   imports, seeders keep working through the hardlink.
2. **Minimum Free Space: 1 GB** or more. Never 0 on a shared system drive.
3. **Wait before failing an import** left at 60 minutes unless failures appear too slowly or too
   eagerly.
4. **Sidecars off** unless you need Kodi metadata, and **Extra File Extensions** set to `.srt` so
   subtitles that arrive with a release are not left behind.
5. Permissions at **Default**, or **Custom chmod 664** if several users need write access.
