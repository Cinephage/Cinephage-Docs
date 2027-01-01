---
title: Indexers
description: Add trackers and Usenet indexers, set priorities and rate limits, test them, and fix the usual login and Cloudflare failures.
---

# Indexers

An indexer is where Cinephage asks for releases. Each one is a tracker or Usenet site, described by
a YAML definition that knows how to search it, how to log in, and how to translate its categories
into the Newznab tree the rest of the app understands.

Configure them at **Settings → Acquisition → Indexers**.

## How definitions work

Definitions are Cardigann-compatible YAML files, the same format Prowlarr and Jackett use. A
definition declares the site's links, its login method, its category mappings, its search paths and
the settings fields to show in the add form. Cinephage reads it and builds a working indexer from it;
there is no per-tracker code in the app.

The app ships 42 definitions in `data/indexers/definitions`. The `prowlarr` and `jackett` definitions
are reached through the **Connect** buttons rather than the add picker, and `cinephage-stream` is
internal and seeded by the streaming subsystem. Among the rest are the generic ones you will use
most: `newznab` and `torznab` for any API that speaks those standards.

Definitions come from the app release: there is no background job that pulls a newer definition
set from a remote repository, so a definition is as new as the version you run; upgrading the app
updates them. Your own definitions go in the custom folder beside the shipped ones and are
marked as custom in the picker:

```text
data/indexers/definitions/          # shipped, replaced on upgrade
data/indexers/definitions/custom/   # yours, never touched by an upgrade
```

Both paths are configurable. The Docker image points `INDEXER_DEFINITIONS_PATH` at
`/config/data/indexers/definitions`; `INDEXER_CUSTOM_DEFINITIONS_PATH` moves the custom folder
elsewhere. See [Environment variables](/reference/environment-variables).

The file format is documented field by field at
[Indexer definition YAML](/reference/yaml/indexer-definitions).

## Add an indexer

1. Select **Add Indexer**. The picker lists every definition with a search box and a count, split
   into public, private and streaming groups.
2. Pick a definition. Its name becomes the default **Name**; change it if you run the same tracker
   twice.
3. Set **URL**. A definition with one link gives you a text field; a definition with several gives
   you a dropdown of mirrors, with the default marked. The `+N failovers` label counts the
   alternates Cinephage will try if the chosen URL stops answering.
4. Set **Priority** (1–100, lower is searched first) and, if you need them, **Rate limit**,
   **Daily requests** and **Daily grabs**. See [Rate limits](#rate-limits).
5. Fill in **Authentication**. The fields are whatever the definition declares: an **API Key**, a
   **Username** and **Password**, a **2FA code**, a session **cookie**, or tracker-specific extras
   such as a freeleech-only checkbox or a sort order.
6. Adjust **Category Restriction** if the definition is Newznab, Torznab, Prowlarr or Jackett.
7. Adjust **Torrent Settings** or **Usenet Settings** for this tracker's rules.
8. Select **Test connection**, then save.

The indexer list shows **Fully configured** or `n/m fields configured`, so a half-filled entry is
visible without opening it.

### Authentication fields

The add form renders the definition's own settings, so what you see depends on the tracker:

| What the tracker needs | What you enter |
|---|---|
| API token (most private trackers, all Newznab/Torznab) | **API Key**, found in the site's account settings |
| Form login | **Username** and **Password**; some sites add a **2FA code** field that must be filled at add time |
| Cookie session | The session cookie copied from a logged-in browser |
| Passkey in the URL | Usually nothing: the passkey is part of the download URL template |

A definition that logs in keeps the resulting session cookies in the database and reuses them until
they expire, so a working login is not repeated on every search.

### Category restriction

For Newznab, Torznab, Prowlarr and Jackett definitions - the ones that accept a `cat` parameter -
the form has a **Category Restriction** panel. Each box you tick is sent as a category; with nothing
ticked, searches go out with no `cat=` filter at all.

Two consequences worth knowing:

- Ticking a parent category does not tick its children for you in the request; tick the specific
  subcategories you want.
- A restriction that is too narrow is indistinguishable from a broken indexer in the results. If a
  tracker returns nothing for everything, clear the restriction before you debug credentials.

### Torrent and Usenet settings

Torrent definitions get a **Torrent Settings** panel:

| Field | What it does |
|---|---|
| **Min Seeders** | Skip releases below this seeder count |
| **Seed Ratio** | Ratio goal passed to the client for grabs from this indexer. Empty means use the tracker's own rule, else the client default |
| **Seed Time** | Seed time goal in minutes, same precedence as Seed Ratio |
| **Pack Seed Time** | Overrides Seed Time for season packs, which usually need to live longer |
| **Reject Dead Torrents** | Skip releases with 0 seeders |

Usenet definitions get **Minimum Completion %** instead: a release whose reported completion is
below the threshold is not grabbed.

### Search toggles

**Automatic Search** covers scheduled and on-add searches. **Interactive Search** covers searches
you run from the UI. Turning off automatic search keeps an indexer available for manual picks
without letting it slow down every background task.

## Priorities

Priority runs from 1 to 100, lower first. It decides two things:

- The order indexers are queried in a multi-indexer search.
- Which release wins when two indexers return the same release. Deduplication prefers the release
  from the higher-priority indexer, then applies the usual quality and score rules.

To change priorities in bulk, switch the list into **Reorder** mode and drag, or use the up and down
arrows. Reordering is disabled while a filter is active; the page says so with **Clear filters to
reorder priorities**.

Nothing requires unique priorities. Equal values fall back to the order the rows were created.

## Rate limits

Every indexer gets a default ceiling of 12 requests per minute with a burst of 2. A definition can
declare its own delay (for example `requestdelay: 0.2` for a Newznab API), and the per-indexer
**Rate limit** field overrides both.

Set it when the site publishes a quota. A large season search sends several queries per episode; a
tracker that allows 100 requests an hour will not survive an unwatched library scan at the default
rate.

When an indexer answers with its own quota message - "daily limit reached", "too many requests",
"rate limit exceeded" - Cinephage treats it as authoritative rather than flaky: the indexer is
disabled immediately with the **Quota reached** badge. It is retried after the time the indexer asked
for in `Retry-After`, but at least a minute and at most a day later. Without such a time it is
retried after the next UTC midnight, which is when most quotas reset. A plain HTTP `429` answer
counts as a quota message too.

### Daily limits

When your account allows a fixed number of API calls or downloads per day, enter them in **Daily
requests** and **Daily grabs**, so that Cinephage stops before the site refuses. Both are blank by
default, which means no limit.

- **Daily requests** counts what searches and connection tests send to the indexer. A repeated attempt
  counts again. When the limit is used up, no search asks the indexer.
- **Daily grabs** counts the NZB and torrent files fetched from the indexer. A download that failed
  does not count, and neither does a magnet link. When the limit is used up, automatic searches skip
  the indexer. You can still search it by hand, but a grab that needs a file from it is refused with
  `Daily grab limit of … reached`.

The counts start over at midnight UTC and survive a restart. They hold only what Cinephage itself
used: when another app shares the account, set the limits lower. Counting starts when you set a
limit, so what was used earlier that day is not included.

While a limit is used up, the indexer shows **Quota reached**, and the hover text says when the limit
starts over. This is not counted as a failure of the indexer.

## Test an indexer

**Test connection** does not ping a homepage. It builds up to three real searches from the
definition - a plain text query, a TV query with an IMDb ID, season and episode, and a movie query
with an IMDb ID and year - and passes if any one of them returns without error. That is deliberate:
a tracker whose search endpoint is broken but whose front page loads is not usable.

Testing still updates a saved indexer's health record - a success lowers the failure count, a
failure raises it - but a failure from a manual test is never allowed to auto-disable an indexer,
because you are testing it precisely because something already looks wrong.

Failures are rewritten into plain sentences:

| Message | Meaning |
|---|---|
| `Authentication failed. Check your credentials/cookies.` | Login rejected: wrong password, expired cookie, or a missing 2FA code |
| `Authentication failed: invalid API key.` | The API key is wrong or was regenerated on the site |
| `Connection blocked by Cloudflare protection.` | The challenge was not solved; see [Captcha solver](/integrations/captcha) |
| `Unable to reach the indexer. Check URL, port, and SSL settings.` | DNS, connection refused, timeout, or the wrong scheme |
| `Endpoint returned HTML instead of XML.` | The URL points at the site, not its Newznab/Torznab API endpoint |
| `Endpoint is reachable but did not return a valid … caps response.` | The API is there but is not Newznab-compatible |

## Health and automatic disabling

Each indexer carries a status that survives restarts:

| Badge | Meaning |
|---|---|
| **Healthy** | Last requests succeeded |
| **Degraded** | One or more recent failures, not yet auto-disabled |
| **Unhealthy** | Three consecutive failures and auto-disabled until the backoff expires |
| **Quota reached** | The indexer reported an exhausted quota, or your own daily limit for it is used up. The hover text says until when |
| **Disabled** | Turned off by you |

After three consecutive failures the indexer is skipped from searches and retried on an exponential
backoff that is capped at one minute, so recovery is quick once the site comes back. Failures are
counted at most once per 30 seconds, which stops one bad minute from looking like three separate
outages. Both behaviours are tunable through environment variables - see
[Environment variables](/reference/environment-variables).

Disabled indexers are excluded from searches rather than failed silently, which is why an indexer
that shows **Disabled** after a bad night returns no results until it is re-enabled.

## Cloudflare and other challenges

The app contains its own browser-based challenge solver: a headless Firefox build with fingerprint patches (Camoufox, shipped as the `camoucat` launcher) that opens the protected page, waits for the challenge to clear, and keeps the resulting cookies together with the User-Agent that earned them. No FlareSolverr container is involved.

The solved cookies are remembered per host for the **Cache Duration** on the Captcha Solver page
(one hour by default), so a search that touches ten pages pays for one browser launch, not ten. If
a host fails to solve three times in a row, it is put into a cool-down that starts at 15 minutes and
doubles up to 6 hours; once a cool-down ends, the next failure starts the following, longer one. In
the meantime the indexer is reported as Cloudflare-blocked instead of burning CPU.

Turn it on and tune it at **Settings → Acquisition → Captcha Solver**. The behaviour, the settings and
the limits are covered on [Captcha solver](/integrations/captcha).

## Importing from Prowlarr or Jackett

If you already run an indexer manager, use **Connect Prowlarr** or **Connect Jackett** instead of
re-adding every tracker. Cinephage imports the indexers from that instance and keeps them in sync:

- An indexer disabled upstream is treated as disabled here, whatever its local toggle says.
- An indexer that disappears upstream is soft-marked **Deleted** rather than removed, so you can
  see what happened and decide whether to re-add it.
- The imported entry is addressed through the manager, not the tracker: its URL is the Prowlarr or
  Jackett proxy path, so changing a tracker's address happens upstream and the local row follows.

Imported indexers still get their own priority, rate limit, daily limits and search toggles locally.

The other way round works too: an app that only knows Prowlarr, such as Shelfmark, can search the indexers
of Cinephage. See [The Prowlarr-compatible API](/system/migration#the-prowlarr-compatible-api).

## Streaming indexers

The `cinephage-stream` row is internal. It is not a tracker; it answers from the streaming
integration so that `.strm` playback participates in search like any other source. Its results score
lower than torrents and can be upgraded later by a real release. You cannot add, edit or delete it,
and its URL field expects the externally reachable address of your Cinephage instance - required for
streaming, and covered on [Streaming](/integrations/streaming).

## When a search finds nothing

Work down this list:

1. **Is the indexer enabled, and does it show a healthy badge?** A disabled indexer is skipped
   without an error in the release list.
2. **Run Test connection.** It separates credentials from connectivity from API shape.
3. **Clear the category restriction.** An over-narrow restriction returns zero results with no
   error.
4. **Check the search toggle.** A private tracker with automatic search off will not appear in
   background tasks.
5. **Check Min Seeders.** A value above zero silently drops every release from a tracker that does
   not report seeders.

The search pipeline itself - deduplication, ranking and how a release becomes a grab - is described
on [Search system](/explanation/search-system).
