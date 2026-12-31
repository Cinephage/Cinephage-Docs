---
title: Changelog
description: Every Cinephage release with its notes, generated from GitHub releases.
---

# Changelog

Every published release with its notes, newest first. The [Releases](/support/releases) page
explains the docker tag scheme; this page is the full history. Entries are generated from the
GitHub release feed by `npm run docs:sync` (refreshed every 6 hours), so no release needs a docs
edit.

{/* sync:changelog:start */}
## v0.20.0 - 31 December 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.20.0)

**Bug Fixes**

- **activity:** count all downloads in the badge, not those on the page, references [#681](https://github.com/Cinephage/Cinephage/issues/681)
- **activity:** delete only the chosen outcome of a release from the history
- **activity:** delete the repeats of music and unlinked history entries
- **activity:** do not download a blocklisted release again on retry
- **activity:** recognise a release fault as an import failure
- **api:** accept the tags Seerr creates for its requests ([#1112](https://github.com/Cinephage/Cinephage/issues/1112))
- **api:** count posters and live connections apart from other requests
- **arr-compat:** honor per-season requests in the Sonarr-compatible API ([#886](https://github.com/Cinephage/Cinephage/issues/886))
- **arr-compat:** name the download and media in import webhooks ([#1064](https://github.com/Cinephage/Cinephage/issues/1064))
- **arr-compat:** send upgrades only to On Upgrade webhooks, flagged isUpgrade ([#926](https://github.com/Cinephage/Cinephage/issues/926))
- **arr-compat:** stop out-of-memory on film lists and lookups by id
- **arr-import:** allow for a missing job timestamp
- **arr-import:** require the match job to follow the scan
- **arr:** accept a release resource with empty fields on grab
- **auth:** explain changes refused for the address, and accept the External URL, references [#681](https://github.com/Cinephage/Cinephage/issues/681)
- **blocklist:** block releases of an indexer that was deleted ([#1029](https://github.com/Cinephage/Cinephage/issues/1029))
- **blocklist:** keep a person's block when a download of it fails ([#1069](https://github.com/Cinephage/Cinephage/issues/1069))
- **captcha:** ask for the disk space the browser really needs
- **captcha:** download the captcha browser once, and only when allowed
- **captcha:** stop waiting for a window size that never comes
- **debrid:** blocklist a release the provider gave up on ([#1008](https://github.com/Cinephage/Cinephage/issues/1008))
- **debrid:** name the provider's state when a transfer fails ([#1034](https://github.com/Cinephage/Cinephage/issues/1034))
- **deploy:** use the file owner of Unraid in its template
- **dev:** stop background services piling up on dev server reloads
- **discover:** show the texts of the release status filter ([#1110](https://github.com/Cinephage/Cinephage/issues/1110))

**Features**

**Performance Improvements**

_…and 305 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.20.0)._

## v0.19.0 - 25 December 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.19.0)

:christmas_tree:  **Merry Christmas and a Happy New Year Ahead.** Thank you for using **Cinephage** :christmas_tree:

**Bug Fixes**

- **a11y:** give the profile dialog and Quality page tabs real tab semantics
- **acquisition:** enforce a movie's desired qualities at grab time
- **activity:** complete music support in activity, history and the home page
- **activity:** make the card counts, tab badge and list heading agree
- **activity:** send chosen sort to the server and stop ascending Media/Status sort from showing Z-to-A
- **api-docs:** replace explicit any types in the OpenAPI generator
- **api:** import Handle type from kit hooks
- **api:** tell the browser which field of a request was refused
- **arr:** support includeSeries in Sonarr calendar endpoint ([#730](https://github.com/Cinephage/Cinephage/issues/730))
- **auth:** adopt existing Plex links as identity rows
- **auth:** constant cookie names, per-request Secure attribute, references [#720](https://github.com/Cinephage/Cinephage/issues/720) [#615](https://github.com/Cinephage/Cinephage/issues/615)
- **auth:** count only usable admins for the last-admin guard
- **auth:** exempt signed live play tokens from stream rate limiting
- **auth:** fail closed for banned accounts on every route
- **auth:** guard the single sign-on settings against a lockout, references [#733](https://github.com/Cinephage/Cinephage/issues/733)
- **auth:** keep the link-by-email opt-in when a settings save omits it
- **auth:** let viewers link Emby and load music cover art ([#781](https://github.com/Cinephage/Cinephage/issues/781))
- **auth:** never demote an admin through role sync while no group maps to admin ([#751](https://github.com/Cinephage/Cinephage/issues/751))
- **auth:** normalize route checks against decoded path
- **auth:** one lockout guard for every write that can strand an account
- **auth:** stop /sign-out from inheriting the global sign-in rate limit
- **auth:** stop counting session checks as login attempts
- **auth:** trust only configured origins and loopback proxies
- **auth:** type the import actor and the email-admin status, references [#718](https://github.com/Cinephage/Cinephage/issues/718)
- **calendar:** clarify Library Only hiding filters, fix day-cell slot sharing

**Features**

**Performance Improvements**

_…and 568 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.19.0)._

## v0.18.5 - 21 December 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.5)

**Bug Fixes**

- align Renovate config on main with dev ([#807](https://github.com/Cinephage/Cinephage/issues/807))

## v0.18.4 - 5 December 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.4)

**Bug Fixes**

- **deps:** lift minimatch and cross-spawn past their advisories

## v0.18.3 - 5 December 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.3)

**Bug Fixes**

- **deps:** ship fast-xml-parser 5.12.1 to close CVE-2026-141469

## v0.18.2 - 26 November 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.2)

**Bug Fixes**

- **deps:** ship patched sveltekit, zod, fast-xml-parser and adapter-node

## v0.18.1 - 3 November 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.1)

**Features**

- **ci:** allow manually triggering Docker Build for a stable release tag
- **docker:** add admin password reset script to the docker image

## v0.18.0 - 2 November 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.0)

- feat(deps)!: migrate to SvelteKit 3 + adapter-node 6

**Bug Fixes**

- **acquisition:** hard-stage enforcement, intent lifecycle, and recoverable imports
- **activity:** always delete files and unify removal confirmation flow
- **activity:** confirm-and-exit instead of step-1 for wizard sessions from Unmatched
- **activity:** delete files when removing downloads ([#583](https://github.com/Cinephage/Cinephage/issues/583))
- **activity:** keep imported seeding torrents visible ([#563](https://github.com/Cinephage/Cinephage/issues/563))
- **activity:** parse quality/group and label the source for Attach/Accept history
- **api:** stat files before serving and update main API key fallback to use correct permission set for verification
- **arr-compat:** add downloadclient, fix lookup prefixes, fix Open in Radarr links
- **arr-compat:** implement Radarr/Sonarr exclusion list endpoints
- **arr-compat:** map language endpoints onto v2 language profiles
- **arr-compat:** parse Sonarr requests tvdbId identity against Cinephage tmdbid
- **arr-compat:** resolve case-insensitive routing + real language/languageprofile data
- **arr-compat:** stop command retries and accidental global-sweep fallback from hammering indexers
- **auth:** create Better Auth tables before first auth access
- **auth:** dual LAN + external-URL login support (Issue [#596](https://github.com/Cinephage/Cinephage/issues/596))
- **auth:** reconcile apikey DDL with better-auth 1.7 and upgrade to 1.7.5, closes [#569](https://github.com/Cinephage/Cinephage/issues/569)
- **auth:** stop API-key requests from crashing the server via cookies_set_after_response
- **auth:** strip __Secure- cookie prefix on LAN http login, not just the Secure attribute
- **blocklist:** auto-blocklist failed downloads, allow manual blocklisting from history
- **build:** pre-compile paraglide before vite build
- **captcha:** migrate to the official @camoufox/camoufox launcher
- **captcha:** passive-first two-phase solving and browser-context binary downloads, closes [#228](https://github.com/Cinephage/Cinephage/issues/228)
- **cinephage:** point unregistered installs at registration in all gateway 401s
- **cinephage:** preserve release version prefix

**Features**

**Performance Improvements**

**Reverts**

**BREAKING CHANGES**

_…and 391 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.18.0)._

## v0.17.0 - 10 September 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.17.0)

**Bug Fixes**

- **api:** stat files before serving and update main API key fallback to use correct permission set for verification
- **build:** pre-compile paraglide before vite build
- **captcha:** passive-first two-phase solving and browser-context binary downloads, closes [#228](https://github.com/MoldyTaint/Cinephage/issues/228)
- **cinephage:** preserve release version prefix
- **CI:** resolve typecheck errors
- **db:** make all remaining INSERT sites idempotent with onConflictDoNothing
- **db:** never brick boot when startup VACUUM fails
- **db:** purge legacy orphaned unmatched_files rows (migration 131)
- **discover:** prevent SectionRow TMDB request loop
- **docker:** add AbortSignal.timeout to healthcheck fetch
- **docker:** allow 10m startup grace for first-run camoufox download ([#516](https://github.com/MoldyTaint/Cinephage/issues/516))
- **docker:** chown intermediate .cache dir in shallow ownership path, closes [#516](https://github.com/MoldyTaint/Cinephage/issues/516)
- **docker:** create camoufox staging dir on non-root direct runs ([#516](https://github.com/MoldyTaint/Cinephage/issues/516))
- **docker:** exclude generated paraglide from build context
- **docker:** measured camoufox logging, interrupted-install recovery, staging sweep ([#516](https://github.com/MoldyTaint/Cinephage/issues/516))
- **download-clients:** enforce boolean safety for sequentialDownload
- **download-clients:** improve error message for failed torrent addition
- **download-clients:** prevent import-exhausted failures from being resurrected by polling, closes [#502](https://github.com/MoldyTaint/Cinephage/issues/502)
- **downloadClients:** fall back to get_cats for SABnzbd 5.x categories ([#482](https://github.com/MoldyTaint/Cinephage/issues/482))
- **downloadClients:** resolve relative SABnzbd complete_dir via local path mapping ([#489](https://github.com/MoldyTaint/Cinephage/issues/489))
- **downloadClients:** stalled progress timeout, blocked extensions and search cache
- **downloads:** prevent duplicate torrent tracking
- **filesystem:** cache root folder paths to prevent event-loop freeze on large directories ([#495](https://github.com/MoldyTaint/Cinephage/issues/495))
- **filters:** let manual grabs override size validation
- **import:** apply manual episode/season overrides when filename parses successfully during manual import

**Features**

**Performance Improvements**

_…and 132 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.17.0)._

## v0.16.0 - 8 August 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.16.0)

**Features**

- **unraid:** add ca_profile.xml at repo root for CA submission

## v0.15.1 - 8 August 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.15.1)

**Bug Fixes**

- **license:** restore canonical GPL-3.0 text for GitHub/Unraid CA detection

## v0.15.0 - 3 August 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.15.0)

**Features**

- add Russian (ru) localization ([#472](https://github.com/MoldyTaint/Cinephage/issues/472))

## v0.14.2 - 31 July 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.14.2)

**Bug Fixes**

- **deps:** upgrade all dependencies to latest, resolve 11 vulnerability advisories
- **renovate:** move schedule to packageRules so dashboard is created immediately
- revert baseBranches to baseBranchPatterns (correct Renovate v42+ key)

## v0.14.1 - 31 July 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.14.1)

**Bug Fixes**

- **renovate:** move schedule to packageRules so dashboard is created immediately

## v0.14.0 - 30 July 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.14.0)

**Bug Fixes**

- **acquisition:** make movie occupancy bucket-aware for multi-quality
- **activity:** parse release group at write time instead of re-parsing titles
- **activity:** resolve "Unknown" media titles in monitoring history
- add missing required_formats to scoring_profiles CREATE TABLE
- build errors - button-in-button and deprecated svelte:component
- **captcha:** improve Cloudflare challenge bypass reliability
- cascade failed queue cleanup when history is deleted
- **dashboard:** improve stat cards with inline expand, storage icons, and resolve lint
- **dashboard:** prevent free space from being counted multiple times when root folders share a filesystem
- **db:** break circular dependency blocking isolated migration tests
- **db:** guard migration 119 against missing release_group column
- disable chokidar symlink following to prevent CPU spike on NAS
- **discover:** decouple search-on-add from monitoring
- **discover:** keyword blocklist now filters dashboard sections and takes effect immediately
- **discover:** prevent infinite /api/discover request loop in debug mode
- **discover:** use movie-specific descriptions for search and monitored toggles
- **downloads:** capture downloads log domain and harden monitor grace handling
- **downloads:** forward release size in grab requests from detail pages
- **downloads:** harden vanished-download recovery from awaiting state
- **downloads:** integrate 'awaiting' recovery status and fix recovery test
- **downloads:** sweep stalled torrents whose only queue rows are failed
- **downloads:** use API magnet for public trackers instead of torrent endpoints
- **format:** differentiate 0 from null in formatBytes
- **grab:** drop unused quality field and return proper error codes
- **grab:** enforce size limits on manual grabs

**Features**

**Reverts**

_…and 239 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.14.0)._

## v0.13.0 - 29 June 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.13.0)

**Bug Fixes**

- **dashboard:** improve stat cards with inline expand, storage icons, and resolve lint
- **dashboard:** prevent free space from being counted multiple times when root folders share a filesystem
- **discover:** keyword blocklist now filters dashboard sections and takes effect immediately
- **downloads:** harden vanished-download recovery from awaiting state
- **downloads:** integrate 'awaiting' recovery status and fix recovery test
- **naming:** preserve &#123;CleanTitle&#125; behavior and correct OriginalTitle tests
- **naming:** wire originalTitle into movie folder creation
- **profiles:** persist `preventDowngrades` in built-in profiles
- **profiles:** prevent repeated grabs, reject unknown sizes when limits set, and default preventDowngrades to true
- recover vanished downloads via client path reconstruction with auto-retry
- **release:** show old theatrical-only titles as Released after 3 years
- resolve type error, svelte state warnings, and empty snippet in library and logs components
- resolve TypeScript error on LibraryBreakdownItem slug type mismatch
- **root-folders:** prevent root folder path validation self-overlap when editing
- **ui:** persist discover debug filter state, improve carousel arrow visibility, and align mobile action row

**Features**

- add &#123;OriginalTitle&#125; and &#123;OriginalCleanTitle&#125; naming tokens
- **dashboard:** link storage card to storage maintenance page
- **discover:** enrich discover media hero with video clips and backdrops
- **library:** apply UX improvements, contextual back button, and sidebar cleanup to TV series
- **library:** improve movie detail mobile UX with sticky action bar and layout refinements
- **library:** redesign movie detail header with improved layout and metadata
- **library:** restore library scope on back navigation and show library name in back button
- **library:** streamline movie detail sidebar by removing header duplicates and merging storage into details
- **profiles:** add prevent resolution downgrades option, closes [hi#scoring](https://github.com/hi/issues/scoring)
- **ui:** add Discord/GitHub links to logged in footer menu

_…and 2 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.13.0)._

## v0.12.0 - 23 June 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.12.0)

**Bug Fixes**

- **activity:** delete all deduplicated sibling rows when removing an activity entry
- **activity:** migrate Failed stat to history and restore delete for failed records
- **activity:** show contextual status label instead of generic active downloads count
- add season override to Match Folder modal for unparseable filenames
- allow editing and deleting user-created custom formats
- **auth:** handle http origins in trusted origins validation
- **blocklist:** blocked keywords no longer re-added after server restart
- **blocklist:** improve blocked # page(s) UX consistency
- **ci:** lower coverage thresholds to match current baseline
- clarify block labels and improve removal cleanup
- **config:** migrate csrf.checkOrigin to trustedOrigins wildcard
- contain sidebar to dynamic viewport height to prevent menu overflow blocking page scroll
- convert empty string to null for permanent blocklist duration
- **csrf:** replace broken SvelteKit wildcard CSRF with proper LAN origin guard
- **dashboard:** make Coming Up items clickable links to library detail pages
- **deps:** bump undici to 7.28.0 and ua-parser-js to 2.0.10 (security)
- **discover:** default series type to Anime when TMDB detection identifies anime content
- **discover:** persist search query in URL and add back button on detail pages
- **discover:** show matched blocked keywords on content block screen
- enable profile-driven upgrades between streaming and downloaded media
- hide media type filter in manual importer when launched from library item
- **importer:** show root folders in folder browser.
- **indexers:** add torznab URL auto-discovery and improve caps handling
- **indexers:** auto-disable orphaned managed indexers on connection test failure
- **indexers:** decouple path routing from category restriction, drop dead vars

**Features**

_…and 73 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.12.0)._

## v0.11.0 - 29 May 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.11.0)

**Bug Fixes**

- add aria-label to FilterDrawer backdrop for a11y
- add missing previewTimeout declaration in naming page
- add Space key support to ActivityStatusPopover for a11y
- add Zod validation to 9 routes missing server-side input validation
- address code review findings - separate enhanced cache, interactive-only caching, variant burst cap, indexer creation dedup, timeout 20s
- align metadata refresh task ID to kebab-case
- auto-blocklist releases when downloads stall due to no seeders
- avoid doubling category info in compact status labels
- build errors from API migration — ApiError export, cancelEpgSync rename, data reactivity, [@const](https://github.com/const) placement
- calendar page error handling, validation, race conditions, and locale
- **ci:** formatting fix
- clear in-flight settings promise on TMDB cache invalidation
- clear stalledSince map on service stop and add requireAdmin to settings GET
- complete media-link dedup in dashboard and i18n BlocklistTable headers
- correct activity_history_days30 translation from '14 days' to '30 days'
- correct Content-Length after PNG wrapper stripping and Uint8Array types
- correct HLS playlist rewriting for fMP4 streams with audio renditions
- **dashboard:** prevent tv size pill in storage card from overflowing on smaller screens
- deduplicate blocklist entries on insert to prevent re-grab loops
- Don't expose saved passwords
- guard against NaN from parseInt in blocklist API query params
- guard against undefined seasonNumber in episode title formatting
- i18n activity tags and locale-aware date formatting, refactor BlocklistTable
- i18n ActivityStatusPopover hardcoded strings
- i18n ActivityTable missing closing tag and formatting

**Features**

**Performance Improvements**

_…and 87 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.11.0)._

## v0.10.0 - 28 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.10.0)

**Bug Fixes**

- add release_date and first_air_date indexes to TABLE_DEFINITIONS
- resolve lint issues in calendar page
- use i18n keys for calendar panel section headers and formatting touch-ups

**Features**

- add calendar and upcoming API endpoints
- add calendar navigation item and i18n keys
- add calendar page with month grid and day detail panel
- add calendar query service with getCalendarData and getUpcomingItems
- add Coming Up widget to dashboard showing next 7 upcoming movies/episodes
- add releaseDate and firstAirDate columns to movies and series
- add TMDB now_playing and upcoming endpoints with caching
- extend metadata refresh to process all movies and series with release dates

## v0.9.1 - 28 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.9.1)

**Bug Fixes**

- resolve typecheck, lint, and test issues

## v0.9.0 - 28 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.9.0)

**Features**

- add collection support to database schema and naming system
- add metadata refresh task and improve TMDB caching
- update movie APIs for collection support

## v0.8.2 - 27 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.8.2)

**Bug Fixes**

- send short commit SHA to Cinephage API in release workflow

## v0.8.1 - 27 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.8.1)

**Bug Fixes**

- remove Discord notification from release workflow

## v0.8.0 - 27 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.8.0)

**Bug Fixes**

- add missing LiveTvProviderType imports for cast expressions
- always return HLS type for Cinephage IPTV streams
- remove IptvOrgSelector export from component index
- remove unused import and prefix unused mode prop in CinephageIptvAccountForm
- restore release files to v0.7.4 and migrate release-please action
- revert Drizzle-incompatible casts in select clauses
- use spaces instead of tabs in YAML workflow files

**Features**

- add Cinephage API auth helper to IptvOrgProvider
- add Cinephage IPTV playlist fetch and M3U parser
- add Cinephage IPTV types, config, and backupUrls to M3uChannelData
- add CinephageIptvAccountForm component and countries proxy endpoint
- add CinephageIptvProvider with backup URL support
- migrate streaming API consumer and build publish to API v2
- proxy IPTV countries through Cinephage API
- replace IPTV-org sync with Cinephage API playlist endpoint
- update IptvOrg testConnection to use Cinephage API
- wire Cinephage IPTV into account modal, table, and page
- wire Cinephage IPTV into provider factory, account manager, API schemas, and provider defs

## v0.7.4 - 26 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.7.4)

**Bug Fixes**

- improve publish-release error diagnostics

## v0.7.3 - 26 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.7.3)

**Bug Fixes**

- correct publish-release API key header name

## v0.7.2 - 26 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.7.2)

**Bug Fixes**

- dispatch downstream workflows from release-please, add workflow_dispatch triggers
- use dev ref for workflow_dispatch calls

## v0.7.1 - 26 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.7.1)

**Bug Fixes**

- switch publish and discord workflows from release event to tag push

## v0.7.0 - 26 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.7.0)

**⚠ BREAKING CHANGES**

- **subtitles:** The /api/subtitles/providers/analytics endpoint response shape has changed. The analytics object (successRate, responseTimes) is removed. Provider fields are now at top level. Throttle state now includes consecutiveFailures, lastError, and lastErrorAt.
- **auth:** BETTER_AUTH_SECRET must now be explicitly set as an environment variable. The auto-generated .auth-secret file fallback is removed. Existing deployments must copy their secret from data/.auth-secret into the BETTER_AUTH_SECRET env var before upgrading, or all sessions and encrypted API keys will be lost.

**Features**

- **activity:** add activity stats endpoint and enhance activity retrieval with scope filtering
- **activity:** add search_error status, activity source tracking, and fix import failure detection
- **activity:** add selectable history and active queue IDs for bulk actions
- **activity:** implement activity history management and SSE events
- **activity:** implement download queue tombstones for local removal suppression
- add auto-fill version/commit from GitHub releases to streaming indexer
- add automated release pipeline triggered by semver tags
- add configuration backup and restore with encrypted secrets
- add content rating filter to discover page
- add downloads to allowlist, path-guard tests for symlink handling and realpath resolution
- add graceful shutdown handler for background services
- add i18n infrastructure with Paraglide JS v2
- add isPlayed and playedPercentage to media explorer query
- add Kinozal indexer support
- add language filter to discover page
- add Live TV channel name cleanup workflow and HLS playlist fixes
- add media move functionality and enhance root folder management
- add media subtype support for root folders and enforce anime root folder settings
- Add milkie.cc private tracker
- add missing messages and project.inlang files to Docker build
- add missing settings API endpoints
- add native subtitle sync engine with cleanup
- add playback sessions and persisted support logs

**Bug Fixes**

**Refactoring**

**Performance**

**Styling**

**Documentation**

**Testing**

**Miscellaneous**

_…and 351 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.7.0)._

## v0.6.1 - 26 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.6.1)

**Bug Fixes**

- bump postcss and uuid to resolve security vulnerabilities

## v0.6.0 - 25 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.6.0)

**Features**

- skip stream probing for instant playback startup

**Bug Fixes**

- add seeding limit checks for Transmission and Deluge
- address date parser edge cases — bare Z handling, test fixes, coverage
- address date parser edge cases — bare Z handling, test fixes, coverage
- **ci:** add gate job matching branch protection required check
- Replace GO style date parser with a working one
- Replace GO style date parser with a working one
- restore canBeRemoved for non-seeding torrents after PR 291

**Performance**

- optimize logs page load time by 30-50x

**Styling**

- add CHANGELOG.md to .prettierignore and format
- format CHANGELOG.md with Prettier

**Documentation**

- improve README clarity and structure

**Miscellaneous**

- remove .vscode directory and add to .gitignore

## v0.5.0 - 21 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.5.0)

**� BREAKING CHANGES**

- **subtitles:** The /api/subtitles/providers/analytics endpoint response shape has changed. The analytics object (successRate, responseTimes) is removed. Provider fields are now at top level. Throttle state now includes consecutiveFailures, lastError, and lastErrorAt.
- **auth:** BETTER_AUTH_SECRET must now be explicitly set as an environment variable. The auto-generated .auth-secret file fallback is removed. Existing deployments must copy their secret from data/.auth-secret into the BETTER_AUTH_SECRET env var before upgrading, or all sessions and encrypted API keys will be lost.
- **indexers:** Removes preferMagnetUrl setting from all indexers

**Features**

- **activity:** add activity stats endpoint and enhance activity retrieval with scope filtering
- **activity:** add search_error status, activity source tracking, and fix import failure detection
- **activity:** add selectable history and active queue IDs for bulk actions
- **activity:** implement activity history management and SSE events
- **activity:** implement download queue tombstones for local removal suppression
- add auto-fill version/commit from GitHub releases to streaming indexer
- add automated release pipeline triggered by semver tags
- add configuration backup and restore with encrypted secrets
- add content rating filter to discover page
- add downloads to allowlist, path-guard tests for symlink handling and realpath resolution
- add graceful shutdown handler for background services
- add i18n infrastructure with Paraglide JS v2
- add isPlayed and playedPercentage to media explorer query
- add Kinozal indexer support
- add language filter to discover page
- add list view with auto/manual grab for movies and tv shows
- add Live TV channel name cleanup workflow and HLS playlist fixes
- add media move functionality and enhance root folder management
- add media subtype support for root folders and enforce anime root folder settings
- Add milkie.cc private tracker
- add missing messages and project.inlang files to Docker build
- add missing settings API endpoints

**Bug Fixes**

**Refactoring**

**Styling**

**Documentation**

**Testing**

**Miscellaneous**

_…and 364 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.5.0)._

## v0.4.0 - 21 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.4.0)

**0.4.0 (2026-04-21)**

**Features**

- Add Discord announcement to auto-release workflow — by MoldyTaint

**Bug Fixes**

- Skip ci/docs/test/style scoped commits from release triggers — by MoldyTaint
- Resolve release workflow issues and backfill changelog — by MoldyTaint
- Fix commit detection in auto-release workflow — by MoldyTaint

## v0.3.0 - 21 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.3.0)

**0.2.1 (2026-04-19)**

**Features**

- Use git-cliff for release changelog generation — by MoldyTaint

**Bug Fixes**

- Fix Transmission seed ration and time settings not set correctly (#290) — by Tamás Nagy
- Correct git-cliff template variable (timestamp not date) — by MoldyTaint

## v0.2.1 - 19 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.2.1)

**0.2.1 (2026-04-19)**

**Features**

- Use git-cliff for release changelog generation

**Bug Fixes**

- Fix Transmission seed ration and time settings not set correctly (#290)
- Correct git-cliff template variable (timestamp not date)

**0.2.0 (2026-04-17)**

**Features**

- Extract MediaServerStatsSection component for unified status page
- Add unified status page data loader
- Create unified status page composing storage and media server sections
- Add unified summary cards and combined scan/sync status to status page
- Add isPlayed and playedPercentage to media explorer query
- Redesign playback column with isPlayed and playedPercentage indicators
- Redesign media explorer filter bar with tiered chip layout

**Bug Fixes**

- Clamp playedPercentage to 100 to prevent progress bar overflow
- Resolve lint errors (each keys, unused var, unused props)

**Refactoring**

- Update general settings nav tabs to use unified Status page
- Remove old maintenance and server-stats pages in favor of unified status page
- Strip overview sections from storage and media server components
- Remove redundant overview cards and charts from unified status page

**Styling**

- Format media explorer changes

**Miscellaneous**

- Formatting, uppercase codec labels, add rootFolderIds, export MediaExplorerTable

**0.1.2 (2026-04-16)**

**Bug Fixes**

- Unify scoring profiles into single DB source, fix profile-not-found on add-to-library
- Gate cloudflare streaming live test behind LIVE_TESTS env var

**0.1.1 (2026-04-15)**

**Features**

- Add auto-fill version/commit from GitHub releases to streaming indexer

**0.1.0 (2026-04-15)**

**Features**

- Add dynamic capability discovery for Newznab/Torznab
- Add multi-source tracking for deduplicated releases
- Add external ID extraction for improved media matching
- Add BitSearch public torrent indexer

**Bug Fixes**

**Refactoring**

**Performance**

**Styling**

**Documentation**

**Testing**

**Miscellaneous**

**Bot**

**Nix**

**Ci**

**Security**

_…and 681 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.2.1)._

## v0.2.0 - 17 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.2.0)

**Full Changelog**: https://github.com/MoldyTaint/Cinephage/compare/v0.1.3...v0.2.0

## v0.1.3 - 16 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.1.3)

**Full Changelog**: https://github.com/MoldyTaint/Cinephage/compare/v0.1.2...v0.1.3

## v0.1.2 - 15 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.1.2)

**Full Changelog**: https://github.com/MoldyTaint/Cinephage/compare/v0.1.1...v0.1.2

## v0.1.1 - 15 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.1.1)

**Full Changelog**: https://github.com/MoldyTaint/Cinephage/compare/v0.1.0...v0.1.1

## v0.1.0 - 15 April 2026 - [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.1.0)

**What's Changed**
**Features**
- fix: enhance search input handling and NZB-Mount test connection behavior by @keonramses in https://github.com/MoldyTaint/Cinephage/pull/63
**Dependencies**
- chore(ci): bump actions/github-script from 7 to 8 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/26
- chore(deps): bump the minor-and-patch group with 4 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/27
- chore(ci): bump actions/checkout from 4 to 6 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/35
- chore(ci): bump actions/setup-node from 4 to 6 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/36
- chore(ci): bump actions/attest-build-provenance from 2 to 3 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/37
- chore(deps): bump lucide-svelte from 0.561.0 to 0.562.0 in the minor-and-patch group by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/38
- chore(deps): bump svelte-check from 4.3.4 to 4.3.5 in the svelte group by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/39
- chore(ci): bump actions/checkout from 4 to 6 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/45
- chore(ci): bump actions/attest-build-provenance from 2 to 3 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/46
- chore(deps): bump typescript-eslint from 8.50.0 to 8.50.1 in the minor-and-patch group by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/47
- chore(deps): bump svelte from 5.46.0 to 5.46.1 in the svelte group by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/48
- chore(deps): bump the minor-and-patch group across 1 directory with 3 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/54
- chore(deps): bump globals from 16.5.0 to 17.0.0 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/53
- chore(ci): bump SethCohen/github-releases-to-discord from 1.15.1 to 1.19.0 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/57
- chore(deps): bump the minor-and-patch group with 5 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/58
- chore(deps): bump the svelte group with 2 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/59
- chore(deps): bump undici from 7.16.0 to 7.18.2 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/64
- chore(ci): bump softprops/action-gh-release from 1 to 2 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/92
- chore(deps): bump the svelte group with 3 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/94
- chore(deps): bump the minor-and-patch group with 8 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/93
- chore(deps): bump fast-xml-parser from 5.3.3 to 5.3.4 by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/99
- chore(deps): bump daisyui from 5.5.14 to 5.5.16 in the tailwind group by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/103
- chore(deps): bump the svelte group with 2 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/102
- chore(deps): bump the minor-and-patch group with 4 updates by @dependabot[bot] in https://github.com/MoldyTaint/Cinephage/pull/101
**Other Changes**

**New Contributors**

**Full Changelog**: https://github.com/MoldyTaint/Cinephage/commits/v0.1.0
_…and 124 more changes - see the [GitHub release](https://github.com/Cinephage/Cinephage/releases/tag/v0.1.0)._
{/* sync:changelog:end */}
