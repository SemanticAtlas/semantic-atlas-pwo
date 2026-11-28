/**
 * <sa-map>: the notes coloured by cluster on a 2D map (the core's MapView), with its legend and
 * its accessible list. Data and labels are properties; `sa-open` (detail `{ id }`) when a note
 * is opened, `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { MAP_CSS, MapView, checkViewState, type CenterOptions, type MapData, type MapLabels, type RestoreOptions, type ViewState } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';

export interface MapElement extends HTMLElement {
	data: MapData;
	labels: Partial<MapLabels>;
	/** Shows only the notes whose title contains all these words. */
	filter: string;
	refreshTheme(): void;
	/** State of the view now (null before it is first rendered). */
	getViewState(): ViewState | null;
	/** Restores a state; given before the first render, it is applied once the view exists. */
	setViewState(state: ViewState, options?: RestoreOptions): void;
	/** Selects and centres a shown note; false, changing nothing, if it is not shown. */
	centerOn(id: string, options?: CenterOptions): boolean;
	/** Moves the camera at once instead of smoothly (default: the user's preference); read at first render. */
	reducedMotion: boolean | undefined;
}

export function defineMapElement(registry: CustomElementRegistry, name = 'sa-map', Base: typeof HTMLElement = HTMLElement): void {
	if (registry.get(name)) return;
	class SaMap extends Base implements MapElement {
		labels: Partial<MapLabels> = {};
		private dataValue: MapData = { points: [], groups: [] };
		private filterValue = '';
		private view: MapView | null = null;
		reducedMotion: boolean | undefined = undefined;
		private pendingState: { state: ViewState; options: RestoreOptions } | null = null;

		getViewState(): ViewState | null {
			return this.view?.getViewState() ?? null;
		}

		setViewState(state: ViewState, options: RestoreOptions = {}): void {
			checkViewState(state, 'map', 2);
			if (this.view) this.view.setViewState(state, options);
			else this.pendingState = { state, options };
		}

		centerOn(id: string, options: CenterOptions = {}): boolean {
			return this.view?.centerOn(id, options) ?? false;
		}

		/** Applies a state given before the view and its data existed. */
		private applyPending(): void {
			if (!this.view || !this.pendingState || this.dataValue.points.length === 0) return;
			this.view.setViewState(this.pendingState.state, this.pendingState.options);
			this.pendingState = null;
		}

		get data(): MapData {
			return this.dataValue;
		}
		set data(value: MapData) {
			this.dataValue = value;
			if (this.view) {
				this.view.setData(value);
				this.applyPending();
			}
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
				...(this.reducedMotion !== undefined ? { reducedMotion: this.reducedMotion } : {}),
				onViewChange: (state) => {
					emit(this, 'sa-viewchange', state);
				},
			});
			this.view.setData(this.dataValue);
			if (this.filterValue) this.view.setFilter(this.filterValue);
			this.applyPending();
		}
	}
	registry.define(name, SaMap);
}
