# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.9.0] - 2026-12-04

### Added

- Sections level: `analyze`, `project` and `indexedIds` accept `level: 'sections'` (passages grouped by heading path, ids `note#s<k>`); `sections({ notes })` lists them.
- `relatedPassages(id, k, { otherNotes, minCentile })`: the closest passages, with centiles; `otherNotes` for bridges between documents.
- `scoreText(text, { level: 'passages' })`: passages ranked against a text.
- Setting `passageBoundary: 'section'` (in `settings`): a passage never goes across a section.
- Exported types `SectionItem` and `PassageHit`.

### Changed

- `@semanticatlas/core` 0.23.0: a passage's `start` and `end` span the sections its words come from instead of its whole heading block.

## [0.8.0] - 2026-12-04

### Added

- Atlas of passages: `analyze(input, previous, { level: 'passages' })`, `project(method, { level: 'passages' })` and `indexedIds({ level: 'passages' })` work on the passages the model embedded while indexing (clusters, near duplicates, isolated passages, maps), with no second embedding; `passages({ notes })` lists them (`note#k` ids, character ranges, headings); `passageId` and `passageNote` are exported, with the types `PassageItem` and `AtlasLevel`. For names, give each note's whole text in `notes[i].text`.

### Changed

- `@semanticatlas/core` 0.22.0.

## [0.7.1] - 2026-12-02

### Fixed

- Use core 0.21.1 and web 0.6.1 to fix projection quality for small vaults.

## [0.7.0] - 2026-12-02

### Added

- The facade accepts a host-owned embedder and matching model spec, including experimental Clipstral, without downloading a model or starting an embedding worker. The host manages consent, passage settings and backend lifetime.
- The facade can disable language centring with `centring: 'none'`.
- Re-export the shared web 0.6.0 APIs, including timeline charts, numeric gauges, discovery, statistics and 3D display/orientation controls.

### Changed

- Align the facade and web component on core 0.21.0; engine remains 0.8.0.

## [0.6.0] - 2026-12-01

### Changed

- Extract the reusable elements and device helpers to `@semanticatlas/web` 0.1.0 and re-export the existing PWO API. The facade and worker paths remain in PWO; use `@semanticatlas/core` 0.20.0.

## [0.5.0] - 2026-11-28

### Added

- View state on every element: `getViewState()`, `setViewState(state, { animate })`, `centerOn(id, { animate, zoom })`, event `sa-viewchange`, `reducedMotion` on `<sa-map>`, `<sa-explorer>` and `<sa-space>`; a state given before the data is applied when it arrives. See "View state and guided tours" in `docs/API.md`.
- Groups in `<sa-relations>` (`nodes[i].group`, `groups`): colours of `<sa-map>`, Group column, `groupColour(group)`.
- Facade: `scoreAxes(axes, { ids })` and `scoreText(text, { ids })`, centiles among all the notes of the folder; `AxisError`.
- Facade option `threads` (with `embed-mt.wasm`): kernel threads for embedding, same vectors.
- Exports: `ViewStateError`, `AxisError` and the types `ViewState`, `ViewKind`, `Camera2DState`, `Camera3DState`, `RestoreOptions`, `CenterOptions`, `AxisInput`, `AxisScores`, `NoteAxes`.

### Changed

- `@semanticatlas/core` 0.17.0 and `@semanticatlas/engine` 0.8.0 (new `embed-mt.wasm`; `engine.wasm` unchanged, `embed.wasm` rebuilt with the same functions).

## [0.4.0] - 2026-11-28

### Added

- Optional model Qwen3-Embedding-0.6B (`spec: MODELS['qwen3-0.6b-q8_0']`, computers only): better maps and search across languages, about 14 times slower; its output dimensions are passed to the embedding worker. See "Choice of model" in `docs/API.md`.

### Changed

- `@semanticatlas/core` 0.16.0 and `@semanticatlas/engine` 0.7.0 (Qwen3 encoder in `embed.wasm`; ABI unchanged, existing functions unchanged).

## [0.3.0] - 2026-11-28

### Changed

- `@semanticatlas/core` 0.15.0: vectors are centred by language (French or English, guessed from common words) before related notes, search, analysis and projections, so that they follow topics across languages; stored vectors are unchanged, nothing is embedded again.

## [0.2.0] - 2026-11-28

### Added

- `related(id, k, { minCentile })`: each related note has its `centile` among random pairs of notes of the folder, and weaker pairs can be left out (very short notes often give an off-topic "closest" note). Documented in docs/API.md.

### Changed

- `@semanticatlas/core` 0.14.0.

## [0.1.1] - 2026-11-28

### Fixed

- `project()` also returns `ids`, the note of each point in the order of `x`, `y` and `z`; `indexedIds()` gives them without projecting. The points of a projection could not be matched to their notes.

## [0.1.0] - 2026-11-28

### Added

- `define()`: the custom elements `<sa-relations>`, `<sa-map>`, `<sa-explorer>` and `<sa-space>` (accessible list without WebGL 2), with `sa-open` and `sa-select` events, labels and data as properties, stylesheets adopted in the shadow root.
- `createSemanticAtlas`: model installation from picked files, the model site's parts (manifest, SHA-256 of each part and of the whole file) or a range transport; loading of the model in the embedding worker; incremental index, hybrid search, related notes; analysis by meaning or by the links; projections; structure report; physics client; clearing.
- `supportsSpace()` and `deviceHint()`.
- Module worker entry files for the analysis, embedding and physics workers.
- Depends on `@semanticatlas/core` 0.13.1 and `@semanticatlas/engine` 0.6.0.

[Unreleased]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.9.0...HEAD
[0.9.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/SemanticAtlas/semantic-atlas-pwo/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/SemanticAtlas/semantic-atlas-pwo/releases/tag/v0.1.0
