---
title: Live TV
description: Connect IPTV accounts, build a numbered channel lineup, match EPG data, and export it as M3U, XMLTV or an HDHomeRun tuner.
---

# Live TV

Live TV connects IPTV sources you already have access to and turns them into one channel lineup your
media server can consume. It is the only part of Cinephage that works on streams instead of files:
nothing here is imported, renamed or stored in a library.

The module has five moving parts, and each has its own page:

| Part | What it holds | Page |
|---|---|---|
| Accounts | Provider credentials, channel sync, stream limits | [Accounts](/live-tv/accounts) |
| Channels | The numbered lineup you curate, with names, numbers, categories, logos and backups | [Channels](/live-tv/channels) |
| EPG | Guide data pulled from providers and XMLTV, matched to your channels | [EPG](/live-tv/epg) |
| Recordings | Programmes to record, and the files that were recorded | [Recordings](/live-tv/recordings) |
| Exports | M3U and XMLTV URLs, and the HDHomeRun tuner address for Plex | [Exports](/live-tv/exports) |

## What Live TV does

1. An account syncs its channel list from a provider. Every channel arrives as a cached row, keyed by
   the provider's own channel id, and stays there whether or not you use it.
2. You add the channels you want to your lineup. Each gets a channel number Cinephage owns, so a
   provider renumbering its list later does not move your channels.
3. Guide data is synced on a schedule and attached to lineup channels: a channel reads its own
   cached provider channel's guide, an explicit EPG source override, or a source auto-attached by
   channel name.
4. Cinephage publishes the lineup as an M3U playlist, an XMLTV guide and an
   HDHomeRun tuner address. Your media server tunes a channel by requesting
   `/api/livetv/stream/<lineup-id>.ts`, and Cinephage resolves the provider stream, converts it to a
   continuous MPEG-TS byte stream and proxies it.

That last step is why a provider's HLS playlist works in a media server that only speaks MPEG-TS:
the media server never sees the provider.

## The four screens

Live TV sits in the sidebar as a group with four entries, all administrator-only:

- **Channels** (`/livetv/channels`) is the lineup itself: order, numbers, categories, exports.
- **EPG** (`/livetv/epg`) has three tabs - Status, Coverage and Guide.
- **Recordings** (`/livetv/recordings`) lists what will be, is being and was recorded.
- **Accounts** (`/livetv/accounts`) is where providers are added, tested and synced.

:::note
Viewer accounts do not see the Live TV group. The section is guarded on the server, so navigating to
the URL directly returns an authorisation error rather than a partial page.
:::

## Provider types

Five provider types are implemented. They share one account table and one channel cache, so mixing
them in a single lineup is normal.

| Type | Credentials | Guide data | Archive flag | Notes |
|---|---|---|---|---|
| Stalker Portal | Portal URL and MAC address | From the portal | Yes | MAG/Ministra portals. Cinephage generates the serial number and device id. |
| XStream Codes | Server URL, username, password | From the server, or an XMLTV URL you supply | Yes | The `player_api.php` protocol used by most panel providers. |
| M3U Playlist | A playlist URL or an uploaded file | An XMLTV URL, or one declared in the playlist header | No | Static URLs; no authentication step. |
| Cinephage IPTV | None | None (not implemented yet) | No | Free channels from the Cinephage network, selected by country. |
| Cinephage Live | None | From the Cinephage Live schedule | No | Live sports and events from the Cinephage network. |

Archive is a provider capability, not a Cinephage feature: the provider picker carries the Archive
badge for Stalker and XStream, Stalker channel details show the portal's archive flag and duration,
and no catch-up playback is wired up. Streams are live only.

## Requirements

- An IPTV source of your own - a portal login, an Xtream account, or an M3U/XMLTV pair. Cinephage
  ships no channels apart from the two Cinephage network providers.
- A media server to watch on: Plex, Jellyfin, Emby, or any player that accepts an M3U playlist. There
  is no player inside Cinephage.
- The **Media Streaming API Key** from **Settings → System → General**, because the export URLs are
  built with it. If no keys exist yet, that page offers a **Generate API Keys** button that creates
  the Main and Media Streaming keys.

## What Live TV is not

- **Not a VOD client.** Portal and Xtream catalogues also carry films and series; Cinephage syncs the
  live stream list only.
- **Not a player.** The Channels screen shows what is on now and next; it does not play video.
- **Not a timeshift buffer.** Cinephage [records](/live-tv/recordings) what you plan, but a live channel cannot be
  paused or rewound. Plex's own DVR can also schedule recordings against the tuner; those files land in Plex.
- **Not a channel merger.** Two accounts carrying the same channel produce two channel rows. You pick
  one for the lineup and can attach the other as a backup feed, which is covered in
  [Channels](/live-tv/channels).
- **Not a library.** Nothing in Live TV appears in Discover, the calendar or Activity.

## What survives a resync

A channel sync updates the cached channel rows - name, provider number, logo, provider category - and
nothing else. What you set on the lineup stays: the channel number, the custom name, the custom logo,
your category, the EPG ID and any backup feeds. The lineup is keyed to the cached channel, not to the
provider's current numbering, so a portal reshuffle rearranges the source list without moving your
channels.

The exception is a channel the provider stops listing: the sync deletes it, and the lineup entry goes
with it. Guide data is stored per account and per provider channel id, so it is refreshed on the same
cycle rather than preserved.

## Where the settings live

Live TV has no settings page of its own. The knobs are where the thing they affect is:

| Setting | Location |
|---|---|
| Provider credentials, EPG URL, stream limit, enabled | **Accounts**, per account |
| Channel number, name, logo, category, EPG ID, backups | **Channels**, per lineup row |
| Guide refresh interval and retention | **EPG → Status → EPG Settings** |
| Recording folder, minutes before and after | **Recordings → Recording settings** |
| Export base address | **Settings → System → Cinephage** (Cinephage server address), then **External URL** under **Settings → System → General**, then trusted proxy headers, then the request host |
| Media Streaming API Key (what the export URLs carry) | **Settings → System → General** |

## Common setups

- **One paid portal.** One Stalker or XStream account, everything from it. Backup feeds are optional,
  and the provider's own guide is usually enough.
- **A primary and a spare.** Two accounts carrying the same stations. Add channels from the primary
  and attach the spare's feed as a backup on the ones that matter, so a dead provider does not take
  the lineup with it.
- **Free channels only.** A Cinephage IPTV account with one or more countries selected, plus Cinephage
  Live for events. No credentials, guide data only for Cinephage Live's schedule (Cinephage IPTV
  returns none yet), and the lineup is smaller than a paid portal's.

## Where to start

1. [Add an account](/live-tv/accounts) and sync its channels.
2. [Build the lineup](/live-tv/channels) - add channels, number them, group them.
3. [Match the guide](/live-tv/epg) and check the Coverage tab for channels without data.
4. [Export](/live-tv/exports) to your media server and confirm a channel tunes.

A channel that tunes but shows the wrong programme is an EPG matching problem, not a stream problem.
A channel that plays a different station than you selected is a failover: either a backup source is
pointing at the wrong feed, or the same-account fallback resolved. See [Channels](/live-tv/channels).
