<!-- SPDX-License-Identifier: Apache-2.0 -->
# Chrome Web Store listing

Everything the Chrome Web Store developer dashboard asks for, tab by tab, and how to make the files
it takes. Firefox Add-ons takes the same text and images: what it asks for differently is in
[Firefox Add-ons](#firefox-add-ons-addonsmozillaorg). Every field to paste sits in a fenced `text`
block, so it copies verbatim; keep it that way. The release workflow uploads the packages to both
stores once the owner approves its run, and submits them for review unless the release says
otherwise ([Before a release](#before-a-release)). It never changes a listing, an image or a declaration:
those are the owner's, in the [developer dashboard](https://chrome.google.com/webstore/devconsole)
and the Firefox Add-ons Developer Hub. Read the store's current policies before each submission:
they change.

*[Back to README](../README.md)*

## Which version is where

| Version | Models | Visibility | Status |
| --- | --- | --- | --- |
| 0.1.0 | release T `6666477f410559ac` (early preview) | Unlisted | approved; replaced by 0.2.1 |
| 0.2.1 | release T2 `0927859c6f18302f` (measured: [accuracy.md](accuracy.md)); the popup without the disclaimer paragraph | Public | live 2026-10-24 (item `okngcckiafmekbmdgoakggfbicgoagnc`); replaced by 0.3.0 |
| 0.3.0 | release T2 `0927859c6f18302f` bundled; new cards through the settings file's release pointer (cdn/SETTINGS.md); runtime cardvision 0.3.0rc1 | Public | live by 2026-10-26; the opening pointer move (to the bundled `0927859c6f18302f`, a no-op) published and verified 2026-10-26 |
| 0.4.0 | release `387bdfb29b4b050f` bundled (T2 converted losslessly: a binary bank and a compact catalog); card hovers on for all supported videos, no in-player button; a Firefox build (addons.mozilla.org, `duelsight@duelsight.com`, Firefox 148 or later); runtime cardvision 0.4.0rc2. The live settings' release pointer is set to `null` at the upload (each version then runs its bundled release) | Public | Chrome: submitted 2026-10-28, live, since replaced; Firefox: submitted 2026-10-28, public after the listing's opening review, replaced by 0.6.0 |
| 0.5.0 | release `387bdfb29b4b050f` bundled; card details in French, German, Italian, Spanish and Portuguese (the browser's language); the paused-video fix; runtime cardvision 0.5.0rc2 | Public | Chrome: submitted 2026-10-29, replaced by 0.6.0; Firefox: skipped (0.4.0 went straight to 0.6.0) |
| 0.6.0 | release `387bdfb29b4b050f` bundled; the session on the toolkit's two-frame contract (pictures stop 60 s after the pointer last moved; a tap opens 10 s); the "Ancient eye" icon and new store images; runtime cardvision 0.6.0rc2 | Public | Chrome: submitted 2026-10-30, live 2026-10-31, replaced by 0.7.0; Firefox: public 2026-10-31, replaced by 0.7.0 |
| 0.7.0 | release `387bdfb29b4b050f` bundled; the Card language menu in the popup; the tooltip keeps its picture through a settings refresh and retries a details file that failed; runtime cardvision 0.6.0rc2 (unchanged) | Public | Chrome: submitted 2026-11-09, live 2026-11-09, replaced by 0.8.0; Firefox: submitted 2026-11-09, public 2026-11-09, replaced by 0.8.0 |
| 0.8.0 | release `862aec0f937da326` bundled (the 2026-11-10 card update `f3ed25290dde66e9`, converted to a binary bank); a card lying at an angle is outlined and hovered along its own edges; analysis paced from what it costs on the computer, so a slower computer is not kept busy; a card stays while the pointer rests on it, even after a player moves it, with a popup switch to turn that off ("Keep the card I'm pointing at"); card recognition and the tooltip load when a video plays, and the model is freed after 10 minutes without pointing at the video; runtime cardvision 0.13.0 (toolkit e4d7343) | Public | Chrome: submitted 2026-11-12, live 2026-11-13, replaced by 0.8.1; Firefox: submitted 2026-11-12, public 2026-11-12, replaced by 0.8.1. The live settings' release pointer moved from `f3ed25290dde66e9` to `862aec0f937da326` on 2026-11-13 |
| 0.8.1 | release `862aec0f937da326` bundled; runtime cardvision 0.14.0rc2 (toolkit 5ef332a): card checks timed to keep an answer on screen, one picture when card recognition finishes loading late under a resting pointer (PRIVACY.md), a page's made-up "playing" ignored, turning hovers on in a background tab waits for the front after an idle unload ([CHANGELOG.md](../CHANGELOG.md)) | Public | Chrome: submitted 2026-11-13, live 2026-11-13, replaced by 0.8.2; Firefox: submitted 2026-11-13, public 2026-11-13, replaced by 0.8.2 |
| 0.8.2 | release `862aec0f937da326` bundled; runtime cardvision 0.14.1 (toolkit b858925): card hovers start on when their switch cannot be read; the card under a resting pointer named when card recognition starts late, one picture (PRIVACY.md) | Public | Chrome: submitted 2026-11-16, live 2026-11-16, replaced by 0.9.0; Firefox: submitted 2026-11-16, public 2026-11-16, replaced by 0.9.0 |
| 0.9.0 | release `862aec0f937da326` bundled; runtime cardvision 0.15.0rc1 (toolkit 48428bb): card hovers on the toolkit's shared hover host (a background tab loads when it comes to the front; [HOVER-DEVIATIONS.md](../HOVER-DEVIATIONS.md)); the pictures of the cards named on the video downloaded ahead of the pointer, at most 60 per load (PRIVACY.md) | Public | Chrome: submitted 2026-11-17, live 2026-11-17, replaced by 0.9.1; Firefox: submitted 2026-11-17, public 2026-11-17, replaced by 0.9.1 |
| 0.9.1 | release `862aec0f937da326` bundled; runtime cardvision 0.15.0 (toolkit e1bf3c7); built-in settings: card details in Japanese and Korean, the release pointer at `bba56d8240132d3f` (2026-12-06 card update) and the 640 px tooltip pictures, with the full art as the fallback; the pictures downloaded ahead skip a source the tooltip has given up on; listing text names seven card languages | Public | Chrome: submitted 2026-12-07, live 2026-12-07, replaced by 0.9.2; Firefox: submitted 2026-12-07, public 2026-12-07, replaced by 0.9.2 |
| 0.9.2 | release `862aec0f937da326` bundled; runtime cardvision 0.15.0 (toolkit e1bf3c7, unchanged); the card details file used when the browser has no room to keep it (PRIVACY.md); the tooltip starts when its card list or the stored settings cannot be read, and pictures are downloaded ahead again after a failed settings read; released by merging its version pull request | Public | Chrome: submitted 2026-12-08, live 2026-12-08, replaced by 0.10.0; Firefox: submitted 2026-12-08, public 2026-12-08, replaced by 0.10.0 |
| 0.10.0 | release `862aec0f937da326` bundled; runtime cardvision 0.20.0 (toolkit d359b8e, `--no-opencv`): dual-tier WebGPU `releases[]` routing, optional zero-OpenCV lazy Range `spatial.bin` support with `spatialSettingsSha256` pinning, and persistent consecutive post-`preparing` refusal tracking; built-in settings synced to live (`8eaee8a6419c1f27`, `details-f0715617.json`) | Public | Chrome: submitted 2026-12-26, live 2026-12-26, replaced by 0.10.1; Firefox: submitted 2026-12-26, public 2026-12-26, replaced by 0.10.1 |
| 0.10.1 | release `862aec0f937da326` bundled; runtime cardvision 0.22.0 (toolkit 1a518de, `--no-opencv`): pointer-focused recognition (`capabilities.focusOnly: true` + Tile-MAD static-frame skip), near-upright quad outline snap under 6°, and provisional reading hold on stale re-entry (S-W4); built-in settings synced to live dual-tier WebGPU release (`d0e5deadff88f2a0` / `8eaee8a6419c1f27`) | Public | Chrome: submitted 2026-12-26, live 2026-12-26, replaced by 0.10.2; Firefox: submitted 2026-12-26, public 2026-12-26, replaced by 0.10.2 |
| 0.10.2 | release `862aec0f937da326` bundled; runtime cardvision 0.22.0 (toolkit 0f689ee, `--no-opencv`): Push Host v2 (`startPushHostContent` / `startPushHostCompute`) with frame-driven `requestVideoFrameCallback`, instant playing-video `hover-cached` lookups, `ambientMode: "recognized-idle"` background card recognition & art prefetching, and shared `playing-names-each` CI check | Public | Chrome: submitted 2026-12-27, live 2026-12-27, replaced by 0.10.3; Firefox: submitted 2026-12-27, public 2026-12-27, replaced by 0.10.3 |
| 0.10.3 | release `862aec0f937da326` bundled; runtime cardvision 0.22.0 (toolkit ef13fca, `--runtime jspi --also-wasm --no-opencv`): Chrome switches to native JSPI ONNX Runtime Web (15 MiB, Chrome 137+) and Firefox switches to the plain WebAssembly build (13 MiB, Firefox 148+), eliminating Chromium worker-restart memory growth and cutting cold-start latency and package size; compute frame binds its push port synchronously at load | Public | Chrome: submitted 2026-12-27, live by 2026-12-28; Firefox: submitted 2026-12-27, public 2026-12-27 |

Update this table with each submission (date submitted, date approved, store item ID). Chrome's item is
`okngcckiafmekbmdgoakggfbicgoagnc`; Firefox's add-on is `duelsight@duelsight.com`
([its page](https://addons.mozilla.org/firefox/addon/duelsight/)).

## Before a release

From 0.8.2, the packages go to both stores through the release workflow
([MAINTAINING.md](../MAINTAINING.md#the-store-workflow)). What it does, and what is still done by
hand:

1. **The version pull request** bumps `version` in `package.json`, adds the version's row to the
   table above and its `## [<version>] - <date>` section to [CHANGELOG.md](../CHANGELOG.md) (the
   date it will be merged, in UTC: correct it before merging on another day), and adds
   `store/releases/<version>.json` with its Firefox notes beside it in `store/releases/<version>/`
   (the release notes for viewers, and the notes to Mozilla's reviewers). It also adds the version's
   row to `cdn/RUNTIMES.json` (`npm run store:build` refuses a version without one), and the opening
   line of `release-legal/NOTICE` names the bundled card release (the build refuses otherwise). It
   copies the live settings file (`<cdnBase>/config.json`) into `cdn/config.json`, the settings
   built into the extension, which no other pull request updates after a publish. In
   the release file:
   - `before` lists the privacy page with its sha256 when PRIVACY.md changed, so nothing uploads
     until that page is live;
   - `permissionsChanged` is true when `store/permissions.json` changed;
   - `chrome.submit` is `auto` (uploaded and submitted for review) unless the Chrome listing text
     changes with this release. Then it takes the value that uploads without submitting (the
     toolkit's `docs/store-uploads.md` names it), and the owner pastes the text in the dashboard
     and submits.

   [store-check.yml](../.github/workflows/store-check.yml) builds and checks both packages on that
   pull request (the tests, the vendor check, Mozilla's linter and the toolkit's store check). It
   fails while a `before` address is not live yet: merging releases the version, so the privacy
   page is published before it (step 2), then the check is run again. Red means do not merge.
   Locally, `npm run store:build` writes `out/chrome.zip`, `out/firefox.zip` and
   `out/firefox-source.zip`, after checking the card release against `cdn/RUNTIMES.json`, and checks
   the source archive's round trip.
2. **The privacy page**, when PRIVACY.md changed, before the merge: `node scripts/privacy-page.mjs --out <folder
   outside the repository>`, then `cardvision cdn publish --page <that folder>/privacy.html` and
   `verify` (owner's step: [cdn/README.md](../cdn/README.md)). Firefox Add-ons wants the text
   pasted, not a link: paste PRIVACY.md again there (see [Firefox Add-ons](#firefox-add-ons-addonsmozillaorg)).
3. **What the workflow never changes**, done by the owner in the dashboards:
   - **Permissions:** before the upload, when `permissionsChanged`, the justification fields
     ([Privacy practices tab](#privacy-practices-tab)) and [permissions.md](permissions.md).
   - **Listing text:** this page's fields. Chrome's are pasted after an upload that does not
     submit, as above; Firefox's are edited on its listing page at any time.
   - **Images:** the four screenshots and two promo tiles in [docs/store/](store/README.md), made as
     in [Store images](#store-images) below and uploaded in both dashboards by hand.

   Every link in the listing and the privacy page must resolve: a reviewer who clicks a dead link
   may reject the item.
4. **The merge and the run.** Merging the version pull request runs
   [extension-release.yml](../.github/workflows/extension-release.yml): it tags `v<version>` on
   main, makes the GitHub release (the version's CHANGELOG section is its notes) and starts the
   release workflow on the tag. Nobody pushes the tag by hand. The merge releases nothing when the
   release file or the dated CHANGELOG section is missing, or the version already has a tag; the
   run's summary says which, and the next merge that supplies it releases the version. It also
   stops before the tag, with nothing written, while the privacy page is not live with the bytes
   the release file pins: publish it, then re-run that run. In the
   release workflow's run, the build job builds and checks the packages, the release-assets job
   attaches them to the GitHub release with `SHA256SUMS` and the release record, and the upload
   job waits for the owner's approval on the run page (the `store` environment). Approving it
   uploads. To sign in to both stores and read them with nothing uploaded, as for 0.8.2:
   1. reject that waiting upload job (one upload job runs at a time, and a job waiting for
      approval may hold the slot);
   2. "Run workflow" on the tag (Use workflow from: the tag) with `upload` and `precheck_only`
      ticked, and approve it: it signs in and reads both stores, and uploads nothing;
   3. "Run workflow" on the tag with `upload` alone, and approve it.

   The upload checks both stores and the `before` addresses again before sending anything. It
   stops when a Chrome submission is still in review or an approved one waits to be published by
   hand, or when a Firefox version is awaiting review. Then it uploads to Chrome and submits it for
   review (unless the release file says not to), and creates the Firefox version with its source
   archive and notes. If one store fails after the other succeeded, re-run the failed job: the
   store that already has the version is skipped.
5. **The archive**, as soon as the upload job has run. The run keeps the uploaded packages as its
   `store-packages` artifact for 30 days, then deletes them, so the maintainer copies them to
   their release archive, outside the repository:
   `gh run download <run id> -R ryangswe/duelsight -n store-packages -D <empty folder>`, where
   `<run id>` is the run whose upload job sent the packages. Check the
   zips against the hashes in the run's build log (and the artifact's `hashes.json`), then keep
   them with a `SHA256SUMS`, the privacy page and PRIVACY.md as released, and the release and
   reviewer notes from `store/releases/<version>/`.
6. **After both are live**, a pull request records the dates in the table above.

## Package tab

The workflow uploads the package. By hand (if the workflow cannot run): `out/chrome.zip` from
`npm run store:build`.

## Store listing tab

**Title** comes from the package (`name` in `duelsight.config.json`): `DuelSight`.

**Summary** comes from the package (`description` in `duelsight.config.json`; 132 characters at
most, this is 129):

```text
Unofficial fan project, not affiliated with or endorsed by Konami. Hover a Yu-Gi-Oh! card in a YouTube or Twitch video to see it.
```

**Description** (0.2.0 and later):

```text
DuelSight is an unofficial fan project, not affiliated with or endorsed by Konami.

Hover a card in a Yu-Gi-Oh! video on YouTube or Twitch, and a larger picture of it appears beside it, with its name, type, stats and text.

Measured before release, in a held-out test scored once (31 frames from 11 recordings, labeled without any model's help):
- Master Duel: 72 of 80 readable cards named right; 0 of 72 tooltips shown were wrong.
- Dueling Book: 41 of 42 readable cards named right; 0 of 41 tooltips shown were wrong.
- Paper videos are supported but not promised: in the test it named 45 of 106 readable cards; 1 of 46 tooltips shown were wrong. The paper footage tested was official Konami tournament broadcasts at 1080p or higher; locals, phone footage and lower-resolution streams were not tested.
Full test report: https://github.com/ryangswe/duelsight/blob/main/docs/accuracy.md

- Aimed at Master Duel, Dueling Book and paper tables with the camera above the table. Results vary by video, and it can miss a card or show a wrong one.
- Rest the pointer on a card in a supported video; nothing to set up per channel. The toolbar switch turns it off everywhere.
- Choose the card size (70% to 130%), whether the card's text shows beside its picture, and whether to keep the card you're pointing at, in the toolbar popup.
- Card names and text in French, German, Italian, Spanish, Portuguese, Japanese or Korean: choose the language in the popup, or follow your browser's (official card texts; English where none exists).
- No accounts, analytics, telemetry or advertising. Video frames are analyzed inside your browser and never uploaded.
- Open source (Apache-2.0), built on the cardvision toolkit: https://github.com/ryangswe/riftsight-vision

Yu-Gi-Oh!, its card names and its card art belong to their owners. Card text and images are copyright 4K Media Inc., a subsidiary of Konami Digital Entertainment. Card data from YGOPRODeck. Card text in other languages from Yugipedia (https://yugipedia.com), CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
```

Rules for the description: no accuracy figure unless it comes from a pre-registered, scored test
and is worded as that test's report words it; no claim that it works on every video, and no "always" or "reliable"; say plainly
that it can miss a card or show a wrong one; no keyword lists (the store rejects keyword spam).

**Category:** Entertainment (or the closest the dashboard offers). **Language:** English.

**Store icon:** `icons/icon-128.png` (128×128).

**Screenshots:** four, 1280×800, in listing order, in [docs/store/](store/README.md) (see
[Store images](#store-images)):
1. `1-hover`: a hover on a Master Duel card, with the card details beside it;
2. `2-paper`: a hover on a card on a paper table;
3. `3-card-alone`: the same hover with card details switched off: the enlarged card on its own;
4. `4-popup`: the toolbar popup (on/off, card details, card language, keep the card, card size).

The version that removed the in-player button (always-on hovers) also removed the listing's
"Click the DuelSight button" screenshot: delete it from the dashboard at that upload.

**Small promo tile:** `promo-small-440x280.jpg`. **Marquee promo tile:** `promo-marquee-1400x560.jpg`.
**Video:** none.

**Homepage URL / Support URL** (once the repository is public):

```text
https://github.com/ryangswe/duelsight
```

```text
https://github.com/ryangswe/duelsight/issues
```

**Mature content:** No.

## Privacy practices tab

**Single purpose:**

```text
Shows which Yu-Gi-Oh! card is under the pointer in a YouTube or Twitch video: a larger picture of the card, with its name, type, stats and text.
```

**Permission justifications** (the store asks for one per permission; [permissions.md](permissions.md)
has the long form):

`storage`:

```text
Keeps the user's settings on their computer: the on/off switch, the card size, whether card details show, the last settings file fetched, a dismissed update notice, and the id of updated recognition data that failed its checks (ignored after 24 hours). Nothing is synced or sent anywhere.
```

Host permissions (`https://www.youtube.com/*`, `https://www.twitch.tv/*`, `https://cdn.duelsight.com/*`):

```text
YouTube and Twitch: to read the video picture around the pointer, once the pointer comes over a video, and recognize the card under it. Recognition runs inside the browser; frames are never saved or uploaded. cdn.duelsight.com is the extension's own server: it loads a small settings file, card pictures, a card details file and, when new cards are published, updated card-recognition data (JSON and ONNX data files, never code) from it.
```

**Remote code:** "No, I am not using remote code." The ONNX Runtime WebAssembly and every script
are inside the package; the CDN serves images and data, nothing executable. From 0.3.0 that data
can include an updated card-recognition release (a card list, card fingerprints and, after a model
update, ONNX model files: data the packaged runtime reads, never code it runs), named by the settings
file and checked against SHA-256 pins before use ([cdn/SETTINGS.md](../cdn/SETTINGS.md), "The release
pointer").

**Data usage:** per [PRIVACY.md](../PRIVACY.md) the extension collects no user data: frames stay in
the browser, settings stay on the computer, and the CDN requests carry no identifier (no request
logging is set up for the CDN). Tick no data type, then the three certifications (no selling or
transferring of user data, no use unrelated to the single purpose, no creditworthiness use). These
are the owner's declarations: re-check them against PRIVACY.md and the CDN's setup each time.

**Privacy policy URL:**

```text
https://cdn.duelsight.com/privacy.html
```

## Distribution tab

**Visibility:** 0.1.0 was **Unlisted** (people find it through its link, not in search), so the store's review of a new item
was done before launch. 0.2.1 was the launch release (Public since 2026-10-24); later versions keep Public. **Regions:** all.
**Pricing:** free.

## Test instructions (if the dashboard asks)

```text
No account or login. Open a public Yu-Gi-Oh! video, for example https://www.youtube.com/watch?v=7l_ppqK18qM&t=23359s (paper tournament) or https://www.youtube.com/watch?v=LX4yGLhQaQ0&t=11036s (Master Duel). Rest the mouse pointer on a face-up card: a larger picture of the card appears beside it, with its details. The toolbar popup switches the extension off, sets the card size, and turns the card details and "Keep the card I'm pointing at" on or off.
```

## Firefox Add-ons (addons.mozilla.org)

The Firefox listing reuses this page's text and images; the owner edits it in the
[Developer Hub](https://addons.mozilla.org/developers/), and the release workflow submits each
version. What differs from Chrome:

- **Distribution:** On this site (listed). **Compatibility:** Firefox. Leave Firefox for Android
  unchecked: the add-on is for desktop, and its manifest names no Android settings.
- **Files:** the workflow uploads the Firefox package and, because the bundles are minified, the
  source archive Mozilla's reviewers rebuild it from (`npm run store:build` writes both, as
  `out/firefox.zip` and `out/firefox-source.zip`, and checks the archive's round trip:
  [development.md](development.md#firefox)). Mozilla's linter (`web-ext lint`) warns about
  `eval` and dynamic import inside ONNX Runtime Web; the add-on's own scripts get no warnings
  (the workflow fails on a warning not in `store/lint-baseline.json`).
- **Add-on URL:** `duelsight`. **Summary** and **Description:** the same as Chrome's, above.
- **Categories:** Photos, Music & Videos; Other, if it allows a second one.
- **Support website:** `https://github.com/ryangswe/duelsight/issues`. **Homepage:**
  `https://github.com/ryangswe/duelsight`. **Support email:** empty. **License:** Apache License 2.0.
- **Privacy policy:** the full text of [PRIVACY.md](../PRIVACY.md), pasted in: Firefox Add-ons wants
  the text, not a link. Paste it again whenever PRIVACY.md changes.
- **Screenshots:** the four in [docs/store/](store/README.md), in the same order (1280×800 fits).
  Tags: none.
- **Notes to the reviewer:** sent by the workflow from `store/releases/<version>/amo-approval-notes.md`:
  what the add-on does, how to test it (no account; a public video
  and a card to point at, as in [Test instructions](#test-instructions-if-the-dashboard-asks)), how to
  rebuild from the source archive, where the linter warnings come from, the one host it requests
  and that it collects no data (`data_collection_permissions: none`), and what each permission
  is for ([permissions.md](permissions.md)).
- **Release notes:** set by the workflow from `store/releases/<version>/amo-release-notes.en-US.md`.
  Write them for the users updating: when a version is skipped on Firefox, cover its changes too.

## Store images

The four screenshots and the two promo tiles are made by `scripts/store-assets.mjs` from the real
extension: a dev build in Chrome for Testing hovers a card on two clips (one Master Duel, one paper
table) on a bare local page, and `scripts/store-templates.mjs` lays the captures out with the
headlines, in the store's sizes (1280×800, 440×280, 1400×560), as JPEG (the store takes JPEG, or
PNG without alpha). The headlines and their order are in `SCREENSHOTS` in store-templates.mjs;
change them there, under the description's rules above. Every image carries the
unofficial-fan-project line. The images on the listing are kept in [docs/store/](store/README.md),
which says what each shows; they hold card art, card text and broadcast frames, which are not
covered by this repository's license. The script writes new images to a folder outside the
repository; check each one, then replace the files in docs/store/ and upload them.

1. **Pick two frames** from official publisher broadcasts (for example Konami's own tournament
   streams), not from other creators' videos: one Master Duel, one paper table, each with a card
   shown clearly.
2. **Make one clip per frame, cropped to the game**: no players' faces, no other people's
   overlays. `ffmpeg` (crop is `width:height:x:y` in the frame's pixels):
   ```bash
   ffmpeg -loop 1 -i frame.png -vf "crop=1346:758:290:130" -t 12 -r 10 -c:v libvpx-vp9 -crf 18 -b:v 0 -pix_fmt yuv420p md.webm
   ```
   Use WebM: Chrome for Testing plays it, not every build plays H.264.
3. **Find a card the model names confidently** in each, and its centre in the clip's pixels:
   `cardvision infer <the cropped frame> --release <release.json> --prefill-out boxes.jsonl`
   (a named box's `box` is x, y, width, height).
4. **Name them** in a `clips.json` outside the repository:
   ```json
   { "master-duel": { "video": "/clips/md.webm", "card": [793, 351] },
     "paper": { "video": "/clips/paper.webm", "card": [576, 493] } }
   ```
5. **Make the images** (a dev build of the release you submit; `puppeteer-core` and Chrome for
   Testing as for [the smoke check](development.md#manual-check-on-a-local-video)):
   ```bash
   npm run build -- --dev --release <release folder>
   npm install --no-save puppeteer-core
   node scripts/store-assets.mjs --chrome "<Chrome for Testing>" --clips clips.json --out <folder outside the repository>
   ```
   Each hover waits for the tooltip, then 4 seconds for its picture and details from the CDN. Look
   at every image: check the named card is the card under the pointer.

The dev build is not the one the stores get: the release workflow builds the packages from the
tag (`npm run store:build`).
