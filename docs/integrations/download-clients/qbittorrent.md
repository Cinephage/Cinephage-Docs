---
title: qBittorrent
description: Connect qBittorrent to Cinephage, and get categories, save paths and seeding limits right.
---

# qBittorrent

qBittorrent is the client with the most moving parts: categories, per-category save paths, automatic
torrent management and its own seeding rules all interact. This page covers the fields Cinephage
sets, the ones it deliberately leaves to you, and what to check when files land in the wrong place.

## Connection

Add it at **Settings → Integrations → Download Clients → Add Download Client → qBittorrent**.

| Field | Value |
|---|---|
| **Name** | Anything; defaults to `qBittorrent` |
| **Host** | Hostname or IP of the Web UI, no scheme |
| **Port** | `8080` by default |
| **Username** | The Web UI username |
| **Password** | The Web UI password |
| **Use SSL** | On if the Web UI is served over HTTPS |
| **Enabled** | Keep on |
| **Use URL Base** / **URL Base** | Only for a reverse proxy or subfolder install, e.g. `qbittorrent` |

Cinephage logs in through `/api/v2/auth/login` and keeps the session cookie for 50 minutes,
re-authenticating when it expires. The cookie name changed in qBittorrent 5.2 (from `SID` to
`QBT_SID_<port>`); both are handled, so no setting depends on your version.

The Web UI must be enabled, and the account must be allowed to log in from Cinephage's address. If
you have restricted the Web UI to localhost, Cinephage has to reach it the same way - through the
same network namespace, or a reverse proxy.

A quick check from the Cinephage host, before you blame the app:

```bash
curl -s -c /tmp/qbt.cookie -d 'username=admin&password=yourpassword' \
  http://localhost:8080/api/v2/auth/login
curl -s -b /tmp/qbt.cookie http://localhost:8080/api/v2/app/version
```

The first call prints `Ok.` (or nothing on 5.2+), the second prints the version. If the first prints
`Fails.`, or the second answers `Forbidden`, the Web UI is refusing the login: check the credentials
and whether that address is allowed.

## Categories and save paths

Cinephage sends the category with every grab: the **Movies** value for films, **TV Shows** for
episodes. Both default to `movies` and `tv`. The name goes out as-is, and
qBittorrent creates a category it does not know with the first torrent that names it. Create
`movies` and `tv` in qBittorrent yourself only to give them their own save path.

What Cinephage does **not** send is `auto_tmm`, and it does not send `savepath` for movie or TV
grabs. That combination has one consequence worth understanding:

:::warning
qBittorrent only applies a category's save path when automatic torrent management is enabled for
that torrent. With Auto TMM off, the category is only a label and the torrent is saved to the path
it was given - for a Cinephage grab, qBittorrent's own default save path.
:::

So there are two consistent setups:

| Setup | What to configure | Result |
|---|---|---|
| Auto TMM on | Give each category a save path in qBittorrent | Files land in the category folder, which is what you want if the paths are mounted into Cinephage |
| Auto TMM off | Leave categories without save paths; point **Client Path** at qBittorrent's default save path | Every torrent lands in one folder, and the importer reads that folder |

Mixing them is the usual cause of "the download finished but never imported": the category points
at `/downloads/movies` inside the qBittorrent container while Cinephage's mapping covers
`/downloads`, so the finished file is somewhere the importer never looks.

**Test connection** works this out from qBittorrent's settings and warns you when films, series or
albums will be saved in a folder Cinephage cannot find.

Music grabs are the exception that proves the rule: when **Client Path** is filled in, they send an
explicit `savepath` under it, because a category carrying its own path outside the mapping hides
the files from the importer. Without a **Client Path**, they follow the same rules as films and
series.

## What Cinephage sends when it adds a release

| Sent | When |
|---|---|
| `torrents` (the `.torrent` file) | Whenever the indexer offers one. Cinephage always prefers the file, because it carries the announce URL private trackers require |
| `urls` (magnet or download URL) | When no torrent file is available |
| `category` | Always, from the Movies or TV Shows field |
| `savepath` | Music grabs only, under **Client Path** when it is filled in |
| `stopped=true` | When **Start As** is Pause |
| `ratioLimit`, `seedingTimeLimit` | When a seed goal was resolved for this release |
| `sequentialDownload=true` | When **Download pieces sequentially** is on |
| force start | When **Recent** priority is Force, applied after the add |

Sequential download matters for one case: playing a file while it downloads. It makes qBittorrent
fetch pieces in order, which is slower overall and unnecessary for ordinary library grabs.

A torrent that qBittorrent already has is reported rather than duplicated:
`Torrent already exists in qBittorrent: <name> (<state>, <percent>%)`. The queue row is updated
instead of a second copy being added, which is what you want when a season pack and a single episode
resolve to the same torrent.

## Seeding and removal

qBittorrent's states decide what Cinephage is allowed to do:

| State | Treated as | Files can move | Can be removed |
|---|---|---|---|
| `downloading`, `stalledDL` | Downloading | No | No |
| `uploading`, `forcedUP`, `stalledUP`, `queuedUP` | Seeding | No, import hardlinks or copies | No |
| `pausedUP`, `stoppedUP` | Paused after seeding | Yes | Yes, if its limits are met |
| `error`, `missingFiles` | Error | No | No |

While a torrent is seeding, the import hardlinks the file into the library when the filesystem
allows it and copies otherwise. That is why deleting the torrent later does not remove what you
watched: the library has its own link to the data.

**Remove completed downloads from client once seed goals are met** is on for new clients. When the
torrent pauses having met its goals, Cinephage deletes the torrent and its data. With the option
off, the torrent stays paused in qBittorrent and you clean it up yourself.

The seeding limits Cinephage applies per torrent come from the release's stated minimum, then the
indexer's **Seed Ratio** / **Seed Time**, then the larger of the definition's floor and this
client's **Seed ratio goal** / **Seed time goal (minutes)**.

:::tip
Set qBittorrent's own ratio action to **Pause torrent**, not to remove. Cinephage tracks torrents by
hash and needs them present to know a seed goal was met; a client that deletes them on its own
leaves queue rows that can only be closed as failures. The connection test warns when it detects the
remove action.
:::

## Test connection

The test logs in, then reads four endpoints: version, Web API version, preferences, and categories.
It reports back:

- The qBittorrent version and Web API version.
- The default save path, which is the value **Client Path** should usually match.
- A warning for each kind of media that will be saved in a folder Cinephage cannot find. The test
  still passes, because qBittorrent answers, but those downloads will not be imported. The warning
  also appears when you save the client after the test. Music is checked once you have a music root
  folder.
- The category list, so you can see which category names already exist.
- Global ratio settings, with a warning when qBittorrent is set to remove torrents at the ratio
  limit instead of pausing them.

## Common failures

| What you see | Cause and fix |
|---|---|
| `Authentication failed. Check username/password or API key.` | Web UI credentials are wrong, or the Web UI is bound to a different interface than the one Cinephage reaches |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Wrong port, Web UI disabled, or `Use SSL` on against a plain HTTP Web UI |
| `Download client API endpoint not found. Check host, port, and URL base path.` | **URL Base** set when qBittorrent is served at the root, or missing when it is not |
| `qBittorrent rejected the torrent: …` | The torrent was malformed or the tracker refused it; the detail comes from qBittorrent's own response |
| Downloads complete but nothing imports | Category save path outside the mapped folder, or Auto TMM off with a category path that nothing reads. **Test connection** names the folder |
| Torrent added but stays at 0% | The torrent has no seeds. Dead-torrent detection removes, blocklists and re-searches it after six hours of no progress. |

Category and path mistakes are worth fixing at the source rather than widening the mapping: a local
path that covers the whole download root will eventually import the wrong release when two folders
share a name.
