---
title: Help and support
description: Find the answer yourself, report a bug with the data maintainers need, or ask on Discord.
---

# Help and support

Most problems on a self-hosted install come from three places: a missing environment variable, a path Cinephage cannot see from inside its container, or a monitored flag that was never set. The pages below are ordered by how often they resolve a question before anyone has to ask it.

## Start here

| What you are looking at | Where to go |
|---|---|
| A question about installing, configuring or running Cinephage | [FAQ](/support/faq) |
| Something is broken and you want steps | [Troubleshooting](/system/troubleshooting) |
| A specific symptom during setup or first run | [Troubleshooting FAQ](/support/faq/troubleshooting) |
| What changed in a release | [Releases](/support/releases) |
| What is planned | [Roadmap](/support/roadmap) |
| How to phrase a good report | [Getting help](/support/getting-help) |

The FAQ is split by area rather than by symptom, because most answers turn on one setting:

| Area | Covers |
|---|---|
| [General](/support/faq/general) | What the app is, what it replaces, licensing, multi-user |
| [Installation](/support/faq/installation) | Docker versus bare metal, data layout, updates, backups |
| [Configuration](/support/faq/configuration) | `ORIGIN`, `BETTER_AUTH_SECRET`, reverse proxies, permissions |
| [Library](/support/faq/library) | Root folders, scans, matching, monitoring, the calendar |
| [Downloading](/support/faq/downloading) | Indexers, download clients, categories, quality profiles |
| [Streaming](/support/faq/streaming) | Streaming indexers, `.strm` files, Live TV exports |
| [Troubleshooting](/support/faq/troubleshooting) | Logs, startup failures, recovery, limits |

## The rest of the documentation

Support is the last section of the site. If you have not read the others, these are the pages a support question usually sends you back to:

| Section | Why it matters here |
|---|---|
| [Getting started](/getting-started) | Requirements, installation, the first run and adding media |
| [Libraries](/libraries) | How titles, files, monitoring and the calendar relate |
| [Integrations](/integrations) | Indexers, download clients, media servers, subtitles, notifications |
| [Quality](/quality) | Profiles, custom formats, scoring, delay profiles, naming |
| [Live TV](/live-tv) | Accounts, channels, EPG and exports |
| [System](/system) | Settings, users, tasks, backups, performance, migration |
| [Reference](/reference) | Environment variables, the API, YAML definitions, the schema |
| [Explanation](/explanation) | How search, scoring and the workers actually work |

## Before you ask

Cinephage writes everything you need into its own logs, so a report usually fails for one of two reasons: the version is missing, or the log excerpt starts after the interesting part.

1. Note the version. It is printed at the bottom of the sidebar, and `GET /api/ready` returns it alongside a readiness status; `GET /api/health` reports database health and uptime, and `GET /api/system/status` lists each background service.
2. Note what you did, in order, and what you expected instead.
3. Grab the log lines around the failure. The live viewer is under **Settings → Monitoring → Logs**; the same entries are persisted to `<data dir>/logs/app-YYYY-MM-DD.jsonl` as JSON lines.
4. Sanitize anything you paste. API keys, indexer passkeys, tracker cookies and NNTP credentials all appear in logs when redaction is turned off (`LOG_SENSITIVE=true`), so check before posting.

## Reading an error page

A SvelteKit error page in Cinephage shows an **Error ID** with a copy button. That value is the request's support ID: the same string appears in every log entry for that request, and it is also returned in the `x-support-id` response header.

That makes the Error ID the most useful thing on the page. Pasting it into a report lets someone pull the exact log window instead of guessing from a screenshot - which is what the bug report page does when you start from an error.

## Reporting a bug

The **Report a Bug** page under **Settings → Monitoring** assembles a report from the running instance: version and commit, deployment type, operating system, and a log excerpt you scope by area and filter word. You can copy each block into the matching field of the GitHub issue form, or download the full log file and drag it into the issue.

Use it rather than assembling a report by hand. It fills in the two fields maintainers ask for first - the exact build and the log window - and it prompts for the dropdowns the issue form requires (deployment type and operating system).

Report bugs at [github.com/Cinephage/Cinephage/issues](https://github.com/Cinephage/Cinephage/issues). Include one problem per issue; a report that mixes three symptoms usually gets triaged as none of them.

## Is it already known?

Before opening an issue, two checks save a round trip:

- Search the issue tracker for the error text, not the symptom. The message in your log is usually more specific than "import fails".
- Read the [Releases](/support/releases) page for the version you are on and the one after it. A behaviour that changed between releases looks like a regression if you upgraded without reading.

The [Roadmap](/support/roadmap) lists what is planned. Something that is on the roadmap is not a bug; something that is listed as not planned is worth discussing before you file it.

## Discord

The [Discord server](https://discord.gg/scGCBTSWEt) is where quick questions go: a setting you cannot find, a client that will not connect, an indexer that behaves differently than the log suggests. It is chat, not a knowledge base - if an answer there solves your problem, consider whether the FAQ should say it, and open an issue or a pull request.

Two house rules keep it useful: do not paste credentials or `.strm` URLs with the key intact, and do not ask for help obtaining content. Cinephage is a management tool and the community is built around configuring it.

## Reading a log line

Persisted logs are JSON lines, one object per event, and the fields are stable enough to filter on:

| Field | Meaning |
|---|---|
| `level` | `debug`, `info`, `warn` or `error` |
| `logDomain` | Which subsystem wrote it: `system`, `http`, `auth`, and so on |
| `msg` | The human-readable message |
| `supportId` | The ID from the error page; the same value appears on every line for that request |
| `correlationId` / `requestId` | Tie a request to the work it triggered |
| `path` / `method` | The HTTP request, for `http` entries |
| `data` / `err` | Structured fields and error details |

The Logs page searches all of these, so pasting a support ID into the search box reduces the view to one request. That is faster than scrolling to a timestamp, and it is the reason the Error ID exists.

```bash
# the same thing from a shell, on the mounted config volume
grep '"level":"error"' ./config/data/logs/app-2026-12-13.jsonl | tail -20
```

## Version and build

Two values identify a build, and both appear in a bug report:

- **Version** - the release, shown at the bottom of the sidebar and returned by `GET /api/ready`. A source checkout that was never packaged reports `dev-local`.
- **Commit** - the short git SHA the image was built from, taken from `APP_COMMIT`. Containers have it; a plain `node` run from a checkout reports `unknown`.

If you are on `dev` or a `dev-YYYYMMDD-RUN` image, quote both. Two `dev` images a day apart behave differently, and the commit is the only way to tell them apart.

## Contributing an answer

The FAQ is written from the source, which means it goes stale when behaviour changes. If you find an answer that no longer matches what the app does, an issue saying so is worth more than a workaround in Discord - and a pull request against the docs is better still.

Code contributions follow `CONTRIBUTING.md` in the repository: branch from `dev`, keep a change focused, and include the reproduction. The AI-assistance disclosure in the README applies to contributions as much as to the app itself; say what you used.

## Security issues

Do not open a public issue for a vulnerability. Use GitHub's private vulnerability reporting on the repository, or a private security advisory, with the reproduction steps and the impact you believe it has. The policy in `SECURITY.md` covers the response timeline.

## What support cannot do

Two categories of question have no answer here, because the answer lives outside the app:

- **Credentials and access.** Indexer accounts, IPTV portal subscriptions, debrid plans and private tracker invitations are yours. If a provider rejects your login, Cinephage can only report what the provider said.
- **Content availability.** Cinephage does not host, store or distribute media. It searches the sources you configured and files what they return. A title that no indexer carries is not a bug.

Everything else - the search behaviour, the import rules, the scoring, the database - is documented from the source, and the [reference](/reference) section is the place to check before concluding something is undocumented.
