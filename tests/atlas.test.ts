import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { NoteInput, EdgeInput, Embedder } from '@semanticatlas/core';
import { passageNote } from '../src/index';
import { createSemanticAtlas } from '../src/atlas';
import { analysisWorker, embedWorker, engineWasm, tinySpec } from './helpers';

const THEMES = ['jazz', 'bread', 'stars'];
const ids = THEMES.flatMap((t) => Array.from({ length: 8 }, (_, i) => `${t}/${i}.md`));
const links: EdgeInput[] = [];
THEMES.forEach((_, c) => {
	for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if ((i + j) % 3 !== 0) links.push({ from: ids[c * 8 + i]!, to: ids[c * 8 + j]!, kind: 'link', count: 1 });
});
const notes = ids.map((id) => ({ id, title: `${id.split('/')[0]} note ${id.split('/')[1]}`, tags: [id.split('/')[0]!] }));
const input = (id: string, text: string): NoteInput => ({ id, title: id, aliases: [], folder: '', tags: [], dates: {}, properties: {}, text, sections: [{ kind: 'paragraph', start: 0, end: text.length }], linkSpans: [] });

describe('createSemanticAtlas', () => {
	it('projects a 13-note vault in 3D without an invalid quality neighbourhood', async () => {
		const { spec, files } = tinySpec();
		const atlas = createSemanticAtlas({ engineWasm, embedWasm: new Uint8Array(8), folderKey: 'small-projection', indexedDB: new IDBFactory(), spec, workers: { analysis: analysisWorker, embed: embedWorker } });
		try {
			await atlas.installModel({ type: 'files', files: Object.values(files).map((bytes) => ({ bytes })) });
			expect(await atlas.loadModel()).toBe(true);
			await atlas.update(ids.slice(0, 13).map((id) => input(id, `Note about ${id}`)));
			const projection = await atlas.project('umap', { dims: 3 });
			expect(projection.x).toHaveLength(13);
			expect(projection.quality.k).toBe(8);
			expect(projection.quality.evaluated).toBe(13);
		} finally { atlas.dispose(); }
	});
	it('uses an explicitly supplied embedder without downloading a model or starting an embedding worker', async () => {
		const { spec } = tinySpec();
		let calls = 0;
		const embedder: Embedder = {
			async embedQuery(text) {
				calls++;
				return new Float32Array(text.includes('jazz') ? [1, 0] : [0, 1]);
			},
			async embedNotes(items, onNote) {
				for (const item of items) {
					const vector = await this.embedQuery(item.text);
					onNote({ id: item.id, vector, chunks: [{ start: 0, end: item.text.length, headings: [], tokens: 1, vector }], truncatedChunks: 0 });
				}
			},
		};
		const atlas = createSemanticAtlas({
			engineWasm, folderKey: 'external', indexedDB: new IDBFactory(), spec: { ...spec, dims: 2, modelType: 'mistral_contrastive' }, embedder,
			workers: { embed: () => { throw new Error('embedding worker should not start'); } },
		});
		expect(await atlas.modelInstalled()).toBe(true);
		await expect(atlas.installModel({ type: 'files', files: [] })).rejects.toThrow(/external/i);
		expect(await atlas.loadModel()).toBe(true);
		const texts = [input('jazz', 'jazz music'), input('bread', 'bread baking')];
		expect(await atlas.update(texts)).toEqual({ embedded: 2, unchanged: 0 });
		expect(await atlas.update(texts)).toEqual({ embedded: 0, unchanged: 2 });
		expect((await atlas.search('jazz', 2))[0]?.id).toBe('jazz');
		expect(calls).toBe(3);
		atlas.dispose();
		expect(() => createSemanticAtlas({ engineWasm, folderKey: 'missing-spec', embedder })).toThrow(/spec/i);
		expect(() => createSemanticAtlas({ engineWasm, folderKey: 'no-backend', spec: { ...spec, modelType: 'mistral_contrastive' } })).toThrow(/external embedder/i);
	});

	it('analyses by the links without the model', async () => {
		const atlas = createSemanticAtlas({ engineWasm, folderKey: 'f1', indexedDB: new IDBFactory(), workers: { analysis: analysisWorker } });
		expect(atlas.indexReady).toBe(false);
		const r = await atlas.analyze({ notes, links });
		expect(r.mode).toBe('links');
		expect(r.clusters.length).toBe(3);
		const names = r.clusters.map((c) => c.name.toLowerCase());
		for (const t of THEMES) expect(names.some((n) => n.includes(t))).toBe(true);
		const report = await atlas.structure(r, { links, folders: Object.fromEntries(ids.map((id) => [id, id.split('/')[0]!])), tags: Object.fromEntries(ids.map((id) => [id, id.split('/')[0]!])) });
		expect(report.agreement.find((a) => a.b === 'folders')?.ami).toBeGreaterThan(0.9);
		await expect(atlas.search('jazz')).rejects.toThrow(/model/);
		expect((await atlas.relations()).engineAbiVersion).toBeGreaterThan(0);
		atlas.dispose();
	});

	it('loads the installed model, indexes only changed notes, searches and analyses by meaning', async () => {
		const { spec, files } = tinySpec();
		const factory = new IDBFactory();
		const embed = embedWorker();
		const atlas = createSemanticAtlas({ engineWasm, embedWasm: new Uint8Array(8), folderKey: 'f2', indexedDB: factory, spec, workers: { analysis: analysisWorker, embed: () => embed } });
		expect(await atlas.modelInstalled()).toBe(false);
		expect(await atlas.loadModel()).toBe(false);
		await atlas.installModel({ type: 'files', files: [{ bytes: files.weights }, { bytes: files.tokenizer }, { bytes: files.config }] });
		expect(await atlas.loadModel()).toBe(true);
		const texts = ids.map((id) => input(id, `${id.split('/')[0]} ${id.split('/')[0]} words`));
		expect(await atlas.update(texts)).toEqual({ embedded: 24, unchanged: 0 });
		expect(await atlas.update(texts)).toEqual({ embedded: 0, unchanged: 24 });
		expect((await atlas.search('bread', 3)).length).toBeGreaterThan(0);
		expect(atlas.related(ids[0]!, 3).map((h) => h.id)).not.toContain(ids[0]);
		expect(atlas.related(ids[0]!, 3)[0]!.centile).toBeGreaterThanOrEqual(0);
		expect(atlas.related(ids[0]!, 3, { minCentile: 101 })).toEqual([]);
		const r = await atlas.analyze({ notes, links });
		expect(r.mode).toBe('meaning');
		// Each point of a projection says which note it is.
		const p = await atlas.project('pacmap', { dims: 3 });
		expect([...p.ids].sort()).toEqual([...ids].sort());
		expect(p.x.length).toBe(p.ids.length);
		expect(p.z.length).toBe(p.ids.length);
		expect(atlas.indexedIds().sort()).toEqual([...ids].sort());
		atlas.dispose();
	});

	it("passes the model's output dimensions to the embedding worker", async () => {
		const { spec, files } = tinySpec();
		const factory = new IDBFactory();
		const embed = embedWorker();
		const atlas = createSemanticAtlas({ engineWasm, embedWasm: new Uint8Array(8), folderKey: 'f3', indexedDB: factory, spec: { ...spec, outputDims: 2 }, workers: { analysis: analysisWorker, embed: () => embed } });
		await atlas.installModel({ type: 'files', files: [{ bytes: files.weights }, { bytes: files.tokenizer }, { bytes: files.config }] });
		expect(await atlas.loadModel()).toBe(true);
		expect(embed.inits.at(-1)?.outputDims).toBe(2);
		atlas.dispose();
	});

	it('scores the notes against axes and a free text, with centiles of the whole folder', async () => {
		const { spec, files } = tinySpec();
		const factory = new IDBFactory();
		const embed = embedWorker();
		const atlas = createSemanticAtlas({ engineWasm, embedWasm: new Uint8Array(8), folderKey: 'f4', indexedDB: factory, spec, threads: { helpers: 3 }, workers: { analysis: analysisWorker, embed: () => embed } });
		await expect(atlas.scoreText('jazz')).rejects.toThrow(/model/);
		await atlas.installModel({ type: 'files', files: [{ bytes: files.weights }, { bytes: files.tokenizer }, { bytes: files.config }] });
		await atlas.loadModel();
		expect(embed.inits.at(-1)?.threads).toEqual({ helpers: 3, workerType: 'module' });
		await atlas.update(ids.map((id) => input(id, `${id.split('/')[0]} ${id.split('/')[0]} words`)));
		const axes = [{ id: 'music', text: 'jazz jazz' }, { id: 'baking', examples: ['bread/0.md', 'gone.md'] }];
		const all = await atlas.scoreAxes(axes);
		expect(all.notes.size).toBe(ids.length);
		const some = await atlas.scoreAxes(axes, { ids: ['bread/1.md', 'gone.md'] });
		expect(some.notes.get('bread/1.md')).toEqual(all.notes.get('bread/1.md'));
		expect(some.missing).toEqual(['gone.md']);
		expect(some.axes[1]!.missingExamples).toEqual(['gone.md']);
		await expect(atlas.scoreAxes([{ id: 'none', examples: ['gone.md'] }])).rejects.toMatchObject({ name: 'AxisError', axis: 'none' });
		const text = await atlas.scoreText('bread bread', { ids: ['bread/2.md', 'jazz/2.md'] });
		expect(text.hits.map((h) => h.id)).toHaveLength(2);
		expect(text.hits[0]!.score).toBeGreaterThanOrEqual(text.hits[1]!.score);
		atlas.dispose();
	});

	it('analyses and maps the passages rather than the notes, without embedding again', async () => {
		const { spec, files } = tinySpec();
		const embed = embedWorker();
		const atlas = createSemanticAtlas({ engineWasm, embedWasm: new Uint8Array(8), folderKey: 'f5', indexedDB: new IDBFactory(), spec, workers: { analysis: analysisWorker, embed: () => embed } });
		await atlas.installModel({ type: 'files', files: [{ bytes: files.weights }, { bytes: files.tokenizer }, { bytes: files.config }] });
		await atlas.loadModel();
		const texts = ids.map((id) => input(id, `${id.split('/')[0]} ${id.split('/')[0]} words`));
		await atlas.update(texts);
		const embedded = embed.embedded.length;
		const passages = atlas.passages();
		expect(passages).toHaveLength(ids.length);
		expect(passages[0]).toMatchObject({ id: `${passages[0]!.note}#0`, index: 0, start: 0 });
		expect(atlas.indexedIds({ level: 'passages' })).toEqual(passages.map((p) => p.id));
		const r = await atlas.analyze({ notes: texts.map((t) => ({ id: t.id, title: t.title, text: t.text })), links }, undefined, { level: 'passages' });
		expect(r.mode).toBe('meaning');
		expect([...r.notes.keys()].sort()).toEqual(passages.map((p) => p.id).sort());
		const p = await atlas.project('pacmap', { level: 'passages' });
		expect([...p.ids].sort()).toEqual(passages.map((x) => x.id).sort());
		expect(atlas.passages({ notes: ['jazz/1.md'] }).map((x) => x.note)).toEqual(['jazz/1.md']);
		expect(passageNote(passages[3]!.id)).toBe(passages[3]!.note);
		expect(embed.embedded.length).toBe(embedded);
		atlas.dispose();
	});

	it('gives sections, neighbouring passages and passages scored against a text, and passes the passage boundary', async () => {
		const { spec, files } = tinySpec();
		const embed = embedWorker();
		const atlas = createSemanticAtlas({ engineWasm, embedWasm: new Uint8Array(8), folderKey: 'f6', indexedDB: new IDBFactory(), spec, settings: { passageBoundary: 'section' }, workers: { analysis: analysisWorker, embed: () => embed } });
		await atlas.installModel({ type: 'files', files: [{ bytes: files.weights }, { bytes: files.tokenizer }, { bytes: files.config }] });
		await atlas.loadModel();
		expect((embed.inits.at(-1)?.chunk as { boundary?: string } | undefined)?.boundary).toBe('section');
		const texts = ids.map((id) => input(id, `${id.split('/')[0]} ${id.split('/')[0]} words`));
		await atlas.update(texts);
		const sections = atlas.sections();
		expect(sections).toHaveLength(ids.length);
		expect(sections[0]).toMatchObject({ id: `${sections[0]!.note}#s0`, passages: [`${sections[0]!.note}#0`] });
		expect(atlas.indexedIds({ level: 'sections' })).toEqual(sections.map((x) => x.id));
		const r = await atlas.analyze({ notes: texts.map((t) => ({ id: t.id, title: t.title, text: t.text })), links }, undefined, { level: 'sections' });
		expect([...r.notes.keys()].sort()).toEqual(sections.map((x) => x.id).sort());
		expect((await atlas.project('pacmap', { level: 'sections' })).ids).toHaveLength(sections.length);
		const near = atlas.relatedPassages('jazz/0.md#0', 3, { otherNotes: true });
		expect(near).toHaveLength(3);
		expect(near.every((h) => h.passage.note !== 'jazz/0.md')).toBe(true);
		expect(near[0]!.passage.note.startsWith('jazz/')).toBe(true);
		const text = await atlas.scoreText('bread bread', { level: 'passages' });
		expect(text.hits[0]!.id.startsWith('bread/')).toBe(true);
		expect(text.hits[0]!.id).toMatch(/#0$/);
		atlas.dispose();
	});
});
