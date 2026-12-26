/** Compare two `x.y.z` versions (a manifest may also say `x.y` or `x.y.z.w`); missing parts are 0. */
export declare function compareVersions(a: string, b: string): number;
export interface ReleasePointer {
    id: string;
    path: string;
    sha256: string;
    minimumExtensionVersion: string;
    maximumExtensionVersion: string | null;
    requiresWebGpu?: boolean;
}
export interface SelectPointerOptions {
    /** Whether the running browser/device has a usable WebGPU adapter. Defaults to `false` so
     *  `requiresWebGpu: true` pointers are never selected unless capability is explicitly confirmed. */
    webGpuAvailable?: boolean;
}
export type PointerField = {
    kind: "absent";
} | {
    kind: "malformed";
    key: string;
} | {
    kind: "pointer";
    pointer: ReleasePointer;
};
/** The `release` field of the settings file, as written (null or undefined: absent). Unknown keys
 *  inside it are ignored; `geometric` is read by geometric.ts and is ignored here. */
export declare function parsePointer(raw: unknown): PointerField;
export interface RankedPointer {
    pointer: ReleasePointer;
    raw: unknown;
}
/**
 * Return eligible remote pointers in strict preference order for cascading remote selection:
 * when `webGpuAvailable` is true, the best matching `requiresWebGpu: true` tier comes first
 * (regardless of whether a non-WebGPU entry has a higher `minimumExtensionVersion` — retire an
 * older GPU tier with `maximumExtensionVersion`), followed by the best matching non-WebGPU
 * fallback tier from `releases[]` (or singular `release`).
 */
export declare function rankPointers(settings: {
    release?: unknown;
    releases?: unknown;
}, running: string, options?: SelectPointerOptions): RankedPointer[];
/** Parse an optional `releases[]` version-targeted array (falling back to singular `release`)
 *  and return the top-ranked pointer for `running` extension version: when `webGpuAvailable` is
 *  true, eligible `requiresWebGpu: true` tiers outrank non-WebGPU tiers, and within each tier the
 *  highest `minimumExtensionVersion` (then last entry) wins. Falls back to `release` when
 *  `releases` is absent, empty, or has no eligible entry. */
export declare function parsePointers(settings: {
    release?: unknown;
    releases?: unknown;
}, running: string, options?: SelectPointerOptions): PointerField;
/** Return the raw release object chosen by `parsePointers(settings, running, options)` so callers
 *  can read stage sub-blocks (`geometric`, `spatial`) from whichever `releases[]` entry (or `release`) won. */
export declare function selectPointerRaw(settings: {
    release?: unknown;
    releases?: unknown;
}, running: string, options?: SelectPointerOptions): unknown;
/** One release that failed in a way that will fail again (a bad document or file, a refusal by
 *  the runtime before it prepared the models): it is not tried again for SKIP_TTL_MS. */
export interface SkipEntry {
    id: string;
    sha256: string;
    reason: string;
    /** When it was recorded, ms since the epoch. */
    at: number;
}
export declare const SKIP_KEY = "releaseSkip";
export declare const FAILURE_KEY = "releaseFailures";
export declare const SKIP_TTL_MS: number;
/** Persistent counter of consecutive post-preparing runtime refusals for one `(id, sha256)` pointer. */
export interface FailureEntry {
    id: string;
    sha256: string;
    count: number;
    /** When the most recent refusal was recorded, ms since the epoch. */
    at: number;
}
/** The part of an extension's own local storage used here. */
export interface SkipStorage {
    get(keys: string): Promise<Record<string, unknown>>;
    set(items: Record<string, unknown>): Promise<void>;
    remove(keys: string): Promise<void>;
}
/** Read all valid skip entries in effect (supports both legacy single-object and multi-tier array
 *  storage under `SKIP_KEY`). Expired, future, or malformed entries are pruned on read. */
export declare function readSkips(storage: SkipStorage, now: number): Promise<SkipEntry[]>;
/** The primary skip entry in effect, or null. An entry 24 h old or more, from the future, or
 *  malformed is deleted on read. */
export declare function readSkip(storage: SkipStorage, now: number): Promise<SkipEntry | null>;
/** Record a release not to try again; replaces any prior entry. */
export declare function writeSkip(storage: SkipStorage, entry: SkipEntry): Promise<void>;
/** Add or refresh one skip entry while preserving other live entries (for multi-tier cascades so
 *  two failing remote tiers do not overwrite each other and ping-pong). */
export declare function addSkip(storage: SkipStorage, entry: SkipEntry, now?: number): Promise<SkipEntry[]>;
export type Decision = {
    source: "bundled";
    reason: string;
    pointer: ReleasePointer | null;
} | {
    source: "remote";
    pointer: ReleasePointer;
};
export interface DecideInput {
    field: PointerField;
    /** The running extension's version (manifest). */
    running: string;
    /** The bundled release's id. */
    bundledId: string;
    /** The skip entry in effect (readSkip), or null. */
    skip: SkipEntry | null;
    /** Whether the browser/device has a usable WebGPU adapter (default false). */
    webGpuAvailable?: boolean;
}
/** Which release to load, before anything is fetched. */
export declare function decide({ field, running, bundledId, skip, webGpuAvailable }: DecideInput): Decision;
/**
 * The skip-list's clearing: the entry goes when the field is absent, or when the pointer names another
 * (id, sha256), so that a later move back to the skipped release is tried again. Returns the entry
 * still in effect.
 */
export declare function clearStaleSkip(storage: SkipStorage, field: PointerField, skip: SkipEntry | null): Promise<SkipEntry | null>;
export interface RefusalRecordedOptions {
    /** Whether the refusing release pointer has `requiresWebGpu: true`. */
    requiresWebGpu?: boolean;
    /** Number of consecutive post-preparing refusals observed for this `(id, sha256)` pointer. */
    consecutiveFailures?: number;
}
/** Whether a worker refusal reason is a runtime/model refusal (not a catch-all or frame error). */
export declare function isTrackableRefusal(reason: string): boolean;
/**
 * Whether a worker refusal (rule 10) goes on the skip-list:
 * - Never for the runtime's catch-all (`unexpected:`) or the frame's own errors.
 * - Always for refusals before the worker said it was preparing the models (files/bindings judged).
 * - After `sawPreparing`, only for deterministic WebGPU/GPU-OOM errors or repeated consecutive
 *   refusals (`>= 2` on WebGPU pointers, `>= 3` otherwise) so broken GPU models stop crash-looping.
 */
export declare function refusalRecorded(reason: string, sawPreparing: boolean, options?: RefusalRecordedOptions): boolean;
/** Read all live post-preparing refusal counters (`FAILURE_KEY`), pruning expired/future/malformed entries. */
export declare function readFailures(storage: SkipStorage, now: number): Promise<FailureEntry[]>;
/**
 * Increment the persisted post-preparing refusal counter for `(pointer.id, pointer.sha256)` and
 * promote the pointer to the skip-list once `refusalRecorded` reaches its threshold (`>= 2` for
 * `requiresWebGpu: true`, `>= 3` otherwise, or immediately for deterministic GPU/OOM errors).
 * Ignores `unexpected:` catch-alls and frame-level errors.
 */
export declare function recordPostPreparingFailure(storage: SkipStorage, pointer: ReleasePointer, reason: string, now?: number): Promise<{
    count: number;
    skipped: boolean;
}>;
/** Clear any persisted post-preparing refusal counter once `(pointer.id, pointer.sha256)` loads cleanly. */
export declare function clearFailure(storage: SkipStorage, pointer: Pick<ReleasePointer, "id" | "sha256">, now?: number): Promise<void>;
