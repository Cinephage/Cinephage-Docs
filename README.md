<div align="center">
  <img src="static/img/logo.png" alt="Cinephage" width="200" />

  # Cinephage Docs

  **Unified self-hosted media management**

  [![Build](https://github.com/cinephage/cinephage-Docs/actions/workflows/build.yml/badge.svg)](https://github.com/cinephage/cinephage-Docs/actions/workflows/build.yml)
  [![Docusaurus 3](https://img.shields.io/badge/Docusaurus-3-blue?logo=docusaurus)](https://docusaurus.io/)
  [![Cloudflare Workers](https://img.shields.io/badge/Deployed%20on-Cloudflare%20Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
  [![Node](https://img.shields.io/badge/Node-%3E%3D20-339933?logo=nodedotjs)](https://nodejs.org/)
  [![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue)](https://github.com/cinephage/cinephage/blob/main/LICENSE)

  **[docs.cinephage.net](https://docs.cinephage.net)**

</div>

---

## About

This is the website and documentation for [Cinephage](https://github.com/cinephage/cinephage) - a unified, self-hosted media management platform combining movies, TV shows, music, live TV, and streaming into a single Docker container with a single database. The root page is the product homepage; the docs, full user manual and generated HTTP API reference live on the same site.

The site is built with [Docusaurus 3](https://docusaurus.io/) and deployed automatically to [Cloudflare Workers](https://workers.cloudflare.com/).

## What's Inside

The documentation follows the [Diataxis](https://diataxis.fr/) framework and lives in `docs/`:

| Section | Purpose |
|---------|---------|
| **Getting started** | Requirements, Docker and bare-metal installs, first run, adding media, interface tour |
| **Libraries & content** | Movies, TV, music, Discover, smart lists, requests, calendar, activity, unmatched files, existing libraries |
| **Integrations** | Indexers, download clients, media servers, subtitles, notifications, metadata, captcha, streaming |
| **Quality & files** | Quality profiles, custom formats, scoring, delay profiles, blocklist, naming, file management |
| **Live TV** | Portal accounts, channels, EPG, M3U/XMLTV exports and HDHomeRun emulation |
| **System** | Settings, users and auth, tasks and logs, backups, performance, migration, troubleshooting |
| **Reference** | Environment variables, HTTP API, YAML formats, database schema |
| **Explanation** | Architecture, concepts, search pipeline, quality scoring, workers, design decisions |
| **Help & support** | FAQ, releases, roadmap, getting help |

`sidebars.ts` is an explicit tree, so a new page needs an entry there to appear in navigation.

## How It Works

- **Auto-deploy** - Cloudflare Workers deploys the site on every push to `main`
- **Build checks** - GitHub Actions runs `npm run typecheck`, `npm test`, `npm run docs:check` and `npm run build` on all pushes and pull requests
- **API reference** - `npm run build` / `npm start` regenerate the endpoint reference from `static/openapi.json`: every endpoint, schema, auth requirement and example, searchable and linked from `/api`, with the OpenAPI 3.1 document at `/openapi.json`
- **Source sync** - a scheduled workflow updates the `repos/` submodules, regenerates `static/openapi.json` from the `dev` branch, and runs `npm run docs:sync` every 6 hours
- **Release, changelog and roadmap sync** - `scripts/sync-docs.mjs` rewrites the marker blocks in `docs/support/releases.md` (latest release, recent releases table), `docs/support/changelog.md` (every release's notes from GitHub) and `docs/support/roadmap.md` (open pull requests, open issues), plus the docker tag rows on the releases page
- **Drift gate** - `scripts/check-docs.mjs` fails when a page is missing from `sidebars.ts`, a markdown link is dead, an image is missing, frontmatter is invalid, or an env var the app reads is undocumented

The rest of the prose is hand-written from the application source.

## Contributing

The easiest way to contribute is to click the **"Edit this page"** link at the bottom of any page on the [live site](https://docs.cinephage.net) - this opens the file directly in GitHub for editing.

For larger changes, fork the repository, create a branch, and submit a pull request. All PRs are automatically built and verified before merging.

<details>
<summary><strong>Local Development</strong></summary>

<br>

**Prerequisites:** Node.js >= 20, npm

```bash
# Install dependencies
npm ci

# Fetch the app submodules so docs:check can verify env-var coverage locally
# (optional; CI checks them out automatically)
git submodule update --init --recursive

# Run tests
npm test

# Sync release and roadmap metadata from GitHub, then check for drift
npm run docs:sync
npm run docs:check
# Build static site (regenerates the API reference first)
npm run build

# Start local dev server (hot-reloading; default port 3000)
npm start -- --port 3200

# Serve the build locally
npm run serve -- --port 3100
```

To deploy manually (requires Wrangler authentication):

```bash
npm run deploy
```

</details>

## Links

- [Live Documentation](https://docs.cinephage.net)
- [Cinephage Source Code](https://github.com/cinephage/cinephage)
- [Discord Community](https://discord.gg/scGCBTSWEt)
- [Changelog](https://github.com/cinephage/cinephage/releases)

## License

This documentation is part of the Cinephage project, licensed under [GPL-3.0](https://github.com/cinephage/cinephage/blob/main/LICENSE).
