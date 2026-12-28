// Reads models written by tools/pack.mjs and rebuilds the plain .glb that three.js expects.
const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, TA = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
async function inflate(b) {
  try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
  catch { return (await import('three/addons/libs/fflate.module.js')).inflateSync(b); } // phones too old to unzip by themselves
}
export async function unpack(buf) {
  const dv = new DataView(buf), n = dv.getUint32(12, true), top = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), P = top.extensions?.ASHFALL_pack; if (!P) return buf;
  const s = 28 + n, u = new Uint8Array(buf), [hb, S] = await Promise.all([inflate(u.slice(s, s + P.head)), inflate(u.slice(s + P.head, s + P.head + P.body))]), { J, T, imgs } = JSON.parse(new TextDecoder().decode(hb)); let p = 0;
  const take = (len, b) => { const o = new Uint32Array(len); for (let k = 0; k < b; k++) { const m = 8 * k; for (let i = 0; i < len; i++) o[i] |= S[p + i] << m; p += len; } return o; };
  const part = (e, count, c, ct) => {
    if (e.raw) return new Float32Array(take(count * c, 4).buffer); const r = take(count * c, e.b), o = new TA[ct](count * c);
    for (let k = 0, i = 0; k < c; k++) { let v = 0; const lo = e.lo?.[k], m = e.lo && e.sp[k] / e.top; for (let j = 0; j < count; j++, i++) { const z = r[i]; v += z & 1 ? -((z >>> 1) + 1) : z >>> 1; o[j * c + k] = m === undefined ? v : lo + v * m; } } return o;
  };
  const chunks = [], views = J.bufferViews = []; let at = 0; const add = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); views.push({ buffer: 0, byteOffset: at, byteLength: b.length }); chunks.push([at, b]); at += b.length + 3 & ~3; return views.length - 1; };
  T.forEach((e, i) => { const A = J.accessors[i], c = N[A.type]; if (!e) { A.bufferView = add(new Float32Array(1)); return; } if (e.zero) return; if (e.same !== undefined) { const q = J.accessors[e.same]; if (q.sparse) A.sparse = q.sparse; else A.bufferView = q.bufferView; return; }
    if (e.i) { const x = part(e.i, e.n, 1, 5125), v = part(e.v, e.n, c, 5126); A.sparse = { count: e.n, indices: { bufferView: add(x), componentType: 5125 }, values: { bufferView: add(v) } }; } else A.bufferView = add(part(e.v, A.count, c, A.componentType)); });
  const pix = s + P.head + P.body; (J.images || []).forEach((im, i) => { im.bufferView = add(u.subarray(pix + imgs[i][0], pix + imgs[i][0] + imgs[i][1])); }); J.buffers = [{ byteLength: at }];
  let js = new TextEncoder().encode(JSON.stringify(J)); const jl = js.length + 3 & ~3, o = new Uint8Array(28 + jl + at), w = new DataView(o.buffer); w.setUint32(0, 0x46546C67, true); w.setUint32(4, 2, true); w.setUint32(8, o.length, true); w.setUint32(12, jl, true); w.setUint32(16, 0x4E4F534A, true); o.fill(32, 20, 20 + jl); o.set(js, 20); w.setUint32(20 + jl, at, true); w.setUint32(24 + jl, 0x004E4942, true); for (const [q, b] of chunks) o.set(b, 28 + jl + q); return o.buffer;
}
