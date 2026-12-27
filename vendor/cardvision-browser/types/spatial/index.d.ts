export declare const SPATIAL_MAGIC_PREFIX = "CVSPAT\0";
export declare const SPATIAL_FORMAT_VERSION = 1;
export declare const SPATIAL_FORMAT_VERSION_V2 = 2;
export declare const SPATIAL_KIND = "spatial-index";
export declare const DEFAULT_Q2_THRESHOLD = 0.14;
/** Pre-allocation bounds preventing untrusted spatial headers from triggering huge allocations. */
export declare const MAX_SPATIAL_HEADER_BYTES: number;
export declare const MAX_SPATIAL_CARDS = 250000;
export declare const MAX_SPATIAL_SCALES = 8;
export declare const MAX_SPATIAL_GRID_SIDE = 64;
export declare const MAX_SPATIAL_CHANNELS = 4096;
export declare const MAX_SPATIAL_STRIDE: number;
export declare const MAX_SPATIAL_TOTAL_BYTES: number;
export type SpatialBits = 1 | 2 | 8;
export interface SpatialScale {
    readonly gridH: number;
    readonly gridW: number;
    readonly channels: number;
    readonly bits: SpatialBits;
    readonly threshold: number;
    readonly weight: number;
    readonly channelMedian: Float32Array | null;
    /** Byte offset of this scale inside one card's contiguous payload record. */
    readonly offset: number;
    /** Byte size of this scale for one card. */
    readonly stride: number;
}
export interface SpatialHeader {
    readonly header: Readonly<Record<string, unknown>>;
    readonly formatVersion: 1 | 2;
    readonly scales: readonly SpatialScale[];
    readonly cardIds: readonly string[];
    readonly gridH: number;
    readonly gridW: number;
    readonly channels: number;
    readonly bits: SpatialBits;
    readonly threshold: number;
    readonly channelMedian: Float32Array | null;
    readonly stride: number;
    readonly payloadOffset: number;
    readonly totalBytes: number;
    readonly bankSha256: string | null;
    readonly artVersions: ReadonlyMap<string, string>;
}
export interface SpatialIndex extends SpatialHeader {
    readonly payload: Uint8Array;
}
/** Synchronous or lazy-async provider of per-card quantized spatial payloads. */
export interface SpatialCardStore extends SpatialHeader {
    /** Ensure the requested card positions are loaded locally (no-op for eager indices;
     *  HTTP 206 Range fetch for `LazyRangeSpatialIndex`). */
    ensurePositions?(positions: readonly number[]): Promise<void>;
    /** Raw quantized card payload (`stride` bytes) for `position`, or null if not loaded. */
    cardPayload(position: number): Uint8Array | null;
}
/** Wrap an eager `SpatialIndex` as a `SpatialCardStore` with zero payload copies. */
export declare function eagerSpatialStore(index: SpatialIndex): SpatialCardStore;
/** Whether a spatial index header matches the release's bank (`bankSha256` and card IDs).
 *  Returns a human-readable mismatch reason, or null when compatible. */
export declare function spatialBankMismatch(header: Pick<SpatialHeader, "bankSha256" | "cardIds">, bankSha256: string, bankIds: readonly string[]): string | null;
/** Whether a spatial index header is compatible with a recognizer's `[C, H, W]` spatial output.
 *  - v1 (`CVSPAT\0\x01`): requires exact `[C, H, W]` equality.
 *  - v2 (`CVSPAT\0\x02`): every scale must match `C` and evenly divide `[H, W]` (matching `poolSpatialCells`).
 *  Returns a human-readable mismatch reason, or null when compatible. */
export declare function spatialShapeMismatch(header: Pick<SpatialHeader, "formatVersion" | "scales" | "channels" | "gridH" | "gridW">, shape: readonly [number, number, number]): string | null;
/** Whether `bytes` begins with the `CVSPAT\0` spatial-index magic. */
export declare function isSpatialIndex(bytes: Uint8Array): boolean;
/** Exact byte stride of one card payload. */
export declare function spatialBytesPerCard(gridH: number, gridW: number, channels: number, bits: SpatialBits): number;
/** Inclusive-start, exclusive-end byte range in the `spatial.bin` file for HTTP Range fetches. */
export declare function spatialCardByteRange(index: Pick<SpatialIndex, "payloadOffset" | "stride" | "cardIds">, position: number): {
    start: number;
    end: number;
};
/** Convert `[C, H, W]` spatial features (starting at `offset`) into L2-normalized `[H*W, C]` cells. */
export declare function normalizeSpatialChw(chw: Float32Array, channels: number, gridH: number, gridW: number, offset?: number): Float32Array;
/** Average-pool L2-normalized `[srcH*srcW, channels]` cells to `[dstH*dstW, channels]` unit cells.
 *  Matches Python `cardvision.spatial.index.pool_spatial_cells`. */
export declare function poolSpatialCells(cells: Float32Array, srcH: number, srcW: number, dstH: number, dstW: number, channels: number): Float32Array;
/** Decode one quantized card payload into L2-normalized `[H*W, C]` float32 cells. */
export declare function decodeSpatialCard(payload: Uint8Array, offset: number, gridH: number, gridW: number, channels: number, bits: SpatialBits): Float32Array;
/** Parse and validate only the prefix + UTF-8 JSON header of a `spatial.bin` buffer (v1 or v2).
 *  Allows HTTP 206 Range readers to inspect metadata and byte ranges without downloading payloads. */
export declare function parseSpatialHeader(bytes: Uint8Array): SpatialHeader;
/** Parse and validate a complete `spatial.bin` binary buffer. */
export declare function parseSpatialIndex(bytes: Uint8Array): SpatialIndex;
