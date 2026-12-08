// SPDX-License-Identifier: Apache-2.0
// scripts/fetch-release.mjs: each try at the release zip has a deadline, so a stalled download
// cannot hold a release job.
import { afterEach, describe, expect, it, vi } from "vitest";

// @ts-expect-error plain JavaScript build scripts
import { download, DOWNLOAD_TIMEOUT_MS } from "../scripts/fetch-release.mjs";

describe("fetch-release's download", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives each try a deadline", async () => {
    const calls: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      calls.push(init);
      return new Response("zip bytes");
    });
    expect((await download("https://example.org/release.zip")).toString()).toBe("zip bytes");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.signal).toBeInstanceOf(AbortSignal);
    expect(DOWNLOAD_TIMEOUT_MS).toBeLessThanOrEqual(300_000);
  });

  it("stops after three tries that time out, naming the error", async () => {
    vi.useFakeTimers();
    try {
      let tries = 0;
      vi.stubGlobal("fetch", async () => {
        tries += 1;
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      });
      const result = download("https://example.org/release.zip").catch((error: Error) => error);
      await vi.runAllTimersAsync();
      expect(((await result) as Error).message).toMatch(/release\.zip: The operation was aborted due to timeout/);
      expect(tries).toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });
});
