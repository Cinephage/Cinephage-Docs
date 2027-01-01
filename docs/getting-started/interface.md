---
title: Interface
description: A tour of the navigation, the library pages and the administration pages as they are laid out in Cinephage.
---

# Interface

Cinephage has one sidebar, one global search and a flat set of pages. Every feature you configure
lives under **Administration** in the sidebar; everything you use day to day lives in the top-level items.

![Dashboard with the latest addition, what needs attention, downloads, library totals and upcoming releases](/img/screens/dashboard.webp)

## Sidebar

The sidebar is fixed on desktop and becomes a drawer on narrow screens. Items are ordered as follows
for an administrator:

| Item | Route | What it is for |
|---|---|---|
| **Home** | `/` | The dashboard: totals, quick actions, recent history and recently added titles. |
| **Discover** | `/discover` | Catalogue search across movies, TV and music, and the starting point for adding titles. |
| **Library** | `/library/...` | Your monitored content: **Movies**, **TV Shows**, **Music**, plus **Import** and **Unmatched Files** for administrators. |
| **Activity** | `/activity` | Download queue, import history, past searches and unmatched downloads in one place. |
| **Calendar** | `/calendar` | Upcoming movie releases and TV episodes, from what you monitor. |
| **Requests** | `/requests` | The shared request queue; administrators approve or decline. |
| **Live TV** | `/livetv/...` | **Channels**, **EPG**, **Recordings** and **Accounts** for IPTV. |
| **Smart Lists** | `/smartlists` | Saved catalogue filters that refresh themselves. |
| **Administration** | `/settings/...` | **Settings**, **System** and **Users**. |

A non-admin account sees only **Discover**, **Library**, **Calendar** and **Requests**.

At the bottom of the sidebar: the running version, your username and **Logout**. The theme and the
interface language are on your [profile](#profile). The sidebar's expanded state and pinned
sections are remembered per browser.

Press `Ctrl K` (`⌘K` on macOS), or select **Search**, to open the command palette. It searches pages
you can reach, titles already in your library and TMDB at once, and lists the pages first.

## Dashboard

The dashboard is the state of the instance at a glance:

- **Latest addition** - the newest title in your library, across the top.
- **Needs attention** - failed downloads, missing episodes, unmatched files and titles without a valid
  root folder.
- **Downloads** - what is in progress, queued and stalled, and what was completed today.
- **Library totals** - movies, TV shows, albums and storage, with counts of missing items.
- **Recently Added** - separate rows for movies, TV shows and music.
- **Missing Episodes** and **Missing Albums** - what a search would go and look for.
- **Coming Up** and **Recent History** - the next releases, and the last grabs and imports.

The buttons at the top of the page are shortcuts: **Import**, **View Activity**, **Indexers** (or **Add
Indexer** when none exist), **Tasks** and **Add Content**, which opens Discover. On a new instance a
**Get Started** card takes their place, with **Add Indexer**, **Add Client**, **Add Folder** and, when no
TMDB key is set, **Setup TMDB**.

**Customize** lets you move the cards, change their width and unpin the ones you do not need. The
arrangement is your own: other users keep theirs.

## Library

**Library** groups the three media types; each sub-library you create appears under its type, so a
second movie library on another disk is one click away rather than a filter you have to remember.

- **Movies** - table or grid, with filters for library, monitored state, file status, quality profile,
  resolution, codec, HDR format and more. Bulk actions cover monitoring, quality profile, language
  profile and deletion.
- **TV Shows** - series list with episode counts and missing counts; drill into a series for seasons
  and episodes.
- **Music** - artist grid with album completeness badges; drill into an artist for albums and tracks.
- **Import** - match files that are already on disk but not in the library.
- **Unmatched Files** - files the scanner could not match, with a manual match dialog.

Detail pages carry the actions that matter for one title: monitor toggle, **Auto-grab**, **Manual**
search, edit root folder and quality profile, file management (rename, delete, subtitle search and
sync) and the search rejection history.

## Activity

Four tabs, same data source:

| Tab | Contents |
|---|---|
| **Active Downloads** | Everything currently in a download client, with progress, speed, client and the ability to pause, resume, remove or give up (which blocklists the release and searches again). |
| **History** | Completed imports and failed attempts, filterable by client, indexer, resolution, date range and upgrades only. |
| **Searches** | Past searches and their outcomes, including releases that were rejected and the reason. |
| **Unmatched** | Downloads in a client that could not be matched to a library item; accept the suggested match, link it to an existing title or import it by hand. |

## Calendar, Requests, Smart Lists

**Calendar** shows upcoming movie releases, TV episodes and monitored album releases in a month
view plus a **Coming Up** list. Episodes appear only when both the series and episode are monitored;
movie releases come from TMDB and your library. Preferences let you restrict it to library movies,
filter by genre, content rating and minimum rating, exclude adult titles, and choose whether new
non-library releases appear in **Coming Up**.

**Requests** is the household queue. Users submit from Discover; administrators see **All requests**
and can **Approve** or **Decline** with a reason. Requests for titles already in the library are
marked as such, and a request whose destination root folder is missing waits rather than failing.

**Smart Lists** are saved catalogue filters - from year, rating and votes to genres, original
language, runtime, streaming platform, TV show status, cast/crew and keywords - that refresh
themselves, show a live preview, and can add new matches to the library automatically
(**Auto-add**). A CSV import accepts Letterboxd and IMDb exports.

## Live TV

Four pages, in the order you set them up:

- **Accounts** - IPTV portals and playlist accounts, with channel counts, expiry and EPG status.
- **Channels** - the curated, numbered lineup: categories, logos, enable/disable, ordering, and the
  M3U/XMLTV endpoints for players.
- **EPG** - guide data sources and matching to your lineup.
- **Recordings** - what will be, is being and was [recorded](/live-tv/recordings).

The full workflow, including the HDHomeRun endpoint for Plex, is in [Live TV](/live-tv).

## Administration

Administrators find three areas under **Administration** in the sidebar. **Settings** and **System** open on
a list of their pages, with a search field over both.

### Settings

| Group | Pages |
|---|---|
| **Library** | **Libraries** (with **Root Folders** and **Scanning**), **File Management**, **Naming**, **Cleanup**, **Languages & subtitles** |
| **Quality & filtering** | **Quality Settings**, **Discovery Filters**, **Blocklist** |
| **Acquisition** | **Indexers**, **Download Clients**, **NNTP Servers**, **Captcha Solver** |
| **Connections** | **Metadata Providers**, **Media Servers**, **Notifications**, **Cinephage Network**, **Live TV** |
| **Instance** | **General** (API keys, External URL, Radarr / Sonarr / Prowlarr compatibility, Telemetry), **Request policy**, **Data retention** |

### System

| Group | Pages |
|---|---|
| **Monitoring** | **Status** (storage and insights), **Integration health**, **Logs**, **Reports** |
| **Maintenance** | **Tasks**, **Backup & Restore**, **Imports** (from Radarr, Sonarr and Seerr), **Report a Bug** |

### Users

**Accounts** lists the users: create them, import them from a media server, set roles (Admin or User), and
open an account to reset its password or ban it. **Sign-in** holds the Plex sign-in policy and OIDC single
sign-on.

What each setting does is on [Settings](/system/settings).

## Profile

`/profile` is your own account, reachable from the username in the sidebar: display name and avatar,
interface language, theme, sidebar username toggle, linked media-server accounts, single sign-on linking,
password change, [two-factor sign-in](/system/users-and-auth#two-factor-sign-in), your own
[notifications](/integrations/notifications#personal-connections) and
[watchlists](/libraries/requests#watchlists), your signed-in **Devices**, which you can rename or sign out, and account deletion.

## Install it as an app

Cinephage can be added to a phone, tablet or computer as an app, with its own icon and window. Use
**Install app** or **Add to Home screen** in the browser's menu, or **Share → Add to Home Screen** in
Safari.

Android and desktop browsers only offer this over HTTPS, so it needs a [reverse
proxy](/getting-started/installation/docker#reverse-proxy) with a certificate. The app needs the server: nothing is kept for offline use.

Next: [Requirements](/getting-started/requirements) if you have not installed yet, or
[Libraries](/libraries) to start using it.
