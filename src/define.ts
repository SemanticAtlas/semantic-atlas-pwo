/**
 * Defines the four elements in a registry (each window has its own): `<prefix>-relations`,
 * `<prefix>-map`, `<prefix>-explorer` and `<prefix>-space`. Nothing is defined on import.
 */
import { defineRelationsElement } from '@semanticatlas/core';
import { defineExplorerElement } from './elements/explorer.js';
import { defineMapElement } from './elements/map.js';
import { defineSpaceElement } from './elements/space.js';

export function define(options: { prefix?: string; registry?: CustomElementRegistry; Base?: typeof HTMLElement } = {}): void {
	const prefix = options.prefix ?? 'sa';
	const registry = options.registry ?? customElements;
	const Base = options.Base ?? HTMLElement;
	defineRelationsElement(registry, `${prefix}-relations`, Base);
	defineMapElement(registry, `${prefix}-map`, Base);
	defineExplorerElement(registry, `${prefix}-explorer`, Base);
	defineSpaceElement(registry, `${prefix}-space`, Base);
}
