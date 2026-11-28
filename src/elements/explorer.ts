/**
 * <sa-explorer>: the notes placed by meaning (a projection or the free physics), coloured and
 * sized by the host, with links by kind, suggested links and a drift path (the core's
 * ExplorerView). `sa-open` (detail `{ id }`) and `sa-select` (detail `{ id }`, null when cleared).
 */
import { EXPLORER_CSS, ExplorerView, type ExplorerData, type ExplorerEdgeKind, type ExplorerLabels } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';

export interface ExplorerElement extends HTMLElement {
	data: ExplorerData;
	labels: Partial<ExplorerLabels>;
	edgeKinds: ExplorerEdgeKind[];
	filter: string;
	/** Moves the notes (same order as `data.nodes`), animated unless motion is reduced. */
	setPositions(x: Float32Array, y: Float32Array): void;
	/** Positions computed frame after frame (free physics). */
	setLivePositions(x: Float32Array, y: Float32Array): void;
	select(id: string | null): void;
	setPath(ids: readonly string[]): void;
	fitAll(): void;
	refreshTheme(): void;
}

export function defineExplorerElement(registry: CustomElementRegistry, name = 'sa-explorer', Base: typeof HTMLElement = HTMLElement): void {
	if (registry.get(name)) return;
	class SaExplorer extends Base implements ExplorerElement {
		labels: Partial<ExplorerLabels> = {};
		private dataValue: ExplorerData = { nodes: [], edges: [], legend: { type: 'categories', entries: [] } };
		private kinds: ExplorerEdgeKind[] = ['link', 'embed', 'property', 'suggested'];
		private filterValue = '';
		private view: ExplorerView | null = null;

		get data(): ExplorerData {
			return this.dataValue;
		}
		set data(value: ExplorerData) {
			this.dataValue = value;
			if (this.view) this.view.setData(value);
			else this.mount();
		}
		get edgeKinds(): ExplorerEdgeKind[] {
			return this.kinds;
		}
		set edgeKinds(value: ExplorerEdgeKind[]) {
			this.kinds = [...value];
			this.view?.setEdgeKinds(this.kinds);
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

		setPositions(x: Float32Array, y: Float32Array): void {
			this.view?.setPositions(x, y);
		}

		setLivePositions(x: Float32Array, y: Float32Array): void {
			this.view?.setLivePositions(x, y);
		}

		select(id: string | null): void {
			this.view?.select(id, { centre: true });
		}

		setPath(ids: readonly string[]): void {
			this.view?.setPath(ids);
		}

		fitAll(): void {
			this.view?.fitAll();
		}

		refreshTheme(): void {
			this.view?.refreshTheme();
		}

		private mount(): void {
			if (this.view || !this.isConnected) return;
			const shadow = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
			adoptStyles(shadow, EXPLORER_CSS);
			this.view = new ExplorerView(host(shadow, 'sa-explorer-host'), {
				labels: this.labels,
				neighbourHighlight: true,
				onOpen: (id) => {
					emit(this, 'sa-open', { id });
				},
				onSelect: (id) => {
					emit(this, 'sa-select', { id });
				},
			});
			this.view.setData(this.dataValue);
			this.view.setEdgeKinds(this.kinds);
			if (this.filterValue) this.view.setFilter(this.filterValue);
		}
	}
	registry.define(name, SaExplorer);
}
