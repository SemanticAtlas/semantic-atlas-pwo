/**
 * <sa-map>: the notes coloured by cluster on a 2D map (the core's MapView), with its legend and
 * its accessible list. Data and labels are properties; `sa-open` (detail `{ id }`) when a note
 * is opened, `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { type CenterOptions, type MapData, type MapLabels, type RestoreOptions, type ViewState } from '@semanticatlas/core';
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
export declare function defineMapElement(registry: CustomElementRegistry, name?: string, Base?: typeof HTMLElement): void;
//# sourceMappingURL=map.d.ts.map