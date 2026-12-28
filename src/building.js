// Grid building: walls, floors, ramps and roofs on a 4 x 3 x 4 m lattice, with edits, health and structural support.
import * as T from 'three';
import { height, CELL as C, LH as L } from './terrain.js';
import { Pool, box as rawBox, boxUV, merge, paint, clamp, rand } from './util.js';
import { wallTrim, flatTrim, glassMat, ironMat } from './details.js';
import { Dresser } from './dress.js';
let seedUV = 0;
const box = (...a) => { seedUV += .37; return boxUV(rawBox(...a), .42, seedUV % 1, (seedUV * 1.7) % 1); };
const slab = (...a) => boxUV(rawBox(...a), .5);
export const MATS = {
  timber: { name: 'Timber', hp: 150, start: 80, grow: 2.5, color: 0xc98a4b },
  stone: { name: 'Basalt', hp: 280, start: 85, grow: 7, color: 0x8d8791 },
  alloy: { name: 'Steel', hp: 420, start: 90, grow: 13, color: 0x8a9196 },
  tile: { name: 'Roof tile', hp: 160, start: 160, grow: 1, color: 0xa0583c },
};
export const EDITS = ['solid', 'window', 'door'];
const R = Math.hypot(C, L), up = [0, 1, 0];
// openings carved out of a 4 x 3 wall, as solid rectangles [x0,y0,x1,y1]
const RECTS = {
  solid: [[-2, 0, 2, 3]], window: [[-2, 0, 2, 1], [-2, 2.2, 2, 3], [-2, 1, -.85, 2.2], [.85, 1, 2, 2.2]], door: [[-2, 0, -.8, 3], [.8, 0, 2, 3], [-.8, 2.35, .8, 3]],
  gableL: [[-2, 0, 2, .75], [-1, .75, 2, 1.5], [0, 1.5, 2, 2.25], [1, 2.25, 2, 3]], gableR: [[-2, 0, 2, .75], [-2, .75, 1, 1.5], [-2, 1.5, 0, 2.25], [-2, 2.25, -1, 3]],
};
function skin(mat, x0, y0, x1, y1, out, th = .2, seed = 0) { // fills a rectangle in the XY plane
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, v = i => { const s = Math.sin((i + seed) * 91.7 + x0 * 13 + y0 * 7) * 1e4; return s - Math.floor(s); };
  if (mat === 'timber') {
    const n = Math.max(1, Math.round(w / .4)), s = w / n, cs = [0xffffff, 0xe6dccf, 0xf4ece0, 0xcfc4b6];
    for (let i = 0; i < n; i++) out.push(box(s - .014, h - v(i) * .02, th * (.5 + v(i) * .16), x0 + s * (i + .5), cy, 0, cs[v(i + 5) * 4 | 0]));
    if (h > .6 && w > .5) for (const y of h > 2 ? [y0 + .3, y1 - .3] : [cy]) out.push(box(w - .02, .16, th * 1.1, cx, y, 0, 0xb9a893));
  } else if (mat === 'stone') out.push(slab(w, h, th, cx, cy, 0, 0xffffff));
  else if (mat === 'tile') out.push(slab(w, h, th * .7, cx, cy, 0, 0xffffff));
  else {
    out.push(slab(w, h, th * .4, cx, cy, 0, 0xffffff)); const c = 0x8c9094;
    for (const x of w > 1.5 ? [x0 + .05, cx, x1 - .05] : [x0 + .05, x1 - .05]) out.push(box(.1, h, th, x, cy, 0, c));
    out.push(box(w, .1, th * 1.02, cx, y1 - .05, 0, c), box(w, .1, th * 1.02, cx, y0 + .05, 0, c));
  }
}
function wallGeo(mat, ed) {
  const o = [];
  if (ed.startsWith('gable')) { // tapered boards
    const f = ed === 'gableL' ? 1 : -1; for (let i = 0; i < 8; i++) { const x = -2 + .5 * (i + .5), h = (f * x + 2) / 4 * 3, g = box(.487, h, .14, x, h / 2, 0, [0xffffff, 0xe6dccf, 0xf4ece0][i % 3]), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > h / 2) p.setY(k, Math.max(.01, (f * p.getX(k) + 2) / 4 * 3 - .05)); g.computeVertexNormals(); o.push(g); }
  } else RECTS[ed].forEach((r, i) => skin(mat, ...r, o, .2, i));
  if (!ed.startsWith('gable')) { const h = mat === 'alloy' ? 0x8c9094 : 0xffffff, t = -.02; if (mat === 'stone') o.push(slab(.202, 3, .204, -2, 1.5, 0, h), slab(.206, 3, .208, 2, 1.5, 0, h)); else o.push(slab(.262 + t, 3, .27 + t, -2, 1.5, 0, h), slab(.278 + t, 3, .286 + t, 2, 1.5, 0, h)); } // corner piers, so walls meet without a notch
  return merge(o);
}
function flatGeo(mat, len) { const o = []; skin(mat, -2, -len / 2, 2, len / 2 + (mat === 'tile' ? .42 : 0), o); if (mat === 'tile') o.push(boxUV(paint(new T.CylinderGeometry(.13, .13, 4, 12, 1), 0xffffff).rotateZ(Math.PI / 2), .5).translate(0, -len / 2 + .02, .02)); return merge(o).rotateX(-Math.PI / 2); }
function roofGeo(mat) { // four sloped sides, textured along the slope
  const o = [], k = Math.hypot(2, L);
  for (let s = 0; s < 4; s++) for (const inside of [0, 1]) {
    const g = new T.BufferGeometry(), P = [-2, 0, 2, 2, 0, 2, 0, L, 0], U = [0, 0, 2, 0, 1, k * .5], y = inside ? -.12 : 0, idx = inside ? [1, 0, 2] : [0, 1, 2], ps = [], us = [];
    for (const i of idx) { ps.push(P[i * 3], P[i * 3 + 1] + y, P[i * 3 + 2]); us.push(U[i * 2], U[i * 2 + 1]); }
    g.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(us, 2)); g.computeVertexNormals(); g.rotateY(s * Math.PI / 2); o.push(paint(g, inside ? 0x9a9a9a : 0xffffff));
  }
  for (const [x, z, w, d] of [[0, 2, 4, .1], [0, -2, 4, .1], [2, 0, .1, 4], [-2, 0, .1, 4]]) o.push(box(w, .14, d, x, 0, z, 0xb0b0b0));
  return merge(o);
}
const geos = {};
export function pieceGeo(kind, mat, edit) {
  const k = kind + mat + (kind === 'wall' ? edit : ''); if (geos[k]) return geos[k];
  return geos[k] = kind === 'wall' ? wallGeo(mat, edit) : kind === 'floor' ? flatGeo(mat, C) : kind === 'ramp' ? flatGeo(mat, R) : roofGeo(mat);
}
const _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, 'YXZ'), _p = new T.Vector3(), _s = new T.Vector3();
// spec: {kind:'wall'|'floor'|'ramp'|'roof', ax:'x'|'z' (walls: plane of constant x or z), i, j, l, dir 0..3 (+x,+z,-x,-z)}
export function pieceMatrix(s, out, scale = 1) {
  if (s.kind === 'wall') { _p.set(s.ax === 'x' ? s.i * C : (s.i + .5) * C, s.l * L, s.ax === 'x' ? (s.j + .5) * C : s.j * C); _e.set(0, (s.ax === 'x' ? -Math.PI / 2 : 0) + (s.flip ? Math.PI : 0), 0); }
  else { _p.set((s.i + .5) * C, s.l * L + (s.kind === 'ramp' ? L / 2 : 0), (s.j + .5) * C); s.kind === 'ramp' ? _e.set(-Math.atan2(L, C), [Math.PI / 2, 0, -Math.PI / 2, Math.PI][s.dir], 0) : _e.set(0, 0, 0); }
  return out.compose(_p, _q.setFromEuler(_e), _s.setScalar(scale));
}
export const slotKey = s => s.kind === 'wall' ? `${s.ax},${s.i},${s.j},${s.l}` : `${s.kind === 'floor' ? 'f' : 'r'},${s.i},${s.j},${s.l}`;
function edges(s) {
  const { i, j, l } = s;
  if (s.kind === 'wall') return s.ax === 'x' ? [`Z${i},${j},${l}`, `Z${i},${j},${l + 1}`, `Y${i},${j},${l}`, `Y${i},${j + 1},${l}`] : [`X${i},${j},${l}`, `X${i},${j},${l + 1}`, `Y${i},${j},${l}`, `Y${i + 1},${j},${l}`];
  const e = [`X${i},${j},${l}`, `X${i},${j + 1},${l}`, `Z${i},${j},${l}`, `Z${i + 1},${j},${l}`];
  if (s.kind === 'ramp') e.push([`Z${i + 1},${j}`, `X${i},${j + 1}`, `Z${i},${j}`, `X${i},${j}`][s.dir] + ',' + (l + 1));
  return e;
}
function onGround(s) {
  const y = s.l * L - .8, t = (x, z) => height(x, z) >= y;
  if (s.kind === 'wall') { const x = s.i * C, z = s.j * C; return s.ax === 'x' ? t(x, z) || t(x, z + 2) || t(x, z + 4) : t(x, z) || t(x + 2, z) || t(x + 4, z); }
  const x = (s.i + .5) * C, z = (s.j + .5) * C; return t(x, z) || t(x - 2, z) || t(x + 2, z) || t(x, z - 2) || t(x, z + 2);
}
export class Building {
  constructor(scene, phys, fx, audio, mats) {
    Object.assign(this, { scene, phys, fx, audio, mats }); this.pieces = new Map(); this.edge = new Map(); this.pools = {}; this.anim = new Set(); this.version = 0;
    this.queue = [];
    this.ghostMat = { ok: new T.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: .38, depthWrite: false }), no: new T.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: .32, depthWrite: false }) };
    this.ghost = new T.Mesh(pieceGeo('wall', 'timber', 'solid'), this.ghostMat.ok); this.ghost.visible = false; this.ghost.renderOrder = 5; scene.add(this.ghost);
  }
  pool(kind, mat, edit) { const k = kind + mat + edit; return this.pools[k] || (this.pools[k] = new Pool(this.scene, this.parts(kind, mat, edit), 400)); }
  parts(kind, mat, edit) { const t = kind === 'wall' ? wallTrim(mat, edit) : kind === 'roof' ? {} : flatTrim(kind, mat, kind === 'ramp' ? R : C), o = [{ geometry: pieceGeo(kind, mat, edit), material: this.mats[mat] }]; if (t.wood) o.push({ geometry: t.wood, material: this.mats.timber }); if (t.iron) o.push({ geometry: t.iron, material: ironMat(), shadow: false }); if (t.cut) o.push({ geometry: t.cut, material: this.cut }); if (t.glass) o.push({ geometry: t.glass, material: glassMat(), shadow: false }); return o; }
  supported(s) { return onGround(s) || edges(s).some(e => this.edge.get(e)?.size); }
  canPlace(s) { return Math.abs(s.i) < 20 && Math.abs(s.j) < 20 && s.l >= 0 && s.l < 14 && !this.pieces.has(slotKey(s)) && this.supported(s); }
  place(spec, mat, owner, { instant = false, tint = 0xffffff, edit = 'solid', silent = false } = {}) {
    const k = slotKey(spec); if (this.pieces.has(k)) return null;
    const M = MATS[mat], p = { ...spec, key: k, mat, owner, edit, tint, max: M.hp, hp: instant ? M.hp : M.start, grow: instant ? 0 : (M.hp - M.start) / M.grow, age: instant ? 1 : 0, isPiece: true, cols: [], edges: edges(spec), flash: 0 };
    this.pieces.set(k, p); for (const e of p.edges) { let q = this.edge.get(e); if (!q) this.edge.set(e, q = new Set()); q.add(p); }
    this.colliders(p); this.render(p); if (!instant) this.anim.add(p); this.version++;
    if (!silent) this.audio?.at(mat === 'timber' ? 'wood1' : mat === 'alloy' ? 'metal1' : 'stone1', p.cx, p.cy, p.cz, .55, rand(.95, 1.15));
    return p;
  }
  colliders(p) {
    for (const c of p.cols) this.phys.remove(c); p.cols = []; const P = this.phys, y = p.l * L;
    if (p.kind === 'wall') {
      const x = p.ax === 'x' ? p.i * C : (p.i + .5) * C, z = p.ax === 'x' ? (p.j + .5) * C : p.j * C; p.cx = x; p.cy = y + 1.5; p.cz = z;
      for (const [a, b, c, d] of RECTS[p.edit]) { const m = (a + c) / 2, w = (c - a) / 2; p.cols.push(p.ax === 'x' ? P.box(x, y + (b + d) / 2, z + m, .1, (d - b) / 2, w, null, p) : P.box(x + m, y + (b + d) / 2, z, w, (d - b) / 2, .1, null, p)); }
    } else {
      const x = p.cx = (p.i + .5) * C, z = p.cz = (p.j + .5) * C; p.cy = y;
      if (p.kind === 'floor') p.cols.push(P.box(x, y, z, 2, .1, 2, null, p));
      else if (p.kind === 'roof') { p.cy = y + 1; p.cols.push(P.pyr(x, y, z, 2, L, p)); }
      else { p.cy = y + 1.5; const f = [[1, 0], [0, 1], [-1, 0], [0, -1]][p.dir], c = C / R, s = L / R; p.cols.push(P.box(x, y + 1.5, z, 2, .1, R / 2, [[f[1], 0, -f[0]], [-f[0] * s, c, -f[1] * s], [f[0] * c, s, f[1] * c]], p)); }
    }
  }
  render(p) {
    const m = new T.Matrix4(); p.m = pieceMatrix(p, m); if (p.inst) p.inst.pool.remove(p.inst);
    p.inst = this.pool(p.kind, p.mat, p.kind === 'wall' ? p.edit : '').add(m, p.tint); this.shade(p);
  }
  shade(p) {
    if (!p.inst) return; const k = .5 + .5 * clamp(p.hp / p.max, 0, 1), c = new T.Color(p.tint).multiplyScalar(k); if (p.flash > 0) c.lerp(new T.Color(1.7, 1.6, 1.5), p.flash * .6);
    if (p.age < 1) { const s = 1 - Math.pow(1 - p.age, 3); pieceMatrix(p, p.m, .55 + .45 * s); c.lerp(new T.Color(1.5, 1.5, 1.5), (1 - s) * .5); }
    p.inst.pool.set(p.inst, p.m, c);
  }
  cycleEdit(p) { if (p.kind !== 'wall' || !EDITS.includes(p.edit)) return false; return this.setEdit(p, EDITS[(EDITS.indexOf(p.edit) + 1) % 3]); }
  setEdit(p, edit) { p.edit = edit; this.colliders(p); this.render(p); this.version++; this.audio?.at('equip', p.cx, p.cy, p.cz, .6); return true; }
  damage(p, d) {
    if (p.dead) return; p.hp -= d; p.flash = 1; this.anim.add(p);
    if (p.hp <= 0) this.destroy(p); else this.shade(p);
  }
  destroy(p, quiet) {
    if (p.dead) return; p.dead = true; Dresser.strip(p); this.pieces.delete(p.key); for (const e of p.edges) this.edge.get(e)?.delete(p);
    for (const c of p.cols) this.phys.remove(c); if (p.inst) p.inst.pool.remove(p.inst); this.anim.delete(p); this.version++;
    if (quiet) return;
    this.fx?.debris(p.cx, p.cy, p.cz, MATS[p.mat].color, 14, 1.6); this.audio?.at('break1', p.cx, p.cy, p.cz, .6, rand(.9, 1.2));
    this.checkSupport(p);
  }
  checkSupport(from) { // anything no longer connected to the ground falls, in a short cascade
    const seen = new Set();
    for (const e of from.edges) for (const s of this.edge.get(e) || []) {
      if (seen.has(s)) continue; const comp = [s]; seen.add(s); let ok = false;
      for (let i = 0; i < comp.length; i++) { if (!ok && onGround(comp[i])) ok = true; for (const e2 of comp[i].edges) for (const n of this.edge.get(e2) || []) if (!seen.has(n)) { seen.add(n); comp.push(n); } }
      if (!ok) comp.forEach((q, i) => this.queue.push({ p: q, t: .06 + i * .035 }));
    }
  }
  update(dt) {
    for (const p of this.anim) {
      let busy = false; if (p.age < 1) { p.age = Math.min(1, p.age + dt * 4.5); busy = true; } if (p.flash > 0) { p.flash = Math.max(0, p.flash - dt * 7); busy = true; }
      if (p.grow > 0 && !p.dead) { const d = p.grow * dt; p.built = (p.built || MATS[p.mat].start) + d; p.hp = Math.min(p.max, p.hp + d); if (p.built >= p.max) p.grow = 0; busy = true; }
      this.shade(p); if (!busy) this.anim.delete(p);
    }
    for (let i = this.queue.length; i--;) { const q = this.queue[i]; if ((q.t -= dt) <= 0) { this.queue.splice(i, 1); this.destroy(q.p); } }
  }
  // Which cell would this actor build in right now? Tries the natural spot first, then the next one along.
  target(a, kind, yaw, pitch) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), dir = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 0 : 2) : (fz > 0 ? 1 : 3), D = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir], y = a.pos.y + .35;
    const i0 = Math.floor(a.pos.x / C), j0 = Math.floor(a.pos.z / C), lift = pitch > .75 ? 1 : 0, out = [];
    if (kind === 'wall') {
      const l = Math.floor(y / L) + lift, near = dir === 0 ? (i0 + 1) * C - a.pos.x : dir === 2 ? a.pos.x - i0 * C : dir === 1 ? (j0 + 1) * C - a.pos.z : a.pos.z - j0 * C;
      const w = n => D[0] ? { kind, ax: 'x', i: dir === 0 ? i0 + 1 + n : i0 - n, j: j0, l } : { kind, ax: 'z', i: i0, j: dir === 1 ? j0 + 1 + n : j0 - n, l };
      out.push(w(near < .55 ? 1 : 0), w(1));
    } else {
      const reach = kind === 'floor' ? (pitch < -.7 ? .5 : 2.6) : 2.2, px = a.pos.x + fx * reach, pz = a.pos.z + fz * reach, i = Math.floor(px / C), j = Math.floor(pz / C);
      const rampUp = a.floor?.owner?.kind === 'ramp' ? (Math.abs(a.floor.owner.dir - dir) === 0 ? 1 : Math.abs(a.floor.owner.dir - dir) === 2 ? -1 : 0) : 0;
      if (kind === 'ramp') { const l = Math.round((a.pos.y + rampUp * reach * .75 - .15) / L - (rampUp ? .5 : 0)); const lv = rampUp ? Math.max(0, l) : Math.floor(y / L); out.push({ kind, i, j, l: lv, dir }, { kind, i: i + D[0], j: j + D[1], l: lv + (rampUp > 0 ? 1 : 0), dir }); }
      else { const l = Math.round((a.pos.y + rampUp * reach * .75) / L) + lift; out.push({ kind, i, j, l: kind === 'roof' ? l + (lift ? 0 : 1) : l, dir }, { kind, i: i0, j: j0, l: kind === 'roof' ? l + 1 : l, dir }, { kind, i: i + D[0], j: j + D[1], l, dir }); }
    }
    return out.find(s => this.canPlace(s)) || { ...out[0], bad: true };
  }
  showGhost(s, mat) { if (!s) { this.ghost.visible = false; return; } this.ghost.visible = true; this.ghost.geometry = pieceGeo(s.kind, mat, 'solid'); this.ghost.material = s.bad ? this.ghostMat.no : this.ghostMat.ok; pieceMatrix(s, this.ghost.matrix, 1.01); this.ghost.matrixAutoUpdate = false; this.ghost.matrixWorldNeedsUpdate = true; }
  clear() { for (const p of [...this.pieces.values()]) this.destroy(p, true); this.pieces.clear(); this.edge.clear(); this.queue.length = 0; this.anim.clear(); }
}
