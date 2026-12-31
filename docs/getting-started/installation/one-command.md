---
title: One command
description: Install Cinephage, a download client and a media server on Windows, Linux or macOS by answering three questions.
---

# Install with one command

The installer asks three questions, then installs Cinephage and the programs you choose, already
connected to each other. You do not need to know Docker or write a configuration file.

## Run it

**Windows** - open PowerShell from the Start menu, paste this line and press Enter:

```powershell
irm https://raw.githubusercontent.com/Cinephage/Cinephage/main/install.ps1 | iex
```

**Linux and macOS** - open a terminal, paste this line and press Enter:

```bash
curl -fsSL https://raw.githubusercontent.com/Cinephage/Cinephage/main/install.sh | bash
```

Cinephage runs inside Docker. If Docker is missing, the installer offers to install it on Windows and
Linux; on macOS it gives you the link to Docker Desktop. After installing Docker Desktop, Windows may
need a restart: run the same line again afterwards.

On **Proxmox**, the same line works in another way: see [Proxmox](/getting-started/installation/proxmox).
On a NAS, follow the page of your system instead: [Unraid](/getting-started/installation/unraid) or
[Synology](/getting-started/installation/synology).

## The three questions

| Question | Good to know |
|---|---|
| Where to keep movies and series | Usually one main folder, on a drive with plenty of room. Movies, series, music and downloads each get a folder inside it. If you already have `D:\Media\Movies` and `D:\Media\TV`, choose `D:\Media`, not one of the two: nothing in it is moved. On Windows it must be on a drive of the computer, because Docker Desktop cannot use a network drive. Folders on several disks: see [Separate folders](#separate-folders). |
| Which program downloads | qBittorrent, Transmission or Deluge for torrents, SABnzbd or NZBGet for Usenet, or none. |
| Which program plays your library | Jellyfin, Plex, Emby, or none. Jellyfin is set up for you. Plex and Emby need a few steps of their own, in their own page. |

Then the installer shows a summary and asks what to do:

- **Install and start.**
- **Only create `docker-compose.yaml` and `.env`**, without starting anything. Read or change them, then
  run the same line again, or the commands the installer shows.
- **Save these files and the settings in another folder.** The installer remembers it for the next time. It
  refuses a folder that already has a `docker-compose.yaml` or `.env`.
- **Cancel.**

When it is done, your browser opens and [First run](/getting-started/first-run) takes over. The
installer also shows the login of the programs it installed. It is the same for all of them, and is
kept in the `.env` file described below.

## Separate folders

The first question also accepts one folder for movies, one for series, one for music and one for downloads,
for example when they are on different disks. The programs see them in one place, whatever their real path:

| Your folder | In Cinephage and the media server |
|---|---|
| Movies | `/data/movies` |
| Series | `/data/tv` |
| Music | `/data/music` |
| Downloads | `/data/downloads` |

No music? Keep the folder the installer proposes. The setup assistant then asks which kinds of library you
want. Anything else, such as anime, goes in the main folder the installer proposes.

:::warning
Between separate folders each download is **copied**, even when they are on the same disk. It takes longer,
and twice the space for as long as the download is kept, for example while it is seeding. With one main
folder it appears in the library at once and takes its space once. Choose separate folders only when you
need them.
:::

## What it creates

Everything is in one folder: `Cinephage` in your user folder on Windows, `cinephage` on Linux and
macOS, unless you picked another one.

| File | Contents |
|---|---|
| `docker-compose.yaml` | The programs. You can edit it; the installer never replaces it. |
| `.env` | Ports, time zone, the login of the programs and `BETTER_AUTH_SECRET`. Keep it private, and back it up with your data. |
| `config` | The settings of each program, on Linux. On Windows and macOS they are in Docker volumes named `cinephage_…-config`. |

If a port is already used, the installer takes the next free one and shows the right address at the
end.

## Update

Run the same line again. It downloads the current versions, restarts what changed and keeps your
settings. It is also what to do when an install stopped before its end.

## If you deleted the install folder

Your accounts and settings can still be there. Run the same line again: the installer finds them and asks
what to do.

- **Use them again** brings the install back as it was, with the same passwords.
- **Start from scratch** erases the accounts and settings, after a confirmation. Your movies and series
  stay.

On Linux the settings are in the install folder itself, in `config`. If you deleted that too, only
starting from scratch is left.

## Install without questions

Answers given in the environment are not asked for:

```bash
curl -fsSL https://raw.githubusercontent.com/Cinephage/Cinephage/main/install.sh |
  CINEPHAGE_MEDIA=/srv/media CINEPHAGE_CLIENT=qbittorrent CINEPHAGE_SERVER=jellyfin CINEPHAGE_YES=1 bash
```

| Variable | Values |
|---|---|
| `CINEPHAGE_MEDIA` | Folder for movies and series |
| `CINEPHAGE_MOVIES`, `CINEPHAGE_TV`, `CINEPHAGE_MUSIC`, `CINEPHAGE_DOWNLOADS` | [Separate folders](#separate-folders) for movies, series, music and downloads |
| `CINEPHAGE_CLIENT` | `qbittorrent`, `transmission`, `deluge`, `sabnzbd`, `nzbget`, `none` |
| `CINEPHAGE_SERVER` | `jellyfin`, `plex`, `emby`, `none` |
| `CINEPHAGE_YES` | `1` accepts the summary, and installing Docker if it is missing |
| `CINEPHAGE_DIR` | Install folder |
| `CINEPHAGE_LANG` | `en`, `fr`, `de`, `es`, `ru`. On Windows the installer speaks the language of the system. On Linux, macOS and Proxmox it asks for it the first time. |
| `CINEPHAGE_IMAGE` | Another Cinephage image, for example a pinned version |
