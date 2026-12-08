// SPDX-License-Identifier: Apache-2.0
// src/tooltip/start.ts: what the tooltip frame reads before it is ready never keeps it from starting.
import { describe, expect, it } from "vitest";

import type { Settings } from "../src/settings/schema.js";
import { readStartInputs } from "../src/tooltip/start.js";

const BUILT_IN = { namesOnly: false, primary: null, fallbacks: [] } as unknown as Settings;
const STORED = { namesOnly: true, primary: null, fallbacks: [] } as unknown as Settings;

describe("readStartInputs", () => {
  it("gives the card table and the stored settings", async () => {
    const got = await readStartInputs({ cards: async () => ({ "1": "One" }), settings: async () => ({ settings: STORED }), defaults: () => BUILT_IN });
    expect(got).toEqual({ cards: { "1": "One" }, settings: STORED });
  });

  it("starts with no card table when it cannot be read, and the built-in settings when storage cannot be", async () => {
    const got = await readStartInputs({
      cards: async () => Promise.reject(new TypeError("Failed to fetch")),
      settings: async () => Promise.reject(new Error("storage unavailable")),
      defaults: () => BUILT_IN,
    });
    expect(got).toEqual({ cards: null, settings: BUILT_IN });
  });
});
