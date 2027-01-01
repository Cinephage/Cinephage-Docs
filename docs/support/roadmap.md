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
The latest stable release is **v0.20.0**, published 31 December 2026.
{/* sync:latest-release:end */}

[Releases](/support/releases) explains the docker tags and [Changelog](/support/changelog) lists
every release's notes.

## Pull requests in flight

{/* sync:open-prs:start */}
_As of 1 January 2027 there are 5 open pull requests (automated dependency updates excluded)._

- [#1133](https://github.com/Cinephage/Cinephage/pull/1133) - feat(monitoring): show the releases a delay profile holds, and download or remove them - @Watashi199
- [#1132](https://github.com/Cinephage/Cinephage/pull/1132) - fix(captcha): update camoucat to 0.5.13 so Cloudflare challenges pass again (draft) - @Watashi199
- [#1130](https://github.com/Cinephage/Cinephage/pull/1130) - fix(indexers): read the size and date of 1337x results - @Watashi199
- [#1129](https://github.com/Cinephage/Cinephage/pull/1129) - fix(subtitles): skip OpenSubtitles results listed under another title - @Ik-Ayika
- [#1124](https://github.com/Cinephage/Cinephage/pull/1124) - perf(ui): keep the poster animation free of other work - @davesh121
{/* sync:open-prs:end */}

## Open issues

{/* sync:open-issues:start */}
_As of 1 January 2027 the tracker had 4 open issues (pull requests and automated dependency updates excluded)._

| Issue | Area | Type | Priority | Status | Subject |
|---|---|---|---|---|---|
| [#1084](https://github.com/Cinephage/Cinephage/issues/1084) | - | Enhancement | - | Pending | Import naming, delay profiles and blocklist from Radarr/Sonarr |
| [#1082](https://github.com/Cinephage/Cinephage/issues/1082) | - | Enhancement | - | Pending | Expose a Prowlarr-compatible search API |
| [#681](https://github.com/Cinephage/Cinephage/issues/681) | Indexers | Bug | High | Needs Info | Movies keep re-downloading |
| [#674](https://github.com/Cinephage/Cinephage/issues/674) | UI | Feature | Medium | In Progress | Add lidarr, readarr and romarr replacement |
{/* sync:open-issues:end */}

## Following progress

- [Commits on `dev`](https://github.com/Cinephage/Cinephage/commits/dev) - work merged between releases.
- [Issue tracker](https://github.com/Cinephage/Cinephage/issues) - reported bugs and feature requests.
- [Getting help](/support/getting-help) - what to include in a report.
