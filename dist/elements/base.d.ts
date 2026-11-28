/**
 * Shared plumbing of the custom elements: a shadow root with the view's stylesheet, events that
 * bubble out of the shadow root, and mounting once the element is connected and has its data.
 */
/** A stylesheet for a shadow root: constructable when the browser supports it, else a <style>. */
export declare function adoptStyles(shadow: ShadowRoot, css: string): void;
/** Dispatches a CustomEvent that crosses the shadow root. */
export declare function emit(el: HTMLElement, name: string, detail: unknown): void;
/** A container filling the shadow root. */
export declare function host(shadow: ShadowRoot, cls: string): HTMLDivElement;
//# sourceMappingURL=base.d.ts.map