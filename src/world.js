// The island "Cinder Key": hamlet, observatory, salvage yard, greenhouse farm, woods and a volcanic vent.
import * as T from 'three';
import { height, slope, POIS, CELL, LH, buildTerrain, buildGrass, buildField, layers } from './terrain.js';
import { LodPool, thin, rng, pick, rand, box as rawBox, cyl, merge, boxUV } from './util.js';
import { NEAR, stone, grained } from './surface.js';
import { furniture, glowMat } from './details.js';
import { bounds, meshOf } from './assets.js';
import { Dresser, cutStone } from './dress.js';
import { pieceMatrix } from './building.js';
const M4 = () => new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), SC = new T.Vector3();
const mtx = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => M4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.setScalar(s)).clone();
// type: [hit points, what it yields, amount per swing, collider: radius or 'box', height]
const KIND = {
  oak: [320, 'timber', 22, .32, 4], ash: [320, 'timber', 22, .3, 4], pine: [300, 'timber', 22, .26, 5], stump: [120, 'timber', 18, .55, .4], deadlog: [110, 'timber', 18, 'box'],
  boulder: [420, 'stone', 22, 1.05, 1.7], rockA: [200, 'stone', 20, .75, .85], rockB: [140, 'stone', 18, .55, .45],
  crateA: [110, 'timber', 14, 'box'], crateB: [90, 'timber', 14, 'box'], barrel: [130, 'alloy', 18, .29, .87], tank: [90, 'alloy', 18, .18, .55], generator: [200, 'alloy', 24, 'box'], tub: [70, 'alloy', 12, 'box'], tyre: [60, 'alloy', 10, 'box'],
  table: [70, 'timber', 12, 'box'], shelf: [80, 'timber', 12, 'box'], stool: [30, 'timber', 6, 'box'], fence: [60, 'timber', 8, 'box'], woodpile: [140, 'timber', 20, 'box'], lamp: [120, 'alloy', 14, .08, 2.7],
};
const HOUSES = [[0, 9, 3, 2], [-3, 10, 2, 2], [1, 12, 2, 2], [-2, -12, 3, 3], [9, -2, 3, 2], [-12, 0, 2, 3], [-10, -3, 2, 2]]; // footprints in cells, kept clear of plants
const indoors = (x, z, p = .15) => HOUSES.some(([i, j, w, d]) => x > i * CELL - p && x < (i + w) * CELL + p && z > j * CELL - p && z < (j + d) * CELL + p);
// Far off, fine needles average into solid blobs. A steady speckle about two pixels wide, fixed to the tree, keeps the sprays feathery.
const PINE = `{float D=length(vViewPosition),k=smoothstep(1.5,5.,D);if(k>0.){float c=exp2(floor(log2(max(D,1.)*.0034)));vec3 q=floor(vLp/c);float n=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5);diffuseColor.a-=.12+k*(n*.60-.20);diffuseColor.rgb*=1.+k*(n-.5)*.5;}diffuseColor.rgb*=vec3(.86,.94,1.04);}`;
export class World {
  constructor(scene, A, phys, building, quality) {
    Object.assign(this, { scene, A, phys, building }); this.time = { value: 0 }; this.pools = {}; this.props = []; this.chests = []; this.spots = [];
    Object.assign(A.parts, furniture(A.mats)); this.lampGlow = glowMat(); building.cut = cutStone(A.tex); this.dress = new Dresser(scene, A, this.pools, this.lampGlow); this.terrain = buildTerrain(scene, A.tex); this.grass = buildGrass(scene, this.time, 1.7, indoors); this.density = quality.grass; this.field = buildField(scene, this.time, indoors); this.field.density(this.density);
    this.leafMats(); this.scatterPlants(quality.grass); this.landmarks(); this.rubble();
    this.vents = [[13.5, 9], [-15, 5], [2, -16.5]].map(([x, z]) => ({ x, z, y: height(x, z), t: 0 })); this.ventMeshes();
  }
  leafMats() { // wind in the foliage, and light passing through the leaves
    for (const k of ['oak', 'ash', 'pine', 'bush', 'fern', 'shrubA', 'shrubB']) for (const p of this.A.parts[k]) if (p.leaf) {
      const amp = ['oak', 'ash', 'pine'].includes(k) ? .05 : .03;
      const pine = k === 'pine'; p.material.customProgramCacheKey = () => 'leaf' + amp + pine; p.material.onBeforeCompile = s => {
        s.uniforms.t = this.time;
        s.fragmentShader = 'varying vec3 vLp;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
${NEAR}${pine ? PINE : ''}
{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),v=fract(sin(dot(floor(vLp.xz*2.7),vec2(12.9,78.2)))*437.5);diffuseColor.rgb*=.62+l*2.1;diffuseColor.rgb*=mix(vec3(.82,.92,.8),vec3(1.16,1.06,.78),v);}`); s.vertexShader = 'uniform float t;varying vec3 vLp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vLp=position;
#ifdef USE_INSTANCING
vec3 ip=vec3(instanceMatrix[3]);float ph=ip.x*.7+ip.z*.4;transformed.x+=(sin(t*1.3+ph+position.y*.6)+.5*sin(t*3.7+position.x*3.+ph))*${amp.toFixed(3)}*min(position.y,3.);transformed.z+=cos(t*1.7+ph+position.z*2.)*${(amp * .6).toFixed(3)}*min(position.y,3.);
#endif`);
        s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.13*pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.5,0.),3.);
#endif`);
      };
    }
  }
  pool(k, cap = 160, shadow = true) {
    if (this.pools[k]) return this.pools[k]; const parts = this.A.parts[k], b = bounds(parts), tree = ['oak', 'ash', 'pine'].includes(k), size = b.getSize(new T.Vector3()).length(); let far = this.A.parts[k + '_far'] || null;
    if (tree || k === 'bush') far = parts.map(p => ({ geometry: thin(p.geometry, p.leaf, p.leaf ? tree ? .4 : .3 : .2), material: p.material }));
    return this.pools[k] = new LodPool(this.scene, parts, cap, { shadow, far, near: tree ? 16 : 12, max: tree ? 400 : size > 1.6 ? 130 : shadow ? 85 : 48, r: size * .6, up: (b.max.y + b.min.y) / 2 });
  }
  scatterPlants(d) {
    const R = rng(77), n = 420 * Math.min(1.4, d) | 0; let i = 0, g = 0;
    while (i < n && g++ < 6000) {
      const x = (R() - .5) * 128, z = (R() - .5) * 128, l = layers(x, z), y = height(x, z); if (y < 0 || l[1] > .4 || l[3] > .3 || l[0] > .8 || slope(x, z) > .6 || indoors(x, z, 1)) continue;
      const k = ['bush', 'fern', 'shrubA', 'shrubB', 'fern', 'bush'][R() * 6 | 0]; this.pool(k, 240, k === 'bush').add(mtx(x, y - .03, z, R() * 6.3, k === 'bush' ? .6 + R() * .7 : k === 'shrubB' ? 2 + R() * 1.4 : k === 'shrubA' ? 1.5 + R() : 1.1 + R() * .9), new T.Color().setScalar(.75 + R() * .4)); i++;
    }
  }
  rubble() { // loose stones on bare ground, and rock breaking out of the cliff faces
    const R = rng(311), c = new T.Color(); let n = 0, g = 0; const rk = new T.MeshStandardMaterial({ map: this.A.tex.rock_d, roughness: .92 }); grained(rk, { size: .6, bump: .01, dust: .3, dirt: .4, grey: .65, tint: 1.2 });
    this.A.parts.pebble = [{ geometry: stone(1, 0, 11, .6), material: rk }]; this.A.parts.cragA_far = [{ geometry: stone(2, 0, 37, .8), material: rk }]; this.A.parts.cragB_far = [{ geometry: stone(2, 0, 91, .7), material: rk }]; this.A.parts.cragA = [{ geometry: stone(4, 0, 37, .8), material: rk }]; this.A.parts.cragB = [{ geometry: stone(4, 0, 91, .7), material: rk }]; const small = this.pool('pebble', 460, true);
    while (n < 420 && g++ < 9000) { const x = (R() - .5) * 126, z = (R() - .5) * 126, y = height(x, z), l = layers(x, z); if (y < -.7 || indoors(x, z, .5) || l[0] + l[2] * .8 + l[3] < .3 + R() * .5 || slope(x, z) > .7) continue; const s = .045 + Math.pow(R(), 3) * .24; small.add(mtx(x, y - s * .12, z, R() * 6.3, s, R() * .5, R() * .5), c.setScalar(.6 + R() * .5).clone()); n++; }
    n = g = 0; const big = this.pool('cragA', 160), mid = this.pool('cragB', 160); while (n < 300 && g++ < 30000) { const x = (R() - .5) * 128, z = (R() - .5) * 128, s = slope(x, z), y = height(x, z); if (s < 1.1 || y < -.6 || indoors(x, z, 1.5)) continue; const k = .4 + R() * R() * 1.5, b = R() < .5, e = .6; const dx = height(x - e, z) - height(x + e, z), dz = height(x, z - e) - height(x, z + e), L = Math.hypot(dx, dz) || 1; (b ? big : mid).add(mtx(x - dx / L * .55 * k, y - .55 * k, z - dz / L * .55 * k, R() * 6.3, k * .95, R() * .6 - .3, R() * .6 - .3), c.setRGB(1, .92, .85).multiplyScalar(.8 + R() * .4).clone()); n++; }
  }
  prop(k, x, z, ry = 0, s = 1, y = height(x, z), tilt = 0) {
    const def = KIND[k], P = this.phys, o = { prop: true, k, hp: def[0], max: def[0], gives: def[1], amt: def[2], x, y, z, s, ry, cols: [], shake: 0, tilt };
    o.inst = this.pool(k).add(mtx(x, y - .04, z, ry, s, tilt), new T.Color().setScalar(rand(.85, 1.1)));
    if (def[3] === 'box') { const b = o.b = this.bb?.[k] || ((this.bb ||= {})[k] = bounds(this.A.parts[k])), c = Math.cos(ry), n = Math.sin(ry), cx = (b.max.x + b.min.x) / 2 * s, cz = (b.max.z + b.min.z) / 2 * s; o.h = b.max.y * s; o.cols.push(P.box(x + cx * c + cz * n, y + b.max.y * s / 2, z - cx * n + cz * c, (b.max.x - b.min.x) / 2 * s, b.max.y * s / 2, (b.max.z - b.min.z) / 2 * s, [[c, 0, -n], [0, 1, 0], [n, 0, c]], o)); }
    else { o.h = def[4] * s; o.cols.push(P.cyl(x, z, y - 1, y + def[4] * s, def[3] * s, o)); }
    this.props.push(o); return o;
  }
  damage(o, d) { if (o.dead) return; o.hp -= d; o.shake = 1; if (o.hp <= 0) { o.dead = true; for (const c of o.cols) this.phys.remove(c); if (KIND[o.k][4] >= 4) { o.fall = 0; o.fallDir = rand(6.28); } else this.pools[o.k].remove(o.inst); return true; } }
  // ---- rebuilt from scratch every round, so smashed buildings and felled trees come back
  populate(seed) {
    for (const o of this.props) { if (!o.dead) for (const c of o.cols) this.phys.remove(c); if (o.inst.i >= 0) this.pools[o.k].remove(o.inst); }
    for (const c of this.chests) { this.phys.remove(c.col); this.pools.chest.remove(c.p); if (c.lid) { this.scene.remove(c.lid); this.lids = []; } else this.pools.chest_lid.remove(c.q); } this.props = []; this.chests = []; this.spots = []; this.building.clear();
    const R = this.R = rng(seed);
    this.house(0, 9, 3, 2, 0, 0, 'stone', 2); this.house(-3, 10, 2, 2, 0, 0, 'timber', 1); this.house(1, 12, 2, 2, 0, 1, 'stone', 1);              // Tidewick
    this.house(-2, -12, 3, 3, 2, 1, 'stone', 1, true); this.prop('generator', 6, -44, .4, 1.3); this.prop('barrel', 7.4, -43.2); this.prop('barrel', 7.6, -44.2, 1);  // Lantern Rise
    this.house(9, -2, 3, 2, 1, 2, 'alloy', 1); this.stacks();                                                                                          // Rustyard
    this.house(-12, 0, 2, 3, 1, 0, 'timber', 1); this.house(-10, -3, 2, 2, 1, 0, 'stone', 1); this.farm();                                                // Glasshouse
    const clear = (x, z, r) => Math.hypot(x, z) > 18 && POIS.every(p => Math.hypot(x - p.x, z - p.z) > p.r * r) && !this.props.some(o => Math.hypot(o.x - x, o.z - z) < 3.2);
    let n = 0, g = 0;
    while (n < 92 && g++ < 5000) { const x = (R() - .5) * 124, z = (R() - .5) * 124, y = height(x, z); if (y < -.05 || slope(x, z) > .5 || !clear(x, z, .95)) continue; const dense = Math.sin(x * .09 + 1) * Math.cos(z * .08) > -.1; if (!dense && R() < .75) continue; const k = y > 2.5 ? (R() < .75 ? 'pine' : 'ash') : R() < .55 ? 'oak' : R() < .5 ? 'ash' : 'pine'; this.prop(k, x, z, R() * 6.3, .75 + R() * .5); n++; }
    n = 0; g = 0; while (n < 46 && g++ < 5000) { const x = (R() - .5) * 128, z = (R() - .5) * 128, y = height(x, z); if (y < -.7 || !clear(x, z, .8)) continue; const k = pick2(R, ['boulder', 'boulder', 'rockA', 'rockB', 'stump', 'deadlog']); this.prop(k, x, z, R() * 6.3, k === 'boulder' ? .7 + R() * 1.1 : .9 + R() * .9); n++; }
    for (let a = 0; a < 9; a++) { const t = a * .7 + R() * .3, r = 10.6 + R() * 2.2; this.prop('boulder', Math.cos(t) * r, Math.sin(t) * r, R() * 6, .8 + R() * .7); }
    for (const [x, z] of [[24, 24], [-25, 24], [26, -28], [-24, -26], [0, 17], [18, -15]]) this.chest(x, z, R() * 6);
    for (let i = 0; i < 26; i++) { const x = (R() - .5) * 100, z = (R() - .5) * 100; if (height(x, z) > -.1 && Math.hypot(x, z) > 9) this.spots.push([x, height(x, z), z]); }
    const yard = (k, x, z, ry) => { const y = height(x, z); if (y > -.2 && !this.props.some(o => Math.hypot(o.x - x, o.z - z) < 1.1)) this.prop(k, x, z, ry); };
    yard('woodpile', -13.1, 45, Math.PI / 2); yard('woodpile', -49, 12.9, 0); yard('lamp', 13.4, 35, 2.4); yard('lamp', 1.6, 47.2, .5); yard('lamp', -34, -4.6, 3); yard('lamp', -38, 6, 1.2); yard('lamp', 34.6, -1.4, 0);
    for (let q = 0; q < 6; q++) yard('fence', -37 + q * .15, 14.6 + q * 2.42, Math.PI / 2 + .06); for (let q = 0; q < 5; q++) yard('fence', -14 - q * 2.42, 51 + q * .2, .08); for (let q = 0; q < 4; q++) yard('fence', 15.4 + q * 2.42, 47 - q * .1, -.04);
    for (const l of this.lamps) this.phys.add(l);
  }
  house(i, j, w, d, l, face, mat, stories, flat) { // corner cell, size in cells, ground level, door side, wall material
    const B = this.building, R = this.R, o = { instant: true, silent: true }, tint = pick2(R, [0xffffff, 0xf2e6d6, 0xe3dccf]), W = { ...o, tint };
    for (let s = 0; s < stories; s++) {
      const L = l + s; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (!(s && a === 0 && b === d - 1)) B.place({ kind: 'floor', i: i + a, j: j + b, l: L }, 'timber', null, o);
      const ed = (side, k, len) => !s && side === face && k === (len / 2 | 0) ? 'door' : !s && side === (face + 2) % 4 && k === 0 ? 'door' : R() < .62 ? 'window' : 'solid';
      for (let a = 0; a < w; a++) { B.place({ kind: 'wall', ax: 'z', i: i + a, j: j + d, l: L }, mat, null, { ...W, edit: ed(0, a, w) }); B.place({ kind: 'wall', ax: 'z', i: i + a, j, l: L, flip: true }, mat, null, { ...W, edit: ed(2, a, w) }); }
      for (let b = 0; b < d; b++) { B.place({ kind: 'wall', ax: 'x', i: i + w, j: j + b, l: L, flip: true }, mat, null, { ...W, edit: ed(1, b, d) }); B.place({ kind: 'wall', ax: 'x', i, j: j + b, l: L }, mat, null, { ...W, edit: ed(3, b, d) }); }
      if (s < stories - 1) B.place({ kind: 'ramp', i, j: j + d - 1, l: L, dir: 3 }, 'timber', null, o);
      const y = L * LH + .1, x0 = i * CELL, z0 = j * CELL; if (R() < .9) this.chest(x0 + w * 4 - 1.3, z0 + 1.2 + R() * 1.2, -Math.PI / 2, y);
      this.prop(pick2(R, ['crateA', 'crateB', 'tub']), x0 + w * 4 - 1, z0 + d * 4 - 1.1, R() * 6, 1.15, y); if (R() < .6) this.prop('barrel', x0 + 5.2, z0 + .8, R() * 6, 1, y);
      if (face === 0) { this.prop('table', x0 + .85, z0 + 3.1, Math.PI / 2, 1, y); this.prop('stool', x0 + 1.6, z0 + 3.3, .3, 1, y); this.prop('shelf', x0 + w * 4 - .34, z0 + 4, -Math.PI / 2, 1, y); } else { this.prop('table', x0 + 3.1, z0 + .8, 0, 1, y); this.prop('stool', x0 + 3, z0 + 1.55, .4, 1, y); this.prop('shelf', x0 + w * 4 - 2.8, z0 + d * 4 - .34, Math.PI, 1, y); }
      for (let k = 0; k < 2; k++) this.spots.push([x0 + 1.4 + R() * (w * 4 - 2.8), y, z0 + 1.4 + R() * (d * 4 - 2.8)]);
    }
    const T0 = l + stories;
    if (flat) { for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) B.place({ kind: 'floor', i: i + a, j: j + b, l: T0 }, 'timber', null, o); B.place({ kind: 'roof', i: i + 1, j: j + 1, l: T0 }, 'tile', null, o); this.chest((i + .6) * 4, (j + .6) * 4, .7, T0 * LH + .1); B.place({ kind: 'ramp', i: i + w, j: j + 1, l: l, dir: 3 }, 'timber', null, o); B.place({ kind: 'floor', i: i + w, j, l: l + 1 }, 'timber', null, o); this.adorn(i, j, w, d, l, mat, stories, ''); return; }
    if (w === 2 && d === 3) { for (let b = 0; b < d; b++) { for (const a of [0, 1]) B.place({ kind: 'floor', i: i + a, j: j + b, l: T0 }, 'timber', null, o); B.place({ kind: 'ramp', i, j: j + b, l: T0, dir: 0 }, 'tile', null, o); B.place({ kind: 'ramp', i: i + 1, j: j + b, l: T0, dir: 2 }, 'tile', null, o); } for (const z of [j, j + d]) { B.place({ kind: 'wall', ax: 'z', i, j: z, l: T0 }, 'timber', null, { ...o, edit: 'gableL' }); B.place({ kind: 'wall', ax: 'z', i: i + 1, j: z, l: T0 }, 'timber', null, { ...o, edit: 'gableR' }); } }
    else if (d === 2) { for (let a = 0; a < w; a++) { B.place({ kind: 'floor', i: i + a, j, l: T0 }, 'timber', null, o); B.place({ kind: 'ramp', i: i + a, j, l: T0, dir: 1 }, 'tile', null, o); B.place({ kind: 'ramp', i: i + a, j: j + 1, l: T0, dir: 3 }, 'tile', null, o); } for (const x of [i, i + w]) { B.place({ kind: 'wall', ax: 'x', i: x, j, l: T0 }, 'timber', null, { ...o, edit: 'gableL' }); B.place({ kind: 'wall', ax: 'x', i: x, j: j + 1, l: T0 }, 'timber', null, { ...o, edit: 'gableR' }); } }
    else for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) B.place({ kind: 'roof', i: i + a, j: j + b, l: T0 }, 'tile', null, o);
    this.adorn(i, j, w, d, l, mat, stories, d === 2 ? 'x' : w === 2 ? 'z' : '');
  }
  adorn(i, j, w, d, l, mat, stories, ridge) { // foundations, corners, courses, roof edges and fittings for one house. ridge: the axis the roof runs along
    const B = this.building, D = this.dress, at = s => B.pieces.get(s), wall = (ax, a, b, y) => at(`${ax},${a},${b},${y}`), M = p => pieceMatrix(p, M4()), brick = mat === 'stone', T0 = l + stories, X = i * CELL, Z = j * CELL;
    const sides = []; for (let a = 0; a < w; a++) sides.push(['z', i + a, j + d], ['z', i + a, j]); for (let b = 0; b < d; b++) sides.push(['x', i + w, j + b], ['x', i, j + b]);
    for (const [ax, a, b] of sides) { const g = wall(ax, a, b, l); if (g) D.hang(g, 'plinth', M(g), g.edit === 'door' ? [1] : []); if (brick) for (let s = 0; s < stories; s++) { const p = wall(ax, a, b, l + s); const eave = ridge && s === stories - 1 && (ridge === 'x') === (ax === 'z'); if (p) D.hang(p, 'course', M(p), eave ? [-.36] : []); if (p && !ridge && s === stories - 1) D.hang(p, 'cope', M(p)); }
      if (g?.edit === 'door') { const m = M(g).multiply(M4().makeTranslation(-1.0, 2.62, .07)); D.hang(g, 'bracket', m); } }
    if (mat !== 'alloy') for (const [cx, cz, ry, ax, a, b] of [[X + w * CELL, Z + d * CELL, 0, 'z', i + w - 1, j + d], [X + w * CELL, Z, Math.PI / 2, 'z', i + w - 1, j], [X, Z, Math.PI, 'z', i, j], [X, Z + d * CELL, -Math.PI / 2, 'z', i, j + d]]) for (let s = 0; s < stories; s++) D.hang(wall(ax, a, b, l + s), brick ? 'quoin' : 'post', mtx(cx, (l + s) * LH, cz, ry), ridge && s === stories - 1 ? [1] : []);
    if (!ridge) { const r = at(`r,${i + 1},${j + 1},${T0}`); if (r) D.hang(r, 'vane', mtx((i + 1.5) * CELL, (T0 + 1) * LH - .05, (j + 1.5) * CELL)); return; }
    const long = ridge === 'x', ends = long ? [['x', i, j, 'gableL'], ['x', i, j + 1, 'gableR'], ['x', i + w, j, 'gableL'], ['x', i + w, j + 1, 'gableR']] : [['z', i, j, 'gableL'], ['z', i + 1, j, 'gableR'], ['z', i, j + d, 'gableL'], ['z', i + 1, j + d, 'gableR']];
    for (const [ax, a, b] of ends) { const p = wall(ax, a, b, T0); if (!p) continue; const m = M(p), far = long ? a > i : b > j, e = m.elements, out = (long ? e[8] : e[10]) * (far ? 1 : -1) > 0 ? 1 : -1; D.hang(p, 'verge', m, [p.edit === 'gableL' ? 1 : -1, out]); }
    for (const [ax, a, b] of long ? [['z', i + w - 1, j + d], ['z', i, j]] : [['x', i + w, j + d - 1], ['x', i, j]]) for (let s = 0; s < stories; s++) { const p = wall(ax, a, b, l + s); if (p) D.hang(p, 'pipe', M(p), s === stories - 1 ? [1] : []); }
    const c = at(long ? `r,${i + w - 1},${j},${T0}` : `r,${i},${j},${T0}`); // the stack comes up just behind the ridge
    if (c && mat !== 'alloy') { const x = long ? X + w * CELL - 1.1 : X + CELL - .75, z = long ? Z + CELL - .75 : Z + 1.1, y = T0 * LH + 2.35; D.hang(c, 'chimney', mtx(x, y, z, long ? 0 : Math.PI / 2)); c.cols.push(this.phys.box(x, y + .3, z, long ? .46 : .34, 1.25, long ? .34 : .46, null, c)); }
  }
  stacks() { const R = this.R; for (let i = 0; i < 26; i++) { const a = R() * 6.3, r = 4 + R() * 10, x = 44 + Math.cos(a) * r, z = 6 + Math.sin(a) * r * .8; if (this.props.some(o => Math.hypot(o.x - x, o.z - z) < 1.5) || (x > 35 && x < 49 && z < 1)) continue; this.prop(pick2(R, ['barrel', 'barrel', 'crateA', 'crateB', 'tyre', 'tank', 'generator', 'tub']), x, z, R() * 6.3, 1 + R() * .5); }
    const B = this.building, o = { instant: true, silent: true }; for (const [i, j, k] of [[11, 2, 3], [9, 3, 2]]) for (let a = 0; a < k; a++) { B.place({ kind: 'wall', ax: 'z', i: i + a, j, l: 1 }, 'alloy', null, { ...o, edit: a === 1 ? 'window' : 'solid' }); } B.place({ kind: 'floor', i: 11, j: 2, l: 2 }, 'alloy', null, o); B.place({ kind: 'floor', i: 12, j: 2, l: 2 }, 'alloy', null, o); B.place({ kind: 'ramp', i: 10, j: 2, l: 1, dir: 0 }, 'alloy', null, o); this.chest(50, 10.4, 1.4, 6.1); this.chest(39, 9, 2); }
  farm() { const R = this.R; for (let a = 0; a < 6; a++) this.prop(pick2(R, ['crateB', 'crateA', 'tub', 'barrel']), -50 + a * 2.4 + R(), 12 + R() * 2, R() * 6, 1.1); this.chest(-46, -6, 1); this.chest(-52, 6, 2); }
  openLid(c) { // the lid swings up on its back edge and stays open
    this.pools.chest_lid.remove(c.q); const g = c.lid = new T.Group(), h = new T.Group(), m = meshOf(this.A.parts.chest_lid, 1.05); g.position.set(c.x, c.y, c.z); g.rotation.y = c.ry; h.position.set(0, .40, -.24); m.position.set(0, -.40, .24); h.add(m); g.add(h); this.scene.add(g); (this.lids ||= []).push({ h, t: 0 });
  }
  chest(x, z, ry = 0, y = height(x, z)) { const p = this.pool('chest', 40).add(mtx(x, y, z, ry, 1.05)), q = this.pool('chest_lid', 40).add(mtx(x, y, z, ry, 1.05)), c = Math.cos(ry), n = Math.sin(ry), o = { chest: true, x, y, z, ry, p, q, open: false }; o.col = this.phys.box(x, y + .24, z, .62, .24, .27, [[c, 0, -n], [0, 1, 0], [n, 0, c]], o); this.chests.push(o); return o; }
  landmarks() { // permanent scenery: the lamp mast on Lantern Rise and the pier at Tidewick
    this.lamps = []; const metal = this.A.mats.alloy, wood = this.A.mats.timber, g = [];
    const b = (...a) => boxUV(rawBox(...a), .5); const x = -12, z = -38, y = height(x, z);
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const m = b(.14, 13, .14, 0, 0, 0, 0xffffff); m.rotateZ(a * .055).rotateX(-c * .055).translate(a * .75, 6.5, c * .75); g.push(m); }
    for (let k = 1; k < 7; k++) { const w = 2.2 - k * .24, yy = k * 2 - .3; g.push(b(w, .08, .08, 0, yy, w / 2, 0xffffff), b(w, .08, .08, 0, yy, -w / 2, 0xffffff), b(.08, .08, w, w / 2, yy, 0, 0xffffff), b(.08, .08, w, -w / 2, yy, 0, 0xffffff)); }
    g.push(b(1.6, .12, 1.6, 0, 13, 0, 0xffffff)); const mast = new T.Mesh(merge(g), metal); mast.position.set(x, y, z); mast.castShadow = mast.receiveShadow = true; this.scene.add(mast);
    this.beacon = new T.Mesh(new T.SphereGeometry(.42, 20, 14), new T.MeshBasicMaterial({ color: new T.Color(9, 5.2, 2) })); this.beacon.position.set(x, y + 13.6, z); this.scene.add(this.beacon);
    for (const [a, c] of [[-.75, -.75], [.75, -.75], [.75, .75], [-.75, .75]]) this.phys.cyl(x + a, z + c, y - 1, y + 13, .12, { fixed: true }); this.phys.box(x, y + 13, z, .8, .08, .8, null, { fixed: true });
    const q = []; for (let k = 0; k < 44; k++) q.push(b(2.6, .07, .3, 0, 0, k * .36, k % 3 ? 0xffffff : 0xcfc4b6)); for (let k = 0; k < 6; k++) for (const s of [-1.2, 1.2]) q.push(b(.2, 4, .2, s, -1.6, k * 3.1, 0xb9a893));
    const pier = new T.Mesh(merge(q), wood); pier.position.set(3, .15, 56); pier.castShadow = pier.receiveShadow = true; this.scene.add(pier); this.phys.box(3, .12, 56 + 7.8, 1.3, .08, 8, null, { fixed: true });
  }
  ventMeshes() { for (const v of this.vents) { const g = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; g.push({ a }); this.pool('rockB', 160).add(mtx(v.x + Math.cos(a) * 1.35, v.y - .1, v.z + Math.sin(a) * 1.35, a * 3, 1.1), 0x8a8078); } const m = new T.Mesh(new T.CircleGeometry(1.15, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.6, .42, .1), transparent: true, opacity: .85 })); m.position.set(v.x, v.y + .05, v.z); this.scene.add(m); v.mesh = m; } }
  cull(cam, focus, zoom) { // only draw what can be seen
    cam.updateMatrixWorld(); const F = this.fr ||= new T.Frustum(); F.setFromProjectionMatrix((this.pm ||= new T.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const k in this.pools) this.pools[k].cull(F, cam.position, focus, Math.min(3, zoom), this.reach);
    this.field.center.copy(cam.position);
    for (const g of this.grass) { const d = Math.max(0, Math.hypot(g.cx - cam.position.x, g.cz - cam.position.z) - 8); g.count = g.full * Math.min(1, this.density / 1.7) * (d < 14 ? 1 : Math.max(.45, 1 - (d - 14) / 45)) | 0; g.visible = d < 60 && g.count > 0; }
  }
  update(dt, t) {
    if (this.lids) for (const l of this.lids) if (l.t < 1) { l.t = Math.min(1, l.t + dt * 2.2); const k = 1 - Math.pow(1 - l.t, 3); l.h.rotation.x = -k * 1.95; }
    this.time.value = t; this.terrain.water.uniforms.t.value = t;
    for (const v of this.vents) v.mesh.material.opacity = .6 + .3 * Math.sin(t * 2.3 + v.x);
    this.beacon.material.color.setRGB(9, 5.2, 2).multiplyScalar(.55 + .45 * Math.sin(t * 1.4));
    for (const o of this.props) {
      if (o.fall !== undefined && o.inst.i >= 0) { o.fall += dt * (.4 + o.fall * 2.4); if (o.fall > 1.5) { this.pools[o.k].remove(o.inst); this.onFell?.(o); } else { const m = new T.Matrix4().makeRotationAxis(new T.Vector3(Math.cos(o.fallDir), 0, Math.sin(o.fallDir)), o.fall); m.setPosition(o.x, o.y, o.z); this.pools[o.k].set(o.inst, m.multiply(mtx(0, 0, 0, o.ry, o.s))); } }
      else if (o.shake > 0 && !o.dead) { o.shake = Math.max(0, o.shake - dt * 4); const w = Math.sin(o.shake * 26) * o.shake * .03; this.pools[o.k].set(o.inst, mtx(o.x, o.y - .04, o.z, o.ry, o.s, w + (o.tilt || 0), w * .6)); }
    }
  }
}
const pick2 = (R, a) => a[R() * a.length | 0];
