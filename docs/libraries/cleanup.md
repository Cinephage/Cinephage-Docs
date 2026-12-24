---
title: Library cleanup
description: Rules that delete what was watched, or what nobody plays. Off until you turn one on.
---

# Library cleanup

Cleanup rules free space by deleting movies, episodes or whole shows after they were watched, or when nobody ever played them. **There is no rule by default, and a new rule is off**: nothing is deleted until an admin has seen the list of what would go and turned the rule on.

Open **Settings → Library & Storage → Cleanup**.

## A rule

| Field           | Choices                                                                                                               |
| --------------- | --------------------------------------------------------------------------------------------------------------------- |
| What it deletes | Movies, episodes one by one, or whole TV shows. In all libraries, or one                                              |
| When            | **It was watched**, or **Nobody has ever played it** (movies and whole shows)                                         |
| Days            | How long ago it was last played, and how long it has been in the library                                              |
| Then            | **Delete the files, keep the title** (it is no longer searched for), or **Remove it from the library with its files** |
| Days of notice  | How long a title is announced before it is deleted. 7 by default                                                      |

**See what it would delete** lists today's matches, and what is left alone with the reason. The switch opens the same list, and only turns the rule on from there. Changing which titles a rule matches turns it off again.

## What is never deleted

- Titles you **keep**, from the _Leaving soon_ list or the title's own page.
- Titles somebody marked as a favorite on Jellyfin or Emby.
- Anything whose torrent is still in a download client. **If you seed, a title stays until its torrent is removed from the client.**
- Files that are hardlinked or symlinked somewhere else, and files in read-only folders.
- Shows that are not over yet, for the rules about whole shows.

A rule deletes nothing at all while a media server or a torrent client does not answer: not knowing is not the same as not watched.

## Announced, then deleted

A daily task applies the rules. A title that matches is first listed under **Leaving soon** and announced to the admins, and only deleted after the days of notice. Playing it or selecting **Keep** cancels that. What the rules deleted stays listed for 90 days.

Files go through the [recycle bin](/quality/file-management#folder-cleanup-and-the-recycle-bin) when it is on.

## Where "watched" comes from

From the play history of your connected [media servers](/integrations/media-servers), of all their users: one person who watched a title is enough for _It was watched_, and one person who started it is enough to rule out _Nobody has ever played it_.

Plex only reports plays that were finished. A title that was started and left on Plex counts as not played, so give those rules more days.
