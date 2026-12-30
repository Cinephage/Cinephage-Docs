---
title: Roadmap
description: What shipped, what is in flight, and what is open in the tracker.
---

# Roadmap

Cinephage has no dated release plan or milestone board. This page is a live view of what exists
today: the latest release, pull requests in flight, and the open issue tracker. Each section is
refreshed from GitHub by `scripts/sync-docs.mjs` on every docs sync.

## Release line

{/* sync:latest-release:start */}
The latest stable release is **v0.19.0**, published 25 December 2026.
{/* sync:latest-release:end */}

[Releases](/support/releases) explains the docker tags and [Changelog](/support/changelog) lists
every release's notes.

## Pull requests in flight

{/* sync:open-prs:start */}
_As of 30 December 2026 there are 4 open pull requests (automated dependency updates excluded)._

- [#1114](https://github.com/Cinephage/Cinephage/pull/1114) - fix(activity): delete only the chosen outcome of a release from the history - @davesh121
- [#1113](https://github.com/Cinephage/Cinephage/pull/1113) - feat(downloads): close failed downloads once another release was imported - @davesh121
- [#1111](https://github.com/Cinephage/Cinephage/pull/1111) - perf(ui): make scrolling through posters smooth - @davesh121
- [#1109](https://github.com/Cinephage/Cinephage/pull/1109) - feat(indexers): choose per indexer whether the release feed asks it - @davesh121
{/* sync:open-prs:end */}

## Open issues

{/* sync:open-issues:start */}
_As of 30 December 2026 the tracker had 6 open issues (pull requests and automated dependency updates excluded)._

| Issue | Area | Type | Priority | Status | Subject |
|---|---|---|---|---|---|
| [#1087](https://github.com/Cinephage/Cinephage/issues/1087) | - | Docs | - | - | [Docs]: Migration and roadmap pages are outdated since the Radarr/Sonarr import |
| [#1085](https://github.com/Cinephage/Cinephage/issues/1085) | - | Docs | - | - | Document and test which Seerr flows the compat layer supports |
| [#1084](https://github.com/Cinephage/Cinephage/issues/1084) | - | Enhancement | - | Pending | Import naming, delay profiles and blocklist from Radarr/Sonarr |
| [#1082](https://github.com/Cinephage/Cinephage/issues/1082) | - | Enhancement | - | Pending | Expose a Prowlarr-compatible search API |
| [#681](https://github.com/Cinephage/Cinephage/issues/681) | Indexers | Bug | High | Needs Info | Movies keep re-downloading |
| [#674](https://github.com/Cinephage/Cinephage/issues/674) | UI | Feature | Medium | In Progress | Add lidarr, readarr and romarr replacement |
{/* sync:open-issues:end */}

## Following progress

- [Commits on `dev`](https://github.com/Cinephage/Cinephage/commits/dev) - work merged between releases.
- [Issue tracker](https://github.com/Cinephage/Cinephage/issues) - reported bugs and feature requests.
- [Getting help](/support/getting-help) - what to include in a report.
