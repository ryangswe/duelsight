import type { BoardStepResult, BoardTrackState, TrackProvenance } from "./board-graph.js";
import type { Quad } from "./boxes.js";
import type { StageSize } from "./hover-geometry.js";
import type { FrameAnalysis } from "./pipeline.js";
import type { Orientation } from "./recognition.js";
import type { TopKCandidate } from "./recognizer.js";
export declare const FRAME_EVIDENCE_SCHEMA_VERSION: 1;
export interface EvidenceCardV1 {
    readonly index: number;
    readonly box: readonly [number, number, number, number];
    readonly quad: Quad | null;
    readonly cls: number;
    readonly className: string;
    readonly score: number;
    readonly accepted: boolean;
    readonly cardId: string | null;
    readonly name: string | null;
    readonly topId: string | null;
    readonly topName: string | null;
    readonly similarity: number | null;
    readonly margin: number | null;
    readonly look: Orientation | null;
    readonly topK: readonly TopKCandidate[];
    readonly trackId: string | null;
    readonly trackState: BoardTrackState | null;
    readonly provenance: TrackProvenance | null;
    readonly occludedByTrackIds: readonly string[];
    readonly occlusionReasons: readonly string[];
}
export interface EvidenceHandV1 {
    readonly index: number;
    readonly box: readonly [number, number, number, number];
    readonly quad: Quad | null;
    readonly score: number;
}
export interface EvidenceTrackV1 {
    readonly trackId: string;
    readonly cls: number;
    readonly state: BoardTrackState;
    readonly provenance: TrackProvenance;
    readonly box: readonly [number, number, number, number];
    readonly quad: Quad | null;
    readonly lockedCardId: string | null;
    readonly lockedName: string | null;
    readonly lockedIdentity: string | null;
    readonly lockConfidence: number;
    readonly rawConfidence: number;
    readonly confirmed: boolean;
    readonly occludedByTrackIds: readonly string[];
    readonly occlusionReasons: readonly string[];
    readonly detIndex: number | null;
}
export interface FrameEvidenceMeta {
    readonly releaseId?: string;
    readonly recognizerId?: string;
}
export interface FrameEvidenceV1 {
    readonly schemaVersion: typeof FRAME_EVIDENCE_SCHEMA_VERSION;
    readonly releaseId?: string;
    readonly recognizerId?: string;
    readonly frame: StageSize;
    readonly tSec: number;
    readonly discontinuity: boolean;
    readonly cards: readonly EvidenceCardV1[];
    readonly hands: readonly EvidenceHandV1[];
    readonly tracks: readonly EvidenceTrackV1[];
    readonly timings: FrameAnalysis["timings"];
}
/** Adapt one `FrameAnalysis` (and optional `BoardStepResult`) into the canonical `FrameEvidenceV1` contract. */
export declare function toFrameEvidence(analysis: FrameAnalysis, tSec: number, boardStep?: BoardStepResult | null, meta?: FrameEvidenceMeta): FrameEvidenceV1;
