---
title: Configuration questions
description: Environment variables, reverse proxies, trusted origins, secrets and file permissions.
---

# Configuration questions

## Which environment variables are actually required?

One: `BETTER_AUTH_SECRET`. The app refuses to start auth without it and prints the generation command in the error. Two more are strongly recommended:

| Variable | Required | What it does |
|---|---|---|
| `BETTER_AUTH_SECRET` | Yes | Signs sessions and derives the key that encrypts stored API keys and credentials |
| `ORIGIN` | Recommended | The origin the app trusts for its own origin checks |
| `BETTER_AUTH_URL` | Recommended | Base URL used for auth callbacks, redirects and generated links |
| `TZ` | No | Timezone for scheduled tasks and log timestamps. Defaults to `UTC` |

```bash
# generate a secret with any of these
openssl rand -base64 32
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Everything else in `.env.example` has a working default. The full list, including worker counts and streaming timeouts, is in [Environment variables](/reference/environment-variables).

## What is the difference between ORIGIN, BETTER_AUTH_URL and the External URL setting?

They answer different questions and the app resolves them in a fixed order.

- **`ORIGIN`** feeds Cinephage's own CSRF and trusted-origin logic. It does not tell the server how to build URLs - that comes from the request itself.
- **`BETTER_AUTH_URL`** is the base URL handed to the auth layer for callbacks, redirects and cookie decisions. It is also trusted as an origin.
- **External URL** (**Settings → Instance → General**) is the public address stored in the database. It is the auth base URL fallback when neither `BETTER_AUTH_URL` nor `ORIGIN` is set, and it takes priority for links sent by email such as password reset. It is also trusted as an origin.

Resolution order for the auth base URL: `BETTER_AUTH_URL`, then `ORIGIN`, then the saved External URL, then a localhost fallback. If all four are wrong, sign-in links and redirects point at a host that does not exist.

:::tip
The External URL is also the fallback for every link the app generates - M3U playlists, XMLTV guides, `.strm` files and the calendar feed - when **Cinephage server address** under **Settings → Connections → Cinephage Network** is empty. That is why a stale value there breaks playback long after login works.

It matters for calendar feeds in particular: Google Calendar fetches the feed from the public internet, so a `192.168.x.x` or `.lan` address works for a phone calendar and fails for Google. The subscription payload reports whether the URL is LAN-only for exactly that reason.
:::

## Why does the login page reload instead of signing me in?

Because the browser and the app disagree about the origin, so an unsafe request is refused. Cinephage compares the `Origin` header on POST requests with the request's own origin, and only accepts a different origin if it is one you configured (`ORIGIN`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS` or the External URL setting). A mismatch gets a 403 with `Cinephage does not accept changes from https://cinephage.example.com`, and the log shows the address of the browser next to the one the server sees. Version 0.19.0 and earlier answer `Cross-site POST form submissions are forbidden` instead, write nothing to the log and do not look at the External URL.

The usual cause is a reverse proxy that terminates TLS: the browser sends `https://cinephage.example.com`, the app computes `http://` because that is what the socket says. Two fixes, in order of preference:

1. Let the proxy state the scheme and make sure the app trusts the proxy. Set `BETTER_AUTH_URL=https://cinephage.example.com` so it is an accepted origin.
2. Add every hostname you use: `BETTER_AUTH_TRUSTED_ORIGINS=http://cinephage.lan:3000,https://cinephage.example.com`.

If the proxy is not on loopback - a separate container, another host - the forwarded headers are stripped unless you name it:

```bash
TRUSTED_PROXY_ADDRESSES=127.0.0.1/32,192.168.1.10/32
```

Setting that variable replaces the default (`127.0.0.0/8`, `::1/128`), so include loopback if you still need it.

## Why do client IPs and rate limits look wrong?

`X-Forwarded-For` is only believed when the TCP peer is a trusted proxy. From any other address the header is replaced with the socket address before the request is handled. That is deliberate: without it, any client could rotate a fake address per login attempt and escape the rate limiter.

The practical rule: name your proxy in `TRUSTED_PROXY_ADDRESSES`, and expect every client behind a proxy that is not listed to appear as the proxy's address.

## What happens if I change BETTER_AUTH_SECRET?

Every session is invalidated and every stored credential that was encrypted with the derived key becomes undecryptable - download client passwords, indexer credentials, API keys, NNTP accounts, metadata keys. There is no recovery path for those; they have to be re-entered.

If you want to be able to rotate the auth secret without that cost, set a dedicated key:

```bash
ENCRYPTION_MASTER_KEY=<32 random bytes, base64>
```

When it is set, credentials are encrypted with it instead of with a key derived from `BETTER_AUTH_SECRET`, and rotating the auth secret only costs you sessions. To rotate the master key itself, put the old value in `ENCRYPTION_PREVIOUS_KEYS`, save the new one, then run the **Rotate Credential Encryption** task under **System → Maintenance → Tasks** and clear the old value afterwards.

:::danger
Back up `BETTER_AUTH_SECRET` and `ENCRYPTION_MASTER_KEY` outside the container. A database backup without them restores your library but not your integrations.
:::

## How do PUID and PGID work?

The container starts as root, decides a runtime identity, and re-executes itself as that numeric UID/GID. Defaults are `1000:1000`.

```yaml
environment:
  - PUID=1000
  - PGID=1000
```

Every file the app writes - imports, `.strm` files, subtitles, the database - is owned by that pair. Set it to the owner of your media and download directories (`id -u`, `id -g`), and the app never needs elevated permissions afterwards. Setting it to a user that cannot read the media produces imports that fail with permission errors in the log rather than a visible UI error.

## Why do imported files have permissions Plex cannot read?

Because the container runs with `umask 077`. That is deliberate - the database, logs and browser cache hold credentials - but a file copied under that umask would land `0600` and be unreadable by a media server running as a different UID.

The import path handles it: every transferred file is normalised after the copy or move, to `0644` by default. Three settings under **Settings → Library → File Management → File Permissions** change what that mode is:

| Setting | Result |
|---|---|
| Custom chmod | Applies the octal mode you enter (e.g. `664`) to every imported file; takes precedence over the others |
| Preserve source permissions | Inherits the mode of the source file, for setups where the download client runs as another user |
| Default | The normalised `0644` |

Hardlinked files share the source inode and therefore its mode. If existing files are still owner-only, run **Fix File Permissions** on the same page: it walks the library root folders, changes owner-only entries, skips read-only roots, and reports what it repaired. It will not fix group or ACL ownership, so a media server still unable to read a file after that is a group problem, not a mode problem.

## Can I serve Cinephage under a subpath?

Only at build time. `BASE_PATH` is a build argument - SvelteKit fixes the base path during the build, so setting it on a running container does nothing.

```dockerfile
# build arg, e.g. BASE_PATH=/cinephage
```

The image carries the build-time value as `CINEPHAGE_BASE_PATH` for its health check, but the routing prefix is compiled in. If you need a subpath, build your own image with the argument set and keep the proxy's prefix identical. A subdomain is the path of least resistance.

## Where do I put the TMDB key?

**Settings → Connections → Metadata Providers**. The Discover page, library search and the setup prompts all link there when no key is set. Music metadata comes from MusicBrainz and needs no key; TheTVDB is optional and only adds air times to episodes.

## How do I change the timezone or log verbosity?

Both are environment variables, not settings:

| Variable | Effect |
|---|---|
| `TZ` | Timezone for scheduled tasks and log timestamps. Use a TZ database name (`Europe/London`) |
| `LOG_LEVEL` | Minimum level written to the process output (console/container logs); defaults to `info` in production, `debug` in development. Persisted log capture has its own level under Data retention |
| `LOG_INCLUDE_STACK` | Include stack traces in error entries |
| `LOG_SENSITIVE` | Disable redaction of secrets in logs. Debugging only |

Log verbosity can also be filtered in the UI from **System → Monitoring → Logs**, which shows the live stream and lets you hide levels you do not care about. **Settings → Instance → Data retention** controls the persisted **Minimum Level Captured** (default `info`; entries below it are not written to disk) and log retention, independently of `LOG_LEVEL`. A wrong `TZ` shows up as tasks firing at the wrong hour and timestamps that do not match your wall clock.

Where to go next: [Environment variables](/reference/environment-variables) for the complete list, and [Users and auth](/system/users-and-auth) for sessions, roles and single sign-on.
