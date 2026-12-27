// SPDX-License-Identifier: Apache-2.0
// Dual-tier WebGPU `releases[]` selection, WebGPU capability probing, and remote zero-OpenCV
// spatial stage resolution for DuelSight on cardvision-browser 0.20.0.

import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import {
  checkRemoteSpatial,
  chosenBeforeFetch,
  clearRuntimeFailure,
  parseSpatialPointer,
  rankPointers,
  readSkips,
  recordRuntimeFailure,
  spatialFallbackRequest,
  type SkipStorage,
} from "../vendor/cardvision-browser/remote-release.js";
import { attachSpatialStage, hasWebGpuPointer, probeWebGpuAvailable, rawPointerFor } from "../src/compute/remote-stages.js";
import { productConfig } from "../src/shared/product.js";
import { validateSettings } from "../src/settings/schema.js";

const sha = (body: string) => createHash("sha256").update(body).digest("hex");

describe("DuelSight v0.20.0 dual-tier WebGPU & lazy Range spatial readiness", () => {
  it("keeps geometricStage off and enables zero-OpenCV spatialStage and focusOnly", () => {
    expect(productConfig(false).capabilities).toEqual({ geometricStage: false, spatialStage: true, focusOnly: true });
  });

  it("probes WebGPU safely (including timeout and throwing getters) and checks hasWebGpuPointer", async () => {
    expect(await probeWebGpuAvailable(undefined)).toBe(false);
    expect(await probeWebGpuAvailable({ gpu: { requestAdapter: async () => null } })).toBe(false);
    expect(await probeWebGpuAvailable({ gpu: { requestAdapter: async () => ({}) } })).toBe(true);
    expect(await probeWebGpuAvailable({ gpu: { requestAdapter: () => new Promise(() => undefined) } }, 20)).toBe(false);
    const throwingNav = Object.defineProperty({}, "gpu", {
      get() {
        throw new Error("blocked");
      },
    });
    expect(await probeWebGpuAvailable(throwingNav as never)).toBe(false);
    expect(await probeWebGpuAvailable({ gpu: { requestAdapter: () => { throw new Error("sync"); } } })).toBe(false);
    expect(await probeWebGpuAvailable({ gpu: { requestAdapter: () => Promise.reject(new Error("async")) } })).toBe(false);

    const gpuPtr = {
      id: "1111222233334444",
      path: "vision/releases/1111222233334444/release.json",
      sha256: "1".repeat(64),
      minimumExtensionVersion: "0.10.0",
      requiresWebGpu: true,
    };
    expect(hasWebGpuPointer({ release: null }, "0.10.0")).toBe(false);
    expect(hasWebGpuPointer({ release: gpuPtr }, "0.9.2")).toBe(false);
    expect(hasWebGpuPointer({ release: gpuPtr }, "0.10.0")).toBe(true);
    expect(hasWebGpuPointer({ releases: [gpuPtr] }, "0.10.1")).toBe(true);
  });

  it("ranks requiresWebGpu Tier-1 ahead of WASM Tier-2, resolves cascaded pointers, and verifies remote spatial.json", async () => {
    const spBody = JSON.stringify({ index: { path: "/vision/releases/1111222233334444/spatial.bin" } });
    const tier1 = {
      id: "1111222233334444",
      path: "vision/releases/1111222233334444/release.json",
      sha256: "1".repeat(64),
      minimumExtensionVersion: "0.10.0",
      requiresWebGpu: true,
      spatial: { path: "vision/releases/1111222233334444/spatial.json", sha256: sha(spBody), indexSha256: "e".repeat(64) },
    };
    const tier2 = {
      id: "5555666677778888",
      path: "vision/releases/5555666677778888/release.json",
      sha256: "2".repeat(64),
      minimumExtensionVersion: "0.10.1",
      spatial: { path: "vision/releases/5555666677778888/spatial.json", sha256: "c".repeat(64), indexSha256: "d".repeat(64) },
    };
    const settings = { releases: [tier2, tier1] };

    expect(rankPointers(settings, "0.10.1", { webGpuAvailable: true }).map((r) => r.pointer.id)).toEqual([tier1.id, tier2.id]);
    expect(rankPointers(settings, "0.10.1", { webGpuAvailable: false }).map((r) => r.pointer.id)).toEqual([tier2.id]);
    expect(rawPointerFor(settings, "0.10.1", true, { id: tier2.id, sha256: tier2.sha256 })).toBe(tier2);
    expect(rawPointerFor(settings, "0.10.1", true, null)).toBe(tier1);

    const field = parseSpatialPointer(tier1);
    const deps = {
      fetch: (async () => new Response(spBody, { status: 200 })) as unknown as typeof fetch,
      sha256Hex: async (b: ArrayBuffer) => createHash("sha256").update(Buffer.from(b)).digest("hex"),
      settingsUrl: "https://cdn.duelsight.com/config.json",
    };
    const spCheck = await checkRemoteSpatial(field, true, deps);
    expect(spCheck).toEqual({
      ok: true,
      url: "https://cdn.duelsight.com/vision/releases/1111222233334444/spatial.json",
      indexSha256: "e".repeat(64),
    });
    expect(await checkRemoteSpatial(field, false, deps)).toEqual({ ok: false, reason: "spatial-setting" });

    const baseReq = { kind: "load" as const, releaseUrl: "https://cdn.duelsight.com/vision/releases/1111222233334444/release.json" };
    expect(attachSpatialStage(baseReq, field, spCheck)).toEqual({
      ...baseReq,
      spatialUrl: "https://cdn.duelsight.com/vision/releases/1111222233334444/spatial.json",
      spatialSettingsSha256: sha(spBody),
      spatialIndexSha256: "e".repeat(64),
      spatialLazy: true,
    });
    expect(attachSpatialStage(baseReq, field, { ok: false, reason: "spatial-setting" })).toBe(baseReq);

    expect(chosenBeforeFetch("webgpu-required")).toBe(true);

    const bundled = {
      kind: "load" as const,
      releaseUrl: "chrome-extension://x/release/release.json",
      spatialUrl: "chrome-extension://x/data/spatial.json",
      spatialSettingsSha256: "a".repeat(64),
      spatialIndexSha256: "d".repeat(64),
      spatialLazy: true,
    };
    expect(spatialFallbackRequest(bundled, parseSpatialPointer(tier2))).toBe(bundled);
    const stripped = spatialFallbackRequest(bundled, field);
    expect(stripped).not.toHaveProperty("spatialUrl");
    expect(stripped).not.toHaveProperty("spatialSettingsSha256");
    expect(stripped).not.toHaveProperty("spatialIndexSha256");
  });

  it("tracks consecutive post-preparing runtime refusals and clears on remote ready", async () => {
    const bag = new Map<string, unknown>();
    const storage: SkipStorage = {
      get: async (keys) => {
        const out: Record<string, unknown> = {};
        for (const k of Array.isArray(keys) ? keys : [keys]) {
          if (bag.has(k)) out[k] = bag.get(k);
        }
        return out;
      },
      set: async (items) => {
        for (const [k, v] of Object.entries(items)) bag.set(k, v);
      },
      remove: async (keys) => {
        for (const k of Array.isArray(keys) ? keys : [keys]) bag.delete(k);
      },
    };
    const gpuPtr = {
      id: "1111222233334444",
      path: "vision/releases/1111222233334444/release.json",
      sha256: "1".repeat(64),
      minimumExtensionVersion: "0.10.0",
      maximumExtensionVersion: null,
      requiresWebGpu: true,
    };

    expect(await recordRuntimeFailure(storage, gpuPtr, "GPUDevice lost")).toEqual({ count: 1, skipped: false });
    await clearRuntimeFailure(storage, gpuPtr);
    expect(await recordRuntimeFailure(storage, gpuPtr, "GPUDevice lost")).toEqual({ count: 1, skipped: false });
    expect(await recordRuntimeFailure(storage, gpuPtr, "GPUDevice lost")).toEqual({ count: 2, skipped: true });
    const skips = await readSkips(storage, Date.now());
    expect(skips.some((s) => s.id === gpuPtr.id && s.sha256 === gpuPtr.sha256)).toBe(true);
  });

  it("validates optional spatial kill switch in settings schema", () => {
    const base = {
      schemaVersion: 1,
      updatedAt: "2026-12-25T00:00:00Z",
      namesOnly: false,
      primary: null,
      fallbacks: [],
    };
    expect(validateSettings(base, []).settings?.spatial).toBeUndefined();
    expect(validateSettings({ ...base, spatial: null }, []).settings?.spatial).toBeUndefined();
    expect(validateSettings({ ...base, spatial: false }, []).settings?.spatial).toBe(false);
    expect(validateSettings({ ...base, spatial: true }, []).settings?.spatial).toBe(true);
    const bad = validateSettings({ ...base, spatial: "nope" }, []);
    expect(bad.settings?.spatial).toBeUndefined();
    expect(bad.problems.some((p) => p.startsWith("spatial: ignored"))).toBe(true);
  });
});
