import type { AmbientMode } from "./pipeline.js";
/** Axis-aligned normalized or pixel box on the video picture. */
export interface PushBox {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** Card shown in the hover tooltip. */
export interface PushHoverCard {
    cardId: string;
    name: string;
    /** The remote release the card was recognized with; absent for the bundled release. */
    releaseId?: string;
    box: PushBox;
    others: readonly PushBox[];
    /** Turned outline fields (same contract as `ShownCard`); absent for an upright card. */
    rotation?: number;
    localWidth?: number;
    localHeight?: number;
    held?: true;
}
/** Frame grabbed from the video element for `identify`. */
export interface GrabbedFrame {
    bitmap: unknown;
    frameId: number;
}
/** Recognized off-pointer card reported by Phase-2 `"recognized-idle"` ambient passes. */
export interface AmbientCard {
    cardId: string;
    name: string;
    box: PushBox;
}
export type PushHoldMode = "none" | "shown" | "reading";
export interface PushLimits {
    /** Active grace after the last trusted pointer event (S-B2). */
    graceMs: number;
    /** Reading linger after a card was shown while the mouse rests (S-B3). */
    lingerMs: number;
    /** Absolute cap on resting-pointer capture authority (S-B4). */
    maxRestMs: number;
    /** Minimum spacing between fresh video-frame captures while video is advancing. */
    cadenceMs: number;
    /** Maximum duration SHOWN_HOLD bridges transient misses (S-W6). */
    shownHoldMs: number;
    /** Number of consecutive misses that end SHOWN_HOLD (S-W6). */
    shownHoldMisses: number;
    /** Inactivity window after which an idle ready worker is unloaded (S-A4). */
    idleUnloadMs: number;
    /** Maximum off-pointer faces recognized per Phase-2 `"recognized-idle"` slice. */
    ambientStepFaces: number;
}
export declare const DEFAULT_PUSH_LIMITS: Readonly<PushLimits>;
/** Messages sent to the worker over a private MessagePort (invisible to the host page). */
export type PushWorkerReq = {
    kind: "identify";
    seq: number;
    frameId: number;
    point: {
        x: number;
        y: number;
    };
    ambientMode: AmbientMode;
    bitmap?: unknown;
} | {
    kind: "hover-cached";
    seq: number;
    frameId: number;
    point: {
        x: number;
        y: number;
    };
} | {
    kind: "ambient-step";
    seq: number;
    frameId: number;
    maxFaces: number;
};
/** Replies from the worker over the private MessagePort. */
export type PushWorkerRes = {
    kind: "ready";
    analysisWidth?: {
        min: number;
        max: number;
    };
} | {
    kind: "answer";
    seq: number;
    frameId: number;
    card: PushHoverCard | null;
    boxAtPoint: boolean;
    ambientBoxes?: readonly PushBox[];
    ambientCards?: readonly AmbientCard[];
    pendingAmbient?: number;
} | {
    kind: "ambient-answer";
    seq: number;
    frameId: number;
    ambientCards: readonly AmbientCard[];
    pendingAmbient: number;
} | {
    kind: "crashed";
    reason: string;
};
/** Minimal private message port abstraction (maps directly to native MessagePort). */
export interface PrivatePort {
    post(msg: PushWorkerReq): void;
    close(): void;
}
/**
 * Out-of-band one-shot nonce handshake binding a private port between an isolated content script
 * and an extension compute realm. Host page scripts cannot learn `expectedNonce`, so any forged
 * message is dropped and replay attempts after bind are rejected.
 */
export declare class NoncePortBinder<T = PrivatePort> {
    private readonly expectedNonce;
    private bound;
    constructor(expectedNonce: string);
    tryBind(nonce: unknown, port: T | null): T | null;
    get isBound(): boolean;
}
export interface PushControllerDeps {
    now: () => number;
    limits?: Partial<PushLimits>;
    hold?: PushHoldMode;
    /** Ambient overlay strategy. Default `"off"` (Phase-1 focus-only tooltip only). */
    ambientMode?: AmbientMode;
    /** Grab the current video picture only when `frameId` changed since the worker's cached frame.
     *  May return synchronously or a Promise (e.g. `createImageBitmap`); stale bitmaps resolved after
     *  a leave, discontinuity, crash, or stop are closed automatically. */
    grabFrame: () => GrabbedFrame | null | Promise<GrabbedFrame | null>;
    /** Spawn (or resume) worker over a private port; `bundledFallback` is true on crash restart. */
    spawnWorker: (bundledFallback: boolean, onMessage: (res: PushWorkerRes) => void) => PrivatePort;
    /** Called whenever the shown tooltip card changes (Phase-1 priority). */
    onShown: (card: PushHoverCard | null) => void;
    /** Called when the worker reports `ready`, with the release's analysis width if supplied. */
    onReady?: (analysisWidth?: {
        min: number;
        max: number;
    }) => void;
    /** Called after `checkIdle()` unloads an idle worker so a host can tear down its frames. */
    onIdle?: () => void;
    /** Called when the worker enters the terminal `"failed"` state after exhausting restarts. */
    onError?: (reason: string) => void;
    /** Called with detector face boxes when `ambientMode` is `"boxes"` or `"recognized-idle"`. */
    onAmbientBoxes?: (boxes: readonly PushBox[]) => void;
    /** Called with incrementally recognized off-pointer cards when `ambientMode === "recognized-idle"`. */
    onAmbientCards?: (cards: readonly AmbientCard[]) => void;
    /** Optional idle scheduler (e.g., wrapping `requestIdleCallback` or a timer) returning a cancel
     *  function. Used in `"recognized-idle"` mode to drive Phase-2 slices after tooltip publication;
     *  cancelled immediately on any pointer move or discontinuity. */
    scheduleIdle?: (run: () => void) => () => void;
}
export interface PushControllerState {
    readonly worker: "idle" | "loading" | "ready" | "failed";
    readonly restarts: number;
    readonly inFlight: boolean;
    readonly ambientInFlight: boolean;
    readonly cachedFrameId: number | null;
    readonly pendingAmbient: number;
    readonly shown: PushHoverCard | null;
}
/**
 * Minimal `<video>` surface for `requestVideoFrameCallback`-driven frame counting.
 */
export interface VideoFrameSource {
    requestVideoFrameCallback?: (cb: (now: number, meta: {
        presentedFrames: number;
        mediaTime: number;
    }) => void) => number;
    cancelVideoFrameCallback?: (handle: number) => void;
}
/**
 * Subscribe to a video's presented frame counter via `requestVideoFrameCallback`, returning a
 * cleanup function. No-ops safely when the browser/element lacks `requestVideoFrameCallback`.
 */
export declare function attachVideoFrameCounter(video: VideoFrameSource, onFrame: (presentedFrames: number, mediaTimeSec: number) => void): () => void;
/**
 * Single push-driven hover controller: owns pointer authority, cadence, hold, Phase-2 ambient
 * idle scheduling, idle unload, and 1-restart crash fallback in one unified state machine.
 */
export declare class PushHoverController {
    private readonly deps;
    private readonly limits;
    private holdMode;
    private readonly ambientMode;
    private port;
    private workerState;
    private restarts;
    private seq;
    private ambientSeq;
    private grabSeq;
    private grabbing;
    private inFlight;
    private ambientInFlight;
    private pointerNeedsPush;
    private cancelIdle;
    private lastSentAt;
    private lastActivityAt;
    private workerCachedFrameId;
    private lastAnsweredFrameId;
    private lastAnsweredPoint;
    private inFlightPoint;
    private inFlightStaleCache;
    private currentFrameId;
    private pendingAmbient;
    private pointer;
    private slowStartSpent;
    private shown;
    private lastShownAt;
    private hold;
    constructor(deps: PushControllerDeps);
    get state(): PushControllerState;
    /** Switch hold mode (e.g. when `keepCard` changes in storage) without restarting the worker. */
    setHold(mode: PushHoldMode): void;
    /** Preload the worker ahead of the first pointer move (e.g. when a video starts playing, S-A1/S-A7). */
    preload(): void;
    /** Called from trusted pointermove / pointerdown inside the video picture. Untrusted events are ignored. */
    onPointer(ev: {
        isTrusted: boolean;
        x: number;
        y: number;
        touch: boolean;
    }): void;
    /** Pointer left picture, page hidden, or touch canceled. */
    onLeave(): void;
    /** Video advanced to a new presented frame (driven by `requestVideoFrameCallback`). */
    onVideoFrame(frameId: number): void;
    /** Seek or source switch: invalidate cached frame, hold, and ambient state immediately. */
    onDiscontinuity(): void;
    /** Trigger one Phase-2 `"recognized-idle"` slice when idle and faces remain pending. */
    flushAmbientIdle(): boolean;
    /** Periodic idle check (only needed every few seconds when idle, never 250ms polling). */
    checkIdle(): void;
    /** Cleanly shut down the controller and release its worker port. */
    stop(): void;
    private ensureWorker;
    private startWorker;
    private authorityAllowed;
    private maybePush;
    private onWorkerMessage;
    private scheduleNextAmbient;
    private cancelScheduledAmbient;
    private clearAmbient;
    private applyAnswer;
    private recheckHoldOnMove;
    private publish;
}
