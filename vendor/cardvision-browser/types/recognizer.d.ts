import type { EmbeddingBank } from "./bank.js";
import { IdentityMap } from "./identity.js";
import { type PreprocessingContract } from "./preprocess.js";
/** The accept rule's settings, as a release document's `accept` block states them. */
export interface AcceptRule {
    /** The similarity the best match must reach. */
    tau: number;
    /** The margin it must keep over the best match of any other identity. */
    delta: number;
    /** Whether a crop that is not accepted upright is tried in its three other orientations. */
    rotationRetry: boolean;
}
/** The values calibrated for the published model and bank. A release document states its own,
 *  and another model or another game needs its own. */
export declare const DEFAULT_ACCEPT: Readonly<AcceptRule>;
/** Stands in for "the best other identity" when the bank holds a single identity. It is below
 *  any cosine, so the margin is then large and never the reason a look is refused. */
export declare const NO_OTHER_IDENTITY = -2;
/** How `allowlist` restricts or prioritizes candidate cards during scoring. */
export type AllowlistMode = "filter" | "boost";
/** Default additive score prior when `allowlistMode === "boost"`. */
export declare const DEFAULT_ALLOWLIST_BOOST = 0.06;
/** Candidate-set restriction / prior options for bank scoring (game-agnostic). */
export interface AllowlistOptions {
    /** Allowed canonical card IDs (expanded via IdentityMap/identityGroups by default). */
    allowlist?: ReadonlySet<string> | readonly string[];
    /** Expand allowlist IDs across all printings sharing an identity group. Default `true`. */
    expandIdentityGroups?: boolean;
    /** `"filter"` restricts scoring strictly to allowed rows (fail-closed if empty/unmatched);
     *  `"boost"` adds `allowlistBoost` to allowed rows before ranking/margin. Default `"filter"`. */
    allowlistMode?: AllowlistMode;
    /** Additive score prior used when `allowlistMode === "boost"`. Default `0.06`. */
    allowlistBoost?: number;
}
/** One distinct-identity candidate from `topK` scoring. */
export interface TopKCandidate {
    cardId: string;
    name: string | null;
    similarity: number;
    /** Similarity gap above the next-best distinct identity (0 when last or only candidate). */
    margin: number;
    /** Pre-boost score (`similarity - boostDelta`) when `allowlistMode === "boost"` applied a non-zero prior. */
    rawSimilarity?: number;
    /** Additive score prior applied to this candidate when `allowlistMode === "boost"` boosted it. */
    boostDelta?: number;
}
/** Boost mask and delta for decomposing boosted `TopKCandidate` scores. */
export interface BoostContext {
    readonly mask: Uint8Array;
    readonly boost: number;
}
/** One look at an embedding. */
export interface ScoredMatch {
    /** The best row's card id when the score reaches tau, else null. The margin plays no part. */
    cardId: string | null;
    /** The score: the best row's similarity. */
    similarity: number;
    /** The best row's card id, whether or not the score reaches tau. */
    topId: string;
    /** The identity `topId` belongs to. */
    identity: string;
    /** The id shown for this look when it is accepted (see IdentityMap.shown). */
    displayId: string;
    /** The score minus the best similarity of a row of a different identity. */
    margin: number;
}
/** A match of a track's pooled embedding: accepted only with both tau and the margin. */
export interface PooledMatch {
    cardId: string | null;
    similarity: number;
    margin: number;
}
export declare class EmbeddingRecognizer {
    private readonly bank;
    readonly rule: AcceptRule;
    /** Identity index of each bank row: rows of one identity share an index. */
    private readonly rowIdent;
    /** Identity index to the identity's representative card id. */
    private readonly identRep;
    /** The id shown for each bank row. */
    private readonly rowShown;
    /** One similarity per row, reused between calls (calls do not overlap). */
    private readonly scratch;
    private readonly contract;
    constructor(bank: EmbeddingBank, rule?: AcceptRule, identity?: IdentityMap);
    /** Rows in the bank. */
    get size(): number;
    /** Length of one embedding. */
    get dim(): number;
    get tau(): number;
    /** The preprocessing contract a crop goes through before it is embedded. */
    get preprocessing(): PreprocessingContract;
    /** Resolve `AllowlistOptions` into a row mask (or null when unrestricted). */
    private resolveAllowlist;
    /** Score every row for the vector at `offset`: the best row, its score, and the best score of
     *  a row of a different identity. */
    private topAndOther;
    /** One look at the embedding stored at `offset` in `embs`. */
    matchScored(embs: Float32Array, offset: number, opts?: AllowlistOptions): ScoredMatch;
    /** The similarity of the embedding at `offset` to every bank row, a new array. Disallowed rows
     *  under `allowlistMode: "filter"` are `-Infinity`; allowed rows under `"boost"` receive `+boost`. */
    scoreRow(embs: Float32Array, offset: number, opts?: AllowlistOptions): Float64Array;
    /** Resolve boost mask & delta when `allowlistMode === "boost"` applies a non-zero prior; else null. */
    boostContextOf(opts?: AllowlistOptions): BoostContext | null;
    /** Top-K distinct-identity candidates from a precomputed score row (skipping `-Infinity` masked rows). */
    topKFromRow(row: Float64Array, k: number, names?: ReadonlyMap<string, string>, boostContext?: BoostContext | null): TopKCandidate[];
    /** Top-K distinct-identity candidates for the embedding at `offset`, honoring optional `allowlist`. */
    topK(embs: Float32Array, offset: number, k: number, opts?: AllowlistOptions, names?: ReadonlyMap<string, string>): TopKCandidate[];
    /**
     * The cards of a row of similarities, best first, each once with its best row's similarity
     * (Python: `_geometric_recognition`'s ranking: a stable argsort of the row, best first, each
     * card id kept at its first row). Non-finite (`-Infinity`) masked rows are excluded.
     */
    rankCards(row: Float64Array): Array<{
        cardId: string;
        cosine: number;
    }>;
    /** The bank rows of each card id. */
    private columns;
    /** The bank rows of a card id (empty for an id the bank lacks). */
    columnsOf(cardId: string): readonly number[];
    private bankIdSet;
    /** The card ids the bank holds. */
    get bankIds(): ReadonlySet<string>;
    private scored;
    /**
     * One look from a full row of scores (Python: `score_look`): the first finite row with the highest
     * score, and the margin over the best finite row of a different identity (`NO_OTHER_IDENTITY` when
     * there is none). `row` in the result is the best row (-1 when no finite row exists).
     */
    lookOf(row: Float64Array): ScoredMatch & {
        row: number;
    };
    /**
     * The accept booster's look (Python: `_geometric_recognition` without `fusion.reorder`): the
     * identity of bank row `keep` stays the answer, named by that identity's first highest finite row,
     * and the margin is taken over the best finite row of any other identity.
     */
    lookWithin(row: Float64Array, keep: number): ScoredMatch & {
        row: number;
    };
    /**
     * Match a track's pooled embedding (the unit-length mean of its recent accepted embeddings,
     * see `poolEmbeddings`). Accepted only when the score reaches tau and the margin reaches
     * delta, so a track torn between two identities names nothing instead of switching between
     * them, while two printings of one identity never hold each other back. Returns the id shown
     * for the best row.
     */
    matchPooled(vec: Float32Array, delta?: number): PooledMatch;
}
