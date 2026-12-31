import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const BASE = import.meta.env.BASE_URL;
const texLoader = new T.TextureLoader();
const cache = new Map<string, T.Texture>();
export function tex(name: string, srgb = false): T.Texture {
  let t = cache.get(name);
  if (!t) { t = texLoader.load(`${BASE}tex/${name}.webp`); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; cache.set(name, t); }
  return t;
}
const pbr = (color: string, base: string, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ map: tex(color, true), normalMap: tex(`${base}_Normal`), roughnessMap: tex(`${base}_ORM`), metalnessMap: tex(`${base}_ORM`), metalness: 0.45, roughness: 1.9, ...extra });
export type Tint = 'red' | 'blue' | 'plain';
export interface KitMats { get(name: string): T.Material; accent: T.MeshStandardMaterial }
export function kitMaterials(tint: Tint, accent: number): KitMats {
  const t1 = tint === 'red' ? '01_BaseColor_Red' : '01_BaseColor', t2 = tint === 'red' ? '02_BaseColor_Red' : tint === 'blue' ? '02_BaseColor_Blue' : '02_BaseColor';
  const decal = (color: number, glow = 0) => new T.MeshStandardMaterial({ map: tex('Decals', true), color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, emissive: glow ? color : 0, emissiveIntensity: glow, emissiveMap: glow ? tex('Decals', true) : null });
  const glow = new T.MeshStandardMaterial({ color: 0x000000, emissive: accent, emissiveIntensity: 2.6 });
  const m: Record<string, T.Material> = {
    MI_Trim_01: pbr(t1, '01', { emissiveMap: tex('01_Emissive', true), emissive: accent, emissiveIntensity: 1.6 }),
    MI_Trim_02: pbr(t2, '02', tint === 'blue' ? { color: 0x7d8598 } : {}), MI_Trim_02_Floor: pbr('02_BaseColor', '02'),
    MI_Trim_03: pbr('03_BaseColor', '03', { color: 0x8d99a8 }), MI_Trim_03_Dark: pbr('03_BaseColor', '03', { color: 0x2a2f38 }),
    MI_Trim_03_Cables_Blue: new T.MeshStandardMaterial({ map: tex('03_Cables', true), roughness: 0.6 }),
    MI_PaddedWall: pbr('03_BaseColor', '03', { color: 0x59616e }),
    MI_Decal_Red: decal(accent), M_Decal_White: decal(0xffffff), M_Decal_Screen: decal(accent, 1.5),
    M_Black: new T.MeshStandardMaterial({ color: 0x08090c, roughness: 0.4 }),
    M_Glass: new T.MeshStandardMaterial({ color: accent, transparent: true, opacity: 0.14, roughness: 0.1, metalness: 0.4, emissive: accent, emissiveIntensity: 0.25, depthWrite: false }),
    M_Light: glow, M_LightFade_Red: new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false }),
  };
  return { get: n => m[n] ?? m.MI_Trim_02, accent: glow };
}
export interface Part { geo: T.BufferGeometry; mat: string; mtx: T.Matrix4 }
export interface Model { scene: T.Object3D; clips: Map<string, T.AnimationClip>; height: number; minY: number }
export const kit = new Map<string, Part[]>();
export const models = new Map<string, Model>();

const MECH = ['George', 'Leela', 'Mike', 'Stan'], ALIEN = ['Alien_Cyclop', 'Alien_Oculichrysalis', 'Alien_Scolitex'], BOTS = ['Enemy_EyeDrone', 'Enemy_QuadShell', 'Enemy_Trilobite'];
export async function loadAll(progress: (f: number) => void) {
  const names = ['kit', 'human', 'Gun_Revolver', ...MECH, ...ALIEN, ...BOTS];
  let done = 0;
  const loader = new GLTFLoader();
  await Promise.all(names.map(async n => {
    const g = await loader.loadAsync(`${BASE}models/${n}.glb`);
    if (n === 'kit') {
      g.scene.updateMatrixWorld(true);
      const root = g.scene.children[0].name.includes('_') ? g.scene : g.scene.children[0];
      for (const w of root.children) { const parts: Part[] = []; w.traverse(o => { const q = o as T.Mesh; if (q.isMesh) parts.push({ geo: q.geometry, mat: (q.material as T.Material).name, mtx: q.matrixWorld.clone() }); }); kit.set(w.name, parts); }
    } else {
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if ((o as T.Mesh).isMesh) { o.frustumCulled = false; o.castShadow = true; } });
      const b = new T.Box3().setFromObject(g.scene, true);
      models.set(n, { scene: g.scene, clips: new Map(g.animations.map(c => [c.name.replace(/.*\|/, ''), c])), height: b.max.y - b.min.y, minY: b.min.y });
    }
    progress(++done / names.length);
  }));
}
/** Our name for an action -> [clip, seconds of the clip to use from, to]. */
type ClipMap = Record<string, string | [string, number, number]>;
const mech: ClipMap = { idle: 'Idle', run: 'Run', windup: ['Punch', 0, 0.28], attack: ['Punch', 0.28, 0.6], hit: 'HitRecieve_1', death: 'Death' };
export const CLIPS: Record<string, ClipMap> = {
  hero: { idle: 'Sword_Idle', idlePistol: 'Pistol_Idle_Loop', run: 'Jog_Fwd_Loop', slash: ['Sword_Attack', 0.15, 0.95], shoot: ['Pistol_Shoot', 0, 0.5], cast: 'Spell_Simple_Shoot', dodge: ['Roll', 0.1, 1.15], hit: 'Hit_Chest', death: 'Death01' },
  husk: { idle: 'Idle_Loop', run: 'Jog_Fwd_Loop', windup: ['Punch_Cross', 0, 0.3], attack: ['Punch_Cross', 0.3, 0.8], hit: 'Hit_Chest', death: 'Death01' },
  gunner: { idle: 'Pistol_Idle_Loop', run: 'Walk_Loop', windup: 'Pistol_Idle_Loop', attack: 'Pistol_Shoot', hit: 'Hit_Chest', death: 'Death01' },
  npc: { idle: 'Idle_Talking_Loop' }, oko: { idle: 'Fixing_Kneeling' },
  George: { ...mech, windup: ['Jump', 0, 0.3], attack: ['Jump', 0.3, 0.8] }, Leela: { ...mech, windup: ['Kick', 0, 0.3], attack: 'Run' }, Mike: { ...mech, windup: ['Shoot', 0, 0.2], attack: ['Shoot', 0.2, 0.5] }, Stan: { ...mech, windup: ['SwordSlash', 0, 0.32], attack: ['SwordSlash', 0.32, 0.7] },
  Alien_Cyclop: { idle: 'Alien_Idle', run: 'Alien_Idle' }, Alien_Oculichrysalis: { idle: 'Alien_Idle', run: 'Alien_Idle' }, Alien_Scolitex: { idle: 'Alien_Idle', run: 'Alien_Idle' },
  Enemy_EyeDrone: { idle: 'Idle', run: 'Idle', windup: 'Charging', attack: 'Attack', hit: 'Hit' },
  Enemy_QuadShell: { idle: 'Idle', run: 'Walk', windup: 'Charge', attack: 'Attack', hit: 'Hit', death: 'TurnOff' },
  Enemy_Trilobite: { idle: 'Idle', run: 'Walk', windup: 'Look', attack: 'Attack', hit: 'Hit', death: 'TurnOff' },
};
const sub = new Map<string, T.AnimationClip>();
export function clipFor(set: string, model: string, act: string): T.AnimationClip | null {
  const c = CLIPS[set]?.[act], key = `${set}/${act}`;
  if (!c) return null;
  if (sub.has(key)) return sub.get(key)!;
  const src = models.get(model)!.clips.get(typeof c === 'string' ? c : c[0]);
  if (!src) return null;
  const out = typeof c === 'string' ? src : T.AnimationUtils.subclip(src, key, Math.floor(c[1] * 60), Math.ceil(c[2] * 60), 60);
  sub.set(key, out);
  return out;
}
/** Every actor gets its own material copies so hit flashes stay individual. */
export function skin(model: string, look: { tint?: string; hero?: boolean; elite?: string; npc?: string; gild?: boolean } = {}): { mats: T.MeshStandardMaterial[]; get: (name: string) => T.Material } {
  const mats: T.MeshStandardMaterial[] = [], by = new Map<string, T.MeshStandardMaterial>();
  const get = (name: string) => {
    let m = by.get(name);
    if (m) return m;
    if (model === 'human') {
      const joint = /joint/i.test(name);
      if (look.hero) m = joint ? new T.MeshStandardMaterial({ color: 0x05222b, emissive: 0x25d8ff, emissiveIntensity: 1.7 }) : new T.MeshStandardMaterial({ color: 0x5d6b80, metalness: 0.75, roughness: 0.34 });
      else if (look.npc) m = joint ? new T.MeshStandardMaterial({ color: 0x221a12, emissive: look.npc, emissiveIntensity: 2.4 }) : new T.MeshStandardMaterial({ color: new T.Color(look.npc).multiplyScalar(0.32), metalness: 0.3, roughness: 0.6 });
      else m = joint ? new T.MeshStandardMaterial({ color: 0x200804, emissive: look.tint ?? '#ff3b1f', emissiveIntensity: 2 }) : new T.MeshStandardMaterial({ color: look.tint ? 0x8a6a48 : 0x77707a, metalness: 0.45, roughness: 0.6 });
    } else if (look.gild) m = new T.MeshStandardMaterial({ map: tex('03_BaseColor', true), color: 0xc08a2c, metalness: 0.85, roughness: 0.32, emissive: 0x3a0410, emissiveIntensity: 1 });
    else if (MECH.includes(model)) m = new T.MeshStandardMaterial({ map: tex(model, true), metalness: 0.55, roughness: 0.5, color: look.tint ?? 0xffffff });
    else if (model.startsWith('Alien')) m = /eye/i.test(name) ? new T.MeshStandardMaterial({ color: 0x111111, emissive: 0xc8ff4a, emissiveIntensity: 2.2 }) : new T.MeshStandardMaterial({ color: { M_Alien_Body_Blue: 0x3a4fa8, M_Alien_Orange: 0x8a2f4a, M_Alien_Cyan: 0x2fae8d }[name] ?? 0x7a4a6a, roughness: 0.35, metalness: 0.1, emissive: 0x0a1a10 });
    else { const p = model === 'Enemy_Trilobite' ? 'EL' : model === 'Gun_Revolver' ? 'G' : 'E'; m = new T.MeshStandardMaterial({ map: tex(p, true), roughnessMap: tex(`${p}_ORM`), metalnessMap: tex(`${p}_ORM`), metalness: 0.9 }); if (p !== 'G') { m.normalMap = tex(`${p}_N`); m.emissiveMap = tex(`${p}_E`, true); m.emissive.set(look.tint ?? '#ff7a2f'); m.emissiveIntensity = 3; } }
    if (look.elite) { m.color.lerp(new T.Color(look.elite), 0.35); }
    m.userData = { e: m.emissive.clone(), i: m.emissiveIntensity };
    by.set(name, m); mats.push(m);
    return m;
  };
  return { mats, get };
}
export function instantiate(model: string, height: number, get: (n: string) => T.Material): { root: T.Group; inner: T.Object3D } {
  const m = models.get(model)!, inner = clone(m.scene), root = new T.Group(), k = height / m.height, holder = new T.Group();
  inner.traverse(o => { const q = o as T.Mesh; if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map(x => get(x.name)) : get((q.material as T.Material).name); });
  holder.add(inner); holder.scale.setScalar(k); holder.position.y = -m.minY * k;
  root.add(holder);
  return { root, inner };
}
