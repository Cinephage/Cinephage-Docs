---
title: Users and authentication
description: Roles, sessions, bans, API keys and every way to sign in to a Cinephage instance.
---

# Users and authentication

Cinephage has two roles and no per-feature permission grid. Everything an account may do follows from
its role, a ban flag, and which credential it presented.

## Roles

| Role | Sees | Can do |
|---|---|---|
| Admin | Every menu item including Settings | Everything: libraries, indexers, imports, users, backups |
| User | Discover, Library, Calendar, Requests | Browse and read the shared library, make requests, manage their own account, language and sessions |

There is no third role and no way to grant a user one admin capability. The first account created by
the setup wizard is an admin; every later account is created as a user unless an admin says otherwise.

Two guards protect the instance from losing its last administrator:

- The last admin cannot be demoted (**The last admin cannot be demoted**) or deleted.
- A **banned** admin does not count as an admin for that guard, because a banned account cannot sign
  in. If only one unbanned admin remains, it is protected.

### What a user can actually reach

The UI hides Settings from a user, but the enforcement is server-side. Three layers apply:

1. The settings layout load calls `requireAdminPage`, which throws `403 Admin access required`
   (the user detail and bug-report pages call it directly too).
2. `hooks.server.ts` rejects `/settings` and `/livetv` page requests from a banned or non-admin
   account before the page loads.
3. `hooks.server.ts` holds an allowlist of API paths a user-role session may call. Anything else under
   `/api/` returns `403 Forbidden. Admin access required.`

The allowlist covers discover and search, the catalogue image cache, calendar and calendar
subscription, movie/series/music read endpoints, system status, request creation and own-request
cancellation, their own sessions, language, preferences, avatar, notifications feed, and media-server
account linking. Reads are GET-only; the only writes allowed are self-scoped (language, preferences,
own sessions, avatar upload, request creation/cancellation, notification mark-read, media-server linking).
Writes that belong to library management - auto search, subtitles, edits, job control, imports - stay
admin-only even though the pages that offer them are hidden anyway.

## Signing in

The login page offers whichever methods are configured:

| Method | Needs | Notes |
|---|---|---|
| Username and password | Nothing | Local accounts; can be hidden once SSO is on (`/login?local=1` still shows it) |
| Plex | A Plex server configured under **Settings → Connections → Media Servers** with Plex sign-in enabled | Uses the Plex PIN flow; a blocked pop-up answers "Your browser blocked the Plex pop-up" |
| Jellyfin Quick Connect | A Jellyfin server configured with Jellyfin sign-in enabled | Shows a code to enter in Jellyfin; the code expires |
| Emby | An Emby server configured with Emby sign-in enabled | Username and password are checked against Emby |
| Single sign-on (OpenID Connect) | Issuer URL, client ID, secret | Button label is configurable |

Auth endpoints (sign-in, sign-up, password reset requests, and the rest) are rate-limited to **5
requests per 15 minutes** per client address and endpoint, stored in the database, so a restart does
not clear the counter. The page reports "Too many attempts. Please wait a few
minutes and try again." Sign-out is deliberately excluded from the limiter.

### Two-factor sign-in

Anyone with a password can protect it with a code from an authenticator app (Aegis, 2FAS, Google Authenticator, a password manager) under **Profile → Two-factor sign-in**.

1. Select **Turn on two-factor** and enter your password.
2. Scan the QR code, or type the key into the app.
3. Enter the 6-digit code the app shows. Two-factor is only on once a code was right.
4. Keep the ten recovery codes somewhere safe. Each one signs you in once without the app, and they are not shown again. **New recovery codes** replaces them.

From then on the login page asks for a code after the password. A browser can be trusted for 30 days. Too many wrong codes lock the check for 15 minutes.

- The code is only asked after a **password**. Signing in through Plex, Jellyfin, Emby or single sign-on relies on that provider's own two-factor.
- API keys are not affected.
- For someone who lost both their phone and their recovery codes, an admin turns it off from that user's page under **Users**. The person signs in with the password alone and can turn it on again.
- An admin who is locked out runs `reset-admin-password.js` on the server, which also turns it off. See [I forgot my password](/support/faq/troubleshooting#i-forgot-my-password-how-do-i-get-back-in).

### Single sign-on

Under **Users → Sign-in**. Required to enable are the issuer URL and client ID; the client secret is
normally needed by confidential providers, and the page shows the redirect URI to register with your
provider. Three switches decide how accounts are created and mapped:

| Switch | On | Off |
|---|---|---|
| Create accounts for new users | Anyone the provider admits gets an account on first sign-in | Only accounts already linked can use SSO |
| Link existing accounts by verified email | A verified email signs into the matching local account and links it, admins included | No email-based linking |
| Update roles at every sign-in | Role follows the provider's groups each time | Role is set once, at account creation |

Group-to-role mapping takes a groups claim name (default `groups`) and a list of group/role pairs. If
you list any **User** groups, people in none of the listed groups are refused; with no user groups,
everyone else signs in as a user. The only admin is never demoted.

Consequences the page warns about, and enforces where it can:

- Hiding the password form is refused while no admin has a password, because if the provider goes down
  nobody could get in.
- Disabling SSO is refused if it would strand an admin. Non-admin accounts whose only credential was
  SSO can be stranded; the page counts them: "*N account(s) can no longer sign in.*"
- A plain-HTTP issuer sends the client secret and tokens unencrypted.

The same four fields can be supplied by `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` and
`OIDC_BUTTON_LABEL`; when they are, the UI marks them as set by the environment and stops accepting
edits for those fields.

## Sessions

Sessions are rows in the database, not signed cookies with an embedded payload. A session lasts **7
days** and its expiry is pushed forward once per day while it is in use. Cookie caching is off, which
means every request re-reads the session - that is why a ban, a demotion, a password change or
signing a device out takes effect on the next request instead of when the cookie expires.

Everyone finds the devices signed in to their own account under **Profile → Devices**. Each can be renamed
or signed out there, and the current one is marked. An admin does not see the devices of others: a new
password, a ban or a demotion signs an account out everywhere.

## Bans

An admin can ban an account for 24 hours, 3 days, 1 week, 30 days or permanently, with an optional
reason (default "Banned by an administrator"). What happens:

- Every existing session is deleted, so the person is signed out immediately.
- The `banned` flag fails closed for every role, including admins: a banned account cannot use an
  allowlisted read path either.
- A temporary ban carries an expiry; once it passes the account signs in again without intervention and
  the user list shows **Ban expired**.
- You cannot ban your own account: the server refuses it and the Ban button is disabled on your own page.
- **Unban** clears the flag and expiry.

## Passwords

- Minimum length is 8 characters; maximum 128. There is no complexity rule beyond that.
- A generated password in the create-user form is 20 characters from an alphabet without `l`, `I`, `0`,
  `O` or `1`, because it gets read aloud and typed by hand.
- Setting a password for someone else signs them out of existing password sessions. The UI says so.
- A Plex-only account has no password at all; setting one also turns local password login on for it.
- Users change their own password under **Profile**.

### Password reset

Reset links are email, so they need two things: a mail server under **Settings → Connections → Notifications**
and a base URL - the External URL, or `BETTER_AUTH_URL` / `ORIGIN`. With either missing, the **Forgot
password?** link is not rendered at all rather than offering a flow that cannot finish. The reset URL
is built from that base URL, never from the request's `Host` header, because that header can be forged.

| Limit | Value |
|---|---|
| Link lifetime | 1 hour |
| Requests per client | 5 per 15 minutes |
| Cooldown per account | 2 minutes |

The request endpoint answers the same way whether or not the address exists, and takes the same time
either way, so it cannot be used to enumerate accounts. Users need an email address on their profile to
receive a link.

## Avatars

Users upload their own picture under **Profile**; admins do not upload on their behalf.

| Property | Value |
|---|---|
| Formats | PNG, JPEG, WebP |
| Maximum size | 2 MB |
| Storage | `data/avatars/` |
| Visible to | Everyone - avatars render in shared UI |

Images are served through `/api/user/avatar/<userId>`, which any signed-in account can read. Where the
caller has a media-server link, that server's picture is used instead, proxied through
`/api/user/media-server/avatar/<serverId>`; that route only ever returns the caller's own linked picture.

## Media server accounts

Linking is how Cinephage knows which media-server identity belongs to which local account. It matters
for "continue watching" style features and for the Plex sign-in path.

- Users link their own account from **Profile → Media Server** with Quick Connect (Jellyfin), the Plex
  PIN flow, or their Emby credentials.
- An admin can link another account from that account's page. Jellyfin's direct link needs Quick
  Connect enabled on the server; Emby links against its user roster.
- Unlinking leaves the local account intact and only removes the association.

### Importing users from a media server

**Users → Import users** reads the server's user directory and offers to create local
accounts for it.

1. Choose the server. Only servers whose type exposes a user directory are offered.
2. Review the candidate list. Each row is classified before you can select it.
3. Select the accounts to create and confirm. At most **100** are created per batch.

| Status | Selectable | Meaning |
|---|---|---|
| importable | Yes | New local account will be created |
| link-existing | Yes | Email matches an existing unlinked account; the import links it instead |
| email-admin | No | Matches an administrator; that owner links it themselves |
| linked | No | Already associated with a local account |
| disabled | No | The server account is disabled |
| invalid-username / username-taken / email-taken | No | The derived username or email cannot be used |

Media servers never expose passwords, so each imported account gets a unique generated temporary
password that is shown once for hand-off. The exception is Plex with **Create accounts for new Plex
users** on: those accounts are created without a password and sign in through Plex. The import
re-fetches the roster and re-validates every selection immediately before creating anything, so a stale
preview cannot produce a duplicate or a hijacked link.

## API keys

Four kinds of key exist, all managed by the same key store:

| Key | Scope | Used by |
|---|---|---|
| Main API Key | `default: ['*']` - everything | Scripts, and anything that needs the whole API |
| Radarr / Sonarr / Prowlarr API Key | `arr` - only `/api/radarr/*`, `/api/sonarr/*` and `/api/prowlarr/*` | Seerr, autobrr, Shelfmark and other apps that expect a Radarr, Sonarr or Prowlarr server; created on demand |
| Media Streaming API Key | `livetv`, `streaming` | `.strm` files, M3U/XMLTV exports, HDHomeRun lineups, media servers |
| Calendar Feed | `calendar: read` | A per-account iCalendar subscription; created on first use |

How a key is presented:

- `x-api-key: <key>` works on every route.
- `?apikey=` or `?api_key=` is accepted **only** on `/api/radarr/*`, `/api/sonarr/*` and `/api/prowlarr/*`, because
  those clients put the key in the query string.
- `?api_key=` is accepted on the token routes (playlists, EPG, streams, `.strm` playback) because a
  player cannot always set headers.

Some behaviour worth knowing before you hand a key out:

- A **streaming** key cannot authenticate the general API. The app verifies that the presented key has
  `default: ['*']` before bridging it to a session; a streaming key is refused even for its owner, and
  refused on the auth surface outright.
- A **main** key is refused by the HDHomeRun tuner endpoints, which only accept streaming-scoped keys -
  those URLs end up in player configuration and logs.
- Regenerating a key destroys the old one immediately. `.strm` files and playlists keep the old value
  until you run **Update .strm URLs**, and satellite apps need the new key pasted in.
- Deleting an account deletes its keys with it; the confirmation dialog says so.

Streaming keys carry their own rate limit, separate from the general API limiter: 10,000 requests per
hour by default, adjustable with `STREAMING_API_KEY_RATE_LIMIT_MAX` and
`STREAMING_API_KEY_RATE_LIMIT_WINDOW_MS`. See [Authentication](/reference/api/authentication) for the
API-side rules and [Rate limiting](/reference/api/rate-limiting) for the general limits.

## Adding the first user after setup

1. Sign in as an admin.
2. **Users → Add User**: username, email, password (or **Generate**), role.
3. Hand over the password. They can change it under **Profile**, upload an avatar, and link a media
   server account themselves.

Usernames are 3–32 characters, letters, digits, underscore, and single periods or hyphens between
groups. Names such as `api`, `auth`, `login`, `root`, `setup` and `system` are reserved.
