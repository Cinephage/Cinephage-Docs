---
title: Docker
description: "Run Cinephage with Docker Compose: image, volumes, environment variables, permissions and reverse proxies."
---

# Docker

The official image is `ghcr.io/cinephage/cinephage`. It contains the application, `ffmpeg`,
`ffprobe` and the runtime the captcha solver needs, so the only things you supply are a config
volume, your media paths and an environment file. The image also bundles Tesseract OCR.

## Compose file

This is the service block shipped with the project (`docker-compose.yaml`), with the media paths
left as placeholders:

```yaml
services:
  cinephage:
    image: ghcr.io/cinephage/cinephage:${IMAGE_TAG:-latest}
    container_name: cinephage
    restart: unless-stopped
    init: true
    # Headless Firefox (captcha solving) uses /dev/shm; the container default of
    # 64MB causes crashes/instability.
    shm_size: 256m
    security_opt:
      - no-new-privileges:true
    ports:
      - '3000:3000'
    env_file: .env
    volumes:
      - ./config:/config
      - /path/to/media:/media
      - /path/to/downloads:/downloads
```

1. Create a directory and put `docker-compose.yaml` and `.env` in it:

   ```bash
   mkdir cinephage && cd cinephage
   curl -O https://raw.githubusercontent.com/Cinephage/Cinephage/main/docker-compose.yaml
   curl -O https://raw.githubusercontent.com/Cinephage/Cinephage/main/.env.example
   cp .env.example .env
   ```

2. Edit `.env` and set `BETTER_AUTH_SECRET` to a random value:

   ```bash
   openssl rand -base64 32
   ```

3. Point the three volume mounts at real host paths.

4. Start it:

   ```bash
   docker compose up -d
   docker compose logs -f
   ```

5. Open `http://<host>:3000`. On a fresh install you are redirected to the setup wizard.

The first boot is not instant. The entrypoint creates the config tree, copies the bundled indexer
definitions and external-list presets into it, then starts the app. The captcha browser (several
hundred MB) is downloaded in the background once the app runs. Restarts skip the download once
the browser build pinned by that release is installed in `/config/cache`; an image update that pins a
newer build downloads again.

## Volumes

| Container path | Purpose | Notes |
|---|---|---|
| `/config` | All persistent state: database, backups, logs, indexer definitions, caches | Back this up. Created automatically if the host directory is missing. |
| `/media` | Your library root folders | Mount wherever you keep media; the container path is your choice as long as the root folders you configure match it. |
| `/downloads` | Download client output | Optional in the Compose file, required if Cinephage is to import from a client that writes here. |

:::danger
Never mount a volume over `/app`. It contains the application code, and a mount there hides the
build and breaks the container. Persistent state lives in `/config` only.
:::

## Environment variables

`docker compose` reads `.env` through `env_file`. The variables below change behaviour; the full
list, including worker counts and proxy tuning, is in
[Environment variables](/reference/environment-variables).

### Required

| Variable | Purpose |
|---|---|
| `BETTER_AUTH_SECRET` | Session signing and encryption of stored credentials and API keys. Startup throws `BETTER_AUTH_SECRET is not set` if it is missing. Generate with `openssl rand -base64 32`. |

:::warning
Changing `BETTER_AUTH_SECRET` invalidates every session and makes stored credentials that were
encrypted with the derived key unrecoverable. Set a dedicated `ENCRYPTION_MASTER_KEY` if you expect
to rotate the auth secret, and keep both backed up.
:::

### URLs and auth

| Variable | Default | Purpose |
|---|---|---|
| `ORIGIN` | - | Trusted origin for the CSRF guard. Set it to the URL you actually use, e.g. `http://192.168.1.100:3000`. |
| `BETTER_AUTH_URL` | `ORIGIN`, else the saved External URL, else a localhost fallback | Base URL for auth callbacks, redirects and generated links. Set it when you reach the app through a proxy or domain. |
| `BETTER_AUTH_TRUSTED_ORIGINS` | - | Comma-separated extra origins, for an instance reachable by several hostnames. |
| `BETTER_AUTH_TRUST_FORWARDED_ORIGINS` | `true` | Trust `X-Forwarded-Host` when resolving trusted origins. Turn it off when the app is exposed directly. |
| `BETTER_AUTH_DISABLE_SECURE_COOKIES` | `false` | Secure cookies are enabled automatically when the resolved auth base URL starts with `https://`. |
| `PUBLIC_BASE_URL` | Streaming module setting, then request headers | Public base for generated external links such as `.strm` files and streaming URLs. |
| `TRUSTED_PROXY_ADDRESSES` | `127.0.0.0/8,::1/128` | CIDRs whose `X-Forwarded-For` is believed. Setting it replaces the default list. |
| `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_BUTTON_LABEL` | - | Single sign-on. Values set here override the stored ones and appear locked in Settings → Users. |

### Runtime and paths

| Variable | Image default | Purpose |
|---|---|---|
| `PUID` / `PGID` | `1000` / `1000` | Numeric UID/GID the app drops to. Must match the owner of your media and config directories. |
| `TZ` | `UTC` | Timezone for scheduled tasks and log timestamps. Use a TZ database name, e.g. `Europe/London`. |
| `PORT` | `3000` | Listen port inside the container. |
| `HOST` | `0.0.0.0` | Bind address. |
| `DATA_DIR` | `/config/data` | Database, backups, logs, caches. Only change it if you mount a different path. |
| `FFPROBE_PATH` | `/usr/bin/ffprobe` | Override the media probe binary. |
| `CAPTCHA_MAX_BROWSERS` | `2` | Concurrent headless browsers for Cloudflare/DDoS-Guard challenges. Lower it to 1 on a small host. |
| `CAMOUFOX_AUTO_FETCH` | `true` | Set `false` to skip downloading the captcha browser (air-gapped installs). |
| `SHUTDOWN_TIMEOUT` | `30` | Seconds to wait for connections to close on shutdown. |

### Credential encryption

| Variable | Purpose |
|---|---|
| `ENCRYPTION_MASTER_KEY` | Dedicated key for encrypting stored credentials, independent of the auth secret. |
| `ENCRYPTION_MASTER_KEY_FILE` | Read the master key from a file, e.g. a Docker secret. Takes precedence over the variable. |
| `ENCRYPTION_PREVIOUS_KEYS` | Previous keys kept readable during a rotation. Run **Settings → Monitoring → Tasks → Rotate Credential Encryption** afterwards. |

## Permissions

The entrypoint starts as root, sets ownership, then re-executes itself as `PUID:PGID` with `gosu`.
The application process never runs as root.

- The host directories for `/config` and any root folder must be writable by `PUID:PGID`.
- When the config volume is writable but files end up root-owned, the log says
  `Configuring runtime UID/GID: …`, followed by a write test. A failure prints
  `ERROR: Cannot write to data directory at /config/data` and exits.
- Recursive `chown` runs on the first boot and whenever the UID/GID differs from the one recorded
  in `/config/.cinephage-ownership-stamp`. Force it with `CINEPHAGE_FORCE_RECURSIVE_CHOWN=1`.
- New runtime files are created with `umask 077`: the database and its WAL companions are readable by
  the container user only.

Find your host IDs with `id -u` and `id -g`, then set them in `.env`:

```bash
PUID=1000
PGID=1000
```

## Reverse proxy

Cinephage is a normal HTTP service, but three things cause trouble behind a proxy.

**1. Tell it the public URL.** Set both values to the exact URL in the browser's address bar:

```ini
ORIGIN=https://cinephage.example.com
BETTER_AUTH_URL=https://cinephage.example.com
```

With an incorrect `ORIGIN`, every change is refused with `Cinephage does not accept changes from ...`
(HTTP 403), and sign-in fails. See
[Troubleshooting](/system/troubleshooting#cinephage-does-not-accept-changes-from-).

**2. Pass the client address.** `X-Forwarded-For` is honoured only when the TCP peer is in
`TRUSTED_PROXY_ADDRESSES`. The default is loopback only, which covers a proxy on the same host that
connects to `127.0.0.1:3000`. A proxy in another container or on another machine must be listed:

```bash
TRUSTED_PROXY_ADDRESSES=172.18.0.1/32,192.168.1.10/32
```

If it is not listed, the header is replaced with the proxy's own address: every request looks like it
comes from one client, so rate limits apply to everyone at once, and logs lose the real address.

**3. Do not buffer the event streams.** The app uses server-sent events for search progress and other
live counters, so disable response buffering for API paths. A minimal nginx location:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_buffering off;
    proxy_read_timeout 3600s;
}
```

`server.js` sets `keepAliveTimeout` to 65 seconds and `headersTimeout` to 66 seconds so proxies with
60–75 second timeouts do not produce intermittent 502s.

For HTTPS with an internal HTTP hop, either let the proxy set `X-Forwarded-Proto` (preferred) or set
`BETTER_AUTH_DISABLE_SECURE_COOKIES=true` if cookies are being dropped.

### Serving under a subpath

The base path is a **build** argument, not a runtime setting:

```bash
docker build --build-arg BASE_PATH=/cinephage -t cinephage .
```

Changing `BASE_PATH` at runtime has no effect on routing. If you need `/cinephage/...`, build your own
image with the argument and mount the same volumes.

## Health check

The image defines:

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=10m --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+port+'/api/health')..."
```

The 10-minute start period accounts for the captcha browser download on first boot. `/api/ready` and
`/health` also respond without authentication if your orchestrator prefers them.

## What happens on first boot

1. `umask` is set to `077`, and `/config/data`, `/config/cache` and the indexer definition
   directories are created.
2. If an old install mounted data at `/app/data`, it is copied into `/config/data` once.
3. Ownership is fixed, then the process drops to `PUID:PGID`.
4. The bundled indexer definitions and external-list presets are copied into `DATA_DIR` - new
   definitions arrive with each image, and custom ones in `custom/` are left alone.
5. The captcha browser is fetched if the pinned build is not already in `/config/cache`.
6. `node server.js` starts. The database is created lazily, on the first HTTP request that reaches
   the app, so `cinephage.db` may not exist until you open the UI.

Next: [First run](/getting-started/first-run), then
[Updating](/getting-started/installation/updating) when a new image is released.
