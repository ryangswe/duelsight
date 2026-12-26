import type { Frame } from "./detector/detector.js";
import { type FrameAnalysis, type Pipeline } from "./pipeline.js";
import type { AllowlistOptions } from "./recognizer.js";
/** Normalized `[0..1]` rectangle on the video frame. */
export interface NormalizedRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** One timestamped normalized box observation inside a confirmed card appearance. */
export interface AppearanceBox {
    tSec: number;
    box: NormalizedRect;
    score: number;
}
/** One debounced appearance interval of a confirmed card. */
export interface CardAppearance {
    cardId: string;
    name: string | null;
    tFirstSec: number;
    tLastSec: number;
    /** Number of non-static frames in which this card was sighted during this interval. */
    sightings: number;
    bestScore: number;
    /** Latest normalized `[0..1]` box for quick UI consumption. */
    box: NormalizedRect;
    /** Bounded sample of timestamped boxes for VOD indexing and replay. */
    boxes: AppearanceBox[];
    /** True while the card has not disappeared (or finished). */
    active: boolean;
}
export type AppearanceEventKind = "appear" | "update" | "disappear";
export interface AppearanceEvent {
    kind: AppearanceEventKind;
    appearance: CardAppearance;
}
export interface ScannerOptions extends AllowlistOptions {
    /** When > 0, populate `FaceResult.topK` on each returned `FrameAnalysis`. */
    topK?: number;
    /** Normalized `[0..1]` overlay/facecam exclusion rects filtered before recognition and masked in `TileMadGate`. */
    excludeRects?: readonly NormalizedRect[];
    /** Minimum fraction of a face box's area intersecting an `excludeRect` to ignore it. Default `0.5`. */
    excludeOverlap?: number;
    /** Accepted sightings required within `confirmWindowSec` before emitting `"appear"`. Default `2`. */
    confirmFrames?: number;
    /** Sliding window (seconds) in which `confirmFrames` sightings must occur. Default `3.0`. */
    confirmWindowSec?: number;
    /** Absence duration (seconds) on non-static frames before closing an active appearance. Default `4.0`. */
    disappearAfterSec?: number;
    /** Default suppression cooldown (seconds) applied by `suppress(cardId)`. Default `0` (suppress until cleared). */
    cooldownSec?: number;
    /** 8x6 Tile-Max MAD threshold (0..255). Set `<= 0` to disable static-frame skipping. Default `3.0`. */
    tileMadThreshold?: number;
    /** True reuses `Pipeline`'s 16x16 crop-diff cache across non-static frames. Default `true`. */
    reuseCropDiff?: boolean;
    /** Maximum box samples stored per appearance interval (bounds memory on long streams). Default `16`. */
    maxBoxesPerAppearance?: number;
    /** Forward jump (seconds) treated as a seek discontinuity. Default `5`. */
    discontinuityForwardSec?: number;
    /** Optional listener invoked synchronously for every `appear` / `update` / `disappear` event. */
    onEvent?: (event: AppearanceEvent) => void;
}
export interface ScanStepResult {
    analysis: FrameAnalysis | null;
    staticSkipped: boolean;
    events: readonly AppearanceEvent[];
    active: readonly CardAppearance[];
    suggestions: readonly CardAppearance[];
}
/**
 * Stateful debounced card-appearance scanner over a sequence of frames.
 * Push frames live with `push(frame, tSec)` or consume an entire video with `scanVideo()`.
 */
export declare class CardAppearanceScanner {
    private readonly pipeline;
    private allowlistOpts;
    private topK;
    private excludeRects;
    private readonly excludeOverlap;
    private readonly confirmFrames;
    private readonly confirmWindowSec;
    private readonly disappearAfterSec;
    private readonly cooldownSec;
    private readonly tileMadThreshold;
    private readonly reuseCropDiff;
    private readonly maxBoxesPerAppearance;
    private readonly discontinuityForwardSec;
    private readonly onEvent?;
    private readonly tileGate;
    private readonly activeMap;
    private readonly pendingMap;
    private readonly suppressedUntil;
    private readonly allAppearances;
    private lastTSec;
    private hasAnalyzed;
    private configDirty;
    constructor(pipeline: Pipeline, options?: ScannerOptions);
    /** Replace the active allowlist / prior options (marks the next frame dirty so static skip will re-evaluate). */
    setAllowlist(opts: AllowlistOptions): void;
    /** Replace normalized `[0..1]` overlay/facecam exclusion rectangles. */
    setExcludeRects(rects: readonly NormalizedRect[]): void;
    /** Suppress `cardId` from `suggestions()` for `durationSec` seconds (defaults to `cooldownSec`; `<= 0` suppresses until cleared). */
    suppress(cardId: string, durationSec?: number, nowSec?: number): void;
    /** Clear suppression for one `cardId`, or for all cards when omitted. */
    clearSuppression(cardId?: string): void;
    /** Reset a single card's active/pending/suppression state so its next sightings re-emit `"appear"`. */
    resetCard(cardId: string): void;
    /** Currently visible confirmed card appearances. */
    active(): CardAppearance[];
    /** Active, non-suppressed confirmed appearances ordered newest-first (then highest score), for live suggestion rails. */
    suggestions(maxCount?: number, nowSec?: number): CardAppearance[];
    /** Every confirmed appearance interval observed since creation / last `reset()`, sorted by `tFirstSec`. */
    appearances(): CardAppearance[];
    /** End all currently active appearances (e.g., at EOF of a VOD) and return the complete appearance list. */
    finish(): CardAppearance[];
    /** Reset all scanner state and caches. */
    reset(): void;
    /** Push one video frame at timestamp `tSec` (seconds). */
    push(frame: Frame, tSec: number, overrides?: Partial<AllowlistOptions & {
        topK?: number;
    }>): Promise<ScanStepResult>;
    private closeAllActive;
    private emit;
}
/**
 * Scan a video or frame sequence and return debounced `CardAppearance[]` records sorted by
 * `tFirstSec` (shared offline VOD indexing helper).
 */
export declare function scanVideo(pipeline: Pipeline, frames: AsyncIterable<{
    frame: Frame;
    tSec: number;
}> | Iterable<{
    frame: Frame;
    tSec: number;
}>, options?: ScannerOptions): Promise<CardAppearance[]>;
