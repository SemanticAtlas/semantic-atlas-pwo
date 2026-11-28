/**
 * <sa-map>: the notes coloured by cluster on a 2D map (the core's MapView), with its legend and
 * its accessible list. Data and labels are properties; `sa-open` (detail `{ id }`) when a note
 * is opened, `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { MAP_CSS, MapView, checkViewState } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';
export function defineMapElement(registry, name = 'sa-map', Base = HTMLElement) {
    if (registry.get(name))
        return;
    class SaMap extends Base {
        labels = {};
        dataValue = { points: [], groups: [] };
        filterValue = '';
        view = null;
        reducedMotion = undefined;
        pendingState = null;
        getViewState() {
            return this.view?.getViewState() ?? null;
        }
        setViewState(state, options = {}) {
            checkViewState(state, 'map', 2);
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
            if (!this.view || !this.pendingState || this.dataValue.points.length === 0)
                return;
            this.view.setViewState(this.pendingState.state, this.pendingState.options);
            this.pendingState = null;
        }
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
        refreshTheme() {
            this.view?.refreshTheme();
        }
        mount() {
            if (this.view || !this.isConnected)
                return;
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
            if (this.filterValue)
                this.view.setFilter(this.filterValue);
            this.applyPending();
        }
    }
    registry.define(name, SaMap);
}
//# sourceMappingURL=map.js.map