---
title: Bare metal
description: Build and run Cinephage directly on Linux with Node.js 22 and systemd.
---

# Bare metal

A bare-metal install runs the same server as the Docker image: one Node.js process serving the UI,
the API and the background workers. You provide Node, the build toolchain and the media paths.

## Prerequisites

| Requirement | Notes |
|---|---|
| Linux | The published images are Linux; the app itself is portable Node.js, but the service examples here assume Linux |
| Node.js 22.17.0 or newer | `package.json` declares `engines.node >= 22.17.0` |
| npm | Ships with Node |
| git | To clone and later update |
| Python 3, `make`, `g++` | Needed to compile the `better-sqlite3` native module |
| `ffmpeg` (optional) | Provides `ffprobe` for media info and quality detection |
| Tesseract (optional) | OCR for image-based subtitle tracks |

```bash
# Debian / Ubuntu
sudo apt install -y git build-essential python3 ffmpeg tesseract-ocr
# Fedora
sudo dnf install -y git gcc-c++ make python3 ffmpeg tesseract
```

Node 22 from a distribution package is often older than 22.17.0. Check it before building:

```bash
node -v
```

## Build and run

```bash
sudo useradd -r -s /bin/false cinephage
sudo mkdir -p /opt/cinephage
sudo chown cinephage:cinephage /opt/cinephage

sudo -u cinephage git clone https://github.com/Cinephage/Cinephage.git /opt/cinephage
cd /opt/cinephage
npm ci
cp .env.example .env
```

Edit `.env` before building. At minimum:

```ini
BETTER_AUTH_SECRET=<output of: openssl rand -base64 32>
ORIGIN=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000
```

Then build and start:

```bash
npm run build
npm start
```

`npm run build` runs `vite build` with `VITE_SSR_BUILD=1` and raises the Node heap to 8 GB, so the
build host needs more memory than the running app does. `npm start` runs `node server.js`, which
loads `.env` through `dotenv` before the SvelteKit server, raises the request body limit to 10 MB and
sets `keepAliveTimeout` for proxy compatibility.

Open `http://localhost:3000` and complete the wizard described in
[First run](/getting-started/first-run).

:::tip
`npm run dev` starts Vite in development mode on port 5173 with hot reload. It is for working on the
code, not for running a library - background workers, scheduler timings and error handling differ
from a production build.
:::

## Data directory

With no `DATA_DIR` set, everything lives under `./data` relative to the working directory:

```text
/opt/cinephage/data
  cinephage.db              SQLite database
  cinephage.db-wal          WAL (created with the first write)
  cinephage.db-shm
  avatars/                  user-uploaded profile avatars
  backups/pre-update/       automatic pre-migration backups, 5 kept
  backups/scheduled/        backups from System → Maintenance → Backup & Restore
  cache/tmdb-images/        cached TMDB artwork
  indexers/definitions/     bundled + custom indexer YAML
  external-lists/presets/   smart list presets
  logs/                     log history
  channel-logos/            Live TV logos
```

Set `DATA_DIR` if you want the database somewhere else, for example `DATA_DIR=/var/lib/cinephage`.
Note that the app resolves the database as `AUTH_DATABASE_URL`, then `DATABASE_URL`, then
`${DATA_DIR}/cinephage.db`; leave the first two unset unless you know why you need them.

The database holds session tokens and password hashes. Cinephage applies mode `0600` to the database
and its WAL companions every time it opens them, so backups taken with `cp` inherit sane
permissions - but the parent directory should still not be world-readable.

## systemd unit

`deploy/cinephage.service` ships with the repository as a starting point; it starts `build/index.js`.
The unit below starts `server.js` instead, which is what you want: it loads `.env`, raises the body
size limit and applies the proxy timeouts.

```ini
[Unit]
Description=Cinephage Media Manager
After=network.target

[Service]
Type=simple
User=cinephage
Group=cinephage
WorkingDirectory=/opt/cinephage
EnvironmentFile=-/opt/cinephage/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=10
KillSignal=SIGTERM
TimeoutStopSec=30

# Hardening (keep the data directory writable)
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/opt/cinephage/data

[Install]
WantedBy=multi-user.target
```

Save that to `/etc/systemd/system/cinephage.service`, then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now cinephage
sudo journalctl -u cinephage -f
```

Adjust `User`, `WorkingDirectory` and the node path. If you move `DATA_DIR`, add its parent to
`ReadWritePaths` or the service cannot write the database.

:::warning
Starting `build/index.js` directly skips `server.js`. The app still runs, but `.env` is not read
(use `EnvironmentFile`), `BODY_SIZE_LIMIT` stays at the adapter default and the keep-alive timeout
drops to 5 seconds - which shows up as intermittent 502s behind nginx or Traefik.
:::

## Reverse proxy

The same settings as the Docker install apply:

```ini
ORIGIN=https://cinephage.example.com
BETTER_AUTH_URL=https://cinephage.example.com
TRUSTED_PROXY_ADDRESSES=127.0.0.1/32
```

A proxy on the same host connects from loopback, which is trusted by default. If it connects from
another address, list it, or client IPs collapse to the proxy and rate limits apply globally. Turn
off response buffering for the API paths so server-sent events arrive as they happen. The full
explanation and an nginx example are on the [Docker](/getting-started/installation/docker) page.

To listen only on loopback, set `HOST=127.0.0.1`; the default is `0.0.0.0`.

## Alternative: Nix

The repository includes a flake with a package and a NixOS module:

```bash
nix build github:Cinephage/Cinephage
```

The module exposes `services.cinephage` with options for enabling the service, choosing the
`package` and `ffmpeg`, setting the `user` and `group`, declaring media directories, and adding
extra `environment` variables. Its data directory is fixed at `/var/lib/cinephage/data`. Read
`nix/nixos-module.nix` in the repository for the exact option names in the release you are
installing.

## Updating a source install

```bash
cd /opt/cinephage
sudo -u cinephage git pull
sudo -u cinephage npm ci
sudo -u cinephage npm run build
sudo systemctl restart cinephage
```

Stop the service before replacing `build/` if you want to avoid serving a half-written bundle, and
back up `data/` before a version jump. Database migrations run on the first request after the new
version starts; see [Updating](/getting-started/installation/updating).

## Troubleshooting the build

| Symptom | Cause |
|---|---|
| `node-gyp` errors about Python or a C++ compiler | Build tools missing; install `python3`, `make`, `g++` |
| `Cannot find module 'better-sqlite3'` after an update | `npm ci` was skipped, or the module was built for a different Node major version - reinstall dependencies |
| Build killed with an out-of-memory error | The build needs several GB of heap; add swap or build on another host |
| App starts, then the wizard never loads | Check `journalctl -u cinephage`; a missing `BETTER_AUTH_SECRET` throws at startup |
