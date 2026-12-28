// What makes a shell of walls read as a built house: foundations, corner stones, courses, roof edges, chimneys, pipes and creepers.
// Each piece hangs on one building piece and goes when that piece is knocked down. Looks only, apart from the chimney.
import * as T from 'three';
import { box as raw, cyl, boxUV, merge, paint, LodPool } from './util.js';
import { CELL as C, LH as L } from './terrain.js';
import { grained } from './surface.js';
import { ironMat } from './details.js';
let plain = false; // far copies: the same stones without the bevels
let seed = 5; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
let cut; export const cutStone = tex => cut ||= grained(new T.MeshStandardMaterial({ vertexColors: true, map: tex.rock_d, roughness: .93 }), { size: .30, bump: .006, dust: .25, dirt: .35, grey: .78, matte: 1, tint: 1.75 });
// a hewn block: bevelled edges and slightly uneven corners
export function block(w, h, d, x, y, z, hex = 0xffffff, bev = .018, rough = .008) {
  const g = new T.BoxGeometry(w, h, d, ...plain ? [1, 1, 1] : [3, 3, 3]), p = g.attributes.position, j = [...Array(8)].map(() => [rnd(-rough, rough), rnd(-rough, rough), rnd(-rough, rough)]), a = [w / 2, h / 2, d / 2];
  const v = [0, 0, 0]; for (let i = 0; i < p.count; i++) { v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); const at = v.map((q, k) => Math.abs(Math.abs(q) - a[k]) < 1e-5), n = at.filter(Boolean).length, c = (v[0] > 0) + 2 * (v[1] > 0) + 4 * (v[2] > 0);
    for (let k = 0; k < 3; k++) { if (!at[k]) v[k] = Math.sign(v[k]) * (a[k] - bev); else if (n > 1) v[k] -= Math.sign(v[k]) * bev * (n === 3 ? .55 : .3); v[k] += j[c][k]; } p.setXYZ(i, ...v); }
  const q = paint(g, hex); q.computeVertexNormals(); const o = rnd(9), t = rnd(9); return boxUV(q, .55, o, t).translate(x, y, z);
}
const grey = () => { const k = rnd(.78, 1.06); return new T.Color(k, k * rnd(.95, 1), k * rnd(.86, .96)).getHex(); };
const wd = (w, h, d, x, y, z, hex = 0x9c8468) => { const u = rnd(9); return boxUV(raw(w, h, d, x, y, z, hex), .42, u, u * 1.7); };
const R = Math.hypot(C, L), IRON = 0x2f2c29;
const MAKE = {
  quoin(eave) { const g = []; let y = 0; for (let k = 0; k < (eave ? 8 : 9); k++) { const h = L / 9, a = k % 2 ? .50 : .32, b = k % 2 ? .32 : .50; g.push(block(a, h - .012, b, .185 - a / 2, y + h / 2, .185 - b / 2, grey())); y += h; } return { cut: g }; }, // outward is +x +z
  post(eave) { const h = eave ? L - .3 : L, g = [wd(.20, h, .20, .09, h / 2, .09), wd(.27, .16, .27, .09, .1, .09), wd(.27, .12, .27, .09, h - .07, .09)]; return { timber: g }; },
  plinth(gap) { const g = []; for (const [row, h, d] of [[0, .24, .30], [1, .34, .35], [2, .42, .40], [3, .5, .42]]) { let y = [.10, -.20, -.59, -1.05][row], x = -2; while (x < 1.98) { let w = rnd(.42, .78); if (2 - x - w < .3) w = 2 - x; const m = x + w / 2; if (!(gap && row === 0 && Math.abs(m) < .8 + w / 2)) g.push(block(w - .02, h - .02, d + rnd(.03), m, y, .01, grey(), .03, .014)); x += w; } } if (gap) g.push(block(1.62, .10, .62, 0, .0, .24, grey(), .02, .006), block(1.9, .13, .95, 0, -.12, .36, grey(), .025, .008)); return { cut: g }; },
  course(dy = 0) { const g = []; let x = -2; while (x < 1.98) { let w = rnd(.7, 1.05); if (2 - x - w < .4) w = 2 - x; g.push(block(w - .008, .10, .34, x + w / 2, L - .02, 0, grey(), .012, .003), block(w - .008, .07, .29, x + w / 2, L - .10, 0, grey(), .012, .003)); x += w; } if (dy) for (const q of g) q.translate(0, dy, 0); return { cut: g }; },
  cope() { const g = []; let x = -2; while (x < 1.98) { let w = rnd(.7, 1.05); if (2 - x - w < .4) w = 2 - x; g.push(block(w - .01, .13, .46, x + w / 2, L + .15, 0, grey(), .025, .006)); x += w; } return { cut: g }; },
  chimney() { const s = [], c = [], t = []; s.push(boxUV(raw(.86, 2.7, .62, 0, .1, 0, 0xffffff), .5), boxUV(raw(.94, .10, .70, 0, 1.02, 0, 0xe8e0d8), .5), boxUV(raw(1.0, .14, .76, 0, 1.18, 0, 0xffffff), .5), boxUV(raw(.92, .12, .68, 0, 1.38, 0, 0x9a9088), .5)); c.push(block(1.08, .09, .84, 0, 1.29, 0, grey(), .015, .004), block(1.0, .08, .76, 0, 1.48, 0, 0x8a8580, .02, .006));
    for (const x of [-.24, .24]) { const pts = [[.085, 0], [.115, .02], [.105, .07], [.088, .28], [.092, .36], [.118, .38], [.118, .43], [.09, .44], [.078, .40], [.072, .1]].map(([r, y]) => new T.Vector2(r, y)); t.push(boxUV(paint(new T.LatheGeometry(pts, 16), 0xa8674a, 0xc08a66), .5).translate(x, 1.5, 0)); } return { stone: s, cut: c, clay: t }; },
  pipe(top) { const h = top ? L - .42 : L + .1, f = [cyl(.042, .042, h - .16, 1.84, h / 2 + .08, .235, IRON, 12)]; if (top) f.push(raw(.17, .16, .14, 1.84, h - .04, .235, IRON)); for (const y of [.55, 1.5, 2.3]) f.push(cyl(.054, .054, .05, 1.84, y, .235, IRON, 12), raw(.17, .035, .02, 1.84, y, .155, IRON)); f.push(cyl(.042, .042, .22, 0, 0, 0, IRON, 12).rotateX(1.05).translate(1.84, .14, .31)); return { iron: f }; },
  bracket() { const f = [raw(.09, .30, .02, 0, 0, .11, IRON), raw(.022, .022, .34, 0, .09, .27, IRON), raw(.018, .018, .30, 0, 0, 0, IRON).rotateX(.7).translate(0, -.03, .22), cyl(.012, .10, .09, 0, -.02, .42, IRON, 10), cyl(.06, .05, .02, 0, -.24, .42, IRON, 10)]; for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; f.push(raw(.01, .2, .01, Math.cos(a) * .06, -.14, .42 + Math.sin(a) * .06, IRON)); } return { iron: f, glow: [cyl(.034, .04, .13, 0, -.15, .42, 0xffffff, 10)] }; },
  vane() { const f = [cyl(.014, .02, 1.0, 0, .45, 0, IRON, 10), cyl(.05, .05, .012, 0, .42, 0, IRON), new T.SphereGeometry(.055, 14, 10)].map((g, i) => i === 2 ? paint(g, 0x8a6a34).translate(0, .16, 0) : g); for (let i = 0; i < 4; i++) f.push(raw(.30, .012, .012, 0, 0, 0, IRON).translate(.15, 0, 0).rotateY(i * Math.PI / 2).translate(0, .52, 0)); const s = new T.Shape(); [[-.34, -.012], [.24, -.012], [.24, -.055], [.38, .0], [.24, .055], [.24, .012], [-.18, .012], [-.36, .10], [-.32, .0]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); f.push(paint(new T.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }), IRON).rotateY(.7).translate(0, .84, 0)); return { iron: f.map(g => (g.attributes.uv || boxUV(g), g)) }; },
  // the roof carried out past a gable: f which way it climbs, o which side is outdoors
  verge(f, o) { const Y = new T.Vector3(-f * C / R, -L / R, 0), Z = new T.Vector3(-f * L / R, C / R, 0), X = new T.Vector3().crossVectors(Y, Z), M = new T.Matrix4().makeBasis(X, Y, Z).setPosition(0, L / 2, 0), s = Math.sign(X.z) * o, len = R + .42;
    const up = g => merge(g).applyMatrix4(M), t = [boxUV(raw(.36, len, .14, s * .18, .21, 0, 0xffffff), .5)]; const w = [wd(.045, len, .24, s * .335, .21, -.10, 0xb9a58a), wd(.075, len, .05, s * .355, .21, .055, 0xa8947a)]; for (const y of [-1.9, -.3, 1.4, 2.35]) w.push(wd(.36, .11, .13, s * .16, y, -.135)); return { tile: [up(t)], timber: [up(w)] }; },
};
export class Dresser {
  constructor(scene, A, pools, glow) { Object.assign(this, { scene, pools }); this.mats = { cut: cutStone(A.tex), timber: A.mats.timber, stone: A.mats.stone, tile: A.mats.tile, iron: ironMat(), glow, clay: grained(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), { size: .25, bump: .002, dust: .2, dirt: .5 }) }; }
  hang(piece, kind, matrix, args = [], tint = 0xffffff) {
    if (!piece) return; const k = 'dress_' + kind + args.join(); if (!this.pools[k]) { const make = p => { plain = p; seed = 5 + k.length * 77; const r = Object.entries(MAKE[kind](...args)).map(([m, l]) => ({ geometry: merge(l), material: this.mats[m] })); plain = false; return r; }, parts = make(false), far = ['plinth', 'course', 'quoin', 'cope'].includes(kind) ? make(true) : null, b = new T.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); }
      this.pools[k] = new LodPool(this.scene, parts, 96, { far, near: 13, max: kind === 'plinth' ? 95 : 400, r: Math.max(b.min.length(), b.max.length()), up: 0 }); }
    const it = this.pools[k].add(matrix, tint); if (it) (piece.trim ||= []).push([this.pools[k], it]);
  }
  static strip(piece) { if (piece.trim) { for (const [pool, it] of piece.trim) pool.remove(it); piece.trim = null; } }
}
