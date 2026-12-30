---
title: Table reference
description: Every table in the Cinephage SQLite database, grouped by domain, with its purpose and key columns.
---

# Table reference

114 tables, including `schema_migrations`. Columns are listed selectively: the primary key, the foreign keys that define the relationship, and the columns that explain what the row is. JSON columns appear with the shape they hold in `schema.ts`.

For how these are created and upgraded, see [Schema overview](/reference/database/schema-overview).

## Auth and users

| Table | Purpose | Key columns |
|---|---|---|
| `user` | Accounts | `id`, `email`, `name`, `role`, `emailVerified`, `createdAt` |
| `session` | Active sessions | `id`, `token`, `userId`, `expiresAt`, `ipAddress` |
| `account` | Credential and OAuth links | `id`, `userId`, `providerId`, `accountId`, `password` |
| `verification` | Email and token verification | `id`, `identifier`, `value`, `expiresAt` |
| `apikey` | API keys issued to users | `id`, `referenceId`, `key`, `name`, `rateLimitEnabled`, `expiresAt` |
| `rateLimit` | API key rate-limit buckets | `id`, `key`, `count`, `lastRequest` |
| `userApiKeySecrets` | Encrypted full key, so a user can re-read it | `id`, `userId`, `encryptedKey`, `createdAt` |
| `user_preferences` | Per-user UI preferences | `user_id`, `key`, `value` |
| `user_request_settings` | Per-user request quotas and quality limits | `user_id`, `requests_disabled`, `auto_approve`, `movie_quota_limit`, `tv_quota_limit`, `selectable_resolutions`, `max_resolution` |
| `user_media_server_links` | Cinephage user ↔ media server user | `user_id`, `server_id`, `server_user_id`, `server_username` |

## Settings and configuration

Most configuration is key/value JSON rather than typed columns, so a new option needs no migration.

| Table | Purpose | Key columns |
|---|---|---|
| `settings` | Instance-wide key/value settings, including encrypted secrets | `key`, `value` |
| `library_settings` | Global library behaviour as one JSON blob | `key`, `value` |
| `naming_settings` | Active naming configuration | `key`, `value` |
| `naming_presets` | Saved naming schemes | `id`, `name`, `config`, `is_built_in` |
| `monitoring_settings` | Legacy monitoring configuration | `key`, `value` |
| `task_settings` | Per-task enable, interval, and schedule | `id`, `enabled`, `interval_hours`, `next_run_at` |
| `captcha_solver_settings` | Captcha solver options, proxy credentials encrypted | `key`, `value` |
| `language_settings` | Singleton row: default profile, locale, region, subtitle behaviour | `id`, `default_profile_id`, `metadata_locale`, `auto_sync_subtitles` |
| `cinephage_api_config` | Cinephage Network connection and identity overrides | `id`, `enabled`, `base_url`, `version_override`, `commit_override` |
| `cinephage_api_modules` | Per-module enable and settings (e.g. `library-streaming`) | `module_id`, `enabled`, `settings` |

## Library

| Table | Purpose | Key columns |
|---|---|---|
| `libraries` | Library definitions (movies, TV, music, anime subtypes) | `id`, `name`, `media_type`, `media_sub_type`, `language_profile_id` |
| `root_folders` | Paths media is written to | `id`, `path`, `media_type`, `read_only`, `preserve_symlinks`, `free_space_bytes` |
| `library_root_folders` | Many-to-many library ↔ root folder | `library_id`, `root_folder_id`, `is_default` |
| `movies` | Movie records and monitoring state | `id`, `tmdb_id`, `title`, `year`, `path`, `monitored`, `has_file`, `scoring_profile_id` |
| `movie_files` | One row per movie file | `id`, `movie_id`, `relative_path`, `size`, `quality`, `media_info`, `scene_name` |
| `series` | Series records and airing metadata | `id`, `tmdb_id`, `tvdb_id`, `title`, `monitored`, `season_folder`, `air_time`, `series_type` |
| `seasons` | Season rows | `id`, `series_id`, `season_number`, `monitored`, `episode_count` |
| `episodes` | Episode rows and per-episode monitoring | `id`, `series_id`, `season_number`, `episode_number`, `air_date`, `monitored`, `has_file` |
| `episode_files` | One row per episode file; may cover several episodes | `id`, `series_id`, `season_number`, `episode_ids`, `relative_path`, `quality` |
| `alternate_titles` | Extra titles used for search matching | `id`, `media_type`, `media_id`, `title`, `language`, `source` |
| `unmatched_files` | Files found on disk that no match was confident enough for | `id`, `path`, `parsed_title`, `suggested_matches`, `reason` |
| `external_id_cache` | TMDB ↔ IMDB ↔ TVDB id lookups | `tmdb_id`, `media_type`, `imdb_id`, `tvdb_id` |

## Scanning and jobs

| Table | Purpose | Key columns |
|---|---|---|
| `library_jobs` | Long-running scan, import, and match jobs | `id`, `type`, `status`, `phase`, `progress_current`, `progress_total` |
| `library_job_items` | Per-file rows inside a job | `id`, `job_id`, `status`, `kind`, `path`, `error_message` |
| `library_scan_history` | Completed scan summaries | `id`, `scan_type`, `status`, `files_scanned`, `files_added`, `unmatched_files` |
| `library_pattern_config` | Ignore and bonus patterns, structure overrides per library | `id`, `library_id`, `scope`, `bonus_patterns`, `structure_mode` |
| `duplicate_group_suppression` | Dismissed duplicate groups | `id`, `library_id`, `signature`, `signature_type` |
| `stalled_orphan_tracking` | Downloads that vanished from a client, so they are not re-added | `download_client_id`, `info_hash`, `first_stalled_at` |

## Acquisition

| Table | Purpose | Key columns |
|---|---|---|
| `indexers` | Configured indexers | `id`, `name`, `definition_id`, `enabled`, `base_url`, `priority`, `settings` |
| `indexer_status` | Health, cookies, and failure counters per indexer | `indexer_id`, `health`, `consecutive_failures`, `disabled_until`, `cookies` |
| `download_clients` | Client configuration | `id`, `name`, `implementation`, `host`, `port`, `download_path_local`, `download_path_remote` |
| `download_queue` | Active queue items | `id`, `download_client_id`, `download_id`, `title`, `status`, `progress`, `movie_id`, `episode_ids` |
| `download_queue_tombstones` | Queue items deliberately removed, suppressed from re-import | `id`, `download_client_id`, `remote_id`, `reason`, `suppressed_until` |
| `download_history` | Every grab and its outcome | `id`, `title`, `indexer_name`, `status`, `size`, `grabbed_at`, `imported_at` |
| `dead_download_searches` | Targets already searched and found dead | `target_key`, `searched_at` |
| `blocklist` | Releases that must not be grabbed again | `id`, `title`, `info_hash`, `reason`, `movie_id`, `series_id` |
| `pending_releases` | Delay-profile holding area before a grab | `id`, `title`, `score`, `delay_profile_id`, `process_at`, `status` |
| `rejected_releases` | Releases rejected by scoring, with reasons | `id`, `release_title`, `rejection_reasons`, `quality_profile_name` |
| `acquisition_intents` | One attempt to acquire a specific target | `id`, `media_type`, `movie_id`, `episode_ids`, `decision`, `status` |
| `acquisition_reservations` | Lock that stops two searches racing for one target | `id`, `intent_id`, `target_key`, `released_at` |
| `import_operations` | Import transaction log, including file replacement | `id`, `intent_id`, `queue_id`, `destination_path`, `new_file_id`, `status` |
| `import_failures` | Imports that failed, with the stage that failed | `id`, `source_path`, `destination_path`, `failure_stage`, `status` |

## Quality

| Table | Purpose | Key columns |
|---|---|---|
| `scoring_profiles` | Scoring profiles: thresholds, format scores, limits | `id`, `name`, `min_score`, `format_scores`, `is_default`, `media_kind` |
| `profile_size_limits` | Size bounds per profile | `profile_id`, `movie_min_size_gb`, `movie_max_size_gb`, `episode_min_size_mb` |
| `built_in_profile_score_overrides` | User edits to shipped profile scores, stored as diffs | `profile_id`, `format_scores` |
| `custom_formats` | Custom format definitions and conditions | `id`, `name`, `category`, `conditions`, `enabled` |
| `resolution_categories` | Resolution labels and search terms | `id`, `label`, `min_width`, `min_height`, `search_terms` |
| `delay_profiles` | Usenet and torrent delay rules | `id`, `name`, `usenet_delay`, `torrent_delay`, `quality_delays`, `preferred_protocol` |

## Subtitles

| Table | Purpose | Key columns |
|---|---|---|
| `language_profiles` | Ordered subtitle requirements plus audio preference | `id`, `name`, `audio`, `subtitles`, `cutoff_rank`, `minimum_score` |
| `subtitle_providers` | Provider configuration and health | `id`, `implementation`, `enabled`, `priority`, `api_key`, `requests_per_minute` |
| `subtitles` | Subtitle files on disk, linked to a movie or episode | `id`, `movie_id`, `episode_id`, `relative_path`, `language`, `is_forced`, `match_score` |
| `subtitle_search_state` | Failure memory per requirement, so dead candidates are not retried | `owner_type`, `owner_id`, `requirement_key`, `failed_attempts` |
| `subtitle_history` | Download, upgrade, and delete actions | `id`, `action`, `language`, `provider_name`, `match_score` |
| `subtitle_blacklist` | Provider results that must not be offered again | `id`, `provider_id`, `provider_subtitle_id`, `reason` |

## Requests and discovery

| Table | Purpose | Key columns |
|---|---|---|
| `requests` | Household requests and their state | `id`, `media_type`, `tmdb_id`, `status`, `requested_by`, `decided_by`, `seasons` |
| `request_notifications` | In-app notifications for request events | `id`, `user_id`, `request_id`, `event`, `read_at` |
| `smart_lists` | Dynamic lists and their refresh policy | `id`, `name`, `media_type`, `filters`, `auto_add_behavior`, `refresh_interval_hours` |
| `smart_list_items` | Cached items for a smart list | `id`, `smart_list_id`, `tmdb_id`, `title`, `in_library`, `position` |
| `smart_list_refresh_history` | Refresh runs and what changed | `id`, `smart_list_id`, `items_found`, `items_new`, `status` |
| `blocked_media` | Titles hidden from discovery and search | `id`, `tmdb_id`, `media_type`, `reason` |
| `blocked_keywords` | Keywords filtered out of search results | `id`, `keyword_id`, `name` |

## Notifications

| Table | Purpose | Key columns |
|---|---|---|
| `notification_connections` | External notification targets | `id`, `provider`, `enabled`, `events`, `config`, `consecutive_failures` |
| `notification_deliveries` | Delivery log, one row per attempt | `id`, `connection_id`, `event`, `ok`, `status_code`, `message` |
| `release_events` | Release windows used by the calendar | `id`, `media_type`, `media_id`, `kind`, `release_date`, `source` |
| `arr_notification_configs` | Radarr/Sonarr-compatible webhook targets | `id`, `app`, `name`, `on_grab`, `on_download`, `config` |
| `arr_id_mappings` | Cinephage ↔ arr app id mapping | `id`, `entity_type`, `entity_id` |

## Media servers

| Table | Purpose | Key columns |
|---|---|---|
| `media_browser_servers` | Jellyfin, Emby, and Plex connections | `id`, `server_type`, `host`, `api_key`, `on_import`, `path_mappings` |
| `media_server_synced_items` | Playback stats pulled from a server | `id`, `server_id`, `server_item_id`, `play_count`, `last_played_date`, `video_codec` |
| `media_server_synced_runs` | One row per stats sync | `id`, `server_id`, `status`, `items_synced`, `started_at` |

## Storage

| Table | Purpose | Key columns |
|---|---|---|
| `storage_items` | Unified view of every file on disk | `id`, `item_type`, `title`, `movie_file_id`, `episode_file_id`, `source_system` |
| `storage_item_server_links` | Which media server item a storage item maps to | `storage_item_id`, `server_id`, `synced_item_id` |
| `storage_insights` | Findings such as unused files or missing items | `id`, `insight_type`, `severity`, `details_json`, `reclaimable_bytes` |

## Streaming

| Table | Purpose | Key columns |
|---|---|---|
| `nntp_servers` | Usenet providers for direct streaming | `id`, `host`, `port`, `use_ssl`, `max_connections`, `priority` |
| `nzb_stream_mounts` | A mounted NZB, its parsed files, and stream state | `id`, `nzb_hash`, `status`, `media_files`, `streamability`, `expires_at` |
| `nzb_segment_cache` | Prefetched segments (MKV header, cues) that survive restarts | `id`, `mount_id`, `file_index`, `segment_index`, `data` |
| `stream_extraction_cache` | Extracted archive results and their expiry | `id`, `tmdb_id`, `extraction_result`, `expires_at` |

## Live TV

| Table | Purpose | Key columns |
|---|---|---|
| `stalker_portals` | Discovered Stalker portals | `id`, `url`, `endpoint`, `last_scanned_at` |
| `stalker_accounts` | Portal accounts and device identity | `id`, `portal_url`, `mac_address`, `enabled`, `token`, `sync_status` |
| `stalker_categories` | Channel categories from a portal | `id`, `account_id`, `stalker_id`, `title` |
| `stalker_channels` | Channels from a portal | `id`, `account_id`, `stalker_id`, `name`, `number`, `cmd` |
| `portal_scan_results` | Portal scanner hits | `id`, `portal_id`, `mac_address`, `status`, `channel_count` |
| `portal_scan_history` | Scanner runs | `id`, `portal_id`, `macs_tested`, `macs_found`, `status` |
| `channel_categories` | User-defined lineup categories | `id`, `name`, `position`, `color` |
| `channel_lineup_items` | Curated lineup with channel numbers | `id`, `account_id`, `channel_id`, `position`, `channel_number` |
| `channel_lineup_backups` | Fallback sources per lineup item | `id`, `lineup_item_id`, `channel_id`, `priority` |
| `epg_programs` | Programme guide entries | `id`, `channel_id`, `title`, `start_time`, `end_time`, `dvr_metadata` |
| `livetv_accounts` | Earlier Live TV account model, retained in upgraded databases | `id`, `name`, `provider_type`, `enabled` |
| `livetv_channels` | Earlier channel cache | `id`, `account_id`, `external_id`, `name` |
| `livetv_categories` | Earlier category cache | `id`, `account_id`, `external_id`, `title` |

## Music

| Table | Purpose | Key columns |
|---|---|---|
| `media_items` | Generic media identity used by music and mixed views | `id`, `kind`, `title`, `year`, `provider_refs` |
| `artists` | Artists, keyed by MusicBrainz id | `id`, `mbid`, `name`, `monitored`, `quality_profile_id` |
| `albums` | Release groups with monitoring and completeness | `id`, `mbid`, `release_mbid`, `artist_id`, `title`, `track_count`, `has_file` |
| `tracks` | Recordings within an album | `id`, `album_id`, `recording_mbid`, `track_number`, `title`, `has_file` |
| `track_files` | Audio files on disk | `id`, `track_id`, `relative_path`, `format`, `bitrate_kbps`, `duration` |
| `music_import_jobs` | Playlist and release import jobs | `id`, `url`, `recipe`, `phase`, `progress` |
| `music_lookup_cache` | Cached MusicBrainz lookups | `key`, `payload`, `fetched_at` |
| `music_scan_issues` | Folders that could not be matched cleanly | `id`, `root_folder_id`, `folder`, `reason`, `status` |
| `track_stream_cache` | Resolved stream URL per track | `track_id`, `url`, `expires_at` |

## History and diagnostics

| Table | Purpose | Key columns |
|---|---|---|
| `task_history` | Scheduled task runs | `id`, `task_id`, `status`, `results`, `errors`, `started_at` |
| `monitoring_history` | Searches performed by monitoring | `id`, `task_type`, `movie_id`, `series_id`, `releases_found`, `release_grabbed` |
| `rename_history` | Every rename attempt, as an audit trail | `id`, `file_id`, `old_path`, `new_path`, `success` |
| `renaming_failures` | Renames that failed, with the template used | `id`, `source_path`, `intended_path`, `naming_template`, `reason` |
| `metadata_conflicts` | Disagreements between metadata providers | `id`, `tmdb_id`, `conflict_type`, `provider_results`, `status` |
| `schema_migrations` | Applied migration versions | `version`, `name`, `checksum`, `success` |

## Reading the columns

- `id` is a UUID text column unless the table is a pure join or singleton.
- IDs referencing media are `movie_id`, `series_id`, `episode_id`, `album_id`, or `track_id`; they are text and are not all declared as foreign keys, because some tables outlive the row they point at on purpose (history and failures).
- `relative_path` is always relative to the media folder: the movie folder, or the directory of the owning episode file.
- JSON columns store arrays or objects as text. `media_info` on a file row holds codecs, HDR, languages, and subtitle languages as extracted by ffprobe.
- Timestamps are ISO 8601 strings in UTC, not SQLite date types.

## Related

- [Schema overview](/reference/database/schema-overview) for the DDL model and startup sequence
- [Backup and restore](/system/backup-restore) for copying the database safely
- [Architecture](/explanation/architecture) for which service owns which table
