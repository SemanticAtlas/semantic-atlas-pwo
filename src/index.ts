/**
 * @semanticatlas/pwo: Semantic Atlas as web components and a facade, for progressive-web-office.
 * Import has no side effect: call `define()` to register the elements and `createSemanticAtlas`
 * for the facade. No network request is made; the host provides WebAssembly, model files and,
 * if it wishes, the workers.
 */
export { define } from './define.js';
export { createSemanticAtlas, SemanticAtlas, type AtlasOptions, type AnalyzeInput, type AnalysisNote, type WasmSource } from './atlas.js';
export { installModel, storedModel, type ModelSource, type ManifestFile, type Progress, type AssetKey } from './model.js';
export { supportsSpace, deviceHint, type DeviceHint } from './device.js';
export type { MapElement } from './elements/map.js';
export type { ExplorerElement } from './elements/explorer.js';
export type { SpaceElement } from './elements/space.js';
export {
	MAP_CSS,
	EXPLORER_CSS,
	SPACE_CSS,
	RELATIONS_CSS,
	MODELS,
	DEFAULT_MODEL,
	categoricalColours,
	numericColours,
	sizes,
	colourOf,
	ViewStateError,
	AxisError,
	driftStep,
	pairKey,
	type NoteInput,
	type EdgeInput,
	type AnalysisResult,
	type StructureReport,
	type IndexHit,
	type MapData,
	type MapLabels,
	type ExplorerData,
	type ExplorerLabels,
	type ExplorerEdgeKind,
	type SpaceData,
	type SpaceLabels,
	type RelationsData,
	type ViewState,
	type ViewKind,
	type Camera2DState,
	type Camera3DState,
	type RestoreOptions,
	type CenterOptions,
	type AxisInput,
	type AxisScores,
	type NoteAxes,
	type RelationsLabels,
	type Suggestion,
	type ProjectionResult,
} from '@semanticatlas/core';
