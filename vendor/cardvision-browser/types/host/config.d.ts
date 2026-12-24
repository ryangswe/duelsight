export interface ProductConfig {
    /** Tag of the two-frame messages and of the outline's marker (data-<tag>="outline"). */
    tag: string;
    /** Shown in console lines only. */
    name: string;
    sites: {
        youtube: boolean;
        twitch: boolean;
    };
    /** A development build: also serves http://127.0.0.1 and http://localhost. */
    dev: boolean;
    /** The extension's two pages, as paths inside it. */
    frames: {
        compute: string;
        view: string;
    };
    outline: {
        edgeColor: string;
        glowColor: string;
    };
    capabilities: {
        /** The product's releases can carry a geometric stage: focus scope, and the stage loads at
         *  the earliest pointer. False: a load request with geometric fields is refused at start. */
        geometricStage: boolean;
        /** Optional: the product's releases can carry a zero-OpenCV spatial stage (`spatial.bin`),
         *  loaded lazily at the earliest pointer. Absent/false refuses `spatial*` load fields. */
        spatialStage?: boolean;
        /** Optional: run recognition only on the pointer's focus group (`focusOnly: true`,
         *  `tracks: false`, `tileMadThreshold: 4`) for 8-16x faster hover latency. */
        focusOnly?: boolean;
    };
}
/** What is wrong with a raw config, as one message; null when it is a valid ProductConfig. */
export declare function productConfigError(raw: unknown): string | null;
