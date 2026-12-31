<p align="center">
  <img src="static/img/docs-banner.webp" alt="Cinephage Docs - install, configure and run your media stack" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Cinephage/Cinephage-Docs/actions/workflows/build.yml"><img src="https://img.shields.io/github/actions/workflow/status/Cinephage/Cinephage-Docs/build.yml?style=flat-square&labelColor=334155" alt="Build status"></a>&nbsp;
  <a href="https://github.com/Cinephage/Cinephage/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-0ea5e9?style=flat-square&labelColor=334155" alt="GPL-3.0 license"></a>&nbsp;
  <a href="https://docs.cinephage.net"><img src="https://img.shields.io/badge/site-docs.cinephage.net-0ea5e9?style=flat-square&labelColor=334155" alt="docs.cinephage.net"></a>
</p>

<p align="center">
  <a href="https://docs.cinephage.net">Documentation</a> ·
  <a href="https://github.com/Cinephage/Cinephage">Cinephage source</a> ·
  <a href="https://discord.gg/scGCBTSWEt">Discord</a> ·
  <a href="https://github.com/Cinephage/Cinephage/releases">Changelog</a>
</p>

## About

This repository is the website and documentation for [Cinephage](https://github.com/Cinephage/Cinephage) - a self-hosted media management platform that brings movies, TV shows, music, live TV and streaming into one application with one database. The root page is the product homepage; the user manual and generated HTTP API reference live on the same site.

The site is built with [Docusaurus 3](https://docusaurus.io/) and deployed to [Cloudflare Workers](https://workers.cloudflare.com/) on every push to `main`.

## What's inside

The documentation follows the [Diataxis](https://diataxis.fr/) framework and lives in `docs/`:

- **Getting started** - requirements, installing with one command, on Docker, Proxmox, Unraid, Synology or bare metal, updating, first run, adding media and the interface tour
- **Libraries & content** - movies, TV, music, Discover, smart lists, requests, calendar, activity, cleanup, unmatched files and existing libraries
- **Integrations** - indexers, download clients, media servers, subtitles, notifications, metadata, captcha and streaming
- **Quality & files** - quality profiles, custom formats, scoring, delay profiles, blocklist, naming and file management
- **Live TV** - portal accounts, channels, EPG, M3U/XMLTV exports and HDHomeRun emulation
- **System** - settings, telemetry, users and auth, tasks and logs, backups, performance, migration and troubleshooting
- **Reference** - environment variables, HTTP API, YAML formats and the database schema
- **Explanation** - architecture, concepts, search pipeline, quality scoring, workers and design decisions
- **Help & support** - FAQ, releases, roadmap and getting help

`sidebars.ts` is an explicit tree, so a new page needs an entry there to appear in navigation.

## How it works

- **Auto-deploy** - every push to `main` deploys the site to Cloudflare Workers
- **Build checks** - GitHub Actions runs `npm run typecheck`, `npm test`, `npm run docs:check` and `npm run build` on pushes and pull requests to `main`
- **API reference** - `npm run build` and `npm start` regenerate the endpoint reference from `static/openapi.json`: every endpoint, schema, auth requirement and example, with the OpenAPI 3.1 document at `/openapi.json`
- **Source sync** - a scheduled workflow updates the `repos/` submodules, regenerates `static/openapi.json` from the `dev` branch and runs `npm run docs:sync` every 6 hours
- **Release, changelog and roadmap sync** - `scripts/sync-docs.mjs` rewrites the marker blocks in `docs/support/releases.md`, `changelog.md` and `roadmap.md`, plus the Docker tag rows on the releases page
- **Drift gate** - `scripts/check-docs.mjs` fails when a page is missing from `sidebars.ts`, a markdown link is dead, an image is missing, frontmatter is invalid, or an env var the app reads is undocumented

The rest of the prose is hand-written from the application source.

## Contributing

The easiest way to contribute is to click **"Edit this page"** at the bottom of any page on the [live site](https://docs.cinephage.net) - it opens the file directly in GitHub for editing.

For larger changes, fork the repository, create a branch and submit a pull request. Pages about features that are not released yet go to `dev`, corrections of the released version to `main`. GitHub builds and checks pull requests to `main`; for `dev`, run the checks below yourself.

If you use an AI agent, it must follow [AGENTS.md](AGENTS.md). You remain the author: read the whole diff before you open the pull request.

<details>
<summary><strong>Local development</strong></summary>

<br>

**Prerequisites:** Node.js 26 (the version in `.nvmrc`; 22.19 is the oldest the tools accept), npm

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

# Build the static site (regenerates the API reference first)
npm run build

# Start the local dev server (hot-reloading; default port 3000)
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

- [Live documentation](https://docs.cinephage.net)
- [Cinephage source code](https://github.com/Cinephage/Cinephage)
- [Discord community](https://discord.gg/scGCBTSWEt)
- [Changelog](https://github.com/Cinephage/Cinephage/releases)

## License

This documentation is part of the Cinephage project, licensed under [GPL-3.0](https://github.com/Cinephage/Cinephage/blob/main/LICENSE).
