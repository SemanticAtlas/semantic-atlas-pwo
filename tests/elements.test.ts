// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { colourOf, define, deviceHint, supportsSpace, spaceOrientation, withSpaceOrientation, buildTimeline, ViewStateError, type ViewState, type MapElement, type ExplorerElement, type SpaceElement } from '../src/index';

define();

afterEach(() => {
	document.body.replaceChildren();
});

const opened = (el: HTMLElement): string[] => {
	const ids: string[] = [];
	el.addEventListener('sa-open', (e) => ids.push((e as CustomEvent<{ id: string }>).detail.id));
	return ids;
};

describe('elements', () => {
	it('exposes 3D display and environment options through the facade', () => {
		const el = document.createElement('sa-space') as SpaceElement;
		const display = { projection: 'orthographic', lighting: 'zenith', appearance: 'dark', exposure: 1, shadows: false } as const;
		el.setDisplay(display);
		el.setEnvironment({ grid: true, stars: true });
		document.body.append(el);
		expect(el.getDisplay()).toEqual(display);
		expect(el.getEnvironment()).toEqual({ grid: true, stars: true });
		expect(() => { el.setViewState({ version: 1, kind: 'map', camera: { x: 0, y: 0, scale: 1, width: 100, height: 100 }, selected: null }); }).toThrow(ViewStateError);
		const state: ViewState = { version: 1, kind: 'space', camera: { target: [0, 0, 0], distance: 4, yaw: 0, pitch: 0 }, selected: null };
		expect(spaceOrientation(withSpaceOrientation(state, { yaw: 1, pitch: 0.3 }))).toEqual({ yaw: 1, pitch: 0.3 });
		expect(buildTimeline({ notes: [], groups: [], period: 'year' }).periods).toEqual([]);
	});
	it('defines the four elements once, with a prefix of the host', () => {
		for (const name of ['sa-relations', 'sa-map', 'sa-explorer', 'sa-space']) expect(customElements.get(name)).toBeDefined();
		define();
		define({ prefix: 'atlas' });
		expect(customElements.get('atlas-map')).toBeDefined();
	});

	it('<sa-map> lists the notes by cluster and opens one with sa-open', () => {
		const el = document.createElement('sa-map') as MapElement;
		el.labels = { table: 'Notes by group' };
		document.body.append(el);
		el.data = { groups: [{ id: 1, name: 'Jazz' }], points: [{ id: 'a.md', label: 'Bebop', group: 1, x: 0, y: 0, size: 1 }] };
		const ids = opened(document.body);
		const button = el.shadowRoot!.querySelector<HTMLButtonElement>('.sa-map-table button')!;
		expect(button.textContent).toBe('Bebop');
		button.click();
		expect(ids).toEqual(['a.md']);
	});

	it('<sa-explorer> tells the host what is selected, from the keyboard', () => {
		const el = document.createElement('sa-explorer') as ExplorerElement;
		document.body.append(el);
		el.data = { nodes: [{ id: 'a.md', label: 'A', x: 0, y: 0, colour: '#000000', size: 1 }], edges: [], legend: { type: 'categories', entries: [] } };
		const selected: (string | null)[] = [];
		document.body.addEventListener('sa-select', (e) => selected.push((e as CustomEvent<{ id: string | null }>).detail.id));
		el.shadowRoot!.querySelector('canvas')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'n' }));
		expect(selected).toEqual(['a.md']);
	});

	it('<sa-space> shows an accessible list of the notes without WebGL 2', () => {
		const el = document.createElement('sa-space') as SpaceElement;
		el.labels = { fallbackList: 'Notes', otherNotes: 'Other notes', noWebgl: 'No 3D here' };
		document.body.append(el);
		el.data = { nodes: [{ id: 'a.md', label: 'A', x: 0, y: 0, z: 0, colour: '#ff0000', size: 1 }, { id: 'b.md', label: 'B', x: 1, y: 1, z: 1, colour: '#00ff00', size: 1 }], edges: [], areas: [{ name: 'Group', members: [0] }] };
		expect(el.supported).toBe(false);
		const nav = el.shadowRoot!.querySelector('.sa-space-fallback')!;
		expect(nav.getAttribute('aria-label')).toBe('Notes');
		expect([...nav.querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['Group', 'Other notes']);
		const ids = opened(document.body);
		nav.querySelectorAll('button')[1]!.click();
		expect(ids).toEqual(['b.md']);
	});

	it('cleans up when removed', () => {
		const el = document.createElement('sa-map') as MapElement;
		document.body.append(el);
		el.data = { groups: [], points: [] };
		el.remove();
		expect(el.shadowRoot!.childElementCount).toBe(0);
	});
});

describe('device', () => {
	it('reports 3D support and a hint for phones', () => {
		expect(supportsSpace()).toBe(false);
		const hint = deviceHint();
		expect(typeof hint.phone).toBe('boolean');
		expect(typeof hint.lowMemory).toBe('boolean');
	});
});

describe('view state of the elements', () => {
	const map = { groups: [{ id: 1, name: 'Jazz' }, { id: 2, name: 'Bread' }], points: [{ id: 'a.md', label: 'Bebop', group: 1, x: 0, y: 0, size: 1 }, { id: 'b.md', label: 'Rye', group: 2, x: 5, y: 5, size: 1 }] };
	const nodes = [{ id: 'a.md', label: 'A', x: 0, y: 0, z: 0, colour: '#000000', size: 1 }, { id: 'b.md', label: 'B', x: 4, y: 2, z: 1, colour: '#000000', size: 1 }];

	for (const kind of ['map', 'explorer', 'space'] as const) {
		it(`<sa-${kind}> gives and restores its state, centres on a note and emits sa-viewchange`, () => {
			vi.useFakeTimers();
			const make = () => {
				const el = document.createElement(`sa-${kind}`) as HTMLElement & {
					data: unknown;
					reducedMotion: boolean;
					getViewState(): ViewState | null;
					setViewState(s: ViewState): void;
					centerOn(id: string, o?: { zoom?: number }): boolean;
				};
				el.reducedMotion = true;
				expect(el.getViewState()).toBeNull();
				document.body.append(el);
				el.data = kind === 'map' ? map : kind === 'explorer' ? { nodes, edges: [], legend: { type: 'categories', entries: [] } } : { nodes, edges: [] };
				return el;
			};
			const el = make();
			const changes: ViewState[] = [];
			el.addEventListener('sa-viewchange', (e) => changes.push((e as CustomEvent<ViewState>).detail));
			expect(el.centerOn('b.md', { zoom: 2 })).toBe(true);
			expect(el.centerOn('nowhere.md')).toBe(false);
			const s = el.getViewState()!;
			expect(s.kind).toBe(kind);
			expect(s.selected).toBe('b.md');
			vi.advanceTimersByTime(400);
			expect(changes.at(-1)).toEqual(s);
			// Given before the data, the state is applied once the view exists.
			const other = document.createElement(`sa-${kind}`) as typeof el;
			other.reducedMotion = true;
			other.setViewState(s);
			document.body.append(other);
			other.data = el.data;
			expect(other.getViewState()).toEqual(s);
			vi.useRealTimers();
		});
	}

	it('exports the colour of a group for a legend', () => {
		expect(colourOf(2)).toMatch(/^#[0-9A-F]{6}$/i);
	});
});
