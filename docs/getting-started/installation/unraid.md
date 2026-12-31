---
title: Unraid
description: Install Cinephage on Unraid from Community Applications.
---

# Unraid

Cinephage is in Community Applications. Do not use the [one-command](/getting-started/installation/one-command)
installer here: Unraid runs from memory, so what it installs would be gone after a restart.

## Install

1. Open the **Apps** tab and search for `cinephage`. If there is no **Apps** tab, install the
   Community Applications plugin first.
2. Click **Install** and fill in the page:

   | Field | Value |
   |---|---|
   | Config | Keep `/mnt/user/appdata/cinephage` |
   | Media, Downloads | Your folders. See [One share for everything](#one-share-for-everything) first. |
   | Auth Secret | A long random text. In the Unraid terminal, `openssl rand -base64 32` makes one. Never change it afterwards. |
   | Timezone | Yours, for example `Europe/Paris` |
   | PUID, PGID | `99` and `100`, the user and group that own files on Unraid. They are under **Show more settings**. |

3. Click **Apply**, then open the web page from the icon of the container. [First run](/getting-started/first-run)
   takes over from there.

The template installs Cinephage alone. Install a download client and a media server from the **Apps** tab
too, then connect them in the setup assistant with the IP address of your server, not `localhost`.

## One share for everything

A finished download that is still seeding can appear in the library without taking space twice, but only
when both folders are in the same share **and** reach Cinephage through the same path. With one `data`
share:

```text
/mnt/user/data
├── downloads
├── movies
└── tv
```

- Set **Media** to `/mnt/user/data` and clear **Downloads**.
- In Cinephage, the library folders are then `/media/movies` and `/media/tv`.
- Give the download client the same path: `/mnt/user/data` as `/media`, saving in `/media/downloads`.

With two separate shares everything works, but each import is a copy.

## Update

Unraid shows **apply update** beside the container in the **Docker** tab. Your settings are in
`appdata` and are kept.
