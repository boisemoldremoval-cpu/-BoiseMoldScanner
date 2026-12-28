// Loads assets.json (made by tools/pack.mjs) and hands out models, pictures and sounds from it.
const SIZE = 10215980, TYPE = { png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg' }; let pack = {}; const urls = {};
export async function loadPack(onProgress) {
  const r = await fetch('assets.json'); if (!r.ok) throw Error('assets ' + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onProgress?.(Math.min(1, n / SIZE)); }
  pack = JSON.parse(await new Blob(parts).text());
}
export function bytes(k) { if (!pack[k]) throw Error('missing ' + k); const b = atob(pack[k]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
export const url = k => urls[k] ??= pack[k] ? URL.createObjectURL(new Blob([bytes(k)], { type: TYPE[k.split('.').pop()] })) : '';
