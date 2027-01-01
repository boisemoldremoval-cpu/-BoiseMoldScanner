// Puts the 3D world on screen: people, light, seasons and cameras. The city is in city.js, getting around in roam.js, hands-on work in site.js.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneRig } from './vendor/SkeletonUtils.js';
import { bytes } from './assets.js';
import { Kit, makeMaterials, signMaterial, skyLight, vehicle as buildVehicle, PROPS, rng } from './build.js';
import { NOISE, cloudy } from './noise.js';
import { U, P, ROADS, SPOTS, HOUSES, HQ, createCity } from './city.js';
import { createRoam } from './roam.js';
import { createSite } from './site.js';
export { SPOTS, HOUSES };

const V = (x, y, z) => new THREE.Vector3(x, y, z), rand = rng(7);
const CHAR = .26, CURB = .77;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function createTown(canvas, { hero, car, name, hue, onProgress, onTap, isLive = () => true, onRoam = () => {} }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.22;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .5, 120);
  const sky = new THREE.Color('#a9dcec'); scene.background = sky; scene.fog = new THREE.Fog(sky, 34, 62);
  const hemi = new THREE.HemisphereLight('#dcebfa', '#8d8f74', .55), sun = new THREE.DirectionalLight('#fff0d2', 3); scene.environment = skyLight(R); scene.environmentIntensity = .95;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);

  // ---- people: scanned-style figures that share one set of recorded movements ----
  const M = makeMaterials(Math.min(8, R.capabilities.getMaxAnisotropy())); M.sign = signMaterial();
  const cache = {}, loader = new GLTFLoader(), CAST = ['female-a', 'female-d', 'male-b', 'male-e', 'female-e', 'worker', 'male-d', 'walt'];
  const load = async id => cache[id] ??= await loader.parseAsync(bytes(`assets/people/${id}.glb`), '').then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material.envMapIntensity = .9; if (o.material.map) o.material.map.anisotropy = 4; } }); return g; });
  const clips = {}; { const mv = JSON.parse(new TextDecoder().decode(bytes('assets/people/moves.json'))), raw = Uint8Array.from(atob(mv.q), c => c.charCodeAt(0)).buffer;
    for (const [n, c] of Object.entries(mv.c)) { const T = k => Array.from({ length: k }, (_, i) => k > 1 ? i / (k - 1) * c.d : 0), tr = Object.entries(c.b).map(([b, [o, k]]) => new THREE.QuaternionKeyframeTrack(THREE.PropertyBinding.sanitizeNodeName(b) + '.quaternion', T(k), Float32Array.from(new Int16Array(raw, o, k * 4), x => x / 32767))); tr.push(new THREE.VectorKeyframeTrack('Bip01_Pelvis.position', T(c.p[1]), Float32Array.from(new Int16Array(raw, c.p[0], c.p[1] * 3), x => x / 100))); clips[n] = new THREE.AnimationClip(n, c.d, tr); } }
  { const list = [...new Set([hero, ...CAST])]; let got = 0; await Promise.all(list.map(k => load(k).then(() => onProgress?.(++got / (list.length + 2))))); }

  const g0 = new Kit(); g0.poly('grass', [V(-460, -.03, 460), V(460, -.03, 460), V(460, -.03, -460), V(-460, -.03, -460)], '#ffffff'); const ground = g0.group(M).children[0]; ground.castShadow = false; ground.scale.setScalar(U); scene.add(ground);
  const city = createCity(M, rand); scene.add(city.root); onProgress?.(.95);
  // sky: haze at the horizon that matches the fog, blue and clouds above
  const domes = new THREE.Group(), haze = new THREE.MeshBasicMaterial({ color: sky, side: THREE.BackSide, fog: false, depthWrite: false }); haze.color = sky; { const g = new THREE.SphereGeometry(110, 32, 20), c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(38,92,160,.95)'); q.addColorStop(.6, 'rgba(70,130,190,.6)'); q.addColorStop(1, 'rgba(120,165,205,0)'); x.fillStyle = q; x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 26 * 81; i++) rand(); // (the painted clouds are gone; this keeps the rest of the town where it was)
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const a = new THREE.Mesh(g, haze), b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })); a.renderOrder = -3; b.renderOrder = -2; cloudy(b.material); domes.add(a, b); domes.traverse(o => o.frustumCulled = false); scene.add(domes); }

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
  function setLevel(n) { if (n === hqLevel) return false; const up = hqLevel >= 0 && n > hqLevel; hqLevel = n; city.setHQ(...[[11, 7], [11, 7], [9.5, 7], [11, 8]][n]); hq.clear(); const b = new Kit(); HQ[n](b); const o = b.group(M); o.scale.setScalar(U); hq.add(o); if (n > 1) { const f = n > 2 ? 4 : 3.5, m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.49), logo); m.position.set(0, n > 2 ? 3.1 : 3.62, f + .27).multiplyScalar(U); m.scale.setScalar(U * (n > 2 ? .95 : .82)); hq.add(m); } signG.visible = n < 2; if (up) { hq.scale.set(1.15, .3, 1.15); hq.userData.pop = 0; burst(hq.position.clone().setY(1.5), 40); } return up; }

  // ---- walking around ----
  const people = [];
  function person(id, x = 0, z = 0, s = CHAR, home = scene) { const o = new THREE.Group(), fem = /^(female|chef)/.test(id); o.add(cloneRig(cache[id].scene)); o.scale.setScalar(s); o.position.set(x, .02, z); home.add(o); const mix = new THREE.AnimationMixer(o), p = { o, mix, id, cur: null, play(n, fade = .25) { if (p.name === n) return; const a = mix.clipAction(fem && clips[n + '-f'] || clips[n] || clips.idle); a.reset().setEffectiveWeight(1).fadeIn(fade).play(); p.cur?.fadeOut(fade); p.cur = a; p.name = n; } }; p.play('idle'); people.push(p); return p; }
  const unperson = p => { p.o.parent?.remove(p.o); const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); };
  let me = person(hero, SPOTS.hq.x + .1, SPOTS.hq.z + 1.55, CHAR * 1.06);

  // ---- vehicles ----
  const vehicle = (key, opt) => { const v = buildVehicle(key, M, opt); v.o.scale.setScalar(U); scene.add(v.o); return v; };
  let mine = vehicle(car, { logo }); const access = (x, z) => V(x, .005, ROADS.reduce((a, r) => Math.abs(r - z) < Math.abs(a - z) ? r : a, 99) + (Math.round(z / P) * P > z ? -CURB : CURB)), HOME = access(SPOTS.hq.x - .9, 0);
  const roam = createRoam({ scene, city, person: id => person(id, 0, 0, CHAR * .97), vehicle, cast: [...CAST, 'female-d', 'male-b'], still, emit: (t, e) => t === 'enter' ? onTap(...e.key.split(':').map((v, i) => i && !isNaN(v) ? +v : v)) : onRoam(t, e) }); const lead = at => roam.setCar(mine, at.x / U, at.z / U, Math.PI / 2); roam.setHero(me); lead(HOME); roam.stand(me.o.position.x / U, me.o.position.z / U, .4); roam.start();

  async function setOwner(o) { hue = o.hue; await load(o.hero); scene.remove(me.o, mine.o); people.splice(people.indexOf(me), 1); me = person(o.hero, SPOTS.hq.x + .1, SPOTS.hq.z + 1.55, CHAR * 1.06); me.o.rotation.y = .4; mine = vehicle(o.car, { logo }); roam.setHero(me); lead(HOME); setSign(o.name); }

  // ---- coins and dust ----
  const N = 90, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .05, .012, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8b23a', metalness: .9, roughness: .3, emissive: '#5a3a00' }), N), bits = Array.from({ length: N }, () => ({ l: 0, p: V(0, -9, 0), v: V(0, 0, 0) })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(); coins.frustumCulled = false; scene.add(coins);
  function burst(p, n = 18) { let k = 0; for (const b of bits) { if (b.l > 0) continue; b.l = 1.1 + Math.random() * .5; b.p.copy(p); b.v.set((Math.random() - .5) * 2.4, 2.4 + Math.random() * 2, (Math.random() - .5) * 2.4); if (++k >= n) break; } }
  const props = new THREE.Group(); scene.add(props);

  // ---- camera ----
  const view = { t: V(.4, 0, .6), want: V(.4, 0, .6), d: 21, wantD: 21, az: .42, wantAz: .42, el: .66, shift: 0, wantShift: 0, side: 0, wantSide: 0, follow: null }; let W = 1, H = 1, low = 0;
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, [W * H > 9e5 ? 1.5 : 2, 1.25, 1.25, 1][low])); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 34 : 24; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  function aimAt(x, z, d = 13, follow = null) { view.wantAz = [...HOUSES, SPOTS.cafe].some(h => h.r && Math.abs(h.x - x) < .3 && Math.abs(h.z - z) < 1) ? .42 + Math.PI : .42; view.want.set(x, .5, z); view.wantD = d; view.follow = follow; }
  const setSheet = (bottom, side) => { view.wantShift = bottom; view.wantSide = side; };

  // ---- going places ----
  const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms)); let mode = 'cine', mix = 0;
  const cine = () => { mode = 'cine'; roam.on = false; }, free = () => { if (mode === 'roam') return; mode = 'roam'; view.follow = null; roam.on = true; if (mix < .1 && !roam.me.car) roam.face(roam.me.h); };
  const focus = (...a) => { cine(); aimAt(...a); };
  function stand(x, z, face, anim = 'idle') { roam.stand(x / U, z / U, face); me.o.visible = true; me.o.position.set(x, .03, z); me.o.rotation.y = face; me.play(anim); }
  const door = (t, k) => { if (t === 'place') { const p = SPOTS[k]; if (p.r) return { x: p.x - .25, z: p.z - 1.47, face: .4 + p.r, park: access(p.x + .7, p.z) }; return { x: p.x + .25, z: p.z + 1.47, face: .4, park: access(p.x - .7, p.z) }; } const h = HOUSES[k], f = h.r ? -1 : 1; return { x: h.x + f * .1, z: h.z + f * 1.47, face: .4 + h.r, park: access(h.x - f * .9, h.z) }; };
  let quick = null; async function travel(t, k, name) { const d = door(t, k), jump = () => { roam.moveCar(d.park.x / U, d.park.z / U, Math.PI / 2); roam.stand(d.x / U, d.z / U, d.face); me.o.visible = true; roam.calmDown(); }; if (still) { roam.cancel(); jump(); } else { free(); quick = () => { jump(); roam.arrive(); }; if (!await roam.go(t + ':' + k, d.x / U, d.z / U, name)) return null; } return d; }
  async function goPlace(k, name) { const d = await travel('place', k, name); if (!d) return false; const p = SPOTS[k]; stand(d.x, d.z, d.face); focus(p.x + .1, p.z + (p.r ? -.9 : .9), 8); me.play('wave'); await wait(420); setTimeout(() => me.name === 'wave' && me.play('idle'), 1900); return true; }
  async function goHouse(i, name) { const d = await travel('house', i, name); if (!d) return false; const h = HOUSES[i], f = h.r ? -1 : 1; stand(d.x, d.z, d.face); focus(h.x, h.z, 7.2); view.want.z += f * .75; await wait(120); return true; }
  const setMarks = list => roam.setMarks(list.map(([type, t, k]) => { const d = door(t, k); return { type, key: t + ':' + k, x: d.x / U, z: d.z / U }; }));
  function work(i, on, anim = 'attack-melee-right') { props.clear(); if (!on) { me.play('idle'); return; } const h = HOUSES[i], f = h.r ? -1 : 1, k = new Kit(); me.play(anim); me.o.rotation.y = 1.1 + h.r; const W = Math.PI / 2;
    for (const [n, x, z, r] of [['cone', -2.6, 6.6, 0], ['cone', 3.4, 6.7, 0], ['crate', 2.4, 5.3, .4], ['tools', 1.5, 5.1, -.5], ['horse', -1.4, 5.4, .25]]) k.at(x, .02, z, r, () => PROPS[n](k)); const g = k.group(M); g.scale.setScalar(U); g.position.set(h.x, .005, h.z); g.rotation.y = h.r; const l = new Kit(); PROPS.ladder(l); const L = l.group(M); L.position.set(-1.6, .06, 6.2); L.rotation.set(-Math.PI / 2, 0, 1.45); g.add(L); props.add(g); }
  let guest = null, guestId = 0;
  function park() { roam.cancel(); roam.calmDown(); roam.moveCar(HOME.x / U, HOME.z / U, Math.PI / 2); props.clear(); stand(SPOTS.hq.x - .35, SPOTS.hq.z + 1.7, .15); }
  async function visitor(id) { leave(); const n = ++guestId; park(); focus(SPOTS.hq.x + .4, SPOTS.hq.z + 1.3, 5.4); await load(id); if (n !== guestId) return; const g = person(id, SPOTS.hq.x + 2.6, SPOTS.hq.z + 1.55, CHAR * 1.06); g.play('walk'); g.o.rotation.y = -Math.PI / 2; g.walkTo = SPOTS.hq.x + .62; guest = g; me.o.rotation.y = 1.1; }
  function leave() { guestId++; if (guest) { scene.remove(guest.o); people.splice(people.indexOf(guest), 1); guest = null; } }
  const react = good => guest?.play(good ? 'emote-yes' : 'emote-no');
  function cheer(good = true) { me.play(good ? 'jump' : 'emote-no'); setTimeout(() => me.play(good ? 'emote-yes' : 'idle'), 700); setTimeout(() => me.play('idle'), 1900); if (good) burst(me.o.position.clone().setY(.9), 24); }

  // ---- seasons ----
  // grass, sky haze, sunlight, sun strength, leaves
  const S = [['#dfe3e2', '#c3d0da', '#fff0e0', 2.3, '#a39a86'], ['#c9cfc4', '#c3d2de', '#fff0e0', 2.5, '#a39a86'], ['#93a566', '#bdd3e2', '#fff1dc', 2.8, '#b9c48a'], ['#86a552', '#b7d2e6', '#fff1dc', 3, '#d3dd9a'], ['#7f9f4a', '#b2d0e6', '#fff1da', 3.1, '#ffffff'], ['#7d9a49', '#aecde6', '#ffefd2', 3.2, '#ffffff'], ['#8b9a4c', '#aecde6', '#ffeccb', 3.3, '#fbf8e0'], ['#9b9a54', '#b8d0e0', '#ffeac6', 3.2, '#f6efc8'], ['#a29a58', '#c2d1da', '#ffe4ba', 3.1, '#ffdc8c'], ['#a59660', '#c8cfd4', '#ffdcae', 3, '#ff9f4a'], ['#a3966c', '#c4ccd4', '#ffe2c0', 2.7, '#c98d5a'], ['#dadfde', '#c0ced9', '#ffeedd', 2.3, '#a39a86']];
  const gc = M.grass.color, lc = M.leaf.color, tg = { g: gc.clone(), s: sky.clone(), l: sun.color.clone(), i: 3, f: lc.clone(), r: M.roof.color.clone() };
  const base = { s: sky.clone(), l: sun.color.clone(), i: 3 };
  const setMonth = m => { tg.g.set(S[m][0]); tg.s.set(S[m][1]); tg.l.set(S[m][2]); tg.i = S[m][3]; tg.f.set(S[m][4]); const w = m < 2 || m === 11 ? 1 : 0; if (w) tg.g.multiplyScalar(m === 1 ? 1.35 : 1.9); tg.r.setScalar(w ? m === 1 ? 1.6 : 2.6 : 1); }; const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? rand() * 9 : (rand() - .5) * 26), 3)), new THREE.PointsMaterial({ color: '#fff', size: .05, transparent: true, opacity: .9 })); snow.visible = false; scene.add(snow);
  const season = m => { setMonth(m); snow.visible = !still && (m < 2 || m === 11); };

  // ---- night and day ----
  let hour = 10, night = 0, dusk = 0; const NIGHT = new THREE.Color('#1c2a4d'), DUSK = new THREE.Color('#e39a62'), WARM = new THREE.Color('#ff9a4a'), MOON = new THREE.Color('#8ea6d8'), c1 = new THREE.Color(), clouds = domes.children[1].material, glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,140,.9)'); g.addColorStop(.35, 'rgba(255,190,110,.35)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lamps = city.props.filter(p => p.t === 'lamp'), lm = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), lm, lamps.length), bulbs = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(p => [p.x * U, 4.6 * U, p.z * U]), 3)), new THREE.PointsMaterial({ map: glowT, size: .55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  lamps.forEach((p, i) => pools.setMatrixAt(i, new THREE.Matrix4().compose(V(p.x * U, .06, p.z * U), new THREE.Quaternion(), V(U, U, U)))); pools.frustumCulled = bulbs.frustumCulled = false; pools.visible = bulbs.visible = false; pools.renderOrder = 3; scene.add(pools, bulbs); const beam = new THREE.SpotLight('#ffe9bd', 0, 11, .5, .6, 1); beam.visible = false; scene.add(beam, beam.target); M.glass.emissive?.set('#ffc36b');
  function light(m) { const h = hour, a = h < 12 ? 1 - Math.min(1, Math.max(0, (h - 5) / 2)) : Math.min(1, Math.max(0, (h - 18.7) / 1.8)), b = Math.max(0, 1 - Math.abs(h - 19) / 1.5) * .8 + Math.max(0, 1 - Math.abs(h - 6.5) / 1.2) * .5; night += (a - night) * m; dusk += (b - dusk) * m; }
  function shade() { sky.lerp(DUSK, dusk * .5).lerp(NIGHT, night * .93); sun.color.lerp(WARM, dusk * .6).lerp(MOON, night); const k = 1 - night; hemi.intensity = .55 * (1.5 - .5 * k); scene.environmentIntensity = .95 * (.34 + .66 * k); clouds.opacity = k * .95 + .05; lm.opacity = night * .75; bulbs.material.opacity = night; pools.visible = bulbs.visible = night > .02; if (M.glass.emissive) M.glass.emissiveIntensity = night * .55; const on = night > .35 && roam.me.car; if (on !== beam.visible) beam.visible = on; if (on) { const s = Math.sin(roam.car.h), c = Math.cos(roam.car.h), x = roam.car.x * U, z = roam.car.z * U; beam.intensity = night * 14; beam.position.set(x + s * .5, .28, z + c * .5); beam.target.position.set(x + s * 5, -.1, z + c * 5); } }

  // ---- taps, drags and pinches ----
  const pts = new Map(); let moved = 0, pin = 0;
  const px = () => view.d * 2 * Math.tan(cam.fov * Math.PI / 360) / H;
  const ndc = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2]; };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch {} if (site.on) return site.pointer('down', ...ndc(e)); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
  canvas.addEventListener('pointermove', e => { if (site.on) return site.pointer(e.buttons || e.pointerType === 'touch' ? 'drag' : 'hover', ...ndc(e)); const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (mode === 'roam') { if (isLive()) roam.turnCam(dx, dy); } else if (pts.size === 2) { const o = [...pts].find(([k]) => k !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (pin) view.wantD = Math.max(4.5, Math.min(48, view.wantD * pin / d)); pin = d; }
    else if (moved > 6) { const k = px() * 1.1, c = Math.cos(view.az), s = Math.sin(view.az), fy = dy / Math.sin(view.el); view.follow = null; view.want.x = Math.max(-24, Math.min(24, view.want.x - (dx * c + fy * s) * k)); view.want.z = Math.max(-24, Math.min(24, view.want.z - (-dx * s + fy * c) * k)); view.t.copy(view.want); }
    p[0] = e.clientX; p[1] = e.clientY; });
  const up = e => { if (site.on) return site.pointer('up', ...ndc(e)); if (pts.delete(e.pointerId) && moved < 8 && e.type === 'pointerup') tap(e); pin = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'roam' || site.on) return; view.wantD = Math.max(4.5, Math.min(48, view.wantD * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 1, 0), -.7);
  function tap(e) { if (mode === 'roam') return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), cam); const p = ray.ray.intersectPlane(plane, V(0, 0, 0)); if (!p) return; let best = null, bd = 1.6; for (const [k, s] of Object.entries(SPOTS)) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) bd = d, best = ['place', k]; } HOUSES.forEach((h, i) => { const d = Math.hypot(p.x - h.x, p.z - h.z); if (d < bd) bd = d, best = ['house', i]; }); if (best) onTap(...best); }
  const v3 = V(0, 0, 0); const project = (x, y, z) => { v3.set(x, y, z).project(cam); const d = Math.hypot(x - cam.position.x, z - cam.position.z); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1, d]; };

  // ---- frame ----
  const site = createSite({ R, M, env: scene.environment, person: async (id, home) => { await load(id); return person(id, 0, 0, 1, home); }, unperson, size: () => [W, H], still }), cp = V(0, 0, 0), ct = V(0, 0, 0);
  let even = false, last = performance.now(), T = 0, tick = null, alive = true;
  function frame(now) { if (!alive) return; requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (!still) NOISE.t.value += dt; NOISE.amt.value = site.on ? .35 : 1; if (light0 && (even = !even)) R.shadowMap.needsUpdate = true; // in Light, shadows refresh every other frame
    if (site.on) { site.update(dt); tick?.(T); return R.render(site.scene, site.cam); }
    const live = mode === 'roam' && isLive(); roam.update(dt, live);
    if (guest?.walkTo != null) { guest.o.position.x -= dt * .55; if (guest.o.position.x <= guest.walkTo || still) { guest.o.position.x = guest.walkTo; guest.walkTo = null; guest.play('talk'); guest.o.rotation.y = -.75; } }
    for (const p of people) p.mix.update(dt);
    if (hq.userData.pop != null) { const k = hq.userData.pop += dt * 1.6, e = Math.min(1, 1 - Math.exp(-5 * k) * Math.cos(k * 14)); hq.scale.set(2 - Math.min(1.2, .85 + e * .15), .3 + .7 * e, 2 - Math.min(1.2, .85 + e * .15)); if (k > 1.6) { hq.scale.setScalar(1); hq.userData.pop = null; } }
    signG.userData.b.rotation.x = Math.sin(T * 1.7) * .09;
    bits.forEach((b, i) => { if (b.l > 0) { b.l -= dt; b.v.y -= 8 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .06 && b.v.y < 0) b.v.y *= -.45, b.p.y = .06; } const s = b.l > 0 ? Math.min(1, b.l * 3) : 0; M4.compose(b.p, Q.setFromEuler(EU.set(0, T * 9 + i, 0)), v3.set(s, s, s)); coins.setMatrixAt(i, M4); }); coins.instanceMatrix.needsUpdate = true;
    if (snow.visible) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * .7; if (y < 0) y += 9; a.setY(i, y); } a.needsUpdate = true; }
    const m = Math.min(1, dt * 1.5); gc.lerp(tg.g, m); lc.lerp(tg.f, m); M.roof.color.lerp(tg.r, m); base.s.lerp(tg.s, m); base.l.lerp(tg.l, m); base.i += (tg.i - base.i) * m; sky.copy(base.s); sun.color.copy(base.l); light(still ? 1 : m); shade(); scene.fog.color.copy(sky); sun.intensity = base.i * (1 - night * .74) * (1 - dusk * .35);
    const k = 1 - Math.exp(-dt * (still ? 60 : 4.2)); view.t.lerp(view.want, k); view.d += (view.wantD - view.d) * k; view.az += (view.wantAz - view.az) * k * .7; view.shift += (view.wantShift - view.shift) * k; view.side += (view.wantSide - view.side) * k;
    // two cameras: a high one for menus and scenes, one behind you for getting around. Moving between them is a blend
    const c = Math.cos(view.el), to = mode === 'roam' ? 1 : 0; mix += Math.max(-dt * 1.5, Math.min(dt * 1.5, to - mix)); if (still) mix = to; const e = mix * mix * (3 - 2 * mix); cp.set(view.t.x + Math.sin(view.az) * c * view.d, view.t.y + Math.sin(view.el) * view.d, view.t.z + Math.cos(view.az) * c * view.d); ct.copy(view.t); let fov = W < H ? 34 : 24;
    if (mode === 'roam' || mix > 0) { const q = roam.camera(dt, W < H); cp.lerp(q.p, e); ct.lerp(q.t, e); fov += (q.fov - fov) * e; } cam.position.copy(cp); cam.lookAt(ct); cam.fov = fov; cam.near = .5 + (.05 - .5) * Math.min(1, e * 4); cam.setViewOffset(W, H, view.side * W / 2, view.shift * H / 2, W, H); domes.position.copy(cp);
    const high = view.d * (1 - e), fogR = low > 1 ? 28 : 42; scene.fog.near = (view.d + 14) * (1 - e) + 11 * e; scene.fog.far = (view.d + 46) * (1 - e) + fogR * e; for (const b of city.blocks) b.g.visible = Math.hypot(b.cx * U - cp.x, b.cz * U - cp.z) < scene.fog.far + 6;
    const fx = Math.sin(roam.cam.yaw) * 6 * e, fz = Math.cos(roam.cam.yaw) * 6 * e, sx = view.t.x * (1 - e) + (roam.me.x * U + fx) * e, sz = view.t.z * (1 - e) + (roam.me.z * U + fz) * e; { const h = Math.max(7, Math.min(16, view.d * .75)) * (1 - e) + 9.5 * e, q = sun.shadow.camera; if (Math.abs(q.right - h) > .3) { q.left = q.bottom = -h; q.right = q.top = h; q.updateProjectionMatrix(); } } sun.position.set(sx - 11, 17, sz + 5); sun.target.position.set(sx, 0, sz);
    R.render(scene, cam); tick?.(T); }
  // Graphics levels: 0 everything, 1 fewer pixels, 2 Light (no weathering or depth maps, simpler shadows, shorter view), 3 Light with fewer pixels still.
  // Auto starts at 0 and steps down when the device can't keep up. Light starts at 2. Full stays at 0.
  let gfxMode = 'auto', light0 = false; const setLow = n => { low = n; const lite = n > 1; if (lite !== light0) { light0 = lite; NOISE.full = !lite; for (const k in M) { const m = M[k]; if (m.normalMap || m.userData.nm) { m.userData.nm ??= m.normalMap; m.normalMap = lite ? null : m.userData.nm; } }
      R.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = !lite; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.map?.dispose(); sun.shadow.map = null; R.shadowMap.needsUpdate = true; const fresh = o => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }; scene.traverse(fresh); site.scene.traverse(fresh); for (const k in M) M[k].needsUpdate = true; } resize(); };
  const gfx = mode => { gfxMode = mode; slow = seen = 0; setLow(mode === 'light' ? 2 : 0); };
  let slow = 0, seen = 0, lastAt = 0; const pace = now => { if (!alive) return; requestAnimationFrame(pace); const d = now - lastAt; lastAt = now; if (low > 2 || gfxMode === 'full' || document.hidden || d > 1500 || now < 4000) return; seen++; if (d > 36) slow++; if (seen < 90 && slow < 60) return; if (slow > 55) setLow(low + 1); seen = slow = 0; }; requestAnimationFrame(pace);
  requestAnimationFrame(frame);
  return { gfx, get light() { return light0; }, load, time: h => hour = h, goPlace, goHouse, work, cheer, burst, season, setLevel, setSign, focus, setSheet, project, onTick: f => tick = f, home: free, overview: () => W < H ? focus(-1, .2, 43) : focus(.4, .2, 25), roam, site, setMarks, skipTrip: () => quick?.(), get mode() { return mode; }, where: k => door('house', k), stats: () => R.info.render, setOwner, park, visitor, leave, react, view, burstAt: () => burst(me.o.position.clone().setY(1), 20), stop() { alive = false; R.dispose(); } };
}
