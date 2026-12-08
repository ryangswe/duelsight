<!-- SPDX-License-Identifier: Apache-2.0 -->
# Maintaining DuelSight

Light upkeep: new cards, and a refresh when the cardvision models improve. Everything DuelSight
depends on sits in accounts of its own, so a new maintainer can take it over.

## New cards

New cards reach installed copies (0.3.0 and later) through the settings file's release pointer
([cdn/SETTINGS.md](cdn/SETTINGS.md), "The release pointer"), with no store update. About once a
month, on a fixed day. The steps are the cardvision toolkit's card-update playbook
([playbooks/refresh-set.md](https://github.com/ryangswe/riftsight-vision/blob/main/playbooks/refresh-set.md)),
with `cardvision refresh` for the checks and `cardvision cdn` for the host ([cdn/README.md](cdn/README.md)):

1. **Catalog refresh.** Rebuild the catalog from the card source (YGOPRODeck's catalog, requested
   politely: one request for the list, each image once, throttled; never Konami's database, which
   is linked to but not read). New cards are appended; existing entries keep their ids and art.
   Check it with the cardvision toolkit's catalog checks. Ids are passcodes; every artwork of one
   name is one identity.
2. **Bank rows for new cards.** With the live release's recognizer, embed the new cards' art and
   append rows to the bank (`cardvision build-bank --base`, then `cardvision check-refresh`: every
   existing row byte-identical, the bank version raised), then `cardvision build-release` into a
   folder named after the new release id. Look at a handful of the new cards' images before going on.
3. **The regression check.** Run the maintainer's pre-registered replay against the live release:
   on real footage it must find nothing that worked broken; on generated scenes a small fixed number
   of changes is allowed; and the new cards must work about as well as cards the models never
   trained on. A release that fails is not published. Its rules are fixed in advance and are not
   changed after seeing a result. A new rule is written from the toolkit's rule template and judged
   by `cardvision refresh`; the rule already frozen keeps the scripts it was frozen with. It does
   not re-measure the published figures (docs/accuracy.md): held-out sets are scored once.
4. **Legal files.** Update `release-legal/` for the new release id (the opening line of `NOTICE` names it;
   PROVENANCE.md says what was added). They are published beside the release's files.
5. **Card details file.** Rebuild it from the card list and the new release's catalog, into a
   folder outside the repository: `node scripts/card-details.mjs --cards <cardinfo JSON>
   --catalog <release folder>/catalog.json --out <folder>`. It prints the file's versioned name and
   the `details` entry for `cdn/config.json` (step 6 writes both entries with `--set-pointer`). Card
   text is the rights holder's: the file is never committed or packaged.
   Then each other language's file from it (French, German, Italian, Spanish, Portuguese,
   Japanese and Korean, cdn/SETTINGS.md "Card details in other languages"): fetch
   Yugipedia's texts when the last fetch is 30 days old or more (`node scripts/yugipedia-fetch.mjs
   --lang <code> --out <folder>`; it refuses sooner and stops at any error or block, never
   retrying around one; the builder refuses a fetch that did not finish), take YGOPRODeck's list
   for the language where it has one (`cardinfo.php?language=<code>`; none for Spanish, Japanese or
   Korean), and run `node scripts/localized-details.mjs --lang <code> --details <the new details
   file> --yugipedia <folder> [--ygoprodeck <list>] --catalog <release folder>/catalog.json --out
   <folder>`. It prints how many cards have text from each source and the `details<Lang>` entry.
   New cards without an official text yet show English until a later refresh. Read a few new
   cards against Konami's database in each language before publishing.
6. **Publish.** Start from the live settings file: the repository's `cdn/config.json` is brought
   up to it in version pull requests (below), so it may be behind. Before publishing, copy the
   live one over it (`curl -o cdn/config.json <cdnBase>/config.json`) and leave the change
   uncommitted. The tool refuses a settings file that is behind the live one, dry runs included
   (cardvision 0.16.0 and later). The new art (`cardvision cdn publish --catalog … --images …`),
   then the release:
   `cardvision cdn publish-release --release <folder> --min-version 0.3.0 --data-file <file> --config
   cdn/config.json --set-pointer --verdict-r <VERDICT-R.json> --verdict-n <VERDICT-N.json>` (try it with
   `--dry-run` before). The two verdicts are step 3's files: each must be a PASS of its own gate, not a
   rehearsal, under the same rule, or the tool refuses before anything is fetched or written (cardvision
   0.10.0 and later). While `cdn/config.json` points at the tooltip pictures, add `--catalog <release
   folder>/catalog.json` to it ([cdn/README.md](cdn/README.md#usage)): the art publish
   before it has made the new cards' tooltip pictures. An update with no new card has no new-card verdict: it takes
   `--no-refresh-gate "official renames, no new cards"` in place of both, after the regression
   check has still been run and its verdict kept. It uploads the release folder, verifies it
   live, publishes the details file, and moves the pointer in `config.json` last. Publish each
   language's file with `cardvision cdn publish --data-file <file> --config cdn/config.json` (and
   `--catalog`, as above) after setting its `details<Lang>` entry. No pull request follows a
   publish: installed copies read the live file, and the next version pull request copies it into
   `cdn/config.json`, the settings built into the extension. Publishing needs the CDN account's
   token: it is the owner's step, or the
   maintainer's under a standing permission the owner gave for updates that add cards and nothing else, which
   applies once the owner has published the opening two pointer moves.
7. **Confirm** after about an hour (`cardvision cdn verify-release-live`; a hover on a new card). The hover can
   also be done headlessly on the local test page: `node test/smoke/remote-smoke.mjs --live --expect-id <id>`
   (its header says how). Rolling back is publishing the previous `release` block, or removing it:
   start from the live settings file and change `release` and nothing else, so no language's
   details entry is dropped, then `cardvision cdn publish --env-file cdn/.env --config <file>
   --allow-settings-change "roll back to <id>: <why>"`, with `--catalog <that release's
   catalog.json>` while the settings point at the tooltip pictures, and `--dry-run` before. Without
   `--allow-settings-change` the tool refuses a `release` block that differs from the live one.
   Then `cardvision cdn verify-release-live --env-file cdn/.env --expect-id <id>`.

The next store release bundles the release the pointer names then, so fresh installs download
nothing. Installs older than 0.3.0, and zip installs that never update, keep the cards of their
bundled release until they are updated. A new model (a retrain) is a core-model refresh, below,
not a monthly card update.

## Store submission

[docs/store-listing.md](docs/store-listing.md) holds every field of the Chrome Web Store dashboard,
paste-ready, what Firefox Add-ons asks for differently, and how to make what they upload:

- the packages (`npm run store:build`, which the release workflow below runs from the tag: the
  Chrome and Firefox packages, plus the source archive Mozilla's reviewers rebuild from:
  [docs/development.md](docs/development.md#firefox));
- the privacy page at `<cdnBase>/privacy.html`, generated from PRIVACY.md by
  `scripts/privacy-page.mjs` and published with `cardvision cdn publish --page` (republish it
  whenever PRIVACY.md changes: the listing links to it);
- the four screenshots and the two promo tiles, in [docs/store/](docs/store/README.md), made from
  the real extension by `scripts/store-assets.mjs` (layouts and headlines in
  `scripts/store-templates.mjs`). New ones are written outside the repository, checked, then
  replace those in docs/store/.
- the promo reel, if one goes with the release: [docs/reel/](docs/reel/README.md), made by
  [tools/promo-video/](tools/promo-video/README.md).

Approving each upload, the listings and every declaration in either store's dashboard are the owner's.

### The store workflow

From 0.9.2, merging the version pull request releases it:
[.github/workflows/extension-release.yml](.github/workflows/extension-release.yml) tags
`v<version>`, makes the GitHub release and starts
[.github/workflows/store-release.yml](.github/workflows/store-release.yml) on the tag. Both are
the cardvision toolkit's templates (`browser/templates/` at riftsight-vision dbccfcb, steps in its
`docs/store-uploads.md`, "Release on merge"), with the lines they mark PRODUCT: the repository's
name, the build step (`npm run vendor-check && npm run store:build`), and a step before the tag:
[scripts/before-live.mjs](scripts/before-live.mjs) stops the release, with nothing written, while
the privacy page the release file waits for is not live (a tag cannot be moved, and a red store
check does not stop a merge). Publish the page, then re-run the "Extension release" run. It acts when the
version has no tag, `store/releases/<version>.json` exists and CHANGELOG.md has a dated section for
the version ([docs/store-listing.md](docs/store-listing.md#before-a-release), step 4). The
release workflow's build job builds and checks the packages, its release-assets job attaches them
to the GitHub release, and its upload job waits for the owner's approval in the `store` environment
and runs no npm. Releases before 0.9.2 were tagged by hand.
[.github/workflows/store-status.yml](.github/workflows/store-status.yml), the toolkit's template
unchanged, compares both stores with the newest release file every day. It reads public pages
alone, needs no credential, and fails (GitHub emails the owner) when a store shows a version newer
than the newest release file, a version that went back, or none after a takedown. A version older
than the newest release file is a note, not a failure: still in review. After a deliberate
rollback, delete its saved state (Actions, Caches) so the next run starts again.

- `npm run store:build` ([scripts/store-build.mjs](scripts/store-build.mjs)) writes
  `out/chrome.zip`, `out/firefox.zip` and `out/firefox-source.zip`. It checks the card release
  against this version's row in `cdn/RUNTIMES.json` before building, and runs the source round trip after.
  The card release comes from the release page that
  [scripts/release-source.json](scripts/release-source.json) names, as in tests.yml.
- A release adds `store/releases/<version>.json` and its AMO notes (`store/releases/<version>/`)
  in the pull request that bumps the version. When PRIVACY.md changed, the privacy page is a
  `before` entry with its sha256, so nothing uploads until that page is live.
- [.github/workflows/store-check.yml](.github/workflows/store-check.yml) is the toolkit's
  template (`browser/templates/store-check.yml` at riftsight-vision 83bde6d; the toolkit's
  `docs/store-uploads.md`, "Checking a pull request") with DuelSight's build step. It runs the
  same build and checks on every pull request with the tag package.json's version would get, in
  one of two modes (`store-upload.mjs check --pull-request`):
  - `release`, while that tag does not exist yet, or when the pull request changes that version's
    release file, its notes or its row in `cdn/RUNTIMES.json` (a fix before tagging again): the
    release's checks, and a `before` address that is not live yet fails them
    (`BEFORE_ON_PULL_REQUEST: fail`: merging releases the version, so the privacy page is published
    before it and the check run again). The tag's build job and the upload job check it again.
  - `released` otherwise: the pull request is not that release. The packages are built with
    `npm run store:build -- --warn-runtimes-row`, linted and checked against
    `store/permissions.json`. Where this commit no longer matches the version's row in
    `cdn/RUNTIMES.json` (toolkit, ONNX Runtime Web, card release), or the permissions changed
    since the tag, it warns: the next version pull request adds the row and sets
    `permissionsChanged`.

  It is not a required check.

## Pull request checks

Red means do not merge. A pull request check fails on nothing but what that pull request can fix.
Anything that has to wait for the merge is a warning on the pull request, and is enforced at the tag
or the upload. The one exception is the store check's `before` addresses: merging the version pull
request releases it, so a privacy page that is not live yet fails that check, and the page is
published before the merge.

## A core-model refresh

When the cardvision toolkit publishes a better detector or recognizer, or a new runtime:

1. Build a release folder from the new models (`cardvision build-release`) and verify it. Measure
   it on a fresh held-out set before shipping; a release that was not measured says so in
   [docs/accuracy.md](docs/accuracy.md).
2. If the runtime changed, vendor the new commit with the toolkit's vendor tool (see "The runtime"
   in [docs/development.md](docs/development.md); the build copies none of OpenCV into the
   extension). Keep `onnxruntime-web` in `package.json` at the version
   `vendor/cardvision-browser/cardvision-vendor.json` names (`ort.version`). Run `npm run
   vendor-check` and `npm test`.
3. Update `release-legal/` (license, notice, provenance of the models). A release with new models
   can be published through the pointer like a card update (`publish-release --sessions`, after its
   held-out measurement), or bundled in a store release: one that needs a newer runtime ships bundled
   in a store release, and the pointer moves at least 14 days later, with `--min-version` raised to that version.
   Add a row to `cdn/RUNTIMES.json` with every store release.

## Accounts to transfer in a handoff

Each is separate from every other project's, so it can change hands whole:

- **Domain** (`duelsight.com`; the CDN host `cdn.duelsight.com` is `cdnBase` in
  `duelsight.config.json`).
- **Cloudflare account** (R2 bucket, custom domain, CORS policy; the settings file `config.json`
  lives there, so whoever owns it controls where images come from).
- **GitHub repository** (this code, issues, releases; `updateUrlPrefix` and `projectUrl` in the
  config point at it).
- **Hugging Face repositories** (the models and labels, when published).
- **Chrome Web Store listing** (in the publisher's account; a transfer may mean a new listing).
  The settings file's `update` field can point installed copies to a new listing or release page.
- **Firefox Add-ons listing** (addons.mozilla.org, in the owner's Mozilla account; add-on ID
  `duelsight@duelsight.com`, `firefoxAddonId` in `duelsight.config.json`). The ID is permanent:
  Firefox updates installed copies by it, so a build with another ID is a different add-on. In a
  transfer, add the new owner as an author of the listing, so it keeps its ID and its users.

Changing hands also means: a new extension key pair for unpacked installs (the old private key
goes with the old owner), `projectUrl` and `maintainerContactUrl` in the config, and the contact
in the store listing.

## Safe by default

If a complaint arrives, the settings file can turn pictures off at once (`namesOnly: true`),
drop the CDN source (`primary: null`) or stop naming the card details file (remove `details`;
installed copies then delete their copy) without an extension release; installed copies follow
within about an hour. See [cdn/SETTINGS.md](cdn/SETTINGS.md).
