---
title: Blocklist
description: The four blocklists in Cinephage, what fills them automatically, and how to undo an entry.
---

# Blocklist

"Blocklist" is four different lists sharing one section in the sidebar. Each one stops something
different, and they live at different scopes:

| Tab | Blocks | Scope |
|---|---|---|
| **Blocked Releases** | A specific release, by title and info hash | One movie, series or album |
| **Blocked Media** | A movie or TV show as a whole | The whole instance: discover, search, library |
| **Blocked Keywords** | Anything tagged with a TMDB keyword | The whole instance: discover and smart lists |
| **Blocked Video Extensions** | File types during library scans | The whole instance, overridable per root folder |

The first tab is the one that fills itself. The other three are for decisions you make deliberately.

## Blocked releases

**Settings → Quality & filtering → Blocklist → Blocked Releases**. The subtitle says what it is for: "Manage blocked
releases that won't be re-downloaded".

An entry records the release title, info hash, indexer, the item it belongs to, the reason, an
optional message, the quality and size it had, the protocol, when it was added, and when it expires.
Entries can be permanent or time-limited.

### What fills it automatically

Automatic entries are tied to the item they failed for, so a bad release of one film does not block
the same release name for another. Entries created without an item - a stalled orphan torrent, for
instance - do not block item-scoped grabs at all.

| Reason | Written when | Default expiry |
|---|---|---|
| **Download Failed** | A usenet release is unavailable on the provider (articles missing), a torrent stalls and is removed, or a delayed release fails to grab | 72 hours for unavailable usenet and stalled downloads, 24 hours for a failed delayed grab |
| **Import Failed** | A download is delivered but cannot be imported after the maximum number of attempts | 7 days (music import failures are permanent) |
| **Bad Release** | An automatic acquisition delivered none of the targeted episodes | 30 days |
| `blocked_extension` | A matched video file in the download carries a blocked extension. This one has no friendly label in the table, so it appears as the raw reason id | Permanent |

:::note
Only automatic acquisitions are auto-blocklisted. A release you grabbed by hand and that fails to
import is left in your hands - it stays in the queue with its error rather than being silently
excluded from future searches.
:::

### What it prevents

The blocklist is checked when a release is about to be grabbed. An entry matches on info hash or on
the exact release title, must belong to the same item (an entry with no item never matches an
item-scoped grab), must not have expired, and must either have no indexer or the same indexer as the
candidate. If an entry matches, the release is refused with the entry's reason and message.

The same check runs before a pending release is grabbed after its delay expires, so blocklisting a
release while it waits also cancels the eventual grab.

:::warning
The blocklist gate is skipped for a manual grab. Selecting a blocklisted release in interactive
search will still download it. The list exists to stop automatic re-grabs, not to override your own
decision - if you never want a release back, remove it from the search results entirely by fixing
the profile or banning the format.
:::

### Adding an entry by hand

Three places offer it:

- **Interactive search** on a movie or series. Each result has a **Block** action that opens a
  confirmation with an expiry choice, defaulting to 24 hours. The entry is recorded with the reason
  **Manual**.
- **Activity**, on a queue or history item. Blocklisting from history records **Manual** with the
  message "Manually blocklisted from history".
- **Waiting for a better release**, the card of the releases that a
  [delay profile](/quality/delay-profiles#see-what-is-waiting) holds. **Remove** has an option to
  blocklist the release as well. The entry is recorded as **Manual** and is permanent.

Expiry choices in the first two places: 1 hour, 6 hours, 24 hours, 3 days, 1 week, or permanent.

### Managing the list

The table sorts by title, reason, added date and expiry, and filters by reason, by protocol, by
active-only, and by free-text search on the title or message.

- **Edit expiry** by selecting the expiry badge and choosing a new duration. Changing a permanent
  entry to 24 hours makes the next cleanup remove it.
- **Remove** a single entry, or select several and use the bulk delete. Removal returns the release
  to the pool of grabbable candidates - for that item only.
- **Purge Expired** removes every entry whose expiry has passed, without touching live ones.

An entry that has expired stops blocking, but it is not deleted automatically: it stays in the list
until you purge it or remove it. The table's **Active only** filter hides the expired ones.

## Blocked media

**Settings → Quality & filtering → Blocklist → Blocked Media**. This is a TMDB-level block: one row per movie or show, keyed
by TMDB ID and media type.

Blocking a title does more than hide it:

- The item is removed from your library.
- Active requests for it are declined, and new requests are refused.
- It disappears from discover, search and library views.
- The block persists until you remove it.

The page filters by **All Types**, **Movies** and **TV Shows**, and supports search, single unblock,
bulk unblock and unblock-all.

Unblocking restores discover and search visibility. It does **not** put the item back in your library
- add it again if you want it. That asymmetry is deliberate: an unblock is "I was wrong to hide
this", not "restore what I deleted".

Blocking is available from the button on a movie or series page and from the media hero on discover,
so you rarely need this page except to undo a mistake.

## Blocked keywords

**Settings → Quality & filtering → Blocklist → Blocked Keywords**. Rows are TMDB keyword IDs and names. Content matching a
blocked keyword is hidden from discover and from smart list results.

This is the tool for filtering a category rather than a title: a genre you never want to see, a theme
that keeps turning up in recommendations. Keywords come from TMDB, so add them by searching the
keyword name - typing fewer than two characters does nothing, and results show an **Add** or
**Remove** action depending on whether the keyword is already blocked.

**Add default NSFW keywords** seeds a curated list in one step and reports how many were added, or
that they were all already present.

:::note
Blocked keywords are a discovery filter. They do not remove anything already in your library, and
they do not affect acquisition for items you have added.
:::

## Blocked video extensions

**Settings → Quality & filtering → Blocklist → Blocked Extensions**. This list is applied during library scans: a file
whose extension is on the list is skipped, in every root folder that does not have its own list.

- Add an extension in the field (`.avi` or `avi`, both are normalised) and select **Add**. Each
  extension is 1 to 9 characters after the dot.
- **Save** writes the list. Removing an extension does not touch files already skipped.
- A root folder's own blocked extension list takes priority over this global list for files under
  that folder. Per-folder lists live on **Settings → Library → Libraries → Root Folders**.

A fixed set of dangerous and executable extensions is always blocked, whatever this page says:
`.exe`, `.bat`, `.cmd`, `.sh`, `.vbs`, `.ps1`, `.scr`, `.lnk`, `.arj`, `.lzh`, `.zipx`. Releases
containing them are excluded from search results.

:::warning
A download containing an importable video file with a blocked extension is rejected at import and
the release is blocklisted permanently. If you add `.ts` to this list because your library does not
want transport streams, expect releases that ship `.ts` files (on their own or alongside another
video) to fail loudly rather than silently disappear.
:::

## Choosing the right list

| I want to | Use |
|---|---|
| Stop one bad release from being grabbed again automatically | Blocked Releases, added from interactive search |
| Make a film or show invisible everywhere | Blocked Media |
| Filter a whole subject area out of discover | Blocked Keywords |
| Keep a file type out of my library | Blocked Video Extensions |
| Never accept a release group or source at all | Neither - use a banned custom format score on the profile, which is documented under [Scoring](/quality/scoring) |

That last row matters. The blocklist is reactive and per-item; a format ban is proactive and applies
to every search. If you find yourself blocklisting the same group repeatedly, ban it instead.
