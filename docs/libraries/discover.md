---
title: Discover
description: Browsing and filtering the TMDB catalogue in Cinephage, and adding titles from it.
---

# Discover

Discover is the catalogue: TMDB for movies and TV, Deezer charts for music. It is where a title enters the library, and it is the only place in the app where you can look at things you do not own.

![Discover with rows of posters for films in theaters and trending titles](/img/screens/discover.webp)

## What Discover is not

Discover is not a search across your library. The search box on a library page filters the rows you already have by title; Discover searches upstream catalogues and knows nothing about your files except which titles are already in the library.

The practical consequence: if a title is in your library and you want to find it, use the library search. If you want to find something to add - or see whether the thing you are about to add already exists - use Discover.

## The default view

Opening Discover with no filters shows curated rows rather than a flat grid:

| Row | Source |
|---|---|
| In Theaters | TMDB now playing |
| Trending This Week | TMDB trending, weekly window |
| Popular Movies / Top Rated Movies | TMDB discover, sorted by popularity or rating |
| Popular TV Shows / Top Rated TV Shows | The same for TV |
| Top albums / Top artists / Top tracks | Deezer charts, on the music tab (the default dashboard shows a **Top albums** row when Deezer returns one) |

Any filter takes you out of the curated view and into the grid. The **Hide items in library** toggle applies to both views and is remembered in the URL, so a link you share carries the same exclusions.

## Tabs

The type switch has four values: **All**, **Movies**, **TV Shows**, **Music**. All and Music pick their own sourcing - All mixes TMDB movies and TV, Music is Deezer with MusicBrainz as the search fallback.

## Filters

Filters live in a panel on the left (a drawer on mobile). The panel has four groups, plus the type tabs above the grid:

| Group | Filters |
|---|---|
| Sort | Most Popular, Highest Rated, Newest Releases, Highest Revenue (movies only) |
| Content | Genres (include, with **Match any** / **Match all**), Seasonal presets, Keywords (include and exclude), Original Language, Content Rating (movies only) |
| Release | Release Status (movies only), Release Year range, Min Rating |
| Availability | Watch Providers (any or all), Networks (TV only) |

Every applied filter appears as a chip above the grid, and each chip can be removed on its own. The whole state is in the URL, which is why filtering survives a back-button press and why a filtered view can be bookmarked.

:::note
Content Rating is a movie concept. The panel says so, and the filter is not applied on the TV tab - an empty TV grid with a rating filter set is a filter that never ran, not a filter that matched nothing.
:::

### Release Status

**Release Status** keeps the movies whose card shows one of the statuses you select: available
digitally, by streaming or on disc, in theaters, released, or still to come. A movie has exactly one
status at a time, so selecting several shows the movies that have any of them.

The status follows the release dates of your region. For a movie without dates there, the dates of
other countries are used, as on its card. The filter exists for movies only: on the **All** tab it
leaves out every series, and with a **Networks** filter it finds nothing.

TMDB does not know these statuses, so Cinephage sorts out each page of results itself. The number of
results above the grid can therefore be higher than the number of movies you get to see.

### Watch Providers

**Watch Providers** answers "what can I stream this on", not "will Cinephage download it". It is a TMDB availability filter for the instance region, and it has no effect on acquisition: a title you can stream on a service is still grabbed from an indexer if you add it.

The region is not chosen here. It comes from **Settings → Library → Languages & subtitles → Region**, the two-letter country code that also drives release dates. Change that and both the provider list and the release dates move.

## Where to Watch

On a movie or series page, **Where to Watch** lists the providers that carry the title in your region, with the offer type. It is the same data as the filter, applied to one title.

The useful pattern before adding something obscure: check **Where to Watch** first. If the only offer is a service you do not have and the title has no digital release yet, a grab will sit at zero until one exists, however the profile is configured.

## Searching

The search field on Discover searches the catalogue in the scope of the active type tab: with **All** selected it queries TMDB's multi search and returns movies, TV shows and music together (music joins for queries of three characters or more), while the **Movies**, **TV Shows** and **Music** tabs narrow it to that kind alone. The result count is for the term.

Results are paged. Filters stay in the URL while you search but do not narrow the results - only the type tab and **Hide items in library** apply. Clear the search to get the filtered grid back, which is the normal way to answer "is there a 1990s French crime film I have not got": search broad, then filter.

The search is not the same as the global search in the application header. That one looks across pages, your library and TMDB together, and is a navigation tool; Discover search is a catalogue query with results you can act on.

## What a title shows before you add it

Every tile and detail page reports library state, so you never need to check two places:

| State | Meaning |
|---|---|
| Add to Library | Not in the library; the add dialog is available |
| Available in Library | Owned; the button becomes a link into the library |
| Monitored | Owned and monitored |
| Already requested | A request exists; the request button shows its status |

Availability is checked per title when the page renders, so a stale tab can show an old state. Reloading the page is enough; the add itself is idempotent and reports duplicates rather than creating them.

## Sorting and library awareness

Sort applies to the grid, not the curated rows: **Most Popular**, **Highest Rated**, **Newest Releases** and **Highest Revenue**, the last being movie-only. TV has no revenue sort because TMDB does not report it, and music has no sort at all - the chart order is the order.

**Hide items in library** is the other half of library awareness. It is a display toggle with a real use: with it on, a filtered view of "everything from the 90s I do not own" stays a list of things to add rather than a list you have to scan yourself.

## Adding from Discover

Two paths, both ending in the same add dialog described in [Movies](/libraries/movies) and [TV shows](/libraries/tv):

**Single title.** Open the title, choose **Add to Library**, set root folder, quality profile, monitoring scope and the rest, then confirm. The secondary button, **Add + Manual Search**, adds without searching.

**Batch.** Turn on selection mode (**Select multiple to add at once**), tick titles, then **Add N to Library** (the button reads the number, e.g. **Add 4 to Library**). The batch dialog applies shared options - root folder, quality profile, monitored, monitor scope and series type for the TV titles, season folders, search immediately, subtitle downloads - and then adds each title in turn with per-item progress. Titles already in the library are reported as skipped rather than duplicated, and the toast reports both the added and the skipped count. A batch where nothing was new says so instead of claiming success.

:::tip
Leaving **Search immediately** off for a batch and letting the Missing Content Search task find them is gentler on indexers and on rate limits, and produces one predictable Activity burst instead of a dozen concurrent searches.
:::

## Picking a release yourself

Discover adds the title, not the file. If you want to choose the release, add the title without searching, then use **Manual search** on the detail page in the library. That opens interactive search with every candidate, its score and its rejection reason.

## Music in Discover

The music tab is different in two ways worth knowing:

- **Browsing** is Deezer charts - albums, artists and tracks - because Deezer answers in a few hundred milliseconds where MusicBrainz is gated to roughly one request per second.
- **Searching** tries Deezer first and falls back to MusicBrainz. Rows from Deezer carry no MusicBrainz id and resolve one when you open them.

Adding an album from Discover stores the MusicBrainz release group, so the library row is the same row you would get from **Add music** or from a smart list. Once it is in the library, all metadata and monitoring behaviour is the library's, not Deezer's.

**Import playlist** sits above the music shelves. It takes a YouTube, Spotify or Deezer playlist link, matches each song to an album, and shows the proposed albums with what matched and what could not, so you can pick the ones to add before anything enters the library.

## When the catalogue looks empty

| Symptom | Cause |
|---|---|
| "Configure your TMDB API key to browse and discover movies and TV shows." | No TMDB key: set one under **Settings → Connections → Metadata Providers** |
| Grid empty with filters set | Filters exclude everything - clear them with the chip row |
| Everything shows as already in library | **Hide items in library** is on |
| Music tab empty | Deezer returned nothing for the selected chart genre |
| Providers list empty for a title | The title has no offers in the configured region |

The TMDB key is required for the whole catalogue: without it Discover, the metadata refresh, and adding anything to a library all stop. See [Metadata providers](/integrations/metadata).
