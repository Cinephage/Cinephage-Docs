---
title: Calendar
description: What the Cinephage calendar shows, why it can be empty, and how air times are converted.
---

# Calendar

The calendar answers one question per day: what is coming out, or airing, that you are following. It mixes three sources - TMDB release dates, recorded movie release events, and your own monitored episodes and albums.

## What appears on it

| Row type | Source | Requires |
|---|---|---|
| Movies | TMDB in-theatres and upcoming lists, plus recorded release events for library movies | Nothing beyond a TMDB key |
| Episodes | Episode rows joined to their series | Episodes **and** the series monitored, and an air date inside the window |
| Albums | Album rows | Album monitored, and a full `YYYY-MM-DD` release date |

Movies are the odd one out: catalogue releases appear whether or not you own them, and a movie already in the library is dated by its release event (digital, physical or TV) rather than by the theatrical date TMDB reports. A film that premiered in March and went digital in May sits in May.

## The monitoring prerequisite

Episodes are the part that catches people. The calendar query is one `AND` chain:

```text
episodes.monitored = true
AND series.monitored   = true
AND episodes.air_date >= <window start>
AND episodes.air_date <= <window end>
```

Both flags have to be true. There is no path where a monitored series contributes episodes on its own, and no path where episodes stay on the calendar after the series is unmonitored.

That is why a series added with **Series only** - the button that answers "Also enable monitoring for all seasons and episodes?" - produces an empty calendar even though the show is monitored. The fix is on the series detail page: turn the season and episode toggles on, or unmonitor and re-monitor the series and answer **Yes, enable all**.

Albums follow the same rule one level down: an unmonitored album is not on the calendar, and neither is an album whose MusicBrainz date is only a month (`YYYY-MM`), because a partial date cannot be placed on a day.

:::warning
Nothing about the calendar is per-library. It reads every monitored series, episode and album on the instance, then filters by your own preferences. An empty calendar is a monitoring or date problem, not a library-scope problem.
:::

## Times and timezones

Episodes can carry a broadcast time. The value is stored as two fields:

- `air_time` - wall clock at the network, e.g. `21:00`
- `air_tz` - the zone that wall clock belongs to, resolved from the network's country

The calendar converts that pair into an instant and renders it in **your browser's** timezone. There is no viewer-timezone setting to configure; the conversion uses the browser zone at render time, which is why the page renders times after mount instead of server-rendering a guess.

When the conversion lands on a different calendar day than the network's date, the label says so:

```text
03:00 (+1d)
```

That marker exists because the grid groups episodes by their air *date*, which is the network's date. A 22:00 ET broadcast is 03:00 the next morning in London, and showing "03:00" under the previous day without a marker reads as a bug.

Broadcast times only exist if you configured a TheTVDB API key under **Settings → Connections → Metadata Providers**. TMDB has no air time. Without the key, episodes still appear on their air date, without a clock. The **Broadcast Times** task fetches them every day for series that have a TVDB id and no time yet, up to 200 series per run, so a large library picks times up over several days. Run it by hand from **System → Maintenance → Tasks** to go faster.

## Preferences

Calendar options are per account and live behind the options panel on the page:

| Preference | Default | Effect |
|---|---|---|
| Show | All | All, Movies, Episodes or Music |
| Library movies only | Off | Restricts movie entries to titles you own |
| Min. rating | Any | Hides non-library releases below the rating |
| Genres | All genres | Hides non-library releases outside the selected genres |
| Content rating | Any | Filters non-library releases by certification |
| Exclude adult | Off | Drops adult titles from the catalogue side |
| Show new releases in Coming Up | On | Includes catalogue releases in the side list |
| View | Grid | Grid or list |

The rating, genre and content-rating filters apply to **non-library** releases only. That is deliberate - your own library is not filtered by taste - and the panel says as much: uncheck **Library movies only** to use them.

## Navigating

The page is month-scoped. Previous month, next month and Today move the window; the current month is in the URL, so a link can point at a specific month. The month query is padded three days either side, which keeps a release on the first or last day of the month from falling out of the data because of a timezone boundary.

**Coming Up** is a separate list of the next few items - episodes first, then catalogue releases, seven by default. It honours the **Show new releases in Coming Up** switch, but not the rating or genre filters: those narrow the month grid, not the side list.

A movie cell can open the add dialog directly: **Add to Library** from the calendar adds the catalogue title with the usual options.

## Server timezone and viewer timezone

Three different clocks are involved, and mixing them up produces most of the "why is this on the wrong day" reports:

| Clock | Set by | Affects |
|---|---|---|
| Network air time | TVDB, per series (`air_time` + `air_tz`) | The broadcast time stored for an episode |
| Server timezone | Container `TZ`, default `UTC` | When scheduled tasks run, and the feed's day window |
| Viewer timezone | The browser | How an air time is rendered |

Only the last one changes what you see on the page. Changing `TZ` does not shift the calendar grid; it moves the task schedule, which is why the README suggests setting it for a predictable nightly run rather than for display.

The feed's window is computed in the server's local calendar, then padded, so a subscriber whose client is in another zone can see an event one day earlier than the page shows it. That is a window edge, not a data error.

## Coming Up

The side list is a different query from the grid, and it is worth knowing why it can show something the month does not:

- It starts at today and looks forward only.
- Episodes come first, then catalogue movie releases, up to seven items by default.
- It can include non-library catalogue releases, controlled by **Show new releases in Coming Up**.
- It also fills with currently airing TV that is not in your library, labelled **Airing now**.

So "Coming Up shows a show I do not have" is the non-library switch doing its job, not a library leak.

## The iCalendar feed

Every account can subscribe to its own calendar feed from **Calendar feed**. The URL carries a per-account key, so the feed publishes what that account is allowed to see and revoking the key kills the URL.

| Feed option | Default |
|---|---|
| Movies | On |
| Episodes | On |
| Music | Off |
| Series | All series (**Anime only** / **Live action only** also available) |
| Past | 7 days back |
| Ahead | 90 days ahead |
| Reminder | No reminder (30 minutes, 1 hour, 1 day or 1 week before available) |

The feed is stricter than the page: it publishes only **monitored** movies, episodes and albums. All-day events are emitted as dates; timed events are emitted in UTC with a duration, which is what lets a calendar client show them in the viewer's own zone.

The feed is built from the database alone - no TMDB calls - so polling it does not cost API quota. It answers `304 Not Modified` on a matching ETag and advertises a one-hour refresh hint. **Last fetched** at the top of the dialog is proof that a client actually polled it; "Not fetched yet" after you have subscribed means the client never reached the URL.

:::danger
If no public address is configured, the feed URL is a **local address**. Google Calendar and Outlook fetch from the cloud and cannot reach a LAN address at all. Apple Calendar and phones on the same network can, and they keep the events they downloaded after they leave - but they only refresh when they can reach the server again. Set the External URL under **Settings → Instance → General** before subscribing from a cloud calendar.
:::

## When the calendar is wrong

| Symptom | Check |
|---|---|
| No episodes at all | Episode monitoring, then series monitoring - in that order |
| One show missing | Its `air_date` is outside the padded month window, or the series has no episodes recorded |
| Episode on the wrong day | The air date is the network's date; a conversion across midnight is labelled `(+1d)` |
| Times missing | No TheTVDB key, or the backfill task has not reached that series yet |
| Albums missing | Album unmonitored, or its release date is month-only |
| Movie on an unexpected date | Library movies use the release event, not the theatrical date |
| Everything gone after changing region | Region drives release dates and providers - see [Settings](/system/settings) |
| Feed empty but page populated | The feed only publishes monitored items, and only inside its own day window |
