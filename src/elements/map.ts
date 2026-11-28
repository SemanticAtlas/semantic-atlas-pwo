/**
 * <sa-map>: the notes coloured by cluster on a 2D map (the core's MapView), with its legend and
 * its accessible list. Data and labels are properties; `sa-open` (detail `{ id }`) when a note
 * is opened.
 */
import { MAP_CSS, MapView, type MapData, type MapLabels } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';

export interface MapElement extends HTMLElement {
	data: MapData;
	labels: Partial<MapLabels>;
	/** Shows only the notes whose title contains all these words. */
	filter: string;
	refreshTheme(): void;
}

export function defineMapElement(registry: CustomElementRegistry, name = 'sa-map', Base: typeof HTMLElement = HTMLElement): void {
	if (registry.get(name)) return;
	class SaMap extends Base implements MapElement {
		labels: Partial<MapLabels> = {};
		private dataValue: MapData = { points: [], groups: [] };
		private filterValue = '';
		private view: MapView | null = null;

		get data(): MapData {
			return this.dataValue;
		}
		set data(value: MapData) {
			this.dataValue = value;
			if (this.view) this.view.setData(value);
			else this.mount();
		}
		get filter(): string {
			return this.filterValue;
		}
		set filter(value: string) {
			this.filterValue = value;
			this.view?.setFilter(value);
		}

		connectedCallback(): void {
			this.mount();
		}

		disconnectedCallback(): void {
			this.view?.dispose();
			this.view = null;
			this.shadowRoot?.replaceChildren();
		}

		refreshTheme(): void {
			this.view?.refreshTheme();
		}

		private mount(): void {
			if (this.view || !this.isConnected) return;
			const shadow = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
			adoptStyles(shadow, MAP_CSS);
			this.view = new MapView(host(shadow, 'sa-map-host'), {
				labels: this.labels,
				onOpen: (id) => {
					emit(this, 'sa-open', { id });
				},
			});
			this.view.setData(this.dataValue);
			if (this.filterValue) this.view.setFilter(this.filterValue);
		}
	}
	registry.define(name, SaMap);
}
