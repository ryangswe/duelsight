// SPDX-License-Identifier: Apache-2.0
// src/tooltip/start.ts: what the tooltip frame reads before it is ready never keeps it from starting.
import { describe, expect, it } from "vitest";

import type { Settings } from "../src/settings/schema.js";
import { followSettings, readStartInputs } from "../src/tooltip/start.js";

const STORED = { namesOnly: true, primary: null, fallbacks: [] } as unknown as Settings;
const NEWER = { namesOnly: false, primary: null, fallbacks: [] } as unknown as Settings;

describe("readStartInputs", () => {
  it("gives the card table and the stored settings", async () => {
    const got = await readStartInputs({ cards: async () => ({ "1": "One" }), settings: async () => ({ settings: STORED }) });
    expect(got).toEqual({ cards: { "1": "One" }, settings: STORED });
  });

  it("starts with no card table when it cannot be read, and no settings (names alone) when storage cannot be", async () => {
    const got = await readStartInputs({
      cards: async () => Promise.reject(new TypeError("Failed to fetch")),
      settings: async () => Promise.reject(new Error("storage unavailable")),
    });
    // Never the built-in settings: the stored ones may have switched pictures off (namesOnly).
    expect(got).toEqual({ cards: null, settings: null });
  });
});

/** A read the test settles by hand. */
function deferred(): { promise: Promise<{ settings: Settings }>; resolve(s: Settings): void; reject(e: unknown): void } {
  let resolve!: (s: Settings) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<{ settings: Settings }>((res, rej) => {
    resolve = (s) => res({ settings: s });
    reject = rej;
  });
  return { promise, resolve, reject };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("followSettings", () => {
  it("with no settings, reads again for the next card shown and applies what it reads", async () => {
    const applied: Settings[] = [];
    const reads = [deferred()];
    const follower = followSettings(() => reads[reads.length - 1]!.promise, (s) => applied.push(s), null);
    follower.rereadIfMissing();
    reads[0]!.resolve(STORED);
    await flush();
    expect(follower.now).toBe(STORED);
    expect(applied).toEqual([STORED]);
  });

  it("starts no second read for the next card while one is under way, and none once it has settings", async () => {
    let calls = 0;
    const read = deferred();
    const follower = followSettings(() => (calls++, read.promise), () => undefined, null);
    follower.rereadIfMissing();
    follower.rereadIfMissing();
    expect(calls).toBe(1);
    read.resolve(STORED);
    await flush();
    follower.rereadIfMissing();
    expect(calls).toBe(1);
  });

  it("after a failed read, the next card reads again; the settings stay null meanwhile", async () => {
    const reads = [deferred(), deferred()];
    let i = 0;
    const follower = followSettings(() => reads[i++]!.promise, () => undefined, null);
    follower.rereadIfMissing();
    reads[0]!.reject(new Error("storage unavailable"));
    await flush();
    expect(follower.now).toBeNull();
    follower.rereadIfMissing();
    expect(i).toBe(2);
  });

  it("applies only the latest read: a slow older read never replaces a newer one", async () => {
    const applied: Settings[] = [];
    const reads = [deferred(), deferred()];
    let i = 0;
    const follower = followSettings(() => reads[i++]!.promise, (s) => applied.push(s), STORED);
    follower.reread();
    follower.reread();
    reads[1]!.resolve(NEWER);
    await flush();
    reads[0]!.resolve(STORED);
    await flush();
    expect(follower.now).toBe(NEWER);
    expect(applied).toEqual([NEWER]);
  });

  it("applies an older read when the newer one fails", async () => {
    const applied: Settings[] = [];
    const reads = [deferred(), deferred()];
    let i = 0;
    const follower = followSettings(() => reads[i++]!.promise, (s) => applied.push(s), STORED);
    follower.reread();
    follower.reread();
    reads[0]!.resolve(NEWER);
    await flush();
    reads[1]!.reject(new Error("storage unavailable"));
    await flush();
    expect(follower.now).toBe(NEWER);
    expect(applied).toEqual([NEWER]);
  });

  it("keeps the settings in effect when a re-read fails", async () => {
    const applied: Settings[] = [];
    const follower = followSettings(async () => Promise.reject(new Error("storage unavailable")), (s) => applied.push(s), STORED);
    follower.reread();
    await flush();
    expect(follower.now).toBe(STORED);
    expect(applied).toEqual([]);
  });
});
