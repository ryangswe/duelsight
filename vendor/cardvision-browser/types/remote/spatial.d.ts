import type { LoadRequest } from "./choose.js";
export interface SpatialPointer {
    path: string;
    sha256: string;
    indexSha256: string;
}
export type SpatialField = {
    kind: "absent";
} | {
    kind: "malformed";
    key: string;
} | {
    kind: "pointer";
    spatial: SpatialPointer;
};
/** Where a spatial index binary may live on the settings origin. */
export declare const SPATIAL_INDEX_PATH: RegExp;
export declare const SPATIAL_TIMEOUT_MS = 10000;
/** The spatial settings JSON is a few hundred bytes; cap well above normal size. */
export declare const SPATIAL_MAX_BYTES: number;
/** The `spatial` part of a settings file's `release` (or `releases[]` entry), as written. */
export declare function parseSpatialPointer(release: unknown): SpatialField;
export interface SpatialRemoteDeps {
    fetch: typeof fetch;
    sha256Hex(bytes: ArrayBuffer): Promise<string>;
    settingsUrl: string;
    timeoutMs?: number;
}
export type SpatialCheck = {
    ok: true;
    url: string;
    indexSha256: string;
} | {
    ok: false;
    reason: "spatial-setting" | "spatial-absent" | `spatial-malformed:${string}` | "spatial-unreachable" | "spatial-sha" | "spatial-shape";
};
/** Rules S1 and S2: the spatial stage's part of a remote release load request, or why it is off. */
export declare function checkRemoteSpatial(field: SpatialField, stageOn: boolean, deps: SpatialRemoteDeps): Promise<SpatialCheck>;
/** Bundled fallback request when falling back from a remote release: keeps bundled spatial only if
 *  the remote pointer named the same spatial index SHA-256 (or had none). */
export declare function spatialFallbackRequest(bundled: LoadRequest, field: SpatialField): LoadRequest;
/** Log line for a remote release's spatial stage decision. */
export declare function spatialLine(name: string, pointer: string, check: SpatialCheck): string;
