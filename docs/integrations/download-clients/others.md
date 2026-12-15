---
title: Other clients
description: Debrid providers, aria2, slskd and Soulseek — the clients that do not download to a local disk folder.
---

# Other clients

The clients on this page are the ones that break the pattern the other pages assume. Debrid
providers fetch on someone else's hardware. aria2 downloads to a directory but knows nothing about
categories. slskd does not speak BitTorrent or NNTP at all.

## Debrid providers

| Provider | Endpoint |
|---|---|
| Real-Debrid | `api.real-debrid.com` |
| TorBox | `api.torbox.app` |
| Debrid-Link | `debrid-link.com` |
| AllDebrid | `api.alldebrid.com` |
| Premiumize | `www.premiumize.me` |

A debrid client has no host, port or username to fill in. Add one at **Settings → Integrations →
Download Clients → Add Download Client**, pick the provider, and paste an **API token** from that
provider's account or API settings page. Everything else is Cinephage's problem.

### How a debrid grab works

1. Cinephage submits the release to the provider by magnet or info hash.
2. The provider downloads it on its own servers, from its own IP, with its own cache.
3. Cinephage polls until the provider reports the torrent ready.
4. For each wanted file, Cinephage asks for a fresh download link, streams it into the root folder,
   and names it according to your naming scheme.
5. If **Remove from provider after import** is on, the provider's copy is deleted.

Nothing is left seeding, and no local download directory is involved: the finished file appears
directly where the library expects it. That also means path mapping does not apply — there is no
client-side path to map.

### Fields

| Field | What it does |
|---|---|
| **Name** | Display name; defaults to the provider's |
| **API token** | The only credential. Blank on edit keeps the stored token |
| **Provider Priority** | Shown when you have two or more debrid clients: lower values are tried first |
| **Movies**, **TV Shows** | Restrict which content types this provider may be used for |
| **Enabled** | Switch the provider off without deleting it |
| **Remove from provider after import** | Delete the provider's copy once the file is in the library. Off by default |

**Provider Priority** exists because debrid providers are not interchangeable: one may be cheap for
movies and slow for TV, or have a monthly cap. Two providers with different content-type limits lets
you route films to one and series to the other, and the priority decides the order when both are
allowed.

### What debrid cannot do

- **No categories.** A provider has no concept of one, so the category fields are not shown.
- **No seeding.** There is nothing local to seed, and the provider's own copy is deleted after
  import if you asked for that.
- **No Usenet.** These integrations submit torrents.
- **No music.** Content types are Movies and TV only.

A failed debrid grab usually means the provider could not fetch the torrent: no cached copy and no
peers, a DMCA takedown, or an account limit. The provider's message is passed through rather than
rewritten, so it names the reason.

## aria2

aria2 is a multi-protocol download utility with a JSON-RPC interface. Cinephage uses it for
BitTorrent only.

| Field | Value |
|---|---|
| **Host** | Hostname or IP |
| **Port** | `6800` by default |
| **Username** | Leave empty |
| **Password** | The `rpc-secret` from aria2's configuration |
| **Use SSL** | On if the RPC endpoint is behind HTTPS |

:::warning
Put the RPC secret in **Password** and leave **Username** empty. Cinephage sends the secret as a
`token:` parameter only when no username is set; filling in a username switches the request to HTTP
basic auth instead and the secret is never sent, which shows up as `Aria2 authentication failed:
Invalid credentials or RPC secret`.
:::

What it does and does not support:

| Capability | aria2 |
|---|---|
| Categories | No, and the category fields are not shown |
| Priority | No |
| Seed ratio at add time | Yes, as `seed-ratio` |
| Seed time at add time | Yes, as `seed-time` |
| Pause a download | Yes |
| Report swarm health | No, only transfer speeds |

The default save path is aria2's global `dir` option, read back during the connection test. Point
**Client Path** at that directory. Because there are no categories, everything lands in one place —
fine for a single-purpose client, unhelpful if you wanted movies and TV separated.

The connection test reports the aria2 version, `JSON-RPC 2.0` as the API version, the global `dir`,
and an empty category list. An empty list is correct, not a failure.

## slskd and Soulseek

slskd is a Soulseek client with an HTTP API. Soulseek is peer-to-peer and built for music: there is
no torrent, no NZB, and no swarm — a download is a list of files taken from one named user.

| Field | Value |
|---|---|
| **Host** | Hostname or IP |
| **Port** | `5030` by default |
| **API Key** | Created in slskd under **System → API Keys**, with the `readwrite` role |
| **Use SSL** | On if slskd is served over HTTPS |
| **Client Path** | slskd's downloads directory, as slskd sees it |
| **Local Path** | The same directory as Cinephage sees it |

**Client Path** is not optional here. slskd does not report its downloads directory over the API
that Cinephage uses, so Cinephage takes it from the client entry. Without it, completed files cannot
be located and the client says so: `slskd needs the remote downloads path on this client to import
completed files`.

How a Soulseek download differs:

- The unit of work is a batch: every file of an album from one peer, with one id that survives
  listing.
- The destination folder under slskd's downloads directory becomes the category, and slskd creates
  it on the first transfer.
- There is no priority, no seeding and no resume. Cinephage refuses a resume request outright
  because slskd transfers cannot be resumed.
- A batch queued behind a peer moves as fast as that stranger allows. After 15 minutes with no
  movement the download is reported as stalled, so the stalled timeouts can act on it instead of
  waiting forever.

The connection test reads slskd's application info and fails when slskd is running but not logged in
to Soulseek — a state where it accepts requests and never fills them, which is exactly the failure
worth naming at configuration time.

Music grabs that go through Soulseek use this client and its destination folder rather than a
category. Torrent and Usenet music grabs need a music category, configured per media kind on the
client row — see [Download clients](/integrations/download-clients).

## Direct NNTP servers

**Settings → Integrations → NNTP Servers** is not a download client, but it looks like one in the
add dialog: it takes a host, port, username, password and connection count (port 563 with SSL by
default). It exists so Cinephage can read an NZB straight from Usenet for streaming, without a
downloader in the middle.

You do not need it for ordinary downloads. It is covered with the rest of streaming on
[Streaming](/integrations/streaming).

## Choosing between them

| You want | Use |
|---|---|
| Movies and TV without seeding or disk churn | A debrid provider |
| A single client for everything, including packs | qBittorrent or Transmission |
| Music from Soulseek | slskd |
| A tiny client on a low-power box | aria2, or NZBGet for Usenet |
| Playback without downloading anything | [Streaming](/integrations/streaming), no client at all |
