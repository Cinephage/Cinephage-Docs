---
title: Custom formats
description: "How Cinephage formats match releases: condition types, required and optional logic, testing, and how formats get scored."
---

# Custom formats

A format is a rule that matches releases. Nothing more: it does not carry a score, and it does not
decide anything on its own. Its only job is to answer "does this release match?" - and the answer
is then worth whatever points your profile assigns to it.

You need a format whenever a preference is not already covered by the built-in set. Cinephage ships
267 built-in formats covering resolutions, sources, codecs, HDR, audio, streaming services,
release-group tiers, editions, repacks, and the releases that are banned outright. You add a format
when you want something narrower: a specific group at a specific resolution, a language marker, a
particular indexer's encodes.

## The formats list

**Settings → Quality & filtering → Quality Settings → Custom Formats**.

The list shows every format with its category and tags, a count summary (total, built-in, custom,
enabled), a search box and a category filter. Built-in formats are read-only - opening one
shows its conditions and refuses edits with "Built-in formats cannot be modified. Create a custom
format to customize." Custom formats can be edited and deleted, with a confirmation before
deletion.

Disabling a format is different from deleting it. A disabled format stays in the list and stops
participating in scoring, and every profile that scored it sees one fewer match. That is the
safe way to test a change to a shared format.

## What a format contains

| Field | Notes |
|---|---|
| **Name** | Shown in the score breakdown and the score detail dialog |
| **Description** | Optional; up to 500 characters |
| **Category** | Groups the format in the list, the filter and the score editor |
| **Tags** | Free-form labels, comma-separated; used for searching and grouping |
| **Enabled** | "Disabled formats won't be used for scoring" |
| **Conditions** | One or more rules; at least one is required to save |

Categories, as they appear in the editor: **Resolution & Source**, **Source Only**, **Audio**,
**HDR**, **Release Groups**, **Streaming Services**, **Enhancements**, **Codec**, **Micro
Encoders**, **Low Quality**, **Banned**, **Other**. The category is presentation only, with one
scoring exception: formats in the **HDR** category are mutually exclusive, so only the best HDR
match contributes score. Otherwise it does not change how matching works or what a profile may
score.

## Conditions

Every condition has a type, a value, a **Required** flag and a **Negate** flag.

| Condition type | Compares against | Values |
|---|---|---|
| Resolution | detected resolution | 2160p, 1080p, 720p, 480p, unknown |
| Source | detected source | Remux, BluRay Encode, HDRip, WEB-DL, WEBRip, HDTV, DVD, CAM, Telesync, Telecine, Screener, Unknown |
| Video Codec | detected video codec | AV1, VVC (H.266), HEVC (H.265/x265), AVC (H.264/x264), VP9, VC-1, XviD, DivX, MPEG-2, Unknown |
| Audio Codec | detected audio codec | TrueHD, DTS:X, DTS-HD Master Audio, DTS-HD HRA, DTS-HD, DTS-ES, DTS, DD+, DD, FLAC, PCM, Opus, AAC, MP3, Unknown |
| Audio Channels | detected channel layout | 7.1, 5.1, 2.0, 1.0, unknown |
| Atmos | Dolby Atmos detection | no value - it either matched or it did not |
| HDR Format | every detected HDR format | Dolby Vision, HDR10+, HDR10, HDR (Generic), HLG, PQ, SDR (No HDR) |
| Streaming Service | detected service tag | AMZN, NF, ATVP, DSNP, HMAX, MAX, PCOK, PMTP, HULU, iT, STAN, CRAV, NOW, SHO, ROKU |
| Special Flag | release flags | Is Remux, Is Repack, Is Proper, Is 3D |
| Indexer Name | the indexer that returned the release | free text, case-insensitive |
| Audio Language | parsed language tokens | any language tag, plus **Multi** and **Original** |
| Release Title (Regex) | the full release title | a regular expression |
| Release Group (Regex) | the parsed release group | a regular expression |

Two things worth knowing about the HDR condition: it matches any detected HDR format, so a
Dolby Vision + HDR10+ release satisfies an HDR10+ condition even though scoring counts it as one
HDR pick. And a condition set to **SDR** matches releases with no HDR detected at all.

The Audio Language condition accepts the parser's pseudo-codes: **Multi** matches a release whose
name carries a multi-audio marker, **Original** matches an original-audio marker. Base tags fall
back, so `en` matches a release tagged `eng`.

French releases: `VFF`, `VFQ`, `VF2`, `VOF`, `TRUEFRENCH` and the like are read as French audio.
`VOSTFR` and `SUBFRENCH` mean the original audio with French subtitles, so they match **Original** and not
French. The audio languages of a language profile read the tags the same way.

## How conditions combine

The logic is deliberately small:

- Every **Required** condition must match. This is an AND.
- If there are any **optional** conditions, at least one of them must also match. This is an OR
  among the optionals, evaluated after the required ones.
- If there are no optional conditions, the required ones are enough.
- **Negate** inverts a single condition: it must *not* match. Negating a required condition means
  "match anything except this", which is how you write exclusions.

A format with a single required condition is the common case. A format with two required conditions
is an intersection - "2160p AND Remux". A format with required conditions plus optional ones is
"these, and at least one of those" - useful for grouping a set of acceptable groups under one
format.

Here is a format as it is stored: name, category, and the condition array.

```json
{
  "name": "1080p x265",
  "description": "Efficient 1080p encodes",
  "category": "codec",
  "tags": ["efficient", "1080p"],
  "conditions": [
    { "name": "1080p", "type": "resolution", "required": true, "negate": false, "resolution": "1080p" },
    { "name": "x265", "type": "codec", "required": true, "negate": false, "codec": "h265" }
  ]
}
```

:::warning
Regex conditions run against every scraped release title, so a pattern that backtracks badly is a
performance problem, not only a wrong match. Cinephage compiles patterns through a safe-regex check:
a pathological or over-long pattern is rejected and compiles to a pattern that never matches. The
format silently stops matching - it does not raise an error - so if a new regex format never matches
anything, test the pattern before suspecting the scoring.
:::

## Testing a format before you rely on it

The format editor has a **Test** field: paste a real release name and select **Test**. The result
tells you how many conditions matched, or how many required conditions failed. Use it with a name
you know should match and one you know should not; a format that matches both is almost always a
missing required condition.

## How a format is scored

Formats carry no score of their own. The score lives in the profile, which means the same format can
be worth 40 points in one profile and −100 in another.

- Open the profile on the **Format Scores** tab, find the format by category or search, and set a
  number.
- If a profile has no entry for a matching format, the format contributes 0.
- Negative numbers are how you express "acceptable, but never preferred". They are not bans.
- A score at or below the profile's banned value is a ban: the release is rejected outright rather
  than merely ranked low.
- The editor shows how many formats a profile actually scores, so an untouched profile is easy to
  spot.

The editor also carries a hint that explains the split in one line: format scores are defined
per-profile, and a newly created format does nothing until a profile scores it.

## Things that catch people out

**Indexer conditions only work during a search.** The indexer name is known when a release is being
scored as a search result. An existing file on disk has no indexer in its attributes, so a format
built on an indexer condition contributes nothing when the file itself is scored. If an upgrade
looks like a large gain on paper, this is a common reason.

**Release group conditions depend on the parser.** If a release name has no recognisable group, a
group regex cannot match. That is a non-match, not an error.

**Editions are matched by title regex, not by a dedicated condition.** The built-in **Enhancements**
formats do exactly this - Director's Cut is matched with
`\b(Director'?s?[-. ]?Cut|DC)\b`, Extended with its own pattern - and you can write the same thing
yourself against `{Edition}` in naming or against the title in a format.

**A format that matches everything is usually an empty optional set.** A format with one optional
condition and no required ones matches any release that satisfies that single condition, which is
rarely the intent.
