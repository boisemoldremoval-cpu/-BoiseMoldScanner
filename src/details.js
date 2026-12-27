// Joinery and fittings for buildings (frames, shutters, doors, joists, treads, eaves) and simple furniture. Looks only: collisions stay with the plain pieces.
import * as T from 'three';
import { box as raw, cyl as rawCyl, boxUV, merge } from './util.js';
import { block } from './dress.js';
let k = 0; const b = (...a) => { k += .37; return boxUV(raw(...a), .42, k % 1, (k * 1.7) % 1); }, c = (r0, r1, h, x, y, z, hex, seg = 8) => rawCyl(r0, r1, h, x, y, z, hex, seg);
const WOOD = 0xd8c6ad, DARK = 0x9c8468, OLD = 0xb9c4bd, IRON = 0x34302c;
let glass, iron, glow, bottle;
export const glassMat = () => glass ||= new T.MeshStandardMaterial({ color: 0xb9d2cf, roughness: .08, metalness: 0, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
export const ironMat = () => iron ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .75 });
export const glowMat = () => glow ||= new T.MeshStandardMaterial({ color: 0xffc26a, emissive: 0xff9a3a, emissiveIntensity: 3.2, roughness: .4 });
export const bottleMat = () => bottle ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: 0, envMapIntensity: 1.4 });
function shard(pts, z) { const g = new T.BufferGeometry(), p = []; for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) p.push(q[0], q[1], z); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
// what a wall wears: {wood, iron, glass}; +z is the outdoor face
export function wallTrim(mat, ed) {
  const w = [], f = [], s = [], q = [], rock = mat === 'stone';
  if (rock && ed !== 'solid' && !ed.startsWith('gable')) { const y = ed === 'window' ? 2.2 : 2.35, h = ed === 'window' ? .95 : .92; // a flat arch of wedge stones with a proud keystone
    for (let i = -3; i <= 3; i++) { const g = block(.31, .30, i ? .28 : .34, 0, 0, 0, i % 2 ? 0xd8d0c2 : 0xf0e8da, .012, .004); if (!i) g.scale(1, 1.18, 1); g.rotateZ(-i * .055).translate(i * .305 * h / .95, y + .15 - Math.abs(i) * .012, 0); q.push(g); }
    if (ed === 'window') q.push(block(2.02, .12, .46, 0, .97, .03, 0xe8e0d2, .018, .004)); }
  if (ed === 'window') {
    if (!rock) w.push(b(1.98, .09, .42, 0, .985, .02, WOOD), b(2.06, .17, .3, 0, 2.28, 0, DARK)); w.push( b(.09, 1.2, .27, -.85, 1.6, 0, WOOD), b(.09, 1.2, .27, .85, 1.6, 0, WOOD), b(1.7, .06, .1, 0, 2.17, 0, WOOD), b(1.7, .05, .1, 0, 1.045, 0, WOOD),
      b(.035, .30, .05, -.27, 2.0, 0, WOOD), b(.035, .19, .05, .28, 2.06, 0, WOOD), b(.42, .032, .05, -.62, 1.88, 0, WOOD), b(.30, .032, .05, .68, 1.88, 0, WOOD), b(.035, .16, .05, .28, 1.13, 0, WOOD)); // what is left of the glazing bars
    s.push(shard([[-.81, 1.9], [-.29, 1.9], [-.29, 2.14], [-.81, 2.14]], 0));
    for (const d of [-1, 1]) { const x = d * 1.33, z = .155; // shutters folded back against the wall
      w.push(b(.07, 1.24, .05, x - .36, 1.6, z, OLD), b(.07, 1.24, .05, x + .36, 1.6, z, OLD)); for (const y of [1.02, 1.6, 2.18]) w.push(b(.66, .08, .05, x, y, z, OLD));
      for (let i = 0; i < 14; i++) { const y = 1.09 + i * .076 + (i > 6 ? .05 : 0); w.push(b(.65, .062, .012, 0, 0, 0, OLD).rotateX(-.55).translate(x, y, z)); }
      for (const y of [1.2, 2]) f.push(raw(.2, .03, .02, d * .98, y, z + .03, IRON)); }
    s.push(shard([[-.8, 1.07], [-.35, 1.07], [-.5, 1.22], [-.66, 1.3], [-.72, 1.55], [-.8, 1.72]], 0), shard([[.8, 2.14], [.42, 2.14], [.58, 2.02], [.7, 1.8], [.8, 1.74]], 0), shard([[.8, 1.07], [.52, 1.07], [.63, 1.17], [.8, 1.36]], .01));
  }
  if (ed === 'door') {
    w.push(b(.12, 2.35, .32, -.82, 1.175, 0, WOOD), b(.12, 2.35, .32, .82, 1.175, 0, WOOD), b(1.6, .05, .4, 0, .06, 0, DARK)); if (!rock) w.push(b(1.9, .17, .34, 0, 2.42, 0, DARK));
    for (const d of [-1, 1]) { const x = d * 1.27, z = .17; for (let i = 0; i < 4; i++) w.push(b(.183, 2.2, .045, x - .28 + i * .187, 1.2, z, i % 2 ? OLD : 0xa8b5ac)); // a leaf each side, standing open
      for (const y of [.42, 1.95]) w.push(b(.74, .13, .03, x, y, z + .037, OLD)); w.push(b(.1, 1.62, .028, 0, 0, 0, OLD).rotateZ(d * .36).translate(x, 1.19, z + .036)); for (const y of [.42, 1.95]) f.push(raw(.42, .035, .012, d * 1.1, y, z + .06, IRON)); f.push(c(.028, .028, .07, d * 1.57, 1.12, z + .08, 0x8a6a34).rotateZ(0)); }
  }
  if (ed === 'solid' && mat === 'timber') w.push(b(.12, 3.55, .05, 0, 0, 0, DARK).rotateZ(.93).translate(0, 1.5, -.13));
  if (mat === 'alloy') for (const x of [-1.95, 1.95]) for (let i = 0; i < 9; i++) for (const z of [-.105, .105]) f.push(raw(.026, .026, .016, x, .2 + i * .33, z, 0x5a5550));
  if (mat === 'timber') for (const x of [-1.6, -.8, .8, 1.6]) for (const y of [.3, 2.7]) f.push(raw(.02, .02, .012, x, y, .115, IRON));
  return { wood: w.length ? merge(w) : null, iron: f.length ? merge(f) : null, glass: s.length ? merge(s) : null, cut: q.length ? merge(q) : null };
}
// floors get joists, ramps get treads, tiled slopes get rafters, an overhanging eave, a gutter and a ridge cap. Built flat, z up, +y is the low edge.
export function flatTrim(kind, mat, len) {
  const w = [], f = [], h = len / 2;
  if (mat === 'tile') { for (const x of [-1.6, -.55, .55, 1.6]) w.push(b(.09, len + .3, .13, x, .14, -.13, DARK)); w.push(b(4, .16, .05, 0, h + .36, -.09, WOOD)); const g = new T.CylinderGeometry(.075, .075, 4, 8, 1, true, Math.PI * .5, Math.PI).toNonIndexed(); const m = raw(4, .02, .13, 0, h + .46, -.09, 0x5d5348); f.push(m, raw(4, .02, .1, 0, h + .39, -.06, 0x5d5348), raw(4, .09, .02, 0, h + .42, -.15, 0x5d5348)); g.dispose(); }
  else if (mat !== 'stone') { for (const x of [-1.8, -.6, .6, 1.8]) w.push(b(.1, len - .22, .16, x, 0, -.17, DARK)); }
  if (kind === 'ramp' && mat !== 'tile') for (let i = 0; i < 12; i++) w.push(b(3.5, .05, .035, 0, -h + (i + .5) * len / 12, .115, mat === 'alloy' ? 0x8c9094 : WOOD));
  return { wood: w.length ? merge(w).rotateX(-Math.PI / 2) : null, iron: f.length ? merge(f).rotateX(-Math.PI / 2) : null };
}
// ---- furniture and yard pieces, origin on the ground
export function furniture(M) {
  const wood = g => ({ geometry: merge(g), material: M.timber }), ir = g => ({ geometry: merge(g), material: ironMat() }), P = {};
  { const w = [], f = [], gl = [], bo = []; for (let i = 0; i < 5; i++) w.push(b(1.5, .045, .152, 0, .76, -.32 + i * .16, i % 2 ? WOOD : 0xc9b597)); for (const x of [-.65, .65]) { for (const z of [-.3, .3]) w.push(b(.08, .74, .08, x, .37, z, DARK)); w.push(b(.06, .09, .56, x, .66, 0, DARK)); } w.push(b(1.24, .07, .05, 0, .2, 0, DARK));
    f.push(c(.085, .1, .035, -.42, .8, .02, 0x6e5426, 14), c(.03, .085, .06, -.42, 1.06, .02, 0x6e5426, 14), c(.012, .012, .09, -.42, 1.12, .02, IRON)); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; f.push(raw(.01, .22, .01, -.42 + Math.cos(a) * .078, .93, .02 + Math.sin(a) * .078, 0x6e5426)); } gl.push(c(.03, .045, .13, -.42, .885, .02, 0xffffff, 12)); // lantern
    f.push(c(.035, .03, .08, .1, .825, .18, 0xb9b1a2, 12)); bo.push(c(.038, .042, .2, .42, .885, -.14, 0x24451f, 14), c(.013, .034, .07, .42, 1.02, -.14, 0x24451f, 14), raw(.2, .035, .27, .18, .8, -.12, 0x5a2418), raw(.185, .026, .262, .185, .8, -.118, 0xd9cda8), raw(.17, .03, .24, .2, .834, -.1, 0x1f3040));
    P.table = [wood(w), ir(f), { geometry: merge(gl), material: glowMat() }, { geometry: merge(bo), material: bottleMat() }]; }
  { const w = [], bo = [], C = [0x24451f, 0x5b3314, 0x2b3f55, 0x6a1f18, 0x9a8a62]; for (const x of [-.6, .6]) w.push(b(.05, 1.8, .32, x, .9, 0, DARK)); for (const y of [.1, .55, 1, 1.45, 1.78]) w.push(b(1.2, .035, .32, 0, y, 0, WOOD)); w.push(b(1.2, 1.7, .015, 0, .92, -.155, 0x8d785f));
    let i = 0; for (const y of [.12, .57, 1.02, 1.47]) for (let x = -.5; x < .52;) { const h = .13 + ((i * 7) % 5) * .022, t = i % 9 < 5; if (t) { const wd = .035 + (i % 3) * .012; bo.push(raw(wd, h + .05, .17, x, y + (h + .05) / 2, .02, C[(i * 3) % 5])); x += wd + .004; } else { bo.push(c(.036, .038, h, x + .03, y + h / 2, .03, C[i % 5], 10), c(.012, .03, .05, x + .03, y + h + .025, .03, C[i % 5], 10)); x += .11; } i++; if (i % 11 === 0) x += .16; }
    P.shelf = [wood(w), { geometry: merge(bo), material: bottleMat() }]; }
  { const w = []; for (let i = 0; i < 4; i++) w.push(b(.1, .045, .4, -.155 + i * .104, .45, 0, WOOD)); for (const x of [-.17, .17]) for (const z of [-.16, .16]) w.push(b(.045, .44, .045, x, .22, z, DARK)); w.push(b(.36, .04, .03, 0, .16, .16, DARK), b(.36, .04, .03, 0, .16, -.16, DARK)); P.stool = [wood(w)]; }
  { const w = []; for (const x of [-1.15, 1.15]) w.push(b(.13, 1.2, .13, x, .5, 0, DARK)); for (const [y, r] of [[.4, .02], [.86, -.03]]) w.push(b(2.42, .11, .05, 0, 0, 0, OLD).rotateZ(r).translate(0, y, .08)); P.fence = [wood(w)]; }
  { const w = [], e = []; let n = 0; for (let r = 0; r < 4; r++) for (let i = 0; i < 8 - (r % 2); i++) { const q = .088 + (n * 7 % 5) * .004; w.push(boxUV(c(q, q * .96, .85, 0, 0, 0, [0x8f7458, 0x7c6750, 0x9a8468][n % 3], 9).rotateX(Math.PI / 2), .6, n * .31, n * .17).translate(-.68 + i * .19 + (r % 2) * .095, .1 + r * .165, 0)); n++; } P.woodpile = [wood(w)]; }
  { const f = [c(.045, .06, 2.7, 0, 1.35, 0, 0x2c2a28, 12), c(.1, .12, .16, 0, .08, 0, 0x2c2a28, 12), raw(.5, .035, .035, .22, 2.6, 0, 0x2c2a28), c(.02, .12, .1, .42, 2.52, 0, 0x2c2a28, 12), c(.075, .06, .03, .42, 2.22, 0, 0x2c2a28, 12)]; for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; f.push(raw(.012, .26, .012, .42 + Math.cos(a) * .075, 2.35, Math.sin(a) * .075, 0x2c2a28)); } P.lamp = [ir(f), { geometry: c(.045, .05, .17, .42, 2.34, 0, 0xffffff, 12), material: glowMat() }]; }
  return P;
}
