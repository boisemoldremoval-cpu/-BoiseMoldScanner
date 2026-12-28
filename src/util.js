import * as T from 'three';
// Phones and tablets. A few Android phones with a pen report a fine pointer, so the browser's name counts too.
export const TOUCH = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/.test(navigator.userAgent);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const dampAngle = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };

// Paint every vertex of a geometry one colour (optionally shaded top to bottom).
export function paint(g, hex, bottom) {
  const a = new T.Color(hex), b = bottom === undefined ? a : new T.Color(bottom);
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, p = g.attributes.position, c = new Float32Array(p.count * 3), t = new T.Color();
  for (let i = 0; i < p.count; i++) { t.lerpColors(b, a, clamp((p.getY(i) - min.y) / (max.y - min.y || 1), 0, 1)); t.toArray(c, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}
export function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const o = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color', 'uv']) {
    if (!list.every(g => g.attributes[k])) continue;
    const a = new Float32Array(n * (k === 'uv' ? 2 : 3)); let i = 0;
    for (const g of list) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }
    o.setAttribute(k, new T.BufferAttribute(a, k === 'uv' ? 2 : 3));
  }
  return o;
}
// World-scale texture coordinates projected along each face's main direction, so one scanned tile fits any shape.
export function boxUV(g, scale = .5, du = 0, dv = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
    uv[i * 2] = (x > y && x > z ? Z : X) * scale + du; uv[i * 2 + 1] = (y > x && y > z ? Z : Y) * scale + dv;
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}
export const box = (w, h, d, x, y, z, hex, bottom) => paint(new T.BoxGeometry(w, h, d), hex, bottom).translate(x, y, z);
export const cyl = (r0, r1, h, x, y, z, hex, seg = 12, bottom) => paint(new T.CylinderGeometry(r0, r1, h, seg), hex, bottom).translate(x, y, z);
export const ball = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1, seg = 16) => paint(new T.SphereGeometry(r, seg, Math.max(6, seg * .7 | 0)).scale(sx, sy, sz), hex).translate(x, y, z);

// InstancedMesh with add/remove. One entry may span several meshes (multi-material models).
const _m = new T.Matrix4(), _c = new T.Color();
export class Pool {
  constructor(scene, parts, cap, shadow = true) {
    this.cap = cap; this.items = [];
    this.meshes = parts.map(({ geometry, material, shadow: cast = true }) => {
      const m = new T.InstancedMesh(geometry, material, cap);
      m.count = 0; m.frustumCulled = false; m.castShadow = shadow && cast; m.receiveShadow = true;
      m.setColorAt(0, _c.set(0xffffff)); scene.add(m); return m;
    });
  }
  add(matrix, color = 0xffffff) {
    if (this.items.length >= this.cap) return null;
    const it = { i: this.items.length, pool: this }; this.items.push(it);
    for (const m of this.meshes) m.count = this.items.length;
    this.set(it, matrix, color); return it;
  }
  set(it, matrix, color) {
    for (const m of this.meshes) {
      if (matrix) { m.setMatrixAt(it.i, matrix); m.instanceMatrix.needsUpdate = true; }
      if (color !== undefined) { m.setColorAt(it.i, _c.set(color)); m.instanceColor.needsUpdate = true; }
    }
  }
  remove(it) {
    if (it.i < 0) return;
    const last = this.items.pop();
    if (last !== it) {
      for (const m of this.meshes) { m.getMatrixAt(last.i, _m); m.setMatrixAt(it.i, _m); m.getColorAt(last.i, _c); m.setColorAt(it.i, _c); }
      last.i = it.i; this.items[it.i] = last;
    }
    it.i = -1;
    for (const m of this.meshes) { m.count = this.items.length; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  clear() { for (const it of this.items) it.i = -1; this.items.length = 0; for (const m of this.meshes) m.count = 0; }
}
// A pool that each frame only submits what the camera or the sun's shadow can see, using lighter copies far away.
const _s = new T.Sphere();
export class LodPool {
  constructor(scene, parts, cap, { shadow = true, far = null, near = 24, max = 400, r = 1, up = 0 } = {}) {
    Object.assign(this, { cap, near, max, r, up }); this.items = []; const mk = ps => ps.map(({ geometry, material }) => { const m = new T.InstancedMesh(geometry, material, cap); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.setColorAt(0, _c.set(0xffffff)); scene.add(m); return m; });
    this.shadow = shadow; this.hi = mk(parts); this.lo = far ? mk(far) : null;
  }
  add(matrix, color = 0xffffff) { if (this.items.length >= this.cap) return null; const it = { i: this.items.length, m: new T.Matrix4(), c: new T.Color() }; this.items.push(it); this.set(it, matrix, color); return it; }
  set(it, matrix, color) { if (matrix) { it.m.copy(matrix); it.k = matrix.getMaxScaleOnAxis(); } if (color !== undefined) it.c.set(color); }
  remove(it) { if (!it || it.i < 0) return; const l = this.items.pop(); if (l !== it) { l.i = it.i; this.items[it.i] = l; } it.i = -1; }
  clear() { for (const it of this.items) it.i = -1; this.items.length = 0; }
  cull(fr, cam, focus, zoom, reach = 40) {
    let a = 0, b = 0; for (const it of this.items) {
      const e = it.m.elements, x = e[12], y = e[13] + this.up * it.k, z = e[14], d = Math.hypot(x - cam.x, z - cam.z) / zoom; if (d > this.max) continue; _s.center.set(x, y, z); _s.radius = this.r * it.k;
      if (!fr.intersectsSphere(_s) && !(this.shadow && Math.hypot(x - focus.x, z - focus.z) < reach)) continue; const far = this.lo && d > this.near, n = far ? b++ : a++; for (const m of far ? this.lo : this.hi) { m.instanceMatrix.array.set(e, n * 16); it.c.toArray(m.instanceColor.array, n * 3); }
    }
    for (const [l, n] of [[this.hi, a], [this.lo, b]]) if (l) for (const m of l) { m.count = n; m.visible = n > 0; if (n) { for (const [q, s] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * s); q.needsUpdate = true; } } }
  }
}
// Lighter copy of a plant: fewer but larger leaves, only the thicker branches.
export function thin(geometry, leaf, keep) {
  const I = geometry.index.array, P = geometry.attributes.position, up = new Uint32Array(P.count).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { up[find(I[i])] = find(I[i + 1]); up[find(I[i + 2])] = find(I[i + 1]); }
  const C = new Map(); for (let i = 0; i < I.length; i += 3) { const r = find(I[i]); let c = C.get(r); if (!c) C.set(r, c = { t: [], b: new T.Box3() }); c.t.push(I[i], I[i + 1], I[i + 2]); for (let k = 0; k < 3; k++) c.b.expandByPoint(new T.Vector3().fromBufferAttribute(P, I[i + k])); }
  const L = [...C.values()], g = geometry.clone(), o = [], Q = g.attributes.position; if (leaf) { const step = 1 / keep, s = Math.sqrt(step) * .98, c = new T.Vector3(); for (let k = 0; k < L.length; k += step) { const q = L[k | 0]; q.b.getCenter(c); for (const v of new Set(q.t)) Q.setXYZ(v, c.x + (P.getX(v) - c.x) * s, c.y + (P.getY(v) - c.y) * s, c.z + (P.getZ(v) - c.z) * s); o.push(...q.t); } }
  else { L.sort((a, b) => b.b.getSize(new T.Vector3()).length() - a.b.getSize(new T.Vector3()).length()); const max = I.length * keep; for (const q of L) { if (o.length > max) break; o.push(...q.t); } }
  g.setIndex(o); return g;
}
