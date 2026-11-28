/**
 * Installing the embedding model, only when the host asks (after its user agreed). Three ways,
 * none of them with a network request of the component: files the user picked, the parts of
 * the model site read by the host, or a range transport of the host. Every file is checked
 * against the SHA-256 pinned in the core's registry before it is kept (IndexedDB, shared by
 * every folder of notes).
 */
import { downloadAsset, sha256Hex } from '@semanticatlas/core';
const KEYS = ['weights', 'tokenizer', 'config'];
async function verified(asset, bytes) {
    if (bytes.length !== asset.size)
        throw new Error(`${asset.name}: ${bytes.length} bytes, expected ${asset.size}`);
    const sha = await sha256Hex(bytes);
    if (sha !== asset.sha256)
        throw new Error(`${asset.name}: SHA-256 is ${sha}, expected ${asset.sha256}`);
    return bytes;
}
/** Reads one file from the model site: whole, or its parts in order, each checked, then the whole. */
async function fromParts(asset, entry, read, progress) {
    if (!entry || entry.sha256 !== asset.sha256)
        throw new Error(`${asset.name}: not in the manifest, or another version`);
    if (!entry.parts) {
        const bytes = await read(entry.name);
        progress(bytes.length);
        return verified(asset, bytes);
    }
    const out = new Uint8Array(asset.size);
    let at = 0;
    for (const part of entry.parts) {
        const bytes = await read(part.name);
        if (bytes.length !== part.size || (await sha256Hex(bytes)) !== part.sha256)
            throw new Error(`${part.name}: size or SHA-256 differs from the manifest`);
        if (at + bytes.length > out.length)
            throw new Error(`${asset.name}: the parts are longer than the file`);
        out.set(bytes, at);
        at += bytes.length;
        progress(bytes.length);
    }
    return verified(asset, out);
}
/** Gets, checks and keeps the three files of the model. */
export async function installModel(spec, store, source, onProgress) {
    const total = spec.totalBytes;
    let done = 0;
    const step = (bytes) => {
        done += bytes;
        onProgress?.(Math.min(done, total), total);
    };
    const files = new Map();
    if (source.type === 'files') {
        const bySha = new Map();
        for (const f of source.files)
            bySha.set(await sha256Hex(f.bytes), f.bytes);
        for (const key of KEYS) {
            const asset = spec.assets[key];
            const bytes = bySha.get(asset.sha256);
            if (!bytes)
                throw new Error(`${asset.name} is missing among the files (checked by SHA-256)`);
            files.set(key, await verified(asset, bytes));
            step(bytes.length);
        }
    }
    else if (source.type === 'parts') {
        for (const key of KEYS) {
            const asset = spec.assets[key];
            files.set(key, await fromParts(asset, source.manifest.files.find((f) => f.name === asset.name), source.read, step));
        }
    }
    else {
        const ranges = {
            load: (sha, i) => store.load(sha, i),
            save: (sha, i, chunk) => store.save(sha, i, chunk),
            clear: (sha) => store.clear(sha),
        };
        for (const key of KEYS) {
            const asset = spec.assets[key];
            let before = 0;
            const options = {
                store: ranges,
                onProgress: (d) => {
                    step(d - before);
                    before = d;
                },
            };
            if (source.signal)
                options.signal = source.signal;
            files.set(key, await downloadAsset(asset, source.transport, options));
        }
    }
    for (const key of KEYS)
        await store.putFile(spec.assets[key].sha256, spec.assets[key].name, files.get(key));
}
/** The three files from the store, or null when one is missing. */
export async function storedModel(spec, store) {
    const out = {};
    for (const key of KEYS) {
        const bytes = await store.getFile(spec.assets[key].sha256);
        if (!bytes)
            return null;
        out[key] = bytes;
    }
    return out;
}
//# sourceMappingURL=model.js.map