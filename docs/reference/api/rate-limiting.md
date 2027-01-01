---
title: Rate limits
description: The request limits Cinephage enforces in code, the buckets they apply to, and the headers you get back.
---

# Rate limits

Three independent limiters run in the same process. One is a general API limiter keyed by account
or address, one is Better Auth's login limiter stored in the database, and one is a per-key limit
on streaming credentials. They do not share budgets, and hitting one has no effect on the others.

## The API limiter

Every `/api/*` request passes through an in-memory bucket unless it is exempt. Buckets are per
process: a deployment running two instances has two independent sets of counters, and restarting
the app clears them.

| Bucket | Window | Limit | Applies to |
|---|---|---|---|
| Anonymous | 15 minutes | 100 | `/api/*` with no session and no key |
| Signed in | 15 minutes | 3000 | `/api/*` with a valid session or bridged main key |
| Activity | 15 minutes | 300 | `/api/activity` and sub-paths |
| Activity stream | 15 minutes | 300 | `/api/activity/stream` |
| Streaming | 1 minute | 30 | `/api/streaming/*` and `/api/livetv/stream/*` that are not exempt |

The anonymous ceiling is deliberately low - it is sized for a shared NAT where a whole household
looks like one client. The signed-in ceiling is high enough that page loads and polling never
reach it: it exists so a script loop cannot hammer fan-out endpoints like `/api/calendar` without
bound, which was previously possible because authenticated traffic was exempt entirely.

Buckets are keyed by account when there is a session, not by address and user agent. That changed
for a reason: the user agent is client-controlled, so folding it into the key let a script mint a
fresh bucket per request by changing its own header. An account cannot be rotated without signing
in again, and sign-in is limited separately.

Anonymous traffic is keyed by address alone.

### Which address counts as the client

`X-Forwarded-For` is only trusted when the TCP peer is a trusted proxy. A direct client has that
header overwritten with its socket address, and `X-Forwarded-Host` and `X-Forwarded-Proto` are
dropped, so a client cannot nominate its own origin or escape a limiter by rotating headers.

| Peer | Trusted by default |
|---|---|
| `127.0.0.0/8`, `::1/128` | Yes |
| Any other address | No - replaced with the socket address |

A reverse proxy on another address must be named in `TRUSTED_PROXY_ADDRESSES`. When it is, the
limiter walks the forwarded chain right to left and takes the first address that is not itself
private, so a client cannot prepend a fake entry.

### Exemptions

| Exemption | Why |
|---|---|
| Anything outside `/api/` | Page loads and assets are not API traffic |
| `/api/auth/*` | Better Auth runs its own database-backed limiter; a second in-memory limit would double-lock sign-in |
| Playback routes when a valid key was presented | `/api/livetv/playlist.m3u`, `/api/livetv/epg.xml`, `/api/livetv/stream/*`, `/api/calendar/feed.ics`, and `/api/streaming/session/*`, `/api/streaming/usenet/*`, `/api/streaming/library/*`, `/api/streaming/music/*` - governed by the per-key limit instead |

The health and liveness probes (`/api/health`, `/api/ready`, `/api/radarr/ping`, `/api/sonarr/ping`, `/api/prowlarr/ping`) are public but not exempt from the in-memory limiter; they count against the anonymous bucket. The playback exemption only applies when the key actually validated. A request to `/api/streaming/session/...` with no key is rejected before it reaches the limiter's exemption check.

## Headers

Successful responses carry the bucket's state:

| Header | Meaning |
|---|---|
| `X-RateLimit-Limit` | Requests allowed in the current window |
| `X-RateLimit-Remaining` | Requests left, floored at 0 |
| `X-RateLimit-Reset` | Unix timestamp (seconds) when the window resets |

A rejected request returns `429` with the same three headers plus `Retry-After` in seconds, and:

```json
{
  "success": false,
  "error": "Rate limit exceeded. Please try again later.",
  "code": "RATE_LIMITED"
}
```

:::warning
`X-RateLimit-Limit` on a *successful* signed-in response reports `100`, not `3000`. The header
path and the enforcement path compute their bucket separately, and the header path does not know
about the signed-in bucket. Trust the headers for anonymous traffic; for signed-in traffic, the
real ceiling is the table above.
:::

Counters are pruned every ten minutes, and the interval is unref'd so it never keeps the process
alive.

## Login attempts

Better Auth limits credential attempts per address in the database, so the limit survives a
restart and applies across processes:

| Setting | Value |
|---|---|
| Window | 15 minutes |
| Attempts | 5 |
| Storage | SQLite |
| Exempt | `/sign-out` |

Sign-out is exempt because rate-limiting it only risks locking someone out of logging out when
several tabs sign out at once.

The same trusted-proxy rules apply: Better Auth is configured with private ranges as trusted
proxies, so a directly exposed instance cannot be brute-forced from a rotating `X-Forwarded-For`.

## Per-key limits

API keys carry their own counter, enforced by Better Auth's api-key plugin:

| Key type | Window | Limit |
|---|---|---|
| Streaming key | 1 hour | 10000, enabled explicitly on the key row |
| Main key | - | No per-key limit; the account bucket applies |
| Calendar key | - | No per-key limit |

Streaming keys are the only ones created with `rateLimitEnabled`, because they are the ones
handed to media servers and embedded in URLs. Main and calendar keys fall back to the API limiter:
a main key is bridged into its owner's session, so it counts against the 3000-per-15-minutes
account bucket, and a calendar feed is exempt from the API limiter once its key validates.

The streaming numbers are overridable:

```bash
STREAMING_API_KEY_RATE_LIMIT_MAX=20000
STREAMING_API_KEY_RATE_LIMIT_WINDOW_MS=1800000
```

These are per key, not per install. Ten media servers each with their own key get ten budgets;
ten servers sharing one key share one. That is the practical argument for not copying a streaming
key between clients.

## Streaming specifics

Playback is the one place where the API limiter and the key limiter overlap by design:

- A request to a playback route with a valid streaming key is exempt from the 30-per-minute
  streaming bucket and counts only against the key's 10000-per-hour budget.
- A request to `/api/streaming/proxy` or another streaming path that is *not* key-authenticated
  falls into the 30-per-minute bucket, which is sized for segment fetches rather than playlist
  reloads.
- `/api/activity/stream`, `/api/tasks/stream` and the other SSE endpoints hold one connection
  open. Each connection counts as one request against its bucket, not one per event.
- Long-lived SSE connections are not terminated by the limiter once open; the limit only affects
  new connections.

If a Jellyfin or Plex client starts returning `429` mid-playback, the usual cause is a client
re-fetching the M3U playlist on every channel change while using a session rather than a key. Give
it the streaming key - see [API authentication](/reference/api/authentication).

## Tuning

| Symptom | Likely cause | Fix |
|---|---|---|
| `429` on a LAN address you did not script | Many clients behind one NAT, no session | Sign in, or use a key |
| `429` right after a proxy change | Proxy address not trusted, so every client looks like one address | Set `TRUSTED_PROXY_ADDRESSES` |
| `429` from one automation only | Its key is rate-limited or shared with another tool | Check the key's window, or generate a second key |
| Login `429` after a few tries | Better Auth's 5-per-15-minutes limiter | Wait out the window; check for a stale tab retrying |
