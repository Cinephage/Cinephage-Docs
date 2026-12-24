---
title: Live TV accounts
description: Add, test and sync Stalker, XStream, M3U and Cinephage accounts, and what each status and error means.
---

# Live TV accounts

An account is one connection to one provider. It holds the credentials, the last known channel and
category counts, the stream limit, and the timestamps of the last channel sync and guide sync.
Credentials are encrypted at rest with the same key that protects indexer and download-client
passwords.

Accounts live at `/livetv/accounts`. Nothing on that page affects the lineup directly: syncing an
account updates the channel cache, and you add channels from that cache in
[Channels](/live-tv/channels).

## Add an account

1. Open **Live TV → Accounts** and select **Add Account**.
2. Pick a provider type. The picker shows what each one supports - EPG, archive, auto-refresh, and
   whether it needs credentials at all.
3. Fill in the fields for that type (below) and give the account a **Name**. The name is only a label;
   it appears in the lineup's **Source** column and in the channel browser's account filter.
4. Select **Test**. A successful test reports the channel count, the category count and, where the
   provider supplies them, EPG reachability and the account expiry date.
5. Select **Save**.

Saving stores the account without running a connection test; use **Test** to check the credentials.
If you set **Simultaneous streams**, that value is stored as the account's limit; if you leave it
empty, the provider's own limit applies, or 2 when it gives none.

## Provider fields

### Stalker Portal

| Field | What it does |
|---|---|
| Portal URL | The portal root, for example `http://portal.example.com`. Cinephage probes the endpoint itself. |
| MAC Address | The MAC registered with the portal. This is the identity the portal authenticates. |
| Language | The interface language requested from the portal (`stb_lang` and `Accept-Language`). Defaults to `en`; the dropdown lists the instance's supported languages and the choice is reduced to a two-letter code. |
| EPG URL | Shown in the form but not stored or used for Stalker accounts; Stalker guide data always comes from the portal's own EPG endpoint. |
| Enabled | Off means no sync and no streams from this account. |
| Simultaneous streams | Overrides the provider's own limit. Empty uses the provider's limit, or 2 when it gives none. |

Cinephage generates the serial number and device id for a Stalker account itself and keeps them
stable, so the portal sees one device rather than a new one every restart.

### XStream Codes

| Field | What it does |
|---|---|
| Server URL | The panel base URL, without `/player_api.php`. |
| Username, Password | The line credentials. When editing, leave the password blank to keep the stored one. |
| EPG URL | Optional XMLTV URL. Empty means Cinephage uses the panel's own EPG endpoints (`get_epg`, `get_simple_data_table`, `get_short_epg`); a configured URL that returns no programmes also falls back to them. |
| Enabled | Off means no sync and no streams. |
| Simultaneous streams | Per-account stream cap; empty uses the provider's limit, or 2 when it gives none. |

An XStream authentication failure carries the provider's own message, which is usually the useful
part - a wrong password and an expired line read differently.

### M3U Playlist

| Field | What it does |
|---|---|
| M3U URL | Playlist address, or use **Upload File** to store the playlist contents in the database. |
| EPG URL | Optional XMLTV address. If empty, Cinephage reads a guide URL declared in the playlist header and saves it to the account. |
| Auto-refresh | Records the last time the playlist was read from its URL. It does not schedule anything. |
| Enabled | Off means no sync. |
| Simultaneous streams | Per-account stream cap; empty means 2, as a playlist does not state a limit. |

Cinephage reads the name, logo, group (`group-title` or an `#EXTGRP` line), guide id and channel number
(`tvg-chno`) of each entry, and sends the headers a source asks for, such as a user agent or a referrer
in an `#EXTVLCOPT` line or after a `|` in its URL.

There is no background polling of M3U playlists: the URL is fetched again every time you sync the
account, so a playlist that changes daily needs a manual sync (or an API call) to pick the change up.

### Cinephage IPTV

No credentials. Choose one or more **Countries**; the account syncs the free channels published for
those countries by the Cinephage network. Fields are **Name**, **Countries**, **Simultaneous
streams** and **Enabled**. The provider picker shows an EPG badge for this type, but guide sync
currently returns no programmes for it; its channels show as missing in Coverage until you point
them at an EPG source override from a channel that has data.

### Cinephage Live

No credentials and no country selection - a single account type for live sports and events from the
Cinephage network. Fields are **Name**, **Simultaneous streams** and **Enabled**. Add it once; it
carries no expiry date. Its guide data comes from the Cinephage Live event schedule.

## Sync channels

The **Sync** action on an account row pulls the provider's channel and category list and reconciles
it into the channel cache:

- Channels are keyed by the provider's channel id per account. A re-sync updates names, numbers,
  logos and categories rather than duplicating rows.
- A provider that lists the same stream under two categories delivers it twice; the sync keeps one
  row and the last category wins.
- The channel **Sync** column shows `Never synced`, `Syncing...`, `Synced` or `Failed`, with the last
  error kept next to the badge.

Channels the provider no longer lists are deleted from the cache, and a lineup entry built on a
deleted channel is deleted with it - the channel disappears from the playlist and the guide without
an error. A provider that returns an empty list does not wipe the cache: stale-channel deletion is
skipped when the returned id list is empty, though the sync still completes and records a channel
count of 0. This is the reason to keep a second account's feed as a backup for channels you rely
on: a backup survives the primary's provider dropping it.

After a successful channel sync, Cinephage queues an EPG sync for that account, so a new channel does
not wait for the guide's normal interval. Creating an account and changing an XStream or M3U EPG URL
also queue a guide sync. See [EPG](/live-tv/epg).

Channel sync is not scheduled. Only the guide refresh runs on a timer.

## Several accounts at once

Accounts are independent. There is no pool, no round-robin and no load balancing between them.

- Each lineup channel belongs to exactly one account. The channel browser's **All Accounts** filter
  shows every enabled account's channels side by side, which is how you build one lineup from
  several providers.
- Two accounts carrying the same channel produce two separate channels. To make one lineup entry
  survive a dead provider, attach the other as a backup feed - see [Channels](/live-tv/channels).
- The **Simultaneous streams** value per account is what the HDHomeRun tuner advertises: the tuner
  count is the smallest limit among enabled accounts, and 2 when none reports one; see
  [Exports](/live-tv/exports). Plex will not schedule more concurrent recordings than that.
- Disabling an account stops its syncs and makes its streams fail with **Account is disabled**
  (including the account id), but leaves its channels and lineup entries in place.

## Streams from your local network

Stream fetches refuse private addresses by default, so a source on your own network - a self-hosted Dispatcharr, Threadfin, xTeVe or HDHomeRun tuner - can sync its playlist and guide but not play. To allow it, tick **Allow local network streams** on the account (Stalker, XStream, M3U and Cinephage IPTV). It is off by default and applies to that account only.

The toggle only opens the private LAN ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`). Loopback, link-local and cloud metadata addresses, multicast, CGNAT and other reserved ranges stay blocked either way. When a stream is blocked because it points at a LAN address, the error names this toggle.

## Status and failure states

The **Status** column is about the account, not the stream:

| Badge | Meaning | What to check |
|---|---|---|
| Active | No test has failed and the account is not expired. An untested account also shows Active. | - |
| `N days` | Test succeeded and the provider reported an expiry less than 30 days away. | Renew with the provider. |
| Expired | The provider reported an expiry in the past. | Renew with the provider; the account is past its expiry date. |
| Error | The last test failed. | Re-run **Test**; a stored sync failure shows as a **Sync Error** badge whose tooltip holds the message. |

Provider stream errors also surface as badges on the account row: **Blocked (458)**, **Rate Limited
(456)** (also used for 459), **Too Many Requests** (429) and **Proxy Required** (407).

Common failures, in the order they usually appear:

1. **DNS or connection refused.** The portal or server URL is wrong, or the host blocks your server's
   IP. Test from the host with `curl -I` against the same URL.
2. **Authentication failed.** A stale MAC for Stalker, a wrong or expired line for XStream. The
   provider's message is shown verbatim; an expired line usually says so.
3. **Sync failed, HTTP 5xx.** The provider is up but its channel endpoint is not. Re-sync later; the
   previously cached channels stay usable.
4. **Sync failed, unique constraint.** Duplicate provider ids in one sync list used to trigger this;
   the app deduplicates them now, so a failure here means the provider sent something else.
5. **EPG not configured / EPG unreachable.** Guide-specific; channel playback is unaffected. Covered
   in [EPG](/live-tv/epg).
6. **Stream not verified**, shown in the add/edit dialog. The connection test passed but a sample
   stream was not confirmed. Only Stalker probes a sample stream; XStream, M3U and the two Cinephage
   provider types always report this after a successful test, and the channel list syncs anyway.

A channel that fails to open falls back before it gives up: Cinephage tries the backup feeds you
configured in priority order, then other listings of the channel on the same account. The fallback
order is documented in [Channels](/live-tv/channels), because it decides what a viewer sees.

## Edit and remove

Editing an account saves the changes but does not run a connection test; use **Test** in the edit
dialog or on the account row to re-verify. For XStream, a blank password field keeps the stored
password.

Deleting an account removes it from Live TV and stops its channel sync. Its cached channels and any
lineup entries built from them are deleted with it, so a lineup entry that used the account as its
primary disappears from the playlist and the guide. Entries that used it as a backup lose that
backup only.
