/**
 * Installing the embedding model, only when the host asks (after its user agreed). Three ways,
 * none of them with a network request of the component: files the user picked, the parts of
 * the model site read by the host, or a range transport of the host. Every file is checked
 * against the SHA-256 pinned in the core's registry before it is kept (IndexedDB, shared by
 * every folder of notes).
 */
import { type ModelSpec, type ModelStore, type RangeTransport } from '@semanticatlas/core';
export type AssetKey = 'weights' | 'tokenizer' | 'config';
/** One file of the model site's manifest (format 1). */
export interface ManifestFile {
    name: string;
    size: number;
    sha256: string;
    parts?: {
        name: string;
        size: number;
        sha256: string;
    }[];
}
export type ModelSource = 
/** Files picked by the user: recognised by their SHA-256, whatever their names. */
{
    type: 'files';
    files: readonly {
        name?: string;
        bytes: Uint8Array;
    }[];
}
/** The model site: its manifest (fetched by the host) and a reader of its files and parts. */
 | {
    type: 'parts';
    manifest: {
        files: readonly ManifestFile[];
    };
    read: (name: string) => Promise<Uint8Array>;
}
/** A range transport of the host (resumable downloads from the assets' URLs). */
 | {
    type: 'transport';
    transport: RangeTransport;
    signal?: AbortSignal;
};
export type Progress = (done: number, total: number) => void;
/** Gets, checks and keeps the three files of the model. */
export declare function installModel(spec: ModelSpec, store: ModelStore, source: ModelSource, onProgress?: Progress): Promise<void>;
/** The three files from the store, or null when one is missing. */
export declare function storedModel(spec: ModelSpec, store: ModelStore): Promise<Record<AssetKey, Uint8Array> | null>;
//# sourceMappingURL=model.d.ts.map