import type { Frame } from "./detector/detector.js";
export declare const TILE_COLS = 8;
export declare const TILE_ROWS = 6;
/** Default per-tile MAD threshold (0..255 luma scale) below which a frame is treated as static. */
export declare const DEFAULT_TILE_MAD_THRESHOLD = 3;
export interface TileMadResult {
    /** Largest per-tile Mean Absolute Difference across the 8x6 grid (Infinity on first frame or resize). */
    maxTileMad: number;
    /** True when the frame matched the previous signature within the configured threshold. */
    staticFrame: boolean;
}
/** Normalized `[0..1]` rectangle on the video frame. */
export interface NormalizedTileRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** Build a 48-tile boolean mask marking tiles whose area overlaps `excludeRects` by `>= 0.5`. */
export declare function excludedTileMask(excludeRects?: readonly NormalizedTileRect[]): Uint8Array | null;
/** Sample 4x4 luma points per tile across an 8x6 grid into a flat Uint8Array of 768 bytes. */
export declare function tileSignature(frame: Frame): Uint8Array;
/** Largest per-tile Mean Absolute Difference between two 8x6 signatures, skipping tiles marked in `excludeMask`. */
export declare function maxTileMadOf(a: Uint8Array, b: Uint8Array, excludeMask?: Uint8Array | null): number;
/** Stateful 8x6 Tile-Max MAD gate tracking the last analyzed frame's signature. */
export declare class TileMadGate {
    readonly threshold: number;
    private lastSig;
    private lastWidth;
    private lastHeight;
    constructor(threshold?: number);
    /** Compare `frame` against the last committed frame. Does NOT commit until `commit` is called
     *  (or `observe` is called, which commits automatically on non-static frames). */
    check(frame: Frame, excludeRects?: readonly NormalizedTileRect[]): TileMadResult & {
        signature: Uint8Array;
    };
    /** Record `signature` as the reference frame after an analysis completes. */
    commit(signature: Uint8Array, width: number, height: number): void;
    /** Check and automatically commit when the frame is not static. */
    observe(frame: Frame, excludeRects?: readonly NormalizedTileRect[]): TileMadResult;
    /** Forget the reference frame (seek, discontinuity, new source). */
    reset(): void;
}
