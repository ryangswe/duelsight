// SPDX-License-Identifier: Apache-2.0
// scripts/before-live.mjs: a merged version is tagged only when its "before upload" addresses are live.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

// @ts-expect-error: a plain .mjs script, no type declarations
import { beforeProblems } from "../scripts/before-live.mjs";

const PAGE = Buffer.from("<html>privacy</html>");
const HASH = createHash("sha256").update(PAGE).digest("hex");
const URL_ = "https://cdn.example/privacy.html";

const serving = (body: Buffer, status = 200) => async () => new Response(new Uint8Array(body), { status });

describe("beforeProblems", () => {
  it("passes when every address serves the pinned bytes, and when there are none", async () => {
    expect(await beforeProblems({ before: [{ url: URL_, sha256: HASH }] }, serving(PAGE))).toEqual([]);
    expect(await beforeProblems({ before: [] }, serving(PAGE))).toEqual([]);
    expect(await beforeProblems({}, serving(PAGE))).toEqual([]);
  });

  it("names an address that serves other bytes (the old page), an error, or does not answer", async () => {
    const old = await beforeProblems({ before: [{ url: URL_, sha256: HASH }] }, serving(Buffer.from("old")));
    expect(old).toHaveLength(1);
    expect(old[0]).toContain(`${URL_}: sha256`);
    expect(await beforeProblems({ before: [{ url: URL_, sha256: HASH }] }, serving(PAGE, 404))).toEqual([`${URL_}: HTTP 404`]);
    const down = await beforeProblems({ before: [{ url: URL_, sha256: HASH }] }, async () => Promise.reject(new TypeError("fetch failed")));
    expect(down[0]).toContain("unreachable");
  });

  it("needs an answer alone from an entry that pins no sha256, as the toolkit's store check", async () => {
    expect(await beforeProblems({ before: [{ url: URL_ }] }, serving(Buffer.from("any")))).toEqual([]);
    expect(await beforeProblems({ before: [{ url: URL_ }] }, serving(PAGE, 503))).toEqual([`${URL_}: HTTP 503`]);
  });

  it("refuses an entry without an https address, or with a malformed sha256", async () => {
    const got = await beforeProblems({ before: [{ url: "http://cdn.example/x", sha256: HASH }, { url: URL_, sha256: "abc" }] }, serving(PAGE));
    expect(got).toHaveLength(2);
  });
});
