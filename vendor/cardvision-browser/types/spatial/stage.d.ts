import { type StageResult } from "../geometric/fusion.js";
import { type SpatialCardStore, type SpatialHeader, type SpatialIndex } from "./index.js";
export interface SpatialConfig {
    readonly embeddingTopK: number;
    readonly topKCells: number;
    readonly neighborhoodRadius: number;
    readonly minEvidence: number;
    readonly fullEvidence: number;
    readonly weight: number;
    readonly penalty: number;
    readonly baseline: "median" | "none";
    readonly reorder: boolean;
    readonly belowAccept: boolean;
    readonly sources: readonly string[] | null;
}
export declare const DEFAULT_SPATIAL_CONFIG: Readonly<SpatialConfig>;
/** Parse a spatial settings JSON object into a validated `SpatialConfig`. */
export declare function parseSpatialConfig(raw: unknown): SpatialConfig;
export declare class SpatialStage {
    readonly config: SpatialConfig;
    readonly index: SpatialHeader;
    readonly store: SpatialCardStore;
    private readonly position;
    private readonly nbrs;
    private readonly cellsCount;
    private readonly topKCells;
    constructor(indexOrStore: SpatialIndex | SpatialCardStore, config?: SpatialConfig);
    get reorder(): boolean;
    applies(sourceType: string | null, accepted: boolean): boolean;
    fusedScore(cosine: number, evidence: number): number;
    /**
     * Async variant of `verifyFeatures` that prefetches any uncached top-K candidate slices from a
     * lazy `SpatialCardStore` (e.g., `LazyRangeSpatialIndex`) before scoring. No extra work for an
     * eager `SpatialIndex`.
     */
    verifyFeaturesAsync(spatialChw: Float32Array, ranked: ReadonlyArray<{
        cardId: string;
        cosine: number;
    }>, offset?: number): Promise<StageResult>;
    /**
     * Verify the top-K ranked cards using a single crop's `[C, H, W]` spatial feature map
     * (starting at `offset` inside a batched Float32Array). Pure CPU, ~0.15 ms for K=5 on 8x8x48.
     */
    verifyFeatures(spatialChw: Float32Array, ranked: ReadonlyArray<{
        cardId: string;
        cosine: number;
    }>, offset?: number): StageResult;
    private scoreCandidates;
}
