import type { ComputeFrameEnv } from "../compute-frame.js";
import { hoverAt } from "../hover-at.js";
import type { LoadRequest } from "../remote/choose.js";
import { type ReleaseInEffect, type WorkerLike } from "../worker-session.js";
import type { ProductConfig } from "./config.js";
import { type PushComputeRuntime, type PushComputeWindow } from "./push-port.js";
export interface PushHostComputeEnv {
    config: ProductConfig;
    /** Compute iframe window (does not read `location.ancestorOrigins`). */
    win: PushComputeWindow;
    /** Extension runtime messaging hook for the out-of-band bind nonce. */
    runtime: PushComputeRuntime;
    createWorker(): WorkerLike;
    /** Called once, after an allowed parent origin authenticates via the nonce handshake. */
    loadRequest: () => LoadRequest | Promise<LoadRequest>;
    release?: Pick<ComputeFrameEnv, "chooseRelease" | "recordSkip" | "recordFailure" | "onRemoteReady" | "onDecision" | "onGeometricStatus" | "onSpatialStatus">;
    /** Read-only observers (`onShown` fires synchronously before posting each answer). */
    observe?: Pick<ComputeFrameEnv, "onShown" | "onAnalysis">;
    /** Replaceable for tests; `hoverAt` by default. */
    hoverAt?: typeof hoverAt;
}
export interface PushHostCompute {
    readonly bound: boolean;
    readonly parentOrigin: string | null;
    readonly release: ReleaseInEffect;
    stop(): void;
}
/**
 * Start the Push Host v2 compute realm inside the hidden extension iframe.
 * Waits for a nonce-authenticated private `MessagePort` from an allowed parent origin, loads the
 * release (with optional remote selection & fallback), and serves push worker requests.
 */
export declare function startPushHostCompute(env: PushHostComputeEnv): PushHostCompute;
