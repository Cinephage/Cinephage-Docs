---
title: Indexer definitions
description: "The Cardigann-compatible YAML schema Cinephage parses: required keys, request and response blocks, selectors, filters, login, and categories."
---

# Indexer definitions

Every indexer in Cinephage is a YAML file. The format is Cardigann's, the one Prowlarr and Jackett use, so definitions written for those projects usually load unchanged. Cinephage validates each file against a strict schema, then runs it through its own request builder, template engine, selector engine, and filter engine.

## Where definitions live

| Path | Purpose |
|---|---|
| `data/indexers/definitions/` | Stock definitions, loaded recursively |
| `INDEXER_DEFINITIONS_PATH` | Overrides the stock directory |
| `INDEXER_CUSTOM_DEFINITIONS_PATH` | Second directory for your own files; same schema |

Both directories are read when the indexer manager first initialises, not at process start. A file that fails validation is logged with its path and the schema issue, and skipped; the rest still load. The loader caches what it read; adding or editing a file requires a restart (there is no reload control in the UI).

Definitions flagged `internal: true` are hidden from the picker and seeded by a subsystem - `cinephage-stream.yaml` is one. Do not add those by hand.

## Required keys

| Key | Type | Meaning |
|---|---|---|
| `id` | string | Unique identifier, used by indexer rows and migrations |
| `name` | string | Display name |
| `links` | string[] | Base URLs; the first builds relative requests |
| `caps` | object | Categories and supported search modes |
| `search` | object | How to query and how to parse the response |

Optional keys, with defaults: `description`, `type` (`public`, `semi-private`, `private`; default `public`), `protocol` (`torrent`, `usenet`, `streaming`; default `torrent`), `language` (base tag attached to results), `encoding` (`UTF-8`), `requestdelay` (seconds between requests), `requesttimeout` (30000 ms), `legacylinks`, `followredirect`, `testlinktorrent`, `certificates`, `internal` (`false`), `replaces`, `settings`, `login`, `ratio`, `download`, `features`, `protocolConfig`.

## Capabilities

```yaml
caps:
  modes:
    search: [q]
    movie-search: [q, imdbid]
    tv-search: [q, imdbid, season, ep]
  categories:
    '2000': Movies
    '2040': Movies/HD
  categorymappings:
    - id: '1080p'
      cat: '2040'
    - id: Movies
      cat: '2000'
      default: true
```

`modes` declares which parameters the indexer accepts; a query needing `imdbid` is only sent if the mode lists it. `categories` maps the tracker's own ids to Newznab category names. `categorymappings` maps each tracker-side id to a Newznab category (id or name) and is used both to label results and to translate requested categories into tracker ids; `default: true` marks a mapping as a fallback category when a requested category has no mapping. Unmapped values fall back to `8000` (Other). `resolveCategoryId` accepts a numeric string or a Newznab name such as `Movies/HD`.

## Search blocks

`search.paths` is a list of requests, each with `path`, `method`, `inputs`, and an optional `response`. `categories` on a path limits it to searches whose tracker categories match one of those ids or category names (prefix with `!` to exclude); `inheritinputs` merges the top-level `inputs` unless set to `false`; `followredirect` overrides the global setting per path.

```yaml
search:
  paths:
    - path: /api/v2/list_movies.json
      method: get
      inputs:
        query_term: '{{ or .Query.IMDBID .Keywords }}'
        limit: '50'
      response:
        type: json
```

`search.inputs` sends values with every path. `$raw` appends a literal query fragment instead of a named parameter, which is how category ids get into a query: `$raw: '{{ range .Categories }}f[]={{ . }}&{{ end }}'`.

`rows` selects the repeating element, `fields` maps each row onto a release:

```yaml
search:
  rows:
    selector: data.movies
    multiple: torrents
  fields:
    title:
      text: '{{ .Result.title }} ({{ .Result.year }}) {{ .Result.quality }}'
    download:
      selector: url
    date:
      selector: date_uploaded_unix
      filters:
        - name: dateparse
          args: unix
```

`rows.selector` is a CSS selector for HTML or a dotted path for JSON. `multiple` iterates a nested array per row - above, one result per torrent inside each movie. `after` skips the first N rows, `dateheaders` reads a date header block, `count` reads a result count, `missingAttributeEqualsNoResults` treats a missing attribute as "no results".

Field names the runtime consumes: `title` (a row without one is dropped), `download`, `details`, `magnet`, `infohash`, `size`, `date`, `seeders`, `leechers`, `grabs`, `category`, `imdbid`, `tmdbid`, `tvdbid`, `rageid`, `downloadvolumefactor`, `uploadvolumefactor`, `minimumratio`, `minimumseedtime`, `description`, `files`. Any other name is still extracted and published as `.Result.<name>`, so a definition can compute intermediate values.

### Selector blocks

Every field is either a string (a selector) or a block:

| Key | Effect |
|---|---|
| `selector` | CSS selector, JSON path, or XML selector |
| `attribute` | Read an attribute instead of text |
| `text` | Literal text or template, ignoring `selector` |
| `remove` | Remove matching children before reading |
| `case` | Map a matched selector or value to another value |
| `default` | Value when nothing matched |
| `optional` | A missing value is not an error |
| `filters` | Filters applied in order to the extracted string |

For XML, a `prefix|attr` form such as `torznab|attr[name='seeders']` is rewritten to the namespaced selector cheerio expects.

## Filters

62 filters are registered. The common ones:

| Filter | Args | Result |
|---|---|---|
| `re_replace` | `[pattern, replacement]` | Global regex replace |
| `replace` | `[from, to]` | Literal replace |
| `regexp` | pattern | First capture group |
| `split` | `[separator, index]` | One part; negative counts from the end |
| `trim`, `trimprefix`, `trimsuffix` | optional chars | Strip whitespace or affixes |
| `prepend`, `append`, `tolower`, `toupper` | text | Wrap or change case |
| `dateparse` | layout, `unix`, `unixms` | Normalise a date |
| `timeago`, `reltime`, `fuzzytime` | none | Relative dates |
| `parseint`, `parsefloat`, `parsesize` | none | Numbers |
| `urlencode`, `urldecode`, `htmldecode`, `htmlencode` | none | Encoding |
| `diacritics`, `validfilename` | optional (`replace` for `diacritics`) | Clean a name |
| `absoluteurl`, `baseurl`, `pathcombine` | `absoluteurl` uses `.Config.sitelink`; `pathcombine` takes extra segments | Resolve or join URLs |
| `jsonjoinarray` | `[path, separator]` | Join a JSON array |
| `coalesce`, `default`, `ifthenelse` | values | Fallbacks |
| `contains`, `startswith`, `endswith` | value | Original value if it matches, empty otherwise |

An unknown filter is logged and the value passes through unchanged, so one typo never breaks a definition outright.

### Template variables

| Variable | Value |
|---|---|
| `.Keywords` | Free-text query, after `keywordsfilters` |
| `.Query.Type` | `basic`, `movie`, `tv`, `music`, `book` |
| `.Query.Q` | Raw query string |
| `.Query.Year`, `.Query.IMDBID`, `.Query.TMDBID`, `.Query.TVDBID`, `.Query.TraktID` | Ids and year when supplied |
| `.Query.Season`, `.Query.Ep` | Season and episode |
| `.Query.Episode` | Episode in the preferred format (`S01E02`, `1x02`, `102`, absolute) |
| `.Query.Episode.Standard`, `.European`, `.Compact`, `.Daily`, `.Absolute` | Every format at once |
| `.Config.<name>` | A `settings` value, or the built-in `sitelink` |
| `.Result.<name>` | A previously resolved field in the same row |
| `.Today.Year` | Current year |
| `.Query.Categories`, `.DownloadUri` | Ids for `range`; download URL during the download phase |

`caps.searchFormats.episode` and `.movie` decide which format `.Query.Episode` renders.

## Login

```yaml
login:
  method: form
  path: /forum/login.php
  submitpath: /forum/login.php
  inputs:
    login_username: '{{ .Config.username }}'
    login_password: '{{ .Config.password }}'
  test:
    path: /forum/index.php
    selector: "a[href*='logout.php']"
```

| `method` | Behaviour |
|---|---|
| `form`, `post`, `get` | Send the `inputs` to `submitpath`, POST or as query parameters |
| `cookie` | Replay cookies from settings; no request |
| `oneurl` | Credentials embedded in one URL |
| `apikey` | Key in a header, query parameter, or both (`apikey.location`) |
| `basic` | HTTP basic auth from `basic.username` / `basic.password` |
| `passkey` | URL template containing the passkey |
| `none` | No login step |

`inputs` are literal templates, `selectorinputs` read values out of the login page, and `getselectorinputs` read them from a GET before submitting. `error` blocks detect a failed login by selector or message; `test` confirms success by finding a selector only a logged-in user sees. Login runs once per indexer, not once per request - concurrent searches share the session instead of racing.

## A real definition

`data/indexers/definitions/yts.yaml`, trimmed:

```yaml
---
id: yts
name: YTS
type: public
language: en-US
encoding: UTF-8
requestdelay: 2
links:
  - https://yts.lt
caps:
  modes:
    search: [q]
    movie-search: [q, imdbid]
  categories:
    '2000': Movies
    '2040': Movies/HD
  categorymappings:
    - id: Movies
      cat: '2000'
      default: true
    - id: '1080p'
      cat: '2040'
search:
  paths:
    - path: /api/v2/list_movies.json
      method: get
      inputs:
        query_term: '{{ or .Query.IMDBID .Keywords }}'
        limit: '50'
  keywordsfilters:
    - name: re_replace
      args: ["[^\\w]+", ' ']
  response:
    type: json
  rows:
    selector: data.movies
    multiple: torrents
  fields:
    title:
      text: '{{ .Result.title }} ({{ .Result.year }}) {{ .Result.quality }} {{ .Result.type }} {{ .Result.video_codec }}'
    download:
      selector: url
    infohash:
      selector: hash
    size:
      selector: size_bytes
    seeders:
      selector: seeds
    category:
      text: Movies
```

No login, one search path, a JSON response, one nested array to flatten, one field map. That is the shape of most public-tracker definitions.

## Validating a definition

1. Drop the file into the custom definitions directory and restart.
2. Add the indexer under **Settings → Integrations → Indexers** and run **Test**. A schema failure is reported with the failing key path, e.g. `search.paths.0.path: Required`.
3. If the test passes but searches return nothing, check `rows.selector` first: an empty row set looks identical to "no results".

| Symptom | Usual cause |
|---|---|
| `Required` on `caps` or `search` | A required block is missing |
| Test succeeds, zero results | Wrong `rows.selector`, or `response.type` does not match the payload |
| Every result in `Other` | `categorymappings` missing or ids do not match the tracker |
| Dates in 1970 | Wrong `dateparse` layout |
| Login test fails, search works | `test.selector` does not match the logged-in page |
| 403 after a few requests | `requestdelay` too low, or the captcha solver is disabled |

## Related

- [Indexers](/integrations/indexers) for adding and testing an indexer
- [Captcha solver](/integrations/captcha) for Cloudflare-protected definitions
- [Search system](/explanation/search-system) for what happens to results
