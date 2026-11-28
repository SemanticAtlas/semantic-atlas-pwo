/**
 * <sa-map>: the notes coloured by cluster on a 2D map (the core's MapView), with its legend and
 * its accessible list. Data and labels are properties; `sa-open` (detail `{ id }`) when a note
 * is opened.
 */
import { type MapData, type MapLabels } from '@semanticatlas/core';
export interface MapElement extends HTMLElement {
    data: MapData;
    labels: Partial<MapLabels>;
    /** Shows only the notes whose title contains all these words. */
    filter: string;
    refreshTheme(): void;
}
export declare function defineMapElement(registry: CustomElementRegistry, name?: string, Base?: typeof HTMLElement): void;
//# sourceMappingURL=map.d.ts.map