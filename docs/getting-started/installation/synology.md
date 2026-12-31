---
title: Synology
description: Install Cinephage on a Synology NAS with a Container Manager project.
---

# Synology

On a Synology, Docker comes from **Container Manager**, which needs DSM 7.2 or newer. Do not use the
[one-command](/getting-started/installation/one-command) installer here.

## 1. Prepare the folders

Install **Container Manager** from Package Center. Then create these folders in File Station; the
project does not start when one is missing:

```text
docker/cinephage/config
data/downloads
data/movies
data/tv
```

`docker` is a shared folder that Container Manager creates. `data` is a shared folder for your library:
use another name if you already have one, but keep the downloads in the same shared folder as the
library, so that a download still seeding does not take space twice.

## 2. Find your user number

Programs in containers write files as a user number. The first account created on a Synology is usually
`1026`, in group `100`. To check, turn on SSH in **Control Panel → Terminal & SNMP**, connect, and type
`id`: `uid` and `gid` are the two numbers. Turn SSH off again afterwards.

This account needs read and write access to both shared folders.

## 3. Create the project

In **Container Manager → Project → Create**:

- **Project name**: `cinephage`
- **Path**: `docker/cinephage`
- **Source**: create `docker-compose.yml`, then paste this:

```yaml
services:
  cinephage:
    image: ghcr.io/cinephage/cinephage:latest
    container_name: cinephage
    restart: unless-stopped
    init: true
    shm_size: 256m
    security_opt:
      - no-new-privileges:true
    ports:
      - '3000:3000'
    environment:
      TZ: Europe/Paris
      PUID: 1026
      PGID: 100
      BETTER_AUTH_SECRET: replace-this-with-a-long-random-text
    volumes:
      - /volume1/docker/cinephage/config:/config
      - /volume1/data:/data
```

Change four things: `TZ`, `PUID` and `PGID`, the secret (at least 32 random characters; a password
manager can make one, and it must never change afterwards), and `/volume1` if your shared folders are on
another volume.

Skip the web portal page, then finish. When the project is green, open `http://<address of the NAS>:3000`:
[First run](/getting-started/first-run) takes over. The library folders are `/data/movies` and `/data/tv`.

A download client and a media server are installed the same way, or from Package Center. In the setup
assistant, give their address as the IP of the NAS, not `localhost`.

## Update

In **Container Manager → Image**, update `ghcr.io/cinephage/cinephage` when it says an update is
available. If the version at the bottom of the Cinephage sidebar stays the same, stop the project in
**Project**, then choose **Action → Build**. Your settings are in `docker/cinephage/config` and are kept.
