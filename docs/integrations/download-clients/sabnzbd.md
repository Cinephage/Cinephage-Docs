---
title: SABnzbd
description: Connect SABnzbd by API key, set the completed and temporary folders, and use mount mode for NZB streaming.
---

# SABnzbd

SABnzbd downloads from Usenet. Its API is the simplest of the Usenet clients — one key, one base URL
— but the folder configuration is where connections usually go wrong, because SABnzbd decides the
final path from its own categories.

## Connection

Add it at **Settings → Integrations → Download Clients → Add Download Client → SABnzbd**.

| Field | Value |
|---|---|
| **Name** | Anything; defaults to `SABnzbd` |
| **Host** | Hostname or IP, no scheme |
| **Port** | `8080` by default |
| **API Key** | From SABnzbd: **Config → General → API Key** |
| **Use SSL** | On if SABnzbd is served over HTTPS |
| **Enabled** | Keep on |
| **Use URL Base** / **URL Base** | For a reverse proxy that publishes SABnzbd under a prefix, e.g. `sabnzbd` |

SABnzbd authenticates with the API key alone, so the form shows a single **API Key** field instead of
a username and password. Cinephage calls `/api` with that key; a wrong key produces
`Authentication failed. Check username/password or API key.`

SABnzbd can also protect its web interface with HTTP basic auth. The client entry has no username
and password fields to carry that, so a basic-auth prompt in front of the API is answered with a
failure before the key is ever checked. Either leave web auth off on the API path or terminate it at
a proxy that lets Cinephage through.

## Client behavior and mount mode

The **Client Behavior** dropdown has two options:

| Option | Use it when |
|---|---|
| **Standard SABnzbd** | A normal install that downloads NZBs to disk |
| **Altmount / NZBDav (Mount Mode)** | A SAB-compatible service that mounts Usenet content instead of downloading it, so imports become `.strm` files |

Mount mode changes two things:

- The **Temporary Download Folder** mapping disappears: there is no incomplete directory to map,
  because nothing is being written.
- Category folders are normalised against the reported completed folder, so a category that reports
  a relative path is resolved under it rather than being taken literally.

With a mount-mode backend, optional diagnostic endpoints (`fullstatus`, `warnings`) may not exist.
Cinephage tolerates that: a 400, 404 or "unknown mode" answer from those endpoints is logged and
skipped rather than failing the connection test.

## Categories

SABnzbd has real categories, each with its own folder and optional post-processing script. Cinephage
sends the category name with every NZB and **cannot create categories** — SABnzbd's API has no call
for it. If the category does not exist, Cinephage logs that it is missing and the download lands in
SABnzbd's default category.

So create `movies` and `tv` (or whatever you put in the client form) in SABnzbd first, under
**Config → Categories**, and give each one the folder you want.

:::warning
A category folder that sits outside SABnzbd's completed folder is the single most common SABnzbd
import failure. Cinephage compares the finished item's storage path against the completed folder and
refuses the import with:

`SABnzbd finished this download outside its completed folder (…) - the category's folder is not under …`

Fix the category folder in SABnzbd, not the mapping in Cinephage.
:::

## Paths

SABnzbd has two directories, and the client form has a pair of fields for each:

| Section | Field | Meaning |
|---|---|---|
| Completed Download Folder | **Client Path** | SABnzbd's `complete_dir` as SABnzbd sees it |
| Completed Download Folder | **Local Path** | The same directory as Cinephage sees it |
| Temporary Download Folder | **Client Path** | SABnzbd's incomplete directory |
| Temporary Download Folder | **Local Path** | The same directory on the Cinephage host |

The temporary pair exists because SABnzbd reports incomplete downloads under it, and Cinephage needs
to distinguish "still downloading" from "finished somewhere I cannot see". In mount mode the
temporary pair is hidden.

An item counts as completed only when SABnzbd reports `Completed`, the storage path is under the
completed folder, and this host can actually read it. When any of those fails, the queue row carries
the reason instead of importing nothing silently:

| Message | Meaning |
|---|---|
| `SABnzbd finished this download at …, which this host cannot read - check the client's local download path mapping` | The path exists in SABnzbd's namespace but not in Cinephage's |
| `SABnzbd finished this download outside its completed folder (…)` | The category folder is outside `complete_dir` |

## Adding a release

Cinephage fetches the NZB itself and uploads it, rather than handing SABnzbd a URL to fetch. That
matters behind private trackers, where the NZB URL is tied to the client's own cookies.

- The NZB is sent with the release title as its name, the category, and a priority.
- **Recent** priority maps to SABnzbd's Normal, High or Force.
- A duplicate is detected by title inside the same category before the NZB is uploaded, so a second
  grab of the same release does not produce a second queue entry.

## Removal

Usenet downloads have no seeding phase. Once a download is complete and imported, the queue row is
removable immediately, and **Remove completed downloads from client once seed goals are met** — the
same field all clients share — decides whether Cinephage removes it from SABnzbd's history.

Usenet removal never deletes data through the client: the import has already moved the files into
the library, so removing the history entry is bookkeeping.

## Test connection

The test is more thorough than most, and it reports things worth reading:

- The SABnzbd version.
- `complete_dir`, the completed folder, which is the value **Client Path** should match.
- The category list, read from the config endpoint with a fallback to the lighter categories
  endpoint on SABnzbd 5.x, which no longer returns categories in its config response.
- Free space on the two configured disks.
- SABnzbd's own warnings, shown as `[type] text`.

Those warnings are SABnzbd's, not Cinephage's — a full disk or an unreachable news server appears
here before it appears in a failed download.

## Streaming from SABnzbd's servers

Cinephage can read the NNTP server list from SABnzbd for direct NZB streaming. SABnzbd masks server
passwords in its API response, so hosts, ports and connection counts come across but passwords have
to be entered again under **Settings → Integrations → NNTP Servers**. See
[Streaming](/integrations/streaming).

## Common failures

| What you see | Cause and fix |
|---|---|
| `Authentication failed. Check username/password or API key.` | Wrong API key, or HTTP basic auth in front of the API |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Wrong port, or HTTPS against a plain HTTP install |
| `Download client API endpoint not found. Check host, port, and URL base path.` | **URL Base** set for an install served at the root, or missing behind a proxy |
| Category list empty after a successful test | No categories defined in SABnzbd; the fallback endpoint returned none |
| Items complete but never import | Category folder outside `complete_dir`, or the completed folder is not mapped |
| `… which this host cannot read` | The local path does not exist on the Cinephage host — check the mount, not the setting |
| `Duplicate download: "<title>" already exists in SABnzbd` | The same release is already queued; the existing download is reused |
