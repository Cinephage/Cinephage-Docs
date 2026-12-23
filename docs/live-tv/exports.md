---
title: Exports
description: The M3U playlist, XMLTV guide and HDHomeRun tuner URLs Cinephage publishes, and how Plex, Jellyfin and Emby consume them.
---

# Exports

Cinephage does not play live TV. It publishes your lineup in three forms and lets a media server do
the playing:

| Export | Endpoint | Consumer |
|---|---|---|
| M3U playlist | `/api/livetv/playlist.m3u` | Jellyfin, Emby, Kodi, VLC, any M3U tuner |
| XMLTV guide | `/api/livetv/epg.xml` | Any media server with an XMLTV guide field |
| HDHomeRun tuner | `/discover.json`, `/lineup.json`, `/lineup_status.json` | Plex Live TV & DVR |

All three are on the **Export** menu on [Channels](/live-tv/channels), each as a read-only field with
a copy button.

## The URLs

The host is resolved from the first configured source below:

1. **Cinephage server address** under **Settings → System → Cinephage** (the library-streaming
   module). This is also what `.strm` playback uses.
2. **External URL** under **Settings → System → General**.
3. Trusted `X-Forwarded-Host` / `X-Forwarded-Proto` headers from a reverse proxy.
4. The address the page was loaded from.

A build-time base path (`BASE_PATH`) is carried into the URLs. Set an explicit address if you reach
Cinephage through a reverse proxy or something other than the address your media server uses.

The key is the signed-in administrator's **Media Streaming API Key**, listed under **Settings →
System → General**. If no keys exist yet, that page shows **Generate API Keys**, which creates both
the Main and Media Streaming keys. The streaming key has copy and **Regenerate** controls;
regenerating replaces the key immediately, so update every media server URL.

Without a streaming key the Export menu still opens, the tuner address is omitted, and the M3U and
XMLTV fields carry no `api_key`; the menu footer notes that a Media Streaming API Key is required to
use the exports.

```text
http://cinephage.lan:3000/api/livetv/playlist.m3u?api_key=XXXX
http://cinephage.lan:3000/api/livetv/epg.xml?api_key=XXXX
tuner:XXXX@cinephage.lan:3000
```

The tuner address is not a URL. Plex's manual tuner field takes
`user:password@host:port` for plain HTTP, which is why the form is `tuner:<key>@host:port`. Behind
HTTPS it is written as `https://tuner:<key>@host[:port]`. A configured base path and any non-default
port in the base URL are carried into the address.

### Playlist parameters

| Parameter | Effect |
|---|---|
| `api_key` | The streaming key. Required; it is also embedded in every channel URL inside the playlist. |
| `category` | Optional category id. Limits the playlist to one of your lineup categories. |

Each entry carries `tvg-id` (the channel's EPG ID, or its lineup id when none is set), `tvg-name`,
`tvg-chno`, `tvg-logo` and `group-title` from your category, and points at
`/api/livetv/stream/<lineup-id>.ts`.

### Guide parameters

| Parameter | Effect |
|---|---|
| `api_key` | The streaming key. Required. |
| `lang` | Optional display language tag (for example `en`, `fr`, `pt-BR`). Selects the stored XMLTV translation variant for programme titles and descriptions; when omitted, the first stored variant is emitted with its own language attribute. |
| `hours` | Lookahead in hours, 1–168, default 24. |

The guide covers the lineup only. Channel ids match the playlist's `tvg-id`, and each channel carries
its display name, a second numeric display name that Plex reads as the channel number without
changing the id, and its logo. Programmes carry
titles and descriptions plus, when the provider supplies them, category, credits, date, episode
numbers, previously-shown, premiere and new flags.

## What the stream URL does

Every playlist entry and every tuner entry points at the same proxy:

```text
/api/livetv/stream/<lineup-id>.ts
```

The `.ts` suffix exists so media servers detect MPEG-TS instead of guessing HLS. The proxy's default
mode fetches the provider's HLS stream, pulls segments in order and repipes them as one continuous
MPEG-TS stream - that is what a media server's M3U tuner expects, and it avoids the replay loop
Stalker portals produce when a single-use play token is reconnected.

Two modes exist for diagnostics:

| Request | Behaviour |
|---|---|
| `/api/livetv/stream/<id>.ts` | Default: HLS to continuous TS. |
| `/api/livetv/stream/<id>?format=hls` | Returns the provider's HLS playlist with segment URLs rewritten through Cinephage. For clients that refresh playlists themselves. |
| `/api/livetv/stream/<id>?format=ts` | Raw TS passthrough, no reconnection handling. Expect gaps on Stalker portals. |

If the primary feed does not open, Cinephage tries your backup sources and then other listings of the
same channel on its account. See [Channels](/live-tv/channels) for what that order means in practice.

## HDHomeRun emulation

Cinephage answers the three endpoints a Plex tuner discovers:

| Endpoint | Auth | Content |
|---|---|---|
| `/discover.json` | None | `FriendlyName` "Cinephage", `ModelNumber` "Cinephage-Tuner", `FirmwareName` "cinephage-hdhomerun", firmware version from the running build, a stable `DeviceID`, `BaseURL`, `LineupURL` and `TunerCount` |
| `/lineup_status.json` | None | `ScanInProgress` 0, `ScanPossible` 0, `Source` and `SourceList` `Cable` |
| `/lineup.json` | HTTP Basic, user `tuner`, password = streaming key | One entry per lineup channel: `GuideNumber`, `GuideName`, `URL` (the stream proxy URL with `api_key` embedded) |

`TunerCount` is the smallest **Simultaneous streams** value among your enabled accounts, defaulting to
2 when none reports one. Plex uses it to decide how many concurrent recordings it may schedule.

## Connecting a player

### Plex

1. **Settings → Live TV & DVR → Set Up Plex DVR**.
2. Choose **Add a device** and paste the tuner address (`tuner:<key>@host:port`) into the address
   field. Give the device a name.
3. Continue past the channel scan. Cinephage reports that a scan is not available and returns the
   lineup as it stands.
4. On the guide step, choose **Use an XMLTV guide** and paste the XMLTV URL.
5. Map the guide to the tuner and finish.

Plex keeps the number from the guide's numeric display-name alias, so channel order in Plex matches
your lineup numbers. If it does not, the guide has not been refreshed after a renumber - refresh
the guide in Plex.

### Jellyfin and Emby

Both take the same pair:

1. Add a tuner of type **M3U Tuner** and paste the playlist URL.
2. Add a guide provider of type **XMLTV** and paste the guide URL.

They read `tvg-id`, `tvg-chno`, `tvg-logo` and `group-title` from the playlist, so channel numbers,
logos and groups arrive as you set them in [Channels](/live-tv/channels).

### Anything else

VLC, Kodi and most IPTV clients accept the playlist URL directly. They will not use the guide unless
the client supports an XMLTV URL alongside it.

## Security

The streaming key is in the URL, in plain text, in every file that consumes these endpoints. Anyone
holding it can stream anything from your accounts and probe the stream proxy. Treat the playlist URL
as a password:

- Do not post it in an issue or a chat.
- If it leaks, regenerate the Media Streaming API Key under **Settings → System → General** and update
  the URLs in your media server. The old key stops working immediately.
- The key is scoped to Live TV and media streaming endpoints; it cannot call settings, user or
  library-management APIs.

A `.m3u` file downloaded and passed around carries the key inside each channel URL, not only at the
top of the file. Copy the URL rather than the file where you can.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| 401 from the playlist or guide | Missing, wrong or rotated `api_key`. |
| Export menu has no tuner address | No Media Streaming API Key yet; create one under **Settings → System → General**. |
| Playlist downloads but is empty | The lineup is empty - the playlist is generated from lineup rows, not from accounts. |
| Playlist lists channels, every one fails | The account's stream URLs are dead or the account is disabled. Test the account. |
| A channel plays a different station | The primary feed failed and a same-account fallback resolved, or a backup is misconfigured. Check the edit dialog's backup order. |
| Tuner found by Plex, no channels | `/lineup.json` returned 401: the tuner address has the wrong key. |
| Guide loads, Plex shows no data | The XMLTV URL was not refreshed in Plex after a lineup change. |
| Channels in the guide are offset by one | Stale `tvg-id` values after a provider reshuffle. Re-check the EPG ID in [EPG](/live-tv/epg). |
