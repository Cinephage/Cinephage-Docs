---
title: EPG
description: Where guide data comes from, how channels are matched to it, when it refreshes, and how to fix an empty guide.
---

# EPG

The EPG is programme data — title, description, times, category, credits — kept in Cinephage's
database and matched to your lineup channels. It answers three questions: what is on now, what is on
next, and what does the exported XMLTV contain.

The guide is at `/livetv/epg`, in three tabs: **Status**, **Coverage** and **Guide**.

## Where guide data comes from

Guide data is pulled per account, so each account is its own source.

| Provider | Default source | Override |
|---|---|---|
| Stalker Portal | The portal's own EPG endpoint (`get_epg_info`) | Not used — Stalker guide sync reads only the portal's own EPG endpoint; the form's **EPG URL** is not saved for Stalker accounts |
| XStream Codes | The panel's own EPG endpoints (`get_epg`, `get_simple_data_table`, `get_short_epg`) | An XMLTV **EPG URL** on the account; if it returns no programmes, Cinephage falls back to the panel endpoints |
| M3U Playlist | The **EPG URL** on the account, or an XMLTV URL declared in the playlist header | The account field, which wins |
| Cinephage IPTV | None — guide sync returns no programmes yet | None (a per-channel **EPG source override** can borrow another channel's guide) |
| Cinephage Live | The Cinephage Live event schedule | None |

M3U playlists often declare their guide in the `#EXTM3U` header. When the account has no EPG URL,
Cinephage reads that header and, if it parses as an ordinary HTTP URL, stores it on the account so it
is used from then on. A header URL with an odd scheme is rejected and logged rather than followed.

Where a provider uses an EPG URL (XStream and M3U), it accepts a plain HTTP(S) XMLTV address. There
is no separate "add an EPG source" screen: a source is a property of an account, and the same URL
can be used by several accounts.

## Refresh schedule

Guide sync runs on a timer. The defaults:

| Setting | Default | Range | Where |
|---|---|---|---|
| Sync interval | 6 hours | 1–168 hours | **EPG → Status → EPG Settings** |
| Keep past programmes | 48 hours | 24–720 hours | Same |
| Cleanup | Every hour | — | Fixed |

Changes apply on the scheduler's next tick (it polls once a minute); no restart. Each sync requests
roughly 48 hours of history and 72 hours of future programmes from the provider, so the guide fills
in behind the current time as well as ahead of it.

A guide sync is also queued immediately after a successful channel sync for that account, so newly
synced channels do not wait for the interval. Creating an enabled account and changing an XStream or
M3U EPG URL also queue a sync for that account.

## Sync it by hand

**EPG → Status** shows the scheduler's last and next sync, then one row per account with its program
count, its last sync time and any error.

- **Sync All** runs every enabled account. The refresh button on an account row syncs that account
  only.
- **Cancel Sync** asks the running sync to stop; on an account row the same button cancels that
  account. A cancelled sync keeps the account's previous sync status instead of recording an error.
- A disabled account is skipped and reports "Account is disabled".

Syncs run in the server process, so a large portal can take minutes. Leaving the page does not stop
the sync; the status comes back with the numbers when you return.

## How channels are matched to guide data

Matching decides which programmes appear under which channel. A lineup channel gets guide data by:

1. **Its own cached channel.** By default a channel reads the guide rows stored for its own cached
   provider channel id.
2. **EPG source override.** **Set EPG Source** points a channel at another channel's guide data. Use
   it when a provider's guide is attached to a channel you did not add — a duplicate feed, or a
   differently numbered copy of the same station.
3. **Automatic attach by name.** When a lineup channel has no override and one of the account's
   other channels has guide data, Cinephage can attach it. Candidates must normalise to the same
   channel name (region prefixes, quality markers and bracketed metadata removed); a candidate in
   the same provider category wins, then an exact name, then the most programmes. If two candidates
   tie, no attachment is made — a wrong guess is worse than a missing guide.

The **EPG ID** field is not a matching input: it only sets the channel id written to the exported
playlist and XMLTV (`tvg-id` and `<channel id>`). Nothing is matched by channel number. Two providers
numbering the same station differently will not be joined automatically.

## Coverage

**Coverage** is the list of your lineup channels with their guide state, and it is the screen to use
when something is missing.

| State | Meaning |
|---|---|
| Has EPG | Guide data is arriving for this channel. |
| Missing | No current or upcoming programme found for this channel. |
| Override | The channel reads another channel's guide. |

- Filter with **All**, **Has EPG**, **Missing EPG**, **Override**, or search by name.
- **Set EPG** opens the source picker: it lists the channels that have guide data, with their program
  counts, so you can point a bare channel at a working source.
- Double-clicking a row opens the same picker.

The **Current Program** column shows what is on now, which is the quickest check that a match is not
only present but correct.

## The guide grid

**Guide** is a time-based grid: channels down the side, programmes across. **Previous** and **Next**
step one day at a time; the **Today**/**Now** button returns to the current day (its label changes to
**Now** while you are already there). The search box filters the channel list by name, account or
number.

**Display language** picks which language variant of a program's title and description to show.
XMLTV entries can carry several translations with `@lang` attributes; Cinephage stores them all at
sync time and chooses at display time. **Auto** uses the instance's metadata language setting. A
program with no variant in the chosen language falls back to the untagged text.

## When the guide is empty

Work down this list; each step is a different failure.

1. **Is the account synced?** Guide rows attach to cached channels. An account whose channel sync
   failed has nothing to attach guide data to. Fix the sync first — [Accounts](/live-tv/accounts).
2. **Does the account report an EPG error?** **Status** shows "EPG not configured" when the provider
   has no guide and no EPG URL is set, and "EPG unreachable" with the message when a URL is set but
   fails. An XStream account with an XMLTV EPG URL that needs credentials fails here when the URL
   or credentials are stale.
3. **Is the channel matched?** In **Coverage**, a **Missing** row with a candidate available means the
   automatic attach could not decide. Set the source by hand.
4. **Is the guide window wrong?** Retention keeps ended programmes for 48 hours by default. A channel
   that shows nothing for yesterday may be outside the retention you set.
5. **Does the provider send anything for that channel?** Some portals carry guide data for a subset
   of channels only. Coverage will show those as **Missing** however often you sync, and no setting
   fixes it — use an EPG source override from a channel that does have data, or (for XStream and M3U
   accounts) an external XMLTV URL on the account.

If the guide tab is populated but programmes are attached to the wrong channel, the cause is almost
always an **EPG source override** pointing at the wrong source. Clear the override and let the
automatic attach run again on the next EPG sync. Clearing the **EPG ID** only removes the exported id
mapping; it does not change which guide data is read.

## What the export contains

The exported XMLTV guide covers the lineup, not the account. Each lineup channel is written with its
EPG ID (or its lineup id when no EPG ID is set), its display name, its logo and a second numeric
display name carrying its channel number. Programmes are written from now through the requested lookahead window,
not from the retention history. When the provider supplies them, programme elements include
description, category, credits, date, episode numbers, previously-shown, premiere and new flags.

The `lang` parameter selects a stored translation variant for titles and descriptions (the Guide
tab's **Display language** control sends the same value); `hours` controls the lookahead. The URL,
its parameters and how a media server consumes it are in [Exports](/live-tv/exports).
