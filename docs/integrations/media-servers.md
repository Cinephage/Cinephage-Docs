---
title: Media servers
description: Connect Jellyfin, Emby, or Plex so library changes show up without a manual scan, and keep playback stats in Cinephage.
---

# Media servers

Cinephage can tell a media server when files change, pull playback statistics back from it, and let people sign in with their media server account. All three are optional; nothing about importing or renaming depends on a media server being connected.

Supported servers are Jellyfin, Emby, and Plex. Jellyfin and Emby share the same API, so they behave identically here.

## What a connection does

| Function | Jellyfin | Emby | Plex |
|---|---|---|---|
| Notify on file changes | Yes | Yes | Yes, by refreshing the library section |
| Pull play counts and last-played | Yes | Yes | Yes |
| Sign in with this server | Quick Connect | Username and password | Plex account |
| Server-side plugin | Cinephage plugin | Not used | Not used |

A connection does not make Cinephage a player. Playback stays in the media server; Cinephage only reports paths and reads statistics.

## Add a server

1. Open **Settings → Integrations → Media Servers** and select **Add Media Server**.
2. Pick Jellyfin, Emby, or Plex.
3. Fill in **Name**, **Host**, and **API Key**.
4. Select **Test** before saving. The test connects with the values in the form, reads the server name and version, and reports the result; for a saved server it also records the last test time and outcome.
5. Choose which events should notify this server, add path mappings if the paths differ, and save.

**Host** must include the scheme and port. The defaults are `http://localhost:8096` for Jellyfin and Emby, and `http://localhost:32400` for Plex. If the media server runs in another container, `localhost` is wrong — use the container name or its LAN address.

The display name is limited to 20 characters. It is only a label; it does not have to match the server's own name.

:::tip
The test adopts what actually answered. If you select Jellyfin and test an Emby host, the saved server type becomes Emby. Product detection reads `/System/Info/Public` for Jellyfin and Emby and `/identity` for Plex; it never guesses from a version number.
:::

## API keys

| Server | Where the key comes from |
|---|---|
| Jellyfin | Dashboard → API Keys → create a key for Cinephage |
| Emby | Dashboard → Advanced → API Keys |
| Plex | A Plex token, from the account or the server's token settings |

Keys are encrypted at rest with the instance master key. The API never returns a stored key; the settings form shows a blank field and treats an empty submission as "keep the existing key".

:::warning
Stored keys are encrypted with the credential master key: `ENCRYPTION_MASTER_KEY` (or
`ENCRYPTION_MASTER_KEY_FILE`) when set, otherwise a key derived from `BETTER_AUTH_SECRET`. Replacing
whichever one is in use makes stored media server keys undecryptable. The connection then fails
authentication even though the key is still valid at the server. Re-enter the key after rotating the
secret.
:::

## Notification events

Four toggles control what Cinephage reports to a server. All four are on by default.

| Toggle | Fires when |
|---|---|
| **On Import** | A new file is imported into the library |
| **On Upgrade** | A file is replaced by a better-scoring release |
| **On Rename** | A file or folder is renamed or moved |
| **On Delete** | A file is removed from the library |

Updates are queued rather than sent one at a time. The queue waits 5 seconds, deduplicates by path, and sends at most 50 updates per batch. A subtitle download, a subtitle sync, and a rename inside the same window therefore produce one request per server, not three.

If a server rejects the batch, the failure is logged and the other servers still receive theirs. Nothing is retried; the next scan or import sends fresh updates.

For Jellyfin and Emby the batch goes to `/Library/Media/Updated` with a list of `Path` and `UpdateType` (`Created`, `Modified`, `Deleted`). Plex has no equivalent endpoint, so Cinephage refreshes the library section that contains the path instead.

## Path mappings

A path mapping translates the path Cinephage knows into the path the media server knows. Add one row per prefix:

| Local path | Remote path |
|---|---|
| `/mnt/media` | `/media` |
| `/mnt/downloads` | `/downloads` |

Matching is a plain prefix match on the local path, with trailing slashes ignored. `/mnt/media/Movies/Film (2020)/Film.mkv` with the mapping above becomes `/media/Movies/Film (2020)/Film.mkv`. The first matching row wins, so put the most specific prefix first.

You need a mapping whenever the two processes see different mount points: separate Docker containers with different volume targets, Cinephage on the host and the media server in a container, or two machines with different share names.

You do not need one when both see the same absolute path.

## What breaks when paths do not map

The failure is quiet, which is what makes it expensive to diagnose.

- **Jellyfin and Emby** accept `/Library/Media/Updated` for a path they do not know and answer `200 OK`. The file is not scanned, no error appears in Cinephage, and the new episode stays invisible until the server's own scheduled scan runs.
- **Plex** looks for a library section whose location contains the reported path. With no match, it logs `Plex library refresh found no matching section` and falls back to a full refresh of every section. That works, but on a large library it is a heavy scan triggered by every import.

Symptoms to look for: imports complete in Cinephage and the file is on disk, but the media server shows nothing new; or the server rescans everything after each import. Check the Cinephage log for the reported path, then compare it with the media server's library paths.

If a path mapping is added or corrected later, the next import or rename uses it. Files already imported are not re-announced; trigger a scan in the media server once.

## Playback statistics

Cinephage pulls statistics from every enabled server on a six-hour interval and stores one row per server item. The sync records:

- play count, last played date, played percentage, and watched state
- video codec, profile, bit depth, resolution, HDR format, and bitrate
- audio codec, channels, channel layout, bitrate, and languages
- subtitle languages, container, file size, and duration

These values feed the storage and playback views and the "unplayed" insight. The sync is read-only against the server; it is not a library import, and it does not create movies or episodes.

The **Sync Servers** button on **Settings → Monitoring → Storage Maintenance** runs the same job immediately. Progress is streamed to the page while it runs.

## Sign-in with a media server

Each server has its own toggle, and they are independent of notifications:

| Toggle | Behaviour |
|---|---|
| **Allow sign in with Jellyfin** | Adds a Quick Connect button to the login page, and lets users link this server from their profile |
| **Allow sign in with Emby** | Adds a username and password button to the login page |
| **Allow sign in with Plex** | Adds a Plex button for accounts this server is shared with |

Sign-in only authenticates. Whether a new account is created, and with which permissions, is decided under **Settings → Users**. See [Users and authentication](/system/users-and-auth).

Linking a Jellyfin account uses Quick Connect: Cinephage shows a short code, the user enters it in Jellyfin, and Cinephage stores the server user id and a username snapshot. No password and no Jellyfin access token are stored. If a server has Quick Connect disabled, an administrator can assign the link from the user's page instead.

## Managing servers

- **Disable** keeps the configuration and stops all notifications and statistics for that server.
- **Delete** removes the server, its API key, and its playback statistics: rows in
  `media_server_synced_items` cascade away with the server.
- The table shows the last test time and result; a failed test is shown in place of the server status.
- **Install Cinephage plugin** is offered for Jellyfin only. It installs the companion plugin from Cinephage's repository and restarts Jellyfin, which interrupts playback for a few seconds.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Test fails with a connection error | Wrong host, wrong port, or the server is on another network | Use the address the Cinephage container can reach, including the scheme |
| Test fails with 401 or 403 | Key belongs to a different server, or was revoked | Create a new key on that server and re-enter it |
| Test succeeds, imports do not appear | Path mapping missing or wrong | Compare the logged path with the server's library path |
| Plex rescans everything on each import | The reported path is outside every library section | Add a mapping that lands inside the Plex section path |
| Statistics never update | Server disabled, or the sync never ran | Enable the server and run **Sync Servers** on Settings → Monitoring → Storage Maintenance |

## Related

- [Notifications](/integrations/notifications) for external alerts about grabs, imports, and failures
- [Streaming](/integrations/streaming) for `.strm` playback through a media server
- [Subtitles](/integrations/subtitles) for sidecar files written next to the video
