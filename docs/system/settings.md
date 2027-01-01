---
title: Settings
description: The full Cinephage settings tree, group by group, with the toggles that change behaviour.
---

# Settings

**Administration** in the sidebar opens three areas:

| Area | What it holds |
|---|---|
| **Settings** | Everything you configure, in five groups: **Library**, **Quality & filtering**, **Acquisition**, **Connections** and **Instance** |
| **System** | What the instance is doing, in two groups: **Monitoring** and **Maintenance** |
| **Users** | Accounts, and how people sign in |

**Settings** and **System** open on a list of their pages. **Search all settings…** at the top finds a
page in either of them. Links to a page of the earlier layout lead to
where it is now.

Every page in this area is admin-only. Most pages have an explicit Save button (Request policy, Captcha
Solver, Naming, File Management); single-setting controls such as the sidecar toggles, backup settings and
task fields save as soon as you change them.

## Settings → Library

| Page | Holds |
|---|---|
| Libraries | Three tabs: **Libraries**, one per media kind or more; **Root Folders**, the disk locations they read and write; **Scanning** |
| File Management | Transfer mode, import grace period, minimum free space, folder cleanup, recycle bin, extra files, sidecars, permissions, extraction cache |
| Naming | Folder and file formats per media type, setup presets, rename plan review |
| Cleanup | [Rules](/libraries/cleanup) that delete what was watched, or what nobody plays. None by default |
| Languages & subtitles | Two tabs: **Media Languages**, with language profiles, metadata localization and subtitle handling, and **Subtitle Providers**. See [Subtitles](/integrations/subtitles) |

The **Scanning** tab of **Libraries** is global, not per library (the page says so): scan interval in
hours (1–168), auto-match confidence threshold (0–1) for matching discovered files to metadata, watch
the filesystem for changes, and scan on startup.

**File Management** is where most import complaints are fixed:

| Setting | Default | Effect |
|---|---|---|
| Transfer mode | Move | Move (hardlink on the same filesystem), Copy, or Symlink |
| Use hardlinks when possible | on | Only meaningful for Move/Copy on one filesystem |
| Wait before failing an import | 60 minutes | Keeps checking for files before failing and blocklisting the grab; `0` fails on the first attempt |
| Minimum free space (GB) | 1 | Rejects imports that would leave less than this; `0` disables the check |
| Delete empty folders | off | Removes folders left empty after a move, up to the download root |
| Enable recycle bin | off | Replaced files go to `.trash` inside the library root instead of being deleted |
| Extra file extensions | empty | e.g. `.srt,.nfo,.jpg` imported alongside the video |
| Sidecar files enabled | off | Writes Kodi-compatible `.nfo` and artwork; per-level for TV |
| File permissions | Default | Default umask, preserve source, or a custom octal `chmod` |

**Extraction Cache**, at the end of the page, shows what the cache for compressed usenet playback holds, a
retention period fixed at 48 hours and a **Clean Expired Files** action. See
[Streaming](/integrations/streaming).

**Naming** applies formats per media type (movie folder and file, series folder, season folder,
episode file, daily episode, anime episode), with setup presets by server and style. Nothing is
renamed until you save; **Review Rename Plan** previews the effect on existing files first.

Full detail for the naming tokens, quality profiles, custom formats and file handling lives in
[Quality](/quality), [Naming](/quality/naming) and [File management](/quality/file-management).

## Settings → Quality & filtering

| Page | Holds |
|---|---|
| Quality Settings | Quality profiles, custom formats, delay profiles |
| Discovery Filters | Adult content, title languages sent to indexers, minimum score and vote count, excluded genres |
| Blocklist | Blocked releases, media, keywords and file extensions |

### Blocklist

Four independent lists, all shared by automatic and manual grabs:

- **Blocked Releases** - specific releases you never want grabbed again.
- **Blocked Media** - titles excluded from search and import.
- **Blocked Keywords** - words that disqualify a release title.
- **Blocked Extensions** - file extensions refused at import, per root folder.

An automatic grab that is removed as stalled is blocklisted for 72 hours by default; that entry lands
in Blocked Releases.

## Settings → Acquisition

| Page | Holds | Documented in |
|---|---|---|
| Indexers | Tracker definitions, credentials, per-indexer limits and categories | [Indexers](/integrations/indexers) |
| Download Clients | Two tabs: **Download Clients**, with qBittorrent, Transmission, Deluge, rTorrent, aria2, SABnzbd, NZBGet, debrid and slskd, and **Handling**, for stalled downloads, dead torrents and the replacement of bad downloads | [Download clients](/integrations/download-clients) |
| NNTP Servers | Usenet providers used for direct streaming and repair | [Download clients](/integrations/download-clients) |
| Captcha Solver | The built-in browser that clears challenges for indexers | below |

### Captcha Solver

Drives the embedded headless browser that clears Cloudflare and DDoS-Guard challenges for indexers.

| Control | Default | Effect |
|---|---|---|
| Enable Captcha Solver | on | Turns the solver on for indexer requests (`CAPTCHA_MAX_BROWSERS` caps concurrency) |
| Solve Timeout | 60 seconds | How long to wait for a challenge before giving up (30 s to 3 min) |
| Cache Duration | 1 hour | How long solved cookies are reused before re-solving (30 min to 24 h) |
| Proxy URL / username / password | none | Routes the browser through a proxy; `http://` or `socks5://` |

The status strip reports one of: initializing, ready, busy, browser not available, disabled. **Browser
not available** means the bundled Camoufox (Firefox-based) browser could not start - usually because it
failed to provision or because `/dev/shm` is too small. **Test Solver** takes a URL and reports the
challenge type and solve time, or "no challenge detected". Statistics below it count solves attempted,
success rate, average solve time, fetch success rate, cache hits, cached domains, and the last error.

## Settings → Connections

| Page | Holds | Documented in |
|---|---|---|
| Metadata Providers | TMDB, TheTVDB, OMDb, Trakt and anime enrichment | below |
| Media Servers | Jellyfin, Emby and Plex connections, used for library refresh and user import | [Media servers](/integrations/media-servers) |
| Notifications | Connections and their events, the mail server, the low disk space alert and recent deliveries | [Notifications](/integrations/notifications) |
| Cinephage Network | The install key and the modules | below |
| Live TV | Accounts, guide data and recording defaults | [Live TV](/live-tv) |

### Metadata Providers

The page has five sections. TMDB, TheTVDB, OMDb and Trakt each show **Configured** or **Not Configured**:

| Provider | Required | What it supplies |
|---|---|---|
| TMDB | Yes | Titles, artwork, ratings, cast, release dates, discovery catalogue |
| TheTVDB | Optional | Broadcast air time, which TMDB has no field for (without it episodes have a date but no time in the calendar), and the TVDB episode numbering |
| OMDb | Optional | IMDb episode numbering, for series set to the IMDb ordering |
| Trakt | Optional | Public Trakt lists for [smart lists](/libraries/smart-lists), and users' own Trakt [watchlists](/libraries/requests#watchlists) |

The first three are stored as API keys and can be replaced by typing a new key over the old one. TMDB uses a
v3 key; TheTVDB uses a v4 key; OMDb uses a key from omdbapi.com. Trakt takes the client ID and secret of an
application you create there; the page shows the redirect address to give it. Fifth is **Anime Metadata Enrichment**, a toggle (on by default) that lets
AniList and MyAnimeList (via Jikan) add alternate titles and an adult classification to anime titles;
it needs no account or API key.

### Notifications

**Mail server** is the SMTP relay used for password reset links and for notification agents that do
not set their own server. The page states which of three conditions you are in:

| Status shown | Meaning |
|---|---|
| Not set | Password reset is turned off |
| Active | Reset is available on the sign-in page |
| Set, but password reset stays off until the External URL is set | A relay exists but reset links have no base address |

Fields are **SMTP server**, port, encryption (STARTTLS, TLS (implicit), or None), username, password,
**From address** and *Allow self-signed or invalid certificates*. **Send test** mails a message to an
address you type, which is the only way to know the credentials are right before a user needs a reset.

### Cinephage Network

The connection to the hosted Cinephage gateway used for streaming and playback. The page is built
around one credential, the **install key**:

- **Register this install** exchanges a registration email for a key. The key is shown once; copy it
  then, or rotate to get another.
- **Rotate key** issues a new key and invalidates the old one immediately.
- **Revoke key** removes the key from this install and from the gateway.
- **Manual key (recovery)** accepts a key pasted from elsewhere, for when registration is rate-limited.

Below the key, a status strip shows the connection state (**Not verified**, **Connected** or
**Disconnected**; click the dot to test) next to the detected version/commit and the master toggle
**Enable Cinephage Network**. Below it is a **Modules** list with per-module toggles (disabled until the
network is enabled); each module's settings include **Use HTTPS** and **Cinephage server address** (your
own host:port, used by Jellyfin and `.strm` playback - not the gateway host). A collapsed **Advanced**
card holds the latest-release fetch, **Auto-update to latest release**, and the version/commit overrides
used for build telemetry. The page also carries the notice that gateway access is moving to per-install
keys, which is why an unregistered install is worth registering now.

## Settings → Instance

### General

Four sections on one page.

**API Authentication** holds the two managed keys. **Main API Key** is badged *Full Access* and
authenticates every endpoint including the arr-compatible layer. **Media Streaming API Key** is badged
*Live TV + Streaming* and is scoped to `livetv`, `streaming` and the token routes - it cannot read the
library or change settings, and the app refuses to bridge it into a normal session even for its
owner. Both keys show a creation date and a **Regenerate** button; regenerating destroys the old key
at once, so every `.strm` file, playlist and satellite app holding it stops working until updated.

**External URL** is the address the outside world uses to reach Cinephage. It is what auth callbacks,
`.strm` files, calendar feed links, notification links and the arr connection URLs are built from.
Leave it blank only when the app is reached directly at the same host and port it binds to. Changing
it does not rewrite existing `.strm` files - run the **Update .strm URLs** maintenance task afterwards.

**Radarr / Sonarr / Prowlarr Compatibility** is a toggle marked *WIP*. It exposes the arr-compatible API
under `/api/radarr` and `/api/sonarr`, and lets apps written for Prowlarr search your indexers under
`/api/prowlarr`. The page shows the three connection URLs for copying, and creates an API key that
[works on these routes only](/reference/api/authentication#radarr--sonarr--prowlarr-api-key). With the toggle off,
those routes answer `404` rather than `403`, so a probing client cannot tell the feature exists. See
[Migration](/system/migration) for what the layer does and does not cover.

**Telemetry** is off by default. Turning it on sends one weekly report with the app version, install
type, platform, install age, host OS and hardware summary, runtime and playback settings, a random
installation ID and the service kinds and features in use. The section shows the exact report,
lets you leave out any optional row and can be turned off at any time. See
[Telemetry](/system/telemetry) for every field.

### Request policy

Server-wide policy for the request queue.

| Setting | Default | Effect |
|---|---|---|
| Enable requests | on | Off stops accepting new requests everywhere |
| People can see all requests | off | Signed-in users can read everybody's requests with the requester's name, without changing them. Off: each person sees only their own |
| Auto-approve movies / series / music | off | Per-type automatic approval; individual users can also be granted it |
| Movie quota (limit, window in days) | unlimited | How many a user may request per window |
| Series quota (limit, window, counted in episodes or seasons) | unlimited | Unit is a single choice for the whole instance |
| Music quota (limit, window) | unlimited | Album requests |
| Pending request expiry (days) | 30 | Pending requests are declined automatically when they age out; `0` disables expiry |
| Re-request cooldown after a decline (days) | 7 | `0` allows immediate re-requesting |
| Selectable quality profiles | none | Video profiles requesters may pick; with none ticked, requests use the library or default profile. See [Requests](/libraries/requests#choosing-a-quality-profile) |
| Selectable resolutions | none | Resolutions requesters may limit a movie or series to; with none ticked, the quality profile decides. See [Requests](/libraries/requests#choosing-a-resolution) |
| Highest resolution | no ceiling | Nothing above it is downloaded for a user's request, whatever the quality profile allows. See [Requests](/libraries/requests#setting-a-highest-resolution) |

Quotas set here are defaults for new users; an individual account can override or reset them on its
user page.

### Data retention

How long history is kept, in one place:

| Section | Setting | Default |
|---|---|---|
| History Retention | File history, library history and scan history, in days. `0` keeps them forever | 30, 365 and 30 days |
| Log retention | **Log Retention** and **Minimum Level Captured**. See [Tasks and logs](/system/tasks-and-logs#retention-and-level) | 7 days, `info` |
| Activity retention | How long completed downloads, grabs and searches stay in Activity, 90 days at most | 90 days |

## System → Monitoring

| Page | Shows |
|---|---|
| Status | Capacity per filesystem, resolution and HDR breakdown and insights, with a Media Explorer that filters titles by technical details |
| Integration health | Health of every integration in one list, with last check, last error and a test button; see [Integrations](/integrations#all-integrations-on-one-page) |
| Logs | Live log stream with domain and level filters |
| Reports | Import failures, unmatched imports, rejected releases and renaming failures, with reasons |

Insights are refreshed shortly after startup and after library scans and media server syncs. Two of them
point at work you can act on from elsewhere in the app:

- **Missing subtitles** - movies and episodes with a file that lack a subtitle their language profile
  requires. Unmonitored items are included. Media under a root folder that cannot be reached is
  skipped, so an unmounted drive does not report the whole library.
- **Files not matching the naming format** - files whose folder or file name differs from what the
  saved naming settings would produce. Nothing is renamed on its own; use
  [Review Rename Plan](/quality/naming#renaming-files-already-on-disk).

The **Tasks** and **Logs** pages are described in [Tasks and logs](/system/tasks-and-logs); **Reports**
and **Report a Bug** in [Troubleshooting](/system/troubleshooting).

## System → Maintenance

| Page | Holds |
|---|---|
| Tasks | Every scheduled and maintenance task, with interval, last run, next run and history |
| Backup & Restore | Configuration export and database backup |
| Imports | One-time copies from Radarr and Sonarr, see [Migration](/system/migration#3-import-from-radarr-and-sonarr), and from [Seerr](/libraries/requests#coming-from-seerr) |
| Report a Bug | Diagnostics bundle for a GitHub issue |

### Backup & Restore

Two unrelated mechanisms share this page: a passphrase-encrypted **configuration export** and the
**database backup** settings. Both are covered in [Backup and restore](/system/backup-restore).

## Users

Two tabs: **Accounts**, with the list of users and the import from a media server, and **Sign-in**, with the
Plex sign-in policy and single sign-on. All of it is in
[Users and authentication](/system/users-and-auth).

## What needs a restart

Almost nothing. Settings are read from the database on demand, and caches around them expire in under
a minute (the External URL cache is 60 seconds, request settings 30 seconds).

These do need the process to restart, because they are read once when it starts:

- `BETTER_AUTH_SECRET`, `DATA_DIR`, `HOST`, `PORT`, `ORIGIN`, `BETTER_AUTH_URL`
- Every `WORKER_MAX_*` limit and `FFPROBE_CONCURRENCY`
- The SQLite connection pragmas

Everything else in this section - including the captcha browser and the scheduler - picks up changes
without one. A newly dropped-in YAML indexer definition is the exception: drop it in the `custom/`
subfolder of the definitions directory and restart, because nothing in the UI triggers a reload.
