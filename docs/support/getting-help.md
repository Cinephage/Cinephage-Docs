---
title: Getting help
description: Where to ask, what to include, and how to pull the version, logs and support ID that make a Cinephage problem diagnosable.
---

# Getting help

A report that says "searches return nothing" cannot be answered. A report that says which version, which indexer, which task and which rejection type can usually be answered in one reply. This page is about producing the second kind.

## Where to ask

| Channel | Use it for | Link |
|---|---|---|
| Discord | Quick questions, setup help, "is this expected?" | [discord.gg/scGCBTSWEt](https://discord.gg/scGCBTSWEt) |
| GitHub Issues | Reproducible bugs, feature requests, indexer requests | [github.com/Cinephage/Cinephage](https://github.com/Cinephage/Cinephage) → Issues |
| This site | Configuration and behaviour reference | Start at [Support](/support) |

Discord is better for a conversation where the first answer is "what does your log say". GitHub is better for anything that needs to be tracked or fixed, because a chat thread disappears and an issue does not.

Do not open an issue and then also paste it into Discord asking for a faster answer. Pick one, and add information there.

## Before you post

1. **Confirm the version.** If you are not on the latest release, say which version you are on rather than upgrading mid-investigation and losing the state.
2. **Reproduce it once more, deliberately.** Note the exact screen, the exact button, and the time. "It did not work yesterday" is not reproducible; "pressing Search on this movie at 14:32 returned 0 results from 6 indexers" is.
3. **Check the task or item history before the log.** Most pipeline problems are recorded per item: `releasesFound`, the grabbed release, the rejection type, the error text.
4. **Change one thing at a time.** If you alter the profile, the indexer and the download client in one go, the next report is about three variables.
5. **Search existing issues.** Duplicates get closed, not answered.

## What to include

| Item | Where to get it |
|---|---|
| Version and commit | Sidebar footer for the version, `GET /api/health` for the version, or the bug reporter for both version and commit |
| Deployment method | Docker, Docker Compose, bare metal, NAS package |
| Host OS and architecture | e.g. Debian 12 on x86_64, or Synology DSM 7 on arm64 |
| Exact steps | Numbered, starting from a page you can name |
| Expected vs actual | One sentence each |
| Logs | In-app Logs page, the bug reporter output, or container logs |
| Support ID | Shown on error pages and in log entries for failing requests |
| Browser console | For UI problems only: DevTools, Console tab, reproduce, copy errors |

Screenshots help for layout problems and are useless for pipeline problems. A screenshot of "0 results" with no log excerpt does not add information.

## Find your version

The version string sits at the bottom of the sidebar and is read from `GET /api/system/status`. The same value is in `GET /api/health`, together with the database status and uptime:

```bash
curl -s http://localhost:3000/api/health
```

```json
{
  "status": "healthy",
  "version": "0.18.4",
  "runtime": { "uptimeSeconds": 4211, "servicesStarted": true },
  "checks": { "database": { "status": "healthy", "latencyMs": 1 } }
}
```

`status: "starting"` means the process is up but background services have not finished initialising. That distinction matters in reports: a search that fails two seconds after a restart is not the same bug as one that fails an hour later.

## Get the logs

### In the app

Settings → Monitoring → Logs shows the persisted log history with a domain filter and a level filter. Each HTTP entry carries its request path, status, request ID and support ID, which is enough to correlate a UI action with the server work it caused.

### With the bug reporter

The built-in reporter assembles the technical half of a report:

- The bug icon in the sidebar (admin accounts).
- **Report this problem** on an error page.
- Settings → Monitoring → Report a Bug.

It collects version and commit, OS, and a scoped slice of log history, then gives you a block to paste into an issue and an optional full-log file to attach. The log scopes are:

| Scope | Contents |
|---|---|
| Relevant, with a support ID | Every entry sharing that ID, plus entries sharing its request and correlation IDs |
| Relevant, with an area | Warnings and errors from that area's log domains over 24 hours |
| Errors | Warnings and errors from every domain over 24 hours |
| All | The full persisted history, trimmed to a character budget |

Log lines are redacted when they are written. The reporter applies the same redaction again before assembling the block, so a pasted report should not contain credentials - but check before you post, especially if you added lines manually.

### From the container

```bash
# Docker
docker logs cinephage --tail 200 2>&1

# Docker Compose
docker compose logs cinephage --tail 200

# systemd
journalctl -u cinephage -n 200
```

Save the output to a file and attach it rather than pasting thousands of lines into a chat message.

## Support IDs

Every request gets a correlation ID and a support ID. The support ID is what ties a visible failure to the server-side detail:

- Error pages show it as the Error ID, with a copy button.
- The Logs page shows it per entry and lets you copy it as `issue:<id>`.
- The bug reporter uses it to pull the whole correlation web for that failure rather than a single line.

If a page failed with an Error ID and you report the problem without it, the first reply will ask for it. Include it in the title or the first line.

## Filing a bug

The bug template asks for the fields below. Fill them in rather than deleting sections:

| Field | Notes |
|---|---|
| Affected area | UI, API, indexers/search, download clients, library, subtitles, monitoring, database, deployment |
| Severity | Critical means crash, data loss or security; "the feature I want is missing" is not critical |
| Steps to reproduce | Numbered, from a named page |
| Expected / actual | Separate fields, both required |
| Deployment and OS | Both are dropdowns for a reason; behaviour differs by host |
| Version | Number or commit hash |
| Logs | The bug reporter block, or a log excerpt covering the failure |
| Browser console | UI issues only |

## Indexer requests

A tracker that is missing or broken has its own template. Include:

- The site's base URL and whether it requires a login.
- Which content types it covers: movies, TV, music, books.
- Whether it is Newznab/Torznab, or a site that needs a definition.
- Whether it works behind Cloudflare, and whether Prowlarr or Jackett already supports it.

The last point matters: if Prowlarr has a working definition, attaching the tracker through the Prowlarr sync is often faster than writing a new definition.

## What not to post

- API keys, indexer passkeys, tracker cookies, session cookies, or the contents of `.env`.
- Full magnet links or download URLs from private trackers - they can carry your passkey.
- Screenshots of logs when text would do; text can be searched and quoted.

If you realise after posting that you included a credential, rotate it. Deleting the message is not enough - issues and chat history are cached and indexed.

## When nothing happens

- **A monitored movie never downloaded.** Check that the `missing` task is enabled and has run, then the item's monitoring history for the rejection type. See [Workers and tasks](/explanation/workers-and-tasks).
- **A search returns nothing at all.** Check the indexer is enabled for the search source, then the rejected-indexer reasons in the search response. See [How a search runs](/explanation/search-system).
- **A download completed but never imported.** Check the queue item's status and the import log domain, then look for the file under [Unmatched](/libraries/unmatched).
- **Everything is slow after a restart.** Services initialise in the background and scheduled tasks wait out a five-minute grace period. Check `/api/ready` before assuming a fault.

## Related reading

- [Troubleshooting](/system/troubleshooting) for symptom-to-cause tables.
- [FAQ](/support/faq), and the specific pages for [installation](/support/faq/installation), [configuration](/support/faq/configuration), [library](/support/faq/library), [downloading](/support/faq/downloading), [streaming](/support/faq/streaming) and [troubleshooting](/support/faq/troubleshooting).
- [Tasks and logs](/system/tasks-and-logs) for the in-app views.
- [Environment variables](/reference/environment-variables) before changing anything in `.env`.
- [Releases](/support/releases) to check whether your problem is already fixed.
