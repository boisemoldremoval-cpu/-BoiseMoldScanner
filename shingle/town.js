// The 3D town: lays out the streets, moves people and cars, and answers taps. Buildings, trees and vehicles come from build.js.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneRig } from './vendor/SkeletonUtils.js';
import { bytes } from './assets.js';
import { Kit, makeMaterials, signMaterial, skyLight, house, shop, civic, office, tree, lamp, fence, hydrant, vehicle as buildVehicle, PROPS, rng } from './build.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), rand = rng(7);
const U = .25, CHAR = .27, P = 9, ROADS = [-P, 0, P], LANE = .3, CURB = .74; // U: map units per metre; people are drawn a touch large so they read on a phone
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Landmarks sit on the north side of a street so their fronts face the camera.
export const SPOTS = { state: { x: -6.1, z: -2.7 }, bank: { x: -2.9, z: -2.7 }, hq: { x: 2.9, z: -2.7 }, insure: { x: 6.1, z: -2.7 }, ads: { x: -6.1, z: 6.3 }, supply: { x: -2.9, z: 6.3 } };
const SHOPS = { bank: k => shop(k, { s: 1, mat: 'stucco', col: '#d9cdb6', trim: '#2c3a36' }), insure: k => shop(k, { s: 2, mat: 'brick2', col: '#fff3e6', awn: '#2a4a74' }), ads: k => shop(k, { s: 3, mat: 'brick', col: '#fff', awn: '#a8322a' }), supply: k => shop(k, { s: 4, n: 1, w: 10.5, d: 8, mat: 'stucco', col: '#c9c4b6', trim: '#4a4f54' }), state: civic };
// Your place grows: a house with a garage, a bigger house, a small shop, then a two-story building.
const HQ = [k => house(k, 0), k => house(k, 1), k => shop(k, { n: 1, w: 9.5, d: 7, mat: 'brick', bays: 3, awn: '#3d5a49' }), k => shop(k, { n: 3, w: 11, d: 8, mat: 'brick2', bays: 4, col: '#fff3e6', cap: '#ece6d8' })];
export const HOUSES = []; { const add = (x, z, r) => HOUSES.push({ x, z, r }), B = Math.PI, a = P - 2.7, b = 2.7;
  add(2.9, a, 0); add(6.1, a, 0); add(-6.1, b, B); add(-2.9, b, B); add(11.7, b, B); add(6.1, b, B);
  for (const x of [-6.1, -2.9, 2.9, 6.1]) add(x, b - P, B); for (const x of [-6.1, -2.9, 2.9, 6.1]) add(x, -P - b, 0); for (const x of [-6.1, -2.9, 2.9, 6.1]) add(x, P + b, B); }

export async function createTown(canvas, { hero, car, name, hue, onProgress, onTap }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.22;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .5, 120);
  const sky = new THREE.Color('#a9dcec'); scene.background = sky; scene.fog = new THREE.Fog(sky, 34, 62);
  const hemi = new THREE.HemisphereLight('#dcebfa', '#8d8f74', .55), sun = new THREE.DirectionalLight('#fff0d2', 3); scene.environment = skyLight(R); scene.environmentIntensity = .95;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);

  // ---- people: scanned-style figures that share one set of recorded movements ----
  const M = makeMaterials(Math.min(8, R.capabilities.getMaxAnisotropy())); M.sign = signMaterial();
  const cache = {}, loader = new GLTFLoader(), CAST = ['female-a', 'female-d', 'male-b', 'male-e', 'female-e', 'worker', 'male-d'];
  const load = async id => cache[id] ??= await loader.parseAsync(bytes(`assets/people/${id}.glb`), '').then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material.envMapIntensity = .9; if (o.material.map) o.material.map.anisotropy = 4; } }); return g; });
  const clips = {}; { const mv = JSON.parse(new TextDecoder().decode(bytes('assets/people/moves.json'))), raw = Uint8Array.from(atob(mv.q), c => c.charCodeAt(0)).buffer;
    for (const [n, c] of Object.entries(mv.c)) { const T = k => Array.from({ length: k }, (_, i) => k > 1 ? i / (k - 1) * c.d : 0), tr = Object.entries(c.b).map(([b, [o, k]]) => new THREE.QuaternionKeyframeTrack(THREE.PropertyBinding.sanitizeNodeName(b) + '.quaternion', T(k), Float32Array.from(new Int16Array(raw, o, k * 4), x => x / 32767))); tr.push(new THREE.VectorKeyframeTrack('Bip01_Pelvis.position', T(c.p[1]), Float32Array.from(new Int16Array(raw, c.p[0], c.p[1] * 3), x => x / 100))); clips[n] = new THREE.AnimationClip(n, c.d, tr); } }
  { const list = [...new Set([hero, ...CAST])]; let got = 0; await Promise.all(list.map(k => load(k).then(() => onProgress?.(++got / (list.length + 2))))); }

  // ---- the town, built in metres and merged so phones draw it quickly ----
  const flat = (k, mat, x1, z1, x2, z2, y, col) => k.poly(mat, [V(x1, y, z2), V(x2, y, z2), V(x2, y, z1), V(x1, y, z1)], col);
  const g0 = new Kit(); flat(g0, 'grass', -280, -280, 280, 280, -.03, '#ffffff'); const ground = g0.group(M).children[0]; ground.material = M.grass; ground.castShadow = false; ground.scale.setScalar(U); scene.add(ground);
  const k = new Kit(), E = 72, p = P / U, HW = 4, SW = 5.4; // street half width and pavement edge
  for (const r of ROADS) { const c = r / U; flat(k, 'asphalt', -E, c - HW, E, c + HW, .02, '#ffffff'); for (const q of [-E, ...ROADS.map(v => v / U)].entries()) { const a = q[0] ? q[1] + HW : -E, b = q[0] === 3 ? E : (q[0] ? ROADS[q[0]] / U : -p) - HW; flat(k, 'asphalt', c - HW, a, c + HW, b, .02, '#ffffff');
      for (let t = a + 5; t < b - 4; t += 3.4) for (const s of [-.12, .12]) { flat(k, 'trim', c + s - .05, t, c + s + .05, t + 1.9, .035, '#d9a62e'); flat(k, 'trim', t, c + s - .05, t + 1.9, c + s + .05, .035, '#d9a62e'); }
      for (const s of [-1, 1]) { const i = c + s * HW, o = c + s * SW, lo = Math.min(i, o), hi = Math.max(i, o), A = q[0] ? a : a, B = b; // kerb and pavement beside each block
        k.box('walk', (lo + hi) / 2, 0, (A + B) / 2, hi - lo, .14, B - A, '#dedbd3'); k.box('walk', (A + B) / 2, 0, (lo + hi) / 2, B - A, .14, hi - lo, '#dedbd3'); k.box('trim', i, 0, (A + B) / 2, .16, .15, B - A, '#b9b6ae'); k.box('trim', (A + B) / 2, 0, i, B - A, .15, .16, '#b9b6ae');
        if (A > -E) for (let z = 0; z < 7; z++) { flat(k, 'trim', c - HW + .5 + z * 1.05, A + .4, c - HW + 1.05 + z * 1.05, A + 2.2, .036, '#e4e4e0'); flat(k, 'trim', A + .4, c - HW + .5 + z * 1.05, A + 2.2, c - HW + 1.05 + z * 1.05, .036, '#e4e4e0'); } if (B < E) for (let z = 0; z < 7; z++) { flat(k, 'trim', c - HW + .5 + z * 1.05, B - 2.2, c - HW + 1.05 + z * 1.05, B - .4, .036, '#e4e4e0'); flat(k, 'trim', B - 2.2, c - HW + .5 + z * 1.05, B - .4, c - HW + 1.05 + z * 1.05, .036, '#e4e4e0'); } } } }
  const on = (x, z, r, fn) => k.at(x / U, 0, z / U, r, fn); const plaza = (x, z, w) => flat(k, 'walk', (x - w / 2) / U, (z - .9) / U, (x + w / 2) / U, (z + 1.36) / U, .05, '#d6d2c9'); plaza(-4.5, -2.7, 6.2); plaza(-4.5, 6.3, 6.2); plaza(6.1, -2.7, 3);
  for (const [n, f] of Object.entries(SHOPS)) on(SPOTS[n].x, SPOTS[n].z, 0, () => f(k)); HOUSES.forEach((h, i) => on(h.x, h.z, h.r, () => house(k, i)));
  // back gardens, street trees, lamps
  const grow = (x, z, h, mat) => tree(k, x / U, z / U, h, rand() * 1e5 | 0, mat); for (const b of [-P / 2, P / 2, P * 1.5 + .1, -P * 1.5 - .1]) for (const s of [-1, 1]) { fence(k, s > 0 ? 5.6 : -31, s > 0 ? 31 : -5.6, b / U); for (const x of [1.5, 4.5, 7.5]) grow(s * (x + rand() * .5 - .2), b + (rand() - .5) * .7, 5.5 + rand() * 2.6); }
  for (const r of ROADS) for (const s of [-1, 1]) for (const x of [-10.6, -7.45, -4.5, 4.5, 7.45, 10.6]) { if (r === 0 && x === 4.5) continue; if (Math.abs(x) > 5 || rand() > .3) grow(x + (rand() - .5) * .12, r + s * 1.52, 4.6 + rand() * 1.8); } for (const x of [-4.4, 4.4]) for (const r of ROADS) { lamp(k, (x + .5) / U, (r - 1.18) / U, 0); lamp(k, (x - .5) / U, (r + 1.18) / U, Math.PI); } for (const [x, z] of [[1.25, 1.2], [-7.6, 7.85], [7.6, -7.8]]) hydrant(k, x / U, z / U);
  // the pocket park across from your place
  on(2.9, 2.75, 0, () => { flat(k, 'walk', -5.6, -.8, 5.6, .8, .03, '#d9d2c2'); flat(k, 'walk', -.8, -5.2, .8, 6, .031, '#d9d2c2'); for (const [x, z, h] of [[-4.3, 1, 5.6], [4.4, 1.8, 6.4], [-3, 5, 7], [3, 5.2, 6]]) tree(k, x, z, h, h * 90 | 0); for (const s of [-1, 1]) { const z = s * 1.6; for (let i = 0; i < 3; i++) { k.box('trim', s * 2.6, .45, z - .16 + i * .16, 1.8, .04, .13, '#9a7148'); k.box('trim', s * 2.6, .62 + i * .15, z + s * .3, 1.8, .12, .04, '#9a7148'); } for (const x of [-.75, .75]) k.box('trim', s * 2.6 + x, 0, z, .07, .47, .5, '#2c2f33'); } });
  // the edge of the neighborhood
  [[4, 'brick', '#fff'], [6, 'stucco', '#c9cfd2'], [3, 'brick2', '#fff0e0'], [5, 'brick', '#e8d8cc'], [7, 'stucco', '#d8ccb8'], [4, 'brick2', '#fff']].forEach(([n, m, c], i) => on(-14 + i * 5.6, -16.6 - (i % 2) * 1.4, 0, () => office(k, 13 + i % 3, 11, n, m, c)));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = [-11.7, -6.3, -2.7, 2.7, 6.3, 11.7][i]; if (s > 0 && i === 3) continue; on(s * 11.7, z, z % 9 < 0 === (i % 2 === 0) ? 0 : Math.PI, () => 0); on(s * 11.7, z, [0, Math.PI, 0, Math.PI, 0, Math.PI][i], () => house(k, 20 + i + (s > 0 ? 7 : 0))); }
  for (let i = 0; i < 34; i++) grow(-17 + i * 1.03, 14.4 + rand() * 4, 6 + rand() * 3, i % 3 ? 'leaf' : 'ever'); for (const s of [-1, 1]) for (let i = 0; i < 14; i++) grow(s * (14.6 + rand() * 3), -14 + i * 2.1, 6 + rand() * 3, i % 3 ? 'leaf' : 'ever');
  { const st = k.group(M); st.scale.setScalar(U); for (const m of st.children) if (m.name === 'asphalt') m.castShadow = false; scene.add(st); } onProgress?.(.95);

  // ---- your shop and its sign ----
  const hq = new THREE.Group(); hq.position.set(SPOTS.hq.x, 0, SPOTS.hq.z); scene.add(hq); let hqLevel = -1;
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 224; const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4;
  const signG = new THREE.Group(); { const wood = new THREE.MeshStandardMaterial({ color: '#3b342e', roughness: .6 }), face = new THREE.MeshStandardMaterial({ map: st, roughness: .55 }), P = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = true; return m; };
    signG.add(P(.07, 1.5, .07, -.72, .75, 0), P(1.5, .07, .07, 0, 1.46, 0)); const b = new THREE.Group(); b.position.set(.08, 1.42, 0); const pl = new THREE.Mesh(new THREE.BoxGeometry(1.28, .56, .06), [wood, wood, wood, wood, face, face]); pl.position.y = -.4; pl.castShadow = true; b.add(P(.02, .13, .02, -.45, -.06, 0), P(.02, .13, .02, .45, -.06, 0), pl); signG.add(b); signG.userData.b = b; }
  signG.position.set(SPOTS.hq.x + .75, 0, SPOTS.hq.z + 1.42); signG.scale.setScalar(.62); scene.add(signG);
  const logo = new THREE.MeshStandardMaterial({ map: st, roughness: .5 });
  async function setSign(text) { await document.fonts?.load?.('60px "Lilita One"').catch(() => {}); const c = sc.getContext('2d'); c.fillStyle = hue; c.fillRect(0, 0, 512, 224); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(15, 15, 482, 194); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = text.split(' '); let lines = [text]; if (text.length > 11 && w.length > 1) { let k = 1, best = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < best) best = d, k = i; } lines = [w.slice(0, k).join(' '), w.slice(k).join(' ')]; }
    let f = 96; do { f -= 4; c.font = `${f}px "Lilita One", sans-serif`; } while (f > 24 && (Math.max(...lines.map(l => c.measureText(l).width)) > 440 || f * lines.length > 165)); lines.forEach((l, i) => c.fillText(l, 256, 116 + (i - (lines.length - 1) / 2) * f * 1.05)); st.needsUpdate = true; }
  setSign(name);
  function setLevel(n) { if (n === hqLevel) return false; const up = hqLevel >= 0 && n > hqLevel; hqLevel = n; hq.clear(); const b = new Kit(); HQ[n](b); const o = b.group(M); o.scale.setScalar(U); hq.add(o); if (n > 1) { const f = n > 2 ? 4 : 3.5, m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.49), logo); m.position.set(0, n > 2 ? 3.1 : 3.62, f + .27).multiplyScalar(U); m.scale.setScalar(U * (n > 2 ? .95 : .82)); hq.add(m); } signG.visible = n < 2; if (up) { hq.scale.set(1.15, .3, 1.15); hq.userData.pop = 0; burst(hq.position.clone().setY(1.5), 40); } return up; }

  // ---- walking around ----
  const people = [];
  function person(id, x, z, s = CHAR) { const o = new THREE.Group(), fem = /^(female|chef)/.test(id); o.add(cloneRig(cache[id].scene)); o.scale.setScalar(s); o.position.set(x, .02, z); scene.add(o); const mix = new THREE.AnimationMixer(o), p = { o, mix, cur: null, play(n, fade = .25) { if (p.name === n) return; const a = mix.clipAction(fem && clips[n + '-f'] || clips[n] || clips.idle); a.reset().setEffectiveWeight(1).fadeIn(fade).play(); p.cur?.fadeOut(fade); p.cur = a; p.name = n; } }; p.play('idle'); people.push(p); return p; }
  let me = person(hero, SPOTS.hq.x + .1, SPOTS.hq.z + 1.55, CHAR * 1.06);
  const walkers = [['female-a', 'x', -1.18], ['male-b', 'x', 1.18], ['female-d', 'x', P - 1.18], ['worker', 'x', P + 1.18], ['male-e', 'z', -1.18], ['female-e', 'z', 1.18], ['male-d', 'z', P - 1.18]].map(([id, ax, off], i) => { const p = person(id, 0, 0, CHAR * .95); p.ax = ax; p.off = off; p.t = -9 + i * 2.7; p.v = (.3 + rand() * .05) * (i % 2 ? 1 : -1); p.play('walk'); return p; });

  // ---- vehicles ----
  const vehicle = (key, opt) => { const v = buildVehicle(key, M, opt); v.o.scale.setScalar(U); scene.add(v.o); return v; };
  let mine = vehicle(car, { logo }); const access = (x, z) => V(x, .005, ROADS.reduce((a, r) => Math.abs(r - z) < Math.abs(a - z) ? r : a, 99) + (Math.round(z / P) * P > z ? -CURB : CURB));
  let at = access(SPOTS.hq.x - .9, 0); mine.o.position.copy(at); mine.o.rotation.y = Math.PI / 2;
  const traffic = [['sedan', 'x', P, 1, 2], ['taxi', 'z', -P, -1, 9], ['suv', 'z', P, 1, -5], ['garbage-truck', 'x', -P, -1, -9]].map(([k, ax, r, d, t]) => Object.assign(vehicle(k), { ax, r, d, t, v: 1.3 + rand() * .7 }));

  async function setOwner(o) { hue = o.hue; await load(o.hero); scene.remove(me.o, mine.o); people.splice(people.indexOf(me), 1); me = person(o.hero, SPOTS.hq.x + .1, SPOTS.hq.z + 1.55, CHAR * 1.06); me.o.rotation.y = .4; mine = vehicle(o.car, { logo }); at = access(SPOTS.hq.x - .9, 0); mine.o.position.copy(at); mine.o.rotation.y = Math.PI / 2; setSign(o.name); }

  // ---- coins and dust ----
  const N = 90, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .05, .012, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8b23a', metalness: .9, roughness: .3, emissive: '#5a3a00' }), N), bits = Array.from({ length: N }, () => ({ l: 0, p: V(0, -9, 0), v: V(0, 0, 0) })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(); coins.frustumCulled = false; scene.add(coins);
  function burst(p, n = 18) { let k = 0; for (const b of bits) { if (b.l > 0) continue; b.l = 1.1 + Math.random() * .5; b.p.copy(p); b.v.set((Math.random() - .5) * 2.4, 2.4 + Math.random() * 2, (Math.random() - .5) * 2.4); if (++k >= n) break; } }
  const props = new THREE.Group(); scene.add(props);

  // ---- camera ----
  const view = { t: V(.4, 0, .6), want: V(.4, 0, .6), d: 21, wantD: 21, az: .42, wantAz: .42, el: .66, shift: 0, wantShift: 0, side: 0, wantSide: 0, follow: null }; let W = 1, H = 1, low = 0;
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, [W * H > 9e5 ? 1.5 : 2, 1.25, 1][low])); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 34 : 24; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  function focus(x, z, d = 13, follow = null) { view.wantAz = HOUSES.some(h => h.r && h.x === x && h.z === z) ? .42 + Math.PI : .42; view.want.set(x, .5, z); view.wantD = d; view.follow = follow; }
  const setSheet = (bottom, side) => { view.wantShift = bottom; view.wantSide = side; };

  // ---- driving along the street grid ----
  function route(a, b) { const pts = [a.clone()]; const az = Math.round(a.z / P) * P, bz = Math.round(b.z / P) * P; if (az !== bz) { const cx = ROADS.reduce((m, r) => Math.abs(r - a.x) + Math.abs(r - b.x) < Math.abs(m - a.x) + Math.abs(m - b.x) ? r : m, -P); const side = bz > az ? -LANE : LANE; pts.push(V(cx + side, .005, a.z), V(cx + side, .005, b.z)); } pts.push(b.clone()); return pts.filter((p, i) => !i || p.distanceTo(pts[i - 1]) > .01); }
  let trip = null, skip = false;
  function drive(to) { return new Promise(res => { const pts = route(at, to); let len = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]); if (len < .3) { at = to.clone(); return res(); } me.o.visible = false; trip = { pts, len, d: 0, T: still ? .05 : Math.min(2.6, .9 + len * .13), t: 0, res }; view.follow = mine.o; view.wantD = 10; view.wantAz = .42; }); }
  const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
  function stand(x, z, face, anim = 'idle') { me.o.visible = true; me.o.position.set(x, .03, z); me.o.rotation.y = face; me.play(anim); }
  async function goPlace(k) { const p = SPOTS[k]; await drive(access(p.x - .7, p.z)); stand(p.x + .25, p.z + 1.5, .4); focus(p.x + .1, p.z + .9, 8); me.play('wave'); await wait(420); setTimeout(() => me.name === 'wave' && me.play('idle'), 1900); }
  async function goHouse(i) { const h = HOUSES[i], f = h.r ? -1 : 1; await drive(access(h.x - f * .9, h.z)); stand(h.x + f * .1, h.z + f * 1.42, .4 + h.r); focus(h.x, h.z, 7.2); view.want.z += f * .75; await wait(120); }
  function work(i, on, anim = 'attack-melee-right') { props.clear(); if (!on) { me.play('idle'); return; } const h = HOUSES[i], f = h.r ? -1 : 1, k = new Kit(); me.play(anim); me.o.rotation.y = 1.1 + h.r; const W = Math.PI / 2;
    for (const [n, x, z, r] of [['cone', -2.6, 6.6, 0], ['cone', 3.4, 6.7, 0], ['crate', 2.4, 5.3, .4], ['tools', 1.5, 5.1, -.5], ['horse', -1.4, 5.4, .25]]) k.at(x, .02, z, r, () => PROPS[n](k)); const g = k.group(M); g.scale.setScalar(U); g.position.set(h.x, .005, h.z); g.rotation.y = h.r; const l = new Kit(); PROPS.ladder(l); const L = l.group(M); L.position.set(-1.6, .06, 6.2); L.rotation.set(-Math.PI / 2, 0, 1.45); g.add(L); props.add(g); }
  let guest = null, guestId = 0;
  function park() { at = access(SPOTS.hq.x - .9, 0); mine.o.position.copy(at); mine.o.rotation.y = Math.PI / 2; props.clear(); stand(SPOTS.hq.x + .1, SPOTS.hq.z + 1.55, .4); }
  async function visitor(id) { leave(); const n = ++guestId; park(); focus(SPOTS.hq.x + .4, SPOTS.hq.z + 1.3, 5.4); await load(id); if (n !== guestId) return; const g = person(id, SPOTS.hq.x + 2.6, SPOTS.hq.z + 1.55, CHAR * 1.06); g.play('walk'); g.o.rotation.y = -Math.PI / 2; g.walkTo = SPOTS.hq.x + .62; guest = g; me.o.rotation.y = 1.1; }
  function leave() { guestId++; if (guest) { scene.remove(guest.o); people.splice(people.indexOf(guest), 1); guest = null; } }
  const react = good => guest?.play(good ? 'emote-yes' : 'emote-no');
  function cheer(good = true) { me.play(good ? 'jump' : 'emote-no'); setTimeout(() => me.play(good ? 'emote-yes' : 'idle'), 700); setTimeout(() => me.play('idle'), 1900); if (good) burst(me.o.position.clone().setY(.9), 24); }

  // ---- seasons ----
  // grass, sky haze, sunlight, sun strength, leaves
  const S = [['#dfe3e2', '#c3d0da', '#fff0e0', 2.3, '#a39a86'], ['#c9cfc4', '#c3d2de', '#fff0e0', 2.5, '#a39a86'], ['#93a566', '#bdd3e2', '#fff1dc', 2.8, '#b9c48a'], ['#86a552', '#b7d2e6', '#fff1dc', 3, '#d3dd9a'], ['#7f9f4a', '#b2d0e6', '#fff1da', 3.1, '#ffffff'], ['#7d9a49', '#aecde6', '#ffefd2', 3.2, '#ffffff'], ['#8b9a4c', '#aecde6', '#ffeccb', 3.3, '#fbf8e0'], ['#9b9a54', '#b8d0e0', '#ffeac6', 3.2, '#f6efc8'], ['#a29a58', '#c2d1da', '#ffe4ba', 3.1, '#ffdc8c'], ['#a59660', '#c8cfd4', '#ffdcae', 3, '#ff9f4a'], ['#a3966c', '#c4ccd4', '#ffe2c0', 2.7, '#c98d5a'], ['#dadfde', '#c0ced9', '#ffeedd', 2.3, '#a39a86']];
  const gc = M.grass.color, lc = M.leaf.color, tg = { g: gc.clone(), s: sky.clone(), l: sun.color.clone(), i: 3, f: lc.clone(), r: M.roof.color.clone() };
  const setMonth = m => { tg.g.set(S[m][0]); tg.s.set(S[m][1]); tg.l.set(S[m][2]); tg.i = S[m][3]; tg.f.set(S[m][4]); const w = m < 2 || m === 11 ? 1 : 0; if (w) tg.g.multiplyScalar(m === 1 ? 1.35 : 1.9); tg.r.setScalar(w ? m === 1 ? 1.6 : 2.6 : 1); }; const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? rand() * 9 : (rand() - .5) * 26), 3)), new THREE.PointsMaterial({ color: '#fff', size: .05, transparent: true, opacity: .9 })); snow.visible = false; scene.add(snow);
  const season = m => { setMonth(m); snow.visible = !still && (m < 2 || m === 11); };

  // ---- taps, drags and pinches ----
  const pts = new Map(); let moved = 0, pin = 0;
  const px = () => view.d * 2 * Math.tan(cam.fov * Math.PI / 360) / H;
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); moved = 0; skip = true; });
  canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const o = [...pts].find(([k]) => k !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (pin) view.wantD = Math.max(4.5, Math.min(48, view.wantD * pin / d)); pin = d; }
    else if (moved > 6 && !trip) { const k = px() * 1.1, c = Math.cos(view.az), s = Math.sin(view.az), fy = dy / Math.sin(view.el); view.follow = null; view.want.x = Math.max(-9, Math.min(9, view.want.x - (dx * c + fy * s) * k)); view.want.z = Math.max(-12, Math.min(13, view.want.z - (-dx * s + fy * c) * k)); view.t.copy(view.want); }
    p[0] = e.clientX; p[1] = e.clientY; });
  const up = e => { if (pts.delete(e.pointerId) && moved < 8 && e.type === 'pointerup') tap(e); pin = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); view.wantD = Math.max(4.5, Math.min(48, view.wantD * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), -.7);
  function tap(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), cam); const p = ray.ray.intersectPlane(plane, V(0, 0, 0)); if (!p) return; let best = null, bd = 1.6; for (const [k, s] of Object.entries(SPOTS)) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) bd = d, best = ['place', k]; } HOUSES.forEach((h, i) => { const d = Math.hypot(p.x - h.x, p.z - h.z); if (d < bd) bd = d, best = ['house', i]; }); if (best) onTap(...best); }
  const v3 = V(0, 0, 0); const project = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; };

  // ---- frame ----
  let last = performance.now(), T = 0, tick = null, alive = true;
  function frame(now) { if (!alive) return; requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (trip) { const q = trip; q.t += dt * (skip && q.t > .15 ? 3 : 1); const k = Math.min(1, q.t / q.T), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, d = e * q.len; let r = d, i = 1; while (i < q.pts.length - 1 && r > q.pts[i].distanceTo(q.pts[i - 1])) r -= q.pts[i].distanceTo(q.pts[i - 1]), i++; const a = q.pts[i - 1], b = q.pts[i], seg = a.distanceTo(b) || 1; mine.o.position.lerpVectors(a, b, Math.min(1, r / seg)); const want = Math.atan2(b.x - a.x, b.z - a.z); let da = want - mine.o.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); mine.o.rotation.y += da * Math.min(1, dt * 14); mine.o.position.y = .005; mine.w.forEach(w => w.rotation.x += dt * 40);
      if (k >= 1) { at = q.pts.at(-1).clone(); mine.o.position.copy(at); mine.o.rotation.y = want; trip = null; view.follow = null; skip = false; q.res(); } }
    for (const c of traffic) { c.t += dt * c.v * c.d; if (Math.abs(c.t) > 18) c.t = -18 * c.d; c.ax === 'x' ? c.o.position.set(c.t, .005, c.r + c.d * LANE) : c.o.position.set(c.r - c.d * LANE, .005, c.t); c.o.rotation.y = c.ax === 'x' ? c.d * Math.PI / 2 : c.d > 0 ? 0 : Math.PI; c.w.forEach(w => w.rotation.x += dt * 16); }
    for (const p of walkers) { p.t += p.v * dt; if (Math.abs(p.t) > 11.5) p.v *= -1, p.t = Math.sign(p.t) * 11.5; p.ax === 'x' ? p.o.position.set(p.t, .03, p.off) : p.o.position.set(p.off, .03, p.t); p.o.rotation.y = p.ax === 'x' ? Math.sign(p.v) * Math.PI / 2 : p.v > 0 ? 0 : Math.PI; }
    if (guest?.walkTo != null) { guest.o.position.x -= dt * .55; if (guest.o.position.x <= guest.walkTo || still) { guest.o.position.x = guest.walkTo; guest.walkTo = null; guest.play('talk'); guest.o.rotation.y = -.75; } }
    for (const p of people) p.mix.update(dt);
    if (hq.userData.pop != null) { const k = hq.userData.pop += dt * 1.6, e = Math.min(1, 1 - Math.exp(-5 * k) * Math.cos(k * 14)); hq.scale.set(2 - Math.min(1.2, .85 + e * .15), .3 + .7 * e, 2 - Math.min(1.2, .85 + e * .15)); if (k > 1.6) { hq.scale.setScalar(1); hq.userData.pop = null; } }
    signG.userData.b.rotation.x = Math.sin(T * 1.7) * .09;
    bits.forEach((b, i) => { if (b.l > 0) { b.l -= dt; b.v.y -= 8 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .06 && b.v.y < 0) b.v.y *= -.45, b.p.y = .06; } const s = b.l > 0 ? Math.min(1, b.l * 3) : 0; M4.compose(b.p, Q.setFromEuler(EU.set(0, T * 9 + i, 0)), v3.set(s, s, s)); coins.setMatrixAt(i, M4); }); coins.instanceMatrix.needsUpdate = true;
    if (snow.visible) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * .7; if (y < 0) y += 9; a.setY(i, y); } a.needsUpdate = true; }
    const m = Math.min(1, dt * 1.5); gc.lerp(tg.g, m); lc.lerp(tg.f, m); M.roof.color.lerp(tg.r, m); sky.lerp(tg.s, m); scene.fog.color.copy(sky); sun.color.lerp(tg.l, m); sun.intensity += (tg.i - sun.intensity) * m;
    if (view.follow) view.want.set(view.follow.position.x, .4, view.follow.position.z); const k = 1 - Math.exp(-dt * (still ? 60 : 4.2)); view.t.lerp(view.want, k); view.d += (view.wantD - view.d) * k; view.az += (view.wantAz - view.az) * k * .7; view.shift += (view.wantShift - view.shift) * k; view.side += (view.wantSide - view.side) * k;
    const c = Math.cos(view.el); cam.position.set(view.t.x + Math.sin(view.az) * c * view.d, view.t.y + Math.sin(view.el) * view.d, view.t.z + Math.cos(view.az) * c * view.d); cam.lookAt(view.t); cam.setViewOffset(W, H, view.side * W / 2, view.shift * H / 2, W, H);
    scene.fog.near = view.d + 14; scene.fog.far = view.d + 46; { const h = Math.max(7, Math.min(16, view.d * .75)), q = sun.shadow.camera; if (Math.abs(q.right - h) > .4) { q.left = q.bottom = -h; q.right = q.top = h; q.updateProjectionMatrix(); } } sun.position.set(view.t.x - 11, 17, view.t.z + 5); sun.target.position.copy(view.t);
    R.render(scene, cam); tick?.(T); }
  // If the device can't keep up, draw fewer pixels, then simpler shadows.
  let slow = 0, seen = 0, lastAt = 0; const pace = now => { if (!alive || low > 1) return; requestAnimationFrame(pace); const d = now - lastAt; lastAt = now; if (document.hidden || d > 400 || now < 4000) return; seen++; if (d > 30) slow++; if (seen < 90) return; if (slow > 55) { low++; if (low > 1) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; R.shadowMap.type = THREE.PCFShadowMap; } resize(); } seen = slow = 0; }; requestAnimationFrame(pace);
  requestAnimationFrame(frame);
  return { goPlace, goHouse, work, cheer, burst, season, setLevel, setSign, focus, setSheet, project, onTick: f => tick = f, home: () => W < H ? focus(-1, .2, 43) : focus(.4, .2, 25), stats: () => R.info.render, setOwner, park, visitor, leave, react, view, burstAt: () => burst(me.o.position.clone().setY(1), 20), stop() { alive = false; R.dispose(); } };
}
