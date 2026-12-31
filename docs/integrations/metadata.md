---
title: Metadata providers
description: Configure TMDB, TVDB, and MusicBrainz, set locale and region, and understand how artwork and rate limits are handled.
---

# Metadata providers

Cinephage does not scrape. Every title, overview, poster, rating, and release window comes from a metadata API with a key you supply. TMDB is required for movies and TV; the rest are optional and narrow in scope.

## What each provider does

| Provider | Required | Used for |
|---|---|---|
| TMDB | Yes | Movies and TV: identity, titles, overviews, artwork, ratings, genres, collections, release dates, external ids, discover |
| TVDB | No | The broadcast schedule (air time, air days, network) that TMDB does not publish, and the aired-order [episode numbering](/libraries/tv#episode-numbering) |
| TVmaze | No | Episode numbering as released; no key required |
| OMDb | No | IMDb episode numbering, for series set to the IMDb ordering |
| MusicBrainz | No | Music: artist, release group, release, recording, and track identity |
| AniList | No | Anime enrichment, behind one toggle |
| MAL through Jikan | No | Anime enrichment; no key required |

Metadata is stored locally. Once a movie or series is added, its title, overview, and image paths live in the database, so a TMDB outage does not empty your library.

## TMDB

TMDB is the identity source. A movie or series without a TMDB id cannot be added, monitored, or searched.

### Get a key

1. Sign in at themoviedb.org and open **Settings → API**.
2. Request an API key for personal use.
3. Copy the **API Key (v3 auth)** value - the 32-character key, not the read access token.

### Enter it

1. Open **Settings → Connections → Metadata Providers**.
2. Select **TMDB** and paste the key.
3. Save. The key is validated on the next request; an invalid key produces `TMDB API Key not configured` or a 401 in the log.

The key is stored in the `settings` table under `tmdb_api_key`, encrypted with the instance master key. There is no environment variable for it, so a container restart does not re-seed it and a database restore brings it back.

:::danger
A missing or invalid TMDB key stops discovery, adding media, metadata refresh, and artwork. Existing library entries still display, because their metadata is already stored. Fix the key rather than re-adding media.
:::

### Locale and region

TMDB returns localized titles and overviews when asked. Three settings control what it is asked for:

| Setting | Where | Effect |
|---|---|---|
| **Metadata Language** | Settings → Library → Languages & subtitles | Language and region for titles, overviews, and artwork |
| **Region** | Settings → Library → Languages & subtitles | Two-letter country code for release dates and watch providers |
| **Show Original Titles by Default** | Settings → Library → Languages & subtitles | Displays the original title instead of the localized one when an item has no explicit preference |

A single movie or series can override the metadata language on its edit page. The override is stored on the item (`metadata_language`, `metadata_language_mode`, `metadata_language_value`), so changing the instance default later does not rewrite items that were set deliberately.

The Discover original-language filter is separate: it restricts discovery to titles produced in a chosen language, and is not a display preference.

### Rate limits and caching

TMDB's public limit is generous but not infinite, and a cold library scan will hit it.

- A `429` response is retried up to three times. `Retry-After` is honoured when present; otherwise the wait doubles from one second.
- Concurrent identical requests are collapsed into one in-flight request.
- Responses are cached in memory with per-endpoint lifetimes:

| Endpoint | Cache lifetime |
|---|---|
| Movie and TV details | 5 minutes |
| Search | 2 minutes |
| Discover | 1 minute |
| Season, collection | 10 minutes |
| Person | 1 hour |
| Now playing, upcoming | 1 hour |
| External ids | 24 hours |

A cached entry past its lifetime can still be served for up to 24 hours while a refresh runs, so a slow TMDB does not stall a page that has data.

### Artwork

Posters, backdrops, profile photos, and logos are fetched from `image.tmdb.org` and cached on disk under `DATA_DIR/cache/tmdb-images/<size>/`. The browser loads them from Cinephage at `/api/images/tmdb/{size}/{file}`, not from TMDB directly.

- Only the sizes TMDB publishes are accepted (`w45` through `original`, plus `h632`), and only a bare file name - no paths, no traversal.
- TMDB file names are content-addressed, so a cached file never goes stale and is served as immutable.
- If TMDB cannot be reached, the request redirects the browser to TMDB, which is no worse than the direct load it replaced.

Deleting the cache directory is safe; it refills on demand.

## TVDB

TVDB is optional and deliberately narrow. Its main job is the broadcast schedule: air time, air days, and network for a series, because TMDB has no air time field. It also supplies the aired-order numbering for series set to the TVDB [episode numbering](/libraries/tv#episode-numbering).

1. Create a TVDB v4 API key at thetvdb.com.
2. Enter it under **Settings → Connections → Metadata Providers → TVDB**. The form has no PIN field: the
   login call sends a subscriber PIN only if `tvdb_api_pin` is already present in the settings store.

The key is stored as `tvdb_api_key` (and a PIN, when set, as `tvdb_api_pin`), both encrypted. A v4 session token is cached for 12 hours and refreshed well inside its validity. Identity, overviews, and release windows stay TMDB's job - TVDB is never consulted for those.

Without a TVDB key, series have no air time. The calendar falls back to episode air dates from TMDB; reminders and "airs today" ordering lose precision but nothing breaks.

## Trakt

Trakt is optional. It supplies lists, not metadata: public lists for [smart lists](/libraries/smart-lists), and the watchlists users link to turn into [requests](/libraries/requests#watchlists).

1. Create an application on Trakt, with the redirect address shown under **Settings → Connections → Metadata Providers → Trakt**.
2. Copy its client ID and client secret there. Public lists only need the client ID.

The secret is stored encrypted.

## OMDb (IMDb numbering)

IMDb has no free API, so IMDb's season and episode numbering is read through OMDb. It is only used for series set to the IMDb [episode numbering](/libraries/tv#episode-numbering).

1. Request a key at omdbapi.com. The free tier allows 1,000 requests a day.
2. Enter it under **Settings → Connections → Metadata Providers → OMDb (IMDb numbering)**.

The key is stored encrypted and included in configuration backups. Without it, the IMDb numbering is shown as not configured and cannot be selected.

TVmaze, the other numbering source, needs no key. Its show id is looked up once (by TVDB or IMDb id) and kept on the series.

## MusicBrainz

Music libraries use MusicBrainz as the identity source: artist MBIDs, release groups, releases, recordings, and track positions. Albums and tracks are stored with their MBIDs so a re-scan can match without a fuzzy lookup.

MusicBrainz asks clients to identify themselves and to stay near one request per second per source
address. Cinephage sends a fixed `Cinephage/0.1.0` user agent with a contact URL and gates requests:

- The default minimum interval is 2.5 seconds per process (`MUSICBRAINZ_MIN_INTERVAL_MS`, minimum 1000).
- The gate is per process, not per request: a retry does not jump the queue it was throttled for.
- A `503` with a short retry hint is treated as load shedding and retried after a short wait; a `503` without one is treated as rate limiting and backs off for longer.

:::warning
If another client shares the same public address - Lidarr, Picard, a Jellyfin plugin - lower the interval rather than raising it. MusicBrainz counts by address and will decline every request from that address once the average is exceeded.
:::

## Anime enrichment

AniList and MAL (through the Jikan mirror) add anime-specific data: alternate title variants (romaji, English, native), cover and banner art, studio, country of origin, and anime-specific status. Both sit behind a single toggle under **Settings → Connections → Metadata Providers**, enabled by default (`animeEnrichmentEnabled`).

Neither provider replaces TMDB identity. They enrich an item that already has a TMDB id. Disabling the toggle stops the extra lookups; existing enriched fields stay as they are.

## Failure behaviour

| Condition | What happens |
|---|---|
| TMDB key missing | Requests throw `TMDB API Key not configured`; adding and refreshing media fails |
| TMDB key revoked | 401 responses; the same error surfaces in the UI and the log |
| TMDB rate limited | Transparent retry; a sustained limit slows scans rather than failing them |
| TVDB key missing or invalid | No air times; no error shown to users |
| MusicBrainz throttled | The request is delayed, then retried once; the import continues |
| Artwork fetch fails | The browser is redirected to TMDB, or the image is absent |

## Related

- [Environment variables](/reference/environment-variables) for instance configuration
- [Adding media](/getting-started/adding-media) for the first add flow
- [Discover](/libraries/discover) for catalogue filters driven by TMDB
