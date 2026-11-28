/** What the device can do, so that the host applies its defaults (phones: model off). */
/** True when the browser can draw the 3D space (WebGL 2). */
export function supportsSpace(doc = document) {
    try {
        const canvas = doc.createElement('canvas');
        const gl = canvas.getContext('webgl2');
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
        return gl !== null;
    }
    catch {
        return false;
    }
}
export function deviceHint(win = window) {
    const nav = win.navigator;
    const coarse = win.matchMedia('(pointer: coarse)').matches;
    const small = Math.min(win.screen.width, win.screen.height) < 600;
    const phone = nav.userAgentData?.mobile ?? (coarse && small);
    const memoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
    return { phone, lowMemory: memoryGb !== null && memoryGb <= 4, memoryGb };
}
//# sourceMappingURL=device.js.map