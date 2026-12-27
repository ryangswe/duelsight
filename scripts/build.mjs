// SPDX-License-Identifier: Apache-2.0
// Build the unpacked extension into dist/ (not kept in the repository).
//
//   npm run build -- --release <release folder> [--dev [--idle-unload-ms N]] [--store] [--target chrome|firefox] [--out dist]
//
// --release       A release folder as `cardvision build-release` writes it: release.json and the
//                 files it pins. It is checked with the runtime's own verification (every file
//                 against its SHA-256 and size, the components against each other, the ONNX
//                 Runtime version) and copied into dist/release/. It is never committed.
// --dev           A development build: also runs on the local test page (http://127.0.0.1, http://localhost).
// --idle-unload-ms  Dev builds only: free the model after N ms with nobody hovering, instead of
//                 10 minutes (the shared hover host's standard preset), to check the unload.
// --store         A Chrome Web Store build: the manifest has no `key` (the store assigns the ID).
//                 Other builds carry the public key that fixes the ID of unpacked installs.
// --target        chrome (the default; also Edge and Brave) or firefox: the same bundles with
//                 Firefox's manifest (scripts/manifest.mjs firefoxManifest: no key, the add-on ID).
//                 A Firefox release build is the addons.mozilla.org upload; --store is Chrome's.
//
// Everything that makes this build DuelSight (names, sites, hosts, settings address, the
// printed-number rule, links, the zip name) comes from the config, which is
// checked first (scripts/fork-config.mjs); the code reads the same file (src/config.ts), which
// the bundles get as checked here, without its `$comment`.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { build } from "esbuild";

import { buildManifest, firefoxManifest } from "./manifest.mjs";
import { buildCardTable } from "../vendor/cardvision-browser/remote-release.js";
import { CONFIG_PATH, ICON_SIZES, loadForkConfig } from "./fork-config.mjs";
import { LEGAL_FILES, releaseLegalProblem } from "./release-legal.mjs";
import { describeOversized, oversizedTextFiles, TEXT_FILE_LIMIT } from "./package-size.mjs";
import { realmCheck } from "./realm.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { values } = parseArgs({
  options: {
    release: { type: "string" },
    dev: { type: "boolean", default: false },
    store: { type: "boolean", default: false },
    target: { type: "string", default: "chrome" },
    out: { type: "string", default: "dist" },
    "idle-unload-ms": { type: "string" },
  },
});
if (!values.release) {
  console.error("usage: npm run build -- --release <release folder> [--dev] [--store]");
  process.exit(2);
}
if (values.dev && values.store) {
  console.error("--dev and --store do not go together");
  process.exit(2);
}
// A dev build may shorten the idle time before the model is freed, to check the unload.
const idleUnloadMs = values["idle-unload-ms"] === undefined ? null : Number(values["idle-unload-ms"]);
if (idleUnloadMs !== null && (!values.dev || !(Number.isInteger(idleUnloadMs) && idleUnloadMs > 0))) {
  console.error("--idle-unload-ms is a whole number of ms above 0, for a --dev build only");
  process.exit(2);
}
if (values.target !== "chrome" && values.target !== "firefox") {
  console.error(`--target is chrome or firefox (got "${values.target}")`);
  process.exit(2);
}
const firefox = values.target === "firefox";
if (firefox && values.store) {
  console.error("--store is the Chrome Web Store build; a Firefox build is already the one addons.mozilla.org takes");
  process.exit(2);
}
let config;
try {
  config = loadForkConfig();
} catch (e) {
  console.error(`the config is not usable: ${e.message}`);
  process.exit(1);
}
const releaseDir = resolve(values.release);
// The models' license, notice and provenance ship beside them (checked once the release is read).
const legalDir = join(root, "release-legal");
const out = resolve(root, values.out);
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));
const vendorDir = join(root, "vendor", "cardvision-browser");
// The toolkit's vendor manifest: the commit, and the ONNX Runtime version and files the worker loads.
const vendor = JSON.parse(readFileSync(join(vendorDir, "cardvision-vendor.json"), "utf-8"));

// ------------------------------------------------------------------ 1. the release, verified
const { loadReleaseData } = await import(pathToFileURL(join(vendorDir, "cardvision.js")).href);
const fileFetch = async (url) => {
  const path = fileURLToPath(url);
  if (!existsSync(path)) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
  const bytes = readFileSync(path);
  return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
};
const digestSha256Hex = async (bytes) => createHash("sha256").update(Buffer.from(bytes)).digest("hex");
const releaseUrl = pathToFileURL(join(releaseDir, "release.json")).href;
const checked = await loadReleaseData(releaseUrl, { fetchFn: fileFetch, digestSha256Hex }, { ortWeb: vendor.ort.version });
if (!checked.ok) {
  console.error(`the release in ${releaseDir} did not pass the runtime's verification: ${checked.reason}`);
  process.exit(1);
}
const release = checked.data.release;
// A build fails without release-legal/, or when its NOTICE does not name this release.
const legalFiles = Object.fromEntries(
  LEGAL_FILES.filter((name) => existsSync(join(legalDir, name))).map((name) => [name, readFileSync(join(legalDir, name), "utf-8")]),
);
const legalProblem = releaseLegalProblem(release.id, legalFiles);
if (legalProblem) {
  console.error(legalProblem);
  process.exit(1);
}

// ------------------------------------------------------------------ 2. ONNX Runtime's files
const ortPkgDir = join(dirname(createRequire(import.meta.url).resolve("onnxruntime-web")), "..");
const ortVersion = JSON.parse(readFileSync(join(ortPkgDir, "package.json"), "utf-8")).version;
if (ortVersion !== vendor.ort.version) {
  console.error(`onnxruntime-web ${ortVersion} is installed; the vendored runtime is built on ${vendor.ort.version}. Run npm ci.`);
  process.exit(1);
}

// ------------------------------------------------------------------ 3. bundle
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "runtime"), { recursive: true });
mkdirSync(join(out, "release"), { recursive: true });
mkdirSync(join(out, "data"), { recursive: true });
/** src/config.ts imports duelsight.config.json: give it the checked config, minus `$comment`. */
const configPlugin = {
  name: "fork-config",
  setup(b) {
    b.onLoad({ filter: /duelsight\.config\.json$/ }, (args) => {
      // Only the checked config may reach the bundles: another file of that name is an error,
      // not a silent fallback to its unchecked contents.
      if (resolve(args.path) !== resolve(CONFIG_PATH)) throw new Error(`${args.path}: not the checked config (${CONFIG_PATH})`);
      const { $comment: _, ...rest } = config;
      return { contents: JSON.stringify(rest), loader: "json" };
    });
  },
};

const shared = {
  bundle: true,
  platform: "browser",
  target: "es2022",
  minify: !values.dev,
  sourcemap: false,
  logLevel: "warning",
  legalComments: "linked",
  define: { __DEV__: values.dev ? "true" : "false", __TARGET__: JSON.stringify(values.target), __IDLE_UNLOAD_MS__: JSON.stringify(idleUnloadMs) },
  plugins: [configPlugin],
};
await build({ ...shared, format: "iife", entryPoints: { content: join(root, "src/content/index.ts") }, outdir: out });
await build({
  ...shared,
  format: "esm",
  entryPoints: {
    background: join(root, "src/background/index.ts"),
    compute: join(root, "src/compute/compute.ts"),
    tooltip: join(root, "src/tooltip/tooltip.ts"),
    popup: join(root, "src/popup/popup.ts"),
  },
  outdir: out,
});
// compute.js and content.js bundle the runtime's two-frame entries (compute-session.js,
// page-capture.js): the toolkit's own code, with no third-party code and no license comments of
// their own. The worker's are in runtime/worker.js.LEGAL.txt.
for (const name of ["compute.html", "tooltip.html", "tooltip.css", "popup.css"]) copyFileSync(join(root, "static", name), join(out, name));
// The popup carries the extension's name from the config.
const escapeHtml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
writeFileSync(join(out, "popup.html"), readFileSync(join(root, "static", "popup.html"), "utf-8").replaceAll("{{name}}", escapeHtml(config.name)));

// The runtime's worker, and the one pair of ONNX Runtime files it loads, from beside it. Chrome
// uses the JSPI WebGPU+WASM build (15 MiB, Chrome 137+); Firefox uses the companion WebAssembly-only
// build under vendor/cardvision-browser/wasm/ (13 MiB, Firefox 148+, no JSPI required). This build
// has no geometric stage: OpenCV.js (vendor/cardvision-browser/opencv*) is never copied.
const workerDir = firefox && vendor.options?.alsoWasm ? join(vendorDir, "wasm") : vendorDir;
const ortFiles = firefox && vendor.ortWasm ? vendor.ortWasm.files : vendor.ort.files;
for (const name of ["worker.js", "worker.js.LEGAL.txt"]) {
  copyFileSync(join(workerDir, name), join(out, "runtime", name));
}
for (const name of ortFiles) copyFileSync(join(ortPkgDir, "dist", name), join(out, "runtime", name));

// ------------------------------------------------------------------ 4. the release and card data
const pinned = [release.detector.path, release.recognizer.path, release.bank.path, release.identity.groups.path, release.catalog.path];
copyFileSync(join(releaseDir, "release.json"), join(out, "release", "release.json"));
for (const name of LEGAL_FILES) copyFileSync(join(legalDir, name), join(out, "release", name));
for (const path of pinned) {
  mkdirSync(dirname(join(out, "release", path)), { recursive: true });
  copyFileSync(join(releaseDir, path), join(out, "release", path));
}
const catalog = JSON.parse(readFileSync(join(releaseDir, release.catalog.path), "utf-8"));
const table = buildCardTable(catalog, { printed: config.printedNumber === "catalog" });
writeFileSync(join(out, "data", "cards.json"), JSON.stringify(table));

// ------------------------------------------------------------------ 5. manifest and notices
mkdirSync(join(out, "icons"), { recursive: true });
for (const size of ICON_SIZES) copyFileSync(join(root, config.icons, `icon-${size}.png`), join(out, "icons", `icon-${size}.png`));
const chromeManifest = buildManifest({ version: pkg.version, dev: values.dev, store: values.store, config });
let manifest = chromeManifest;
if (firefox) {
  try {
    manifest = firefoxManifest(chromeManifest, { dev: values.dev, config });
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
writeFileSync(join(out, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
copyFileSync(join(root, "LICENSE"), join(out, "LICENSE"));
copyFileSync(join(root, "NOTICE"), join(out, "NOTICE"));
copyFileSync(join(root, "THIRD_PARTY_LICENSES.txt"), join(out, "THIRD_PARTY_LICENSES.txt"));
copyFileSync(join(vendorDir, "LICENSE"), join(out, "runtime", "LICENSE"));
copyFileSync(join(vendorDir, "NOTICE"), join(out, "runtime", "NOTICE"));

// Every file is written: one copy of the toolkit's runtime per realm (scripts/realm.mjs).
const realm = realmCheck(out);
if (realm.status !== 0) {
  console.error(realm.output);
  process.exit(1);
}

let commit = "unknown";
try {
  commit = execFileSync("git", ["-C", root, "rev-parse", "--short", "HEAD"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
} catch {}
const kb = (p) => `${(statSync(join(out, p)).size / 1024).toFixed(0)} KB`;
const kind = firefox
  ? `(Firefox ${values.dev ? "dev " : ""}build, ${manifest.browser_specific_settings.gecko.id}) `
  : values.dev ? "(dev build) " : values.store ? "(Web Store build, no key) " : "(unpacked build, fixed ID) ";
console.log(`dist/ ${kind}${config.name} ${pkg.version} at ${commit}`);
console.log(`  release ${release.id} (${release.game}, ${release.bank.cardCount} cards in the bank), verified by the runtime`);
console.log(`  runtime cardvision ${vendor.toolkit.version} at ${vendor.toolkit.commit.slice(0, 7)}, onnxruntime-web ${ortVersion}`);
console.log(`  content.js ${kb("content.js")}, compute.js ${kb("compute.js")}, tooltip.js ${kb("tooltip.js")}, runtime/worker.js ${kb("runtime/worker.js")}`);
console.log(`  ${Object.keys(table).length} cards in data/cards.json (names from the release catalog)`);
console.log(`  ${realm.output}`);
// A dev build may hold them (a smoke on an unconverted release); `npm run package` refuses them.
const big = oversizedTextFiles(out);
if (big.length > 0) console.warn(`  warning: text files of ${TEXT_FILE_LIMIT / 1024 / 1024} MiB or more, which npm run package refuses: ${describeOversized(big)}`);
