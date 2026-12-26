---
title: First run
description: Complete the setup wizard, store a TMDB API key, and add root folders so Cinephage can work.
---

# First run

On a fresh install Cinephage has no users, so every request is redirected to `/setup`. The wizard
creates the administrator account, then an assistant helps you with everything else. The pages open in
the language of your browser; the menu at the top changes it.

## The setup wizard

### Step 1 - Welcome

The first screen explains that an admin account is needed. Select **Get Started**.

### Step 2 - Create Admin Account

| Field | Rules |
|---|---|
| **Username** | 3–32 characters, letters, numbers and underscores, with single periods or hyphens between segments. Signed in with this, not the email. |
| **Email** | Required and used for account recovery, not for sign-in. |
| **Password** | At least 8 characters with one uppercase letter, one lowercase letter, one number and one special character. |
| **Confirm Password** | Must match. |

The username is lowercased when saved, so `Admin` and `admin` are the same account. A handful of
names are refused because they collide with application routes or system identities - `api`, `auth`,
`login`, `logout`, `signin`, `signout`, `signup`, `register`, `root`, `setup`, `system`, `profile`
and `user`.

When you select **Create Account**:

1. The account is created with the **Admin** role. The first account is always an administrator.
2. Two API keys are generated for it automatically: a **Main API Key** and a **Media Streaming API
   Key**. The Main key has full API access; the Media Streaming key is scoped to Live TV and
   streaming endpoints for media servers and `.strm` playback. The per-account calendar feed has its
   own separately scoped key. If key creation fails, the wizard still completes and warns you - the
   keys can be generated later in **Settings → System → General**.
3. Setup is marked complete once a user exists, so the redirect to `/setup` stops.

### Step 3 - Setup Complete

The confirmation screen appears, and after two seconds the setup assistant opens.

:::note
There is no login screen at this point - the wizard signs you in. From now on, `/login` asks for the
username and password. Plex, Jellyfin, Emby and OIDC sign-in appear as additional buttons only after
an administrator configures them.
:::

## The setup assistant

Five steps, each of which you can skip. Leaving is safe: the dashboard shows **Continue setup** until
you finish.

| Step | What it does |
|---|---|
| **Folders** | Creates the folders for movies, series, anime and music, or uses the ones you already have, and adds them to the library. |
| **Downloads** | Connects your download client. With the [one-command installer](/getting-started/installation/one-command) there is nothing to fill in. |
| **Watching** | Connects Jellyfin, Plex or Emby. A Jellyfin that came with the installer is set up completely: account, libraries and connection. |
| **Details** | Checks your TMDB key and saves it. |
| **Check** | Tries everything and says what still needs attention, with a button to fix it. It also reports a download folder that Cinephage cannot see. Last, it asks whether this install may be [counted anonymously](/support/faq/general#what-is-the-anonymous-install-count). |

You can open it again at any time at `/setup/assistant`. Installs older than the assistant are not
asked to go through it; they get the question about the anonymous count on the dashboard.

## Configure the app by hand

The assistant covers the steps below. They are also where to change something later.

The dashboard shows a **Get Started** row while the instance has no indexer, no download client, no
root folder and no library content: **Add Indexer**, **Add Client**, **Add Folder** and, if no TMDB
key is stored, **Setup TMDB**. Work through them in this order.

### 1. TMDB API key

Movie and TV metadata, images, search and Discover all come from TMDB. Without a key, adding or
refreshing a title fails with `TMDB API Key not configured`.

1. Create a free account at [themoviedb.org](https://www.themoviedb.org/settings/api) and request an
   API key.
2. In Cinephage, open **Settings → System → Metadata Providers**.
3. Select **TMDB** and paste the **API Key (v3 auth)** value.
4. Save. The dashboard's **Setup TMDB** button disappears once a key is stored.

TheTVDB is optional on the same page: it supplies broadcast air times so the calendar can show a local
start time. MusicBrainz, used for music, needs no key.

### 2. Root folders

A root folder is the directory Cinephage writes into. You need one per media type you intend to use.

1. Open **Settings → Library & Storage → Root Folders**.
2. Select **Add Root Folder**.
3. Fill in the form:

   | Field | What it does |
   |---|---|
   | **Name** | Label shown in lists, e.g. `Movies`. |
   | **Media Type** | Movies, TV Shows or Music. |
   | **Library Subtype** | Standard or Anime (music has no anime shelf). |
   | **Path** | The path as the Cinephage process sees it, e.g. `/media/movies`. |
   | **Read-only folder (catalog only, no imports)** | Catalogue existing files without writing to them - for virtual mounts such as NZBDav. |
   | **Monitor new content** | When off, content found by a scan or manual match is added unmonitored. |
   | **Preserve symlinks (for Rclone mounts)** | Recreate symlinks at the destination instead of copying bytes. |

4. Validate the path. The form reports **Path is valid**, **Path is readable** or **Path not
   accessible**; a path the process cannot see cannot be saved.
5. Save, then mark one folder per media type as the default. There must always be exactly one default
   once a folder exists for that type.

:::warning
The path must be the one inside the container, not the host path. With the Compose file from
[Docker](/getting-started/installation/docker), `/path/to/media:/media` means root folders start
with `/media/`.
:::

### 3. Indexers

**Settings → Integrations → Indexers** holds the search sources: the bundled Cardigann definitions,
your own YAML definitions, or a sync from Prowlarr or Jackett. Configure at least one before
expecting automatic downloads to find anything. See [Indexers](/integrations/indexers).

### 4. Download client

**Settings → Integrations → Download Clients** connects qBittorrent, Transmission, Deluge, rTorrent,
aria2, SABnzbd, NZBGet, a debrid service or slskd. The client's download directory must be reachable
from Cinephage at the path the client reports. See
[Download clients](/integrations/download-clients).

If you only stream, you can skip this step - the hosted streaming service works without a client.

### 5. Libraries

Five libraries exist from the start: **Movies**, **Anime Movies**, **TV Shows**, **Anime Series** and
**Music**. They are system libraries and cannot be deleted, but you can attach root folders to them
and change their defaults in **Settings → Library & Storage → Libraries**.

Add a library when you want a separate shelf - Kids, Documentary, a second TV root on another disk.
Each library has a media type, a subtype, one or more root folders and per-library defaults for
monitoring, search-on-add and subtitles.

## Accounts for other people

**Settings → Users** creates additional accounts:

| Role | Can do |
|---|---|
| **Admin** | Everything: settings, users, libraries, indexers, downloads |
| **User** | Browse the shared library read-only, use Discover and submit requests |

Users see a reduced sidebar - Discover, Library, Calendar and Requests - and no Settings menu. Open
an account to reset its password, ban it or review its active sessions. See
[Users and authentication](/system/users-and-auth).

## If the wizard does not appear

| Symptom | Cause |
|---|---|
| Login page instead of `/setup` | A user already exists. The wizard is one-shot; create more accounts from Settings → Users. |
| Redirect loop on `/setup` | Cookies are blocked, so the session cannot be stored. Allow first-party cookies for the site. |
| `BETTER_AUTH_SECRET is not set` in the log | The environment file is not being read, or the variable is empty. See [Docker](/getting-started/installation/docker). |
| Account created, dashboard empty | Expected. The library is empty until you add titles. |

Next: [Adding media](/getting-started/adding-media).
