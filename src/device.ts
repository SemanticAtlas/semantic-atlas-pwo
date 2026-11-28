/** What the device can do, so that the host applies its defaults (phones: model off). */

/** True when the browser can draw the 3D space (WebGL 2). */
export function supportsSpace(doc: Document = document): boolean {
	try {
		const canvas = doc.createElement('canvas');
		const gl = canvas.getContext('webgl2');
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
		return gl !== null;
	} catch {
		return false;
	}
}

export interface DeviceHint {
	/** A phone or a small touch device (from the user agent hints, or a coarse pointer and a small screen). */
	phone: boolean;
	/** 4 GB of memory or less, when the browser tells (Chromium's deviceMemory), else false. */
	lowMemory: boolean;
	/** Memory in GB as reported, or null when unknown. */
	memoryGb: number | null;
}

export function deviceHint(win: Window = window): DeviceHint {
	const nav = win.navigator as Navigator & { userAgentData?: { mobile?: boolean }; deviceMemory?: number };
	const coarse = win.matchMedia('(pointer: coarse)').matches;
	const small = Math.min(win.screen.width, win.screen.height) < 600;
	const phone = nav.userAgentData?.mobile ?? (coarse && small);
	const memoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
	return { phone, lowMemory: memoryGb !== null && memoryGb <= 4, memoryGb };
}
