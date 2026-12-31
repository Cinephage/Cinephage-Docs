---
title: Troubleshooting questions
description: Startup failures, logs, database recovery, proxy errors, captcha crashes and the limits of the platform.
---

# Troubleshooting questions

## Where are the logs?

Three places, same entries:

| Place | Use |
|---|---|
| **System → Monitoring → Logs** | Live stream in the UI; click an entry for its details |
| `docker logs cinephage` | Startup failures, before the UI is reachable |
| `<data dir>/logs/app-YYYY-MM-DD.jsonl` | Persisted JSON lines, one file per day, for grepping or attaching to a report |

Persisted files are written at or above the **Minimum Level Captured** setting on the Logs page (default `info`), independently of `LOG_LEVEL`, which controls the process/container log output. Set **Minimum Level Captured** to `debug` when you need the per-release scoring decisions; most "why was this rejected" questions are only answerable at that level.

## Cinephage will not start. What do I check first?

The container log names the problem in the first twenty lines. In order of frequency:

| Message | Cause |
|---|---|
| `BETTER_AUTH_SECRET is not set` | The variable is missing from `.env` or the environment |
| `Cannot write to data directory` | `/config` is not writable by the runtime UID; fix ownership or set `PUID`/`PGID` |
| `PUID and PGID must be numeric values` | A name was used instead of a number |
| `EADDRINUSE` | Something else holds the port; change the mapping |
| `Error: Cannot find module` after an upgrade | `/app` is mounted over the code; remove that mount |

If the container starts and the UI loads but the app feels empty, that is not a startup failure - the database is created from scratch on first request, so a fresh `/config` legitimately shows zero titles.

## Why is the database file missing?

Because it is created on the first HTTP request, not at boot. Service initialization - schema creation, migrations, default profile seeding - runs from the request pipeline.

A container that has been up with no requests served has an empty `data` directory. Load the UI or call `GET /api/health`, and `cinephage.db` appears. This is also why a file-level health check is misleading: check the HTTP endpoint, not the filesystem.

## How do I restore a database backup?

From **System → Maintenance → Backup & Restore → Database Backup**, take the file you want and put it back:

1. Stop the container.
2. Copy the backup over `<data dir>/cinephage.db`.
3. Delete `cinephage.db-wal` and `cinephage.db-shm` if they exist next to it.
4. Start the container and load the UI.

Pre-update snapshots live in `data/backups/pre-update` and are named with the app and schema versions, which tells you what you are rolling back to. There are five of them; older ones are pruned automatically.

:::warning
A database restore does not restore `BETTER_AUTH_SECRET`. If you restore into a new install with a different secret, sessions and encrypted credentials will not decrypt - you will be able to log in, but every stored integration password has to be re-entered.
:::

## Why am I getting 502s through my reverse proxy?

Because the proxy reused a connection the app had already closed. Cinephage raises Node's `keepAliveTimeout` to 65 seconds to sit just above the common 60-second proxy idle timeout, so a 502 with this build usually means one of:

- The proxy's own `proxy_read_timeout` / idle timeout is longer than 65 seconds. Lower it below that.
- The proxy is in front of a container that is restarting, and the 502 is a symptom rather than the cause.
- The proxy connects to the wrong port - the container listens on 3000 unless `PORT` was changed, and changing `PORT` means changing the mapping too.

If pages load but logins fail, that is not a 502: see the origin answer in [Configuration](/support/faq/configuration).

## Why does the captcha browser crash or the container get OOM-killed?

Because a headless Firefox is a real Firefox. Each browser instance is a process using hundreds of megabytes, and shared memory is allocated from `/dev/shm`, which Docker defaults to 64 MB - far too small.

- `docker-compose.yaml` sets `shm_size: 256m`. If you run with `docker run`, pass `--shm-size=256m`.
- On a Proxmox LXC, the host's `/dev/shm` may also be small; mount a larger tmpfs inside the container.
- `CAPTCHA_MAX_BROWSERS` defaults to 2 and is capped. Lower it to 1 on a small box; raise it only together with `shm_size`.

The first captcha solve also downloads the browser - a large download that happens once and is stored under `/config/cache`. An air-gapped install sets `CAMOUFOX_AUTO_FETCH=false` and provisions it manually.

## I forgot my password. How do I get back in?

It depends on whether mail is configured.

- **With a mail server configured and a public base address** - the External URL under **Settings → Instance → General**, or a non-loopback `BETTER_AUTH_URL`/`ORIGIN` - the sign-in page offers **Forgot password?**. Reset links point at that address, so the feature stays off until one is set. The account also needs an email address.
- **Without mail**, an admin resets it from **Users → (account) → set password**, which can generate one for you. Setting a password invalidates that user's existing sessions.

If the only admin account is the one locked out and mail is not configured, there is no in-app recovery. The Docker image ships an admin password reset script for this case, run from inside the container:

```bash
docker compose exec cinephage node scripts/reset-admin-password.js --list-admins
docker compose exec cinephage node scripts/reset-admin-password.js --username admin --password-stdin
```

The script also turns [two-factor sign-in](/system/users-and-auth#two-factor-sign-in) off for that admin, in case the phone is what was lost.

Otherwise restore a database backup from before the lockout, or start a fresh `/config` and re-add the library.

## Can I use PostgreSQL instead of SQLite?

No. The schema, migrations and query layer are SQLite-specific - the app embeds schema synchronization rather than shipping migration files, and several features (database backups, WAL checkpoints, vacuum maintenance) are SQLite operations. There is no supported database driver switch.

SQLite handles a library of tens of thousands of items comfortably on local storage. It does not like network filesystems: keep `/config` on a local disk, not on NFS or SMB.

## Can I route Cinephage through a VPN?

There is no proxy setting for indexer or client traffic. The only built-in proxy field is for the captcha browser (**Settings → Acquisition → Captcha Solver**), where a `http://` or `socks5://` proxy can be set for the browser process.

For everything else the options are at the network layer:

- Run the whole container behind a VPN-enabled network namespace or a VPN-capable host.
- Let the download client do the tunnelling, and keep Cinephage on the normal network - grabs still go through the client.

Bind mounts and the web UI are unaffected either way, but note that an indexer sees the VPN's address, which matters for trackers that bind sessions to an IP.

## Why is the UI slow with a large library?

Measure before changing anything, because the usual causes are different:

| Symptom | Likely cause |
|---|---|
| Pages slow, CPU low | SQLite on a network mount, or a very large history table |
| Scans slow, disk busy | No ffprobe, so media info is read per file; or a cold cache on first scan |
| Searches slow, one indexer at a time | `WORKER_MAX_SEARCH` is low, or an indexer is timing out and holding a slot |
| Dashboard slow | Image caching to a slow disk; TMDB image cache lives under the data directory |

The worker counts in `.env.example` are the tuning knobs: `WORKER_MAX_STREAMS`, `WORKER_MAX_IMPORTS`, `WORKER_MAX_SCANS`, `WORKER_MAX_MONITORING`, `WORKER_MAX_SEARCH`, `WORKER_MAX_SUBTITLE_SEARCH`. Raising them without more CPU makes things worse, not better.

History is the other lever. **History Cleanup** under **System → Maintenance → Tasks** purges old entries on a retention period; an instance that has been running for a year with every search recorded has a large table behind the Activity pages.

## Why do streaming or Live TV requests return 401?

Because the gateway no longer accepts this install's credentials. Under **Settings → Connections → Cinephage Network**, check the install key:

- **Not registered** - register the install; without a key, streaming and Live TV stop working once the gateway enforces it.
- **Registered, still 401** - rotate the key. The old one stops working immediately, and anything using it (including a stale `.strm` file) has to be updated.
- **Network disabled** - the master toggle is off, which makes every module unavailable regardless of keys.

Playback URLs in `.strm` files and M3U playlists carry the Media Streaming API key, not the install key. A 401 on playback is usually that key being regenerated without re-running **Update .strm URLs** (for `.strm` files) or re-copying the export URL (for M3U/XMLTV).

## How do I report something that is genuinely broken?

Use **System → Maintenance → Report a Bug**. It collects the version and commit, deployment type, operating system and a scoped log excerpt, and lets you copy each block into the GitHub issue form. An error page shows an **Error ID** that the report fills in automatically when you start from the error.

Paste the diagnostics rather than describing the symptom from memory. The two things that make a report actionable are the exact build and the log window; everything else is usually inferable from those.

Where to go next: [Troubleshooting](/system/troubleshooting) for the procedure-level version of this page, [Tasks and logs](/system/tasks-and-logs) for the task registry, and [Performance](/system/performance) for tuning the workers.
