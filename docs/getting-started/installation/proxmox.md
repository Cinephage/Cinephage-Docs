---
title: Proxmox
description: Install Cinephage, a download client and a media server in one LXC container on Proxmox VE, without Docker.
---

# Proxmox

The [one-command](/getting-started/installation/one-command) installer recognizes a Proxmox server. It asks
for your language and the same three questions, then creates one LXC container and installs everything in it
without Docker. Cinephage is built there from its sources.

You need Proxmox VE 8.4 or newer, 20 GB of storage for the container, and 4 GB of memory while it builds.

## Run it

Open the **Shell** of your server in the Proxmox web page, and paste this line:

```bash
curl -fsSL https://raw.githubusercontent.com/Cinephage/Cinephage/main/install.sh | bash
```

It takes a few minutes. At the end it shows the address of Cinephage and the login of the programs it
installed.

If it stops before the end, for example after a power cut, run the same line again: it goes on from where it was.

## Where the library goes

| Choice | Use it when |
|---|---|
| A new virtual disk | Your library starts empty. Proxmox makes the disk; the container sees it as `/data`. |
| A folder of this server | You already have movies or series, or a large disk mounted on the server. |
| Separate folders | Movies, series, music and downloads are on different disks. Each download is then copied, and takes twice the space while it is kept. See [Separate folders](/getting-started/installation/one-command#separate-folders). |

Folders of the server are mounted in the container (bind mounts, `mp0` and following in its settings),
with the disks mounted inside them.

The programs need to write in that folder, and a container has its own users. The installer looks at the
owner of the folder:

- **It does not exist yet, or it is empty and belongs to root**: it is given to the container.
- **It belongs to root and has files in it**: the installer asks before giving it, with everything inside,
  to the container.
- **It belongs to a user of the server or of another container**: nothing changes. The programs run as
  that user.

Separate folders that already belong to someone must have the same owner, because the programs run as one
user. Folders of the system, such as `/mnt` or `/srv` themselves, are refused: choose one inside.

## What it creates

A container named `cinephage`, started with the server. Inside it:

| Path | Contents |
|---|---|
| `/data` | Your library and the `downloads` folder |
| `/config` | The settings of each program |
| `/config/.env` | The login of the programs and `BETTER_AUTH_SECRET` |
| `/opt/cinephage` | Cinephage itself, replaced at each update |

Each program is a service: `systemctl status cinephage`, or `qbittorrent`, `jellyfin` and so on, and
`journalctl -u cinephage` for its logs.

:::warning
A Proxmox backup of the container has `/config`, but not `/data`: neither a folder of the server nor the
new disk is part of it.
:::

## Update

Run the same line again on the server. It updates the container and every program in it, and builds
Cinephage again when there is a new version. The version you have keeps running until the new one is
ready.

## With the community scripts

The [community script](https://community-scripts.org/scripts/cinephage) also makes a container without
Docker, with Cinephage alone. To update it, type `update` in its console. The installer above does not
touch a container named `cinephage` that it did not create.
