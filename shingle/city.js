// The city: seven streets each way, 36 blocks. A block design is built once and reused, so a phone can hold the whole place.
import * as THREE from './vendor/three.module.min.js';
import { Kit, house, shop, civic, office, tree, lamp, fence, hydrant, rng } from './build.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const U = .25, P = 9, N = 3, ROADS = Array.from({ length: N * 2 + 1 }, (_, i) => (i - N) * P); // U: map units per metre. P: street to street
export const PM = P / U, EDGE = N * PM + 9; // the same in metres, and how far out you can go
export const SPOTS = { state: { x: -6.1, z: -2.7 }, bank: { x: -2.9, z: -2.7 }, hq: { x: 2.9, z: -2.7 }, insure: { x: 6.1, z: -2.7 }, ads: { x: -6.1, z: 6.3 }, supply: { x: -2.9, z: 6.3 }, cafe: { x: 6.1, z: 2.7, r: Math.PI }, school: { x: -11.9, z: -2.7 } };
const SHOPS = { bank: k => shop(k, { s: 1, mat: 'stucco', col: '#d9cdb6', trim: '#2c3a36' }), insure: k => shop(k, { s: 2, mat: 'brick2', col: '#fff3e6', awn: '#2a4a74' }), ads: k => shop(k, { s: 3, mat: 'brick', col: '#fff', awn: '#a8322a' }), supply: k => shop(k, { s: 4, n: 1, w: 10.5, d: 8, mat: 'stucco', col: '#c9c4b6', trim: '#4a4f54' }), state: civic, school: k => shop(k, { s: 8, n: 2, mat: 'brick', col: '#e9ddd0', trim: '#1b5a63', w: 10.5 }), cafe: k => shop(k, { s: 5, n: 2, mat: 'brick2', col: '#f7ead9', awn: '#5a3426', w: 9 }) };
// Your place grows: a house with a garage, a bigger house, a small shop, then a two-story building.
export const HQ = [k => house(k, 0), k => house(k, 1), k => shop(k, { n: 1, w: 9.5, d: 7, mat: 'brick', bays: 3, awn: '#3d5a49' }), k => shop(k, { n: 3, w: 11, d: 8, mat: 'brick2', bays: 4, col: '#fff3e6', cap: '#ece6d8' })];
export const HOUSES = []; { const add = (x, z, r) => HOUSES.push({ x, z, r }), B = Math.PI, a = P - 2.7, b = 2.7;
  add(2.9, a, 0); add(6.1, a, 0); add(-6.1, b, B); add(-2.9, b, B); add(11.9, b, B); add(15.1, b, B);
  for (const x of [-6.1, -2.9, 2.9, 6.1]) add(x, b - P, B); for (const x of [-6.1, -2.9, 2.9, 6.1]) add(x, -P - b, 0); for (const x of [-6.1, -2.9, 2.9, 6.1]) add(x, P + b, B); }

// Block designs, north row first. h: homes, s: shops, t: downtown, C: the four around your place
const PLAN = ['h1 t1 t2 t3 t1 h2', 'h3 s1 h0 h1 s2 h4', 'h2 s2T C1 C2 h3 h1', 'h4 h1 C3 C4 h2 lot', 'h0 s1 h3 h4 park h1', 'h2 h3 h1 h0 h4 h2'].map(r => r.split(' '));

export function createCity(M, rand = rng(7)) {
  const root = new THREE.Group(), flat = (k, mat, x1, z1, x2, z2, y, col) => k.poly(mat, [V(x1, y, z2), V(x2, y, z2), V(x2, y, z1), V(x1, y, z1)], col), HW = 4, SW = 5.4, H = PM / 2, IN = H - SW;
  // ---- streets ----
  const k = new Kit(), E = N * PM + 4, far = E + 40; for (const r of ROADS) { const c = r / U; flat(k, 'asphalt', -far, c - HW, far, c + HW, .02, '#fff'); for (let i = -1; i <= 2 * N; i++) { const a = i < 0 ? -far : ROADS[i] / U + HW, b = i === 2 * N ? far : ROADS[i + 1] / U - HW; flat(k, 'asphalt', c - HW, a, c + HW, b, .02, '#fff');
    for (let t = a + 5; t < b - 4; t += 3.4) for (const s of [-.12, .12]) { flat(k, 'trim', c + s - .05, t, c + s + .05, t + 1.9, .035, '#d9a62e'); flat(k, 'trim', t, c + s - .05, t + 1.9, c + s + .05, .035, '#d9a62e'); }
    for (const [q, on] of [[a + .4, i >= 0], [b - 2.2, i < 2 * N]]) if (on) for (let z = 0; z < 7; z++) { flat(k, 'trim', c - HW + .5 + z * 1.05, q, c - HW + 1.05 + z * 1.05, q + 1.8, .036, '#e4e4e0'); flat(k, 'trim', q, c - HW + .5 + z * 1.05, q + 1.8, c - HW + 1.05 + z * 1.05, .036, '#e4e4e0'); } } }
  { const g = k.group(M); g.children.forEach(m => m.castShadow = false); g.scale.setScalar(U); root.add(g); }

  // ---- blocks: built around their own middle, x and z in metres ----
  const LOT = 6.4, ZL = 7.2, WALL = ['siding', 'brick', 'brick2', 'stucco']; // four lots per block
  function design(id) {
    const k = new Kit(), solid = [], props = [], hit = (x, z, r, h = 5) => solid.push([x - r, x + r, z - r, z + r, h]);
    const build = (x, z, r, fn) => { const at = WALL.map(m => k.b[m]?.p.length || 0); k.at(x, 0, z, r, fn); const q = [1e9, -1e9, 1e9, -1e9, 0]; WALL.forEach((m, i) => { const p = k.b[m]?.p; if (p) for (let j = at[i]; j < p.length; j += 3) { q[4] = Math.max(q[4], p[j + 1]); if (p[j + 1] < 2) { q[0] = Math.min(q[0], p[j]); q[1] = Math.max(q[1], p[j]); q[2] = Math.min(q[2], p[j + 2]); q[3] = Math.max(q[3], p[j + 2]); } } }); if (q[0] < 1e8) solid.push(q); };
    const grow = (x, z, h, mat) => { tree(k, x, z, h, rand() * 1e5 | 0, mat); hit(x, z, .22); }, post = (x, z, r) => { lamp(k, x, z, r); hit(x, z, .14); props.push(['lamp', x + Math.sin(r) * 1.1, z + Math.cos(r) * 1.1]); };
    // pavement and kerb all the way round
    for (const s of [-1, 1]) { const o = s * (H - (HW + SW) / 2), i = s * (H - HW); k.box('walk', o, 0, 0, SW - HW, .14, PM - 2 * HW, '#dedbd3'); k.box('walk', 0, 0, o, 2 * IN, .14, SW - HW, '#dedbd3'); k.box('trim', i, 0, 0, .16, .15, PM - 2 * HW, '#b9b6ae'); k.box('trim', 0, 0, i, PM - 2 * HW, .15, .16, '#b9b6ae'); }
    const yard = (skip = {}) => { fence(k, -IN + .4, IN - .4, 0); solid.push([-IN + .4, IN - .4, -.1, .1, 1.6]); for (const x of [-11.4, 0, 11.4]) grow(x + rand() - .5, (rand() - .5) * 1.4 + 1.2, 5.5 + rand() * 2.6); for (const s of [-1, 1]) for (const x of [-11.8, 0, 11.8]) if (!skip[s]?.includes(x) && rand() > .2) grow(x + (rand() - .5) * .4, s * (H - 6.1), 4.6 + rand() * 1.8); };
    const street = () => { for (const s of [-1, 1]) { post(-9 * s, s * (H - 4.7), s > 0 ? 0 : Math.PI); post(s * (H - 4.7), 7 * s, s > 0 ? Math.PI / 2 : -Math.PI / 2); props.push(['bin', s * 12.2, s * (H - 4.9)], ['bin', s * (H - 4.9), -s * 10], ['box', -s * 3.6, s * (H - 4.6)]); } hydrant(k, 10.6, H - 4.8); hit(10.6, H - 4.8, .16, 1); };
    const homes = (list, set) => list.forEach((n, i) => n != null && build(i % 2 ? LOT : -LOT, i < 2 ? -ZL : ZL, i < 2 ? Math.PI : 0, () => set ? n() : house(k, n))), plaza = (z, w = 25) => flat(k, 'walk', -w / 2, z - 3.6, w / 2, z + 5.5, .05, '#d6d2c9');
    const spot = n => () => SHOPS[n](k), h = n => () => house(k, n);
    if (id[0] === 'h') { const n = +id[1]; homes([[0, 7, 14, 3], [9, 4, 1, 17], [20, 11, 6, 13], [5, 16, 10, 24], [2, 21, 15, 22]][n]); yard(); }
    else if (id === 'C1') { plaza(ZL); homes([h(6), h(7), spot('state'), spot('bank')], 1); yard({ 1: [-11.8, 0, 11.8] }); }
    else if (id === 'C2') { flat(k, 'walk', .6, ZL - 3.6, 12.4, ZL + 5.5, .05, '#d6d2c9'); homes([h(8), h(9), null, spot('insure')], 1); yard({ 1: [-11.8, 0, 11.8] }); }
    else if (id === 'C3') { plaza(ZL); homes([h(2), h(3), spot('ads'), spot('supply')], 1); yard({ 1: [-11.8, 0, 11.8] }); }
    else if (id === 'C4') { flat(k, 'walk', .6, -ZL - 5.5, 12.4, -ZL + 3.6, .05, '#d6d2c9'); homes([null, spot('cafe'), h(0), h(1)], 1); yard({ [-1]: [-11.8, 0, 11.8] }); k.at(-LOT, 0, -7, 0, () => { flat(k, 'walk', -5.6, -.8, 5.6, .8, .03, '#d9d2c2'); flat(k, 'walk', -.8, -5.2, .8, 5.6, .031, '#d9d2c2'); }); for (const [x, z, h] of [[-4.3, 1, 5.6], [4.4, 1.8, 6.4], [-3, 5, 7], [3, 5.2, 6]]) grow(x - LOT, z - 7, h); for (const s of [-1, 1]) bench(k, s * 2.6 - LOT, s * 1.6 - 7, s, solid); }
    else if (id[0] === 's') { const q = +id[1]; plaza(ZL, 25); k.at(0, 0, 0, Math.PI, () => plaza(ZL, 25)); const mk = [[() => shop(k, { s: 5, n: 1, mat: 'brick2', col: '#f7ead9', awn: '#5a3426', w: 8.5 }), () => shop(k, { s: 7, n: 2, mat: 'brick', col: '#e8d6c8', awn: '#33304f' }), () => shop(k, { n: 3, mat: 'stucco', col: '#cfd6d2', trim: '#28404a', w: 10 }), () => shop(k, { s: 6, n: 1, mat: 'stucco', col: '#e6e2d6', trim: '#1f6b4d', w: 10.5 })], [() => shop(k, { s: 6, n: 2, mat: 'brick', col: '#fff', trim: '#1f6b4d' }), () => shop(k, { n: 2, mat: 'stucco', col: '#d8c3a5', awn: '#8a3a2c' }), () => shop(k, { s: 5, n: 2, mat: 'brick2', col: '#fff', awn: '#4a2c22' }), () => shop(k, { s: 7, n: 1, mat: 'brick', col: '#d9c7bd', awn: '#2f4f6b', w: 10 })]][q - 1]; if (id[2]) mk[3] = spot('school'); homes(mk, 1); solid.push([-IN, IN, -.1, .1, 1.6]); fence(k, -IN, IN, 0); for (const x of [-11.8, 0, 11.8]) for (const s of [-1, 1]) grow(x, s * (H - 5.9), 4.4 + rand()); }
    else if (id[0] === 't') { flat(k, 'walk', -IN, -IN, IN, IN, .05, '#cfccc5'); const T = [[[-6, -6, 11, 11, 7, 'brick', '#e8d8cc'], [6.4, -5.6, 11, 12, 11, 'stucco', '#c3ccd2'], [-6, 6.3, 11, 10.5, 5, 'brick2', '#fff0e0'], [6.4, 6.6, 11, 10, 8, 'stucco', '#d9cfbd']], [[-5.6, 0, 12, 22, 13, 'stucco', '#b9c4cc'], [7, -6.3, 10, 10.5, 6, 'brick', '#fff'], [7, 6.3, 10, 10.5, 9, 'brick2', '#f3e6d8']], [[0, -5.8, 23, 11.5, 9, 'brick', '#dcc9bb'], [-6, 6.5, 11, 10, 6, 'stucco', '#d3d8d6'], [6.4, 6.5, 11, 10, 14, 'stucco', '#aebbc4']]][id[1] - 1]; for (const [x, z, w, d, n, m, c] of T) build(x, z, 0, () => office(k, w, d, n, m, c)); for (const x of [-11.6, 0, 11.6]) for (const s of [-1, 1]) grow(x, s * (H - 5.2), 4.4 + rand()); }
    else if (id === 'park') { flat(k, 'walk', -IN, -1, IN, 1, .03, '#d9d2c2'); flat(k, 'walk', -1, -IN, 1, IN, .031, '#d9d2c2'); k.cyl('walk', 0, 0, 0, 3.4, .4, '#c9c4b8', 3.3, 28); k.cyl('glass', 0, .4, 0, 2.9, .03, '#4a7d92', 2.9, 28); k.cyl('stucco', 0, 0, 0, .5, 1.5, '#d8d3c7', .3, 14); k.cyl('stucco', 0, 1.5, 0, 1.1, .18, '#d8d3c7', 1.2, 18); hit(0, 0, 3, 1.4); for (let i = 0; i < 16; i++) { const a = i * .3927 + .2, r = 7.4 + (i % 3) * 2; grow(Math.cos(a) * r * 1.05, Math.sin(a) * r, 5.5 + rand() * 3, i % 4 ? 'leaf' : 'ever'); } for (const s of [-1, 1]) { bench(k, s * 5, 1.7, 1, solid); bench(k, s * 5, -1.7, -1, solid); } }
    else { flat(k, 'asphalt', -IN, -IN, IN, IN, .03, '#e6e6e6'); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) flat(k, 'trim', -11 + i * 2.75, s * 6.5 - 2.6, -10.9 + i * 2.75, s * 6.5 + 2.6, .045, '#e4e4e0'); for (const [x, z] of [[-12, 12], [12, -12], [-12, -12], [12, 12]]) grow(x, z, 5 + rand() * 2); }
    street(); return { geo: k.meshes(M), solid, props };
  }
  function bench(k, x, z, s, solid) { for (let i = 0; i < 3; i++) { k.box('trim', x, .45, z - .16 + i * .16, 1.8, .04, .13, '#9a7148'); k.box('trim', x, .62 + i * .15, z + s * .3, 1.8, .12, .04, '#9a7148'); } for (const q of [-.75, .75]) k.box('trim', x + q, 0, z, .07, .47, .5, '#2c2f33'); solid.push([x - .9, x + .9, z - .3, z + .35, .9]); }

  const made = {}, blocks = [], props = []; PLAN.forEach((row, j) => row.forEach((id, i) => {
    const d = made[id] ??= design(id), cx = (i - N + .5) * PM, cz = (j - N + .5) * PM, turn = !/^C|T$/.test(id) && (i * 3 + j) % 2 ? -1 : 1, g = new THREE.Group(); for (const m of d.geo) { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = c.receiveShadow = true; g.add(c); }
    g.position.set(cx * U, 0, cz * U); g.scale.setScalar(U); if (turn < 0) g.rotation.y = Math.PI; root.add(g);
    blocks.push({ g, cx, cz, i, j, id, solid: d.solid.map(([a, b, c, e, h]) => turn > 0 ? [cx + a, cx + b, cz + c, cz + e, h] : [cx - b, cx - a, cz - e, cz - c, h]) }); for (const [t, x, z] of d.props) props.push({ t, x: cx + x * turn, z: cz + z * turn }); }));
  // your own place is solid too, whatever size it has grown to
  const mine = [0, 0, 0, 0, 6]; blocks.find(b => b.id === 'C2').solid.push(mine); const setHQ = (w, d) => { const x = SPOTS.hq.x / U, z = SPOTS.hq.z / U; mine.splice(0, 4, x - w / 2, x + w / 2, z - d / 2, z + d / 2); };
  // ---- trees and a skyline past the last street ----
  const o = new Kit(), R = N * PM; for (let i = 0; i < 150; i++) { const s = i % 4, a = (i / 150 * 2 - 1) * (R + 24), b = R + 13 + rand() * 18, [x, z] = s === 0 ? [a, b] : s === 1 ? [a, -b] : s === 2 ? [b, a] : [-b, a]; if (Math.abs(((x + R + PM * 4) % PM + PM) % PM - 0) < 5.5 || Math.abs(((z + R + PM * 4) % PM + PM) % PM) < 5.5) continue; tree(o, x, z, 6 + rand() * 3, rand() * 1e5 | 0, i % 3 ? 'leaf' : 'ever'); }
  for (let i = 0; i < 9; i++) o.at(-140 + i * 35 + (i % 2) * 6, 0, -R - 48 - (i % 3) * 14, 0, () => { const n = 9 + (i * 7) % 13, w = 15 + (i % 3) * 5, h = n * 3.3; o.box('stucco', 0, 0, 0, w, h, 15, ['#a9b7c1', '#c4b9a8', '#b2bbb8', '#a3a9b3'][i % 4]); for (let l = 0; l < n; l++) o.box('glass', 0, l * 3.3 + 1.1, 7.55, w - 1.2, 1.7, .1, '#55636f'); });
  { const g = o.group(M); g.scale.setScalar(U); g.children.forEach(m => m.castShadow = false); root.add(g); }

  // ---- what you'd bump into ----
  const cell = v => Math.floor((v + N * PM) / PM), seen = new Set(), near = (x, z, r = 3) => { seen.clear(); for (const a of [cell(x - r), cell(x + r)]) for (const b of [cell(z - r), cell(z + r)]) if (a >= 0 && b >= 0 && a < 2 * N && b < 2 * N) seen.add(blocks[b * 2 * N + a]); return seen; };
  // push a circle out of anything solid. Returns the direction it was pushed, or null
  function push(p, r) { let out = null; for (const b of near(p.x, p.z)) for (const [x1, x2, z1, z2] of b.solid) { const cx = Math.max(x1, Math.min(x2, p.x)), cz = Math.max(z1, Math.min(z2, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; let nx, nz, m; if (d > 1e-4) { nx = dx / d; nz = dz / d; m = r - d; } else { const q = [[p.x - x1, -1, 0], [x2 - p.x, 1, 0], [p.z - z1, 0, -1], [z2 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; nx = q[1]; nz = q[2]; m = r + q[0]; } p.x += nx * m; p.z += nz * m; out = { nx, nz }; }
    for (const a of ['x', 'z']) if (Math.abs(p[a]) > EDGE) { const s = Math.sign(p[a]); p[a] = s * EDGE; out = { nx: a === 'x' ? -s : 0, nz: a === 'z' ? -s : 0 }; } return out; }
  // how much of a sight line is clear of buildings, 0 to 1
  function clear(ax, az, ay, bx, bz, by) { let best = 1; const n = 14; for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t; for (const b of near(x, z, .6)) for (const s of b.solid) if (s[4] > y && s[1] - s[0] > 1.2 && x > s[0] - .35 && x < s[1] + .35 && z > s[2] - .35 && z < s[3] + .35) return Math.max(.12, (i - 1) / n); } return best; }
  return { root, blocks, props, push, clear, near, setHQ };
}
