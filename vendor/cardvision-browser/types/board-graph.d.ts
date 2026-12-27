import type { Quad } from "./boxes.js";
import type { Frame } from "./detector/detector.js";
import { type FrameAnalysis } from "./pipeline.js";
export type BoardTrackState = "TENTATIVE" | "VISIBLE" | "MOVING" | "OCCLUDED_BY" | "MISSING" | "REMOVED";
export type TrackProvenance = "observed" | "carried" | "backfilled";
export declare const DETECTOR_HAND_CLASS = 2;
/** Pixel-space `[x, y, width, height]` bounding box. */
export type PixelBox = readonly [number, number, number, number];
export interface BoardCandidate {
    readonly identity: string;
    readonly cardId: string;
    readonly name: string | null;
    readonly similarity: number;
    readonly priorBoost?: number;
}
export interface BoardObservation {
    readonly detIndex: number;
    readonly box: PixelBox;
    readonly detScore: number;
    readonly cls?: number;
    readonly quad?: Quad | null;
    readonly tiltDeg?: number | null;
    readonly orientation?: number | null;
    readonly topCandidates?: readonly BoardCandidate[];
    readonly top1Sim?: number;
    readonly margin?: number;
    readonly rawAccepted?: boolean;
    readonly embedding?: Float32Array | readonly number[] | null;
    readonly overlapFrac?: number;
    readonly overlapDetIndices?: readonly number[];
    readonly glareFrac?: number | null;
    readonly sharpness?: number | null;
    readonly hazeContrast?: number | null;
    readonly motionScore?: number;
    readonly qualityScore?: number;
    readonly usedSpatialEscalation?: boolean;
}
export interface ArchetypeCatalogOptions {
    readonly bankSize: number;
    readonly boost?: number;
    readonly maxTagFrac?: number;
    readonly minCleanSeeds?: number;
    readonly maxActiveTags?: number;
    readonly cleanSeedTau?: number;
    readonly cleanSeedDelta?: number;
}
export interface ZonePrior {
    readonly name: string;
    /** Normalized `[x0, y0, x1, y1]` in `[0, 1]` frame coordinates. */
    readonly rect: readonly [number, number, number, number];
    readonly identities: readonly string[] | ReadonlySet<string>;
    readonly boost?: number;
    readonly offlistPenalty?: number;
}
export interface BoardStepOptions {
    readonly handBoxes?: readonly PixelBox[];
    readonly frameSize?: readonly [number, number];
}
export interface BoardGraphConfig {
    tauSingle?: number;
    deltaSingle?: number;
    fastLockMaxGlare?: number;
    fastLockMinSharpness?: number;
    fastLockMinHaze?: number;
    tauConsensus?: number;
    deltaConsensus?: number;
    minConsensusObs?: number;
    poolQualityPower?: number;
    poolTopK?: number;
    poolMissingFloor?: number;
    minPoolWeight?: number;
    moveVelFrac?: number;
    motionHandThresh?: number;
    handCoverThresh?: number;
    settleFramesNeeded?: number;
    partialOccThresh?: number;
    buriedCoverThresh?: number;
    maxCardOccludedSec?: number;
    replacementClearSec?: number;
    maxHandOccludedSec?: number;
    emptyRemoveSec?: number;
    blinkMaxSec?: number;
    patchStillThresh?: number;
    matchMemoryBoost?: number;
    decklistIdentities?: readonly string[] | ReadonlySet<string> | null;
    decklistBoost?: number;
    decklistOfflistPenalty?: number;
    zonePriors?: readonly ZonePrior[];
    priorAmbiguityGated?: boolean;
    maxTotalPriorBoost?: number;
    minRawSimForLock?: number;
    includeBacks?: boolean;
    clearMatchSeenOnDiscontinuity?: boolean;
    discontinuityForwardSec?: number;
    /** Strictly opt-in VOD history buffering; false (default) keeps bounded O(active) memory. */
    recordHistory?: boolean;
    /** Bound retained removed-track entries in live mode (`recordHistory: false`). Default 256. */
    maxRemovedTracks?: number;
}
export declare const DEFAULT_BOARD_GRAPH_CONFIG: Readonly<Required<Omit<BoardGraphConfig, "decklistIdentities" | "zonePriors">>> & {
    readonly decklistIdentities: null;
    readonly zonePriors: readonly ZonePrior[];
};
export interface TrackSnapshot {
    readonly frameIndex: number;
    readonly tSec: number;
    readonly trackId: string;
    readonly cls: number;
    readonly state: BoardTrackState;
    readonly provenance: TrackProvenance;
    readonly box: readonly [number, number, number, number];
    readonly quad: Quad | null;
    readonly occludedBy: readonly string[];
    readonly occludedByTrackIds: readonly string[];
    readonly occlusionReasons: readonly string[];
    readonly lockedCardId: string | null;
    readonly lockedName: string | null;
    readonly lockedIdentity: string | null;
    readonly lockConfidence: number;
    readonly rawConfidence: number;
    readonly confirmed: boolean;
    readonly movingDebounced: boolean;
    readonly rawTopId: string | null;
    readonly rawTopName: string | null;
    readonly rawAccepted: boolean;
    readonly qualityScore: number;
    readonly overlapFrac: number;
    readonly motionScore: number;
    readonly propagatedBackward: boolean;
    readonly detIndex: number | null;
}
export interface BoardStepResult {
    readonly frameIndex: number;
    readonly tSec: number;
    readonly discontinuity: boolean;
    readonly tracks: readonly TrackSnapshot[];
    readonly byDetIndex: ReadonlyMap<number, TrackSnapshot>;
}
/** Compatible with `browser/demo/inspector-core.ts#BoardTrackHint`. */
export interface BoardTrackInspectorHint {
    state: BoardTrackState;
    trackId?: string;
    occludedBy?: string | null;
    movingDebounced?: boolean;
    confirmed?: boolean;
}
/** Serialize one `TrackSnapshot` into the Python/TS-aligned JSON schema. */
export declare function trackSnapshotToJson(s: TrackSnapshot): Record<string, unknown>;
/** Intersection over union of two `[x, y, w, h]` boxes. */
export declare function boxIou(a: PixelBox, b: PixelBox): number;
/** Fraction of `target` area covered by `occluder`. */
export declare function boxCoverFrac(target: PixelBox, occluder: PixelBox): number;
/** Minimum-cost gated assignment padded with per-row unmatched dummy columns at `maxCost`.
 *  Matches Python `cardvision.infer.board_graph.solve_gated_assignment`. */
export declare function solveGatedAssignment(cost: readonly (readonly number[])[], maxCost?: number): Array<[number, number]>;
/** Exact minimum-cost rectangular assignment (Kuhn-Munkres / Jonker-Volgenant potentials).
 *  Matches Python `cardvision.infer.board_graph.solve_assignment`. */
export declare function solveAssignment(cost: readonly (readonly number[])[]): Array<[number, number]>;
/** Build `BoardObservation` items from a `Pipeline.analyze(...)` `FrameAnalysis`. */
export declare function observationsFromAnalysis(analysis: FrameAnalysis, identityOf?: (cardId: string) => string): BoardObservation[];
/** Convert a `BoardStepResult` into the `Map<activeBoxIndex, BoardTrackHint>` expected by `buildFrameInspection`. */
export declare function boardTrackHintsFromStep(step: BoardStepResult): Map<number, BoardTrackInspectorHint>;
export declare class BoardGraph {
    readonly config: Readonly<Required<BoardGraphConfig>>;
    private readonly tracks;
    private nextId;
    private frameIndex;
    private lastT;
    private prevLuma;
    private lumaBufs;
    private lumaSlot;
    private readonly matchSeen;
    private decklistIdentities;
    private decklistBoost;
    private decklistOfflistPenalty;
    private zonePriors;
    private archTagToIdents;
    private archIdentToTags;
    private archBoost;
    private archMinSeeds;
    private archMaxActive;
    private archCleanTau;
    private archCleanDelta;
    private readonly archVotes;
    private readonly archSeededTracks;
    private readonly removedOrder;
    private readonly frameAllBoxes;
    private readonly frameTimes;
    private readonly discontinuityFrames;
    constructor(config?: BoardGraphConfig);
    /** Hot-swap the Layer-3 decklist soft prior (e.g. when a streamer shares or changes deck). */
    setDecklistPrior(identities: readonly string[] | ReadonlySet<string> | null, opts?: {
        boost?: number;
        offlistPenalty?: number;
    }): void;
    /** Hot-swap Layer-3 spatial zone soft priors. */
    setZonePriors(priors: readonly ZonePrior[]): void;
    /** Enable opt-in narrow-tag auto-inferred archetype priors (zero user decklist).
     *  Tags covering more than `maxTagFrac * bankSize` identities are excluded automatically. */
    setArchetypeCatalog(tagToIdentities: ReadonlyMap<string, readonly string[] | ReadonlySet<string>> | Record<string, readonly string[] | ReadonlySet<string>> | null, opts?: ArchetypeCatalogOptions): void;
    private activeArchetypeIdentities;
    private recordArchetypeSeed;
    /** Clear accumulated match-seen and archetype prior state without dropping active tracks. */
    resetMatchMemory(): void;
    reset(): void;
    private markRemoved;
    private applyMatchPrior;
    private updateBelief;
    private resolveObservations;
    /** Process one frame causally and return live track states. */
    step(tSec: number, observations: readonly BoardObservation[], frame?: Frame | null, opts?: BoardStepOptions): BoardStepResult;
    private resolveOcclusionCycles;
    /** Offline bidirectional VOD propagation (requires `config.recordHistory === true`). */
    consolidateBidirectional(): Map<number, TrackSnapshot[]>;
}
