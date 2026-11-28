# API

## Elements

`define({ prefix = 'sa', registry = customElements, Base = HTMLElement })` defines `<prefix>-relations`, `<prefix>-map`, `<prefix>-explorer` and `<prefix>-space`. Nothing is defined on import. Data, labels and options are **properties** (not attributes). Events are `CustomEvent`s that bubble and cross the shadow root:

| Event | Detail | Sent by |
|---|---|---|
| `sa-open` | `{ id, ghost? }` | every element: a note is opened (click, double-click, Enter) |
| `sa-select` | `{ id }` (`null` when cleared) | explorer, space |

Suggested links (`Suggestion` from the analysis) are drawn by the explorer as dashed links; the host shows them with their reasons and inserts a link when the user asks (the component never changes a note).

- **`<sa-relations>`**: `atlas` (from `await atlas.relations()`), `data` (`{ nodes, edges }`), `labels`, `focusNote`, `depth`, `showUnresolved`, `reducedMotion`. Disconnected groups are packed when that shows the notes larger.
- **`<sa-map>`**: `data` (`{ points: { id, label, group, x, y, size }[], groups: { id, name, stability }[] }`), `labels`, `filter`. Colour by cluster (colour-blind-safe palette), names at the centres, legend (isolate a cluster), accessible table.
- **`<sa-explorer>`**: `data` (`{ nodes: { id, label, x, y, colour, size }[], edges: { a, b, kind }[], legend, areas? }`), `labels`, `edgeKinds`, `filter`; `setPositions(x, y)` (animated), `setLivePositions(x, y)` (physics frames), `select(id)`, `setPath(ids)`, `fitAll()`. Colours and sizes come from the host: `categoricalColours`, `numericColours` (viridis by rank, missing values grey) and `sizes` are exported for that.
- **`<sa-space>`**: `data` (`{ nodes: { id, label, x, y, z, colour, size }[], edges, areas? }`), `labels` (plus `fallbackList`, `otherNotes`), `supported`, `setLivePositions(x, y, z)`, `select(id)`, `fitAll()`. Without WebGL 2, an accessible list of the notes by area replaces the drawing; `supportsSpace()` tells it beforehand, so the host may show the explorer instead.

Styles: each element adopts its stylesheet in its shadow root (constructable stylesheet when available); theme with the `--sa-*` custom properties (`--sa-node`, `--sa-accent`, `--sa-edge`, `--sa-text`, `--sa-background`, `--sa-font`). `MAP_CSS`, `EXPLORER_CSS`, `SPACE_CSS` and `RELATIONS_CSS` are exported too.

## Facade

```ts
const atlas = createSemanticAtlas({
	engineWasm,              // bytes, a WebAssembly.Module, or () => Promise<bytes>
	embedWasm,               // the same, for the model (optional until the model is used)
	folderKey,               // names this folder's index on the device
	workers?: { analysis?, embed?, physics? },   // factories; default: the module workers of this package
	indexedDB?, settings?, spec?,
});
```

| Method | What it does |
|---|---|
| `relations()` | engine for `<sa-relations>` |
| `modelInstalled()` | the model's files are on the device |
| `installModel(source, onProgress)` | gets, checks (SHA-256) and keeps the model: only after the user agreed |
| `loadModel()` | starts the embedding worker and opens the index; false without the model |
| `update(notes, { onProgress, signal })` | embeds new and changed notes only (content hash) |
| `remove(ids)` | forgets deleted notes |
| `search(query, k)` | hybrid search (passages and notes by meaning, words by BM25) |
| `related(id, k, { minCentile })` | closest notes, with their best passage and their `centile` among random pairs of notes (below about 90, hardly related); `minCentile` leaves out the weaker ones |
| `analyze({ notes, links }, previous?)` | clusters, names, roles, map, suggested links: by meaning with the model (`mode: 'meaning'`), by the links otherwise (`mode: 'links'`) |
| `project(method, { dims, previous })` | t-SNE, UMAP or PaCMAP (2D or 3D) with its measured quality; `ids[i]` is the note of the point `(x[i], y[i], z[i])` |
| `indexedIds()` | ids of the indexed notes, in the order used by `project` |
| `structure(result, { links, folders, tags })` | links, folders and tags against the clusters; misplaced notes |
| `physics()` | a physics client (free physics, its own worker) |
| `clear(model?)` | deletes this folder's index (and the model) |
| `dispose()` | stops the workers |

**Languages.** Vectors are centred by language (French or English, guessed from each note's common words) before related notes, search, analysis and projections, so that a note and its translation, or two notes on one topic in two languages, come close; queries are centred the same way.

**Short notes.** With very short notes (a title and a sentence) or few notes, the closest note may be off topic: the model has little to go on and something is always "closest". Show or filter by `centile` (e.g. `minCentile: 90`) rather than by the raw score, whose scale depends on the model.

`previous` (identifiers, names and positions of the last analysis) keeps the clusters and the map stable: keep `result.notes` and `result.clusters` between runs.

## Model installation

`installModel(source)` accepts three sources; none makes a request of its own:

- `{ type: 'files', files }`: files picked by the user, recognised by their SHA-256 whatever their names;
- `{ type: 'parts', manifest, read }`: the model site (https://semanticatlas.github.io/semantic-atlas-models/, CORS `*`): the host fetches `granite-r2-q8_0-v1/manifest.json` and gives a `read(name)` of its files and parts; each part and the reassembled file are checked;
- `{ type: 'transport', transport, signal }`: a range transport of the host (resumable).

Pinned files (release `granite-r2-q8_0-v1`): weights `granite-r2-q8_0.gguf` 103,565,952 B, SHA-256 `719ab1b32b70af994c03e0761f9be8f6034124ddeec8cfe8ac12f79d131caf29`; tokenizer `granite-r2-tokenizer.json` 25,301,672 B, `4f2842d568e2724370aec203652a42ac783c7937f8347a1a2cc7506d71f1582f`; config `granite-r2-config.json` 1,216 B, `de948b0bdc6f356afad7a84b276d8dd7e7fe10fb9add1bb5e610621c28e41ebc`.

## Device

- `supportsSpace()`: WebGL 2 is available.
- `deviceHint()`: `{ phone, lowMemory, memoryGb }` from the user agent hints (or a coarse pointer and a small screen) and `deviceMemory` when the browser tells. Measured on a computer: about 105 MB of WebAssembly memory with the model loaded and about 2 notes a second; phones were not measured.

## Bundling

ESM, ES2022, no side effect on import except the worker entry files. The default workers are created with `new Worker(new URL('./workers/<name>.worker.js', import.meta.url), { type: 'module' })`, which Vite and Rollup emit as separate assets. No `eval`, no `new Function`; WebAssembly needs `'wasm-unsafe-eval'` in the CSP.
