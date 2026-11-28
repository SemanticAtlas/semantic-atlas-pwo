/**
 * Shared plumbing of the custom elements: a shadow root with the view's stylesheet, events that
 * bubble out of the shadow root, and mounting once the element is connected and has its data.
 */

/** A stylesheet for a shadow root: constructable when the browser supports it, else a <style>. */
export function adoptStyles(shadow: ShadowRoot, css: string): void {
	const doc = shadow.ownerDocument;
	const Sheet = doc.defaultView?.CSSStyleSheet;
	if (Sheet && 'replaceSync' in Sheet.prototype && 'adoptedStyleSheets' in shadow) {
		const sheet = new Sheet();
		sheet.replaceSync(`:host { display: block; }\n${css}`);
		shadow.adoptedStyleSheets = [sheet];
		return;
	}
	const style = doc.createElement('style');
	style.textContent = `:host { display: block; }\n${css}`;
	shadow.append(style);
}

/** Dispatches a CustomEvent that crosses the shadow root. */
export function emit(el: HTMLElement, name: string, detail: unknown): void {
	el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
}

/** A container filling the shadow root. */
export function host(shadow: ShadowRoot, cls: string): HTMLDivElement {
	const div = shadow.ownerDocument.createElement('div');
	div.className = cls;
	div.style.height = '100%';
	shadow.append(div);
	return div;
}
