// Shrinks finished .glb models: numbers are stored at the precision that shows, as differences, then deflated.
// The result is still a .glb container; src/unpack.js turns it back into the original layout before three.js sees it.
//   node tools/pack.mjs <folder with full models> <output folder> [clip names to leave out of anims.glb]
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const [, , from, to, ...skip] = process.argv, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, TA = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const zz = v => v < 0 ? -v * 2 - 1 : v * 2;
function pack(file) {
  const d = fs.readFileSync(path.join(from, file)), n = d.readUInt32LE(12), J = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n), bv = J.bufferViews;
  if (J.animations) J.animations = J.animations.filter(a => !skip.includes(a.name));
  const role = new Map(), mark = (i, r) => { if (i !== undefined) role.set(i, r); };
  for (const m of J.meshes || []) for (const p of m.primitives) { const mat = J.materials?.[p.material]?.name; mark(p.indices, 'index'); for (const [k, i] of Object.entries(p.attributes)) mark(i, k === 'TEXCOORD_0' && mat === 'whiskers' ? 'raw' : k); for (const t of p.targets || []) for (const [k, i] of Object.entries(t)) mark(i, 'MORPH_' + k); }
  for (const a of J.animations || []) for (const s of a.samplers) { mark(s.input, 'raw'); mark(s.output, 'anim'); } for (const s of J.skins || []) mark(s.inverseBindMatrices, 'raw');
  const read = (view, off, ct, count, comps) => { const V = bv[view], T = TA[ct], b = T.BYTES_PER_ELEMENT, st = V.byteStride || b * comps, o = new T(count * comps), base = (V.byteOffset || 0) + (off || 0), dv = new DataView(bin.buffer, bin.byteOffset), g = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[ct]; for (let i = 0; i < count; i++) for (let c = 0; c < comps; c++) o[i * comps + c] = dv[g](base + i * st + c * b, true); return o; };
  const out = [], seen = new Map(), planes = (vals, bytes) => { for (let k = 0; k < bytes; k++) { const p = Buffer.alloc(vals.length); for (let i = 0; i < vals.length; i++) p[i] = Math.floor(vals[i] / 256 ** k) & 255; out.push(p); } };
  const delta = (q, comps, count) => { const r = []; for (let c = 0; c < comps; c++) { let was = 0; for (let i = 0; i < count; i++) { const v = q[i * comps + c]; r.push(zz(v - was)); was = v; } } return r; };
  const ints = (a, comps, count) => { const r = delta(a, comps, count); let m = 0; for (const v of r) if (v > m) m = v; const b = m < 256 ? 1 : m < 65536 ? 2 : m < 16777216 ? 3 : 4; planes(r, b); return { b }; };
  const raw = (a) => { planes(new Uint32Array(a.buffer, a.byteOffset, a.length), 4); return { raw: 1 }; };
  const BITS = { POSITION: 16, NORMAL: 12, TEXCOORD_0: 15, _SWAY: 13, _AO: 8, COLOR_0: 8, MORPH_POSITION: 13, MORPH_NORMAL: 9, anim: 16, WEIGHTS_0: 8 };
  const floats = (a, comps, count, r) => {
    if (!BITS[r]) return raw(a); const top = 2 ** BITS[r] - 1, q = new Int32Array(a.length), lo = [], sp = [];
    if (r === 'WEIGHTS_0') { for (let i = 0; i < count; i++) { let s = 0, m = 0; for (let c = 0; c < 4; c++) { const v = q[i * 4 + c] = Math.round(a[i * 4 + c] * 255); s += v; if (v > q[i * 4 + m]) m = c; } q[i * 4 + m] += 255 - s; } lo.push(0, 0, 0, 0); sp.push(1, 1, 1, 1); }
    else for (let c = 0; c < comps; c++) { let l = Infinity, h = -Infinity; for (let i = c; i < a.length; i += comps) { l = Math.min(l, a[i]); h = Math.max(h, a[i]); } lo.push(l); sp.push(h - l); for (let i = c; i < a.length; i += comps) q[i] = h > l ? Math.round((a[i] - l) / (h - l) * top) : 0; }
    return { ...ints(q, comps, count), lo, sp, top };
  };
  const T = []; J.accessors.forEach((A, i) => { const r = role.get(i); if (r === undefined) { T.push(0); return; } if (A.bufferView === undefined && !A.sparse) { T.push({ zero: 1 }); return; } const c = N[A.type], id = JSON.stringify([A.bufferView, A.byteOffset, A.componentType, A.count, A.type, A.sparse, r]); if (seen.has(id)) { T.push({ same: seen.get(id) }); return; } seen.set(id, i); const e = {};
    if (A.sparse) { const S = A.sparse; if (A.bufferView !== undefined) throw Error('sparse over data'); e.n = S.count; e.i = ints(read(S.indices.bufferView, S.indices.byteOffset, S.indices.componentType, S.count, 1), 1, S.count); e.v = floats(read(S.values.bufferView, S.values.byteOffset, 5126, S.count, c), c, S.count, r); }
    else { const a = read(A.bufferView, A.byteOffset, A.componentType, A.count, c); e.v = A.componentType === 5126 ? floats(a, c, A.count, r) : ints(a, c, A.count); } T.push(e); });
  // unused accessors keep their slot so every number in the file stays valid
  J.accessors.forEach((A, i) => { if (!T[i]) { A.count = 1; A.type = 'SCALAR'; A.componentType = 5126; delete A.min; delete A.max; delete A.sparse; } delete A.bufferView; delete A.byteOffset; });
  const imgs = [], pix = []; let at = 0; for (const im of J.images || []) { const V = bv[im.bufferView], b = bin.subarray(V.byteOffset || 0, (V.byteOffset || 0) + V.byteLength); imgs.push([at, b.length]); pix.push(b); at += b.length; delete im.bufferView; } delete J.bufferViews; delete J.buffers;
  const z = b => zlib.deflateRawSync(b, { level: 9 }), head = z(Buffer.from(JSON.stringify({ J, T, imgs }))), body = z(Buffer.concat(out)), all = Buffer.concat([head, body, ...pix]), pad = (b, f) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, f)]);
  const js = pad(Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'Ashfall Duel tools/pack.mjs' }, extensionsUsed: ['ASHFALL_pack'], extensionsRequired: ['ASHFALL_pack'], extensions: { ASHFALL_pack: { head: head.length, body: body.length } }, buffers: [{ byteLength: all.length }] })), 32), b = pad(all, 0), h = Buffer.alloc(20), k = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + b.length, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); k.writeUInt32LE(b.length, 0); k.write('BIN\0', 4); const o = Buffer.concat([h, js, k, b]); fs.writeFileSync(path.join(to, file), o); console.log(file, (d.length / 1024 | 0) + ' KB ->', (o.length / 1024 | 0) + ' KB', 'models', body.length >> 10, 'pictures', at >> 10);
}
for (const f of fs.readdirSync(from)) if (f.endsWith('.glb')) pack(f);
