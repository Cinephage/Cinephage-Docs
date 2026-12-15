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
The latest stable release is **v0.18.4**, published 5 December 2026.
{/* sync:latest-release:end */}

[Releases](/support/releases) explains the docker tags and [Changelog](/support/changelog) lists
every release's notes.

## Pull requests in flight

{/* sync:open-prs:start */}
_As of 15 December 2026 there are 5 open pull requests (automated dependency updates excluded)._

- [#784](https://github.com/Cinephage/Cinephage/pull/784) — fix(imports): say when a release only holds archives, and keep the reason after the last retry — @Watashi199
- [#783](https://github.com/Cinephage/Cinephage/pull/783) — fix(captcha): stop startup browser fetch from OOM-killing small containers — @Watashi199
- [#782](https://github.com/Cinephage/Cinephage/pull/782) — feat(ui): activity counter, sticky view mode, pausable toasts and missing tab titles — @Watashi199
- [#781](https://github.com/Cinephage/Cinephage/pull/781) — fix(auth): let viewers link Emby and load music cover art — @Watashi199
- [#780](https://github.com/Cinephage/Cinephage/pull/780) — ci: split lint and tests across runners, build the Docker image once, run Node 26 — @Watashi199
{/* sync:open-prs:end */}

## Open issues

{/* sync:open-issues:start */}
_As of 15 December 2026 the tracker had 6 open issues (pull requests and automated dependency updates excluded)._

| Issue | Area | Type | Priority | Status | Subject |
|---|---|---|---|---|---|
| [#777](https://github.com/Cinephage/Cinephage/issues/777) | UI | Feature | Medium | — | Improve Storage Status layout and media drill-downs |
| [#776](https://github.com/Cinephage/Cinephage/issues/776) | UI | Bug | Medium | — | Storage status reports incorrect resolution, capacity, and media statistics |
| [#764](https://github.com/Cinephage/Cinephage/issues/764) | UI | Bug | Medium | Needs Info | Found one but shows none |
| [#681](https://github.com/Cinephage/Cinephage/issues/681) | Indexers | Bug | High | Needs Info | Movies keep re-downloading |
| [#674](https://github.com/Cinephage/Cinephage/issues/674) | UI | Feature | Medium | — | Add lidarr, readarr and romarr replacement |
| [#636](https://github.com/Cinephage/Cinephage/issues/636) | Library | Feature | Medium | Pending | Ability to use IMDB instead of TMDB for TV Shows |
{/* sync:open-issues:end */}

## Following progress

- [Commits on `dev`](https://github.com/Cinephage/Cinephage/commits/dev) — work merged between releases.
- [Issue tracker](https://github.com/Cinephage/Cinephage/issues) — reported bugs and feature requests.
- [Getting help](/support/getting-help) — what to include in a report.
