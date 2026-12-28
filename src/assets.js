// Loads every model, texture and sound the game uses and hands back ready-to-instance parts.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { built, grained } from './surface.js';
import { boxUV } from './util.js';
import { finish } from './finish.js';
import { armoury } from './arms.js';
import { unpack } from './unpack.js';
const TEX = ['planks', 'brick', 'iron', 'tiles', 'grass', 'dirt', 'sand', 'ash', 'rock', 'leather'];
const again = async (f, n = 0) => { try { return await f(); } catch (e) { if (n > 2) throw Error('part of the game did not arrive. Check your connection'); await new Promise(r => setTimeout(r, 500 * 3 ** n)); return again(f, n + 1); } }; // phones drop requests now and then
export async function loadAssets(progress) {
  const cib = globalThis.createImageBitmap; globalThis.createImageBitmap = undefined; // makes the model loader decode textures through <img>, which works under stricter page policies
  const A = { tex: {}, parts: {}, clips: {}, mats: {} }, gl = new GLTFLoader(), tl = new T.TextureLoader(); let done = 0; const jobs = [];
  const track = p => { jobs.push(p); return p.then(r => { progress(++done / jobs.length); return r; }); };
  const wait = [];
  for (const n of TEX) for (const k of ['d', 'n']) wait.push(track(again(() => tl.loadAsync(`assets/tex/${n}_${k}.webp`))).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (k === 'd') t.colorSpace = T.SRGBColorSpace; A.tex[n + '_' + k] = t; }));
  const load = f => track(again(() => fetch(`assets/${f}.glb`).then(r => { if (!r.ok) throw Error('could not load ' + f); return r.arrayBuffer(); })).then(unpack).then(b => gl.parseAsync(b, 'assets/')));
  wait.push(load('anims').then(g => g.animations.forEach(c => A.clips[c.name] = c)), load('fighter_a').then(g => A.fighterA = g.scene), load('fighter_b').then(g => A.fighterB = g.scene));
  for (const f of ['guns', 'weapons', 'props', 'trees']) wait.push(load(f).then(g => { g.scene.updateMatrixWorld(true); for (const o of g.scene.children) A.parts[o.name] = flatten(o); }));
  await Promise.all(wait); globalThis.createImageBitmap = cib;
  const mat = (n, o) => new T.MeshStandardMaterial({ vertexColors: true, map: A.tex[n + '_d'], normalMap: A.tex[n + '_n'], ...o });
  A.mats = { timber: mat('planks', { roughness: .85 }), stone: mat('brick', { roughness: .9 }), alloy: mat('iron', { roughness: .48, metalness: .7 }), tile: mat('tiles', { roughness: .8 }) };
  A.mats.tile.side = T.DoubleSide; built(A.mats.timber, 'wood', .035); built(A.mats.stone, 'brick', .045); built(A.mats.alloy, 'metal', .035); built(A.mats.tile, 'tile', .075);
  for (const k of ['rifle', 'smg', 'shotgun', 'shell', 'dressing', 'injector', 'wraps', 'frag', 'pin', 'plate']) for (const q of [k, k + '_mag', k + '_bolt', k + '_pump']) A.parts[q]?.forEach(p => armoury(p.material) || finish(p.material));
  // the scanned packs hold several variations side by side: cut out the one we want
  A.parts.pistol_mag = A.parts.pistol.map(p => ({ geometry: p.geometry.clone(), material: p.material })); crop(A.parts.pistol_mag, p => p.y < .08 && p.x < -.06);
  crop(A.parts.pistol, p => p.y < .092 && p.x > -.045 && !(p.x > .025 && p.y < .03 && p.x < .075 && p.y > -.06 && Math.abs(p.z) < .006 && p.y < .02 && p.x > .045));
  crop(A.parts.crateA, p => p.x > 0, true); crop(A.parts.fern, p => p.x < .55, true); crop(A.parts.shrubA, p => p.x < .2, true);
  // moving pieces cut out of the scanned models
  A.parts.sniper_bolt = lift(A.parts.sniper, b => b.max.z > .03 && b.max.x - b.min.x < .2 && b.max.x < 0); A.parts.pistol_slide = lift(A.parts.pistol, b => b.min.y > .042 && b.max.x - b.min.x > .1);
  A.parts.chest_lid = lift(A.parts.chest, b => b.min.y > .325 || b.min.y > .29 && b.max.y - b.min.y < .12);
  scaleTo(A.parts.oak, 7.4); scaleTo(A.parts.ash, 8.2); scaleTo(A.parts.pine, 9.5); scaleTo(A.parts.bush, 1.5); scaleTo(A.parts.rockB, .5); scaleTo(A.parts.rockA, .9);
  for (const k of ['oak', 'ash', 'pine', 'bush', 'fern', 'shrubA', 'shrubB']) for (const p of A.parts[k]) { p.material = p.material.clone(); p.material.metalness = 0; p.leaf = /leaf/.test(p.material.name) || !/bark/.test(p.material.name); if (p.leaf) { p.material.side = T.DoubleSide; p.material.alphaTest = .45; p.material.transparent = false; p.material.roughness = .75; p.material.color.multiplyScalar(k === 'pine' ? .85 : .95); } }
  const seen = new Set(), rough = (k, o) => { for (const p of A.parts[k] || []) if (!seen.has(p.material) && !p.material.userData.armed) { seen.add(p.material); grained(p.material, o); } };
  for (const k of ['oak', 'ash', 'pine']) for (const p of A.parts[k]) if (!p.leaf && !seen.has(p.material)) { seen.add(p.material); p.material.roughness = .95; grained(p.material, { size: .5, bump: .004, dust: 0, dirt: 0, bark: 1, grey: .45, tint: k === 'oak' ? .62 : .9 }); }
  { // this scan's own texture is mostly black, so it wears the cliff rock instead
    const p = A.parts.rockA[0], g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry; g.computeVertexNormals(); p.geometry = boxUV(g, .7); p.material = new T.MeshStandardMaterial({ name: 'rockface', map: A.tex.rock_d, roughness: .95 }); }
  rough('boulder', { size: .55, bump: .007, dust: .3, dirt: .4, grey: .55, matte: 1, tint: .95 }); for (const k of ['rockA', 'rockB']) rough(k, { size: .55, bump: .007, dust: .4, dirt: .3, grey: .7, matte: 1, tint: 1.5 }); for (const k of ['stump', 'deadlog']) rough(k, { size: .4, bump: .004, dust: .2, grey: .5, matte: 1, tint: 1.6 });
  for (const k of ['crateA', 'crateB', 'chest', 'barrel', 'tank', 'generator', 'tub', 'tyre']) rough(k, { size: .3, bump: .0012, dust: .35 });
  rough('sniper', { size: .07, bump: .00012, dust: 0, dirt: .25, grey: .34, tint: .85 }); for (const k of ['rifle', 'smg', 'shotgun', 'pistol', 'axe', 'frag', 'plate', 'medkit', 'ammo']) rough(k, { size: .07, bump: .00012, dust: 0, dirt: .15 });
  for (const l of Object.values(A.parts)) for (const { material: m } of l) if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = .3; m.roughness = .08; m.depthWrite = false; } // see-through glass makes three.js draw the whole island a second time
  return A;
}
function flatten(root) { // node tree -> [{geometry, material}] in world space
  const out = []; root.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', '_ao'].includes(k)) g.deleteAttribute(k); for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].normalized) { const a = g.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); } g.applyMatrix4(o.matrixWorld); out.push({ geometry: g, material: o.material }); } }); return out;
}
function crop(parts, keep, recenter) {
  const v = new T.Vector3(), b = new T.Box3();
  for (const { geometry: g } of parts) { const I = g.index.array, P = g.attributes.position, o = []; for (let i = 0; i < I.length; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) { v.x += P.getX(I[i + k]) / 3; v.y += P.getY(I[i + k]) / 3; v.z += P.getZ(I[i + k]) / 3; } if (keep(v)) { o.push(I[i], I[i + 1], I[i + 2]); for (let k = 0; k < 3; k++) b.expandByPoint(v.fromBufferAttribute(P, I[i + k])); } } g.setIndex(o); }
  if (recenter) { b.getCenter(v); for (const { geometry: g } of parts) g.translate(-v.x, -b.min.y, -v.z); }
}
function lift(parts, want) { // moves whole connected shells that pass the test into their own part
  const out = []; for (const { geometry: g, material } of parts) {
    const P = g.attributes.position, I = g.index.array, key = new Map(), id = new Int32Array(P.count), up = []; const root = x => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
    for (let i = 0; i < P.count; i++) { const s = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; let k = key.get(s); if (k === undefined) { key.set(s, k = up.length); up.push(k); } id[i] = k; }
    for (let i = 0; i < I.length; i += 3) { up[root(id[I[i]])] = root(id[I[i + 1]]); up[root(id[I[i + 1]])] = root(id[I[i + 2]]); } const B = new Map(), v = new T.Vector3(); for (const i of new Set(I)) { const r = root(id[i]); B.has(r) || B.set(r, new T.Box3()); B.get(r).expandByPoint(v.fromBufferAttribute(P, i)); }
    const a = [], b = []; for (let i = 0; i < I.length; i += 3) (want(B.get(root(id[I[i]]))) ? b : a).push(I[i], I[i + 1], I[i + 2]); if (b.length) { const h = g.clone(); h.setIndex(b); out.push({ geometry: h, material }); g.setIndex(a); }
  } return out;
}
function scaleTo(parts, h) { const b = new T.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); } const k = h / (b.max.y - b.min.y), c = b.getCenter(new T.Vector3()); for (const p of parts) { p.geometry.translate(b.max.y > 20 ? 0 : -c.x, -Math.max(b.min.y, b.max.y > 20 ? 0 : -9), b.max.y > 20 ? 0 : -c.z); p.geometry.scale(k, k, k); p.geometry.computeBoundingBox(); p.geometry.boundingSphere = null; } }
export const bounds = parts => { const b = new T.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); } return b; };
export const meshOf = (parts, scale = 1) => { const g = new T.Group(); for (const p of parts) { const m = new T.Mesh(p.geometry, p.material); m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(scale); return g; };
