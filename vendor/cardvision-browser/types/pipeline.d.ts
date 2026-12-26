import type { Quad } from "./boxes.js";
import type { EmbeddingBank } from "./bank.js";
import type { Frame, FrameDetector } from "./detector/detector.js";
import type { BatchEmbedder } from "./embedder.js";
import type { GeometricEvidence } from "./geometric/fusion.js";
import type { GeometricStage } from "./geometric/stage.js";
import type { LayerCard, StageSize } from "./hover-geometry.js";
import { type HoverSelection } from "./hover-layer.js";
export { hoverAt, hoverCardsOf } from "./hover-at.js";
import { type IdentityDisplay, type IdentityGroups } from "./identity.js";
import { type Orientation, type TiltedEvidence } from "./recognition.js";
import { type AcceptRule, type AllowlistMode, type TopKCandidate } from "./recognizer.js";
import type { SpatialStage } from "./spatial/stage.js";
import type { TiltedRetrySettings } from "./tilt.js";
/** How off-pointer ambient outlines are populated:
 *  - `"off"`: tooltip only (default in toolkit).
 *  - `"boxes"`: draw ambient outlines from detector face boxes with zero off-pointer embeddings.
 *  - `"recognized-idle"`: Phase-1 publishes focus-only tooltip immediately; Phase-2 incrementally
 *    recognizes remaining faces via `stepAmbientIdle()` using a 16x16 crop-diff cache. */
export type AmbientMode = "off" | "boxes" | "recognized-idle";
/** What the recognizer concluded about one face. */
export interface FaceResult {
    /** The chosen look's best bank row: its card id and name, whether or not it was accepted. */
    topId: string;
    topName: string | null;
    /** The chosen look's score. */
    similarity: number;
    /** The chosen look's margin over the best differently named card. */
    margin: number;
    /** The chosen orientation: 0 upright, k quarter turns counter-clockwise. */
    look: Orientation;
    /** Whether the three turned looks were computed. */
    retried: boolean;
    /** Whether the score reaches tau. */
    tauPassed: boolean;
    /** Whether the accept rule passed: whether a card is named. */
    accepted: boolean;
    /** The card id and name when a card is named, else null. */
    cardId: string | null;
    name: string | null;
    /** Whether the box is among those that reach tau and survive the suppression (the members of
     *  the "accepted-nms" hover selection, and, without a geometric stage, the tracker's input;
     *  with one, the tracker is given the cosine looks that would be kept without it). */
    kept: boolean;
    /** True on a face the geometric stage applies to that was not verified on this frame
     *  (`geometricScope: "focus"`): it is not named, whatever its cosine look. Absent otherwise. */
    unverified?: true;
    /** True on a face the tilted retry would have tried but its cap (`maxFacesPerFrame`) left out
     *  on this frame. In focus scope a pointer moving onto it asks for a look there, which retries
     *  the pointer's faces with no cap. Absent otherwise. */
    tiltedSkipped?: true;
    /** With a geometric stage that ran on this face: what it found and what the embedding alone
     *  answered (Python: `GeometricOutcome.to_json`). The fields above are the fused look's. */
    geometric?: GeometricEvidence;
    /** With the tilted retry, on a face it was tried on: the tilt, the rectangle that named the
     *  card (or none: `scale` null) and the answer before it (Python: `TiltedOutcome.to_json`).
     *  When a rectangle named the card, the fields above are its look's. */
    tilted?: TiltedEvidence;
    /** Optional top-K distinct-identity candidates when `AnalyzeOptions.topK` > 0. */
    topK?: readonly TopKCandidate[];
}
/** One detected card of a frame. */
export interface BoxResult {
    /** `[x, y, width, height]` in pixels of the analyzed frame, clipped to the frame. */
    box: [number, number, number, number];
    /** The detector's score. */
    score: number;
    /** The detector's class index and its name. */
    cls: number;
    className: string;
    /** The recognizer's conclusion, for a face; null for any other class. */
    face: FaceResult | null;
    /** Predicted 4-corner quad in analysis-frame pixels when the detector outputs quads. */
    quad?: Quad;
}
/** Why a raw detector box was dropped before recognition. */
export type DroppedBoxReason = "excluded_rect" | "too_small";
/** One raw detector box dropped before recognition (only populated when `AnalyzeOptions.includeDroppedBoxes` is true). */
export interface DroppedBoxResult {
    /** `[x, y, width, height]` in pixels of the analyzed frame, clipped to the frame. */
    box: [number, number, number, number];
    /** The detector's score. */
    score: number;
    /** The detector's class index and its name. */
    cls: number;
    className: string;
    /** Why this box did not enter recognition. */
    reason: DroppedBoxReason;
    /** Predicted 4-corner quad in analysis-frame pixels when the detector outputs quads. */
    quad?: Quad;
}
/** Everything found in one analyzed frame. Plain data: it can be sent between threads. */
export interface FrameAnalysis {
    /** Size of the analyzed frame, in pixels. */
    frame: StageSize;
    /** The valid detections, best detector score first. */
    boxes: BoxResult[];
    /** Detector boxes dropped before recognition (`too_small` or `excluded_rect`); present only
     *  when `AnalyzeOptions.includeDroppedBoxes` is true. */
    droppedBoxes?: readonly DroppedBoxResult[];
    /** The hover layer under the release's selection, bottom of the stack first. */
    hover: {
        selection: HoverSelection;
        cards: LayerCard[];
    };
    /** The track layer. `cards` is empty while `shown` is false. */
    tracks: {
        shown: boolean;
        cards: LayerCard[];
    };
    /** The picture was not continuous with the previous one: the state between frames was reset
     *  before this frame was analyzed. */
    discontinuity: boolean;
    /** How many faces had their turned looks computed, and how many embeddings were computed. */
    retried: number;
    embeddings: number;
    /** True when this is not a new analysis: the previous frame's detections were fed to the
     *  tracker and the temporal gate again (`Pipeline.reuse`). `tracks` and `timings` are new,
     *  `discontinuity` is false, `retried` and `embeddings` are 0; every other field is the
     *  previous analysis's. Absent on an analyzed frame. */
    reused?: true;
    /** True when 8x6 Tile-Max MAD determined the picture was static and skipped running the detector. */
    staticSkipped?: true;
    /** Number of off-pointer faces awaiting Phase-2 `stepAmbientIdle()` when `ambientMode === "recognized-idle"`. */
    pendingAmbient?: number;
    /** Where the time went, in ms. `geometricMs`, `spatialMs` and `tiltedMs`, parts of `recognizeMs`, are
     *  there only while those stages or retries run. */
    timings: {
        detectorMs: number;
        recognizeMs: number;
        analyzeMs: number;
        geometricMs?: number;
        spatialMs?: number;
        tiltedMs?: number;
    };
}
/** What a caller says about one frame (`Pipeline.analyze`). */
export interface AnalyzeOptions {
    /** False skips the tilted retry on this frame: the caller's own condition, such as the kind
     *  of footage. Default true. */
    tilted?: boolean;
    /** A point in the frame's pixels, such as the pointer: the tilted retry takes the faces whose
     *  box holds it first. */
    focus?: {
        x: number;
        y: number;
    } | null;
    /** "focus" verifies with the geometric stage only the faces whose box holds `focus`
     *  and those joined to them by overlapping boxes (recognition.ts `focusGroup`), and names no
     *  face the stage applies to and did not verify; no `focus` then means no face is verified. Default "all": every face the stage applies to. */
    geometricScope?: "all" | "focus";
    /** True gives each named card on this frame its outline (tilt.ts `outlineRect`): `rotation`,
     *  `localWidth` and `localHeight` follow a tilted card, `bounds` stays the box. Default false:
     *  every card's outline is its box, as before. */
    rotatedOutlines?: boolean;
    /** True runs the recognizer ONLY on `focusGroup(faces, focus)`, leaving other faces as
     *  unverified box placeholders (100% mathematically equivalent hover answer at `focus`, 8-16x
     *  fewer embeddings). Default false for backward compatibility with full-frame callers. */
    focusOnly?: boolean;
    /** Controls off-pointer ambient recognition (`"off"` | `"boxes"` | `"recognized-idle"`).
     *  `"recognized-idle"` implies Phase-1 focus-only recognition and queues remaining faces for
     *  incremental `stepAmbientIdle()` passes. Default `"off"`. */
    ambientMode?: AmbientMode;
    /** False skips the `Tracker` and `TemporalGate` (`tracks` returns `{ shown: false, cards: [] }`).
     *  Default true for backward compatibility. */
    tracks?: boolean;
    /** Positive luma MAD threshold (0..255) enabling 8x6 Tile-Max MAD static-frame detection
     *  to skip re-running `detector.propose()` when the picture has not changed. Off when absent/0. */
    tileMadThreshold?: number;
    /** Forward video-time jump (seconds) treated as a seek discontinuity. Defaults to the
     *  pipeline's `discontinuityForwardSec` (`DISCONTINUITY_FORWARD_SEC = 5`). */
    discontinuityForwardSec?: number;
    /** Optional candidate-set restriction or soft prior (card IDs). */
    allowlist?: ReadonlySet<string> | readonly string[];
    /** Expand allowlist card IDs across all printings sharing an identity group. Default `true`. */
    expandIdentityGroups?: boolean;
    /** `"filter"` restricts scoring strictly to allowed rows; `"boost"` adds `allowlistBoost`. Default `"filter"`. */
    allowlistMode?: AllowlistMode;
    /** Additive score prior used when `allowlistMode === "boost"`. Default `0.06`. */
    allowlistBoost?: number;
    /** When > 0, populate `FaceResult.topK` with the top-K distinct-identity candidates per face. */
    topK?: number;
    /** Normalized `[0..1]` overlay/facecam exclusion rects: faces overlapping by `>= excludeOverlap`
     *  are skipped before recognition to avoid self-detection loops and wasted embeddings. */
    excludeRects?: ReadonlyArray<{
        x: number;
        y: number;
        width: number;
        height: number;
    }>;
    /** Minimum fraction of a face box's area intersecting an `excludeRect` to exclude it. Default `0.5`. */
    excludeOverlap?: number;
    /** True reuses the 16x16 crop-diff cache across non-static frames to skip re-embedding unchanged
     *  card boxes (used by `CardAppearanceScanner` for broadcast & VOD scanning). Default `false`. */
    reuseCropDiff?: boolean;
    /** When true, attach detector boxes dropped by `minCropPx` or `excludeRects` to
     *  `FrameAnalysis.droppedBoxes` for debug inspection. Default `false`. */
    includeDroppedBoxes?: boolean;
}
export interface PipelineOptions {
    detector: FrameDetector;
    embedder: BatchEmbedder;
    bank: EmbeddingBank;
    accept?: AcceptRule;
    identityGroups?: IdentityGroups | null;
    identityDisplay?: IdentityDisplay;
    /** Card id to name, from the catalog. Every bank id should be in it. */
    names: ReadonlyMap<string, string>;
    hoverSelection?: HoverSelection;
    /** Names of the detector's classes, by class index. */
    classNames?: readonly string[];
    faceClass?: number;
    minCropPx?: number;
    /** A clock in ms, for the timings. */
    now?: () => number;
    /** The optional geometric stage (geometric/stage.ts). Without it the pipeline is exactly what
     *  it was before the stage existed. `setGeometric` sets or removes it between frames. */
    geometric?: GeometricStage | null;
    /** Optional zero-OpenCV mid-layer spatial verification stage (`spatial.bin`, spatial/stage.ts).
     *  `setSpatial` sets or removes it between frames. */
    spatial?: SpatialStage | null;
    /** The release's `tiltedRetry` settings (tilt.ts), or null: the retry is off. `setTiltedRetry`
     *  turns it off between frames. */
    tiltedRetry?: TiltedRetrySettings | null;
    /** Forward discontinuity threshold in seconds (default `DISCONTINUITY_FORWARD_SEC = 5`). */
    discontinuityForwardSec?: number;
    /** 16x16 crop-diff MAD threshold for `"recognized-idle"` ambient caching (default 4.0). */
    cropDiffThreshold?: number;
}
/** Video time moving back by more than this is a break in continuity (a seek back, a new still). */
export declare const DISCONTINUITY_BACK_SEC = 0.25;
/** Video time jumping forward by more than this is one too (a seek forward). It is generous
 *  against the slowest cadence, a stall, or double-speed playback. */
export declare const DISCONTINUITY_FORWARD_SEC = 5;
/** Whether the picture at `currentSec` breaks continuity with the one at `previousSec`. With
 *  no previous time, or no time at all, it does not. */
export declare function isDiscontinuity(previousSec: number | null, currentSec: number | undefined, forwardSec?: number): boolean;
export declare class Pipeline {
    readonly hoverSelection: HoverSelection;
    private readonly detector;
    private readonly embedder;
    private readonly recognizer;
    private readonly names;
    private readonly classNames;
    private readonly faceClass;
    private readonly minCropPx;
    private readonly now;
    private readonly tracker;
    private readonly gate;
    private readonly hoverIds;
    /** The last track layer shown: it is shown again on a frame that recognized nothing while
     *  the gate still holds, since the tracker returns only the tracks matched on that frame. */
    private heldCards;
    private lastVideoTimeSec;
    private geometric;
    private spatial;
    /** The stage that failed during the last frame, and why; taken by `takeGeometricFailure`. */
    private geometricFailure;
    /** The spatial stage that failed during the last frame, and why; taken by `takeSpatialFailure`. */
    private spatialFailure;
    private tiltedRetry;
    /** Why the tilted retry failed during the last frame; taken by `takeTiltedFailure`. */
    private tiltedFailure;
    /** What the newest analyzed frame left for `reuse`; null once anything that could change an
     *  answer happened since (a reset, a stage or retry set, removed or failed). */
    private lastRun;
    private readonly discontinuityForwardSec;
    private readonly cropDiff;
    private tileGate;
    private lastScoringKey;
    /** Cached latest analyzed frame & detector boxes for zero-detector `hoverCached()`,
     *  8x6 Tile-Max MAD static skips, and Phase-2 `stepAmbientIdle()`. */
    private cached;
    constructor(options: PipelineOptions);
    /** Rows in the bank. */
    get size(): number;
    /** The stage that failed during a frame since the last call, and its error, or null. The
     *  pipeline has already removed it; the caller disposes of it and reports why. */
    takeGeometricFailure(): {
        stage: GeometricStage;
        error: unknown;
    } | null;
    /** The tilted retry's error during a frame since the last call, or null. The pipeline has
     *  already turned the retry off. */
    takeTiltedFailure(): {
        error: unknown;
    } | null;
    /** The tilted retry's settings in use, or null when it is off. */
    get tiltedSettings(): TiltedRetrySettings | null;
    /** Set or remove the tilted retry's settings. Call it between frames. */
    setTiltedRetry(settings: TiltedRetrySettings | null): void;
    /** The geometric stage in use, or null. */
    get geometricStage(): GeometricStage | null;
    /** Set or remove the geometric stage. Call it between frames: a frame being analyzed keeps
     *  the stage it started with. */
    setGeometric(stage: GeometricStage | null): void;
    /** The compact spatial stage (`spatial.bin`) in use, or null. */
    get spatialStage(): SpatialStage | null;
    /** The compact spatial stage that failed during a frame since the last call, and its error, or null.
     *  The pipeline has already removed it; the caller reports why. */
    takeSpatialFailure(): {
        stage: SpatialStage;
        error: unknown;
    } | null;
    /** Set or remove the compact spatial stage between frames. */
    setSpatial(stage: SpatialStage | null): void;
    /** Number of off-pointer faces awaiting Phase-2 `stepAmbientIdle()` on the cached frame. */
    get pendingAmbientCount(): number;
    /** Forget everything carried between frames: tracks, the gate's run, the hover ids. Models
     *  and the bank stay. */
    reset(): void;
    /**
     * The newest analyzed frame again, for a picture that did not change: its detections go to the
     * tracker and the temporal gate once more, as an analysis of the same picture would, and the
     * result is the previous analysis with six fields set: `tracks` (this step of the tracker and
     * the gate), `timings` (detector and recognize 0, `analyzeMs` the time of the reuse, no
     * stage or retry times), `discontinuity: false`, `retried: 0`, `embeddings: 0` (no work was
     * done) and `reused: true`. Every other field is the previous analysis's, and the nested
     * objects (`boxes`, `hover`, `frame`) are shared with it, not cloned: do not modify them.
     * No detector, recognizer or stage runs. Null (analyze instead) when nothing was analyzed
     * since the last reset, or a stage or the tilted retry was set, removed or failed since.
     */
    reuse(videoTimeSec?: number): FrameAnalysis | null;
    /** One step of the tracker and the gate: the track layer for these detections. */
    private trackLayer;
    /**
     * Analyze one frame, already at analysis size. `videoTimeSec` is its time in the video; when
     * it moves backwards, or jumps further forward than any cadence explains, the state between
     * frames is reset first: after a seek the new picture's cards sit where the old ones were,
     * and without a reset the tracker would carry the old identities for a few frames. A detector
     * or model error rejects the call, and that frame shows nothing. `options` says whether the
     * tilted retry runs on this frame and where its focus is.
     */
    analyze(frame: Frame, videoTimeSec?: number, options?: AnalyzeOptions): Promise<FrameAnalysis>;
    /**
     * Zero-detector lazy hover query against the latest cached frame and its detector boxes.
     * Embeds ONLY uncached faces in `focusGroup(cached.faces, focus)` (0 embeddings on cache hit
     * or off-card points; ~1 face on a newly hovered card). Returns null when no frame is cached.
     */
    hoverCached(focus: {
        x: number;
        y: number;
    } | null, overrides?: Partial<AnalyzeOptions>): Promise<FrameAnalysis | null>;
    /**
     * Phase-2 incremental ambient recognition pass (`ambientMode: "recognized-idle"`). Processes up
     * to `maxFaces` pending off-pointer faces per idle slice, reusing the 16x16 crop-diff cache for
     * unchanged cards and embedding only changed ones. Returns the updated `FrameAnalysis`, or null
     * when no pending ambient faces remain.
     */
    stepAmbientIdle(maxFaces?: number): Promise<FrameAnalysis | null>;
    private assembleAnalysis;
    private boxResults;
}
