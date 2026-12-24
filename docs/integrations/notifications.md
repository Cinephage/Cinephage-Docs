---
title: Notifications
description: Send grab, import, request, health, and disk events to Discord, Telegram, ntfy, Pushover, Gotify, Notifly, email, or a JSON webhook.
---

# Notifications

Notification connections are outbound only: Cinephage pushes an event to a service you already use. The connections on this page belong to the instance and are managed by admins, so one Discord channel can serve the whole household. Each user can also have [personal connections](#personal-connections).

## Supported providers

| Provider | Transport | Required settings |
|---|---|---|
| Webhook | HTTP `POST` or `PUT` with a JSON body | URL, method, optional `Authorization` header |
| Discord | Channel webhook | Webhook URL, optional bot display name |
| Telegram | Bot API | Bot token, chat ID, optional topic ID |
| ntfy | HTTP publish | Topic; server URL and access token optional |
| Pushover | Application API | Application token, user key, priority, optional sound |
| Gotify | HTTP | Server URL, application token, priority |
| Notifly | Workflow trigger API | API key, workflow ID, subscriber ID |
| SMTP | Mail submission | Host, port, encryption, from address, recipients |

SMTP can reuse the mail server configured under **Settings → System → General**: leave the host blank and the connection sends through that server. Otherwise set host, port, and encryption per connection. **None** sends credentials unencrypted and is only appropriate for a relay on your own network.

All connections are managed under **Settings → Integrations → Notifications**. The page also holds the low-disk threshold, which is not per connection.

## Events

A connection subscribes to one or more events, or to **All events**. `test` is never selectable.

| Event | Fires when |
|---|---|
| `grab` | A release is sent to a download client |
| `import` | A download is imported into the library |
| `upgrade` | An existing file is replaced by a better-scoring release |
| `request_pending` | A user submits a request that needs approval |
| `request_approved` | A request is approved |
| `request_declined` | A request is declined |
| `request_available` | A requested title becomes available in the library |
| `request_failed` | A request could not be fulfilled |
| `request_expired` | A pending request passed its expiry |
| `report_opened` | Somebody reports a problem with a title |
| `report_closed` | A reported problem is answered |
| `cleanup_scheduled` | A [cleanup rule](/libraries/cleanup) is about to delete titles |
| `cleanup_deleted` | A cleanup rule deleted titles |
| `task_failed` | A scheduled task ends in failure, or a [Live TV recording](/live-tv/recordings) fails |
| `download_failed` | A queue item fails in the download client |
| `health_issue` | An indexer, download client, media server, subtitle provider or Live TV account turns unhealthy |
| `low_disk_space` | A root folder drops below the free-space threshold |

Each event carries a title, a body, an optional poster, and a deep link into the app. The link is absolute when an external URL is configured, so a phone notification opens the right page.

## Add a connection

1. Open **Settings → Integrations → Notifications** and select **Add connection**.
2. Pick a provider. The form shows only the fields that provider needs.
3. Fill in the settings and select **Send test**. The test runs before anything is saved.
4. Choose the events, name the connection, and save.

Saving stores the configuration with secrets encrypted at rest. The API returns which secret fields are set, never their values. On edit, an empty secret field means "keep the stored value" - clearing a token requires deleting the connection.

Disabled connections stay in the table and keep their history, but receive nothing.

## Personal connections

Under **Profile → My notifications**, any user can add a Discord, Telegram, Pushover, ntfy or Gotify connection of their own. It only gets what is about their own requests and reports, never those of others, and admins do not see it in their list.

These connections can only send to public addresses, or to a server that one of the instance's own connections uses already. That way a user account cannot be used to reach your local network. To let people use an ntfy or Gotify server on your network, add a connection to it here first.

## Delivery, retries, and backoff

Publishing an event never blocks the operation that caused it. An import does not fail because Telegram is unreachable, and one broken connection does not stop the others.

Every attempt is written to a delivery log with the rendered message, the result, the HTTP status when there was one, and the error text. The log is kept for 14 days and pruned hourly. The notifications page shows the most recent deliveries per connection and can re-send one.

After consecutive failures a connection backs off, so a dead webhook does not cost one request per event:

| Consecutive failures | Wait before the next attempt |
|---|---|
| 1 | 5 minutes |
| 2 | 15 minutes |
| 3 | 1 hour |
| 4 | 4 hours |
| 5 and later | 12 hours |

A manual **Retry** ignores the backoff window - that is the operator asking whether it is fixed now. A successful delivery clears the failure count and re-enables the connection.

Status in the table follows the same state: **Healthy**, **Failing**, **Backing off** until a timestamp, **Disabled**, or **Not tested**.

## Health issues

`health_issue` is sent once when an integration starts failing. It is not repeated while the problem lasts, and can fire again only after the integration has recovered.

| Integration | What raises it |
|---|---|
| Indexer, download client | Its tracked health turns unhealthy |
| Media server | The connection test that runs before each statistics sync fails |
| Subtitle provider | Three requests in a row fail; a daily quota being used up does not count |
| Live TV account | An EPG sync fails; cancelling one does not count |

Disabled media servers are ignored. Usenet servers and notification connections do not raise this event. To see the state of every integration at once, open [Settings → Monitoring → Integrations](/integrations#all-integrations-on-one-page).

## Low disk space

The threshold is configured on the notifications page, in gigabytes. Root folders are checked hourly.

- A `low_disk_space` event is sent once when free space drops below the threshold.
- It is not repeated while the condition persists.
- It can fire again only after free space has recovered above the threshold and dropped again.
- `0` turns the check off.

The event names the root folder, its path, free and total bytes, and the threshold. With no connection subscribed to `low_disk_space`, the check still runs and logs; nothing is sent.

## Webhook payload

The generic webhook posts the same JSON shape for every event, so a receiver can switch on `event` instead of parsing prose. The event name is also sent as the `x-cinephage-event` header.

```json
{
  "event": "import",
  "title": "Heat (1995) imported",
  "message": "Heat (1995) Bluray-1080p",
  "url": "https://cinephage.example.com/movies/heat-1995",
  "imageUrl": "https://image.tmdb.org/t/p/w500/abc123.jpg",
  "media": {
    "type": "movie",
    "title": "Heat",
    "year": 1995,
    "tmdbId": 949
  },
  "episodes": [],
  "request": null,
  "quality": "Bluray-1080p",
  "releaseName": "Heat.1995.1080p.BluRay.x264-GROUP",
  "indexer": "ExampleTracker",
  "timestamp": "2026-12-05T18:22:41.000Z",
  "instance": "Cinephage"
}
```

`media.type` is `movie`, `series`, or `album`. Episodes are present for TV events and list season, episode, and title. `request` carries the requesting user, status, and reason for request events. `imageUrl` is an absolute poster URL when one is available.

If an `Authorization` header is configured, it is sent verbatim, so `Bearer <token>` works as expected.

## Provider notes

**Discord** - create the webhook in the channel under *Integrations → Webhooks* and paste the URL. The optional display name overrides the bot name for that channel.

**Telegram** - create a bot with @BotFather. The chat ID can be a numeric id (`-100…` for groups and channels) or `@channelname`; the bot must already be a member. Topic ID targets one thread in a forum group.

**ntfy** - leave the server URL blank for `ntfy.sh`, or point it at your own instance. A token is only needed for a protected topic. Priority maps to ntfy's five levels.

**Pushover** - create an application at pushover.net/apps for the token, and use your own user key. Priority is silent, quiet, normal, or high; Pushover's emergency level, which repeats until acknowledged, is not offered.

**Gotify** - server URL plus an application token. Priority is Gotify's integer scale.

**Notifly** - for channels Cinephage has no provider for (SMS, Slack, a phone app). Each notification triggers one Notifly workflow, and the workflow decides which channels deliver it. Enter an API key from your Notifly account, the ID of the workflow to run, and the ID of the subscriber who receives it. Cinephage sends one `POST` to `https://api.notifly.io/v1/events/trigger` carrying the event, title, body, link, poster URL and fields; nothing else is sent. Notifly can answer `201` even when the workflow did not run, so a delivery only counts as successful when the answer says the run was processed. A wrong key or workflow ID therefore shows up in **Send test** and in the delivery log. The generic webhook cannot stand in for this provider: Notifly expects the workflow and recipient inside the request body, and the webhook body has a fixed shape.

## Test behaviour

**Send test** builds the message with sample data and delivers it through the provider. The attempt is logged as a `test` event and ignores any backoff window, so a connection that is currently backing off can still be tested. It does not change the connection's stored health beyond what a normal delivery would: a success clears the failure count, a failure increments it.

A draft connection is tested with exactly the values currently in the form, which is why the test is worth running before saving: a wrong chat ID or token is reported immediately instead of on the first real import.

The result is a toast. There is no separate test status column; the health indicator is driven by the delivery log like any other attempt.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Test succeeds, no events arrive | No events selected, connection disabled, or the event is not one this connection subscribes to |
| Connection flips to **Backing off** | Consecutive failures; check the delivery log for the status code, then retry manually |
| Webhook receiver sees no body fields | It is reading form data; the body is JSON with `content-type: application/json` |
| Telegram test fails with 400 | Wrong chat ID, or the bot was never added to the chat |
| Email lands in spam | From address does not match the sending domain; set an explicit From |
| Notifications stop after a config restore | Secrets are re-encrypted on restore; re-enter any token that fails |

## Related

- [Media servers](/integrations/media-servers) for library update notifications sent to Jellyfin, Emby, or Plex
- [Tasks and logs](/system/tasks-and-logs) for the task history behind `task_failed`
- [Environment variables](/reference/environment-variables) for the mail server defaults
