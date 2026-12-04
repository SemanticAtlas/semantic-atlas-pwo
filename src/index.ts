/**
 * @semanticatlas/pwo: Semantic Atlas as web components and a facade, for progressive-web-office.
 * Import has no side effect: call `define()` to register the elements and `createSemanticAtlas`
 * for the facade. No network request is made; the host provides WebAssembly, model files and,
 * if it wishes, the workers.
 */
export { define, supportsSpace, deviceHint, type DeviceHint, type MapElement, type ExplorerElement, type SpaceElement } from '@semanticatlas/web';
export * from '@semanticatlas/web';
export { createSemanticAtlas, SemanticAtlas, type AtlasLevel, type AtlasOptions, type AnalyzeInput, type AnalysisNote, type WasmSource, type HostModelSpec } from './atlas.js';
export { installModel, storedModel, type ModelSource, type ManifestFile, type Progress, type AssetKey } from './model.js';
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
	passageId,
	passageNote,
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
	type PassageItem,
	type PassageHit,
	type SectionItem,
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
