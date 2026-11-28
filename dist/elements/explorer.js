/**
 * <sa-explorer>: the notes placed by meaning (a projection or the free physics), coloured and
 * sized by the host, with links by kind, suggested links and a drift path (the core's
 * ExplorerView). `sa-open` (detail `{ id }`), `sa-select` (detail `{ id }`, null when cleared) and
 * `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { EXPLORER_CSS, ExplorerView, checkViewState } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';
export function defineExplorerElement(registry, name = 'sa-explorer', Base = HTMLElement) {
    if (registry.get(name))
        return;
    class SaExplorer extends Base {
        labels = {};
        dataValue = { nodes: [], edges: [], legend: { type: 'categories', entries: [] } };
        kinds = ['link', 'embed', 'property', 'suggested'];
        filterValue = '';
        reducedMotion = undefined;
        pendingState = null;
        getViewState() {
            return this.view?.getViewState() ?? null;
        }
        setViewState(state, options = {}) {
            checkViewState(state, 'explorer', 2);
            if (this.view)
                this.view.setViewState(state, options);
            else
                this.pendingState = { state, options };
        }
        centerOn(id, options = {}) {
            return this.view?.centerOn(id, options) ?? false;
        }
        /** Applies a state given before the view and its data existed. */
        applyPending() {
            if (!this.view || !this.pendingState || this.dataValue.nodes.length === 0)
                return;
            this.view.setViewState(this.pendingState.state, this.pendingState.options);
            this.pendingState = null;
        }
        view = null;
        get data() {
            return this.dataValue;
        }
        set data(value) {
            this.dataValue = value;
            if (this.view) {
                this.view.setData(value);
                this.applyPending();
            }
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
                ...(this.reducedMotion !== undefined ? { reducedMotion: this.reducedMotion } : {}),
                onViewChange: (state) => {
                    emit(this, 'sa-viewchange', state);
                },
            });
            this.view.setData(this.dataValue);
            this.view.setEdgeKinds(this.kinds);
            if (this.filterValue)
                this.view.setFilter(this.filterValue);
            this.applyPending();
        }
    }
    registry.define(name, SaExplorer);
}
//# sourceMappingURL=explorer.js.map