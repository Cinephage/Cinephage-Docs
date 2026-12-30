---
title: General questions
description: What Cinephage is, what it replaces, how it is licensed, and how accounts and roles work.
---

# General questions

## What is Cinephage?

A self-hosted app that manages movies, TV shows, music and Live TV from one database and one interface. It watches the titles you monitor, searches the indexers you configure, sends releases to a download client, imports what comes back into a folder structure your media server understands, and scores releases so that an upgrade is an upgrade.

It is a SvelteKit application on SQLite. One Node process serves the UI, the API, the background workers and the stream proxy, which is why indexers, download clients and quality profiles are configured once rather than per tool.

## What does it replace?

Cinephage covers the ground of several apps that normally have to be kept in sync:

| Normally | In Cinephage |
|---|---|
| Radarr, Sonarr | Movie and TV libraries with monitoring, calendar, quality profiles and automatic import |
| Lidarr-style music management | Monitored artists, album tracklists, missing-album search |
| Prowlarr | Indexer management with Cardigann-compatible definitions |
| Bazarr | Subtitle search and download across providers, plus extraction of embedded tracks |
| Seerr/Overseerr-style requests | Discover catalogue and a request queue an admin approves or declines |
| Live TV tooling | Portal and playlist accounts, a numbered channel lineup, EPG, M3U/XMLTV export, HDHomeRun emulation for Plex |

If your current stack works, there is no reason to move it. Cinephage exists for setups where keeping those apps in agreement is the part that keeps breaking.

## Is Cinephage free?

Yes. It is released under the GNU GPLv3. There is no paid tier and no licence key for the app itself.

Two things sit outside that: the Cinephage Network gateway (see below), which is a hosted service the app talks to for streaming and Live TV, and any indexer, debrid or IPTV subscription you bring. Those are third-party services with their own terms.

## Does Cinephage host or distribute media?

No. It is a management tool: it searches sources you configured and moves files between directories you own. All content comes from external sources. Live TV and IPTV depend entirely on third-party services.

That has a practical consequence for support: if a title cannot be found, the answer is in your indexers, not in the app.

## Do I need a download client?

No. There are two paths that do not involve one:

- **Streaming indexers.** Cinephage can play a release directly and write a `.strm` file that points at its own stream endpoint, so Jellyfin, Emby or Kodi play it without a download. See [Streaming](/support/faq/streaming).
- **Usenet streaming.** With NNTP servers configured, an NZB can be played as a seekable stream with segment caching, starting before the whole file has arrived.

For a conventional setup you still want a client - qBittorrent, Transmission, Deluge, rTorrent, aria2, SABnzbd, NZBGet, a debrid service, or slskd for Soulseek. The setup wizard does not require one; the Streaming profile exists precisely so a library can run without any.

## Can I keep using tools that expect a Radarr or Sonarr API?

Partly, and on purpose. Cinephage ships a Radarr- and Sonarr-compatible surface under `/api/radarr/api/v3` and `/api/sonarr/api/v3`, off by default and enabled with a toggle under **Settings → System → General**.

:::warning
That layer exists so an external tool can talk to Cinephage, not so Cinephage can be a drop-in arr replacement. What works [with Seerr](/system/migration#what-works-with-seerr) is listed and tested, and a failure there is a bug. Everything else is best-effort: when an arr client's expectations conflict with Cinephage behaviour, Cinephage wins. Endpoints return 404 when the toggle is off.
:::

## How many people can use one instance?

As many as you create accounts for. Every account holds one of two roles:

| Role | Can do |
|---|---|
| `admin` | Everything: settings, integrations, users, library edits, approvals |
| `user` | Browse the shared library read-only, search Discover, file requests, manage their own profile and calendar feed |

There is no public sign-up. The first account created by the setup wizard is the admin, and after that only an admin can create accounts under **Settings → Users**. Accounts can also be imported from a media server's user list - imported accounts get a one-time password to hand out, unless Plex sign-in is enabled for that server, in which case imported Plex accounts sign in with Plex and no password is generated. Sign-in through OpenID Connect, Plex, Jellyfin (Quick Connect) or Emby links an existing account; Plex and OIDC can create an account on first sign-in when their new-user option is enabled under **Settings → Users**.

:::note
`user` accounts are read-only against the library, but requesting is separate: an admin can disable requesting or give a per-account quota under **Settings → System → Requests** and on the account page.
:::

## What is the Cinephage Network, and do I need it?

The Cinephage Network is the hosted gateway the app uses for streaming playback and Live TV. It is enabled by default and needs no configuration to work; it is what makes "stream without a download client" possible on a fresh install, because the gateway supplies the sources.

You can turn it off under **Settings → System → Cinephage** and run entirely on your own indexers and clients. What you lose is streaming without a source of your own.

The gateway is moving to per-install keys. An install registers once and receives a key that is rate-limited and revocable per install; an install with no registered key loses streaming and Live TV once the gateway enforces it. Registration is a button on the same page, and the key is shown once - store it.

## Which media types are there, and where does the metadata come from?

Four sections, three metadata sources.

| Media | Metadata | Notes |
|---|---|---|
| Movies | TMDB | Release dates come from TMDB release events (digital, physical, TV), not the theatrical date |
| TV | TMDB, plus TheTVDB if you add a key | TheTVDB supplies broadcast air times; without it episodes have a date but no time |
| Music | MusicBrainz | Artist and album data; album release dates drive the music calendar |
| Live TV | Your portal or playlist, plus an EPG source | Nothing is fetched from a metadata provider |

The TMDB key is the only required one. It is set under **Settings → System → Metadata Providers**, and until it exists Discover, library search and most of the catalogue are unavailable.

When you add a TheTVDB key later, the daily **Broadcast Times** task fetches air times and days for the series that are missing them, up to 200 series per run. Run it by hand from **Settings → Monitoring → Tasks** if you do not want to wait.

## How do requests work?

A request is a title someone asked for, sitting in a queue until an admin acts on it.

1. A user finds a title in **Discover** and presses **Request**.
2. The request appears under **Requests** with the status **Pending**.
3. An admin approves or declines it. Declining requires a reason, which the requester sees as a notification.
4. An approved request becomes a monitored library item, and the normal monitoring tasks take it from there.

Quotas and auto-approval are per account: under **Settings → System → Requests** you set the global policy, and on the account page you can override the quota or auto-approve for one person. Disabling requesting for an account blocks new requests without touching its access to the library.

## Does it integrate with Jellyfin, Plex or Emby?

Yes, for two things: library update notifications and sign-in. Playback of `.strm` files also goes through a media server, but it needs no integration.

Under **Settings → Integrations → Media Servers** you add a server with its URL and API key. Cinephage then tells that server which paths changed when something is imported, renamed or deleted, so the media server picks the change up without a full rescan. If the server sees different paths than Cinephage does - a different container mount, another machine - add a path mapping there: the local path Cinephage writes, and the path the server sees.

The same page can enable **Sign in with Plex**, **Sign in with Jellyfin** (Quick Connect) or **Sign in with Emby** on the login page for that server. Whether an unknown Plex user gets a Cinephage account on first sign-in is set separately under **Settings → Users**; Jellyfin and Emby sign-in require an account that is already linked or imported.

Playback is separate: a `.strm` file holds a URL and nothing else, so a media server plays it whether or not it is integrated for notifications. See [Streaming](/support/faq/streaming).

## What does the app send out?

Four kinds of traffic leave the box, from features you configure or agreed to:

- Metadata requests to TMDB (and MusicBrainz for music), which carry the search terms and IDs being resolved.
- Indexer and download client requests, straight to the hosts you added.
- Gateway requests when the Cinephage Network is enabled, which include the version, commit and install key so the gateway can attribute and rate-limit the install.
- The weekly [telemetry report](#what-does-telemetry-send), only if an administrator turned it on.

There is no other analytics. The bug report page builds a report on demand from your own logs; nothing is uploaded until you paste it into an issue.

## What does telemetry send?

Telemetry tells the project roughly how many people run Cinephage, on which versions and on what kind of machine. It is off until an administrator turns it on under **Settings → General → Telemetry**. Leaving it off changes nothing else in the app.

When it is on, the app sends one report a week to `api.cinephage.net`:

| Part | Contents | Can be left out |
|---|---|---|
| Report | Format version and a random ID for this report, so that a retry is not counted twice | No |
| This install | App version (`dev` for anything but a release), install type, platform and architecture, age as a range such as `1-6m`, and the installation ID | No |
| System | Operating system and version, kernel, CPU model and cores, memory, graphics cards and whether they can convert video | Yes |
| Runtime | Node, ffmpeg and database schema versions | Yes |
| Playback | Transcoding, hardware decode, tone mapping and adaptive bitrate settings | Yes |
| Services and features | Whether the Cinephage Network, an indexer and music are in use, and the kinds of download clients, media servers, subtitle providers, notifications and live TV sources, such as `qbittorrent` or `jellyfin` | Yes |

The **installation ID** is a random value created the first time Cinephage starts. It is not derived from your machine or account, and it is not the install ID used to register with the Cinephage Network. It stays the same, so reports from one install can be linked to each other. It stays on your server while telemetry is off.

The report holds no titles, library sizes, user accounts, watch history, paths, service names, addresses or credentials. As with any web request, your IP address reaches the server; it is not stored with the report.

The Telemetry section shows the values the next report would contain, the exact message, and the date of the last one. Untick a row to leave it out: the report then only says that the row was omitted. Turning telemetry off stops all reports.

Where to go next: [Installation questions](/support/faq/installation) for the container and update side, and [Users and auth](/system/users-and-auth) for the account model in detail.
