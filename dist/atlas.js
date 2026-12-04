/**
 * The facade: one object per folder of notes that runs the workers, keeps the model and the
 * index on the device, and answers search, related notes, analysis (by meaning when the model
 * is there, by the links otherwise), projections and the structure report. It makes no network
 * request: WebAssembly modules, model files and workers come from the host.
 */
import { AnalysisClient, DEFAULT_MODEL, EmbeddingClient, MODELS, PhysicsClient, SemanticIndex, chunkSettings, createAtlas, deleteAllData, openIndexStore, openModelStore, } from '@semanticatlas/core';
import { installModel, storedModel } from './model.js';
// Written out in full: bundlers (Vite, Rollup, esbuild) only recognise literal worker URLs.
const defaultWorkers = {
    analysis: () => new Worker(new URL('./workers/analysis.worker.js', import.meta.url), { type: 'module' }),
    embed: () => new Worker(new URL('./workers/embed.worker.js', import.meta.url), { type: 'module' }),
    physics: () => new Worker(new URL('./workers/physics.worker.js', import.meta.url), { type: 'module' }),
};
function bytesOf(source) {
    if (source instanceof WebAssembly.Module || source instanceof ArrayBuffer || ArrayBuffer.isView(source))
        return Promise.resolve(source);
    return source();
}
export class SemanticAtlas {
    options;
    spec;
    relationsAtlas = null;
    analysisClient = null;
    embedClient = null;
    semantic = null;
    models = null;
    constructor(options) {
        this.options = options;
        if (options.embedder && !options.spec)
            throw new Error('An external embedder requires an explicit model spec');
        this.spec = options.spec ?? MODELS[DEFAULT_MODEL];
        if (this.spec.modelType === 'mistral_contrastive' && !options.embedder)
            throw new Error('Clipstral requires an external embedder');
    }
    wasmSpec() {
        const modelType = this.spec.modelType;
        if (modelType === 'mistral_contrastive')
            throw new Error('Clipstral cannot run in the WASM embedder');
        return { ...this.spec, modelType };
    }
    /** The engine for `<sa-relations>` (`element.atlas = await atlas.relations()`). */
    relations() {
        this.relationsAtlas ??= bytesOf(this.options.engineWasm).then((w) => createAtlas(w instanceof WebAssembly.Module ? w : copy(w)));
        return this.relationsAtlas;
    }
    async analysis() {
        if (this.analysisClient)
            return this.analysisClient;
        const worker = (this.options.workers?.analysis ?? defaultWorkers.analysis)();
        const client = new AnalysisClient(worker);
        const wasm = await bytesOf(this.options.engineWasm);
        if (wasm instanceof WebAssembly.Module)
            throw new Error('The analysis worker needs the bytes of engine.wasm, not a compiled module');
        await client.init(copy(wasm));
        this.analysisClient = client;
        return client;
    }
    async modelStore() {
        this.models ??= await openModelStore(this.options.indexedDB);
        return this.models;
    }
    // ---- model ---------------------------------------------------------------------------------
    /** The model's files are on the device, or the host has supplied an embedder. */
    async modelInstalled() {
        if (this.options.embedder)
            return true;
        return (await storedModel(this.wasmSpec(), await this.modelStore())) !== null;
    }
    /** Gets, checks (SHA-256) and keeps the model's files. Call it only after the user agreed. */
    async installModel(source, onProgress) {
        if (this.options.embedder)
            throw new Error('The external embedder is managed by the host, not installModel');
        await installModel(this.wasmSpec(), await this.modelStore(), source, onProgress);
    }
    /** Starts the embedding worker with the stored model and opens the index; false without the model. */
    async loadModel() {
        if (this.semantic)
            return true;
        const settings = { titleWeight: 0.2, maxChunkTokens: 256, overlapTokens: 32, minTokens: 8, includeCode: false, ...this.options.settings };
        if (this.options.embedder) {
            const store = this.options.indexedDB ? await openIndexStore(this.options.folderKey, this.options.indexedDB) : await openIndexStore(this.options.folderKey);
            // The pinned core's SemanticIndex only uses id, dims and the weight hash, not modelType.
            this.semantic = await SemanticIndex.open({ embedder: this.options.embedder, store, spec: this.spec, settings, ...(this.options.centring ? { centring: this.options.centring } : {}) });
            return true;
        }
        const files = await storedModel(this.wasmSpec(), await this.modelStore());
        if (!files)
            return false;
        if (!this.options.embedWasm)
            throw new Error('embedWasm is needed to use the model');
        const embedWasm = await bytesOf(this.options.embedWasm);
        if (embedWasm instanceof WebAssembly.Module)
            throw new Error('The embedding worker needs the bytes of embed.wasm');
        const worker = (this.options.workers?.embed ?? defaultWorkers.embed)();
        const client = new EmbeddingClient(worker);
        const weights = files.weights;
        await client.init({
            embedWasm: copy(embedWasm),
            weights,
            tokenizerJson: new TextDecoder().decode(files.tokenizer),
            prefix: this.spec.prefix,
            chunk: chunkSettings(settings),
            titleWeight: settings.titleWeight,
            ...(this.spec.outputDims !== undefined ? { outputDims: this.spec.outputDims } : {}),
            ...(this.options.threads && this.options.threads.helpers > 0 ? { threads: { helpers: this.options.threads.helpers, workerType: this.options.threads.workerType ?? 'module' } } : {}),
        }, [weights.buffer]);
        this.embedClient = client;
        const store = this.options.indexedDB ? await openIndexStore(this.options.folderKey, this.options.indexedDB) : await openIndexStore(this.options.folderKey);
        this.semantic = await SemanticIndex.open({ embedder: client, store, spec: this.wasmSpec(), settings, ...(this.options.centring ? { centring: this.options.centring } : {}) });
        return true;
    }
    /** Deletes this folder's index, and the model too when `model` is true. */
    async clear(model = false) {
        this.semantic?.close();
        this.semantic = null;
        this.embedClient?.terminate();
        this.embedClient = null;
        this.models?.close();
        this.models = null;
        await deleteAllData(this.options.folderKey, this.options.indexedDB ?? indexedDB, { models: model });
    }
    // ---- index ---------------------------------------------------------------------------------
    /** True once the model is loaded: search, related notes and the analysis by meaning work. */
    get indexReady() {
        return this.semantic !== null;
    }
    index() {
        if (!this.semantic)
            throw new Error('The model is not loaded (installModel, then loadModel)');
        return this.semantic;
    }
    /** Embeds new and changed notes (only those). */
    async update(notes, options = {}) {
        return this.index().update(notes, options);
    }
    async remove(ids) {
        await this.index().remove(ids);
    }
    async search(query, k = 20) {
        return this.index().search(query, k);
    }
    /**
     * Cosine of every note with each axis (a free text, example notes, or both), the nearest
     * axis, and centiles among all the notes of this folder even when `ids` asks for some.
     * `missing`: asked notes without a vector. Throws `AxisError` for an unusable axis.
     */
    async scoreAxes(axes, options = {}) {
        return this.index().scoreAxes(axes, options);
    }
    /** Notes (or passages, with `level: 'passages'`) ranked by their cosine with a free text, with centiles among all the notes (passages) of this folder. */
    async scoreText(text, options = {}) {
        return this.index().scoreText(text, options);
    }
    /** Closest notes, with their best passage and their centile among random pairs (`minCentile` leaves out the weaker ones). */
    related(id, k = 10, options = {}) {
        return this.index().related(id, k, options);
    }
    // ---- analysis ------------------------------------------------------------------------------
    /**
     * Clusters, names, roles, map, suggested links: by meaning when the model is loaded and at
     * least 10 notes are indexed, by the links otherwise (`result.mode`).
     */
    async analyze(input, previous, options = {}) {
        const client = await this.analysis();
        const byId = new Map(input.notes.map((n) => [n.id, n]));
        const doc = (id) => {
            const n = byId.get(id);
            const d = { title: n?.title ?? id, headings: n?.headings ?? [], tags: n?.tags ?? [] };
            return n?.text === undefined ? d : { ...d, text: n.text };
        };
        const seed = options.resolution === undefined ? { seed: 1 } : { seed: 1, resolution: options.resolution };
        if (options.level === 'passages' || options.level === 'sections') {
            // Passages (or sections) of the index: their own vectors, the note's title and tags, their headings and text.
            const { ids, passages, vectors, dims } = options.level === 'passages' ? this.index().passageVectors() : this.sectionUnits();
            const docs = passages.map((p) => {
                const n = byId.get(p.note);
                const d = { title: n?.title ?? p.note, headings: p.headings, tags: n?.tags ?? [] };
                return n?.text === undefined ? d : { ...d, text: n.text.slice(p.start, p.end) };
            });
            const { result } = await client.analyze({ ids, vectors, dims, docs, links: [], tags: docs.map((d) => d.tags) }, seed, previous);
            return result;
        }
        if (this.semantic && this.semantic.size >= 10) {
            const { ids, vectors, dims } = this.semantic.noteVectors();
            const { result } = await client.analyze({ ids, vectors, dims, docs: ids.map(doc), links: input.links, tags: ids.map((id) => byId.get(id)?.tags ?? []) }, seed, previous);
            return result;
        }
        const ids = input.notes.map((n) => n.id);
        const { result } = await client.analyzeLinks({ ids, docs: ids.map(doc), links: input.links }, seed, previous);
        return result;
    }
    /**
     * The passages of the indexed notes (or of `notes`), sorted by note then order: id
     * (`note#k`), note, order, character range of the text given to `update`, headings. They are
     * the units the model embedded; `analyze` and `project` with `level: 'passages'` use them.
     */
    passages(options = {}) {
        return this.index().passageVectors(options).passages;
    }
    /**
     * The sections of the indexed notes (or of `notes`): the consecutive passages of a note under
     * one heading path, `{ id: 'note#s<k>', note, index, start, end, headings, passages }`.
     * `analyze` and `project` with `level: 'sections'` use them, from the same index.
     */
    sections(options = {}) {
        return this.index().sectionVectors(options).sections;
    }
    /** Closest passages to a passage (`note#k`), with centiles; `otherNotes` keeps only other notes' passages. */
    relatedPassages(id, k = 10, options = {}) {
        return this.index().relatedPassages(id, k, options);
    }
    sectionUnits() {
        const { ids, sections, vectors, dims } = this.index().sectionVectors();
        return { ids, passages: sections, vectors, dims };
    }
    vectorsOf(level) {
        if (level === 'passages')
            return this.index().passageVectors();
        if (level === 'sections')
            return this.index().sectionVectors();
        return this.index().noteVectors();
    }
    /** Ids of the indexed notes (sorted), or of their passages, in the order used by `project`. */
    indexedIds(options = {}) {
        return this.vectorsOf(options.level).ids;
    }
    /**
     * A t-SNE, UMAP or PaCMAP map of the indexed notes (2D or 3D), with its quality. `ids[i]` is
     * the note of the point `(x[i], y[i], z[i])`.
     */
    async project(method, options = {}) {
        const { ids, vectors, dims } = this.vectorsOf(options.level);
        const client = await this.analysis();
        const opts = { method, seed: 1, dims: options.dims ?? 2 };
        if (options.previous)
            opts.previous = options.previous;
        return { ...(await client.project({ ids, vectors, dims }, opts)).projection, ids };
    }
    /** Structure report: links, folders and tags against the clusters of `result`. */
    async structure(result, input) {
        const ids = [...result.notes.keys()];
        const index = new Map(ids.map((id, i) => [id, i]));
        const links = [];
        for (const e of input.links) {
            if (e.kind === 'unresolved')
                continue;
            const a = index.get(e.from);
            const b = index.get(e.to);
            if (a !== undefined && b !== undefined && a !== b)
                links.push([a, b]);
        }
        const client = await this.analysis();
        const { report } = await client.structure({
            ids,
            semantic: ids.map((id) => result.notes.get(id).cluster),
            links,
            folders: ids.map((id) => input.folders[id] ?? ''),
            tags: ids.map((id) => input.tags[id] ?? null),
            knn: { k: result.knn.k, neighbours: result.knn.neighbours },
        }, { seed: 1 });
        return report;
    }
    /** A physics simulation client (its own worker); dispose it with `terminate()`. */
    async physics() {
        const worker = (this.options.workers?.physics ?? defaultWorkers.physics)();
        const client = new PhysicsClient(worker);
        const wasm = await bytesOf(this.options.engineWasm);
        if (wasm instanceof WebAssembly.Module)
            throw new Error('The physics worker needs the bytes of engine.wasm');
        await client.init(copy(wasm));
        return client;
    }
    /** Stops the workers and closes the storage. */
    dispose() {
        this.analysisClient?.terminate();
        this.analysisClient = null;
        this.embedClient?.terminate();
        this.embedClient = null;
        this.semantic?.close();
        this.semantic = null;
        this.models?.close();
        this.models = null;
    }
}
/** A copy, so that the host's bytes are never transferred away. */
function copy(source) {
    const view = source instanceof ArrayBuffer ? new Uint8Array(source) : new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    const out = new Uint8Array(new ArrayBuffer(view.byteLength));
    out.set(view);
    return out;
}
export function createSemanticAtlas(options) {
    return new SemanticAtlas(options);
}
//# sourceMappingURL=atlas.js.map