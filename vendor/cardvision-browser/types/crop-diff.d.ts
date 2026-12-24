import { type AABB } from "./boxes.js";
import type { Frame } from "./detector/detector.js";
export declare const CROP_SIG_SIDE = 16;
export declare const CROP_SIG_LEN: number;
export declare const DEFAULT_CROP_DIFF_THRESHOLD = 4;
export declare const DEFAULT_CROP_MATCH_IOU = 0.75;
/** Sample a 16x16 BT.601 luma signature inside `box` of `frame`. */
export declare function cropSignature16(frame: Frame, box: AABB): Uint8Array;
/** Mean Absolute Difference between two 16x16 crop signatures (0..255 luma scale). */
export declare function cropSignatureMad(a: Uint8Array, b: Uint8Array): number;
/** Bounded per-box 16x16 crop-diff cache matched by spatial IoU and luma MAD. */
export declare class CropDiffCache<T> {
    readonly threshold: number;
    readonly matchIou: number;
    readonly maxEntries: number;
    private entries;
    constructor(threshold?: number, matchIou?: number, maxEntries?: number);
    get size(): number;
    /** Find a cached value whose box overlaps `box` by at least `matchIou` and whose 16x16
     *  signature is within `threshold` MAD. Returns null on miss. */
    lookup(box: AABB, sig: Uint8Array): T | null;
    /** Store or replace the entry overlapping `box`. */
    put(box: AABB, sig: Uint8Array, value: T): void;
    /** Clear all cached crop entries (seek, discontinuity, new release/stage). */
    reset(): void;
}
