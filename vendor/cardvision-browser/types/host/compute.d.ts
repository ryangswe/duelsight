import { type ComputeFrame, type ComputeFrameEnv, type ComputeFrameWindow } from "../compute-frame.js";
import type { LoadRequest } from "../remote/choose.js";
import type { ReleaseInEffect, WorkerLike } from "../worker-session.js";
import type { ProductConfig } from "./config.js";
import type { KeyValueStorage } from "./settings-core.js";
export type { ComputeFrame, LoadRequest, ReleaseInEffect, WorkerLike };
export interface HostComputeEnv {
    config: ProductConfig;
    /** The host works out `framed` (`parent !== win`) and `parentOrigin` (`location.ancestorOrigins?.[0]`,
     *  with "null" or none meaning none) itself. No parent: start is refused.
     *  No fallback to document.referrer or parent.location. */
    win: ComputeFrameWindow & {
        parent: unknown;
        location: {
            ancestorOrigins?: ArrayLike<string>;
        };
    };
    storage: Pick<KeyValueStorage, "get">;
    createWorker(): WorkerLike;
    /** Called once, after the origin check passes; never for a page that gives null. */
    loadRequest: () => LoadRequest | Promise<LoadRequest>;
    release?: Pick<ComputeFrameEnv, "chooseRelease" | "recordSkip" | "recordFailure" | "onRemoteReady" | "onDecision" | "onGeometricStatus" | "onSpatialStatus">;
    /** Read-only observers. `onShown` is called synchronously, before each shown card is posted, and
     *  receives the card that will be posted: it must not modify it. */
    observe?: Pick<ComputeFrameEnv, "onShown" | "onAnalysis">;
    now?: () => number;
    /** Development builds only (config.dev): a shorter idle unload. Refused otherwise. */
    devIdleUnloadMs?: number;
}
export interface HostCompute {
    readonly frame: ComputeFrame;
    stop(): void;
}
/** Null when the page is not framed by an allowed origin. Owns the driver tick and pagehide. */
export declare function startHostCompute(env: HostComputeEnv): Promise<HostCompute | null>;
export declare const STANDARD_PRESET: Readonly<{
    mode: "pointer";
    rotatedOutlines: true;
    measuredPacing: true;
    idleUnloadMs: 600_000;
}>;
/** What `capabilities.geometricStage: true` adds to the preset: exactly these two, nothing else. */
export declare const GEOMETRIC_OPTIONS: Readonly<{
    geometricScope: "focus";
    geometricLoad: "pointer";
}>;
/** What `capabilities.spatialStage: true` adds to the preset: lazy load on earliest pointer. */
export declare const SPATIAL_OPTIONS: Readonly<{
    spatialLoad: "pointer";
}>;
/** What `capabilities.focusOnly: true` adds to the preset: pointer-only recognition + Tile-MAD skip + no tracker. */
export declare const FOCUS_ONLY_OPTIONS: Readonly<{
    focusOnly: true;
    tracks: false;
    tileMadThreshold: 4;
}>;
