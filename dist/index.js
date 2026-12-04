/**
 * @semanticatlas/pwo: Semantic Atlas as web components and a facade, for progressive-web-office.
 * Import has no side effect: call `define()` to register the elements and `createSemanticAtlas`
 * for the facade. No network request is made; the host provides WebAssembly, model files and,
 * if it wishes, the workers.
 */
export { define, supportsSpace, deviceHint } from '@semanticatlas/web';
export * from '@semanticatlas/web';
export { createSemanticAtlas, SemanticAtlas } from './atlas.js';
export { installModel, storedModel } from './model.js';
export { MAP_CSS, EXPLORER_CSS, SPACE_CSS, RELATIONS_CSS, MODELS, DEFAULT_MODEL, categoricalColours, numericColours, sizes, colourOf, passageId, passageNote, ViewStateError, AxisError, driftStep, pairKey, } from '@semanticatlas/core';
//# sourceMappingURL=index.js.map