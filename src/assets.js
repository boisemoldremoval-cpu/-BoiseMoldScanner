// Loads every model, texture and sound the game uses and hands back ready-to-instance parts.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
const TEX = ['planks', 'brick', 'iron', 'tiles', 'grass', 'dirt', 'sand', 'ash', 'rock', 'leather'];
export async function loadAssets(progress) {
  const cib = globalThis.createImageBitmap; globalThis.createImageBitmap = undefined; // makes the model loader decode textures through <img>, which works under stricter page policies
  const A = { tex: {}, parts: {}, clips: {}, mats: {} }, gl = new GLTFLoader(), tl = new T.TextureLoader(); let done = 0; const jobs = [];
  const track = p => { jobs.push(p); return p.then(r => { progress(++done / jobs.length); return r; }); };
  const wait = [];
  for (const n of TEX) for (const k of ['d', 'n']) wait.push(track(tl.loadAsync(`assets/tex/${n}_${k}.webp`)).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (k === 'd') t.colorSpace = T.SRGBColorSpace; A.tex[n + '_' + k] = t; }));
  const load = f => track(gl.loadAsync(`assets/${f}.glb`));
  wait.push(load('anims').then(g => g.animations.forEach(c => A.clips[c.name] = c)), load('fighter_a').then(g => A.fighterA = g.scene), load('fighter_b').then(g => A.fighterB = g.scene));
  for (const f of ['guns', 'weapons', 'props', 'trees']) wait.push(load(f).then(g => { g.scene.updateMatrixWorld(true); for (const o of g.scene.children) A.parts[o.name] = flatten(o); }));
  const h = new HDRLoader(); h.setDataType(T.FloatType);
  wait.push(track(h.loadAsync('assets/sky.hdr')).then(t => { const d = t.image.data; for (let i = 0; i < d.length; i++) d[i] = Math.min(d[i], 30); t.mapping = T.EquirectangularReflectionMapping; t.type = T.HalfFloatType; const o = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) o[i] = T.DataUtils.toHalfFloat(d[i]); t.image.data = o; t.needsUpdate = true; A.sky = t; }));
  await Promise.all(wait); globalThis.createImageBitmap = cib;
  const mat = (n, o) => new T.MeshStandardMaterial({ vertexColors: true, map: A.tex[n + '_d'], normalMap: A.tex[n + '_n'], ...o });
  A.mats = { timber: mat('planks', { roughness: .85 }), stone: mat('brick', { roughness: .9 }), alloy: mat('iron', { roughness: .48, metalness: .7 }), tile: mat('tiles', { roughness: .8 }) };
  A.mats.tile.side = T.DoubleSide;
  // the scanned packs hold several variations side by side: cut out the one we want
  crop(A.parts.pistol, p => p.y < .1 && p.x > -.045 && !(p.x > .025 && p.y < .03 && p.x < .075 && p.y > -.06 && Math.abs(p.z) < .006 && p.y < .02 && p.x > .045));
  crop(A.parts.crateA, p => p.x > 0, true); crop(A.parts.fern, p => p.x < .55, true); crop(A.parts.shrubA, p => p.x < .2, true);
  scaleTo(A.parts.oak, 7.4); scaleTo(A.parts.ash, 8.2); scaleTo(A.parts.pine, 9.5); scaleTo(A.parts.bush, 1.5); scaleTo(A.parts.rockB, .5); scaleTo(A.parts.rockA, .9);
  for (const k of ['oak', 'ash', 'pine', 'bush', 'fern', 'shrubA', 'shrubB']) for (const p of A.parts[k]) { p.material = p.material.clone(); p.material.metalness = 0; p.leaf = /leaf/.test(p.material.name) || !/bark/.test(p.material.name); if (p.leaf) { p.material.side = T.DoubleSide; p.material.alphaTest = .45; p.material.transparent = false; p.material.roughness = .75; p.material.color.multiplyScalar(k === 'pine' ? .85 : .95); } }
  return A;
}
function flatten(root) { // node tree -> [{geometry, material}] in world space
  const out = []; root.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].normalized) { const a = g.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); } g.applyMatrix4(o.matrixWorld); out.push({ geometry: g, material: o.material }); } }); return out;
}
function crop(parts, keep, recenter) {
  const v = new T.Vector3(), b = new T.Box3();
  for (const { geometry: g } of parts) { const I = g.index.array, P = g.attributes.position, o = []; for (let i = 0; i < I.length; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) { v.x += P.getX(I[i + k]) / 3; v.y += P.getY(I[i + k]) / 3; v.z += P.getZ(I[i + k]) / 3; } if (keep(v)) { o.push(I[i], I[i + 1], I[i + 2]); for (let k = 0; k < 3; k++) b.expandByPoint(v.fromBufferAttribute(P, I[i + k])); } } g.setIndex(o); }
  if (recenter) { b.getCenter(v); for (const { geometry: g } of parts) g.translate(-v.x, -b.min.y, -v.z); }
}
function scaleTo(parts, h) { const b = new T.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); } const k = h / (b.max.y - b.min.y), c = b.getCenter(new T.Vector3()); for (const p of parts) { p.geometry.translate(b.max.y > 20 ? 0 : -c.x, -Math.max(b.min.y, b.max.y > 20 ? 0 : -9), b.max.y > 20 ? 0 : -c.z); p.geometry.scale(k, k, k); p.geometry.computeBoundingBox(); p.geometry.boundingSphere = null; } }
export const bounds = parts => { const b = new T.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); } return b; };
export const meshOf = (parts, scale = 1) => { const g = new T.Group(); for (const p of parts) { const m = new T.Mesh(p.geometry, p.material); m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(scale); return g; };
