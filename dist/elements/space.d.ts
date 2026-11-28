/**
 * <sa-space>: the notes in 3D (the core's SpaceView, WebGL 2). Without WebGL 2, an accessible
 * list of the notes, by area, replaces it. `sa-open` (detail `{ id }`) and `sa-select`.
 */
import { type SpaceData, type SpaceLabels } from '@semanticatlas/core';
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
}
export declare function defineSpaceElement(registry: CustomElementRegistry, name?: string, Base?: typeof HTMLElement): void;
//# sourceMappingURL=space.d.ts.map