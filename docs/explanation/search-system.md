---
title: How a search runs
description: "From a title and an ID to a ranked list of releases: query building, indexer fan-out, timeouts, deduplication, parsing and the hand-off to a grab."
---

# How a search runs

A search looks instant in the UI. Underneath it is a bounded fan-out across every eligible indexer, followed by several filtering passes, a parse and score of every survivor, and a decision about whether to accept any of them.

## Entry points

Three things trigger a search, and they differ only in options:

| Entry point | Code | Source flag |
|---|---|---|
| Interactive search in the UI | `GET /api/search` | `interactive` |
| Monitoring tasks (missing, upgrade, new episode) | `MonitoringSearchService` | `automatic` |
| Search on add | `src/lib/server/library/searchOnAdd/` | `automatic` |

All of them end in `IndexerManager.searchEnhanced()` or `SearchOrchestrator.search()`. The difference matters at two points: interactive searches use a longer timeout and are allowed to hit streaming indexers directly, and automatic searches skip releases that fail the profile's minimum score before they reach the grab loop.

## Building the query

A `SearchCriteria` object is assembled first: search type (`movie`, `tv`, `music`, `book`), a query title, TMDB and IMDB IDs when known, a year, a season/episode pointer, and `searchTitles` - the title variants list. Variants come from `AlternateTitleService`, which stores original titles and alternates in `alternate_titles`, so a film can be searched under its release title and its local title without a second request per indexer.

Before any indexer is touched, `enrichCriteriaWithIds()` fills in gaps: a missing IMDB or TVDB ID is looked up from TMDB (`/external_ids`), and the response is cached by the TMDB client. An ID search is much cheaper for the indexer than a title search, and it removes most title-matching errors.

## Which indexers run

`filterIndexers()` rejects indexers before they are queried and records why in `rejectedIndexers`, which the UI shows:

- Not enabled, or in backoff after repeated failures.
- Search type unsupported: the definition's capabilities have no movie/TV/music search, or its categories do not cover the type.
- The source is disabled for that indexer (`enable_automatic_search` or `enable_interactive_search` is off).
- Excluded by the scoring profile's indexer allowlist.
- Protocol not in the profile's `allowedProtocols` (interactive searches are allowed to reach streaming indexers regardless).
- The Streamer profile is active and the indexer is not the internal Cinephage Library indexer.

Rate limits and quotas are not part of this filter: they are applied per call in `searchIndexer()`, so a rate-limited indexer is skipped for that search rather than excluded from it.

Survivors are sorted by priority, lowest number first, so a fast, trusted indexer starts before a slow aggregator.

## Fan-out and timeouts

`executeSearches()` maps every eligible indexer to `searchIndexer()` and awaits `Promise.allSettled()`. One indexer failing or timing out never fails the search; its result is an empty list with an `error` string, and the rest of the results still come back.

Each indexer call is wrapped in four limits:

1. **Rate limit** - `HostRateLimiter.checkRateLimits()` consults the indexer's own limiter, or the per-indexer `rate_limit_per_minute` override. If the wait is longer than the per-indexer timeout, the indexer is skipped rather than queued. Nothing is counted at this point: every request that the search goes on to make books its own slot with `waitForRequestSlot()`, under the limit of the indexer and that of its host.
2. **Host concurrency** - `HostConcurrencyLimiter.acquire()` caps in-flight requests per host, so twenty Prowlarr-backed indexers sharing one instance do not open twenty sockets at once.
3. **Timeout** - `Promise.race()` against a timer. The default is `INDEXER_SEARCH_TIMEOUT_MS`, or 30 seconds; the interactive endpoint passes 45 seconds because a person is waiting and proxied indexers add latency. A search is made of many requests, so what the finished ones found by then is kept; only a search that found nothing in time comes back with an error.
4. **Abort** - when the timeout wins, an `AbortController` cancels the in-flight request and closes any headless browser it started, so the host slot is not held by a zombie.

Timeouts and aborts are not recorded as indexer failures. Real errors are, and repeated failures push the indexer into backoff. A response that says the API quota is exhausted disables the indexer until the quota is expected to reset, since that is an authoritative answer rather than a transient fault.

## Tiered search per indexer

Each indexer gets an ID attempt before a title attempt:

1. If the criteria carry IDs the definition supports, search by ID only.
2. For movies on a non-Prowlarr indexer, if that returns nothing, retry once with the IDs and no year or query - some Newznab instances over-constrain when both are present.
3. If the ID search returned nothing usable and a title is available, run the title search and keep both result sets.
4. If the indexer supports no IDs, go straight to the title search.

Title searches try the variants the definition declares - standard, European and compact episode formats for TV, absolute numbering for anime - and stop early when a variant produces results, except in the anime case where the absolute search runs in addition.

## Parsing

Every returned release is parsed by `ReleaseParser`. The parser extracts resolution, source, codec, audio channels and codec, HDR formats, language tags, release group, edition, and TV episode information including season packs and multi-episode files. Everything downstream - filters, scoring, size checks, upgrade comparisons - works on those parsed attributes, not on the raw string.

A release that parses badly is not necessarily dropped, but it scores badly: an unknown resolution earns fewer points than a detected one.

## Deduplication

`ReleaseDeduplicator` makes a single pass with a key chosen by what the release actually is:

| Condition | Key |
|---|---|
| Has an info hash | `hash:<hash>` |
| Magnet URL with a hash | extracted hash |
| Streaming | `streaming:<guid>` |
| Usenet | `usenet:<guid>` |
| Torrent with neither | normalised title, year and resolution |

For a duplicate, the survivor is chosen by seeders, then size, then publish date, and the other indexer names are merged into `sourceIndexers` so the UI can show every indexer that had the release. Year and resolution are part of the fallback key deliberately: without them, `Movie (1994)` and `Movie (2019)` normalise to the same string and one film disappears. On the enhanced path a second pass (`deduplicateEnhanced()`) runs after enrichment and prefers fewer rejections, then the higher-priority indexer (lower number), then higher total score, falling back to seeders, size and publish date.

## Filtering passes

After deduplication, releases are filtered in this order, each pass recording a count for the UI's search diagnostics:

1. **Blocklist** - info hash, GUID or title matches a `blocklist` row. Interactive searches keep the release but annotate it as blocklisted so it can be shown with a badge.
2. **Season/episode** - for TV searches, drop releases for the wrong season or episode, keep packs that contain the target episode, and apply per-indexer feature flags when a definition says it handles packs differently.
3. **Category** - drop releases filed in a category that contradicts the search type. Skipped for season-only searches, because pack categories are unreliable.
4. **Non-video artifacts** - soundtracks, samples, extras and similar by title pattern.
5. **ID or title match** - a hard check that the release actually refers to the requested title and year, with a title-containment fallback for releases that carry no IDs.

## Two ranking paths

Which of these runs depends on whether the caller asked for enrichment.

**Ranking only** (`search()`): after the filters, releases get a language boost and an audio-preference boost, then `ReleaseRanker.rank()` computes a weighted score - seeders 0.4, freshness 0.2, detected quality 0.25, size 0.15 - and sorts descending. This is cheap and is what a plain listing uses.

**Enrichment** (`searchEnhanced()`): every surviving release is parsed, scored against the active scoring profile, optionally matched to a TMDB entry, and optionally filtered. `ReleaseEnricher` runs parse → score → match → filter in that order, so the expensive TMDB calls only happen for releases that already passed the cheap checks.

`search()` caches raw indexer results for five minutes, keyed by criteria and by the protocol/indexer filters in the cache key. `searchEnhanced()` caches its raw indexer results for five minutes too, but only for interactive searches; automatic enhanced searches always query the indexers. Everything after the raw results - blocklist state, scoring profile, language preference, limits - is re-run on cache hits, because those can change between two searches a minute apart.

## From ranked list to grab

An automatic search walks the ranked list in order and tries to grab the first release that passes. It is not a single pick:

1. Skip blocklisted releases.
2. Reject a release whose parsed name is a TV episode when the target is a movie. This is what stops `Doom.Patrol.S03E06.1917.Patrol` being grabbed for the film `1917`.
3. Call `grabRelease()`, which forwards to `GrabService.grab()`.
4. If the grab is refused, record the rejection type and try the next candidate.

So "found releases, grabbed nothing" almost always means every candidate was refused by a stage of the [grab decision pipeline](/explanation/quality-scoring), and the rejection breakdown in the error text tells you which stage. The monitoring history row keeps `releasesFound`, `releaseGrabbed`, `indexersQueried` and the error text, so a single search can be audited after the fact.

## Reading a search result

The search response carries more than the list:

- `totalResults` - everything the indexers returned, before filtering.
- `filterBreakdown` - how many survived dedup, season/episode, category, non-video and ID/title checks.
- `rejectedCount` and `rejectedIndexers` - how many releases and which indexers were excluded, with reasons.
- `fromCache` and `searchTimeMs` - whether the raw results were cached and how long the whole call took.

When a search returns nothing, those fields distinguish "no indexer answered" from "indexers answered and every candidate was filtered".
