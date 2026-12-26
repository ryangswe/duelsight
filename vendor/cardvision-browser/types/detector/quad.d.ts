import type { AABB, Point, Quad, Rect } from "../boxes.js";
import type { Frame } from "./detector.js";
/** Columns before class scores in a quad detector output: cx, cy, w, h, x0..y3, obj. */
export declare const QUAD_BOX_COLUMNS = 13;
/** Column names for the 4 quad corners in `detector.decode.output.columns`. */
export declare const QUAD_CORNER_COLUMNS: readonly ["x0", "y0", "x1", "y1", "x2", "y2", "x3", "y3"];
/** Area of a simple polygon given as `[x, y]` vertices. */
export declare function polygonArea(poly: readonly Point[]): number;
/**
 * Return a 4-corner quad wound clockwise in y-down image coordinates, and when `isCard` is true,
 * rolled so `p0 -> p1` is always a short edge.
 */
export declare function canonicalizeQuad(quad: Quad, isCard?: boolean): Quad;
/** Enclosing axis-aligned bounding box of a 4-corner quad. */
export declare function quadAabb(quad: Quad): AABB;
/** Signed tilt angle in `(-45, 45]` degrees from the card's long edge. */
export declare function quadTiltDeg(quad: Quad): number;
/** Rotated rectangle `{ cx, cy, w, h, angle }` derived from a 4-corner quad. */
export declare function quadRect(quad: Quad): Rect;
/** Return true iff the 4 corners are finite, strictly convex, and have area >= `minArea`. */
export declare function isConvexQuad(quad: Quad, minArea?: number): boolean;
/** Whether `(x, y)` lies inside (or on the boundary of) a strictly convex quad. */
export declare function pointInQuad(x: number, y: number, quad: Quad): boolean;
/** Exact quad intersection over union via Sutherland-Hodgman clipping (repairs bowties safely). */
export declare function quadIou(q1: Quad, q2: Quad): number;
/** Fraction of `targetQuad` area covered by `occluderQuad` via Sutherland-Hodgman clipping. */
export declare function quadCoverFrac(targetQuad: Quad, occluderQuad: Quad): number;
/**
 * Greedy polygon NMS in descending score order with separate card and hand caps.
 * Cards suppress each other across classes up to `maxProposals`; when `handClass` is non-null,
 * hands suppress only hands up to `maxHandProposals` and never suppress or evict cards.
 */
export declare function quadNms(quads: readonly Quad[], scores: readonly number[], classes: readonly number[], iouThreshold: number, maxProposals: number, handClass?: number | null, maxHandProposals?: number): number[];
/**
 * Solve the 3x3 projective homography `H` (row-major, `h22 = 1`) mapping `src[k] -> dst[k]`
 * using float64 Gaussian elimination with partial pivoting (mirrors Python `solve_homography`).
 */
export declare function solveHomography(src: Quad, dst: Quad): Float64Array | null;
/**
 * Perspective-rectify `quad` from an RGBA frame into an `outSize x outSize` upright RGBA image.
 * Canonicalizes the quad to clockwise short-edge-first (when `isCard` is true) and bilinearly
 * samples with edge-replicate clamping. Mirrors Python `warp_quad_rgb`.
 */
export declare function warpQuadRgba(frame: Frame, quad: Quad, outSize?: number, isCard?: boolean): {
    rgba: Uint8ClampedArray;
    width: number;
    height: number;
};
