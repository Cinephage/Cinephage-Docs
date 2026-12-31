---
title: Captcha solver
description: "The built-in Cloudflare and anti-bot solver: how it works, what it needs on the host, and every setting it exposes."
---

# Captcha solver

Many indexers sit behind Cloudflare or a similar browser check. Cinephage ships a solver for them: when a request is challenged, it opens the page in a real browser, waits for the challenge to clear, keeps the resulting cookies, and replays them on the original request. No separate FlareSolverr container is involved, and none is supported - the browser runs in the Cinephage process.

## How a solve happens

1. **Request.** An indexer request goes out normally.
2. **Detection.** A challenge page is recognised - a Cloudflare interstitial, a Turnstile widget, a managed challenge, or a DDoS-Guard page.
3. **Browser launch.** A browser is taken from a small pool and navigated to the URL that was challenged.
4. **Solve.** The page is allowed to run its own check. For an interactive Turnstile checkbox, a trusted click is issued inside the widget.
5. **Cookie capture.** The clearance cookie (`cf_clearance` and friends) and the user agent used during the solve are stored against the domain.
6. **Replay.** The original request is retried with those cookies and that user agent. Later requests for the same domain reuse the cached pair until it expires.

Torrent downloads get the same treatment: a `.torrent` file can be fetched through the browser context, so a link protected by the same challenge still downloads.

## What it needs on the host

The solver is a Firefox build with fingerprint patches at the C++ level, shipped as the `camoucat` package (the renamed Camoufox launcher). It is not Chromium and it does not use the system browser.

:::note
The captcha launcher was renamed from Camoufox to Camoucat (the `camoucat` package); the `CAMOUFOX_*` environment variables and the addon path kept their old names.
:::

| Requirement | Detail |
|---|---|
| Browser build | Downloaded per release, about 1.4 GB on Linux, on first start |
| Free disk space | 4.5 GB for the installation, about 3 GB once it is done |
| Free memory | 2 GB for the installation |
| Display | Headless mode runs a private Xvfb display, so no desktop is needed |
| Display size | `CAMOUFOX_VIRTUAL_DISPLAY_SIZE`, default `1920x1080` |
| Memory | 300 MB to 1 GB per browser process |
| Addon | Shadow-root unlock addon, loaded from disk |

The browser is provisioned in the background once the app initialises (on the first HTTP request it handles) when the build paired with this release is missing, in a child process, so the first solve is not blocked by a long download. On an air-gapped install set `CAMOUFOX_AUTO_FETCH=false` and place the browser build yourself; without it, solving is unavailable and challenged indexers fail.

The Docker image includes `xvfb` and copies the addon to `/app/camoufox-addon`. Bare-metal installs need the same two things; the addon ships in the repository at `src/lib/server/captcha/browser/addon`, and `CAPTCHA_ADDON_PATH` can point somewhere else.

### The addon

Cloudflare's Turnstile widget lives inside a closed shadow root, which page scripts cannot reach, so an automated click has nowhere to land. The addon (`cinephage-shadow-unlock`, manifest v3) runs a content script at `document_start` in every frame, in the page's main world, and patches `Element.prototype.attachShadow` to force `mode: 'open'`. The widget stays reachable and a synthetic-but-trusted click can be delivered to it.

If the addon cannot be found, the solver still runs; it logs that interactive Turnstile handling is degraded, which in practice means managed challenges solve and checkbox challenges may not.

## Settings

**Settings → Acquisition → Captcha Solver**.

| Setting | Default | What it does |
|---|---|---|
| **Enable Captcha Solver** | On | Master switch. Off means challenged requests fail instead of launching a browser. |
| **Solve Timeout** | 60 seconds | How long one solve may take before it is abandoned. Options from 30 seconds to 3 minutes. |
| **Cache Duration** | 1 hour | How long a solved cookie pair is reused for its domain. Options from 30 minutes to 24 hours. |
| **Headless Mode** | On | Off shows a real browser window - only useful for debugging on a desktop. |
| **Proxy URL** | empty | Routes the browser through a proxy, `http://host:port` or `socks5://host:port`. |
| **Proxy Username**, **Proxy Password** | empty | Proxy authentication; both are encrypted at rest. |

Settings live in `captcha_solver_settings` as key/value rows, and proxy credentials are encrypted with the instance master key.

The page also reports counters: solves attempted, solve success rate, average solve time, fetches attempted, fetch success rate, cache hits, and the number of cached domains. **Clear Cache** drops every stored cookie pair - the first request to each domain after that triggers a new solve. **Test Solver** takes a URL, reports whether a challenge is detected, and attempts a solve.

:::note
Some status strings in the app UI still say "Chromium" - a leftover from an earlier implementation. The browser that actually runs is the Camoufox Firefox build described above.
:::

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `CAMOUFOX_AUTO_FETCH` | `true` | Set `false` to stop the startup browser download |
| `CAPTCHA_MAX_BROWSERS` | `2` | Hard cap on concurrent browsers; each one is a full browser process |
| `CAMOUFOX_VIRTUAL_DISPLAY_SIZE` | `1920x1080` | Size of the internal virtual display |
| `CAPTCHA_BROWSER_MAX_AGE_MS` | `120000` | Force-close a browser that outlives this, as a safety net |
| `CAPTCHA_ADDON_PATH` | unset | Override the addon directory |

Concurrency is capped because a wide search across many protected indexers would otherwise start a browser per indexer and exhaust memory. Requests beyond the cap wait for a slot; a wait that exceeds the launch timeout fails that solve rather than hanging the search.

## When to enable it

Enable it when an indexer you need returns a Cloudflare page instead of results, and the indexer's own page in **Settings → Acquisition → Indexers** shows a challenge on test.

Leave it enabled if you run any private trackers behind Cloudflare - that is the common case, and a solve costs a few seconds once per cache window, not per search.

Disable it when:

- The instance is air-gapped or cannot download the browser build.
- The host has too little memory for a 300 MB–1 GB browser process alongside the app.
- Every indexer you use is reachable without a challenge. The solver then never runs, but the startup check still looks for the browser build.

There is no external-solver mode. FlareSolverr and similar services are not integrated, and pointing Cinephage at one has no effect. If you already run FlareSolverr for another app, it stays useful there and is unrelated here.

## State and logs

- The cookie cache is in memory, keyed by domain. A restart empties it; the first request to each protected indexer solves again.
- Solved cookies are not written to the database. Only the settings are persisted, so a crash never leaves stale clearance cookies behind.
- Concurrency is a hard cap, not a queue with a long memory: a request that cannot get a slot within the launch timeout fails that attempt and is retried by the indexer's normal retry path.
- Log lines to search for: `CaptchaSolver` for solve attempts and timings, `CamoufoxManager` for browser launch and slot waits, `CamoufoxProvision` for the startup download, and `CloudflareBypassError` when a solve did not clear the challenge.

## What it does not solve

- **Login forms with a captcha image.** The `cardigannCaptcha` setting type exists for definitions that require a typed code; that is a manual step, not something the solver reads.
- **Rate limits.** A `429` is a rate limit, not a challenge. Backoff and the per-indexer request delay handle it.
- **IP blocks.** A solve from a blocked address gets another challenge. The proxy setting is the only lever.
- **Expired cache mid-search.** A cookie that expires between requests triggers a re-solve on the next request; the search continues once the new cookies are in place.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "Browser not available" | Build missing and auto-fetch disabled or failed | Allow the download, or install the build manually and restart |
| Solves time out on every domain | Proxy unreachable, or the site needs an interactive step the addon cannot reach | Test the proxy; try a different indexer to isolate |
| Solves succeed, requests still challenged | Cookie replayed to the wrong host or with a different user agent | Clear the cache and retry; check the indexer's base URL for a redirect to another hostname |
| Memory climbs during searches | Too many concurrent browsers | Lower `CAPTCHA_MAX_BROWSERS`; keep the default of 2 on small hosts |
| Turnstile never clicks | Addon not found | Check the log line about the shadow-unlock addon; set `CAPTCHA_ADDON_PATH` |
| Works interactively, fails headless | Site requires a visible viewport | Increase `CAMOUFOX_VIRTUAL_DISPLAY_SIZE`, or debug with headless off |

## Related

- [Indexers](/integrations/indexers) for adding and testing a definition
- [Captcha solver API](/api) for the HTTP surface behind the page
- [Troubleshooting](/system/troubleshooting) for log locations and diagnostics
