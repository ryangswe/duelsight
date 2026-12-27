import { type GeometricStage, GeometricWatchdog } from "./geometric/stage.js";
import { type LoadedRelease, type LoadOptions } from "./load.js";
import { type WorkerReply, type WorkerRequest } from "./messages.js";
import type { SpatialStage } from "./spatial/stage.js";
/** The pixels of a frame, as the pipeline takes them. */
export interface FramePixels {
    data: Uint8ClampedArray;
    width: number;
    height: number;
}
/** A WebGPU device, as far as the worker uses it: to learn of its loss. */
export interface VoteDevice {
    readonly lost: Promise<{
        reason: string;
        message: string;
    }>;
}
export interface WorkerHostDeps<D extends VoteDevice = GPUDevice> {
    post(reply: WorkerReply): void;
    loadRelease(url: string, options: LoadOptions): Promise<LoadedRelease>;
    /** The folder of ONNX Runtime's `.wasm` files (or explicit `{ mjs, wasm }` URL map) when the request does not say. */
    wasmPaths: string | {
        mjs?: string;
        wasm?: string;
    };
    /** A WebGPU device for the vote, or null when this browser has none. */
    voteDevice(): Promise<D | null>;
    /** Open the stage on `device`. The stage owns the device: disposing of it frees both. */
    openStage(loaded: LoadedRelease, settingsUrl: string, device: D, manifestSha256: string | undefined): Promise<{
        stage: GeometricStage;
        bytes: number;
        note: string | null;
    }>;
    /** Open the zero-OpenCV spatial stage (`spatial.bin` or `spatial.json`). Optional for tests that
     *  never ask for a spatial stage. Requires no WebGPU device and no OpenCV.js. */
    openSpatial?(loaded: LoadedRelease, spatialUrl: string, opts: {
        settingsSha256?: string;
        indexSha256?: string;
        lazy?: boolean;
        files?: Record<string, Blob>;
    }): Promise<{
        stage: SpatialStage;
        bytes: number;
        mode: "range" | "eager";
    }>;
    /** Free a device the stage never took (its load failed). */
    releaseDevice(device: D): void;
    /** The frame's pixels, or null when they cannot be read. */
    readBitmap(bitmap: ImageBitmap): FramePixels | null;
    now?: () => number;
    watchdog?: GeometricWatchdog;
    /** Watchdog for the spatial stage (default: 200 ms on 2 consecutive frames). */
    spatialWatchdog?: GeometricWatchdog;
    /** The tilted retry's watchdog; by default one over the release's `budgetMs`. */
    tiltedWatchdog?: GeometricWatchdog;
}
/** The request handler of one worker. */
export declare function createWorkerHost<D extends VoteDevice>(deps: WorkerHostDeps<D>): {
    handle(request: WorkerRequest): Promise<void>;
};
