import { type AABB } from "./boxes.js";
import { type GeometricScope, type MeasuredPacingOption, type SessionMode } from "./cadence.js";
import { type ClientBox, type FrameSource, pictureBox } from "./capture.js";
import { type AnalysisState } from "./frame-scheduler.js";
import type { GeometricStatus, ReleaseStatus, SpatialStatus } from "./messages.js";
import type { AmbientMode, FrameAnalysis } from "./pipeline.js";
import type { ExecutionProvider } from "./providers.js";
import { type WorkerLike } from "./worker-session.js";
export { type ClientBox, pictureBox };
export { WORKER_RESTARTS } from "./worker-session.js";
export interface SessionOptions {
    /** URL of the release document. Its paths are relative to it. With `releaseFiles`, the
     *  document's path among those files (`release.json`). */
    releaseUrl: string | URL;
    /** The release's files, by path relative to the release document's folder, when they come from
     *  the page (a folder the visitor chose) and not from a server. They are handed to the worker,
     *  which reads the release from them and fetches nothing for it; each file is checked against
     *  the size and SHA-256 the document pins, as a fetched one is. */
    releaseFiles?: Record<string, Blob>;
    /** URL of the worker script (the built `worker.js`). Default: `worker.js` beside this module. */
    workerUrl?: string | URL;
    /** Optional worker factory (e.g. a shared warm worker pooled across game switches). */
    createWorker?: () => WorkerLike;
    /** True asks the worker to reload cleanly in place (reusing compiled ONNX sessions whose SHA-256 matches). */
    reloadWorker?: boolean;
    /** URL of the folder that holds ONNX Runtime's `.wasm` files. Default: the worker's folder. */
    wasmPaths?: string;
    /** The execution providers to try, in order, in place of the release's own list. */
    providers?: ExecutionProvider[];
    /** "pointer" (the default): analyze only around pointer activity. "always-on": analyze for as
     *  long as the session runs. */
    mode?: SessionMode;
    /** Pace analysis from the time recent analyses took on this device. Default off: the fixed
     *  rates. `true`, or `{ share }`: the wait is the median of the last 5 measured analyses
     *  divided by the share of time analysis may take (default 0.25), never shorter than the fixed
     *  rate. It is at most 4 s while the pointer is active, the release's `hover.maxAgeMs` + 4.75 s
     *  (6.75 s by default) while the pointer rests on a tooltip, and 8 s in always-on mode. The
     *  fixed rate applies until 3 analyses have been measured. Learned within the session, never
     *  stored. A share outside (0, 1] throws. */
    measuredPacing?: MeasuredPacingOption;
    /** URL of the geometric stage's settings document (it names the packed index). Optional and
     *  off by default: without it recognition is the embedding's alone. With it the stage loads
     *  after the release and joins between frames; `status().geometric` says where it is. */
    geometricUrl?: string | URL;
    /** The SHA-256 the packed index's manifest.json must have: a manifest with other bytes is
     *  refused and the stage is off. */
    geometricManifestSha256?: string;
    /** False turns the geometric watchdog off (default: on). Meant for measuring the stage, not
     *  for showing cards: with it off, a slow stage is never turned off. */
    geometricWatchdog?: boolean;
    /** True: each named card's `rotation`, `localWidth` and `localHeight` follow the card when it
     *  sits at an angle (tilt.ts `outlineRect`), for outlines and hit tests that follow tilted
     *  cards; `bounds` stays the detector's box. Default false: every card is its box, as before. */
    rotatedOutlines?: boolean;
    /** Which faces the geometric stage verifies on each analysis. "all" (the default): every face
     *  it applies to. "focus": only the faces at the pointer (the boxes holding it, and the ones
     *  overlapping those enough to compete with them for the same card), and a face the stage
     *  applies to and did not verify on that analysis is not named until one verifies it. It needs
     *  `mode: "pointer"` (any other mode throws) and does nothing without `geometricUrl`. */
    geometricScope?: GeometricScope;
    /** URL of a zero-OpenCV `spatial.json` settings document or `spatial.bin` index. Optional and
     *  off by default. Requires no WebGPU and no OpenCV.js; `status().spatial` reports its state. */
    spatialUrl?: string | URL;
    /** Expected SHA-256 of the `spatial.json` settings document when `spatialUrl` names a JSON file. */
    spatialSettingsSha256?: string;
    /** Expected SHA-256 of `spatial.bin` (verified on eager fetches and 200 OK Range fallbacks). */
    spatialIndexSha256?: string;
    /** True (default for HTTP URLs) uses HTTP 206 Range slicing; false fetches eagerly. */
    spatialLazy?: boolean;
    /** False turns the spatial stage watchdog off (default: on). */
    spatialWatchdog?: boolean;
    /** True runs recognition only on the faces at the pointer (`focusGroup`) for 8-16x faster hover. */
    focusOnly?: boolean;
    /** Controls off-pointer ambient recognition (`"off"` | `"boxes"` | `"recognized-idle"`). */
    ambientMode?: AmbientMode;
    /** False skips the Tracker and TemporalGate on hover-only sessions. */
    tracks?: boolean;
    /** Positive luma MAD threshold enabling 8x6 Tile-Max MAD static-frame detector skip. */
    tileMadThreshold?: number;
    /** Called whenever the status or what would be shown may have changed. */
    onUpdate?: () => void;
}
/** What would be shown for a pointer position. */
export interface Shown {
    name: string;
    cardId: string;
    /** The card's box on the page, in CSS pixels of the viewport. */
    box: ClientBox;
    /** The card's box in pixels of the analyzed frame. */
    frameBox: AABB;
    /** With `rotatedOutlines`, for a turned card: its tilt in degrees in (-45, 45], positive
     *  clockwise like CSS `rotate()`, and its own sides in fractions of the picture, about the
     *  center of `box`. All three or none; absent for an upright card. */
    rotation?: number;
    localWidth?: number;
    localHeight?: number;
}
export interface SessionStatus {
    /** "loading" until the release has loaded; "failed" when it did not, or when the worker
     *  stopped twice after loading (see `error`). A worker that stops after loading is restarted
     *  once, without the geometric stage, and the state is "loading" again meanwhile. */
    state: "loading" | "ready" | "failed" | "stopped";
    error: string | null;
    /** The release in effect, once loaded (kept while a restarted worker loads it again). */
    release: ReleaseStatus["release"];
    /** The execution provider the recognizer runs on. */
    backend: ExecutionProvider | null;
    /** What the scheduler is doing: "fast", "reading", "idle" or "always-on". */
    schedule: AnalysisState;
    /** Frames analyzed and shown so far. */
    frames: number;
    /** The worker's time for the newest frame (reading the pixels back and analyzing them), and
     *  the time from capture to result as the page saw it, in ms. */
    lastWorkerMs: number | null;
    lastRoundTripMs: number | null;
    /** Why the newest frame was not analyzed, when it was not. */
    lastFrameError: string | null;
    /** The geometric stage's state as the worker last reported it, or off with the reason
     *  `worker-restarted` after a restart; null when none was asked for. */
    geometric?: {
        state: GeometricStatus["state"];
        reason: string | null;
        bytes: number | null;
    } | null;
    /** The zero-OpenCV spatial stage's state as the worker last reported it; null when none was asked for. */
    spatial?: {
        state: SpatialStatus["state"];
        reason: string | null;
        bytes: number | null;
        mode?: "range" | "eager" | null;
    } | null;
    /** The tilted retry: on when the release turns it on, off with the worker's reason once it is
     *  turned off for the session; null when the release does not turn it on. */
    tilted?: {
        state: "on" | "off";
        reason: string | null;
    } | null;
    /** While the release loads: downloading its files (`bytes`, their sum once known) or preparing
     *  the models. Null once it has loaded or failed, and before the worker has said. */
    loading?: {
        phase: "downloading" | "preparing";
        bytes: number | null;
    } | null;
}
export interface Session {
    status(): SessionStatus;
    /** What would be shown for a pointer at these viewport coordinates, or null for nothing. */
    at(clientX: number, clientY: number): Shown | null;
    /** The same for the pointer's current position over the element; null when it is elsewhere. */
    atPointer(): Shown | null;
    /** The newest result that still describes the picture on screen, or null. */
    analysis(): FrameAnalysis | null;
    /** The catalog's cards (id, name, art path), once the release has loaded. */
    cards(): ReleaseStatus["cards"];
    /** Stop analyzing, end the worker and remove every listener. */
    stop(): void;
}
/**
 * Start a session on an element. The release loads in the background (`status().state`); until
 * then, and whenever nothing can be said, `at` returns null.
 */
export declare function createSession(source: FrameSource, options: SessionOptions): Session;
