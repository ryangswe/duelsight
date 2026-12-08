// SPDX-License-Identifier: Apache-2.0
// src/tooltip/start.ts: what the tooltip frame reads before it is ready never keeps it from starting.
import { describe, expect, it } from "vitest";

import type { Settings } from "../src/settings/schema.js";
import { readStartInputs } from "../src/tooltip/start.js";

const STORED = { namesOnly: true, primary: null, fallbacks: [] } as unknown as Settings;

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
