---
title: NZBGet
description: Connect NZBGet over JSON-RPC, create its categories first, and read its status codes correctly.
---

# NZBGet

NZBGet is a lightweight Usenet downloader with a JSON-RPC API. It needs very little: a host, a port,
credentials and a category name. The one thing it will not do for you is create that category.

## Connection

Add it at **Settings → Integrations → Download Clients → Add Download Client → NZBGet**.

| Field | Value |
|---|---|
| **Name** | Anything; defaults to `NZBGet` |
| **Host** | Hostname or IP. A pasted `http://` prefix or trailing slash is stripped |
| **Port** | `6789` by default |
| **Username** | **Control** username from NZBGet's settings |
| **Password** | The matching password |
| **Use SSL** | On if NZBGet is served over HTTPS |
| **Enabled** | Keep on |
| **Use URL Base** / **URL Base** | For a reverse proxy that publishes NZBGet under a prefix |

Credentials are sent as HTTP basic auth, but only when **both** fields are filled. A username without
a password produces an unauthenticated request, which NZBGet rejects — so enter both or neither,
depending on how the control interface is configured.

The API lives at `/jsonrpc` under the configured base. Every call is a JSON-RPC method: `version`,
`status`, `config`, `append`, `appendurl`, `listgroups`, `history`, `editqueue`.

## Categories

Cinephage passes the category name to NZBGet's `append` call, and NZBGet decides where it goes.

:::warning
NZBGet categories must already exist. Cinephage does not create them, and does not read them back:
the category list stays empty even on a working connection. A category name that NZBGet does not
know is not an error: the download lands in NZBGet's default destination.
:::

Create `movies` and `tv` under **Settings → CATEGORIES** in NZBGet, each with its own `DestDir`, and
make sure that `DestDir` is inside **MainDir**. The **Client Path** in Cinephage should point at the
main directory, since NZBGet reports each finished item's own `DestDir` as its content path.

A post-processing parameter is attached to every append (`x-category`), which is what lets NZBGet
scripts see the category even when the category itself is a passthrough.

## Adding a release

| Field sent | Value |
|---|---|
| Name | The release title |
| Category | The **Movies** or **TV Shows** value from the client form |
| Priority | `0` normal, `50` high, `100` force |
| Paused | True when **Start As** is Pause |
| Duplicate key | The release info hash, with `SCORE` dupe mode |
| Content | Base64 NZB through `append`, or a URL through `appendurl` |

The duplicate key means NZBGet refuses a release it already has rather than adding a second copy,
which is the behaviour you want when a retry and a fresh search overlap.

Which call is used depends on what Cinephage has: an NZB already in hand goes through `append` as
base64, while a bare download URL goes through `appendurl` and leaves the fetching to NZBGet. The
two paths fail differently — the first fails in Cinephage, when it cannot retrieve the NZB, and the
second fails in NZBGet, with whatever error the tracker returned to it.

## Removal

Usenet downloads have no seeding phase, so the rules are simple:

- A download can be moved as soon as it exists, and removed once its status is `SUCCESS`.
- Removal goes through `editqueue`: `HistoryDelete` for a finished item, falling back to
  `GroupDelete` for one still active.
- The delete-files flag is not passed to NZBGet at all: the import has already copied the files into
  the library, so there is nothing to keep or delete on the download side.

NZBGet does not implement the optional retry call other clients have, so a failed NZB does not get a
second attempt inside the client. Cinephage treats the failure as a failed grab and searches again.

## Status mapping

| NZBGet status | Cinephage state |
|---|---|
| `DOWNLOADING` | Downloading |
| `QUEUED` | Queued |
| `PAUSED` | Paused |
| `SUCCESS` | Completed |
| `FAILURE`, `DELETED` | Error |

An unknown status is treated as downloading rather than failed, so a newer NZBGet state does not
turn a working queue red.

## Test connection

The test calls `status`, then `version`, then `config` for `MainDir`. Only the first two decide
success: a `config` call that fails — which happens when the control account is restricted — leaves
the save path blank and the test still passes. The reported save path is `MainDir`, not the category
destination, so a blank path here does not mean imports will fail.

## Streaming from NZBGet's servers

Cinephage reads NZBGet's news servers from the same `config` call: `Server1.Host`, `.Port`,
`.Username`, `.Password`, `.Connections`, `.Encryption` and `.Level`. Unlike SABnzbd, NZBGet returns
real passwords to an authenticated caller, so direct NZB streaming can be set up from what it
reports. See [Streaming](/integrations/streaming).

## Common failures

| What you see | Cause and fix |
|---|---|
| `Authentication failed. Check username/password or API key.` | Wrong control credentials, or only one of the two fields filled |
| `Unable to reach the download client. Check host, port, SSL, and URL base.` | Wrong port, NZBGet not running, or HTTPS against a plain HTTP control port |
| `Download client API endpoint not found. Check host, port, and URL base path.` | **URL Base** set when NZBGet is served at the root |
| Downloads land in the default category | The category name in Cinephage does not exist in NZBGet, or its `DestDir` is outside `MainDir` |
| Test passes but shows no save path | The control account cannot read `config`; harmless |
| Files import from the wrong folder | **Client Path** does not match NZBGet's `MainDir` |
| Same release added twice | The NZB has no info hash, so NZBGet's dupe key cannot match it |

Category problems in NZBGet are silent by design — the download succeeds and imports from the
default folder, which is why a wrong `DestDir` looks like a naming bug rather than a configuration
one.
