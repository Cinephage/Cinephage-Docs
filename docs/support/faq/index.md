---
title: Frequently asked questions
description: Every FAQ entry grouped by area, with the page that answers it and the settings each answer depends on.
---

# Frequently asked questions

The FAQ answers questions about how Cinephage behaves. Answers are written against the source, so
they name the setting that decides the outcome rather than describing the intent behind it.

Seven pages, grouped by the part of the app they touch:

| Page | Questions about |
|---|---|
| [General](/support/faq/general) | What the app is, what it replaces, licensing, accounts |
| [Installation](/support/faq/installation) | Docker, bare metal, data layout, updates, backups |
| [Configuration](/support/faq/configuration) | Environment variables, proxies, permissions, URLs |
| [Library](/support/faq/library) | Root folders, scans, matching, monitoring, the calendar |
| [Downloading](/support/faq/downloading) | Indexers, clients, categories, quality and upgrades |
| [Streaming](/support/faq/streaming) | Streaming indexers, `.strm` files, Live TV |
| [Troubleshooting](/support/faq/troubleshooting) | Startup, logs, recovery, hard limits |

## Asked most often

These come up in support more than anything else.

| Question | Answer |
|---|---|
| Why is the calendar empty? | [Library](/support/faq/library) - episodes need the series and the episode monitored |
| Why did nothing download after I added a movie? | [Downloading](/support/faq/downloading) - no indexer, no enabled client, or the profile allows no matching protocol |
| Why is my media not showing up after a scan? | [Library](/support/faq/library) - root folder not attached to a library, or files landed in Unmatched |
| Why can I not log in after a restart? | [Troubleshooting](/support/faq/troubleshooting) - `BETTER_AUTH_SECRET` changed |
| Why does the container start but do nothing? | [Troubleshooting](/support/faq/troubleshooting) - the database is created on the first request, not at boot |
| Why do the `.strm` files not play in Jellyfin? | [Streaming](/support/faq/streaming) - missing Media Streaming API key, or the server address is wrong |
| Why do files import to the wrong place? | [Downloading](/support/faq/downloading) - download client path mapping and category |
| Why does the login page reload instead of signing me in? | [Configuration](/support/faq/configuration) - `ORIGIN` and trusted proxy addresses |

## General

The questions people ask before committing to an install.

- What is Cinephage, and what does it replace?
- Is it free, and under what licence?
- Does it host or distribute media?
- Do I need a download client at all?
- Can I keep using tools that expect a Radarr or Sonarr API?
- How many people can use one instance?
- Do I need the Cinephage Network, and what does it send?

Read [General](/support/faq/general).

## Installation

Docker is the supported path; bare metal works and has its own requirements.

- What are the system requirements?
- Do I need Docker?
- Where does my data live in the container, and why can I not mount `/app`?
- What do the image tags mean?
- Does Cinephage update itself?
- How do I back up before an update, and how do I roll back?
- Can I run two instances against the same data?
- What is the default port, and how do I change it?

Read [Installation](/support/faq/installation).

## Configuration

Almost every "it works locally but not from my phone" question is answered here.

- What is the difference between `ORIGIN`, `BETTER_AUTH_URL` and the External URL setting?
- What happens if I lose or change `BETTER_AUTH_SECRET`?
- Why do `X-Forwarded-For` and client IPs not do what I expect?
- Why are files written with permissions my media server cannot read?
- How do `PUID` and `PGID` work?
- Can I serve Cinephage under a subpath?
- Where do I put the TMDB key?

Read [Configuration](/support/faq/configuration).

## Library

Root folders, libraries, scans, matching, and the calendar.

- What is the difference between a library and a root folder?
- How do I adopt a collection I already have on disk?
- Why are files landing in Unmatched Files?
- What does monitored actually change?
- Why does the calendar show no episodes?
- Can Cinephage write `.nfo` files and artwork for Jellyfin or Kodi?
- Should I copy, move, hardlink or symlink imports?
- How do I fix file names in bulk?

Read [Library](/support/faq/library).

## Downloading

From "nothing happens" to "the wrong release was grabbed".

- Why are no downloads starting?
- What is a quality profile, and how is it different from a custom format?
- What does the cutoff do, and what counts as an upgrade?
- Where do torrents land, and why does the category matter?
- What are Client Path and Local Path?
- Why is a finished download not imported?
- What are delay profiles for?
- Why was a release rejected?

Read [Downloading](/support/faq/downloading).

## Streaming

Streaming indexers, `.strm` files, and Live TV exports.

- How does streaming work without a download client?
- What is inside a `.strm` file, and can I share it?
- Why will Jellyfin or Kodi not play the `.strm` file?
- How does usenet streaming differ from torrent streaming?
- Why do streaming results rank below torrents?
- How do I get my channels into Jellyfin, Emby or Plex?
- Can Cinephage record Live TV?

Read [Streaming](/support/faq/streaming).

## Troubleshooting

When the app will not start, or something is beyond fixing from the UI.

- Where are the logs, and how do I get more of them?
- The app will not start. What do I check first?
- How do I restore a database backup?
- Why is my database file missing after the container starts?
- Can I use PostgreSQL?
- Can I route Cinephage through a VPN?
- Why is the UI slow with a large library?
- I forgot my password. How do I get back in?

Read [Troubleshooting](/support/faq/troubleshooting).

## If the answer is not here

The FAQ covers behaviour that is stable enough to document. For a bug, a crash, or a provider that changed its API, use [Help and support](/support) - the bug report page under **Settings → Monitoring** collects the version and log window a maintainer needs.
