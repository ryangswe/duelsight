import type { Frame } from "./detector/detector.js";
import { type FrameEvidenceV1 } from "./frame-evidence.js";
import type { Cv } from "./geometric/features.js";
import { type GeometricStage, type StageIndex, type StageVoter } from "./geometric/stage.js";
import { SpatialStage } from "./spatial/stage.js";
import type { AnalyzeOptions, FrameAnalysis, Pipeline } from "./pipeline.js";
import type { ExecutionProvider } from "./providers.js";
import { type CatalogCard, type ReleaseDeps, type ReleaseDetector, type ReleaseEmbedder, type VisionRelease } from "./release.js";
/** Reusable compiled ONNX detector/recognizer sessions keyed by exact SHA-256, size, settings,
 *  and execution provider list. Lets multi-game pages swap banks without recompiling WebGPU graphs. */
export interface ModelSessionCache {
    detectors: Map<string, ReleaseDetector>;
    embedders: Map<string, ReleaseEmbedder>;
}
/** Create an empty model session cache for a warm worker or multi-game page. */
export declare function createModelSessionCache(): ModelSessionCache;
/** A release could not be loaded. `reason` says why; nothing was loaded. */
export declare class ReleaseError extends Error {
    readonly reason: string;
    constructor(reason: string);
}
export interface LoadOptions {
    /** URL of the folder that holds ONNX Runtime's `.wasm` files, or an explicit `{ mjs, wasm }`
     *  URL map (letting hosts with per-file size caps serve the `.mjs` glue same-origin and load
     *  the `.wasm` binary from object storage / R2). Leave out under Node. */
    wasmPaths?: string | {
        mjs?: string;
        wasm?: string;
    };
    /** The execution providers to try, in order, in place of the release's own list. */
    providers?: readonly ExecutionProvider[];
    /** How bytes are fetched and hashed, in place of `fetch` and the Web Crypto API. */
    deps?: Partial<ReleaseDeps>;
    /** The release's files, by path relative to the release document's folder, in place of a
     *  server: `releaseUrl` is then the document's path among them (`release.json`), and nothing is
     *  fetched (`filesFetch`). Each file is checked against the size and SHA-256 the document pins,
     *  as a fetched one is. */
    files?: Record<string, Blob>;
    /** Told where the load is: downloading the files the release pins (`bytes`, their sum, once the
     *  release document is read), then preparing the models (starting the ONNX Runtime sessions).
     *  Advisory: what it throws is ignored, and the load goes on. A load that fails before the
     *  models are prepared says no "preparing". */
    onProgress?: (progress: LoadProgress) => void;
    /** Optional worker-local cache of compiled ONNX detector & recognizer sessions. Matching models
     *  skip both network download and ONNX Runtime session creation/compilation. */
    modelCache?: ModelSessionCache;
}
/** Where a load is, for a caller that shows it: downloading the release's files, whose sizes
 *  add up to `bytes` (null until the release document is read), or preparing the models. */
export type LoadProgress = {
    phase: "downloading";
    bytes: number | null;
} | {
    phase: "preparing";
};
/** How long one model took to become ready, in whole ms. */
export interface ModelLoadTimings {
    /** Creating its session on the execution provider that worked. ONNX Runtime starts a backend
     *  (and WebGPU its device) on the first session created on it: the recognizer is prepared
     *  first, so that time is in its `createMs`, or in its `failedProvidersMs` when a provider
     *  tried before failed. */
    createMs: number;
    /** Its first run, a warm-up on a blank input: it pays one-off allocation and, on WebGPU,
     *  shader compilation, so it can take many times longer than the runs after it. */
    firstRunMs: number;
    /** Providers tried before the one that worked, which failed: their sessions, runs and
     *  release. When ONNX Runtime's backend started on one of them, that time is here. */
    failedProvidersMs: number;
    /** All of it: the failed providers, then the create and first run. Each part is rounded on
     *  its own, so they add up to it to within 1 ms. */
    totalMs: number;
}
/** Where a load's time went, in whole ms, for a product that wants to see why the first card
 *  is slow on some machine. Measured, never used to decide anything. */
export interface LoadTimings {
    /** The thread's clock when the load began. In a worker it counts from the worker's start, so
     *  it holds loading the worker's script and ONNX Runtime's module. */
    startedAtMs: number;
    /** Fetching and reading the release document, then fetching every file it pins and checking
     *  their sizes and SHA-256. With `options.files` nothing is fetched (a remote release's files were downloaded
     *  before, and timed by whoever chose it): only the checks. */
    filesMs: number;
    /** Reading the files once checked: decoding the bank, parsing the catalog and the identity
     *  groups, and checking that they belong together. Plain script: its CPU cost shows here. */
    readMs: number;
    recognizer: ModelLoadTimings;
    detector: ModelLoadTimings;
    /** The whole load, from `startedAtMs`. A little more than its parts: it also holds the short
     *  steps between them, such as building the pipeline once both models are ready. */
    totalMs: number;
}
/** A release that loaded whole: its document, its catalog and a pipeline ready for frames. */
export interface LoadedRelease {
    release: VisionRelease;
    pipeline: Pipeline;
    /** The execution provider each model runs on. */
    backend: {
        detector: ExecutionProvider;
        recognizer: ExecutionProvider;
    };
    /** The catalog's cards, and card id to name. */
    cards: CatalogCard[];
    names: Map<string, string>;
    /** What a geometric or spatial stage must serve: the bank's SHA-256 and card ids, card id to
     *  identity key for the vote, and the recognizer's `[C, H, W]` spatial output shape (if any). */
    stageInputs: {
        bankSha256: string;
        bankIds: string[];
        identities: Map<string, string>;
        spatialShape?: readonly [number, number, number] | null;
    };
    /** Where the load's time went. Set by `loadRelease`; optional so that a stand-in made
     *  elsewhere need not state it. */
    timings?: LoadTimings;
    /** Free the models. */
    dispose(): Promise<void>;
}
/**
 * A `fetchFn` that answers from a release's files and never from a network: an address under
 * `RELEASE_FILES_BASE` gets the bytes of the file at that path relative to the release document's
 * folder, and any other address, or a path that is not among the files, is refused with the path
 * in words. What it answers is then checked like anything fetched.
 */
export declare function filesFetch(files: Record<string, Blob>): ReleaseDeps["fetchFn"];
/**
 * Load the release whose document is at `releaseUrl`: fetch it and every file it pins, check
 * each against its size and SHA-256 and against the others, and start both models. The
 * document's paths are relative to it. With `options.files` the same is read from those files
 * instead, and nothing is fetched. All-or-nothing: any failure rejects with a `ReleaseError` and
 * nothing stays loaded.
 */
export declare function loadRelease(releaseUrl: string | URL, options?: LoadOptions): Promise<LoadedRelease>;
/**
 * Analyze one frame with a loaded release. `frame` is RGBA pixels already at analysis size
 * (an `ImageData` fits; `analysisSize` in capture.ts gives the size for a picture). Frames of
 * one video are expected in order, one call at a time; pass `videoTimeSec` so that a seek
 * resets what is carried between frames.
 */
export declare function analyzeFrame(loaded: LoadedRelease, frame: Frame, videoTimeSec?: number, options?: AnalyzeOptions): Promise<FrameAnalysis>;
/** Input accepted by `recognizeImage`: raw RGBA `Frame`/`ImageData` (Node, Worker, Browser)
 *  or any browser drawable image/video/canvas/bitmap source. */
export type RecognizeImageSource = Frame | HTMLImageElement | HTMLVideoElement | ImageBitmap | HTMLCanvasElement | OffscreenCanvas;
/** Stateless single-image options for `recognizeImage` (temporal tracking is always disabled). */
export type RecognizeImageOptions = Omit<AnalyzeOptions, "tracks" | "reuseCropDiff" | "discontinuityForwardSec">;
/**
 * Stateless single-image recognition returning canonical `FrameEvidenceV1` (with `releaseId` /
 * `recognizerId` metadata and zero temporal tracking states). Accepts a raw RGBA `Frame` or any
 * browser image/video/canvas/bitmap source and scales drawable inputs to `analysisWidth`.
 */
export declare function recognizeImage(loaded: Pick<LoadedRelease, "release" | "pipeline">, source: RecognizeImageSource, options?: RecognizeImageOptions): Promise<FrameEvidenceV1>;
/** The loaders of a geometric stage's three parts. */
export interface GeometricLoaders {
    loadIndex(manifestUrl: string, opts: {
        bankSha256: string;
        bankIds: string[];
    }): Promise<StageIndex>;
    loadCv(): Promise<Cv>;
    makeVoter(desc: Uint8Array): Promise<StageVoter>;
    fetchText?: (url: string) => Promise<string>;
}
/**
 * Open the geometric stage whose settings document is at `settingsUrl` for a loaded release:
 * its packed index must serve the release's bank. It is not set on the pipeline: the caller
 * does that between frames (`Pipeline.setGeometric`). Rejects with the reason it cannot run.
 * `note` warns when the index was taken by another OpenCV version than the one loaded.
 */
export declare function loadGeometric(loaded: Pick<LoadedRelease, "stageInputs">, settingsUrl: string | URL, loaders: GeometricLoaders): Promise<{
    stage: GeometricStage;
    bytes: number;
    note: string | null;
}>;
export interface SpatialLoadOptions {
    /** Use HTTP 206 Range slicing for `spatial.bin` (default: true for HTTP(S) URLs, false when `files` is used). */
    lazy?: boolean;
    /** Expected SHA-256 of the `spatial.bin` file (verified on eager fetches and 200 OK Range fallbacks). */
    indexSha256?: string;
    /** Expected SHA-256 of the `spatial.json` settings document (when `spatialUrl` points to JSON). */
    settingsSha256?: string;
    /** Local files map (matching `LoadOptions.files`) for offline / bundled spatial loading. */
    files?: Record<string, Blob>;
    fetchFn?: typeof fetch;
    sha256Hex?: (bytes: ArrayBuffer) => Promise<string>;
}
/**
 * Open a zero-OpenCV `SpatialStage` from either a `spatial.json` settings document or a direct
 * `spatial.bin` URL for a loaded release. Verifies bank binding (`bankSha256` and card IDs) and
 * recognizer spatial output shape `[C, H, W]`, failing closed on any mismatch.
 */
export declare function loadSpatial(loaded: Pick<LoadedRelease, "stageInputs">, spatialUrl: string | URL, options?: SpatialLoadOptions): Promise<{
    stage: SpatialStage;
    bytes: number;
    mode: "range" | "eager";
}>;
