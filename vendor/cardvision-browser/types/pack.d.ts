export declare const PACK_SCHEMA_VERSION: 1;
export declare const UNIVERSAL_MODEL_PROFILE: "universal-v0.20";
export declare const PACK_LIMITS: Readonly<{
    manifestBytes: number;
    catalogBytes: number;
    bankBytes: number;
    spatialBytes: number;
}>;
export declare const PACK_ACCEPT_BOUNDS: Readonly<{
    tauMin: 0.4;
    tauMax: 0.95;
    deltaMin: 0.01;
    deltaMax: 0.3;
}>;
export type PackErrorCode = "UNKNOWN_SCHEMA_VERSION" | "INVALID_SCHEMA" | "FORBIDDEN_FIELD" | "PACK_ID_SPOOF" | "XSS_MARKUP" | "UNSAFE_URL" | "PATH_TRAVERSAL" | "MIXED_URL_PATH" | "FORBIDDEN_ONNX_ASSET" | "UNSUPPORTED_ART_MODE" | "STREAM_MATCHER_LIMIT" | "ACCEPT_BOUNDS" | "DUPLICATE_MODEL_PROFILE" | "UNKNOWN_MODEL_PROFILE" | "BYTE_CAP_EXCEEDED" | "BYTE_MISMATCH" | "BAD_SHA256" | "ALLOCATION_BOMB" | "ASSET_MISMATCH" | "CORS_MISSING" | "FETCH_ERROR";
export interface PackIssue {
    readonly code: PackErrorCode;
    readonly path: string;
    readonly message: string;
}
export type PackCardFormat = "standard" | "japanese";
export type PackMode = "remote" | "local";
export interface PackCatalogRef {
    readonly url?: string;
    readonly path?: string;
    readonly sha256: string;
    readonly bytes: number;
    readonly cardCount?: number;
}
export interface PackBankEntry {
    readonly modelProfile: string;
    readonly recognizerId: string;
    readonly dim: number;
    readonly url?: string;
    readonly path?: string;
    readonly sha256: string;
    readonly bytes: number;
    readonly spatialUrl?: string;
    readonly spatialPath?: string;
    readonly spatialSha256?: string;
    readonly spatialBytes?: number;
    readonly acceptTau: number;
    readonly acceptDelta: number;
    readonly rotationRetry?: boolean;
}
export interface PackStreamMatchers {
    readonly twitchCategories: readonly string[];
    readonly youtubeTitlePatterns: readonly string[];
}
export interface PackManifestV1 {
    readonly schemaVersion: typeof PACK_SCHEMA_VERSION;
    readonly packId: string;
    readonly displayName: string;
    readonly shortName: string;
    readonly version: string;
    readonly cardFormat: PackCardFormat;
    readonly languages: readonly string[];
    readonly catalog: PackCatalogRef;
    readonly banks: readonly PackBankEntry[];
    readonly art: {
        readonly mode: "namesOnly" | "optIn";
    };
    readonly streamMatchers: PackStreamMatchers;
    readonly homepage: string | null;
    readonly license: string;
}
export interface PackValidateOptions {
    readonly expectedPackId?: string;
    readonly reservedPackIds?: Iterable<string>;
    readonly expectedMode?: PackMode;
    readonly modelProfile?: string;
    readonly allowOptInArt?: boolean;
}
export interface PackValidationResult {
    readonly ok: boolean;
    readonly mode: PackMode | null;
    readonly issues: readonly PackIssue[];
    readonly manifest: PackManifestV1 | null;
}
/** Clamp accept thresholds to safe client bounds. */
export declare function clampPackAccept(tau: number, delta: number): {
    acceptTau: number;
    acceptDelta: number;
};
/** Validate an HTTPS URL against SSRF, raw IPs, local hosts, XSS schemes, traversal, and .onnx. */
export declare function validatePackHttpsUrl(url: unknown, path: string, opts?: {
    maxLength?: number;
    forbidOnnx?: boolean;
}): PackIssue | null;
/** Validate a local pack file reference: flat relative basename only, zero traversal or schemes. */
export declare function validatePackLocalPath(value: unknown, path: string, opts?: {
    forbidOnnx?: boolean;
}): PackIssue | null;
/** Validate a parsed `tabletopcv-pack.json` object against Pack v1 schema and security rules. */
export declare function validatePackManifest(raw: unknown, opts?: PackValidateOptions): PackValidationResult;
/** Pick the bank entry matching `modelProfile`, or return a structured `UNKNOWN_MODEL_PROFILE` issue. */
export declare function selectPackBank(manifest: PackManifestV1, modelProfile: string): {
    ok: true;
    bank: PackBankEntry;
} | {
    ok: false;
    issue: PackIssue;
};
/** Return every distinct `https://host[:port]` asset origin referenced by a Pack v1 manifest
 *  before any binary is fetched (excludes informational `homepage`). Local packs return `[]`. */
export declare function packOrigins(manifest: PackManifestV1): string[];
/** Deterministic NFKC + case-fold plain substring match (zero RegEx). */
export declare function matchStreamTitle(matchers: PackStreamMatchers, input: {
    twitchCategory?: string | null;
    youtubeTitle?: string | null;
}): boolean;
/** Verify catalog bytes (cap, size, SHA-256, catalog schema, card text XSS checks). */
export declare function validatePackCatalog(bytes: Uint8Array, catalogRef: PackCatalogRef, digestSha256Hex?: (buf: ArrayBuffer) => Promise<string>): Promise<{
    issues: PackIssue[];
    cardIds: string[] | null;
}>;
/** Verify bank bytes (cap, size, SHA-256, pre-allocation binary header checks, dim/model parity). */
export declare function validatePackBankBytes(bytes: Uint8Array, bankRef: PackBankEntry, opts?: {
    catalogCardIds?: Iterable<string>;
    digestSha256Hex?: (buf: ArrayBuffer) => Promise<string>;
}): Promise<PackIssue[]>;
/** Verify spatial.bin bytes (cap, size, SHA-256, pre-allocation header bounds, bankSha256 binding). */
export declare function validatePackSpatialBytes(bytes: Uint8Array, bankRef: PackBankEntry, digestSha256Hex?: (buf: ArrayBuffer) => Promise<string>): Promise<PackIssue[]>;
export interface FetchVerifiedPackOptions {
    readonly maxBytes: number;
    readonly expectedBytes?: number;
    readonly expectedSha256?: string;
    readonly requireCorsWildcard?: boolean;
    readonly forbidOnnx?: boolean;
    readonly fetchFn?: typeof fetch;
    readonly digestSha256Hex?: (buf: ArrayBuffer) => Promise<string>;
}
/** Stream-fetch a remote pack asset, enforcing HTTPS-only redirects, decoded byte caps,
 *  CORS validation (`mode: "cors"`), exact byte length, and SHA-256 before returning. */
export declare function fetchVerifiedPackBytes(url: string, path: string, opts: FetchVerifiedPackOptions): Promise<{
    ok: true;
    bytes: Uint8Array;
    finalUrl: string;
} | {
    ok: false;
    issue: PackIssue;
}>;
