/**
 * The facade: one object per folder of notes that runs the workers, keeps the model and the
 * index on the device, and answers search, related notes, analysis (by meaning when the model
 * is there, by the links otherwise), projections and the structure report. It makes no network
 * request: WebAssembly modules, model files and workers come from the host.
 */
import { PhysicsClient, type AnalysisResult, type AnalysisWorkerLike, type Atlas, type EdgeInput, type Embedder, type IndexHit, type ModelSpec, type PassageItem, type PassageHit, type SectionItem, type AxisInput, type AxisScores, type NoteInput, type PhysicsWorkerLike, type PreviousAnalysis, type ProjectionMethod, type ProjectionResult, type SemanticIndexSettings, type StructureReport, type WorkerLike } from '@semanticatlas/core';
import { type ModelSource, type Progress } from './model.js';
/** WebAssembly bytes or module, or a function of the host that gives them (on first use). */
export type WasmSource = BufferSource | WebAssembly.Module | (() => Promise<BufferSource | WebAssembly.Module>);
/** Also accepts Clipstral metadata with a host-owned backend; the pinned core predates it. */
export type HostModelSpec = Omit<ModelSpec, 'modelType'> & {
    modelType: ModelSpec['modelType'] | 'mistral_contrastive';
};
export interface AtlasOptions {
    /** @semanticatlas/engine's engine.wasm (analysis, projections, physics, link graph). */
    engineWasm: WasmSource;
    /** @semanticatlas/engine's embed.wasm (needed only with the model). */
    embedWasm?: WasmSource;
    /** Names this folder of notes in the device's storage (several folders, several indexes). */
    folderKey: string;
    /** Worker factories; by default the module workers shipped next to this file. */
    workers?: {
        analysis?: () => Worker | AnalysisWorkerLike;
        embed?: () => Worker | WorkerLike;
        physics?: () => Worker | PhysicsWorkerLike;
    };
    /** IndexedDB to use (default the global one). */
    indexedDB?: IDBFactory;
    /** Passage settings of the index (a change rebuilds it). */
    settings?: Partial<SemanticIndexSettings>;
    /**
     * Kernel threads for embedding, with engine's `embed-mt.wasm` as `embedWasm` (computers;
     * needs SharedArrayBuffer, so a cross-origin isolated page): the embedding worker starts
     * `helpers` copies of itself (`workerType` 'module' by default, as the default workers).
     * The vectors are the same bits as with `embed.wasm`.
     */
    threads?: {
        helpers: number;
        workerType?: 'classic' | 'module';
    };
    /** Model: one of `MODELS` (default granite-r2-q8_0; `MODELS['qwen3-0.6b-q8_0']` is slower, better, computers only), or a spec of one's own for tests. */
    spec?: HostModelSpec;
    /** Optional host-owned embedder. An explicit matching spec and passage settings are required. */
    embedder?: Embedder;
    /** Centring for the semantic index (default: language). */
    centring?: 'language' | 'none';
}
/** What the analysis needs of each note besides its vector. */
export interface AnalysisNote {
    id: string;
    title: string;
    headings?: string[];
    tags?: string[];
    /**
     * Text for names (optional): its start is enough for notes. For `level: 'passages'`, give the
     * whole text given to `update` (the passages are ranges of it).
     */
    text?: string;
}
/**
 * Unit of an analysis or a map: notes; sections (the passages of a note under one heading path,
 * see `sections()`); or the passages the model embedded (see `passages()`).
 */
export type AtlasLevel = 'notes' | 'sections' | 'passages';
export interface AnalyzeInput {
    notes: readonly AnalysisNote[];
    links: EdgeInput[];
}
export declare class SemanticAtlas {
    private readonly options;
    readonly spec: HostModelSpec;
    private relationsAtlas;
    private analysisClient;
    private embedClient;
    private semantic;
    private models;
    constructor(options: AtlasOptions);
    private wasmSpec;
    /** The engine for `<sa-relations>` (`element.atlas = await atlas.relations()`). */
    relations(): Promise<Atlas>;
    private analysis;
    private modelStore;
    /** The model's files are on the device, or the host has supplied an embedder. */
    modelInstalled(): Promise<boolean>;
    /** Gets, checks (SHA-256) and keeps the model's files. Call it only after the user agreed. */
    installModel(source: ModelSource, onProgress?: Progress): Promise<void>;
    /** Starts the embedding worker with the stored model and opens the index; false without the model. */
    loadModel(): Promise<boolean>;
    /** Deletes this folder's index, and the model too when `model` is true. */
    clear(model?: boolean): Promise<void>;
    /** True once the model is loaded: search, related notes and the analysis by meaning work. */
    get indexReady(): boolean;
    private index;
    /** Embeds new and changed notes (only those). */
    update(notes: readonly NoteInput[], options?: {
        onProgress?: Progress;
        signal?: AbortSignal;
    }): Promise<{
        embedded: number;
        unchanged: number;
    }>;
    remove(ids: readonly string[]): Promise<void>;
    search(query: string, k?: number): Promise<IndexHit[]>;
    /**
     * Cosine of every note with each axis (a free text, example notes, or both), the nearest
     * axis, and centiles among all the notes of this folder even when `ids` asks for some.
     * `missing`: asked notes without a vector. Throws `AxisError` for an unusable axis.
     */
    scoreAxes(axes: readonly AxisInput[], options?: {
        ids?: readonly string[];
    }): Promise<AxisScores>;
    /** Notes (or passages, with `level: 'passages'`) ranked by their cosine with a free text, with centiles among all the notes (passages) of this folder. */
    scoreText(text: string, options?: {
        ids?: readonly string[];
        level?: 'notes' | 'passages';
    }): Promise<{
        hits: {
            id: string;
            score: number;
            centile: number;
        }[];
        missing: string[];
    }>;
    /** Closest notes, with their best passage and their centile among random pairs (`minCentile` leaves out the weaker ones). */
    related(id: string, k?: number, options?: {
        minCentile?: number;
    }): IndexHit[];
    /**
     * Clusters, names, roles, map, suggested links: by meaning when the model is loaded and at
     * least 10 notes are indexed, by the links otherwise (`result.mode`).
     */
    analyze(input: AnalyzeInput, previous?: PreviousAnalysis, options?: {
        resolution?: number;
        level?: AtlasLevel;
    }): Promise<AnalysisResult>;
    /**
     * The passages of the indexed notes (or of `notes`), sorted by note then order: id
     * (`note#k`), note, order, character range of the text given to `update`, headings. They are
     * the units the model embedded; `analyze` and `project` with `level: 'passages'` use them.
     */
    passages(options?: {
        notes?: readonly string[];
    }): PassageItem[];
    /**
     * The sections of the indexed notes (or of `notes`): the consecutive passages of a note under
     * one heading path, `{ id: 'note#s<k>', note, index, start, end, headings, passages }`.
     * `analyze` and `project` with `level: 'sections'` use them, from the same index.
     */
    sections(options?: {
        notes?: readonly string[];
    }): SectionItem[];
    /** Closest passages to a passage (`note#k`), with centiles; `otherNotes` keeps only other notes' passages. */
    relatedPassages(id: string, k?: number, options?: {
        otherNotes?: boolean;
        minCentile?: number;
    }): PassageHit[];
    private sectionUnits;
    private vectorsOf;
    /** Ids of the indexed notes (sorted), or of their passages, in the order used by `project`. */
    indexedIds(options?: {
        level?: AtlasLevel;
    }): string[];
    /**
     * A t-SNE, UMAP or PaCMAP map of the indexed notes (2D or 3D), with its quality. `ids[i]` is
     * the note of the point `(x[i], y[i], z[i])`.
     */
    project(method: ProjectionMethod, options?: {
        dims?: 2 | 3;
        previous?: ReadonlyMap<string, readonly number[]>;
        level?: AtlasLevel;
    }): Promise<ProjectionResult & {
        ids: string[];
    }>;
    /** Structure report: links, folders and tags against the clusters of `result`. */
    structure(result: AnalysisResult, input: {
        links: EdgeInput[];
        folders: Record<string, string>;
        tags: Record<string, string | null>;
    }): Promise<StructureReport>;
    /** A physics simulation client (its own worker); dispose it with `terminate()`. */
    physics(): Promise<PhysicsClient>;
    /** Stops the workers and closes the storage. */
    dispose(): void;
}
export declare function createSemanticAtlas(options: AtlasOptions): SemanticAtlas;
//# sourceMappingURL=atlas.d.ts.map