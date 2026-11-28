/**
 * Installing the embedding model, only when the host asks (after its user agreed). Three ways,
 * none of them with a network request of the component: files the user picked, the parts of
 * the model site read by the host, or a range transport of the host. Every file is checked
 * against the SHA-256 pinned in the core's registry before it is kept (IndexedDB, shared by
 * every folder of notes).
 */
import { downloadAsset, sha256Hex, type ModelAsset, type ModelSpec, type ModelStore, type RangeTransport } from '@semanticatlas/core';

export type AssetKey = 'weights' | 'tokenizer' | 'config';

/** One file of the model site's manifest (format 1). */
export interface ManifestFile {
	name: string;
	size: number;
	sha256: string;
	parts?: { name: string; size: number; sha256: string }[];
}

export type ModelSource =
	/** Files picked by the user: recognised by their SHA-256, whatever their names. */
	| { type: 'files'; files: readonly { name?: string; bytes: Uint8Array }[] }
	/** The model site: its manifest (fetched by the host) and a reader of its files and parts. */
	| { type: 'parts'; manifest: { files: readonly ManifestFile[] }; read: (name: string) => Promise<Uint8Array> }
	/** A range transport of the host (resumable downloads from the assets' URLs). */
	| { type: 'transport'; transport: RangeTransport; signal?: AbortSignal };

export type Progress = (done: number, total: number) => void;

const KEYS: readonly AssetKey[] = ['weights', 'tokenizer', 'config'];

async function verified(asset: ModelAsset, bytes: Uint8Array): Promise<Uint8Array> {
	if (bytes.length !== asset.size) throw new Error(`${asset.name}: ${bytes.length} bytes, expected ${asset.size}`);
	const sha = await sha256Hex(bytes);
	if (sha !== asset.sha256) throw new Error(`${asset.name}: SHA-256 is ${sha}, expected ${asset.sha256}`);
	return bytes;
}

/** Reads one file from the model site: whole, or its parts in order, each checked, then the whole. */
async function fromParts(asset: ModelAsset, entry: ManifestFile | undefined, read: (name: string) => Promise<Uint8Array>, progress: (bytes: number) => void): Promise<Uint8Array> {
	if (!entry || entry.sha256 !== asset.sha256) throw new Error(`${asset.name}: not in the manifest, or another version`);
	if (!entry.parts) {
		const bytes = await read(entry.name);
		progress(bytes.length);
		return verified(asset, bytes);
	}
	const out = new Uint8Array(asset.size);
	let at = 0;
	for (const part of entry.parts) {
		const bytes = await read(part.name);
		if (bytes.length !== part.size || (await sha256Hex(bytes)) !== part.sha256) throw new Error(`${part.name}: size or SHA-256 differs from the manifest`);
		if (at + bytes.length > out.length) throw new Error(`${asset.name}: the parts are longer than the file`);
		out.set(bytes, at);
		at += bytes.length;
		progress(bytes.length);
	}
	return verified(asset, out);
}

/** Gets, checks and keeps the three files of the model. */
export async function installModel(spec: ModelSpec, store: ModelStore, source: ModelSource, onProgress?: Progress): Promise<void> {
	const total = spec.totalBytes;
	let done = 0;
	const step = (bytes: number): void => {
		done += bytes;
		onProgress?.(Math.min(done, total), total);
	};
	const files = new Map<AssetKey, Uint8Array>();
	if (source.type === 'files') {
		const bySha = new Map<string, Uint8Array>();
		for (const f of source.files) bySha.set(await sha256Hex(f.bytes), f.bytes);
		for (const key of KEYS) {
			const asset = spec.assets[key];
			const bytes = bySha.get(asset.sha256);
			if (!bytes) throw new Error(`${asset.name} is missing among the files (checked by SHA-256)`);
			files.set(key, await verified(asset, bytes));
			step(bytes.length);
		}
	} else if (source.type === 'parts') {
		for (const key of KEYS) {
			const asset = spec.assets[key];
			files.set(key, await fromParts(asset, source.manifest.files.find((f) => f.name === asset.name), source.read, step));
		}
	} else {
		const ranges = {
			load: (sha: string, i: number) => store.load(sha, i),
			save: (sha: string, i: number, chunk: Uint8Array) => store.save(sha, i, chunk),
			clear: (sha: string) => store.clear(sha),
		};
		for (const key of KEYS) {
			const asset = spec.assets[key];
			let before = 0;
			const options: Parameters<typeof downloadAsset>[2] = {
				store: ranges,
				onProgress: (d) => {
					step(d - before);
					before = d;
				},
			};
			if (source.signal) options.signal = source.signal;
			files.set(key, await downloadAsset(asset, source.transport, options));
		}
	}
	for (const key of KEYS) await store.putFile(spec.assets[key].sha256, spec.assets[key].name, files.get(key)!);
}

/** The three files from the store, or null when one is missing. */
export async function storedModel(spec: ModelSpec, store: ModelStore): Promise<Record<AssetKey, Uint8Array> | null> {
	const out: Partial<Record<AssetKey, Uint8Array>> = {};
	for (const key of KEYS) {
		const bytes = await store.getFile(spec.assets[key].sha256);
		if (!bytes) return null;
		out[key] = bytes;
	}
	return out as Record<AssetKey, Uint8Array>;
}
