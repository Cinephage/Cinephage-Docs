---
title: Deluge
description: Connect Deluge through its Web UI API, enable the Label plugin for categories, and avoid the usual daemon-connection failures.
---

# Deluge

Deluge is two processes: a daemon that downloads and a Web UI that exposes it over HTTP. Cinephage
talks to the Web UI, which means the Web UI has to be running and connected to a daemon before any
of this works.

## Connection

Add it at **Settings → Integrations → Download Clients → Add Download Client → Deluge**.

| Field | Value |
|---|---|
| **Name** | Anything; defaults to `Deluge` |
| **Host** | Hostname or IP of the Web UI |
| **Port** | `8112` by default |
| **Username** | Usually blank; only for HTTP basic auth in front of the Web UI |
| **Password** | The Web UI password — this is the one that matters |
| **Use SSL** | On if the Web UI is served over HTTPS |
| **Enabled** | Keep on |
| **Use URL Base** / **URL Base** | Only if the Web UI is behind a path prefix |

Deluge's own login takes a password, not a user and a password. The **Username** field is used for an
`Authorization: Basic` header when you have put the Web UI behind a reverse proxy that enforces HTTP
authentication; with a plain Deluge install, leave it empty.

The password is required. Without it the client refuses to try: `Deluge password is required for Web
API authentication`.

The API endpoint is `/json` on the Web UI port. A URL base is joined in front of it, and if you
enter a path that already ends in `json` it is used unchanged.

## The daemon connection

Deluge's Web UI can be up and logged in while not connected to any daemon. Cinephage handles that
automatically, in order:

1. `auth.login` with the password. A rejected login is reported as invalid credentials.
2. `web.connected` to see whether the Web UI has a daemon.
3. If not, `web.get_hosts` and `web.connect` with the first configured host.

So a Web UI that opens with a daemon entry already defined will connect on its own. What Cinephage
cannot do is invent a daemon: with no hosts configured, the connection fails with `Deluge daemon is
not connected and no hosts are configured`, and the fix is in Deluge, not in Cinephage.

:::tip
If the Web UI is unresponsive rather than unauthorised, check the daemon first. A stopped
`deluged` leaves the Web UI serving pages and failing every RPC call.
:::

## Categories and the Label plugin

Deluge has no native categories; labels come from the **Label** plugin. Cinephage uses it when it is
there:

- **Movies** and **TV Shows** are sent as a label on the torrent.
- The label is applied after the torrent is added, through `label.set_torrent`, because the add
  calls ignore a label argument.
- A category that does not exist yet is created with `label.add`; an "already exists" answer is
  treated as success.

If the plugin is not enabled, label calls fail and the category list comes back empty. Cinephage does
not treat that as a fatal error — the grab still happens, without a label — which is why a Deluge
install with no Label plugin works but shows no categories and cannot filter its queue by them.

Enable it in Deluge under **Preferences → Plugins → Label**, then re-run the connection test: the
category list should stop being empty.

## Download directories

Deluge follows the same pattern as Transmission: the category becomes a subfolder of the default
download location.

1. An explicitly resolved save path is sent as `download_location`.
2. Otherwise, if a category is set, Cinephage reads `download_location` from
   `core.get_config_values` and appends the category: `/downloads` plus `tv` becomes
   `/downloads/tv`.
3. If the default location cannot be read, the torrent is added without a location and only the
   label is applied, which Cinephage logs as a label-only fallback.

Point **Client Path** at Deluge's default download location so that every category subfolder is
inside the mapped path.

## Seeding and removal

Deluge reports per-torrent `stop_at_ratio`, `stop_ratio`, `remove_at_ratio`, `ratio` and
`seeding_time`, and Cinephage reads them to decide whether a torrent has finished seeding. The same
rules as elsewhere apply:

- While a torrent is seeding, files are hardlinked or copied into the library rather than moved.
- A torrent that has stopped seeding is removable right away; while it is still seeding it only
  becomes removable once its limit is reached.
- **Remove completed downloads from client once seed goals are met** decides whether Cinephage
  deletes it once removable.

If Deluge itself is set to remove torrents at a ratio, it can delete one before Cinephage has
imported it. Leave the removal to Cinephage and let Deluge stop the torrent instead.

## Test connection

The test logs in, ensures a daemon connection, then reads:

- The libtorrent version, reported as `Deluge (1.2.x.x)`; the version call is optional and its
  absence is not an error.
- `download_location`, the default save path.
- The label list from `label.get_labels`.

## Common failures

| What you see | Cause and fix |
|---|---|
| `Deluge password is required for Web API authentication` | The **Password** field is empty |
| `Deluge authentication failed: Invalid password` | Wrong Web UI password |
| `Deluge daemon is not connected and no hosts are configured` | The Web UI has no daemon entry; add one in Deluge |
| `Failed to connect Deluge Web UI to daemon` | The host entry exists but the daemon is down or unreachable from the Web UI |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Wrong port, Web UI not started, or HTTPS against the plain Web UI |
| Category list is empty after a successful test | The Label plugin is not enabled |
| Torrents download but are never labelled | Same cause: without the plugin the label call fails |
| Import never happens | **Client Path** is the category folder instead of the parent download location |

The `core.get_libtorrent_version` call is the one place a Deluge connection test tolerates a failure:
older builds answer it with an error, and the test still passes.
