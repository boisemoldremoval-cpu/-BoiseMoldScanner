// The 3D town: builds the map from Kenney models, moves people and cars, and answers taps.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { clone as cloneRig } from './vendor/SkeletonUtils.js';
import { bytes, url } from './assets.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const CHAR = .62, CAR = .3, ROADS = [-7, 0, 7];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Landmarks sit on the north side of a street so their fronts face the camera.
export const SPOTS = {
  state: { x: -5.1, z: -1.65, m: 'com/building-e', s: 1.15 }, bank: { x: -2.1, z: -1.65, m: 'com/building-d', s: 1.5 },
  hq: { x: 2.1, z: -1.65, m: 'sub/building-type-r', s: 1.75 }, insure: { x: 5, z: -1.65, m: 'com/building-a', s: 1.5 },
  ads: { x: -5, z: 5.35, m: 'com/building-g', s: 1.35 }, supply: { x: -2, z: 5.35, m: 'com/building-c', s: 1.45 },
};
const HQ = ['sub/building-type-r', 'sub/building-type-q', 'com/building-h', 'com/building-n'];
export const HOUSES = [];
{ const k = 'abcdefghijkmnstu'; let i = 0;
  const add = (x, z, r) => HOUSES.push({ x, z, r, m: 'sub/building-type-' + k[i++ % k.length], s: 1.45 });
  add(2, 5.35, 0); add(5, 5.35, 0); add(-5, 1.65, Math.PI); add(-2, 1.65, Math.PI); add(8.9, 1.65, Math.PI); add(5, 1.65, Math.PI);
  add(-5, -5.35, Math.PI); add(-2, -5.35, Math.PI); add(2, -5.35, Math.PI); add(5, -5.35, Math.PI);
  add(-5, -8.65, 0); add(-2, -8.65, 0); add(2, -8.65, 0); add(5, -8.65, 0); add(-5, 8.65, Math.PI); add(-2, 8.65, Math.PI); add(2, 8.65, Math.PI); add(5, 8.65, Math.PI); }

export async function createTown(canvas, { hero, car, name, hue, onProgress, onTap }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .5, 120);
  const sky = new THREE.Color('#a9dcec'); scene.background = sky; scene.fog = new THREE.Fog(sky, 34, 62);
  const hemi = new THREE.HemisphereLight('#eaf6ff', '#a2b38c', 2.1), sun = new THREE.DirectionalLight('#fff0d2', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);

  // ---- models: one shared material per pack ----
  const packs = {}, cache = {}, loader = new GLTFLoader(), tex = new THREE.TextureLoader();
  for (const p of ['chars', 'cars', 'sub', 'com', 'road']) { const t = tex.load(url(`assets/${p}/colormap.png`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; packs[p] = new THREE.MeshLambertMaterial({ map: t }); }
  for (const v of ['a', 'b', 'c']) { const t = tex.load(url(`assets/sub/variation-${v}.png`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; packs['sub' + v] = new THREE.MeshLambertMaterial({ map: t }); }
  const need = new Set(['chars/character-worker', 'chars/' + 'character-' + hero, 'cars/' + car, 'cars/sedan', 'cars/taxi', 'cars/suv', 'cars/garbage-truck', 'cars/box', 'cars/cone', 'sub/tree-large', 'sub/tree-small', 'sub/planter', 'sub/fence-low', 'road/road-straight', 'road/road-crossroad', 'road/road-crossing', 'road/light-curved', 'road/construction-barrier', 'road/dumpster', 'com/building-skyscraper-a', 'com/building-skyscraper-c', 'com/building-j', 'com/building-k', 'com/building-l', ...HQ, ...Object.values(SPOTS).map(s => s.m), ...HOUSES.map(h => h.m)]);
  ['female-a', 'female-d', 'male-b', 'male-e', 'female-e', 'robot', 'male-d'].forEach(c => need.add('chars/character-' + c));
  let got = 0; const load = async k => { if (cache[k]) return cache[k]; const g = await loader.parseAsync(bytes(`assets/${k}.glb`), ''), mat = packs[k.split('/')[0]]; g.scene.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = !o.isSkinnedMesh; } }); return cache[k] = g; };
  await Promise.all([...need].map(k => load(k).then(() => onProgress?.(++got / need.size))));
  const make = k => { const o = cloneRig(cache[k].scene); return o; };

  // ---- ground and static town, merged so phones draw it quickly ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#7cc46a' })); ground.receiveShadow = true; ground.position.y = -.005; scene.add(ground);
  const pave = new THREE.MeshLambertMaterial({ color: '#d9d6e6' }), batch = {};
  const put = (k, x, z, r = 0, s = 1, y = 0, tint = '') => { const p = k.split('/')[0] + tint, M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r), V(s, s, s)); cache[k].scene.updateMatrixWorld(true);
    cache[k].scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); g.applyMatrix4(o.matrixWorld).applyMatrix4(M); (batch[p] ??= []).push(g); }); };
  const E = 17;
  for (let i = -E; i <= E; i++) for (const r of ROADS) { const cross = ROADS.includes(i);
    if (cross) { if (r === i || ROADS.indexOf(r) >= 0) put('road/road-crossroad', i, r); }
    else { const zebra = ROADS.some(q => Math.abs(i - q) === 1) && Math.abs(i) < 9; put(zebra ? 'road/road-crossing' : 'road/road-straight', i, r, 0); put(zebra ? 'road/road-crossing' : 'road/road-straight', r, i, Math.PI / 2); } }
  const slab = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), pave); m.position.set(x, .012, z); m.receiveShadow = true; scene.add(m); };
  slab(-3.5, -1.55, 5.9, 2.0); slab(-3.5, 5.45, 5.9, 2.0); slab(5, -1.55, 2.6, 2.0);
  for (const [k, p] of Object.entries(SPOTS)) if (k !== 'hq') put(p.m, p.x, p.z, 0, p.s, .025);
  HOUSES.forEach((h, i) => h.tint = ['a', '', 'b', 'c', 'a', 'b', 'c'][i % 7]); for (const h of HOUSES) { put(h.m, h.x, h.z, h.r, h.s, 0, h.tint); const f = h.r ? -1 : 1; put('sub/tree-' + (rand() > .5 ? 'large' : 'small'), h.x + 1.32, h.z - f * (.5 + rand() * .5), rand() * 6, 1.3 + rand() * .4); if (rand() > .5) put('sub/tree-small', h.x - 1.35, h.z - f * .95, rand() * 6, 1.3); put('sub/planter', h.x - .9, h.z + f * .98, 0, 1.2); }
  put('sub/planter', 1.2, .85, 0, 1.6); put('sub/planter', 2.1, .85, 0, 1.6); put('sub/planter', 3, .85, 0, 1.6); put('sub/tree-small', 3.7, 2.4, 1, 1.4); put('sub/tree-small', .9, 2.6, 2, 1.5);
  for (const [x, z] of [[-3.6, -3.5], [-1, -3.4], [3.4, -3.5], [6, -3.6], [-6, 3.4], [-3.4, 3.5], [.95, 3.4], [3.6, 3.5], [-6, -3.3], [1, -3.7], [6, 3.4], [-1, 3.6]]) put('sub/tree-' + (rand() > .4 ? 'large' : 'small'), x, z, rand() * 6, 1.5 + rand() * .7);
  ['com/building-j', 'com/building-skyscraper-a', 'com/building-k', 'com/building-l', 'com/building-skyscraper-c', 'com/building-j', 'com/building-k'].forEach((k, i) => { put(k, -16 + i * 5.2, -12.4 - (i % 2) * 2, 0, 1.7); });
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { put(i % 2 ? 'com/building-l' : 'sub/building-type-' + 'abcde'[i + 2], s * (11.4 + (i & 1)), i * 4.1 + 1.6, -s * Math.PI / 2, 1.5, 0, i % 2 ? '' : 'b'); put('sub/tree-large', s * 9, i * 3.7, 0, 1.8); }
  for (let i = 0; i < 26; i++) put('sub/tree-large', -16 + rand() * 32, 11.5 + rand() * 6, rand() * 6, 1.6 + rand());
  for (const x of [-3.5, 3.5]) for (const r of ROADS) { put('road/light-curved', x, r - .62, Math.PI, 1.2); }
  put('road/dumpster', -.95, 4.75, .3, 1.1);
  for (const [p, g] of Object.entries(batch)) { const m = new THREE.Mesh(mergeGeometries(g), packs[p]); m.castShadow = p !== 'road'; m.receiveShadow = true; scene.add(m); }

  // ---- your shop and its sign ----
  const hq = new THREE.Group(); hq.position.set(SPOTS.hq.x, 0, SPOTS.hq.z); scene.add(hq); let hqLevel = -1;
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 224; const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4;
  const signG = new THREE.Group(); { const wood = new THREE.MeshLambertMaterial({ color: '#4a3b57' }), face = new THREE.MeshBasicMaterial({ map: st }), P = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = true; return m; };
    signG.add(P(.07, 1.5, .07, -.72, .75, 0), P(1.5, .07, .07, 0, 1.46, 0)); const b = new THREE.Group(); b.position.set(.08, 1.42, 0); const pl = new THREE.Mesh(new THREE.BoxGeometry(1.28, .56, .06), [wood, wood, wood, wood, face, face]); pl.position.y = -.4; pl.castShadow = true; b.add(P(.02, .13, .02, -.45, -.06, 0), P(.02, .13, .02, .45, -.06, 0), pl); signG.add(b); signG.userData.b = b; }
  signG.position.set(SPOTS.hq.x + 1.35, 0, SPOTS.hq.z + .98); scene.add(signG);
  async function setSign(text) { await document.fonts?.load?.('60px "Lilita One"').catch(() => {}); const c = sc.getContext('2d'); c.fillStyle = hue; c.fillRect(0, 0, 512, 224); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(15, 15, 482, 194); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = text.split(' '); let lines = [text]; if (text.length > 11 && w.length > 1) { let k = 1, best = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < best) best = d, k = i; } lines = [w.slice(0, k).join(' '), w.slice(k).join(' ')]; }
    let f = 96; do { f -= 4; c.font = `${f}px "Lilita One", sans-serif`; } while (f > 24 && (Math.max(...lines.map(l => c.measureText(l).width)) > 440 || f * lines.length > 165)); lines.forEach((l, i) => c.fillText(l, 256, 116 + (i - (lines.length - 1) / 2) * f * 1.05)); st.needsUpdate = true; }
  setSign(name);
  function setLevel(n) { if (n === hqLevel) return false; const up = hqLevel >= 0 && n > hqLevel; hqLevel = n; hq.clear(); const o = make(HQ[n]); o.scale.setScalar([1.75, 1.6, 1.5, 1.35][n]); hq.add(o); if (up) { hq.scale.set(1.15, .3, 1.15); hq.userData.pop = 0; burst(hq.position.clone().setY(1.5), 40); } return up; }

  // ---- people ----
  const clips = Object.fromEntries(cache['chars/character-worker'].animations.map(a => [a.name, a])), people = [];
  function person(id, x, z, s = CHAR) { const o = make('chars/character-' + id); o.scale.setScalar(s); o.position.set(x, .02, z); scene.add(o); const mix = new THREE.AnimationMixer(o), p = { o, mix, cur: null, play(n, fade = .18) { if (p.name === n) return; const a = mix.clipAction(clips[n] || clips.idle); a.reset().setEffectiveWeight(1).fadeIn(fade).play(); p.cur?.fadeOut(fade); p.cur = a; p.name = n; } }; p.play('idle'); people.push(p); return p; }
  await Promise.all(['chars/character-' + hero].map(load));
  let me = person(hero, SPOTS.hq.x + .3, SPOTS.hq.z + 1.32, CHAR * 1.12);
  const walkers = [['female-a', 'x', -.78], ['male-b', 'x', .78], ['female-d', 'x', 6.22], ['robot', 'x', 7.78], ['male-e', 'z', -.78], ['female-e', 'z', .78], ['male-d', 'z', 6.22]].map(([id, ax, off], i) => { const p = person(id, 0, 0, CHAR * .92); p.ax = ax; p.off = off; p.t = -9 + i * 2.7; p.v = (.38 + rand() * .25) * (i % 2 ? 1 : -1); p.play(id === 'robot' ? 'sprint' : 'walk'); return p; });

  // ---- vehicles ----
  const wheels = o => { const w = []; o.traverse(n => /^wheel/.test(n.name) && w.push(n)); return w; };
  const vehicle = k => { const o = make('cars/' + k); o.scale.setScalar(CAR); scene.add(o); return { o, w: wheels(o) }; };
  let mine = vehicle(car); const access = (x, z) => V(x, .1, ROADS.reduce((a, r) => Math.abs(r - z) < Math.abs(a - z) ? r : a, 99) + .17);
  let at = access(SPOTS.hq.x - .9, 0); mine.o.position.copy(at); mine.o.rotation.y = Math.PI / 2;
  const traffic = [['sedan', 'x', 7, 1, 2], ['taxi', 'z', -7, -1, 9], ['suv', 'z', 7, 1, -5], ['garbage-truck', 'x', -7, -1, -9]].map(([k, ax, r, d, t]) => Object.assign(vehicle(k), { ax, r, d, t, v: 1.3 + rand() * .7 }));

  async function setOwner(o) { hue = o.hue; await Promise.all(['chars/character-' + o.hero, 'cars/' + o.car].map(load)); scene.remove(me.o, mine.o); people.splice(people.indexOf(me), 1); me = person(o.hero, SPOTS.hq.x + .3, SPOTS.hq.z + 1.32, CHAR * 1.12); me.o.rotation.y = .4; mine = vehicle(o.car); at = access(SPOTS.hq.x - .9, 0); mine.o.position.copy(at); mine.o.rotation.y = Math.PI / 2; setSign(o.name); }

  // ---- coins and dust ----
  const N = 90, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.075, .075, .025, 12).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#ffc531', emissive: '#7a4a00' }), N), bits = Array.from({ length: N }, () => ({ l: 0, p: V(0, -9, 0), v: V(0, 0, 0) })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(); coins.frustumCulled = false; scene.add(coins);
  function burst(p, n = 18) { let k = 0; for (const b of bits) { if (b.l > 0) continue; b.l = 1.1 + Math.random() * .5; b.p.copy(p); b.v.set((Math.random() - .5) * 2.4, 2.4 + Math.random() * 2, (Math.random() - .5) * 2.4); if (++k >= n) break; } }
  const props = new THREE.Group(); scene.add(props);

  // ---- camera ----
  const view = { t: V(.4, 0, .6), want: V(.4, 0, .6), d: 21, wantD: 21, az: .42, el: .72, shift: 0, wantShift: 0, side: 0, wantSide: 0, follow: null }; let W = 1, H = 1;
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, W * H > 9e5 ? 1.5 : 2)); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 34 : 24; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  function focus(x, z, d = 13, follow = null) { view.want.set(x, .5, z); view.wantD = d; view.follow = follow; }
  const setSheet = (bottom, side) => { view.wantShift = bottom; view.wantSide = side; };

  // ---- driving along the street grid ----
  function route(a, b) { const pts = [a.clone()]; const az = Math.round(a.z / 7) * 7, bz = Math.round(b.z / 7) * 7; if (az !== bz) { const cx = ROADS.reduce((m, r) => Math.abs(r - a.x) + Math.abs(r - b.x) < Math.abs(m - a.x) + Math.abs(m - b.x) ? r : m, -7); const side = bz > az ? -.17 : .17; pts.push(V(cx + side, .1, a.z), V(cx + side, .1, b.z)); } pts.push(b.clone()); return pts.filter((p, i) => !i || p.distanceTo(pts[i - 1]) > .01); }
  let trip = null, skip = false;
  function drive(to) { return new Promise(res => { const pts = route(at, to); let len = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]); if (len < .3) { at = to.clone(); return res(); } me.o.visible = false; trip = { pts, len, d: 0, T: still ? .05 : Math.min(2.6, .9 + len * .13), t: 0, res }; view.follow = mine.o; view.wantD = 12; }); }
  const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
  function stand(x, z, face, anim = 'idle') { me.o.visible = true; me.o.position.set(x, .03, z); me.o.rotation.y = face; me.play(anim); }
  async function goPlace(k) { const p = SPOTS[k]; await drive(access(p.x - .9, p.z)); stand(p.x + .15, p.z + 1.3, .4); focus(p.x + .1, p.z + 1.3, 8.5); me.play('emote-yes'); await wait(260); me.play('idle'); }
  async function goHouse(i) { const h = HOUSES[i], f = 1; await drive(access(h.x - .9, h.z)); stand(h.x + .35, h.z + 1.25, .4); focus(h.x + .2, h.z + .9, 8); await wait(120); }
  function work(i, on, anim = 'attack-melee-right') { props.clear(); if (!on) { me.play('idle'); return; } const h = HOUSES[i], f = 1; me.play(anim); me.o.rotation.y = 2.2; for (const [k, x, z, s] of [['cars/cone', -.35, 1.45, .34], ['cars/cone', 1.05, 1.45, .34], ['cars/box', .85, 1.15, .3], ['road/construction-barrier', -.85, 1.3, 1]]) { const o = make(k); o.position.set(h.x + x, .02, h.z + f * z); o.scale.setScalar(s); props.add(o); } }
  let guest = null, guestId = 0;
  function park() { at = access(SPOTS.hq.x - .9, 0); mine.o.position.copy(at); mine.o.rotation.y = Math.PI / 2; props.clear(); stand(SPOTS.hq.x + .3, SPOTS.hq.z + 1.32, .4); }
  async function visitor(id) { leave(); const n = ++guestId; park(); focus(SPOTS.hq.x + .75, SPOTS.hq.z + 1.2, 7.5); await load('chars/character-' + id); if (n !== guestId) return; const g = person(id, SPOTS.hq.x + 3, SPOTS.hq.z + 1.4, CHAR * 1.12); g.play('walk'); g.o.rotation.y = -Math.PI / 2; g.walkTo = SPOTS.hq.x + 1.02; guest = g; me.o.rotation.y = 1.1; }
  function leave() { guestId++; if (guest) { scene.remove(guest.o); people.splice(people.indexOf(guest), 1); guest = null; } }
  const react = good => guest?.play(good ? 'emote-yes' : 'emote-no');
  function cheer(good = true) { me.play(good ? 'jump' : 'emote-no'); setTimeout(() => me.play(good ? 'emote-yes' : 'idle'), 700); setTimeout(() => me.play('idle'), 1900); if (good) burst(me.o.position.clone().setY(.9), 24); }

  // ---- seasons ----
  const S = [['#b4d2ae', '#bfdcec', '#fff2e4', 2.1], ['#a8cc9a', '#bfdcec', '#fff2e4', 2.2], ['#9ccc7e', '#b4dff0', '#fff0d2', 2.4], ['#83c86c', '#abdff0', '#fff0d2', 2.5], ['#74c463', '#a2dcf0', '#fff0d2', 2.6], ['#74c05c', '#9adaf2', '#ffedc6', 2.7], ['#8cbf58', '#9adaf2', '#ffe9b8', 2.8], ['#a3bd58', '#a6daee', '#ffe6b0', 2.7], ['#b5b758', '#b8d9e4', '#ffdca6', 2.6], ['#c0a55a', '#c9d3da', '#ffd29c', 2.5], ['#b3a673', '#c3ced8', '#ffdcb4', 2.2], ['#c9dccf', '#bcd3e4', '#ffeedd', 2.0]];
  const tg = { g: ground.material.color.clone(), s: sky.clone(), l: sun.color.clone(), i: 2.5 };
  const setMonth = m => { tg.g.set(S[m][0]); tg.s.set(S[m][1]); tg.l.set(S[m][2]); tg.i = S[m][3]; }; const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? rand() * 9 : (rand() - .5) * 26), 3)), new THREE.PointsMaterial({ color: '#fff', size: .075, transparent: true, opacity: .9 })); snow.visible = false; scene.add(snow);
  const season = m => { setMonth(m); snow.visible = !still && (m < 2 || m === 11); };

  // ---- taps, drags and pinches ----
  const pts = new Map(); let moved = 0, pin = 0;
  const px = () => view.d * 2 * Math.tan(cam.fov * Math.PI / 360) / H;
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); moved = 0; skip = true; });
  canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const o = [...pts].find(([k]) => k !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (pin) view.wantD = Math.max(7, Math.min(38, view.wantD * pin / d)); pin = d; }
    else if (moved > 6 && !trip) { const k = px() * 1.1, c = Math.cos(view.az), s = Math.sin(view.az), fy = dy / Math.sin(view.el); view.follow = null; view.want.x = Math.max(-8, Math.min(8, view.want.x - (dx * c + fy * s) * k)); view.want.z = Math.max(-9, Math.min(10, view.want.z - (-dx * s + fy * c) * k)); view.t.copy(view.want); }
    p[0] = e.clientX; p[1] = e.clientY; });
  const up = e => { if (pts.delete(e.pointerId) && moved < 8 && e.type === 'pointerup') tap(e); pin = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); view.wantD = Math.max(7, Math.min(38, view.wantD * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), -.7);
  function tap(e) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), cam); const p = ray.ray.intersectPlane(plane, V(0, 0, 0)); if (!p) return; let best = null, bd = 1.35; for (const [k, s] of Object.entries(SPOTS)) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) bd = d, best = ['place', k]; } HOUSES.forEach((h, i) => { const d = Math.hypot(p.x - h.x, p.z - h.z); if (d < bd) bd = d, best = ['house', i]; }); if (best) onTap(...best); }
  const v3 = V(0, 0, 0); const project = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; };

  // ---- frame ----
  let last = performance.now(), T = 0, tick = null, alive = true;
  function frame(now) { if (!alive) return; requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (trip) { const q = trip; q.t += dt * (skip && q.t > .15 ? 3 : 1); const k = Math.min(1, q.t / q.T), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, d = e * q.len; let r = d, i = 1; while (i < q.pts.length - 1 && r > q.pts[i].distanceTo(q.pts[i - 1])) r -= q.pts[i].distanceTo(q.pts[i - 1]), i++; const a = q.pts[i - 1], b = q.pts[i], seg = a.distanceTo(b) || 1; mine.o.position.lerpVectors(a, b, Math.min(1, r / seg)); const want = Math.atan2(b.x - a.x, b.z - a.z); let da = want - mine.o.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); mine.o.rotation.y += da * Math.min(1, dt * 14); mine.o.position.y = .1 + Math.abs(Math.sin(T * 26)) * .012; mine.w.forEach(w => w.rotation.x += dt * 22);
      if (k >= 1) { at = q.pts.at(-1).clone(); mine.o.position.copy(at); trip = null; view.follow = null; skip = false; q.res(); } }
    for (const c of traffic) { c.t += dt * c.v * c.d; if (Math.abs(c.t) > 17) c.t = -17 * c.d; c.ax === 'x' ? c.o.position.set(c.t, .1, c.r + c.d * .17) : c.o.position.set(c.r - c.d * .17, .1, c.t); c.o.rotation.y = c.ax === 'x' ? c.d * Math.PI / 2 : c.d > 0 ? 0 : Math.PI; c.w.forEach(w => w.rotation.x += dt * 12); }
    for (const p of walkers) { p.t += p.v * dt; if (Math.abs(p.t) > 10) p.v *= -1, p.t = Math.sign(p.t) * 10; p.ax === 'x' ? p.o.position.set(p.t, .03, p.off) : p.o.position.set(p.off, .03, p.t); p.o.rotation.y = p.ax === 'x' ? Math.sign(p.v) * Math.PI / 2 : p.v > 0 ? 0 : Math.PI; }
    if (guest?.walkTo != null) { guest.o.position.x -= dt * 1.5; if (guest.o.position.x <= guest.walkTo || still) { guest.o.position.x = guest.walkTo; guest.walkTo = null; guest.play('interact-right'); guest.o.rotation.y = -.75; } }
    for (const p of people) p.mix.update(dt);
    if (hq.userData.pop != null) { const k = hq.userData.pop += dt * 1.6, e = Math.min(1, 1 - Math.exp(-5 * k) * Math.cos(k * 14)); hq.scale.set(2 - Math.min(1.2, .85 + e * .15), .3 + .7 * e, 2 - Math.min(1.2, .85 + e * .15)); if (k > 1.6) { hq.scale.setScalar(1); hq.userData.pop = null; } }
    signG.userData.b.rotation.x = Math.sin(T * 1.7) * .09;
    bits.forEach((b, i) => { if (b.l > 0) { b.l -= dt; b.v.y -= 8 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .06 && b.v.y < 0) b.v.y *= -.45, b.p.y = .06; } const s = b.l > 0 ? Math.min(1, b.l * 3) : 0; M4.compose(b.p, Q.setFromEuler(EU.set(0, T * 9 + i, 0)), v3.set(s, s, s)); coins.setMatrixAt(i, M4); }); coins.instanceMatrix.needsUpdate = true;
    if (snow.visible) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * .7; if (y < 0) y += 9; a.setY(i, y); } a.needsUpdate = true; }
    const m = Math.min(1, dt * 1.5); ground.material.color.lerp(tg.g, m); sky.lerp(tg.s, m); scene.fog.color.copy(sky); sun.color.lerp(tg.l, m); sun.intensity += (tg.i - sun.intensity) * m;
    if (view.follow) view.want.set(view.follow.position.x, .4, view.follow.position.z); const k = 1 - Math.exp(-dt * (still ? 60 : 4.2)); view.t.lerp(view.want, k); view.d += (view.wantD - view.d) * k; view.shift += (view.wantShift - view.shift) * k; view.side += (view.wantSide - view.side) * k;
    const c = Math.cos(view.el); cam.position.set(view.t.x + Math.sin(view.az) * c * view.d, view.t.y + Math.sin(view.el) * view.d, view.t.z + Math.cos(view.az) * c * view.d); cam.lookAt(view.t); cam.setViewOffset(W, H, view.side * W / 2, view.shift * H / 2, W, H);
    scene.fog.near = view.d + 13; scene.fog.far = view.d + 40; sun.position.set(view.t.x - 9, 17, view.t.z + 7); sun.target.position.copy(view.t);
    R.render(scene, cam); tick?.(T); }
  requestAnimationFrame(frame);
  return { goPlace, goHouse, work, cheer, burst, season, setLevel, setSign, focus, setSheet, project, onTick: f => tick = f, home: () => W < H ? focus(0, 1.6, 33) : focus(.4, .9, 24), stats: () => R.info.render, setOwner, park, visitor, leave, react, view, burstAt: () => burst(me.o.position.clone().setY(1), 20), stop() { alive = false; R.dispose(); } };
}
