---
title: Requests
description: Letting other people ask for titles, with quotas, approval and notifications.
---

# Requests

Requests turn "can you get this" into a queue. A non-admin account files a request, an admin approves or declines it, and approval runs the same add-and-search path as adding the title by hand.

## Who can do what

| Role | Can |
|---|---|
| Admin | Request anything (auto-approved), approve, decline, bulk-approve, remove requests, change every setting on this page |
| Non-admin | File requests within their quota, cancel their own pending request, see their request history and quota |

Admins skip the queue entirely: a request filed by an admin is approved immediately, regardless of the auto-approve settings.

The Requests page shows **All requests** to an admin - defaulting to the pending filter - and **My requests** to everyone else, with a quota card at the top.

## Filing a request

The **Request** button appears on Discover pages for titles that are not in the library: **Request movie**, **Request series**, **Request album**.

- A movie or album request is one call.
- A series request asks which seasons or episodes you want. **Select all seasons** ticks everything; unaired episodes are counted and shown separately so nobody is surprised by a request for episodes that do not exist yet.

The button is stateful. Once a request exists it shows the status instead - and a pending request gets a cancel control next to it.

Requests are refused when:

| Refusal | Meaning |
|---|---|
| This is already in your library | The title is owned |
| Already in the library and being acquired | Owned and already being downloaded |
| An active request already covers this selection | Duplicate |
| This media is blocked and cannot be requested | An admin blocked the title from Discover and library |
| Your movie request limit has been reached / Your TV request limit has been reached | Quota exhausted for the window |
| This media was recently declined and cannot be requested again yet | The re-request cooldown has not elapsed |
| Requesting is disabled for your account | Per-user switch |
| Requests are currently disabled | Global switch |
| Your account is banned | Account state |

## Quotas

Quotas are per user, per media type, with an optional rolling window:

| Setting | Effect |
|---|---|
| Movie quota | Limit and window in days |
| Series quota | Limit and window in days |
| Music quota | Limit and window in days |
| Count series quota in | **Episodes** or **Seasons** - what one series request costs |
| Window (days) | Rolling window; blank means all time |
| Unlimited | No limit |

The default for all three media types is unlimited, so quotas only bite once you configure them.

Not every request consumes quota. Declined, expired and cancelled requests do not count; everything else does, including pending and failed. That means a queue full of pending requests is a queue that has already spent its budget.

:::note
Counting series quota in **episodes** makes a 24-episode season request cost 24 against the movie-sized number next to it. Most installs that use quotas switch this to **seasons** first.
:::

## Approval and decline

Approving a request does the work:

1. It resolves a writable root folder for the media type.
2. If none exists, the request becomes **Waiting for destination** (`awaiting_target`) rather than failing, and is retried when a root folder is added.
3. It adds the title to the library monitored, with subtitles requested and a search on add, at minimum availability **Released**.
4. If the title is already in the library, it turns monitoring on and searches instead of adding a duplicate.

A failed approval - TMDB unavailable, folder validation refused, import path broken - leaves the request in **Failed** with the reason, and notifies the admins. Failed requests can be retried, or removed.

Declining requires a reason. The requester sees it, so "no" without an explanation is not an option the UI offers.

Admins can act on many requests at once: select rows, then approve or decline in bulk.

## Choosing a quality profile

By default a request lands on the library's quality profile, or the default one. An admin can let requesters pick instead: under **Settings → Instance → Request policy**, tick the video profiles in **Selectable quality profiles**.

- The request dialog then shows a **Quality profile** select with **Default** plus the allowed profiles, and the picked profile's resolution range and description. With no profile ticked, the select is hidden and nothing changes. Music requests never show it.
- A non-admin can only send a profile from that list; anything else is refused with `403 profile_not_allowed`. Admins may pick any video profile.
- The request list shows **Profile: …**, so the approver sees the choice before deciding.
- Approval adds the movie or series with the picked profile. If that profile was deleted while the request waited, the add falls back to the library or default profile instead of failing. A title already in the library keeps its current profile.

### Choosing a resolution

**Selectable resolutions**, in the same settings, works alike for movies and series. Tick the resolutions people may ask for, and the request dialog shows a **Resolution** select with those that the chosen quality profile allows.

- *Any the quality profile allows* is the default, and the only behaviour when no resolution is ticked.
- A request limited to a resolution only downloads releases in it. As long as there is none, nothing is downloaded.
- Admins can always pick any resolution. Anybody else gets `403 resolution_not_allowed` for one that is not ticked.
- The pick is applied on approval. A title that is in the library already keeps its own setting, which an admin can change in its edit dialog.

### Setting a highest resolution

**Highest resolution**, in the same settings, is a ceiling: nothing above it is downloaded for a movie or series that a user requests, whatever the quality profile allows.

- Resolutions above the ceiling, and quality profiles that only take such resolutions, are no longer offered in the request dialog. The dialog and the request list show **Up to …**.
- A request keeps the ceiling that applied when it was made. Approval puts it on the title, where it also holds for later upgrades. An admin can change or lift it in the title's edit dialog.
- A title that is in the library already keeps its own setting.
- Requests made by admins have no ceiling, and a release that an admin grabs by hand can go above it.
- Releases whose name gives no resolution are not held back.
- If the default quality profile starts above the ceiling, the settings show a warning: requests that use it would never download anything.

### Different limits per user

The page of a user, under **Users**, has the same three settings: selectable quality profiles, selectable resolutions and highest resolution. Each follows the global one until it is changed there. An own list with nothing ticked offers that user no choice, and **No ceiling** lifts the global ceiling for them.

## Watchlists

Users can link their own Trakt or Plex watchlist under **Profile → Watchlists**. Each title they add to it from then on becomes a request of theirs, with the same limits, approval and duplicate rules as one made by hand.

- What was on the watchlist before is counted but not requested, unless they select **Request them too**.
- Watchlists are read every hour, or at once with **Read it now**.
- When Trakt or Plex refuses the link, the page says so and Cinephage tries again once a day. Link the account again, or select **Read it now**, to go on at once.
- When a request limit is reached, the other titles wait until there is room.
- Unlinking keeps the requests already made.

Plex works without any setup. For Trakt, an admin first creates an application on Trakt and enters its client ID and secret under **Settings → Connections → Metadata Providers**; the page shows the redirect address to use. The client ID alone also lets [smart lists](/libraries/smart-lists) follow public Trakt lists.

## Coming from Seerr

An admin can take the request history of Seerr over: who asked for what, when, and what was decided. It creates no accounts, copies no settings, and searches for, downloads and announces nothing.

To keep using Seerr in front of Cinephage instead, see [What works with Seerr](/system/migration#what-works-with-seerr).

1. Let the people who used Seerr sign in with Plex, or link or import their Plex accounts. They are recognised by the Plex account only: requests of Jellyfin, Emby and local users of Seerr are left out.
2. Import your [movies and series](/system/migration) first, so that requests find their title.
3. Create the folder `import/seerr` in the data directory of Cinephage, `/config/data/import/seerr` in the Docker image. It has to be writable for Cinephage.
4. Stop Seerr, and copy its `db.sqlite3` there, with `db.sqlite3-wal` and `db.sqlite3-shm` if they exist: the latest requests may only be in those.
5. Under **System → Maintenance → Imports**, enter `db.sqlite3` as **File name** and select **Preview**. It lists what would be added, what is skipped and why, and the people who are not matched. Nothing is written yet.
6. Select **Import**.
7. Delete the copies. They hold the tokens and password hashes of your users.

| In Seerr | In Cinephage |
|---|---|
| Completed, declined, failed | Fulfilled, declined, failed |
| Pending or approved, and all files are there | Fulfilled |
| Pending | Pending. It does not expire |
| Approved, monitored in the library but without all its files | Approved |
| Approved, and not in the library or not monitored | Failed: nothing was started. **Retry** adds it and searches |

Some things to know:

- A failed request keeps everyone from requesting the title again, until an admin retries or removes it. A title declined in Seerr within the re-request cooldown stays blocked for the rest of it.
- Imported requests do not count towards quotas.
- 4K requests, requests for specials only, and a second open request for the same title are skipped.
- Titles that are not in the library get their name from TMDB. One that is still shown as a number gets it when you run the import again.
- Running it again adds only new requests, and does not change those already imported.
- Only the SQLite database of Seerr can be read, not PostgreSQL.

Seerr also keeps the Plex tokens of its users. Through the API, `POST /api/seerr-import` with `includePlexTokens` links their Plex [watchlists](#watchlists) with these, switched off. Add `keepWatchlistSetting` to switch on those that were on in Seerr.

## Reporting a problem

The page of a movie, series or album that has files offers **Report a problem**: wrong language, subtitles out of sync, poor picture, wrong title, or anything else, with an optional season, episode and message.

Admins get it in the bell and through their notification connections, and answer it under **Requests → Reported problems**: **Fixed**, or **Close without a change**, with an optional answer. The person who reported it is told. They can withdraw a report that is still open.

## Statuses

| Status | Meaning |
|---|---|
| Pending | Waiting for an admin decision |
| Auto-approved | Approved at submission by an admin account or an auto-approve rule |
| Approved | An admin accepted it and the add ran |
| Waiting for destination | Accepted, but there is no writable root folder to file it in |
| Declined | Rejected, with a reason |
| Cancelled | Withdrawn by the requester |
| Expired | Aged out while still pending |
| Fulfilled | The title is available in the library |
| Failed | The add or search failed; the reason is on the request |

**Mark fulfilled** exists for the cases where availability tracking will not settle by itself - a title you sourced outside Cinephage, for example. It skips the tracking and closes the request.

## Expiry and cooldown

Two timers keep the queue from rotting:

- **Pending request expiry (days)** - pending requests are declined automatically when they age out. The default is 30 days; `0` disables expiry.
- **Re-request cooldown after a decline (days)** - blocks the same title for a number of days after a decline. The default is 7; `0` allows an immediate re-request.

Expiry declines the request the same way an admin would, and the requester is notified.

## Auto-approval

Three levels decide auto-approval, first match wins:

1. The requester is an admin - always approved.
2. The user has an auto-approve override on their account - that value.
3. The global **Auto-approve movie / series / music requests** switches - the default is off for all three.

A per-user override is set on the user's page under **Auto-approve override**, where **Use global setting** is the inherit option. The same page can disable requesting for that account entirely.

## Notifications

Requests have their own notification feed - the bell on the Requests page - with a live update channel, plus external delivery if you have a notification connection configured.

| Event | Goes to |
|---|---|
| New request waiting for approval | Every admin |
| Request sent automatically | Requester |
| Request approved | Requester |
| Request declined | Requester |
| Request expired | Requester |
| Request failed to process | Admins |
| Request is ready | Requester |

Every event is written default-on in the bell. **Mark all read** clears the feed.

To get the news outside Cinephage, each user can add a Discord, Telegram, Pushover, ntfy or Gotify connection of their own under **Profile → My notifications**, and choose the events. It only gets what is about their own requests and reports. See [Notifications](/integrations/notifications#personal-connections).

## Settings reference

The global settings live under **Settings → Instance → Request policy**:

| Setting | Default | Notes |
|---|---|---|
| Enable requests | On | Off stops new requests everywhere |
| Auto-approve movie requests | Off | |
| Auto-approve series requests | Off | |
| Auto-approve music requests | Off | |
| Selectable quality profiles | None | Profiles requesters may pick |
| Selectable resolutions | None | Resolutions requesters may limit a movie or series to |
| Highest resolution | No ceiling | Nothing above it is downloaded for users' requests |
| Default quotas for new users: movie / series / music | Unlimited | Limit plus window in days, applied to accounts that have no per-user override |
| Count series quota in | Episodes | Or seasons |
| Pending request expiry | 30 days | `0` disables |
| Re-request cooldown after a decline | 7 days | `0` allows immediate |

Per-user overrides - auto-approval, disabled requesting, quota, quality profile and resolution overrides - are on the user's own settings page.

## What requests do not do

A request is a library instruction, not a download. Approval adds the title, monitors it and triggers a search; if no indexer returns a release, the request sits at approved and the title sits in the library with no file, exactly as a manual add would. The request is closed by availability, not by the search.

Requests also never bypass quality rules. A requester cannot ask for a specific release, only for the title, and for a profile or resolution an admin offers; which release is grabbed is still the quality profile's decision.

## Troubleshooting

| Symptom | Cause |
|---|---|
| Requester sees "Waiting for destination" | No writable root folder for that media type - add one under **Settings → Library → Libraries → Root Folders** |
| Request approved but nothing downloads | No indexer match, or the title is below minimum availability |
| Quota says full with nothing pending | Failed or approved-but-unfulfilled requests still count |
| Can't re-request a declined title | Cooldown window; wait it out or clear the setting |
| Requests page missing for a user | Requests are disabled globally, or the account's requesting is switched off |
| Every request auto-approves | The user has an auto-approve override, or the global switch for that media type is on |
