import * as T from 'three';
import { clipFor, instantiate, skin, type Tint } from './assets';
import type { WeaponKind } from '../data/items';
export type { Tint };
const ONCE = new Set(['slash', 'shoot', 'cast', 'dodge', 'hit', 'death', 'windup', 'attack']);
export class Actor {
  root: T.Group; body: T.Object3D; private mixer: T.AnimationMixer; private cur: T.AnimationAction | null = null; private act = '';
  mats: T.MeshStandardMaterial[]; bob = Math.random() * 6; pulse = 0; private bones = new Map<string, T.Object3D>(); weapon: T.Object3D | null = null; weaponKind = '';
  constructor(public set: string, public model: string, public height: number, look: Parameters<typeof skin>[1] = {}, public float = false) {
    const s = skin(model, look), i = instantiate(model, height, s.get);
    this.root = i.root; this.body = i.inner; this.mats = s.mats; this.mixer = new T.AnimationMixer(i.inner);
    i.inner.traverse(o => { if ((o as T.Bone).isBone) this.bones.set(o.name, o); });
    if (look.hero) this.armour();
    if (set === 'gunner') this.hold('pistol', '#ff5a3c');
    this.play('idle');
  }
  private bone = (n: string) => this.bones.get(n);
  private attach(bone: string, o: T.Object3D, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) {
    const b = this.bone(bone); if (!b) return;
    // Bones may carry an export scale; undo it so sizes below are in metres.
    b.updateWorldMatrix(true, false); const s = new T.Vector3().setFromMatrixScale(b.matrixWorld), holder = new T.Group();
    holder.scale.set(1 / s.x, 1 / s.y, 1 / s.z); holder.add(o); o.position.set(...p); o.rotation.set(...r); o.traverse(q => { q.castShadow = true; q.frustumCulled = false; }); b.add(holder);
    return holder;
  }
  private armour() {
    const plate = new T.MeshStandardMaterial({ color: 0x252b36, metalness: 0.85, roughness: 0.3 }), trim = new T.MeshStandardMaterial({ color: 0xc8752a, metalness: 0.7, roughness: 0.35 }), glow = new T.MeshStandardMaterial({ color: 0, emissive: 0x35e0ff, emissiveIntensity: 3.5 });
    for (const m of [plate, trim]) { m.userData = { e: m.emissive.clone(), i: 1 }; this.mats.push(m); }
    const box = (w: number, h: number, d: number, m: T.Material) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
    const helm = new T.Group(); const dome = new T.Mesh(new T.SphereGeometry(0.155, 14, 10), plate); dome.scale.set(0.92, 1.12, 1.08); const visor = box(0.2, 0.045, 0.06, glow); visor.position.set(0, 0.01, 0.14); const crest = box(0.03, 0.09, 0.26, trim); crest.position.set(0, 0.15, -0.02); helm.add(dome, visor, crest);
    this.attach('DEF-head', helm, [0, 0.13, 0.02]);
    for (const s of ['L', 'R']) { const g = new T.Group(), a = new T.Mesh(new T.SphereGeometry(0.125, 10, 8, 0, 6.3, 0, 1.6), plate); a.scale.set(1.05, 0.9, 1.15); const b = new T.Mesh(new T.TorusGeometry(0.125, 0.014, 6, 18), trim); b.rotation.x = Math.PI / 2; g.add(a, b); this.attach(`DEF-upper_arm${s}`, g, [0, 0.03, 0], [Math.PI, 0, 0]); const f = box(0.1, 0.17, 0.1, plate); this.attach(`DEF-forearm${s}`, f, [0, 0.13, 0]); const k = box(0.13, 0.2, 0.13, plate); this.attach(`DEF-shin${s}`, k, [0, 0.13, 0.01]); }
    const pack = new T.Group(), p1 = box(0.3, 0.34, 0.13, plate), p2 = box(0.05, 0.24, 0.03, glow); p2.position.set(0, 0, -0.08); const p3 = box(0.32, 0.05, 0.14, trim); p3.position.y = 0.15; pack.add(p1, p2, p3); this.attach('DEF-spine003', pack, [0, 0.06, -0.17]);
    const chest = box(0.3, 0.2, 0.06, plate), core = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.03, 12), glow); this.attach('DEF-spine003', chest, [0, 0.05, 0.13]); this.attach('DEF-spine003', core, [0, 0.06, 0.165], [Math.PI / 2, 0, 0]);
  }
  hold(kind: WeaponKind, color: string) {
    const key = kind + color; if (key === this.weaponKind) return;
    this.weaponKind = key; this.weapon?.removeFromParent();
    const g = new T.Group(), dark = new T.MeshStandardMaterial({ color: 0x1c2028, metalness: 0.9, roughness: 0.35 }), glow = new T.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 3.2 });
    const add = (geo: T.BufferGeometry, m: T.Material, y: number, x = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, 0); g.add(q); };
    if (kind === 'blade') { add(new T.CylinderGeometry(0.022, 0.026, 0.24, 8), dark, 0); add(new T.BoxGeometry(0.16, 0.04, 0.06), dark, 0.14); add(new T.BoxGeometry(0.03, 1.0, 0.035), dark, 0.65, -0.035); add(new T.BoxGeometry(0.055, 1.05, 0.014), glow, 0.68, 0.012); }
    if (kind === 'hammer') { add(new T.CylinderGeometry(0.024, 0.03, 1.15, 8), dark, 0.38); add(new T.BoxGeometry(0.46, 0.26, 0.26), dark, 1.0); add(new T.BoxGeometry(0.05, 0.28, 0.28), glow, 1.0, 0.2); add(new T.BoxGeometry(0.05, 0.28, 0.28), glow, 1.0, -0.2); }
    if (kind === 'pistol') { const s = skin('Gun_Revolver'), i = instantiate('Gun_Revolver', 0.3, s.get); i.root.position.y = -0.12; i.root.rotation.y = Math.PI / 2; g.add(i.root); }
    this.weapon = this.attach('DEF-handR', g, [0, 0.085, 0.02], kind === 'pistol' ? [-Math.PI / 2, 0, Math.PI] : [Math.PI / 2, 0, 0]) ?? null;
  }
  play(act: string, dur = 0, force = false) {
    if (act === this.act && !force) return;
    const clip = clipFor(this.set, this.model, act);
    this.act = act;
    if (act === 'windup' || act === 'attack') this.pulse = act === 'attack' ? 1 : 0;
    if (!clip) return;
    const a = this.mixer.clipAction(clip), once = ONCE.has(act);
    a.reset(); a.setLoop(once ? T.LoopOnce : T.LoopRepeat, Infinity); a.clampWhenFinished = true;
    a.timeScale = dur > 0 ? clip.duration / dur : 1; a.setEffectiveWeight(1);
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, once ? 0.07 : 0.16, false);
    a.play(); this.cur = a;
  }
  speed(k: number) { if (this.cur && this.act === 'run') this.cur.timeScale = k; }
  flash(k: number, color = 0xffffff) { for (const m of this.mats) if (k > 0) { m.emissive.set(color); m.emissiveIntensity = k * 0.9; if (m.emissiveMap) m.emissiveIntensity = 6; } else { m.emissive.copy(m.userData.e); m.emissiveIntensity = m.userData.i; } }
  update(dt: number) {
    this.mixer.update(dt); this.bob += dt; this.pulse = Math.max(0, this.pulse - dt * 4);
    if (this.float) { this.root.children[0].rotation.x = Math.sin(this.bob * 1.7) * 0.07 + this.pulse * 0.4; const k = 1 + this.pulse * 0.18; this.root.children[0].userData.k ??= this.root.children[0].scale.x; this.root.children[0].scale.setScalar(this.root.children[0].userData.k * k); }
  }
  dispose() { this.mixer.stopAllAction(); this.root.removeFromParent(); for (const m of this.mats) m.dispose(); this.root.traverse(o => { if ((o as T.SkinnedMesh).isSkinnedMesh) (o as T.SkinnedMesh).skeleton.dispose(); }); }
}
