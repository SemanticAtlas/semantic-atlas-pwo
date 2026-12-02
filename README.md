# @semanticatlas/pwo

Semantic Atlas as web components and a facade, for [progressive-web-office](https://github.com/s-celles/progressive-web-office) and any web application that wants to map a folder of notes by meaning.

- **Elements** (vanilla custom elements, shadow DOM, no framework): `<sa-relations>` (link graph), `<sa-map>` (map by cluster), `<sa-explorer>` (notes by meaning, colour and size by any variable, links, drift, free physics), `<sa-space>` (3D with WebGL 2, an accessible list without it).
- **Facade** `createSemanticAtlas`: the local embedding model (installed only when the host asks, every file checked by SHA-256), an index updated only for changed notes, hybrid search, related notes, the analysis (by meaning with the model, by the links without it), projections, the structure report and the physics.
- **No network**: WebAssembly modules, model files and workers come from the host. Every user-facing string is a parameter. Accessible lists and keyboard paths in every view; reduced motion respected.

The elements now live in [@semanticatlas/web](https://github.com/SemanticAtlas/semantic-atlas-web) and remain re-exported here; the facade and worker entry points remain in PWO. Built on [@semanticatlas/core](https://github.com/SemanticAtlas/semantic-atlas-core) and [@semanticatlas/engine](https://github.com/SemanticAtlas/semantic-atlas-engine). MIT.

```ts
import { define, createSemanticAtlas, supportsSpace, deviceHint } from '@semanticatlas/pwo';
import engineUrl from '@semanticatlas/engine/engine.wasm?url';

define(); // <sa-relations>, <sa-map>, <sa-explorer>, <sa-space>
const atlas = createSemanticAtlas({
	engineWasm: () => fetch(engineUrl).then((r) => r.arrayBuffer()), // the host fetches its own assets
	embedWasm: () => fetch(embedUrl).then((r) => r.arrayBuffer()),
	folderKey: 'my-folder',
});
const result = await atlas.analyze({ notes, links }); // by the links until the model is installed
```

See [docs/API.md](docs/API.md) for the elements, the facade, the model installation and the events.

An application can instead supply its own embedder and matching model spec. This enables an experimental desktop Clipstral backend supplied by the core; it is not a built-in browser model or a PWO application setting.

## Installation

```json
"@semanticatlas/pwo": "github:SemanticAtlas/semantic-atlas-pwo#pwo-dist-v0.6.0"
```

## Development

`just check` runs lint (strict TypeScript, no `eval`, no `innerHTML`, no Node built-ins), types, tests (Vitest, happy-dom, fake-indexeddb, the real engine) and the build. `just dist` builds the distribution tag.

## License

MIT. The embedding model (granite-embedding-97m-multilingual-r2 by IBM) is under Apache-2.0 and is never bundled: the host gets it with its user's consent.
