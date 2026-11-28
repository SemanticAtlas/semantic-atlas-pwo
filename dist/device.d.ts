/** What the device can do, so that the host applies its defaults (phones: model off). */
/** True when the browser can draw the 3D space (WebGL 2). */
export declare function supportsSpace(doc?: Document): boolean;
export interface DeviceHint {
    /** A phone or a small touch device (from the user agent hints, or a coarse pointer and a small screen). */
    phone: boolean;
    /** 4 GB of memory or less, when the browser tells (Chromium's deviceMemory), else false. */
    lowMemory: boolean;
    /** Memory in GB as reported, or null when unknown. */
    memoryGb: number | null;
}
export declare function deviceHint(win?: Window): DeviceHint;
//# sourceMappingURL=device.d.ts.map