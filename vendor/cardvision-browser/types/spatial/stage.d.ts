import { type StageResult } from "../geometric/fusion.js";
import { type SpatialCardStore, type SpatialHeader, type SpatialIndex } from "./index.js";
export interface SpatialConfig {
    readonly embeddingTopK: number;
    readonly maskedEmbeddingTopK?: number;
    readonly topKCells: number;
    readonly topKFraction: number;
    readonly neighborhoodRadius: number;
    readonly minEvidence: number;
    readonly fullEvidence: number;
    readonly minRawScore?: number;
    readonly weight: number;
    readonly penalty: number;
    readonly baseline: "median" | "none";
    readonly reorder: boolean;
    readonly belowAccept: boolean;
    readonly sources: readonly string[] | null;
}
export declare const DEFAULT_SPATIAL_CONFIG: Readonly<Required<SpatialConfig>>;
/** Parse a spatial settings JSON object into a validated `SpatialConfig`. */
export declare function parseSpatialConfig(raw: unknown): SpatialConfig;
export declare class SpatialStage {
    readonly config: SpatialConfig;
    readonly index: SpatialHeader;
    readonly store: SpatialCardStore;
    private readonly position;
    private readonly scales;
    private readonly scaleNbrs;
    private readonly cellsCount;
    private readonly weightSum;
    constructor(indexOrStore: SpatialIndex | SpatialCardStore, config?: SpatialConfig);
    get reorder(): boolean;
    applies(sourceType: string | null, accepted: boolean): boolean;
    fusedScore(cosine: number, evidence: number, rawScore?: number): number;
    private hasAnyVisible;
    /**
     * Async variant of `verifyFeatures` that prefetches any uncached top-K candidate slices from a
     * lazy `SpatialCardStore` (e.g., `LazyRangeSpatialIndex`) before scoring. No extra work for an
     * eager `SpatialIndex`.
     */
    verifyFeaturesAsync(spatialChw: Float32Array, ranked: ReadonlyArray<{
        cardId: string;
        cosine: number;
    }>, offset?: number, srcGridH?: number, srcGridW?: number, visibilityMask?: Float32Array | Uint8Array | null): Promise<StageResult>;
    /**
     * Verify the top-K ranked cards using a single crop's `[C, H, W]` spatial feature map
     * (starting at `offset` inside a batched Float32Array). Supports both v1 single-scale and
     * v2 multi-scale indices (with masked pooling to each scale) as well as a tri-state
     * `visibilityMask` (`null` = unmasked, all-zeros = insufficient visibility abstain).
     */
    verifyFeatures(spatialChw: Float32Array, ranked: ReadonlyArray<{
        cardId: string;
        cosine: number;
    }>, offset?: number, srcGridH?: number, srcGridW?: number, visibilityMask?: Float32Array | Uint8Array | null): StageResult;
    private poolQueryAndMask;
    private scoreScale;
    private scoreCandidates;
}
