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
The latest stable release is **v0.18.5**, published 21 December 2026.
{/* sync:latest-release:end */}

[Releases](/support/releases) explains the docker tags and [Changelog](/support/changelog) lists
every release's notes.

## Pull requests in flight

{/* sync:open-prs:start */}
_As of 24 December 2026 there are 13 open pull requests (automated dependency updates excluded)._

- [#880](https://github.com/Cinephage/Cinephage/pull/880) - fix(library): offer language profiles when adding to the library - @Watashi199
- [#879](https://github.com/Cinephage/Cinephage/pull/879) - feat(livetv): record programmes from the guide - @Watashi199
- [#878](https://github.com/Cinephage/Cinephage/pull/878) - feat(ui): let Cinephage be installed as an app - @Watashi199
- [#877](https://github.com/Cinephage/Cinephage/pull/877) - feat(auth): two-factor sign-in - @Watashi199
- [#876](https://github.com/Cinephage/Cinephage/pull/876) - feat(requests): let admins offer resolutions to pick from - @Watashi199
- [#875](https://github.com/Cinephage/Cinephage/pull/875) - feat(settings): import from Radarr and Sonarr - @Watashi199
- [#874](https://github.com/Cinephage/Cinephage/pull/874) - feat(library): clean up what was watched, by rules that are off by default - @Watashi199
- [#873](https://github.com/Cinephage/Cinephage/pull/873) - feat(requests): turn Trakt and Plex watchlists into requests - @Watashi199
- [#872](https://github.com/Cinephage/Cinephage/pull/872) - feat(requests): let people report a problem with a title - @Watashi199
- [#871](https://github.com/Cinephage/Cinephage/pull/871) - feat(notifications): let every user set up their own notifications - @Watashi199
- [#870](https://github.com/Cinephage/Cinephage/pull/870) - feat(music): replace albums with better releases - @Watashi199
- [#869](https://github.com/Cinephage/Cinephage/pull/869) - feat(library): empty the recycle bin after a set number of days - @Watashi199
- [#868](https://github.com/Cinephage/Cinephage/pull/868) - fix(indexers): read VOSTFR as original audio and know every French dub tag - @Watashi199
{/* sync:open-prs:end */}

## Open issues

{/* sync:open-issues:start */}
_As of 24 December 2026 the tracker had 3 open issues (pull requests and automated dependency updates excluded)._

| Issue | Area | Type | Priority | Status | Subject |
|---|---|---|---|---|---|
| [#681](https://github.com/Cinephage/Cinephage/issues/681) | Indexers | Bug | High | Needs Info | Movies keep re-downloading |
| [#674](https://github.com/Cinephage/Cinephage/issues/674) | UI | Feature | Medium | - | Add lidarr, readarr and romarr replacement |
| [#636](https://github.com/Cinephage/Cinephage/issues/636) | Library | Feature | Medium | Pending | Ability to use IMDB instead of TMDB for TV Shows |
{/* sync:open-issues:end */}

## Following progress

- [Commits on `dev`](https://github.com/Cinephage/Cinephage/commits/dev) - work merged between releases.
- [Issue tracker](https://github.com/Cinephage/Cinephage/issues) - reported bugs and feature requests.
- [Getting help](/support/getting-help) - what to include in a report.
