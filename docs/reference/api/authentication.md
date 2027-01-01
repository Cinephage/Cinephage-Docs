---
title: API authentication
description: How Cinephage authenticates requests - session cookies, main, Radarr/Sonarr/Prowlarr and streaming API keys, and the install key.
---

# API authentication

Every request is authenticated by a session cookie from the login form, a user API key (main,
Radarr/Sonarr, streaming or calendar), or - outbound only - an install key. Session cookies and main API keys are
interchangeable for most of the API; the scoped keys are not, and the install key is not a
request credential at all: it only authenticates this install to the hosted Cinephage gateway.

Authentication is Better Auth running in-process, mounted at `/api/auth`. Its tables live in the
same SQLite file as the rest of the app, and every request revalidates against the database - the
cookie cache is deliberately off so a sign-out, a password reset or a ban takes effect on the
next request rather than after a timeout.

## Session cookies

The login form calls `POST /api/auth/sign-in/username` with a username and password. On success
the response sets:

| Property | Value |
|---|---|
| Cookie name | `cinephage.session_token` |
| Lifetime | 7 days |
| Refresh | Session expiry is extended on use, at most once a day |
| HttpOnly | Yes |
| SameSite | Lax |
| Secure | Yes only when the configured base URL is HTTPS and the request did not arrive as plain HTTP from a private address |
| Prefix | Never `__Secure-`; the prefix is applied per response, not to the name |

That last row is the interesting one. A reverse proxy terminating TLS in front of a plain-HTTP app,
reached over the LAN, would otherwise hand a browser a `Secure` cookie the browser silently drops,
or a `__Secure-` prefixed name the server never looks for. Cinephage sets the attribute per
response from the request's real scheme, so both cases work.

Sessions are managed from the UI: **Profile → Devices** lists the devices of your own account and can
sign each one out. A password reset revokes every other session for that account.

## User API keys

API keys are issued per user and belong to that user's account, so a key inherits the owner's
role. What a key can reach also depends on its kind, and the distinction matters more than it looks.

### Main API key

Full access. The key carries the permission `default: ["*"]`, and the request hook bridges it into
its owner's session, which is why a main key works on every route that a signed-in admin can
reach - including the arr compatibility layer.

Send it as a header:

```bash
curl -s -H "x-api-key: cinephage_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  http://localhost:3000/api/library/series
```

On the arr routes - and only there - the key may also travel as `apikey` or `api_key` in the query
string, because Jellyseerr, Overseerr and Seerr send it that way:

```bash
curl -s "http://localhost:3000/api/radarr/api/v3/movie?apikey=cinephage_xxx"
```

Query-string credentials leak into proxy access logs, browser history and `Referer` headers, which
is why they are accepted nowhere else.

### Radarr / Sonarr / Prowlarr API key

For apps that talk to Cinephage as if it were Radarr, Sonarr or Prowlarr, such as Seerr, autobrr or
Shelfmark. The key carries the permission `arr: ["*"]` and works only under `/api/radarr/*`,
`/api/sonarr/*` and `/api/prowlarr/*`, where it does everything the main key does. It travels
the same ways there: `x-api-key`, `apikey` or `api_key`.

Anywhere else the request stays anonymous and gets a `401`, and `/api/auth/*` refuses the key outright.
An app that holds it cannot reach the settings pages, the accounts or the other keys.

It is not a read-only key. Through this layer an app can still:

- add, change and delete movies and series, **including their files on disk**;
- start searches and push releases to your download client;
- search your indexers and download the torrents and NZBs they return;
- register its own webhook;
- read the address and user name of your download client. The password is masked.

This key is not created during setup. Create it in **Settings → Instance → General**, in the
**Radarr / Sonarr / Prowlarr Compatibility** section. A main key already in use on these routes keeps working.

### Streaming API key

Playback only. The key carries the `streaming: ["*"]` permission (the created key row also records `livetv: ["*"]`) and is checked against a fixed list of routes:

| Allowed for a streaming key |
|---|
| `/api/livetv/playlist.m3u` |
| `/api/livetv/epg.xml` |
| `/api/livetv/stream/*` |
| `/api/streaming/session/*` |
| `/api/streaming/usenet/*` |
| `/api/streaming/library/*` |
| `/api/streaming/music/*` |

A streaming key never resolves a login session anywhere else. Presenting one on
`/api/library/movies` leaves the request anonymous, and it gets a `401`, not a `403`. That is
deliberate: these keys are routinely embedded in `.strm` files, M3U playlists and media-server
proxy logs, so a leaked one must not be able to list a library, change settings or mint more keys.
The hook also refuses a streaming key on `/api/auth/*` outright, because Better Auth's API-key
plugin would otherwise bridge any valid key into a full session there.

Two related scopes exist for the same reason:

- **Calendar keys** hold `calendar: ["read"]` and open exactly `/api/calendar/feed.ics` for one
  account. See [Calendar](/libraries/calendar) for the subscription flow.
- **Tuner authentication** on the HDHomeRun emulation routes accepts a streaming key as the password half of HTTP Basic auth (username `tuner`), because Plex's tuner setup sends Basic. The lineup route does not accept the key in `x-api-key`.

### Where keys are created

1. Sign in as an admin.
2. Open **Settings → Instance → General**.
3. Under **Main API Key**, select **Generate API Keys** if no key exists, or **Regenerate** to
   replace one.
4. Copy the value with the copy button. The field is masked until you reveal it.

The Radarr / Sonarr / Prowlarr key has its own button, **Create a key for these addresses**, in the
**Radarr / Sonarr / Prowlarr Compatibility** section of the same page. The section must be turned on first.

The same page shows **Media Streaming API Key** with its permission badges - M3U playlist, EPG
data, Live TV streams and streaming content - and a **Library Access** badge marked as not
granted. Regenerating a key invalidates the old one immediately; anything holding the old
value, including a media server's saved credentials, starts failing with `401`.

Keys are 64 characters with the prefix `cinephage_`. The database keeps Better Auth's hash plus an
encrypted recoverable copy, which is what lets the UI show the key again instead of only once.
The recoverable copy is encrypted with the credential master key, so changing that key without
carrying the old one forward makes existing keys unrecoverable - see
[Environment variables](/reference/environment-variables).

Keys belong to the account that created them. In the UI they are created only for the signed-in
admin: **Generate API Keys** creates the main and streaming pair for that account, and each key's
**Regenerate** button replaces it in place. The endpoints behind those buttons are
admin-only, and none of them takes a target user - so in the current UI there is no supported way to
issue a key for a second, non-admin account. Sharing an admin streaming key with a media server is
the only path the UI offers.

A ban or a demotion disables every key the account owns, because the admin plugin revokes sessions
but a key would otherwise keep authenticating - a demoted admin's main key would still pass the
full-access check. Re-enabling the account restores its keys.

## The install key

The install key - prefix `ck_`, shown only once - authenticates *this install* to the hosted
Cinephage gateway. It is an outbound credential: the app presents it when it calls the gateway for
streaming sources and IPTV, and the gateway rate-limits and revokes per install. It cannot
authenticate an inbound request to your server, and it is not accepted on any `/api/*` route.

You register for one under **Settings → Connections → Cinephage Network**: enter a registration email
and select **Register this install**. The same panel offers **Rotate key** and **Revoke key**, and
a manual paste field for the case where registration is rate-limited and you are moving an install
between hosts. The stored key is encrypted at rest and never echoed back - the panel shows a
prefix only.

If the gateway rejects a request with `401` and no key is stored, the app tells you to register.
If a key is stored and still rejected, it refreshes its version/commit identity and asks you to
check the configured version override.

## What each credential can do

| Credential | Header | Reaches | Cannot reach |
|---|---|---|---|
| Session cookie | `Cookie: cinephage.session_token=...` | Everything the account's role allows | Nothing beyond the role |
| Main API key | `x-api-key` (or `apikey` on arr routes) | Every route the owner's role allows (and the calendar feed and playback token routes) | Admin-only routes, if the owner is a viewer |
| Streaming key | `x-api-key` or `api_key` query (Basic auth on the tuner lineup) | The playback routes listed above and tuner Basic auth | Library, settings, tasks, arr, auth |
| Calendar key | `api_key` query | `/api/calendar/feed.ics` for its owner | Everything else |
| Install key | none - outbound only | The Cinephage gateway | Every local route |
| Tuner Basic auth | `Authorization: Basic` (username `tuner`) | HDHomeRun `lineup.json` | Everything else |

## Roles

Two roles exist. The first account created is an admin; additional accounts are created by an
admin or imported from a media server. Admin-only page sections are `/settings/*` and `/livetv/*`,
and the hook enforces that boundary rather than the page loads, so a crafted
`?x-sveltekit-invalidated=` request cannot skip it.

A viewer is confined to a read-only allowlist: catalogue and TMDB lookups, images, calendar reads,
movie and series reads, library title search, music reads, and `/api/system/status`. Their own
profile, sessions, notification feed, preferences, avatar and media requests are self-scoped and
allowed. Everything else under `/api/` returns `403` with `code: "FORBIDDEN"`.

A banned account fails closed everywhere, whatever its role.

## Telling 401s apart

The body differs by cause, and the difference tells you which fix applies.

| Situation | Status | Body |
|---|---|---|
| No credential on a normal API route | 401 | `{"success":false,"error":"Unauthorized","code":"UNAUTHORIZED"}` |
| Credential present but invalid | 401 | same body - an invalid key is treated as anonymous |
| No key on a playback route | 401 | `{"success":false,"error":"API key required","code":"API_KEY_REQUIRED"}` |
| Key valid but wrong scope on a playback route | 401 | `{"success":false,"error":"Unauthorized","code":"UNAUTHORIZED"}` |
| Key verification threw | 401 | `{"success":false,"error":"API key validation failed","code":"INVALID_API_KEY"}` |
| Streaming key on `/api/auth/*` | 401 | `{"success":false,"error":"Unauthorized","code":"UNAUTHORIZED"}` |
| Session valid, role too low | 403 | `{"success":false,"error":"Forbidden. Admin access required.","code":"FORBIDDEN"}` |
| Session valid, account banned | 403 | `{"success":false,"error":"Account is banned","code":"FORBIDDEN"}` |

`API_KEY_REQUIRED` only ever comes from a route that authenticates by key alone. Seeing
`UNAUTHORIZED` on one of those routes means a key was sent and rejected - usually a streaming key
on a calendar feed, or the reverse.

:::note
A `401` on a route you expect to work, with a key you believe is valid, is worth checking against
**Settings → Instance → General** before anything else. Regenerating the key invalidates the old
value, and the UI does not warn anyone still holding it.
:::
