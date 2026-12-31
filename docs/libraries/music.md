---
title: Music
description: Artist and album libraries in Cinephage - monitoring, album completeness and how music grabs differ.
---

# Music

Music is artist-first. The library stores an artist row (MusicBrainz artist id, name, monitoring, quality profile), an album row per release group (release-group MBID, title, year, primary type, release date, cover, monitoring), and a track row per track with the files attached to it.

![Music library in the albums view, with completeness badges](/img/screens/music.webp)

## The three views

**Library → Music** has three views over the same data, switched from the **Type** menu in the header:

| View | One row per | Row shows |
|---|---|---|
| Artists | Artist | Badge with `albums with files / albums in library`, plus monitoring |
| Albums | Album | Type, year, file state, track count, quality profile |
| Songs | Track | Album, track number, file state |

The library search box searches all three levels at once (**Search artists, albums, songs…**) and groups the hits under Artists, Albums and Songs headings.

The artist badge is the completeness number people actually read: `4/9` means four of that artist's nine library albums have a file or a stream source. It counts **albums**, not tracks. An album counts as present when `has_file` is set or the album is served by a stream (`stream_source`), so a stream-backed album does not drag the number down.

An album is "missing" when it has no file **and** no stream source. That is the same set the header counters and the `file=missing` filter use, so the number on the badge and the list you get when you click it agree.

## Adding music

**Add music** opens a MusicBrainz search with three modes - **Artist**, **Album**, **Song**:

- **Add album** adds one release group, picking a primary release for the edition facts (label, catalog number, barcode, country, media count, track count).
- **Add discography** adds the artist and then works through its release groups, reporting progress as `Adding <artist>: N album(s) so far, M left in this pass.` A large discography takes several passes; the artist appears immediately and the albums arrive behind it.
- **Add its album** on a song row adds the release group the track belongs to, because songs are not library rows.

Each add takes a monitored flag, a quality profile (blank inherits, see below) and a **Search immediately** option with the same meaning as everywhere else: search after adding, or don't.

:::note
MusicBrainz is rate-limited to roughly one request per second, and the client waits rather than failing. A first import of a many-album artist is slow by design; the alternative is an IP ban, which is slower.
:::

## Monitoring and profiles

Two levels carry monitoring: the artist and the album. Album monitoring is what the release search, the missing search and the calendar read. Artist monitoring is what the discography and "add missing albums" flows use as a scope.

The quality profile is resolved in this order, first non-null wins:

1. the album's own profile
2. the artist's profile
3. the library's profile
4. the instance default music profile

That order is why an album added through an artist inherits the artist's profile without any extra click.

Music profiles are a separate table from video profiles. They are never offered as a movie or TV profile, and a video profile's score means nothing to an album.

### The audio ladder

A music profile is an ordered list of tiers, best first, plus a switch: **Accept lower tiers when nothing higher matches**. The built-in default is called **Lossless first**:

| Tier | Accepts |
|---|---|
| Lossless 24-bit | Lossless formats at 24-bit depth |
| Lossless | Any lossless format (FLAC, ALAC, WAV) |
| High-bitrate lossy | MP3/AAC at 256 kbps or better |
| Lossy | MP3, AAC, OGG, Opus of any bitrate |
| Streaming | A stream, not a file |

Two things follow from that shape:

- The ladder is ordered, so a profile can prefer hi-res and still take a 320 kbps MP3 when nothing better exists - but only if fallback is enabled.
- The streaming tier is matched by protocol, not by a codec in the name. A profile without a streaming tier refuses streaming releases outright, which is the intended way to keep the library file-only.

### Replacing albums you already have

**Replace albums you already have** on a music profile names the tier to upgrade to. It is **Never** by default.

With a tier chosen, the upgrade search looks for a better release of monitored albums whose files are below it. Only releases above what the files are worth are grabbed, and on import a track is replaced only when the new file is better. The download is copied, so it keeps seeding. Replaced files go to the recycle bin when it is on.

## How a music grab differs from a movie grab

The two pipelines share the download client layer and the queue. They do not share the selection logic, and the differences are the useful part:

| Step | Movie grab | Music grab |
|---|---|---|
| What is searched | One movie, all eligible indexers | One album, indexers plus Soulseek when slskd is configured |
| First filter | Title/year relevance, category | Title relevance to **this album** - a well-seeded release of a different album by the same artist is rejected |
| Grading | Custom formats and a 0–1000 score | The profile's tier ladder, one rung per candidate |
| Tie-breaks | Score, then seeders | Relevance, then audio category, then seeders, then size |
| Accept condition | Score ≥ minimum, size in bounds, protocol allowed | A tier matched, size in bounds, protocol allowed |
| Duplicate guard | Existing file vs candidate upgrade decision | Refuses a second grab while one is in flight for the album |
| Result | Movie file | Album folder, tracks matched per disc and track number |

The relevance floor is the detail that matters most in practice. Without it, searching "Discovery" returns "Human After All" with more seeders and a naive sort grabs the wrong record. Music candidates below the floor are still shown in interactive search, marked as such, so a genuinely mis-titled release is not invisible.

Grabs are per album. There is no "grab the discography" operation that downloads ten albums in one queue row; **Search missing albums** issues one search per missing album and reports aggregate progress.

A music grab also ends differently: the import matches files to the stored tracklist by disc and track number, so a folder with sloppy filenames still lands correctly, and anything the importer cannot place is recorded as a scan issue rather than guessed onto a track.

## Missing albums

Two searches, two different jobs:

| Action | Where | What it does |
|---|---|---|
| **Search missing** | Library header, on the Albums view | Every monitored album with no file, searched as a batch, with progress |
| **Search missing albums** | Artist page | The same, scoped to one artist's discography |
| **Add missing albums** | Artist page | Adds release groups from MusicBrainz that the artist does not have yet - the library grows, then searches |

The **File status** filter and an artist's badge use the same definition, so after a batch search an album leaves **Missing** only when it actually got a file.

## Import from disk

**Import from disk** - an action on the album page - points at an album folder already on the server. Cinephage reads the tags, matches the folder to a release group, and files the tracks under the album. It is the right tool for a collection that predates Cinephage or for a manual download you placed yourself.

If the folder cannot be matched, it appears under **Folders needing attention** (`/library/music/scan-issues`) with the reason: a folder the scan could not identify on MusicBrainz. From there you can search for the release group to add it, or ignore the folder. Ignoring is per folder and does not delete anything; the music library header links to the list with a **Scanned folders to review: N** banner when there are folders waiting.

A playlist URL is a different door: **Import playlist** on Discover's Music tab reads a YouTube, Spotify or Deezer playlist, matches every song to an album, and lets you review and add the albums you pick before anything enters the library. See [Discover](/libraries/discover).

## Per-album operations

| Action | Effect |
|---|---|
| Refresh metadata | Re-reads the release group from MusicBrainz |
| Change match (artist) | Re-points the artist at a different MBID; existing albums stay attached |
| Change match (album) | Re-points the album at a different release group; files stay where they are and tracks at matching positions keep their links |
| Edit album | Title, year, type and profile overrides |
| Delete file | Removes an audio file from disk |
| Remove album / artist | Removes the library rows; files on disk are left alone |

The distinction between **Remove** and **Delete file** is deliberate: removing an album is a library decision, deleting a file is a disk decision, and the confirmation text says which one you are about to do.

## Music and the calendar

Monitored albums with a full release date appear on the [calendar](/libraries/calendar). MusicBrainz often carries a partial date (`YYYY-MM`), and a partial date cannot be placed on a grid day, so those albums are skipped rather than guessed. An album with no date, or with a month-only date, will not show up no matter how it is monitored.

## Checks when an album will not download

1. **Album monitored?** Artist monitoring alone does not search albums.
2. **A profile tier matches?** Interactive search shows the tier and the rejection reason per candidate.
3. **Is the indexer returning audio at all?** A movie-only indexer will answer every music search with nothing. See [Indexers](/integrations/indexers).
4. **Soulseek configured?** Lossless catalogue material is often only on slskd, not on torrents.
5. **Already in flight?** A second grab for the same album is refused by design; check [Activity](/libraries/activity).
6. **Imported but tracks unmatched?** The album row exists with fewer files than track count; re-run **Import from disk** on the folder.
