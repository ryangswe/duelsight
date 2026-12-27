<!-- SPDX-License-Identifier: Apache-2.0 -->
# Changelog

What changes for viewers in each version of DuelSight, and why. Store dates are in
[docs/store-listing.md](docs/store-listing.md). Clause ids such as S-A7 name the hover behavior they
follow in the cardvision toolkit's hover spec (`vendor/cardvision-browser/hover-spec.json`, and
`docs/hover-spec.md` in the toolkit's repository).

## [Unreleased]

## [0.10.3] - 2026-12-27

### Fixed

- **Lower memory usage, faster cold start, and smaller download:** Chrome builds now use ONNX
  Runtime Web's native WebAssembly JSPI runtime (`ort-wasm-simd-threaded.jspi.wasm`, ~15 MiB,
  Chrome 137+) and Firefox builds use the plain WebAssembly runtime
  (`ort-wasm-simd-threaded.wasm`, ~13 MiB, Firefox 148+). Leaving the 27 MiB Asyncify JSEP binary
  behind eliminates Chromium V8 TurboFan memory growth and background CPU spin across worker
  restarts, cuts cold-start latency, and shrinks the unpacked runtime by ~12–14 MiB (~3–4 MB
  smaller packaged download).
- **Immediate compute-port binding on page load:** the compute frame now attaches its push-port
  listener synchronously before reading the bundled release metadata, shaving ~200 ms off startup
  on reloads and new tabs.

### For maintainers

- The vendored browser runtime moves to cardvision 0.22.0 at commit `ef13fcad348f`
  (`--runtime jspi --also-wasm --no-opencv --no-ort-wasm`). Chrome ships the JSPI worker
  (`minimum_chrome_version: "137"`), and Firefox ships the companion `wasm/worker.js`.

## [0.10.2] - 2026-12-27

### Fixed

- **Responsive card-to-card hovers on playing videos:** moves DuelSight onto the toolkit's
  push-driven hover host (`startPushHostContent` / `startPushHostCompute`), replacing the legacy
  250 ms polling loop with frame-driven `requestVideoFrameCallback` updates and immediate
  zero-capture `hover-cached` lookups when switching between cards on a playing or paused video
  (eliminating the 500–1,000 ms playing-video cadence wait introduced by `focusOnly` on the legacy
  session host).
- **Background recognition and art prefetching restored:** enables `ambientMode: "recognized-idle"`
  so the card under the pointer is recognized first while off-pointer cards fill incrementally in
  idle slices, keeping crowded 8+ card boards fast while prefetching card artwork ahead of hover.

### For maintainers

- The vendored browser runtime and shared hover host move to cardvision 0.22.0 at commit
  `0f689eed87df` (`--no-opencv`), adding Push Host v2 hover-spec parity (`preload`, provisional
  reading hold on stale playing-video `hover-cached`, 5% box wobble hysteresis, `status()`) and the
  shared `playing-names-each` E2E regression check (`S-C7`) in `hover-browser.mjs`.

## [0.10.1] - 2026-12-26

### Fixed

- **Faster hovers on crowded boards:** card recognition now runs only on the card under the pointer
  (and any overlapping boxes) instead of every face-up card on the board, and skips re-running the
  detector when the picture has not changed (`capabilities.focusOnly: true`). This keeps hover
  responsiveness fast on dense 8+ card boards with WebGPU spatial refinement.
- **Straight outlines on upright cards:** small corner-regression tilts under 6° from quad
  detectors snap to an upright box for the drawn highlight and hit test, while genuinely angled
  cards keep their tilted outline (and card recognition still warps the exact 4-corner quad).
- **Single hover update under "Keep the card I'm pointing at":** when the card at a spot changes
  rapidly while the previous card is held, moving the pointer off and back once now updates to the
  new card as soon as the fresh analysis arrives instead of locking onto a stale cached card from
  earlier in the video (S-W4).

### For maintainers

- The vendored browser runtime and shared hover host move to cardvision 0.22.0 at commit
  `1a518de067ab` (`--no-opencv`), picking up `QUAD_OUTLINE_MIN_TILT = 6` in `recognition.ts` and
  provisional reading holds on stale cached frames in `session-core.ts`.
- `PRIVACY.md` and `cdn/config.json` were synced ahead of this release to document and point at the
  live dual-tier WebGPU release (`d0e5deadff88f2a0` with lazy HTTP Range `spatial.bin`).

## [0.10.0] - 2026-12-26

The recognition runtime and shared hover host move to cardvision 0.20.0 (commit `d359b8eaa7ad`,
without the unused OpenCV.js bundle), adding WebGPU capability routing for future dual-tier
releases, optional zero-OpenCV remote spatial refinement, and persistent fallback tracking after
repeated runtime refusals. Same bundled cards (`862aec0f937da326`); built-in settings
(`cdn/config.json`) are synced to the live published settings (`8eaee8a6419c1f27`,
`details-f0715617.json`).

### For maintainers

- The vendored browser runtime and shared hover host move to cardvision 0.20.0 at commit
  `d359b8eaa7ad` (`--no-opencv`), picking up end-to-end worker-side `spatialSettingsSha256`
  pinning, `chosenBeforeFetch("webgpu-required")` fallback handling, and persistent consecutive
  post-`preparing` refusal tracking (`recordRuntimeFailure` / `clearRuntimeFailure` wired via
  `recordFailure` / `onRemoteReady`).
- The vendored browser runtime and shared hover host move from cardvision 0.17.0 to 0.20.0
  (`72f49a05aed7`, `--no-opencv`) and `cdn/requirements.txt` moves to `cardvision[cdn]==0.20.0`.
  The compute frame now probes WebGPU availability when a `requiresWebGpu: true` pointer is
  declared, supports dual-tier `releases[]` selection, and wires optional zero-OpenCV remote
  `spatial.bin` (`LazyRangeSpatialIndex`, `spatialLazy: true`, `spatial: false` kill switch)
  without altering bundled `0.9.2` releases.
- The vendored browser runtime and shared hover host move from cardvision 0.15.0 to 0.17.0
  (`9e5f4660bf77`, vendored with `--no-opencv`, dropping the unused 3.5 MB OpenCV.js files),
  and the CDN publishing tool moves to `cardvision[cdn]==0.17.0` (`cdn/requirements.txt`).
  The compute frame now also passes optional `releases[]` version-targeted CDN pointers to
  `chooseRelease`.
- The CDN publishing tool moves to cardvision 0.16.1 (`cdn/requirements.txt`). Its
  `cdn publish-release` refuses a refresh verdict that names a different release than the one
  being published. After pulling, rebuild the tool's environment as `cdn/README.md` describes.
- The tests workflow's ffmpeg install step stops on any failed command, including one inside a
  pipe, so an ffmpeg or ffprobe binary that can't run fails the step instead of passing it
  (the toolkit's riftsight-vision#193).

## [0.9.2] - 2026-12-08

### Fixed

- **When the browser cannot keep the card details file** (its storage full), the details panel
  uses the file it downloaded instead of showing no details; it is downloaded again the next time
  a page loads the tooltip. Before, it was thrown away and downloaded again at each settings read
  as well. Older files' copies are deleted before the new one is kept, which makes room, and a
  download that takes more than 5 minutes stops, so the next settings read can start a new one.
  PRIVACY.md says so.
- **When the settings cannot be read from the browser's storage for a moment**, the pictures of
  the cards named on the video are downloaded ahead again from the next card named. Before, none
  were downloaded ahead until the settings next changed, about an hour later.
- **The tooltip starts even when its card list or the stored settings cannot be read**: with the
  names the video's card recognition sends, and, when the settings cannot be read, the card's name
  alone (no picture, no details) until a read works; it reads them again for each card shown.
  Before, either failure kept the tooltip from appearing on that page, with no message.

### For maintainers

- **Merging the version pull request releases it** (from 0.9.2): the toolkit's release-on-merge
  workflow tags the version, makes its GitHub release with the packages attached, and starts the
  store upload, which still waits for the owner's approval. The store workflow is the toolkit's
  current template, with a deadline on every job, and the pull request's store check fails while
  the privacy page it waits for is not live ([MAINTAINING.md](MAINTAINING.md#the-store-workflow)).
  A daily workflow compares both stores with the newest release file and fails when a store shows
  a version it should not (decision cardvision-hq#136).
- The CDN publishing tool moves to cardvision 0.16.0 (`cdn/requirements.txt`), which refuses a
  settings file that is behind the live one, dry runs included. A rollback now passes
  `--allow-settings-change "REASON"` ([MAINTAINING.md](MAINTAINING.md), step 7). The vendored
  browser runtime stays on 0.15.0: its source did not change.
- `scripts/localized-details.mjs` refuses a folder whose Yugipedia fetch did not finish (no
  `fetch.json`), a fetch for another language, and a listed page that is missing.
  Before, a fetch that stopped partway (or pages left from an older fetch) built a file with
  English in place of the missing cards, ready to publish. `scripts/yugipedia-fetch.mjs` writes
  each fetch to a folder of its own (`fetch-<time>/`) and `fetch.json`, naming its pages, last,
  so the last finished fetch stays usable; each request gives up after 60 s. A folder fetched
  before this change builds when its pages are as many as its requests and none is newer.
- `scripts/fetch-release.mjs` gives each try at the release zip 2 minutes, and the store release
  jobs stop after 30 and 40 minutes and the CI build job after 15 (each takes about one), so a
  stalled download no longer holds a job for GitHub's six-hour default.

## [0.9.1] - 2026-12-07

The recognition runtime moves to cardvision 0.15.0, the final release of 0.15.0rc1, and the card
details come in Japanese and Korean. Same bundled cards (`862aec0f937da326`). The built-in
settings (`cdn/config.json`) are the published ones of 2026-12-07: they point at the card update
of 2026-12-06 (`bba56d8240132d3f`, 29 official names) and at the 640 px tooltip pictures, with the full art as the fallback.

### Added

- **Card details in Japanese and Korean**, with the official card names and texts where they exist
  (English otherwise): choose 日本語 or 한국어 in the popup's Card language list, or leave it on
  Automatic with a browser set to Japanese or Korean. Copies already installed got the two
  languages through the settings file on 2026-12-07; this version has them in its built-in
  settings from the first run.

### Fixed

- **When the card pictures from one source keep failing**, the pictures downloaded ahead of the
  pointer come from the next source, as the tooltip's do after three failures in a row, until the
  settings are read again. Before, the downloads ahead kept asking the failing source for pictures
  the tooltip would not show.

### For maintainers

- The recognition runtime moves to cardvision 0.15.0, the final release of 0.15.0rc1. The vendored
  files are byte for byte rc1's, and the built extension does not change.
- The CDN publishing tool moves to cardvision 0.15.0 (`cdn/requirements.txt`), and
  `cdn/cdn.config.json` lists a set of smaller tooltip pictures, 640 px wide in WebP.
  `cdn/README.md` says how to publish the set and then point the settings at it. The published
  settings point at it since 2026-11-17, with the full art as the fallback, and so does
  `cdn/config.json`, the settings built into the extension.
- The vendored toolkit moves to riftsight-vision 584012d, after 0.15.0: only its store tool
  changed (`store-upload.mjs check --pull-request`), and the extension's files are the same.
  `.github/workflows/store-check.yml` is now the toolkit's template for it, with DuelSight's build
  step; `scripts/store-before.mjs` is gone.
- The vendored toolkit then moves to riftsight-vision 9ece68a, whose hover browser test harness CI
  now runs with DuelSight's `test/browser/product.mjs`, in place of DuelSight's own copy: four more
  checks (a paused picture's cards, a card laid down under a resting pointer, and a still card's
  tooltip and outline), a stricter `frames-at-play` and `on-while-playing-loads`, a failure on a
  content-security-policy violation, and `timings.json`. Only the harness changed; the extension's
  files are the same.
- Then to riftsight-vision e05ab03, whose harness has the three things only DuelSight's copy had:
  `--art-delay-ms`, and the report's `artAfterShownMs` (`tooltipDebugGlobal` in
  `test/browser/product.mjs`) and `prefetched` counts. DuelSight's copy
  (`test/browser/hover-browser.mjs`, its `netlog.mjs` and `test/netlog.test.ts`) is gone; the
  toolkit tests the network scope. Only the harness changed; the extension's files are the same.
- Then to riftsight-vision e1bf3c7, whose vendored harness carries its type declarations, so
  `test/hover-product.test.ts` is type-checked against them. The harness's code and the extension's
  files are the same.
- CI's "Hover browser test" job installs ffmpeg from the pinned build the toolkit uses (ffmpeg-static
  b6.1.1, checked by sha256), in place of `apt-get`, whose package update stalled the toolkit's
  same job for 15 to 18 minutes in 7 of 21 runs (riftsight-vision #174). Each install step has a
  5-minute limit.

## [0.9.0] - 2026-11-17

Card hovers run on the cardvision toolkit's shared hover host (experimental, cardvision 0.15.0rc1),
the same code Kenbunshoku runs. DuelSight keeps its own tooltip and card details.
`HOVER-DEVIATIONS.md` lists where DuelSight still differs from the hover spec. A card's picture is
downloaded ahead of the pointer. Same bundled cards (`862aec0f937da326`).

### Added

- **A card's picture shows as soon as you point at it** once card recognition has named the card
  on the video: while the pointer is over the video, DuelSight downloads the pictures of the cards
  it names, each once (at most 60 each time card recognition loads in a tab). Before, a card's
  picture was downloaded only when its tooltip opened. PRIVACY.md says so.

### Changed

- **A background tab loads card recognition when it comes to the front**, also when hovers are
  turned on there or its video starts playing (S-A7, S-A8). Before, it loaded at once.
- **When a page removes the card picture while it shows**, the next move over the video brings it
  back with the same card (S-A10). Before, it came back with the next card named.
- **On Twitch, `/collections`, `/payments`, `/privacy`, `/products` and `/team`** wait for a hover
  before loading, as `/following` and `/creatorcamp` do, and so do addresses with an empty part
  (`//name`) or an unusual clip name (S-G3); `/videos/` is matched in lowercase only. Before, the
  five were taken for channels.
- **Moving the pointer on a page where hovers do not run** (a miniplayer over a search page) stops
  following the video, and the first move back on a video page picks it again at once (S-G5).

### For maintainers

- `npm run build` and `npm run package` run the toolkit's realm check
  (`vendor/cardvision-browser/node/realm-check.mjs`, through `scripts/realm.mjs`) on the built
  extension and fail when a file holds a toolkit module twice. The Firefox source archive's
  `build-firefox.sh` also compares the host files and the realm check with the toolkit's own build.

## [0.8.2] - 2026-11-16

The recognition runtime moves to cardvision 0.14.1, a final release, and card hovers start on when
their switch cannot be read. Same bundled cards (`862aec0f937da326`).

### Fixed

- **Card hovers start on when the extension's storage cannot be read as a page opens**, as the
  popup and the hover spec have it (S-H1: a missing or unreadable switch reads as on). Before, a
  failed read left hovers off on that page until the switch was turned off and on again.
- **A change in the popup made just as a page opens is kept.** If the switch or the card size was
  changed while the page was still reading it, the page could put back the value from before the
  change, or (with a read that failed) switch hovers back on.
- **A card under a resting pointer is named when card recognition starts late**, as in a new tab
  whose model loads slowly. If no card recognition was running when the pointer came to rest, the
  one that starts during that rest is told so and reads its one picture when ready, within
  60 seconds of the pointer's last move (S-B13). One that is made again during the same rest reads
  none.

### Changed

- **When card recognition becomes ready inside the 10 seconds** in which a resting pointer is read,
  its capture, if retried, may land a little after them. It is one picture, within 60 seconds of
  the pointer's last move, and if it shows no card nothing more is read after those 10 seconds
  until the pointer moves. PRIVACY.md says so.

## [0.8.1] - 2026-11-13

The recognition runtime moves to cardvision 0.14.0rc2, and two places where DuelSight's own code
differed from the hover spec now follow it. Same bundled cards (`862aec0f937da326`).

### Changed

- **A card stays named while you point at a moving video.** Card checks are timed so that an
  answer stays on screen for as long as it holds, instead of by the measured pace alone; on a
  slower computer, a card could go unnamed until the next check. The checks you wait for (when
  the pointer comes onto a card, and when recognition finishes loading) are no longer held back
  by the pace. The background checks that keep a resting card fresh still are.
- **With "Keep the card I'm pointing at" off, a still card keeps showing between checks.** On a
  slower computer the card could disappear briefly before each check while the pointer rested.
- **After a check that got no answer, the next one waits until its retry is due**, so a slow
  computer is not given more work while it is behind. Moving the pointer onto a different card is
  the exception: it starts a check without waiting for the retry, still one at a time and at least
  250 ms apart.
- **Turning card hovers on in a tab in the background**, after its card recognition was unloaded
  for being idle, now waits until you bring the tab to the front (S-A7), as a change of "Keep the
  card I'm pointing at" already did. The tab in front loads at once, as before, and so does a
  background tab whose card recognition was not unloaded, when its video plays.

### Added

- **One picture when card recognition finishes loading late.** If it finishes after the
  10 seconds in which a resting pointer is read, while the pointer still rests over the video, one
  picture is read then (within 60 seconds of the pointer's last move). If it shows no card, nothing
  more is read until the pointer moves (S-B13). PRIVACY.md says so.

### Fixed

- **A web page's own imitation of a video starting to play** no longer loads card recognition;
  the browser's own signal is needed (S-A1), as with pointer movements already.
- **The tooltip's picture after a card's picture was fetched again** gets its own address instead
  of the old one, which had been released. No path in this version reaches it; the fix keeps it
  so.

### For maintainers

- `vendor/cardvision-browser/` is written by the toolkit's vendor tool, with its manifest
  `cardvision-vendor.json` in place of `VENDOR.json`; `npm run vendor-check` runs the toolkit's
  stand-alone checker, and CI runs it on every pull request. `scripts/vendor-runtime.mjs` is gone.
- The unused card-database link module (`src/tooltip/card-link.ts`) is removed.

## [0.8.0] - 2026-11-13

Live on the Chrome Web Store on 2026-11-13 and on addons.mozilla.org on 2026-11-12. Runtime
cardvision 0.13.0; bundled cards `862aec0f937da326` (the 2026-11-10 card update, converted to a
binary bank).

- A card lying at an angle is outlined along its own edges, and the pointer finds it anywhere on
  the card.
- A card stays while the pointer rests on it, even after a player moves it. The popup's new switch,
  "Keep the card I'm pointing at" (on by default), turns this off.
- Card recognition and the tooltip load when a video starts playing (YouTube watch and live pages;
  Twitch channel, video and clip pages). Embedded YouTube players and other Twitch pages wait for
  the first hover.
- Card recognition is unloaded after 10 minutes without pointing at the video.
- A still card's tooltip and outline no longer jitter.
- A slower computer spaces its card checks, so less of it stays busy.
- 15 cards from the November update carry their official English names.

Earlier versions are listed in [docs/store-listing.md](docs/store-listing.md).
