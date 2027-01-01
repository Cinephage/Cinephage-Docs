---
title: Troubleshooting
description: Real failure states in Cinephage, what causes them, and what to change.
---

# Troubleshooting

Every entry here comes from a state the code actually produces, with the message you will see. Start
from the symptom.

## Imports fail

**System → Monitoring → Reports** groups import failures into four tabs - Import Failures, Unmatched
Imports, Rejected Releases, Renaming Failures - and each row shows the failure *stage* and *reason*. That
is the fastest route: read the stage, find it below.

| Stage | Reason | What it means |
|---|---|---|
| Path resolution | `path_unavailable` | The download path Cinephage has is not a path it can read |
| Root folder | `root_folder_unavailable` | The destination root folder is missing or read-only |
| Disk space | `insufficient_disk_space` | Free space is below the configured minimum |
| Dangerous files | `dangerous_files_detected` | The download contains executables |
| Library entity | `library_entity_missing` | The movie or episode the queue item points at was deleted |
| Transfer | `transfer_failed` | The copy/move itself failed |
| Max retries | `max_retries_exceeded` | Repeated failures; the item stopped retrying |

### `path_unavailable`

Four distinct causes produce the same reason, so check them in this order.

1. **The path is not mapped into the container.** The download client reports
   `/downloads/Movie.2024.1080p`; Cinephage is looking at the same string but its own `/downloads` is a
   different (or missing) mount. Compare the path in the report row with the mount list of the Cinephage
   container. Both containers must see the download at the same path for a hardlink, and at *some* shared
   path for a copy.
2. **The files are not there yet.** A seedbox or a network mount can report completion before the payload
   appears. Cinephage keeps checking for the **import grace period** (60 minutes by default,
   **Settings → Library → File Management**) and logs "Waiting for files to appear in the download folder".
   Only after that does it fail and blocklist the grab. Set the grace period to 0 to fail immediately.
3. **The download contains no importable video.** The error is "No video files found in download". Either
   the release is an archive that was never extracted, or every file was filtered out by blocked
   extensions.
4. **`ffprobe` could not read the file.** "Media validation failed: ffprobe could not read the file" means
   the file is still being written, is corrupt, or is a fragment. Cinephage will not import a file it
   cannot probe - that is deliberate. Delete the queue item and let the search run again.

### `root_folder_unavailable`

- "Root folder not found": the root folder row is gone. Recreate it under
  **Settings → Library → Libraries → Root Folders** and point the library at it.
- "Cannot import to read-only root folder": the folder is marked read-only. That flag exists so a
  read-only mount cannot be written to; clear it if the mount is actually writable.

### `insufficient_disk_space`

"Insufficient disk space on destination: less than N GB free", where N is the **Minimum Free Space** on
the File Management page (1 GB by default). Either free space, lower the threshold, or move the root
folder. This check runs before the transfer, so nothing is written.

### `dangerous_files_detected`

"Caution: Found potentially dangerous files: name.exe, name.scr". The release is rejected and the item
fails. Do not work around this by disabling the check; the release is not what it claims to be.

### Unmatched imports

An import that completed but could not be attributed to a title lands in **Unmatched**. The reasons there
are different from failure stages:

| Reason | Meaning |
|---|---|
| No match | Nothing in the library resembles the parsed title |
| Low confidence | A candidate exists but scores under the threshold |
| Multiple matches | Several candidates score equally |
| Ambiguous | Title and year point at more than one title |
| Parse failure | The filename gave up no usable title, year or episode numbers |
| Root folder conflict | The target folder belongs to a different root folder |
| Collision | A file already occupies the destination name |

Fix these in [Unmatched files](/libraries/unmatched) - accept, attach to an existing title, or rename the
source. A one-off retry of a failed import is available from the Reports row (**Retry import**).

## A download never appears in Activity

The queue is built from what the download clients report, filtered by category.

- **Foreign category.** A torrent whose category is neither the client's configured movie nor TV category
  is skipped as `foreign_category`. Either move it into the right category in the client, or change the
  categories in the download client settings to match what your client actually uses.
- **Client unreachable.** `client_unreachable` means the API call failed - wrong URL, wrong credentials,
  or the client is down. The download client's own test button tells you which.
- **Not in client.** `not_in_client` means the hash Cinephage is tracking is no longer present; the
  download was removed outside Cinephage.

## Downloads stall

The queue shows `stalled` for a download with no progress. Two mechanisms act on it:

| Mechanism | Default | Behaviour |
|---|---|---|
| Stalled timeout, at or below 1% progress | 3 days | Removed, blocklisted, searched again |
| Stalled timeout, above 1% progress | 14 days | Same, after a longer grace |
| Blocklist duration after removal | 72 hours | The release will not be grabbed again in that window |
| Dead-torrent detection | on | Grace 60 min, metadata timeout 60 min, no progress 6 h, 3 strikes ~10 min apart |

Dead-torrent detection is the faster of the two: a magnet that cannot fetch metadata, or a torrent whose
swarm cannot finish it, is failed and searched again after three consecutive bad checks. On private
trackers the default action is **warn**, not remove, because removing early earns hit-and-run penalties.
Both blocks live in a download client's settings dialog, badged *global*, and the queue row shows the
swarm health the check last recorded.

If a download has been stalled for longer than the timeout in the table and nothing happens, the monitor
is not seeing it. Check that the torrent is in a managed category - an unmanaged download is invisible
to the monitor - and that Activity is updating at all, which proves the download-monitor poll loop is
running.

## Captcha problems

| Symptom | Cause | Fix |
|---|---|---|
| Status "Browser not available" | The bundled Camoufox (Firefox-based) browser could not start | Provisioning failed or `/dev/shm` is too small. Compose sets `shm_size: 256m`; add `--shm-size=256m` for `docker run`; raise `/dev/shm` in an LXC |
| Solves time out | Challenge is harder than the timeout allows | Raise **Solve Timeout** to 90 s or 2 min |
| Solves succeed but indexers still fail | The solved cookie is not being reused | Increase **Cache Duration**, and check the statistics' fetch success rate |
| "No challenge detected" in the tester | The URL is not actually protected, or the challenge type is unsupported | Test with the indexer's real search URL |
| Every solve starts a new browser | Concurrency cap reached and browsers aged out | Default `CAPTCHA_MAX_BROWSERS` is 2, max browser age 120 s; raise the cap only with spare RAM |
| Memory climbs during indexer searches | Each browser is 300 MB–1 GB | Lower `CAPTCHA_MAX_BROWSERS` to 1 on small hosts |

The statistics block at the bottom of the Captcha page carries a **Last error**, which is usually the
actual reason. Clearing the cache is safe: it costs one solve per domain.

## Nobody can sign in

| Symptom | Cause | Fix |
|---|---|---|
| "Invalid username or password" with a correct password | The account is Plex-only (or otherwise has no local password) | An admin sets a password on the user's page, which also turns on local login |
| "Too many attempts. Please wait a few minutes and try again." | 5 requests in 15 minutes on the same auth endpoint from the same client address, counted in the database | Wait it out; a restart does not clear it |
| Plex sign-in does nothing | Pop-up blocked, or the PIN timed out | Allow pop-ups for the site; the page says which of the two happened |
| Quick Connect code expires immediately | Code lifetime is short by design | Start again and enter the code promptly |
| SSO button missing | Single sign-on disabled, or issuer/client ID incomplete | The SSO section refuses to enable with an incomplete config |
| "N account(s) can no longer sign in" | SSO was disabled and those accounts have no other credential | Give them a password or link another provider |
| Everyone locked out after hiding the password form | The provider is unreachable and no admin has a password | Reach the form at `/login?local=1` and sign in with an admin password; to prevent it, set a password on an admin account before hiding the form |

### "Cinephage does not accept changes from ..."

A `403` with this message on any change (including sign-in and sign-out) means the browser's `Origin`
header differs from the origin the server derived for the request, and the browser's origin is not in
the trusted list. The log has a matching `Refused a change` warning with both addresses:
`browserOrigin` is the one to trust. Version 0.19.0 and earlier answer
`Cross-site POST form submissions are forbidden` and log nothing.

This is a reverse-proxy problem, not a login problem:

- Make the proxy forward the original `Host` header. The server derives its own origin from the request.
- Set `ORIGIN` (and/or `BETTER_AUTH_TRUSTED_ORIGINS`) to the address in the browser's address bar,
  with the scheme and the port, then restart.
- The External URL under **Settings → Instance → General** is accepted as well, with exactly that scheme,
  host and port. Changing it is itself a change: do it from an address that already works. Version
  0.19.0 and earlier only look at the environment variables.
- If the app is reached directly, not through a proxy, set `BETTER_AUTH_TRUST_FORWARDED_ORIGINS=false`
  so a page cannot nominate its own `X-Forwarded-Host` as trusted.

### Sign-in succeeds but the session does not stick

Secure cookies are enabled automatically when the configured base URL - `BETTER_AUTH_URL`, else
`ORIGIN`, else the saved External URL - starts with `https://` (direct plain-HTTP LAN requests are an
exception). An HTTPS proxy in front of an HTTP app therefore needs either the forwarded protocol to be
correct, or `BETTER_AUTH_DISABLE_SECURE_COOKIES=true` if the browser reaches it over plain HTTP. The
symptom is a login that returns to the login page with no error.

### Password reset never arrives

**Forgot password?** only renders when a mail server *and* a base URL (the External URL, or
`BETTER_AUTH_URL` / `ORIGIN`) are configured - with either missing, the app hides the link rather than
offering a flow that cannot finish. Once both exist, check the user has an email address on their
profile, then use **Send test** on the mail server section to confirm the relay accepts mail.

## Streaming and API errors

| Response | Cause |
|---|---|
| `401 {"code":"API_KEY_REQUIRED"}` | The request carried no key. A `.strm` file or playlist lost its `?api_key=` |
| `401 {"code":"UNAUTHORIZED"}` | The key is invalid, revoked, or lacks the permission the route requires |
| `401` from an HDHomeRun tuner URL | The URL was built with the **main** key; tuner endpoints accept only streaming-scoped keys |
| `401` on a normal API call with a streaming key | Streaming keys cannot authenticate the general API, even for their owner |
| `404` under `/api/radarr`, `/api/sonarr` or `/api/prowlarr` | The Radarr / Sonarr / Prowlarr compatibility toggle is off |
| `403 Forbidden. Admin access required.` | A user-role session called an admin-only endpoint |
| `429` | Rate limited: 100 requests / 15 min without a session, 3,000 / 15 min with one, 30 / min on streaming paths |

The usual cause of a sudden streaming `401` is a regenerated key. Existing `.strm` files, M3U playlists
and HDHomeRun lineups keep the old value until you run **Update .strm URLs**
(**System → Maintenance → Tasks**) and re-export the playlists. Media servers configured with the old key
need it pasted in again.

If playback 401s only from one client, check how it sends the key: Jellyfin and Emby fetch `.strm` URLs
verbatim, while some players strip query strings. The streaming key belongs in the URL; the header form is
for scripts.

## The calendar is empty

The calendar is not just your library: it mixes monitored episodes and albums with TMDB's now-playing
and upcoming movies (unless the **Library movies only** filter is on). An entry appears only when the
rules for its type hold:

| Requirement | Why it can be missing |
|---|---|
| For episodes: the series and the episode are both monitored | A monitored series with unmonitored episodes shows nothing for those episodes |
| For episodes: the episode has an air date | A date is what places it on the grid |
| For albums: the album is monitored and has a full release date | Unmonitored albums never appear; partial `YYYY-MM` MusicBrainz dates are skipped |
| For movies already in your library: a *downloadable* release event | Theatrical and premiere dates are filtered out; only digital, physical and TV events count |
| For discover movies: TMDB returns them for the visible range | They appear even if not in your library, unless **Library movies only** is on |
| The date is inside the visible range | The default view is a month |

If movies exist but never show, their release events may never have been populated - they come from
TMDB and land via the **Release Events Backfill** maintenance task. Run it from
**System → Maintenance → Tasks**. The task is resumable, so running it twice is harmless.

If episodes show a date but no time, TheTVDB is not configured: TMDB carries the air date, not the air
time. Add a TheTVDB key under **Settings → Connections → Metadata Providers**. The **Broadcast Times** task
then fetches the times of existing series, up to 200 of them a day; run it by hand to go faster.

## A task is stuck or keeps failing

1. Read the last run's message in **System → Maintenance → Tasks**. `failed` with "Server restarted while
   task was running" is the restart, not the task.
2. Check it is enabled. A disabled task is skipped silently.
3. Check nothing else holds the lock: a second start is refused, so the UI shows "Failed to start task".
4. Filter **Logs** to the matching domain (`Indexers` for searches, `Imports` for imports, `Subtitles`,
   `Scans`, `Monitoring`) and to level `debug` if nothing explains it.
5. If the whole scheduler looks dead, confirm the process is up: `GET /api/health` returns
   `{"status":"healthy"}` when the database is readable and services started, `starting` during
   initialization, and `503` with `unhealthy` when the database check fails.

Full detail on states, intervals and cancellation is in [Tasks and logs](/system/tasks-and-logs).

## Startup and database

Database initialization - schema migrations, the pre-update snapshot and the VACUUM maintenance - is
lazy: it runs on the first HTTP request after the process starts, not at process boot. A container that
receives no requests never initializes, and `/api/ready` reports `starting` until it has.

| Symptom | Cause | Fix |
|---|---|---|
| Logs "Startup maintenance failed; continuing without it" on the first request | The one-time `VACUUM` failed: out of memory, or a pre-existing problem | The app still runs. Free memory or restore a backup |
| `SQLITE_BUSY` / "database is locked" | A long write beat the 5-second `busy_timeout` | Retry; if constant, reduce `FFPROBE_CONCURRENCY` and worker counts |
| App will not start after a restore | `cinephage.db-wal` / `-shm` from the old database are still present | Stop, remove both companions, start |
| Everything encrypted-looking after a restore | The master key changed | Restore the original `BETTER_AUTH_SECRET` / `ENCRYPTION_MASTER_KEY`, or re-enter credentials |
| `503` from `/api/health` | The database is unreadable | Check disk space and file permissions on the data directory |
| Migration failed during upgrade | Schema migration error | Restore the `cinephage-pre-update-*` snapshot from `data/backups/pre-update` |

Restore procedure, including the file-name detail, is in
[Backup and restore](/system/backup-restore).

## When you need help

**System → Maintenance → Report a Bug** collects the version, the running services, recent errors and
log excerpts. Attach the support ID from an error response (`x-support-id`) if you have one; it points
straight at the request in the log. Then see [Getting help](/support/getting-help).
