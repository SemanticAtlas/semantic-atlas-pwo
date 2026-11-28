import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { analyzeLinks, analyzeVault, compareStructure, projectVault, type AnalysisRequest, type AnalysisResponse, type ModelSpec } from '@semanticatlas/core';
import { loadEngine, type Engine } from '@semanticatlas/engine';
import type { AnalysisWorkerLike, WorkerLike, WorkerRequest, WorkerResponse } from '@semanticatlas/core';

export const engineWasm = readFileSync(createRequire(import.meta.url).resolve('@semanticatlas/engine/engine.wasm'));
export const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');

/** A model spec of three small files, for tests. */
export function tinySpec(): { spec: ModelSpec; files: { weights: Uint8Array; tokenizer: Uint8Array; config: Uint8Array } } {
	const weights = Uint8Array.from({ length: 1000 }, (_, i) => (i * 7) % 251);
	const tokenizer = new TextEncoder().encode('{"model":"tiny"}');
	const config = new TextEncoder().encode('{"dims":4}');
	const asset = (name: string, bytes: Uint8Array) => ({ name, url: `https://example.invalid/${name}`, size: bytes.length, sha256: sha(bytes) });
	const spec: ModelSpec = {
		id: 'tiny',
		release: 'tiny-v1',
		name: 'tiny',
		license: 'MIT',
		licenseUrl: '',
		sourceUrl: '',
		modelType: 'bert',
		dims: 4,
		maxTokens: 64,
		pooling: 'cls',
		prefix: { query: '', passage: '' },
		assets: { weights: asset('w.gguf', weights), tokenizer: asset('t.json', tokenizer), config: asset('c.json', config) },
		totalBytes: weights.length + tokenizer.length + config.length,
	};
	return { spec, files: { weights, tokenizer, config } };
}

type Listener<T> = (e: MessageEvent<T>) => void;

/** The analysis worker, run in this thread with the real engine. */
export function analysisWorker(): AnalysisWorkerLike {
	let engine: Engine | null = null;
	const listeners: Listener<AnalysisResponse>[] = [];
	const reply = (m: AnalysisResponse) => {
		queueMicrotask(() => {
			for (const l of listeners) l({ data: m } as MessageEvent<AnalysisResponse>);
		});
	};
	return {
		postMessage(req: AnalysisRequest) {
			void (async () => {
				if (req.type === 'init') {
					engine = await loadEngine(req.engineWasm);
					reply({ id: req.id, type: 'ready' });
				} else if (req.type === 'analyzeLinks') reply({ id: req.id, type: 'result', result: analyzeLinks(engine!, req.input, req.options, req.previous), ms: 0 });
				else if (req.type === 'analyze') reply({ id: req.id, type: 'result', result: analyzeVault(engine!, req.input, req.options, req.previous), ms: 0 });
				else if (req.type === 'structure') reply({ id: req.id, type: 'structure', report: compareStructure(engine!, req.input, req.options), ms: 0 });
				else reply({ id: req.id, type: 'projection', projection: projectVault(engine!, req.input, req.options), ms: 0 });
			})();
		},
		addEventListener(type: string, l: Listener<AnalysisResponse>) {
			if (type === 'message') listeners.push(l);
		},
		terminate() {},
	} as unknown as AnalysisWorkerLike;
}

/** A fake embedding worker: vectors from the letters of the texts (dims 4). */
export function embedWorker(): WorkerLike & { embedded: string[]; inits: Record<string, unknown>[] } {
	const listeners: Listener<WorkerResponse>[] = [];
	const embedded: string[] = [];
	const inits: Record<string, unknown>[] = [];
	const vec = (text: string): Float32Array => {
		const v = new Float32Array(4);
		for (const ch of text.toLowerCase()) v[ch.charCodeAt(0) % 4]! += 1;
		const n = Math.hypot(...v) || 1;
		return v.map((x) => x / n);
	};
	const reply = (m: WorkerResponse) => {
		for (const l of listeners) l({ data: m } as MessageEvent<WorkerResponse>);
	};
	return {
		embedded,
		inits,
		postMessage(req: WorkerRequest) {
			if (req.type === 'init') inits.push(req.config as unknown as Record<string, unknown>);
			queueMicrotask(() => {
				if (req.type === 'init') reply({ id: req.id, type: 'ready', dims: 4, maxTokens: 64, threads: 0 });
				else if (req.type === 'embedQuery') reply({ id: req.id, type: 'query', vector: vec(req.text) });
				else if (req.type === 'embedNotes') {
					for (const n of req.notes) {
						embedded.push(n.id);
						reply({ id: req.id, type: 'note', note: { id: n.id, vector: vec(`${n.title} ${n.text}`), chunks: [{ start: 0, end: n.text.length, headings: [], tokens: 3, vector: vec(n.text) }], truncatedChunks: 0 } });
					}
					reply({ id: req.id, type: 'done' });
				}
			});
		},
		addEventListener(type: string, l: Listener<WorkerResponse>) {
			if (type === 'message') listeners.push(l);
		},
		terminate() {},
	} as unknown as WorkerLike & { embedded: string[]; inits: Record<string, unknown>[] };
}
