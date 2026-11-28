/**
 * <sa-explorer>: the notes placed by meaning (a projection or the free physics), coloured and
 * sized by the host, with links by kind, suggested links and a drift path (the core's
 * ExplorerView). `sa-open` (detail `{ id }`) and `sa-select` (detail `{ id }`, null when cleared).
 */
import { EXPLORER_CSS, ExplorerView } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';
export function defineExplorerElement(registry, name = 'sa-explorer', Base = HTMLElement) {
    if (registry.get(name))
        return;
    class SaExplorer extends Base {
        labels = {};
        dataValue = { nodes: [], edges: [], legend: { type: 'categories', entries: [] } };
        kinds = ['link', 'embed', 'property', 'suggested'];
        filterValue = '';
        view = null;
        get data() {
            return this.dataValue;
        }
        set data(value) {
            this.dataValue = value;
            if (this.view)
                this.view.setData(value);
            else
                this.mount();
        }
        get edgeKinds() {
            return this.kinds;
        }
        set edgeKinds(value) {
            this.kinds = [...value];
            this.view?.setEdgeKinds(this.kinds);
        }
        get filter() {
            return this.filterValue;
        }
        set filter(value) {
            this.filterValue = value;
            this.view?.setFilter(value);
        }
        connectedCallback() {
            this.mount();
        }
        disconnectedCallback() {
            this.view?.dispose();
            this.view = null;
            this.shadowRoot?.replaceChildren();
        }
        setPositions(x, y) {
            this.view?.setPositions(x, y);
        }
        setLivePositions(x, y) {
            this.view?.setLivePositions(x, y);
        }
        select(id) {
            this.view?.select(id, { centre: true });
        }
        setPath(ids) {
            this.view?.setPath(ids);
        }
        fitAll() {
            this.view?.fitAll();
        }
        refreshTheme() {
            this.view?.refreshTheme();
        }
        mount() {
            if (this.view || !this.isConnected)
                return;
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
            if (this.filterValue)
                this.view.setFilter(this.filterValue);
        }
    }
    registry.define(name, SaExplorer);
}
//# sourceMappingURL=explorer.js.map