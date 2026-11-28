/**
 * <sa-explorer>: the notes placed by meaning (a projection or the free physics), coloured and
 * sized by the host, with links by kind, suggested links and a drift path (the core's
 * ExplorerView). `sa-open` (detail `{ id }`), `sa-select` (detail `{ id }`, null when cleared) and
 * `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { type CenterOptions, type ExplorerData, type ExplorerEdgeKind, type ExplorerLabels, type RestoreOptions, type ViewState } from '@semanticatlas/core';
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
    /** State of the view now (null before it is first rendered). */
    getViewState(): ViewState | null;
    /** Restores a state; given before the first render, it is applied once the view exists. */
    setViewState(state: ViewState, options?: RestoreOptions): void;
    /** Selects and centres a shown note; false, changing nothing, if it is not shown. */
    centerOn(id: string, options?: CenterOptions): boolean;
    /** Moves the camera at once instead of smoothly (default: the user's preference); read at first render. */
    reducedMotion: boolean | undefined;
}
export declare function defineExplorerElement(registry: CustomElementRegistry, name?: string, Base?: typeof HTMLElement): void;
//# sourceMappingURL=explorer.d.ts.map