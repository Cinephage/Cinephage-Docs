---
title: Channels
description: "Build the numbered channel lineup: add channels, assign numbers, group them by category, clean names, add logos and backup feeds."
---

# Channels

The lineup is the list Cinephage publishes. It is not the provider's list: a synced account may carry
eight hundred channels, and the lineup contains only the ones you chose, in the order and at the
numbers you chose.

Channels live at `/livetv/channels`. Every row belongs to exactly one account and points at one cached
provider channel.

## The channel model

Three things are worth knowing before you start numbering.

- **The number is yours.** On add, a lineup channel takes the provider's own number (the leading
  digits of text like `12 HD`) when that number is free, then its lineup position, then the next
  unused integer. Numbers already assigned to other lineup channels are reserved, so two channels
  never collide. Once stored, the number is not touched by a provider resync.
- **Numbers are unique and 0-or-higher.** Reusing a number fails with "Channel number N is already in
  use". The order of the lineup follows the numbers, so changing a number moves the channel.
- **Clearing a number is not a request to renumber.** If you empty the number field and leave it, the
  inline edit is abandoned. To renumber, type the new number. The **Edit Channel** dialog requires a
  number.

## Add channels

1. Select **Browse Channels**. The browser opens on the channels already synced from your accounts.
2. Filter by **Account**, **Category** (the provider's own category), **Country** where the provider
   supplies one, or search by name. **Show already added** reveals channels that are already in the
   lineup.
3. Select channels one at a time with **Select**, or tick several and use **Add Selected**. **Add
   Category** adds every channel in the current provider category at once.
4. Select **Done**. New rows appear at the end of the lineup with the next free numbers.

Channels that are already in the lineup are skipped, not duplicated: one provider channel can only
appear once.

If a channel list looks empty, the account has not synced yet - see [Accounts](/live-tv/accounts).

## Number, rename, relogo

Double-click a channel's number or its name in the lineup to edit it in place. The **Edit Channel**
dialog holds everything else:

| Field | What it changes |
|---|---|
| Channel Number | The number the playlist and the guide publish. |
| Custom Name | The display name. Empty means the provider's name is used. |
| Cleaned Name | The name Cinephage derives from the provider's; **Use cleaned name** copies it into Custom Name. |
| Custom Logo URL | Overrides the provider logo. Paste a URL or pick from the logo library. |
| Category | One of your own categories, not the provider's. |
| EPG ID | The XMLTV channel id written to the playlist (`tvg-id`) and the guide (`<channel id>`). It does not choose the guide source; use **EPG source override** for that. |
| EPG source override | Use another channel's guide data for this one. |
| Backup sources | Other feeds to try when the primary fails. |

The **Technical Details** section is read-only: account id, provider channel id, the provider's
original name and number, provider category and, for Stalker, the stream command and archive flag
with duration. It exists to answer "what is this row actually pointing at".

## Categories

Categories are yours, not the provider's. **Categories** on the toolbar opens the manager where you
create, rename, recolor and reorder them. Deleting a category that still holds channels moves those
channels to **Uncategorized**; the manager offers a separate delete for an empty one.

- Drag a channel onto a category section header to move it there.
- Select several channels and use **Category** in the bulk bar to set one category for all of them.
- The category name becomes the `group-title` in the exported playlist, which is what a media server
  shows as a channel group.

## Clean names

Providers pad channel names with region prefixes, quality markers and bracketed metadata - `US:
ESPN HD`, `Sky Sports F1 (UK) [4K]`. **Clean Names** strips them:

- leading region prefixes such as `US`, `UK`, `CA`, `DE`, `UAE`
- trailing quality markers: `HD`, `HD+`, `FHD`, `UHD`, `4K`, `SD`, `(1080p)` and similar
- trailing bracket and parenthesis metadata, and provider category tags
- collapsed punctuation and stray separators
- smart title-casing of all-caps names (keeping channel names such as `ESPN` or `HBO` uppercase)

The preview lists every selected channel with its provider name and the name it would get, plus a
count of channels that will be skipped. A channel that already has a custom name is skipped - this
action never overwrites a name you typed.

## Logos

**Get Logos** downloads the bundled channel logo library from the Cinephage repository into
`DATA_DIR/channel-logos`, one folder per country. It runs once; after that the toolbar shows a
**Logos** entry with the downloaded count.

With logos available, **Browse Logos** in the edit dialog searches that library by name, and a
selection applies the logo as the channel's custom logo. Pasting any image URL works too, so a
provider's own logo or your own file server is fine.

The logo library is a convenience, not a requirement: the provider's logo is used until you override
it, and many providers ship none.

## Backup sources

A channel can have several feed sources. The primary is the one you added; backups come from any
enabled synced account, including a different provider.

In the edit dialog, **Add Backup** opens the channel browser in backup mode. Add feeds, then
**Move Up** / **Move Down** to set the order and **Remove** to drop one. Backups are tried in
priority order after the primary.

Order of attempts when you tune a channel:

1. The primary channel on its own account.
2. Up to two other channels from the same account, which Cinephage tries before crossing accounts.
3. Your backup sources, in the priority you set.

:::warning
Step 2 is a same-account probe, not a channel match. If the primary fails and one of those two
channels resolves, the player receives that channel's stream - a different channel. Configure a
backup source for any channel you care about, and prefer backups over relying on that fallback.
:::

A backup does not have to be the same channel: pointing a channel at a second provider's feed of the
same broadcast is the normal use. There is no automatic duplicate detection - two accounts carrying
the same channel stay two channels, and the lineup entry is where you join them.

## Bulk actions

Selecting channels reveals a bulk bar with three actions, in toolbar order:

| Action | Effect |
|---|---|
| Clean Names | Preview and apply cleaned names; custom names are skipped. |
| Category | Set one category, or clear it to Uncategorized. |
| Remove | Remove the selection from the lineup after a confirmation that names the count. |

**Clear Selection** empties the selection. Removing a channel from the lineup does not delete it from
the account's cache - it can be added again from the browser.

## Row actions

- **View Schedule** opens the channel's programme list from the guide, with the live programme marked
  and a progress bar with the percentage remaining.
- **Edit Channel** opens the dialog above.
- **Remove from Lineup** removes this one channel.

The **Now Playing** column shows the current programme and the minutes left, or **No EPG** when the
channel has no guide data matched - see [EPG](/live-tv/epg).

## After the lineup

The toolbar's **Export** menu publishes the lineup as an M3U playlist and an XMLTV guide, plus the
Plex tuner address. What those URLs are and how a player consumes them is covered in
[Exports](/live-tv/exports).
