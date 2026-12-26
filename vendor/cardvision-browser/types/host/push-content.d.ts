import { type GrabDeps } from "../page-capture.js";
import type { AmbientMode } from "../pipeline.js";
import { type AmbientCard, type PushBox, type PushLimits } from "../push-hover.js";
import { type HostContent, type HostContentEnv } from "./content.js";
import { type PushMessageChannel, type PushNonceSender } from "./push-port.js";
export interface PushHostContentEnv extends HostContentEnv {
    /** Out-of-band extension runtime sender for the bind nonce (e.g. wrapper around runtime.sendMessage). */
    sendNonce: PushNonceSender;
    /** Ambient overlay strategy. Default `"off"`. */
    ambientMode?: AmbientMode;
    /** Called with detector face boxes when `ambientMode` is `"boxes"` or `"recognized-idle"`. */
    onAmbientBoxes?: (boxes: readonly PushBox[]) => void;
    /** Called with incrementally recognized off-pointer cards when `ambientMode === "recognized-idle"`. */
    onAmbientCards?: (cards: readonly AmbientCard[]) => void;
    /** Optional overrides for `PushHoverController` limits (grace, linger, cadence, idleUnloadMs, ...). */
    limits?: Partial<PushLimits>;
    /** Optional `grabFrame` overrides (useful in tests). */
    grab?: GrabDeps;
    /** Optional `MessageChannel` factory (useful in tests). */
    createChannel?: () => PushMessageChannel;
}
/**
 * Start Push Host v2 in the video page's content script.
 * Keeps the exact `HostContent` handle and `ViewAdapter` / `CardOutline` contract while replacing
 * the legacy polling capture control with `PushHoverController` + private `MessagePort`.
 */
export declare function startPushHostContent(env: PushHostContentEnv): HostContent;
