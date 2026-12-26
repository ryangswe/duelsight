import { type PrivatePort, type PushWorkerRes } from "../push-hover.js";
import type { ProductConfig } from "./config.js";
/** Minimal `MessagePort` surface (native `MessagePort` or a test stand-in). */
export interface PushPortLike {
    onmessage: ((event: MessageEvent) => void) | null;
    postMessage(message: unknown, transfer?: Transferable[]): void;
    start?(): void;
    close(): void;
}
/** Minimal `MessageChannel` surface (native `MessageChannel` or a test stand-in). */
export interface PushMessageChannel {
    readonly port1: PushPortLike;
    readonly port2: PushPortLike;
}
/** Out-of-band bind-nonce envelope delivered over the extension's internal runtime channel. */
export type PushNonceMessage = Record<string, unknown> & {
    readonly nonce: string;
    readonly fallback?: boolean;
};
/** Injected extension-runtime sender (e.g. wrapper around runtime.sendMessage). */
export type PushNonceSender = (message: PushNonceMessage) => unknown;
/** Minimal browser-authenticated message sender from runtime.onMessage. */
export interface PushRuntimeSender {
    readonly id?: string;
    readonly origin?: string;
    readonly url?: string;
}
/** Injected extension-runtime receiver in the compute iframe (zero extension globals here). */
export interface PushComputeRuntime {
    readonly ownExtensionId: string;
    addListener(fn: (message: unknown, sender: PushRuntimeSender) => void): void;
    removeListener(fn: (message: unknown, sender: PushRuntimeSender) => void): void;
}
/** Minimal compute iframe window surface (no `location.ancestorOrigins` needed). */
export interface PushComputeWindow {
    readonly parent: unknown;
    addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
    removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
    addEventListener(type: "pagehide", listener: () => void): void;
    removeEventListener(type: "pagehide", listener: () => void): void;
}
export interface PushPortTimers {
    set(fn: () => void, ms: number): unknown;
    clear(handle: unknown): void;
}
export interface PushPortClientEnv {
    tag: string;
    frame: () => Window | null;
    frameOrigin: string;
    sendNonce: PushNonceSender;
    onMessage: (res: PushWorkerRes) => void;
    /** True on crash-restart so the new compute iframe skips remote release choice. */
    bundledFallback?: boolean;
    onClose?: () => void;
    timers?: PushPortTimers;
    createChannel?: () => PushMessageChannel;
    randomNonce?: () => string;
}
export interface PushPortClient extends PrivatePort {
    /** Hint from iframe `load` event to attempt binding immediately instead of waiting for backoff. */
    notifyFrameLoad(): void;
    readonly bound: boolean;
}
export interface PushPortHostEnv {
    tag: string;
    config: Pick<ProductConfig, "sites" | "dev">;
    win: PushComputeWindow;
    runtime: PushComputeRuntime;
    onBound: (port: PushPortLike, parentOrigin: string, meta: {
        bundledFallback: boolean;
    }) => void;
}
export interface PushPortHost {
    readonly bound: boolean;
    stop(): void;
}
/** Generate a 128-bit CSPRNG nonce as 32 lowercase hex characters. */
export declare function randomNonce(): string;
/**
 * Content-realm client side of the nonce-bound private port handshake.
 * Retries cleanly until the compute iframe boots and acknowledges the private port; once bound,
 * all worker traffic flows exclusively over the private `MessagePort` invisible to the host page.
 */
export declare function createPushPortClient(env: PushPortClientEnv): PushPortClient;
/**
 * Compute-realm host side of the nonce-bound private port handshake.
 * Authenticates the embedding page via extension IPC (`sender.id` + `sender.origin` / `sender.url`)
 * and binds a single private `MessagePort` using `NoncePortBinder`, removing both `window` and
 * `runtime` listeners immediately once bound.
 */
export declare function acceptPushPortHost(env: PushPortHostEnv): PushPortHost;
