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
_As of 19 December 2026 there is 1 open pull request (automated dependency updates excluded)._

- [#792](https://github.com/Cinephage/Cinephage/pull/792) — fix(search-on-add): claim only the episodes a series-search release holds — @Watashi199
{/* sync:open-prs:end */}

## Open issues

{/* sync:open-issues:start */}
_As of 19 December 2026 the tracker had 5 open issues (pull requests and automated dependency updates excluded)._

| Issue | Area | Type | Priority | Status | Subject |
|---|---|---|---|---|---|
| [#793](https://github.com/Cinephage/Cinephage/issues/793) | API | Feature | Medium | — | Opt-in setting to allow local-network (RFC1918) live TV streams |
| [#764](https://github.com/Cinephage/Cinephage/issues/764) | UI | Bug | Medium | Needs Info | Found one but shows none |
| [#681](https://github.com/Cinephage/Cinephage/issues/681) | Indexers | Bug | High | Needs Info | Movies keep re-downloading |
| [#674](https://github.com/Cinephage/Cinephage/issues/674) | UI | Feature | Medium | — | Add lidarr, readarr and romarr replacement |
| [#636](https://github.com/Cinephage/Cinephage/issues/636) | Library | Feature | Medium | Pending | Ability to use IMDB instead of TMDB for TV Shows |
{/* sync:open-issues:end */}

## Following progress

- [Commits on `dev`](https://github.com/Cinephage/Cinephage/commits/dev) — work merged between releases.
- [Issue tracker](https://github.com/Cinephage/Cinephage/issues) — reported bugs and feature requests.
- [Getting help](/support/getting-help) — what to include in a report.
