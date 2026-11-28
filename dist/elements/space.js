/**
 * <sa-space>: the notes in 3D (the core's SpaceView, WebGL 2). Without WebGL 2, an accessible
 * list of the notes, by area, replaces it. `sa-open` (detail `{ id }`), `sa-select` and
 * `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { SPACE_CSS, SpaceView, checkViewState } from '@semanticatlas/core';
import { adoptStyles, emit, host } from './base.js';
const FALLBACK_CSS = `
.sa-space-fallback { overflow: auto; max-height: 100%; }
.sa-space-fallback h3 { font-size: 1em; margin: 0.5rem 0 0.2rem; }
.sa-space-fallback ul { margin: 0; padding-inline-start: 1.2rem; }
.sa-space-fallback button { font: inherit; color: inherit; background: none; border: none; padding: 0.1rem; min-height: 24px; cursor: pointer; text-decoration: underline; }
`;
export function defineSpaceElement(registry, name = 'sa-space', Base = HTMLElement) {
    if (registry.get(name))
        return;
    class SaSpace extends Base {
        labels = {};
        dataValue = { nodes: [], edges: [] };
        view = null;
        fallback = null;
        reducedMotion = undefined;
        pendingState = null;
        getViewState() {
            return this.view?.getViewState() ?? null;
        }
        setViewState(state, options = {}) {
            checkViewState(state, 'space', 3);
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
        get supported() {
            return this.view?.supported() ?? false;
        }
        get data() {
            return this.dataValue;
        }
        set data(value) {
            this.dataValue = value;
            if (this.view) {
                this.view.setData(value);
                this.applyPending();
                if (this.fallback)
                    this.renderFallback();
            }
            else
                this.mount();
        }
        connectedCallback() {
            this.mount();
        }
        disconnectedCallback() {
            this.view?.dispose();
            this.view = null;
            this.fallback = null;
            this.shadowRoot?.replaceChildren();
        }
        setLivePositions(x, y, z) {
            this.view?.setLivePositions(x, y, z);
        }
        select(id) {
            this.view?.select(id);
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
            adoptStyles(shadow, SPACE_CSS + FALLBACK_CSS);
            this.view = new SpaceView(host(shadow, 'sa-space-host'), {
                labels: this.labels,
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
            this.applyPending();
            if (!this.view.supported()) {
                this.fallback = shadow.ownerDocument.createElement('nav');
                this.fallback.className = 'sa-space-fallback';
                shadow.append(this.fallback);
                this.renderFallback();
            }
        }
        /** The notes by area, as buttons that open them (without WebGL 2). */
        renderFallback() {
            const nav = this.fallback;
            if (!nav)
                return;
            const doc = nav.ownerDocument;
            nav.replaceChildren();
            nav.setAttribute('aria-label', this.labels.fallbackList ?? 'Notes');
            const { nodes, areas = [] } = this.dataValue;
            const placed = new Set();
            const section = (title, members) => {
                if (members.length === 0)
                    return;
                const h = doc.createElement('h3');
                h.textContent = title;
                const ul = doc.createElement('ul');
                for (const i of members) {
                    const n = nodes[i];
                    if (!n)
                        continue;
                    placed.add(i);
                    const li = doc.createElement('li');
                    const b = doc.createElement('button');
                    b.type = 'button';
                    b.textContent = n.label;
                    b.addEventListener('click', () => {
                        emit(this, 'sa-open', { id: n.id });
                    });
                    li.append(b);
                    ul.append(li);
                }
                nav.append(h, ul);
            };
            for (const a of areas)
                section(a.name, a.members);
            section(this.labels.otherNotes ?? 'Other notes', nodes.map((_, i) => i).filter((i) => !placed.has(i)));
        }
    }
    registry.define(name, SaSpace);
}
//# sourceMappingURL=space.js.map