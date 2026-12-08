// SPDX-License-Identifier: Apache-2.0
// Fetching the card details file and keeping it, so it is downloaded once (details.ts has its format).
//
//   - It is fetched from the address the settings file names (`details`: a path on the settings
//     file's own host, with the file's SHA-256), with no cookies and no referrer, only while the
//     details panel is on.
//   - It is kept in the extension's own Cache Storage (its origin, not the video site's), under
//     its address; a file whose bytes do not match the SHA-256 is never kept or used. Copies of
//     other addresses (an older file) are deleted just before a new one is kept.
//   - The copy is checked against the SHA-256 again on every read.
//   - A file that cannot be kept (Cache Storage full) is still used, and downloaded again next time.
//   - Without Cache Storage (it cannot be opened), nothing is downloaded: null, as for anything else
//     that fails, and the tooltip shows pictures alone.

import { type DetailsTable, parseDetailsFile } from "./details.js";

/** The Cache Storage cache the details file is kept in. */
export const DETAILS_CACHE = "duelsight-details-v1";

export interface DetailsDeps {
  caches: Pick<CacheStorage, "open">;
  fetch: typeof fetch;
  /** The SHA-256 of some bytes, as 64 lowercase hex digits. */
  sha256(bytes: ArrayBuffer): Promise<string>;
}

export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** How long the details file's download may take before it gives null (it is several MB). */
export const DETAILS_TIMEOUT_MS = 300_000;

/** The details file at `url` with SHA-256 `sha256`: from the cache, else fetched and kept. A file
 *  that downloads and matches its SHA-256 is used even when it cannot be kept (Cache Storage full):
 *  it is downloaded again at the next load. Null, with nothing downloaded, without Cache Storage. */
export async function loadDetails(url: string, sha256: string, deps: DetailsDeps): Promise<DetailsTable | null> {
  let cache: Cache;
  try {
    cache = await deps.caches.open(DETAILS_CACHE);
  } catch {
    // No Cache Storage (a private window, say): nothing is downloaded, so not once in each tab.
    return null;
  }
  let bytes: ArrayBuffer | null = null;
  try {
    const kept = await cache.match(url);
    if (kept) {
      const b = await kept.arrayBuffer();
      if ((await deps.sha256(b)) === sha256) bytes = b;
      else await cache.delete(url);
    }
  } catch {
    // A copy that cannot be read is downloaded again.
  }
  if (!bytes) {
    try {
      const response = await deps.fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-cache", signal: AbortSignal.timeout(DETAILS_TIMEOUT_MS) });
      if (!response.ok) return null;
      const b = await response.arrayBuffer();
      if ((await deps.sha256(b)) !== sha256) return null;
      bytes = b;
    } catch {
      return null;
    }
    try {
      // Older files' copies are deleted before this one is kept, which makes room in a full cache.
      for (const request of await cache.keys()) if (request.url !== url) await cache.delete(request);
      await cache.put(url, new Response(bytes, { headers: { "Content-Type": "application/json" } }));
    } catch {
      // Not kept: used this time, downloaded again at the next load.
    }
  }
  try {
    return parseDetailsFile(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}

/** Delete the kept copy: the settings file names no details file any more (the maintainer took
 *  it down), so none is kept on the viewer's computer either. */
export async function forgetDetails(caches: Pick<CacheStorage, "delete">): Promise<void> {
  try {
    await caches.delete(DETAILS_CACHE);
  } catch {
    // Nothing kept, or no Cache Storage: nothing to delete.
  }
}
