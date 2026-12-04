# API

## Installing

`"@semanticatlas/pwo": "github:SemanticAtlas/semantic-atlas-pwo#pwo-dist-v<version>"`. Its dependencies `@semanticatlas/core` and `@semanticatlas/engine` are git tags too. When updating, npm (11) may keep the versions of these two that an existing `package-lock.json` already holds, although the new version asks for others: check `npm ls @semanticatlas/core @semanticatlas/engine` against the versions named in this package's CHANGELOG, and if they differ, list them in your own `package.json` with the same tags (or regenerate the lockfile).

## Elements

The reusable implementations live in [@semanticatlas/web](https://github.com/SemanticAtlas/semantic-atlas-web); PWO 0.7.1 re-exports web 0.6.1, including timeline, discovery, statistics, reviewed-research, landscape helpers and 3D display/orientation controls. See the [web API](https://github.com/SemanticAtlas/semantic-atlas-web/blob/main/docs/API.md) and its parity inventory for exact contracts and host responsibilities. Both use core 0.21.1; check the resolved tree to avoid duplicate, incompatible core instances. The quality neighbourhood adjusts to vault size, including when quality evaluation uses a small sample of query points.

`define({ prefix = 'sa', registry = customElements, Base = HTMLElement })` defines `<prefix>-relations`, `<prefix>-map`, `<prefix>-explorer` and `<prefix>-space`. Nothing is defined on import. Data, labels and options are **properties** (not attributes). Events are `CustomEvent`s that bubble and cross the shadow root:

| Event | Detail | Sent by |
|---|---|---|
| `sa-open` | `{ id, ghost? }` | every element: a note is opened (click, double-click, Enter) |
| `sa-select` | `{ id }` (`null` when cleared) | explorer, space |
| `sa-viewchange` | the `ViewState` | every element, about 300 ms after the user moved the camera or selected, and after `centerOn` (not after `setViewState`) |

Suggested links (`Suggestion` from the analysis) are drawn by the explorer as dashed links; the host shows them with their reasons and inserts a link when the user asks (the component never changes a note).

- **`<sa-relations>`**: `atlas` (from `await atlas.relations()`), `data` (`{ nodes, edges }`), `labels`, `focusNote`, `depth`, `showUnresolved`, `reducedMotion`. Disconnected groups are packed when that shows the notes larger.
- **`<sa-map>`**: `data` (`{ points: { id, label, group, x, y, size }[], groups: { id, name, stability }[] }`), `labels`, `filter`. Colour by cluster (colour-blind-safe palette), names at the centres, legend (isolate a cluster), accessible table.
- **`<sa-explorer>`**: `data` (`{ nodes: { id, label, x, y, colour, size }[], edges: { a, b, kind }[], legend, areas? }`), `labels`, `edgeKinds`, `filter`; `setPositions(x, y)` (animated), `setLivePositions(x, y)` (physics frames), `select(id)`, `setPath(ids)`, `fitAll()`. Colours and sizes come from the host: `categoricalColours`, `numericColours` (viridis by rank, missing values grey) and `sizes` are exported for that.
- **`<sa-space>`**: `data` (`{ nodes: { id, label, x, y, z, colour, size }[], edges, areas? }`), `labels` (plus `fallbackList`, `otherNotes`), `supported`, `setLivePositions(x, y, z)`, `select(id)`, `fitAll()`. Without WebGL 2, an accessible list of the notes by area replaces the drawing; `supportsSpace()` tells it beforehand, so the host may show the explorer instead.

### View state and guided tours (every element)

- `getViewState(): ViewState | null`: the state now, synchronously (read it in an `sa-open` handler, before `sa-viewchange`); `null` before the first render.
- `setViewState(state, { animate? })`: filters first (`<sa-relations>`: `focus` and `depth`, an unknown focus shows every note; `<sa-map>`: `group`, the cluster shown alone), then the selection (an unknown or hidden note selects nothing), then the **camera as given** (restoring a selection never moves it). No animation by default. Given before the element has its data, the state is applied when the data arrives. A state of another `kind` or `version` throws `ViewStateError`: catch it and call `fitAll()`.
- `centerOn(id, { animate?, zoom? })`: selects a note that is shown and centres it; `false`, with nothing changed, when it is not shown (filtered out, outside the `<sa-relations>` focus and depth, in another isolated cluster, unknown). `<sa-relations>` keeps its focus and depth: widen them yourself (`focusNote`, `depth`) and call it again. `zoom` is relative to the view of every note shown (1); without it the zoom is kept. Animated by default, never with reduced motion (`reducedMotion` property, default the user's `prefers-reduced-motion`).
- Shape: `{ version: 1, kind: 'relations' | 'map' | 'explorer' | 'space', camera, selected, focus?, depth?, group?, path? }`. 2D camera `{ x, y, scale, width, height }` (world centre, pixels per unit, and the view size it was taken in: restored in another size, the same area stays visible); space `{ target: [x, y, z], distance, yaw, pitch }`. Not in the state: data, the text filter, encodings and live positions (the host has them).

### Groups in `<sa-relations>`

`data.nodes[i].group` (a cluster id) and `data.groups` (`{ id, name }[]`) colour the notes like `<sa-map>`, add a **Group** column to the table of links (with a `group` label) and the group name to a note's tooltip. The exact colour of a group, for a legend: `colourOf(group)` (exported) or the element's `groupColour(group)`; it does not depend on the theme (18 colour-blind-safe colours, repeated beyond).

Styles: each element adopts its stylesheet in its shadow root (constructable stylesheet when available); theme with the `--sa-*` custom properties (`--sa-node`, `--sa-accent`, `--sa-edge`, `--sa-text`, `--sa-background`, `--sa-font`). `MAP_CSS`, `EXPLORER_CSS`, `SPACE_CSS` and `RELATIONS_CSS` are exported too.

## Facade

```ts
const atlas = createSemanticAtlas({
	engineWasm,              // bytes, a WebAssembly.Module, or () => Promise<bytes>
	embedWasm,               // the same, for the model (optional until the model is used)
	folderKey,               // names this folder's index on the device
	workers?: { analysis?, embed?, physics? },   // factories; default: the module workers of this package
	indexedDB?, settings?, spec?, embedder?, centring?,
	threads?: { helpers, workerType? },          // with embed-mt.wasm as embedWasm: kernel threads
});
```

| Method | What it does |
|---|---|
| `relations()` | engine for `<sa-relations>` |
| `modelInstalled()` | the model's files are on the device, or the host supplied an embedder (without checking its readiness) |
| `installModel(source, onProgress)` | gets, checks (SHA-256) and keeps the model: only after the user agreed |
| `loadModel()` | opens the index with the host's embedder or starts the embedding worker; false without an installed model |
| `update(notes, { onProgress, signal })` | embeds new and changed notes only (content hash) |
| `remove(ids)` | forgets deleted notes |
| `search(query, k)` | hybrid search (passages and notes by meaning, words by BM25) |
| `scoreAxes(axes, { ids? })` | each axis `{ id, text?, examples? }` (a free text, example notes, or both): per note the cosine with each axis (`scores`, in the order of `axes`), its `centiles`, the `nearest` axis, `relevance` and `relevanceCentile`; `countByAxis` over the notes returned; `missing` (asked notes without a vector), `axes[k].missingExamples`. Centiles are among **all the notes of the folder**, even when `ids` asks for some, so a filtered matrix keeps its colours. `AxisError` (`axis`) for an axis without any vector or an id given twice. Needs the model |
| `scoreText(text, { ids?, level? })` | `{ hits: { id, score, centile }[], missing }`, ranked by cosine with the text; centiles among all the notes of the folder. `level: 'passages'`: passages instead (passage ids). Needs the model |
| `related(id, k, { minCentile })` | closest notes, with their best passage and their `centile` among random pairs of notes (below about 90, hardly related); `minCentile` leaves out the weaker ones |
| `analyze({ notes, links }, previous?, { level? })` | clusters, names, roles, map, suggested links: by meaning with the model (`mode: 'meaning'`), by the links otherwise (`mode: 'links'`). `level: 'passages'`: the same for the passages (see below) |
| `project(method, { dims, previous, level? })` | t-SNE, UMAP or PaCMAP (2D or 3D) with its measured quality; `ids[i]` is the note (or passage) of the point `(x[i], y[i], z[i])` |
| `indexedIds({ level? })` | ids of the indexed notes (or passages), in the order used by `project` |
| `passages({ notes? })` | the passages the model embedded: `{ id: 'note#k', note, index, start, end, headings }[]`, sorted by note then order |
| `sections({ notes? })` | the passages of a note grouped by heading path: `{ id: 'note#s<k>', note, index, start, end, headings, passages }[]` |
| `relatedPassages(id, k, { otherNotes?, minCentile? })` | closest passages to a passage, `{ id, score, centile, passage }[]`, centiles among random pairs of passages; `otherNotes` for bridges between documents |
| `structure(result, { links, folders, tags })` | links, folders and tags against the clusters; misplaced notes |
| `physics()` | a physics client (free physics, its own worker) |
| `clear(model?)` | deletes this folder's index (and the model) |
| `dispose()` | stops the workers |

**Languages.** By default, vectors are centred by language (French or English, guessed from each note's common words) before related notes, search, analysis and projections; queries are centred the same way. `centring: 'none'` leaves vectors uncentred, which can be preferable for other languages and models.

**Short notes.** With very short notes (a title and a sentence) or few notes, the closest note may be off topic: the model has little to go on and something is always "closest". Show or filter by `centile` (e.g. `minCentile: 90`) rather than by the raw score, whose scale depends on the model.

`previous` (identifiers, names and positions of the last analysis) keeps the clusters and the map stable: keep `result.notes` and `result.clusters` between runs.

## Model installation

`installModel(source)` accepts three sources; none makes a request of its own:

- `{ type: 'files', files }`: files picked by the user, recognised by their SHA-256 whatever their names;
- `{ type: 'parts', manifest, read }`: the model site (https://semanticatlas.github.io/semantic-atlas-models/, CORS `*`): the host fetches `granite-r2-q8_0-v1/manifest.json` and gives a `read(name)` of its files and parts; each part and the reassembled file are checked;
- `{ type: 'transport', transport, signal }`: a range transport of the host (resumable).

Pinned files (release `granite-r2-q8_0-v1`): weights `granite-r2-q8_0.gguf` 103,565,952 B, SHA-256 `719ab1b32b70af994c03e0761f9be8f6034124ddeec8cfe8ac12f79d131caf29`; tokenizer `granite-r2-tokenizer.json` 25,301,672 B, `4f2842d568e2724370aec203652a42ac783c7937f8347a1a2cc7506d71f1582f`; config `granite-r2-config.json` 1,216 B, `de948b0bdc6f356afad7a84b276d8dd7e7fe10fb9add1bb5e610621c28e41ebc`.

### Choice of model

`spec` picks the model (default `MODELS['granite-r2-q8_0']`). `MODELS['qwen3-0.6b-q8_0']` (Qwen3-Embedding-0.6B, Apache-2.0, `desktopOnly: true`) gives better maps and search across languages (topic purity of the 10 closest notes 0.731 against 0.705, title search across French and English 0.912 against 0.854) but is about 14 times slower (about 50 minutes for 500 notes on one core) and needs about 660 MB of memory: offer it on computers only (`deviceHint()`), as an option the user chooses knowing the cost. Its vectors are cut to 512 dimensions (`outputDims`, passed to the worker). Each folder's index belongs to one model: changing `spec` means `clear()` and indexing again.

Its files are the official ones on Hugging Face at a fixed commit (CORS `*`, ranges, redirect to `*.cdn.hf.co`), not on the model site: use `{ type: 'transport' }` with the URLs of `spec.assets`, or `{ type: 'files' }`. Weights `Qwen3-Embedding-0.6B-Q8_0.gguf` 639,150,592 B, SHA-256 `06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439`; tokenizer `tokenizer.json` 11,423,705 B, `def76fb086971c7867b829c23a26261e38d9d74e02139253b38aeb9df8b4b50a`; config `config.json` 727 B, `b5bf1f51fc45be473a54718cef92448d90a1be001bf9b9a44b8c7f10a19feaa9`.

### Host-owned embedder

Pass `embedder` and an explicit, matching `spec` to `createSemanticAtlas`, then call `loadModel()`; no model download, model store or embedding worker is used. The host creates, checks and disposes the embedder, keeps its passage settings identical to `settings`, and obtains consent before any private content is sent to another process or service. `modelInstalled()` reports that an embedder was supplied, not whether it is responsive. `installModel()` rejects this configuration. `dispose()` and `clear()` do not close a host-owned backend.

The shared core's experimental Clipstral adapter and desktop Python worker can be supplied this way, with its `CLIPSTRAL_MODEL` spec and optionally `centring: 'none'`. They are not included in the currently pinned core release; a host must explicitly provide a core version containing them. A browser cannot start the Python worker, and the PWO application has no built-in Clipstral setting or image index. See the [core backend guide](https://github.com/SemanticAtlas/semantic-atlas-core/blob/main/src/embed/clipstral-runtime/README.md) for model size, privacy and limitations.

### Atlas of passages and sections

Each note is embedded passage by passage. One index gives three levels for `analyze`, `project` and `indexedIds` (`level: 'notes' | 'sections' | 'passages'`), with the vectors computed while indexing: nothing is embedded again.

- **Passages**: ids `passageId(note, k)` = `note#k` (`passageNote(id)` gives the note). `passages()` gives each one's `start` and `end`, characters of the text given to `update`, spanning the sections (paragraphs, lists...) its words come from, and its `headings`: to open a document at a passage, or find the passage under a cursor and `centerOn` it in an element fed with passage points.
- **Sections**: ids `note#s<k>`: the consecutive passages of a note under one heading path (the deepest heading that has passages: a heading, a slide, a sheet, a page given as heading sections), with the normalised mean of their vectors. `sections()` lists them with their passages.
- **Boundary**: `createSemanticAtlas({ settings: { passageBoundary: 'section' } })` cuts every section on its own (a passage never goes across a paragraph; a short paragraph is one passage whose range is exactly its own). The default 'heading' cuts the sections under one heading together, up to 256 tokens with an overlap of 32. Changing it rebuilds the index.
- **Feeding documents**: one note per document (its whole plain text as `text`), with `sections` in reading order: heading sections (`kind: 'heading'`, `level`, `heading`) for headings, slides, sheets and pages, nested by level, and `'paragraph'` (or `'list'`, `'table'`, `'quote'`...) sections with their ranges in `text`.
- **Results**: in `result.notes` the keys are passage (or section) ids; `nearDuplicates` are repeated passages, `isolation` the outliers. `relatedPassages(id, k, { otherNotes: true })` gives the bridges between documents and a side panel of close passages; `scoreText(text, { level: 'passages' })` finds where a text belongs.
- Give each note's whole text in `notes[i].text` to `analyze` so that cluster names come from the passages' words. Passages and sections have no links between them: suggested links are not evaluated at these levels. A note too short to have a passage has none.

### Kernel threads

With `@semanticatlas/engine/embed-mt.wasm` as `embedWasm` and `threads: { helpers }`, embedding runs on `helpers + 1` threads: Qwen3-Embedding-0.6B about 3.3 times faster with 4 threads, the vectors the same bits. It needs `SharedArrayBuffer` (a cross-origin isolated page: `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`) and module workers that can start workers; the embedding worker starts copies of itself (`workerType`, 'module' by default). Without them, use `embed.wasm` and no `threads`.

## Device

- `supportsSpace()`: WebGL 2 is available.
- `deviceHint()`: `{ phone, lowMemory, memoryGb }` from the user agent hints (or a coarse pointer and a small screen) and `deviceMemory` when the browser tells. Measured on a computer: about 105 MB of WebAssembly memory with the model loaded and about 2 notes a second; phones were not measured.

## Bundling

ESM, ES2022, no side effect on import except the worker entry files. The default workers are created with `new Worker(new URL('./workers/<name>.worker.js', import.meta.url), { type: 'module' })`, which Vite and Rollup emit as separate assets. No `eval`, no `new Function`; WebAssembly needs `'wasm-unsafe-eval'` in the CSP.
