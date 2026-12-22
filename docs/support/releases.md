---
title: Releases
description: What changed in each recent Cinephage release, which docker tags exist, and how to pin a version.
---

# Releases

Cinephage is released from `main` and published to the GitHub Container Registry.

{/* sync:latest-release:start */}
The latest stable release is **v0.18.5**, published 21 December 2026.
{/* sync:latest-release:end */}

Release notes for every version are on the
[releases page](https://github.com/Cinephage/Cinephage/releases). This page summarises the recent
lines and explains the tags.

## Recent releases

{/* sync:recent-releases:start */}
| Version | Date | Summary |
|---|---|---|
| v0.18.5 | 2026-12-21 | Align Renovate config on main with dev (#807). |
| v0.18.4 | 2026-12-05 | Deps: lift minimatch and cross-spawn past their advisories. |
| v0.18.3 | 2026-12-05 | Deps: ship fast-xml-parser 5.12.1 to close CVE-2026-141469. |
| v0.18.2 | 2026-11-26 | Deps: ship patched sveltekit, zod, fast-xml-parser and adapter-node. |
| v0.18.1 | 2026-11-03 | 2 features. |
| v0.18.0 | 2026-11-02 | 140 features, 267 bug fixes, 5 performance improvements, 2 reverts, 1 breaking change. |
| v0.17.0 | 2026-09-10 | 39 features, 114 bug fixes, 4 performance improvements. |
| v0.16.0 | 2026-08-08 | Unraid: add ca_profile.xml at repo root for CA submission. |
| v0.15.1 | 2026-08-08 | License: restore canonical GPL-3.0 text for GitHub/Unraid CA detection. |
{/* sync:recent-releases:end */}

The 0.18.x releases after 0.18.0 were kept small: 0.18.1 added an admin password-reset script to the
Docker image and manual builds for stable tags, and 0.18.2 to 0.18.4 are dependency and security
updates. Updating from 0.18.0 or 0.18.1 is worth doing for the XML parser and `minimatch` advisories alone. The detailed notes for
every release, including 0.18.0 and earlier, are in the generated [Changelog](/support/changelog).

Releases up to 0.17.0 were published under the repository's earlier name, so their compare links
point at `MoldyTaint/Cinephage`.

## Docker tags

The image is `ghcr.io/cinephage/cinephage`. Tags are built for `linux/amd64` and `linux/arm64`, with
per-architecture tags (`<tag>-amd64`, `<tag>-arm64`) behind the multi-arch manifest.

| Tag | Points at | Moves |
|---|---|---|
| `latest` | The newest stable release | On every stable release |
| `0.18.5` | That exact release | Never |
| `0.18`, `0` | The newest release in that line (0.18.x, 0.x) | On every stable release in that line |
| `dev` | The tip of the `dev` branch | On every push to `dev` |
| `dev-YYYYMMDD-RUN` | One specific `dev` build | Never |

`dev` builds are previews: they carry unreleased work, they can break between pushes, and there is no
migration guarantee between two `dev` builds. Use them to test, not to run a household on.

### Pinning

`docker-compose.yaml` reads the tag from `IMAGE_TAG`, defaulting to `latest`:

```yaml
services:
  cinephage:
    image: ghcr.io/cinephage/cinephage:${IMAGE_TAG:-latest}
```

To pin, set the tag in `.env` next to the compose file:

```bash
IMAGE_TAG=0.18.5
```

Then pull and recreate:

```bash
docker compose pull
docker compose up -d
```

Pinning to a full version (`0.18.5`) means the container never changes until you change `IMAGE_TAG`.
Pinning to `0.18` gets you patch releases - including security fixes - without a minor-version jump.

Database migrations run lazily, on the first HTTP request after the container starts rather than at
process boot, so a downgrade is not supported: once 0.18.4 has served its first request against a
database, that database has been migrated forward and 0.18.0 will not read it. Take a backup before
moving between versions; see [Backup and restore](/system/backup-restore). The full update procedure,
including bare-metal installs, is in [Updating](/getting-started/installation/updating).
