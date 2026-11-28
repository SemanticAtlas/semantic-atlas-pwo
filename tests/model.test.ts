import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { openModelStore } from '@semanticatlas/core';
import { installModel, storedModel } from '../src/model';
import { sha, tinySpec } from './helpers';

describe('installing the model', () => {
	it('accepts the files picked by the user, recognised by their SHA-256', async () => {
		const { spec, files } = tinySpec();
		const store = await openModelStore(new IDBFactory());
		const progress: number[] = [];
		await installModel(spec, store, { type: 'files', files: [{ name: 'x', bytes: files.config }, { bytes: files.weights }, { name: 'y', bytes: files.tokenizer }] }, (d) => progress.push(d));
		const stored = await storedModel(spec, store);
		expect(stored?.weights).toEqual(files.weights);
		expect(progress.at(-1)).toBe(spec.totalBytes);
	});

	it('refuses a missing or altered file', async () => {
		const { spec, files } = tinySpec();
		const store = await openModelStore(new IDBFactory());
		const altered = files.weights.slice();
		altered[3] = 0;
		await expect(installModel(spec, store, { type: 'files', files: [{ bytes: altered }, { bytes: files.tokenizer }, { bytes: files.config }] })).rejects.toThrow(/missing/);
		expect(await storedModel(spec, store)).toBeNull();
	});

	it('reassembles the parts of the model site, checking each part and the whole file', async () => {
		const { spec, files } = tinySpec();
		const parts = [files.weights.subarray(0, 400), files.weights.subarray(400)];
		const manifest = {
			files: [
				{ name: 'w.gguf', size: 1000, sha256: spec.assets.weights.sha256, parts: parts.map((p, i) => ({ name: `w.gguf.part-00${i}`, size: p.length, sha256: sha(p) })) },
				{ name: 't.json', size: files.tokenizer.length, sha256: spec.assets.tokenizer.sha256 },
				{ name: 'c.json', size: files.config.length, sha256: spec.assets.config.sha256 },
			],
		};
		const served: Record<string, Uint8Array> = { 'w.gguf.part-000': parts[0]!, 'w.gguf.part-001': parts[1]!, 't.json': files.tokenizer, 'c.json': files.config };
		const read = (name: string) => Promise.resolve(served[name]!);
		const store = await openModelStore(new IDBFactory());
		await installModel(spec, store, { type: 'parts', manifest, read });
		expect((await storedModel(spec, store))?.weights).toEqual(files.weights);

		const bad: Record<string, Uint8Array> = { ...served, 'w.gguf.part-001': Uint8Array.from(parts[1]!, (b, i) => (i === 0 ? b ^ 1 : b)) };
		await expect(installModel(spec, await openModelStore(new IDBFactory()), { type: 'parts', manifest, read: (n) => Promise.resolve(bad[n]!) })).rejects.toThrow(/part-001/);
	});

	it('downloads through a range transport of the host', async () => {
		const { spec, files } = tinySpec();
		const all: Record<string, Uint8Array> = { [spec.assets.weights.url]: files.weights, [spec.assets.tokenizer.url]: files.tokenizer, [spec.assets.config.url]: files.config };
		const transport = (url: string, r: { start: number; end: number }) => Promise.resolve({ status: 206, bytes: all[url]!.slice(r.start, r.end + 1).buffer });
		const store = await openModelStore(new IDBFactory());
		await installModel(spec, store, { type: 'transport', transport });
		expect((await storedModel(spec, store))?.config).toEqual(files.config);
	});
});
