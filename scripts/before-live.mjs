// SPDX-License-Identifier: Apache-2.0
// Whether every "before upload" address of a release file is live, with the bytes it pins if any.
//
//   node scripts/before-live.mjs store/releases/<version>.json
//
// extension-release.yml runs it just before it tags a merged version: a tag cannot be moved, so a
// release whose privacy page is not live yet (or serves other bytes) stops here, with nothing
// written. Publish the page, then re-run that workflow: it releases the version. Exit 1 names each
// address that is not live; exit 0 when all are (or there are none).

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** How long one address may take to answer. */
export const FETCH_TIMEOUT_MS = 15_000;

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** The problems with a release file's `before` list: one line per address that is not live. */
export async function beforeProblems(release, fetchImpl = fetch) {
  const before = release.before ?? [];
  if (!Array.isArray(before)) return ["before: not a list"];
  const problems = [];
  for (const entry of before) {
    const { url, sha256: want } = entry ?? {};
    // As the toolkit's store check: an https address, and a sha256 only when the entry pins one
    // (an entry without one needs an answer, any bytes).
    if (typeof url !== "string" || !url.startsWith("https://") || (want !== undefined && (typeof want !== "string" || !/^[0-9a-f]{64}$/.test(want)))) {
      problems.push(`before: an entry without an https url, or with a malformed sha256: ${JSON.stringify(entry)}`);
      continue;
    }
    try {
      const res = await fetchImpl(url, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      if (!res.ok) {
        problems.push(`${url}: HTTP ${res.status}`);
        continue;
      }
      const got = sha256(Buffer.from(await res.arrayBuffer()));
      if (want !== undefined && got !== want) problems.push(`${url}: sha256 ${got.slice(0, 16)}… is not ${want.slice(0, 16)}…`);
    } catch (error) {
      problems.push(`${url}: unreachable (${String(error)})`);
    }
  }
  return problems;
}

async function main() {
  const path = process.argv[2];
  if (!path) {
    console.error("usage: node scripts/before-live.mjs store/releases/<version>.json");
    process.exit(2);
  }
  const problems = await beforeProblems(JSON.parse(readFileSync(path, "utf-8")));
  if (problems.length) {
    console.error(`Not tagging: ${problems.length} "before upload" address(es) of ${path} not live yet.`);
    for (const p of problems) console.error(`- ${p}`);
    console.error("Publish it, then re-run this workflow; nothing was written.");
    process.exit(1);
  }
  console.log(`Every "before upload" address of ${path} is live.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
