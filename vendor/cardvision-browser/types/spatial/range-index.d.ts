import { type SpatialBits, type SpatialCardStore, type SpatialScale } from "./index.js";
export interface LazySpatialOptions {
    fetchFn?: typeof fetch;
    sha256Hex?: (bytes: ArrayBuffer) => Promise<string>;
    /** Expected SHA-256 of the full `spatial.bin` file (verified whenever a full 200 OK response is received). */
    expectedSha256?: string;
    /** Release bank SHA-256 + card IDs to verify binding on open. */
    bankSha256?: string;
    bankIds?: readonly string[];
    /** Size of the initial Range probe in bytes (default 64 KiB, covers header for ~2,500+ cards). */
    initialProbeBytes?: number;
    /** Per-request network timeout in ms (default 15 s). */
    timeoutMs?: number;
    /** Maximum card slices cached in memory in Range mode (default 512). */
    maxCacheCards?: number;
}
export declare class LazyRangeSpatialIndex implements SpatialCardStore {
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
    private readonly url;
    private readonly fetchFn;
    private readonly sha256Hex;
    private readonly expectedSha256;
    private readonly timeoutMs;
    private readonly maxCacheCards;
    private eagerPayload;
    private readonly cache;
    private _mode;
    private _fetchedBytes;
    private _rangeRequests;
    private constructor();
    get mode(): "range" | "eager";
    get fetchedBytes(): number;
    get rangeRequests(): number;
    get cachedCards(): number;
    private fetchRange;
    private cacheCard;
    private seedTrailingCardsFromProbe;
    /** Open a remote `spatial.bin` by probing only its header (with transparent 200 OK fallback). */
    static open(url: string | URL, options?: LazySpatialOptions): Promise<LazyRangeSpatialIndex>;
    ensurePositions(positions: readonly number[]): Promise<void>;
    cardPayload(position: number): Uint8Array | null;
}
