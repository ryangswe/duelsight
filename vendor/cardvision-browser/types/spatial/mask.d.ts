import type { AABB, Quad } from "../boxes.js";
import type { Orientation } from "../recognition.js";
/** Minimum fraction of unoccluded grid cells required to activate a hand visibility mask. */
export declare const DEFAULT_MIN_VISIBLE_FRACTION = 0.15;
/** One frame-space occluder region (typically a `cls === 2` hand detection). */
export interface OccluderRegion {
    readonly aabb: AABB;
    readonly quad?: Quad;
}
export interface VisibilityMaskOptions {
    readonly faceQuad?: Quad;
    /** Counter-clockwise quarter turns (`0..3`) applied to the upright crop tensor (`rotateTensor90`). */
    readonly orientation?: Orientation;
    readonly minVisibleFraction?: number;
}
/**
 * Compute a tri-state `gridH * gridW` row-major visibility mask (`1` visible, `0` occluded) in the
 * recognizer's oriented spatial grid coordinates:
 * - `null` when no occluder overlaps any cell center (clear / unmasked);
 * - an all-zeros `Float32Array` when fewer than `minVisibleFraction` of cells remain visible
 *   (insufficient visibility -> `SpatialStage` abstains instead of scoring occluded pixels);
 * - a mixed `0`/`1` mask rotated by `orientation` CCW quarter turns otherwise.
 */
export declare function computeHandVisibilityMask(faceBox: AABB, occluders: readonly OccluderRegion[], gridH: number, gridW: number, opts?: VisibilityMaskOptions): Float32Array | null;
