/**
 * <sa-space>: the notes in 3D (the core's SpaceView, WebGL 2). Without WebGL 2, an accessible
 * list of the notes, by area, replaces it. `sa-open` (detail `{ id }`), `sa-select` and
 * `sa-viewchange` (detail: the `ViewState`) after the user moved or selected.
 */
import { type CenterOptions, type RestoreOptions, type SpaceData, type SpaceLabels, type ViewState } from '@semanticatlas/core';
export interface SpaceElement extends HTMLElement {
    data: SpaceData;
    labels: Partial<SpaceLabels> & {
        fallbackList?: string;
        otherNotes?: string;
    };
    /** False when WebGL 2 is missing and the list is shown instead. */
    readonly supported: boolean;
    setLivePositions(x: Float32Array, y: Float32Array, z: Float32Array): void;
    select(id: string | null): void;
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
export declare function defineSpaceElement(registry: CustomElementRegistry, name?: string, Base?: typeof HTMLElement): void;
//# sourceMappingURL=space.d.ts.map