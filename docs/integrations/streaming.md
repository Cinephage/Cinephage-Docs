---
title: Streaming
description: "Play without a full download: Cinephage Streaming, direct NZB streaming over NNTP, and .strm files for Jellyfin, Emby, and Kodi."
---

# Streaming

Cinephage has three ways to watch something without keeping a finished download on disk. They solve different problems and can be used together.

| Mode | Source | Disk use | Needs |
|---|---|---|---|
| Cinephage Streaming | Hosted gateway, chosen per title | None | Cinephage Network enabled and the install registered |
| NZB streaming | Your usenet provider over NNTP | Database segment cache (`nzb_segment_cache`) | At least one NNTP server |
| `.strm` files | Points a media server at Cinephage | A few hundred bytes per title | A media server library and a streaming API key |

All three end at the same place: a media server plays a URL that Cinephage serves, and Cinephage resolves that URL to a real source.

## Cinephage Streaming

Cinephage Streaming is a hosted service. Cinephage asks the gateway what sources exist for a TMDB id and gets back a list - HLS, DASH, or a direct container - with headers and subtitle tracks. Nothing is stored locally and no download client is involved.

### Enable and register

1. Open **Settings → Connections → Cinephage Network** and enable **Cinephage Network**.
2. Register the install: enter a contact email and select **Register this install**. The gateway returns an install key, shown once.
3. Enable the **library-streaming** module.
4. Set **Cinephage server address** and **Use HTTPS** so generated `.strm` URLs point at your instance, not at the gateway.

The install key is per installation: separately rate-limited and revocable. Rotating it invalidates the old key immediately. Revoking it cuts streaming off until the install registers again.

:::warning
The gateway only accepts the newest release pair, so Cinephage reports its version and commit with every request and can auto-sync that identity to the latest published release. A build that falls too far behind is rejected with an authentication-style error even though the key is valid. Update the app, or set the version and commit overrides on the same page if you run a custom build.
:::

### How playback resolves

1. A `.strm` file or a player requests `/api/streaming/session/movie/{tmdbId}` (or `/tv/{tmdbId}/{season}/{episode}`).
2. Cinephage looks up sources for that id, sorts them by your audio-language preference, and creates a playback session with an opaque token.
3. The response is the source itself: an HLS playlist, a DASH manifest, or a direct stream. There is no `.m3u8` suffix in the URL, deliberately - Jellyfin refuses to direct-play any HTTP path containing `.m3u`, so an extension-less URL lets the real format through with its own `Content-Type`.
4. Segments, keys, and subtitles are fetched through `/api/streaming/session/{token}/…`, so the player only ever talks to Cinephage.

Sessions rewrite playlists and DASH manifests to point back at Cinephage. That is what makes an upstream that requires a `Referer` or a cookie work in a player that cannot send one: the headers live on the session, not in the URL.

Other properties worth knowing:

- Range requests are forwarded, so seeking works on direct containers.
- Subtitles from the source are exposed as session tracks, converted to WebVTT when the source is SRT.
- SSRF protection resolves and validates every upstream URL; provider error sentinels and relative URLs are rejected rather than proxied.
- Provider response headers are filtered: hop-by-hop headers and `Set-Cookie` never reach the player.

Sessions are cached and reused for a short window. Two concurrent launches for the same episode share one lookup instead of producing two sessions.

## NZB streaming over NNTP

Usenet releases usually arrive as an NZB: a list of articles on a provider. Cinephage can stream the media file inside directly, fetching only the segments a player asks for.

### Add NNTP servers

**Settings → Acquisition → NNTP Servers → Add Usenet Server**.

| Field | Notes |
|---|---|
| **Host**, **Port**, **Use SSL** | From your usenet provider |
| **Username**, **Password** | Account credentials, encrypted at rest |
| **Max Connections** | Usually 10–50; check your provider's limit |
| **Priority** | Lower is used first; the rest act as failover |

Several servers can be configured. Connections are pooled and taken from the highest-priority server that has capacity, so a backup provider is used when the primary is saturated or failing. **Test connection** checks the server greeting and, when credentials are given, authenticates the account; it does not fetch an article.

### Mounts

Selecting a usenet release for streaming creates a mount rather than a download. The mount records the parsed NZB: file list, sizes, segment boundaries, and whether the content is directly playable.

| Status | Meaning |
|---|---|
| `pending` | Mount created, nothing parsed yet |
| `parsing` | NZB being read and segments mapped |
| `ready` | Playable; segments fetched on demand |
| `downloading` | Reserved for a compressed release being fetched; unused in this build |
| `error` | Parsing or streamability check failed |
| `expired` | Past its expiry and no longer served |

The NZB parse is cached for an hour, so repeated plays of the same release do not re-parse.

### Seekable playback

The player requests `/api/streaming/usenet/{mountId}/{fileIndex}`. Cinephage answers with a seekable stream:

- Byte ranges are translated into article segments and fetched over NNTP.
- An adaptive prefetcher detects sequential versus random access and widens or narrows the read-ahead window accordingly, cancelling prefetches that a seek made irrelevant.
- The first segment (the MKV header) and the last few segments (the cue index) are prefetched and stored in `nzb_segment_cache`, so a player can read the index and start playback without waiting for a linear fetch. This cache survives restarts.
- Idle streams are cleaned up two minutes after the last read; mounts expire on their own schedule.

### Compressed releases

Only an NZB that carries the media file itself can be streamed. RAR-only releases are rejected at
streamability check time: they are not extracted, and playback fails with
`RAR-compressed releases cannot be streamed. Use a download client instead.` The mount row is still
created, and its streamability check reports `canStream: false` with archive type `rar`.

There is no extraction pipeline in this build. Archives are not unpacked and password-protected
releases are not opened; choose a release whose payload is the media file, or use a download client
for compressed posts.

**Settings → Library → File Management → Extraction Cache** still shows the extraction-cache page - cached file count,
size, expired entries, and **Clean Expired Files** - but with extraction disabled the counts stay
empty. The page copy still describes extraction in its "How Extraction Works" steps; the behaviour
above is what the app actually does. The retention selector is fixed at the 48-hour default in this
release; custom retention is not configurable.

The generation of `.strm` URLs needs a streaming API key, described below; usenet and hosted streaming share it.

## `.strm` files

A `.strm` file is a text file containing a single URL. Jellyfin, Emby, and Kodi all understand the format: the library entry looks like a normal movie or episode, and playback opens the URL.

Cinephage writes one when it grabs a streaming release, whether hosted or usenet. The content is short:

```text
http://192.168.1.10:3000/api/streaming/session/movie/949?api_key=cph_xxxxxxxx
```

For an episode:

```text
http://192.168.1.10:3000/api/streaming/session/tv/1399/1/1?api_key=cph_xxxxxxxx
```

For usenet:

```text
http://192.168.1.10:3000/api/streaming/usenet/3f2a.../0?api_key=cph_xxxxxxxx
```

### The streaming API key

The key in the URL is a media streaming API key, generated with **Generate API Keys** under **Settings → Instance → General** for the owner account. It is what lets a media server fetch a stream without a browser session. Without it, grabs that would produce a `.strm` are skipped with an explicit error: `Streaming API key not configured`.

Treat the key as a secret. Anyone who can read a `.strm` file can play anything the key can reach.

### What the media server needs

- The `.strm` files must live inside a library the server scans. Cinephage writes them at the normal movie or episode path, so an existing library picks them up on its next scan.
- The server must be able to reach the Cinephage address in the URL. If Cinephage is on another host or container, set **Cinephage server address** (`host:port`) and **Use HTTPS** under **Settings → Connections → Cinephage Network** - that value builds every generated URL.
- Probing a `.strm` URL that resolves to a private address is blocked unless the host is allowed. The configured streaming origin is trusted automatically; list anything else in `STRM_PROBE_ALLOWED_HOSTS`.
- Jellyfin direct-plays the extension-less URL. Do not rewrite it to end in `.m3u8`.

### Keeping URLs current

Two scheduled tasks exist for `.strm` maintenance:

| Task | Use |
|---|---|
| **Update .strm URLs** | Rewrites every generated `.strm` after the server address, port, or domain changes |
| **Reprobe .strm Media Info** | Re-reads media info for `.strm` entries, excluding Streamer-profile files |

Run **Update .strm URLs** after changing the external address. Without it, every existing `.strm` still points at the old host and playback fails until each item is re-grabbed.

## Choosing between them

- Use **hosted streaming** when you want playback with no download client and no usenet account. It depends on the gateway being reachable and the install being registered.
- Use **NZB streaming** when you already pay for usenet and want control over the source. It needs NNTP servers and cannot play RAR-compressed releases.
- Use **`.strm`** for any of the above - it is the delivery mechanism to the media server, not a separate source.

All three need a media server to be useful in practice. Cinephage is not a player: the `.strm` path is what makes a stream appear in Jellyfin, Emby, or Kodi, and that is the delivery step for every mode above.

## Troubleshooting

| Symptom | Check |
|---|---|
| `.strm` exists, playback says file not found | The media server cannot reach the address in the URL; check `Cinephage server address` |
| Playback fails after changing hostname | Run **Update .strm URLs** |
| `Streaming API key not configured` on grab | Generate a streaming API key under **Settings → Instance → General** |
| Hosted lookup returns no sources | Cinephage Network disabled, install not registered, or the release is not carried by the gateway |
| Gateway rejects requests with an auth error | Build is behind the newest release; update, or set version/commit overrides |
| Usenet playback starts, then stalls | Provider connection cap reached; raise **Max Connections** or add a second server |
| Compressed release never becomes ready | RAR-compressed releases are not supported for streaming; pick a release whose payload is the media file, or use a download client |
| Seeking takes seconds | Normal for direct NNTP reads beyond the prefetch window; check that the segment cache is being populated |

## Related

- [Download clients](/integrations/download-clients) for the non-streaming path
- [Media servers](/integrations/media-servers) for library notifications
- [Streaming FAQ](/support/faq/streaming) for the common questions
