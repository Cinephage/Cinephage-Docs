---
title: Environment variables
description: Every environment variable Cinephage reads, with its default, what it controls, and an example value.
---

# Environment variables

Cinephage reads its configuration from the process environment. In production the entry point
`server.js` loads a `.env` file from the working directory before anything else runs, so a
container with variables passed directly and a bare-metal install with a `.env` file behave the
same way. In development Vite loads `.env` itself.

Only `BETTER_AUTH_SECRET` is genuinely required. Everything else has a working default, though a
reverse-proxy deployment almost always wants `ORIGIN` or `BETTER_AUTH_URL` as well.

:::warning
`BETTER_AUTH_SECRET` signs sessions and, unless you set a dedicated encryption key, derives the key
that encrypts stored credentials. Changing it logs every user out and makes previously stored
download-client passwords and API keys undecryptable. Back it up with your database.
:::

## Core runtime

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `BETTER_AUTH_SECRET` | Yes | none - the process refuses to start without it | Signs session cookies and seeds credential encryption | `openssl rand -base64 32` |
| `HOST` | No | `0.0.0.0` in the image | Address the HTTP server binds to | `127.0.0.1` |
| `PORT` | No | `3000` | HTTP port | `3000` |
| `ORIGIN` | No | none | Trusted origin for the CSRF and auth origin checks; also a fallback base URL for generated links | `https://cinema.example.com` |
| `BETTER_AUTH_URL` | No | `ORIGIN`, then saved External URL, then `http://localhost:5173` | Base URL used for auth callbacks, redirects and reset links. Takes priority over `ORIGIN` | `https://cinema.example.com` |
| `BETTER_AUTH_TRUSTED_ORIGINS` | No | none | Extra comma-separated origins to trust, for multi-hostname access | `http://cinephage.lan,http://192.168.1.20:3000` |
| `BETTER_AUTH_TRUST_FORWARDED_ORIGINS` | No | on unless `false` | Trust `X-Forwarded-Host` when resolving auth origins. Set `false` when the app is exposed directly | `false` |
| `BETTER_AUTH_DISABLE_SECURE_COOKIES` | No | off | Never mark cookies `Secure`. Only for an HTTPS external URL reached over plain HTTP internally | `true` |
| `PUBLIC_BASE_URL` | No | streaming module setting, then request headers | Base URL written into `.strm` files and streaming URLs | `https://cinema.example.com` |
| `PROTOCOL_HEADER` | No | `x-cinephage-proto` set by `server.js` | Header the server reads for the request scheme | `x-forwarded-proto` |
| `BODY_SIZE_LIMIT` | No | `10M` | Maximum request body, raised from adapter-node's 512K for bulk imports | `25M` |
| `TRUSTED_PROXY_ADDRESSES` | No | `127.0.0.0/8,::1/128` | Comma-separated CIDRs allowed to supply `X-Forwarded-For`. Peers outside this list have the header replaced with their socket address | `127.0.0.1/32,192.168.1.10/32` |
| `TZ` | No | container default (UTC) | Timezone used for task scheduling and log timestamps | `Europe/London` |
| `BASE_PATH` | No | empty (built for `/`) | **Build-time** argument: URL prefix the app is compiled to run under | `/cinephage` |
| `CINEPHAGE_BASE_PATH` | No | mirrors `BASE_PATH` | Informational copy of the build-time prefix, read by the container health check | `/cinephage` |

`BASE_PATH` is baked in at build time; setting it on a running container does nothing. The
Dockerfile exposes it as a build argument and copies the value into `CINEPHAGE_BASE_PATH` so the
health check can hit the right URL. Note that a reverse proxy serving the app from a subpath
conflicts with the External URL setting, which rejects paths - use a dedicated hostname instead.

`TRUSTED_PROXY_ADDRESSES` is read by `server.js`, not by the SvelteKit bundle. A proxy that
connects from anything other than loopback must be listed there, or every client behind it shares
one rate-limit bucket and appears to come from the proxy's address.

## Data and paths

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `DATA_DIR` | No | `data` bare-metal, `/config/data` in the image | Root for the database, logs, caches, channel logos and bundled indexer definitions | `/config/data` |
| `DATABASE_URL` | No | `$DATA_DIR/cinephage.db` | SQLite database file | `/config/data/cinephage.db` |
| `AUTH_DATABASE_URL` | No | falls back to `DATABASE_URL` | Overrides the database path; wins over `DATABASE_URL` | `/config/data/cinephage.db` |
| `INDEXER_DEFINITIONS_PATH` | No | `$DATA_DIR/indexers/definitions` | Directory of YAML indexer definitions | `/config/data/indexers/definitions` |
| `INDEXER_CUSTOM_DEFINITIONS_PATH` | No | `$INDEXER_DEFINITIONS_PATH/custom` in the container (set explicitly on bare metal) | Directory for definitions you wrote or imported | `/config/data/indexers/definitions/custom` |
| `EXTERNAL_LISTS_PRESETS_PATH` | No | `$DATA_DIR/external-lists/presets` | Directory of smart-list presets | `/config/data/external-lists/presets` |
| `EXTERNAL_LISTS_CUSTOM_PRESETS_PATH` | No | `$EXTERNAL_LISTS_PRESETS_PATH/custom` | Directory for your own presets | `/config/data/external-lists/presets/custom` |

The container entrypoint resolves these before the app starts: if `/config` is mounted it uses
`/config/data`, and it rewrites the two custom paths to sit under the definitions and presets
directories you configured.

## Encryption

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `ENCRYPTION_MASTER_KEY` | No | derived from `BETTER_AUTH_SECRET` | Master key for credential encryption at rest. Takes precedence over `ENCRYPTION_MASTER_KEY_FILE` | `openssl rand -base64 32` |
| `ENCRYPTION_MASTER_KEY_FILE` | No | none | Path to a file holding the master key, for Docker-secret mounts. Used only when `ENCRYPTION_MASTER_KEY` is unset | `/run/secrets/cinephage_encryption_key` |
| `ENCRYPTION_PREVIOUS_KEYS` | No | none | Comma-separated old secrets that decryption should still accept after a rotation; entries are bare secrets or `kid:secret` | `k0:oldsecret` |

Setting a dedicated master key keeps stored credentials independent of the auth secret, so
rotating `BETTER_AUTH_SECRET` no longer requires re-entering every password. After changing the
master key, put the old one in `ENCRYPTION_PREVIOUS_KEYS`, run the **Rotate Credential Encryption**
task from [Tasks and logs](/system/tasks-and-logs), then remove the variable.

## Single sign-on

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `OIDC_ISSUER_URL` | No | stored setting | OIDC issuer; overrides the value saved in the UI and locks the field | `https://auth.example.com/application/o/cinephage/` |
| `OIDC_CLIENT_ID` | No | stored setting | OIDC client id | `cinephage` |
| `OIDC_CLIENT_SECRET` | No | stored setting | OIDC client secret | `s3cr3t` |
| `OIDC_BUTTON_LABEL` | No | stored setting | Label on the login button | `Authentik` |

Register `https://your-host/api/auth/oidc/callback` as the redirect URI. Policy options - role
mapping, whether new users may sign in - stay in the UI.

## Logging

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `LOG_LEVEL` | No | `debug` in development, `info` in production | Minimum level written to the log | `warn` |
| `LOG_INCLUDE_STACK` | No | on in development, off in production | Include stack traces with error entries | `true` |
| `LOG_SENSITIVE` | No | off (redaction on) | Disable redaction of secrets in log lines. Debugging only; ignored when `NODE_ENV=production` | `true` |

Leaving redaction off is the safer default: indexer URLs, API keys and credentials are routinely
part of the strings the app logs, and the redaction pass is what keeps them out of a log file you
might paste into a bug report.

## Media tooling

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `FFPROBE_PATH` | No | `ffprobe` on `PATH` | ffprobe binary used for media info | `/usr/bin/ffprobe` |
| `FFMPEG_PATH` | No | `ffmpeg` on `PATH` | ffmpeg binary used to extract embedded subtitle tracks | `/usr/bin/ffmpeg` |
| `TESSERACT_PATH` | No | `tesseract` on `PATH` | Tesseract binary for OCR of image-based subtitles | `/usr/bin/tesseract` |
| `YTDLP_PATH` | No | managed copy, then `yt-dlp` on `PATH` | yt-dlp binary used by music playback and playlist import | `/usr/local/bin/yt-dlp` |
| `MUSIC_RESOLVER_PYTHON` | No | `python3` | Python interpreter for the music resolver worker | `/usr/bin/python3` |
| `MUSIC_RESOLVER_WORKERS` | No | `6`, capped at 8 | Music resolver worker processes; each live worker costs roughly 57 MB | `4` |
| `SUBTITLE_MAX_VIDEO_READS` | No | `1` | Whole-file reads allowed at once when extracting or syncing subtitles | `2` |
| `FFPROBE_CONCURRENCY` | No | `1` | Concurrent ffprobe runs | `2` |
| `MUSICBRAINZ_MIN_INTERVAL_MS` | No | `2500` | Minimum spacing between MusicBrainz requests per process | `5000` |

A whole-file subtitle read touches every byte of the file. The default of one at a time suits
spinning disks; raise `SUBTITLE_MAX_VIDEO_READS` only when the library sits on SSD or NVMe.

## Indexers and search

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `INDEXER_SEARCH_TIMEOUT_MS` | No | `45000` | Per-indexer timeout for interactive searches | `60000` |
| `INDEXER_FAILURES_BEFORE_DISABLE` | No | `3` | Consecutive failures before an indexer is marked failing | `5` |
| `INDEXER_BACKOFF_BASE_MS` | No | `5000` | Initial failure backoff | `10000` |
| `INDEXER_BACKOFF_MAX_MS` | No | `60000` | Maximum failure backoff | `120000` |
| `INDEXER_BACKOFF_MULTIPLIER` | No | `2` | Backoff growth multiplier | `3` |
| `INDEXER_FAILURE_INCREMENT_INTERVAL_MS` | No | `30000` | Minimum gap between consecutive-failure increments | `60000` |
| `STRM_PROBE_ALLOWED_HOSTS` | No | configured streaming origin only | Comma-separated hosts `.strm` probing may reach even when they resolve to a private address | `jellyfin,192.168.1.10` |

## Downloads and monitoring

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `MONITORING_STARTUP_GRACE_MINUTES` | No | `5` | Delay before automated searches start after boot | `10` |
| `DOWNLOAD_MONITOR_STARTUP_SYNC_ENABLED` | No | on unless `false` | Reconcile the queue with download clients on startup | `false` |
| `DOWNLOAD_CLIENT_FAILURES_BEFORE_FAILING` | No | `3` | Consecutive failures before a client is marked failing | `5` |
| `DOWNLOAD_CLIENT_FAILURE_INCREMENT_INTERVAL_MS` | No | `30000` | Window in which failures accumulate | `60000` |
| `QUEUE_REMOVE_CLIENT_TIMEOUT_MS` | No | `3000` | How long queue removal waits for the download client | `5000` |
| `EPG_STARTUP_GRACE_MS` | No | `30000` | Delay before the first EPG refresh after boot | `60000` |
| `EXTERNAL_ID_RUN_ON_STARTUP` | No | on unless `false` | Run the external-id enrichment pass at startup | `false` |

## Workers

Worker pools cap how many jobs of each kind run at once. Raise them on a machine with headroom;
lower them when a slow disk or a small box is being overwhelmed.

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `WORKER_MAX_STREAMS` | No | `10` | Concurrent stream proxying jobs | `20` |
| `WORKER_MAX_IMPORTS` | No | `5` | Concurrent import jobs | `3` |
| `WORKER_MAX_SCANS` | No | `2` | Concurrent library scans | `2` |
| `WORKER_MAX_MONITORING` | No | `5` | Concurrent monitoring jobs | `5` |
| `WORKER_MAX_SEARCH` | No | `3` | Concurrent indexer searches | `5` |
| `WORKER_MAX_PORTAL_SCANS` | No | `2` | Concurrent IPTV portal scans | `2` |
| `WORKER_MAX_CHANNEL_SYNCS` | No | `3` | Concurrent channel syncs | `3` |
| `WORKER_MAX_LOGS` | No | `1000` | Log lines retained per worker | `2000` |
| `WORKER_CLEANUP_MS` | No | `1800000` | How long finished workers are kept before cleanup | `900000` |

## Streaming proxy

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `PROXY_FETCH_TIMEOUT_MS` | No | `30000` | Timeout for an upstream proxy fetch | `45000` |
| `PROXY_SEGMENT_MAX_SIZE` | No | `52428800` (50 MB) | Largest segment the proxy will buffer | `104857600` |
| `PROXY_MAX_RETRIES` | No | `2` | Retries on upstream 5xx responses | `3` |
| `DEFAULT_PROXY_REFERER` | No | empty (no `Referer` sent) | Referer for the legacy URL-based proxy. Leave empty unless a provider demands one | `https://vidlink.pro` |

## Captcha solver

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `CAMOUFOX_AUTO_FETCH` | No | on unless `false` | Download the Camoucat browser on first use. Set `false` for air-gapped installs | `false` |
| `CAMOUFOX_VIRTUAL_DISPLAY_SIZE` | No | `1920x1080` | Virtual display size for the headless browser | `1280x720` |
| `CAMOUCAT_EXECUTABLE_PATH` | No | the downloaded browser | Use a Camoucat browser that is already on the machine. `CAMOUFOX_EXECUTABLE_PATH` is the older name | `/opt/camoucat/camoucat` |
| `CAPTCHA_ADDON_PATH` | No | bundled addon | Path to the shadow-unlock browser addon | `/app/camoufox-addon` |
| `CAPTCHA_MAX_BROWSERS` | No | `2` | Concurrent solver browsers | `4` |
| `CAPTCHA_BROWSER_MAX_AGE_MS` | No | `120000` | Retire a browser context after this age | `300000` |
| `CAPTCHA_LAUNCH_TIMEOUT_MS` | No | `45000` | How long a browser launch may take | `90000` |

`CAPTCHA_MAX_BROWSERS` is bounded by shared memory. The shipped compose file sets `shm_size: 256m`
for two browsers; raise both together or the browser crashes under load.

## API keys

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `STREAMING_API_KEY_RATE_LIMIT_MAX` | No | `10000` | Requests allowed per streaming-scoped key per window | `20000` |
| `STREAMING_API_KEY_RATE_LIMIT_WINDOW_MS` | No | `3600000` (1 hour) | Window for the streaming key limit | `1800000` |

These apply per key in the database and are enforced independently of the in-memory API limiter
described in [Rate limits](/reference/api/rate-limiting).

## App version reporting

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `APP_VERSION` | No | image's `APP_VERSION` (from `version.txt`), then package version, then `dev-local` | Version reported by `/api/health` and the UI | `0.18.4` |
| `APP_COMMIT` | No | `unknown` | Commit reported alongside the version | `74a56043` |

The image sets both from its build arguments. Leave them alone unless you build the app yourself.

## Telemetry

The [telemetry report](/system/telemetry) names the kind of install. Cinephage works it out from these, and
you do not have to set any of them:

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `CINEPHAGE_INSTALL` | No | `docker` in the image, `proxmox` with the Proxmox installer | Kind of install | `docker` |
| `HOST_OS` | No | set by Unraid | `Unraid` marks the install as Unraid | `Unraid` |
| `KUBERNETES_SERVICE_HOST` | No | set by Kubernetes | Marks the install as Kubernetes | `10.0.0.1` |
| `CINEPHAGE_COUNT_URL` | No | `https://api.cinephage.net/api/v1/count` | Address the report is sent to, for tests of the app itself | `http://localhost:9000/count` |

## Container-only settings

These are read by the image, not by the application:

| Variable | Required | Default | Purpose | Example |
|---|---|---|---|---|
| `PUID` | No | `1000` | UID the entrypoint drops to and chowns `/config` for | `1000` |
| `PGID` | No | `1000` | GID, paired with `PUID` | `1000` |
| `CINEPHAGE_FORCE_RECURSIVE_CHOWN` | No | `0` | Set to `1` to force a recursive ownership pass on boot even when the UID/GID stamp is unchanged | `1` |

The entrypoint only uses them when it starts as root: it fixes ownership of `/config`, then
re-executes the app under that uid/gid. Running the container as a non-root user with
`user:` in compose makes both variables inert.

## Names that do not do what they look like

`.env.example` documents `WORKER_MAX_SUBTITLE_SEARCH`, but no code path currently reads it -
subtitle searches run under `WORKER_MAX_SEARCH`. Setting it changes nothing. The same is true of
`SHUTDOWN_TIMEOUT` and the `PROVIDER_*` circuit-breaker/cache variables in the sample file: no
source file reads them (graceful shutdown uses a fixed 30-second timeout).

`TRUSTED_PROXY_ADDRESSES` is real, but it is read by `server.js` before the built bundle loads,
not by the application code the sample file implies. That matters if you are patching a build:
the variable has to be present when the server process starts, and it is consumed by the Node
entry point rather than by SvelteKit.
