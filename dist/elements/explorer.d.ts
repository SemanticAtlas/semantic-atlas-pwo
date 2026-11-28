/**
 * <sa-explorer>: the notes placed by meaning (a projection or the free physics), coloured and
 * sized by the host, with links by kind, suggested links and a drift path (the core's
 * ExplorerView). `sa-open` (detail `{ id }`) and `sa-select` (detail `{ id }`, null when cleared).
 */
import { type ExplorerData, type ExplorerEdgeKind, type ExplorerLabels } from '@semanticatlas/core';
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
}
export declare function defineExplorerElement(registry: CustomElementRegistry, name?: string, Base?: typeof HTMLElement): void;
//# sourceMappingURL=explorer.d.ts.map