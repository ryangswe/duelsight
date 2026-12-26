// SPDX-License-Identifier: Apache-2.0
// Capability probing and pointer resolution helpers for dual-tier WebGPU `releases[]` and
// remote zero-OpenCV spatial (`LazyRangeSpatialIndex`) stages.

import {
  rankPointers,
  selectPointerRaw,
  type LoadRequest,
  type ReleasePointer,
  type SpatialCheck,
  type SpatialField,
} from "../../vendor/cardvision-browser/remote-release.js";

export interface WebGpuNavigatorLike {
  gpu?: {
    requestAdapter?: () => Promise<unknown>;
  };
}

/** Probe whether this browser/device currently exposes a usable WebGPU adapter. Bounded by
 *  `timeoutMs` so a wedged GPU process never stalls extension startup; fails closed to `false`. */
export async function probeWebGpuAvailable(
  nav: WebGpuNavigatorLike | undefined = typeof navigator !== "undefined" ? (navigator as unknown as WebGpuNavigatorLike) : undefined,
  timeoutMs = 1500,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const gpu = nav?.gpu;
    const req = gpu?.requestAdapter;
    if (typeof req !== "function") return false;
    const adapter = await Promise.race([
      Promise.resolve().then(() => req.call(gpu)),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
    return adapter !== null && adapter !== undefined;
  } catch {
    return false;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Whether `settings` declares at least one eligible `requiresWebGpu: true` pointer for `running`. */
export function hasWebGpuPointer(settings: { release?: unknown; releases?: unknown }, running: string): boolean {
  return rankPointers(settings, running, { webGpuAvailable: true }).some((entry) => entry.pointer.requiresWebGpu === true);
}

/** Locate the exact raw pointer object from `settings` corresponding to `chosen` (handling
 *  dual-tier `releases[]` fallback cascades cleanly), else the top-ranked eligible raw pointer. */
export function rawPointerFor(
  settings: { release?: unknown; releases?: unknown },
  running: string,
  webGpuAvailable: boolean,
  chosen: Pick<ReleasePointer, "id" | "sha256"> | null,
): unknown {
  if (chosen !== null) {
    const ranked = rankPointers(settings, running, { webGpuAvailable });
    const match = ranked.find((r) => r.pointer.id === chosen.id && r.pointer.sha256 === chosen.sha256);
    if (match !== undefined) return match.raw;
  }
  return selectPointerRaw(settings, running, { webGpuAvailable });
}

/** Attach verified remote spatial stage fields (including worker-side `spatialSettingsSha256`
 *  pinning) to a load request when both the pointer and check succeeded. */
export function attachSpatialStage(request: LoadRequest, field: SpatialField, check: SpatialCheck): LoadRequest {
  if (!check.ok || field.kind !== "pointer") return request;
  return {
    ...request,
    spatialUrl: check.url,
    spatialSettingsSha256: field.spatial.sha256,
    spatialIndexSha256: check.indexSha256,
    spatialLazy: true,
  };
}
