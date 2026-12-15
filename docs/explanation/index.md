---
title: Explanation
description: "Why Cinephage works the way it does: the process model, the vocabulary, the search and scoring paths, and the trade-offs behind them."
---

# Explanation

The rest of this site tells you what to click. These pages tell you what happens after you click it, and why the code does it that way. They are written for people who are debugging a grab that did not happen, tuning a profile, or deciding whether this app fits their setup.

## What each page covers

| Page | Answers |
|---|---|
| [Architecture](/explanation/architecture) | How one Node process serves the UI, the API and the background work, and where each piece of code lives |
| [Concepts](/explanation/concepts) | What indexer, release, grab, import, profile, monitor, cutoff and the rest mean here, and which table backs each one |
| [Search system](/explanation/search-system) | What a search actually does: fan-out, timeouts, deduplication, parsing, ranking and the hand-off to a grab |
| [Quality scoring](/explanation/quality-scoring) | How thousands of candidates become one accepted release, and how an upgrade is decided |
| [Workers and tasks](/explanation/workers-and-tasks) | Which scheduled tasks exist, how they are scheduled, and what the worker pools do |
| [Design decisions](/explanation/design-decisions) | The trade-offs that shaped the build: one SQLite file, one container, the database as a queue, arr compatibility |

## How to read them

If you are new, read [Concepts](/explanation/concepts) first. Almost every confusing behaviour in the UI is a vocabulary problem: a monitored movie is not the same thing as a downloaded movie, a grabbed release is not an import, and a quality profile is not a file's quality.

If you are chasing a specific problem, the pages are ordered by how far down the pipeline they sit:

1. A search runs ([Search system](/explanation/search-system)).
2. Candidates are scored and one is accepted ([Quality scoring](/explanation/quality-scoring)).
3. The accepted release is sent to a client, downloaded and imported ([Concepts](/explanation/concepts) for the vocabulary, [Workers and tasks](/explanation/workers-and-tasks) for what scheduled the search).

## The pipeline in one picture

```text
monitored item
     │
     │  a task decides it is due        MonitoringScheduler
     ▼
search criteria built                  query + TMDB/IMDB IDs + title variants
     │
     │  fan-out to eligible indexers    SearchOrchestrator
     ▼
raw releases ─► dedupe ─► filter ─► parse ─► score
     │
     │  ranked list, best first
     ▼
grab decision pipeline                 sixteen stages, first rejection wins
     │
     ├── refused ──► rejection summary recorded, next candidate
     ▼
download client ─► queue item ─► import ─► library file
```

Each arrow is a place where something can fail silently unless you know where to look. The rejection summary in a monitoring history row's error text tells you which arrow broke. Everything else on these pages is detail behind that one sentence.

## The four things that are not the same thing

Most support threads reduce to one of these conflations:

- **Monitored vs downloaded.** Monitoring is a flag that makes an item eligible for automatic search. It downloads nothing by itself, and a monitored item with no file is normal.
- **Grabbed vs imported.** A grab is a row in the download queue. An import is a file on disk and a row in `movie_files` or `episode_files`. A completed download that never imported is a matching or permission problem, not a download problem.
- **Quality profile vs file quality.** The profile is a policy with a score table. A file's quality is what ffprobe found and what the parser could read from its name. They meet only in the scoring engine.
- **Search result vs stored release.** Indexer results are transient. Unless something is grabbed, refused by the grab decision pipeline, or held by a delay profile, nothing about a release is written to the database.

## What this section is not

- It is not a configuration guide. For that, use the [Integrations](/integrations) and [Quality](/quality) sections.
- It is not an API reference. Field names and endpoints are in [Reference](/reference).
- It is not a changelog. For what changed between versions, see [Releases](/support/releases).

## Log domains you will meet

Every log line carries a domain. Filtering the Logs page by domain is usually faster than grepping the whole file.

| Domain | Covers |
|---|---|
| `http` | Incoming requests, status codes, durations, correlation IDs |
| `auth` | Sessions, API keys, permission rejections |
| `system` | Service lifecycle, database initialisation, worker registry |
| `monitoring` | Scheduled tasks and the searches they run |
| `indexers` | Per-indexer searches, rejections, parsing and scoring |
| `downloads` | Grabs, queue transitions, client polling |
| `imports` | File moves, matching, destination paths, failures |
| `scans` | Library scans and folder reconciliation |
| `streams` | Streaming proxy and session resolution |
| `subtitles` | Provider searches, downloads, embedded track extraction |
| `livetv` | Accounts, channel sync, EPG |
| `client` | Browser-side reports submitted from the UI |

## Checking a claim against the source

These pages describe behaviour, and behaviour lives in specific files. If you want to confirm something — or you are reading this against a newer build — these are the places to look:

| Question | File |
|---|---|
| What middleware runs before a route? | `src/hooks.server.ts` |
| What does a table look like? | `src/lib/server/db/schema.ts` |
| What DDL actually runs on database initialisation? | `src/lib/server/db/schema-sync.ts` |
| Which tasks exist and how often do they run? | `src/lib/server/tasks/UnifiedTaskRegistry.ts` |
| How is concurrency capped? | `src/lib/server/workers/types.ts` |
| What refuses a grab? | `src/lib/server/filters/GrabDecisionPipeline.ts` |
| How are points assigned? | `src/lib/server/scoring/profiles.ts` |
| What does a search do in order? | `src/lib/server/indexers/search/SearchOrchestrator.ts` |

## Conventions

- UI paths are bold and use the actual labels, for example **Settings → Monitoring → Tasks**.
- File paths are in backticks and relative to the repository root, for example `src/lib/server/scoring/scorer.ts`.
- Database objects use their real names in lower snake case: tables like `download_queue`, columns like `min_score_increment`.
- A "release" is a search result. A "download" is a queue row. The pages keep that distinction even where the UI blurs it.

## Where the details live

These pages explain behaviour. Exact field names, endpoints and environment variables are in the reference section:

- [Database schema overview](/reference/database/schema-overview) and [table reference](/reference/database/table-reference) for the storage side.
- [API endpoints](/api) for the HTTP side.
- [Environment variables](/reference/environment-variables) for every override that affects tuning.
- [Indexer definitions](/reference/yaml/indexer-definitions) for the YAML format the search layer reads.

## A note on versioning

These pages describe the current application code rather than a pinned release. If you are reading
against an older build and a detail does not match, the [Checking a claim against the
source](#checking-a-claim-against-the-source) table is the place to start; [Releases](/support/releases)
carries the published versions.
