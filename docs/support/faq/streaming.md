---
title: Streaming and Live TV questions
description: Streaming indexers, .strm files, usenet streaming, and getting channels into Jellyfin, Emby or Plex.
---

# Streaming and Live TV questions

## How does streaming work without a download client?

Two mechanisms, both configured without a client:

- **Streaming indexers** return a playable source instead of a torrent or NZB. Cinephage proxies the stream through its own endpoint and can write a `.strm` file into the library so a media server plays it as if it were a local file.
- **Usenet streaming** plays an NZB directly from your NNTP servers, using a seekable stream with segment caching, so playback starts before the whole file has arrived.

The Cinephage Network gateway supplies streaming sources out of the box; it is enabled by default under **Settings → Connections → Cinephage Network**. Turning it off leaves you with whatever indexers you added yourself.

Neither path needs a torrent client, which is why a streaming-only install is possible. The trade-off is that nothing is stored: a stream is fetched again when you play it, subject to the provider's cache.

## What is inside a `.strm` file, and can I share it?

A `.strm` file is a text file containing one URL - Cinephage's own stream endpoint for that title:

```text
http://cinephage.lan:3000/api/streaming/session/movie/603?api_key=<Media Streaming API key>
```

Jellyfin, Emby or Kodi open the file, read the URL, and play what the endpoint returns. The endpoint resolves the source at playback time, so the file stays valid as providers change.

The URL carries the **Media Streaming API key** in the query string. That is what authenticates playback, and it is why the file works in a player with no session of its own.

:::warning
Treat a `.strm` file as a credential. Anyone who can read it can play through your instance. Do not post one in a support thread without removing the `api_key` value, and rotate the key under **Settings → Instance → General** if one leaks.
:::

The key itself is generated on the same page as the main API key. Without it, Cinephage refuses to write `.strm` files at all and says so in the error: no key, no playback URL.

## Why will Jellyfin or Kodi not play the `.strm` file?

Work through these in order. Each one produces a different failure, and the first two account for most of them.

| Check | Symptom when wrong |
|---|---|
| **Cinephage server address** under **Settings → Connections → Cinephage Network** | The URL in the file points at a host the player cannot reach, or at `api.cinephage.net` instead of your server |
| Media Streaming API key exists and is current | 401 from the stream endpoint; the player reports a generic playback error |
| The media server can reach Cinephage on that host and port | Connection refused or timeout, often a container network issue |
| Root folder is writable and not read-only | The `.strm` was never written; the library item has no file |

The server address is the most specific of the three URLs involved. When Cinephage mints a link, it uses **Cinephage server address** first, then the **External URL** under **Settings → Instance → General**, then the forwarded host from your proxy, then the address the request arrived on. The field's hint says not to enter `api.cinephage.net` there, because that is the gateway, not your instance.

If you change the address, port or domain later, run the **Update .strm URLs** task under **System → Maintenance → Tasks**. It rewrites every file with the new base URL; until it runs, existing files still point at the old address.

:::note
`.strm` targets are probed for media info during scans, and probing is restricted to hosts Cinephage trusts - the streaming origin it stamps into files (and `PUBLIC_BASE_URL` that older files may carry), plus anything in `STRM_PROBE_ALLOWED_HOSTS`. A file pointing at an unrelated LAN host still plays, but its media info falls back to a synthetic value and the reprobe task reports a failure.
:::

## How does usenet streaming differ from torrent streaming?

A torrent goes to a download client and is imported when it finishes. Usenet can be read straight from your NNTP servers: the NZB's segments are fetched on demand and playback follows the file as they arrive.

| Aspect | Usenet streaming |
|---|---|
| Requires | NNTP servers under **Settings → Acquisition → NNTP Servers** |
| Seeking | Supported; the client fetches the segments it needs |
| Compressed releases | RAR-only releases are rejected; only an NZB that carries the media file itself can be streamed |
| Cache retention | Fixed at 48 hours; shown under **Settings → Library → File Management → Extraction Cache**, where the retention control is read-only and the page notes custom configuration is coming |

RAR-compressed releases cannot be played directly and are refused at grab time, so nothing is extracted for them. The extraction cache directory and its cleanup service still exist with the 48-hour retention, but in this build the streaming path's extracted-file lookup is a stub, so the Streaming settings page shows empty counts.

## Why are streaming releases skipped instead of grabbed?

Because no **Media Streaming API key** exists. Creating the `.strm` file requires the key, since the URL it writes has to authenticate on its own, so the streaming handler refuses every grab until one is generated - and logs it once per run rather than per release:

```text
Streaming API key not configured - skipping streaming releases. Generate API keys in Settings > System.
```

That is the same key a player uses. Generating it once under **Settings → Instance → General** fixes both halves: writing files and playing them. Regenerating it later invalidates every URL already written, which is what the **Update .strm URLs** task is for.

A second, quieter reason: the streaming indexer may be disabled, or the item may be assigned to a profile whose allowed protocols do not include streaming. The **Streamer** profile allows streaming only; the **Quality**, **Balanced**, **Compact** and **Anime** profiles do not include it at all, so a streaming release is rejected by those profiles even when it scores well.

## Why do streaming results rank below torrents?

They are not ranked against torrents by default - the built-in profiles keep the two apart. **Quality**, **Balanced**, **Compact** and **Anime** do not allow the streaming protocol at all, so a streaming release is rejected by them rather than scored lower, while **Streamer** allows streaming only. A custom profile that allows both scores a streaming release by the same format scores as any other release, with no built-in protocol preference; if a later torrent grab outscores the streamed file under that profile, it can replace it like any other upgrade.

## How do I get my channels into Jellyfin, Emby or Plex?

Three URLs, all on **Live TV → Channels** under **Export**:

| URL | For |
|---|---|
| M3U Playlist | Jellyfin and Emby; point the tuner at it |
| Plex Tuner Playlist | Plex, in **Live TV & DVR** as a tuner |
| XMLTV EPG Guide | Any of them, as the guide source |

The M3U URLs carry the Media Streaming API key, so a client that can fetch the URL can watch the channels. Add the XMLTV URL as the guide; without it the channels tune but show no programme data.

Plex does not read an M3U directly, which is why it gets its own address: Cinephage emulates an HDHomeRun tuner (`/discover.json`, `/lineup.json`, `/lineup_status.json`), and Plex discovers it as a network tuner with the shared guide.

## How do I organise the channel lineup?

The lineup is a curated list, not a passthrough of whatever the account provides. On **Live TV → Channels** you add channels or whole categories from an account, number them, and group them:

- **Categories** are yours: create them, give them a colour, reorder them, and drop channels in.
- **Numbers** are assigned per lineup item and are what the M3U and XMLTV output publish, so the order you set is the order the media server sees.
- **Backup sources** can be attached to a lineup item, so a channel that dies on one account falls through to another source with the same number.

Deleting a category offers to move its channels to uncategorised rather than deleting them, which is the safer of the two options when you are reorganising.

## Can Cinephage record Live TV?

Yes. Set a folder under **Live TV → Recordings**, then select **Record** or **Record every airing** on a programme in the guide. See [Recordings](/live-tv/recordings).

Plex, Jellyfin and Emby can record too, because they see the tuner or the playlist and its guide. Those recordings are theirs, and Cinephage is not involved after it hands over the stream. Both use a stream of your account, so avoid recording the same programme twice.

Recordings are files in a folder of their own, not library items. To have one in the library, move it into a root folder and match it like any other file.

## Why does a channel fail to play while others work?

Channel playback depends on the provider, and the failure is usually one of three things:

- **The portal session expired.** Stalker portals issue short-lived tokens. The accounts table shows each account's status, last sync and expiry; an account marked Error or Expired needs a re-sync from its row.
- **The provider changed URL shape.** Streams are resolved per account type, and a portal that switches between serving a direct URL and redirecting through its own player breaks resolution until the account is synced again.
- **The export URL is stale.** If you changed the server address, the playlist URL in your media server still points at the old one; regenerate it from the same Export panel.

A single channel failing is a provider-side problem, not an account problem: the lineup still lists it because the account's channel list is a cached snapshot. Re-sync the account to refresh the list, and if the channel disappears from the provider's own list, it is gone.

Where to go next: [Streaming integration](/integrations/streaming) for the cache and provider settings, and [Live TV exports](/live-tv/exports) for the exact URLs each player expects.
