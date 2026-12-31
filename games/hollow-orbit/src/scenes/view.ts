import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RARITY } from '../data/items';
import { sectorOf, type Sector } from '../data/sectors';
import { CELL, isFloor, mid } from '../systems/dungeon';
import { makeRng, pick } from '../systems/rng';
import type { Enemy, Ev, Sim } from '../systems/sim';
import { Actor } from './actor';
import { kit, kitMaterials, models, type KitMats } from './assets';
import { Fx, zoneMat } from './fx';

export type Quality = 'high' | 'low';
const PROP: Record<string, [string, number, number]> = { crate: ['Prop_Crate3', 1.15, 0.58], crate2: ['Prop_Crate4', 1.1, 0.62], barrel: ['Prop_Barrel_Large', 1.25, 0], column: ['Column_Hollow', 0.72, 0], pipes: ['Column_Pipes', 0.72, 0], computer: ['Prop_Computer', 1, 0], lamp: ['Prop_Light_Floor', 1.1, 0], chest: ['Prop_Chest', 1.05, 0] };
const OFFSET = new T.Vector3(10.5, 17, 10.5);
export class View {
  r: T.WebGLRenderer; scene = new T.Scene(); cam = new T.PerspectiveCamera(34, 1, 1, 90); fx = new Fx(); hero!: Actor;
  private composer: EffectComposer; private bloom: UnrealBloomPass; private level = new T.Group(); private actors = new Map<number, Actor>(); private things = new Map<number, T.Object3D>(); private zones = new Map<number, T.Mesh>();
  private sun = new T.DirectionalLight(0xffffff, 2.2); private hemi = new T.HemisphereLight(0xffffff, 0x101018, 1); private lamp = new T.PointLight(0xa8dcff, 34, 14, 1.4); private pool: T.PointLight[] = []; private lampSpots: T.Vector3[] = [];
  private look = new T.Vector3(); private mats!: KitMats; quality: Quality = 'high'; private seen: Record<number, number> = {}; private npcs: Actor[] = []; private last = ''; zoom = 0.78; private wide = 1; sector!: Sector; private time = 0; private heroAnim = ''; private ring: T.Mesh; private aim: T.Mesh;
  constructor(canvas: HTMLCanvasElement) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.15; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    const pm = new T.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.22; pm.dispose();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.near = 1; c.far = 60; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.level, this.fx.group, this.sun, this.sun.target, this.hemi, this.lamp);
    for (let i = 0; i < 5; i++) { const l = new T.PointLight(0xffffff, 0, 15, 1.4); this.pool.push(l); this.scene.add(l); }
    const ring = (r: number, w: number, o: number) => { const m = new T.Mesh(new T.RingGeometry(r - w, r, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x5ff0ff, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); this.scene.add(m); return m; };
    this.ring = ring(0.62, 0.05, 0.5); this.aim = ring(0.35, 0.05, 0.55); this.aim.visible = false;
    this.composer = new EffectComposer(this.r, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }));
    this.bloom = new UnrealBloomPass(new T.Vector2(256, 256), 0.5, 0.55, 0.9);
    this.composer.addPass(new RenderPass(this.scene, this.cam)); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.resize();
  }
  setQuality(q: Quality) { this.quality = q; this.sun.castShadow = q === 'high'; this.scene.traverse(o => { const m = (o as T.Mesh).material as T.Material | undefined; if (m && 'needsUpdate' in m) m.needsUpdate = true; }); this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio, this.quality === 'high' ? 2 : 1);
    this.r.setPixelRatio(p); this.r.setSize(w, h, false); this.composer.setPixelRatio(p); this.composer.setSize(w, h);
    this.cam.aspect = w / h; this.cam.fov = w < h ? 46 : 34; this.cam.updateProjectionMatrix();
  }
  private instanced(items: Map<string, T.Matrix4[]>, shadow: (n: string) => boolean) {
    for (const [name, ms] of items) for (const p of kit.get(name) ?? []) {
      const m = new T.InstancedMesh(p.geo, this.mats.get(p.mat), ms.length), t = new T.Matrix4();
      ms.forEach((x, i) => m.setMatrixAt(i, t.multiplyMatrices(x, p.mtx)));
      m.receiveShadow = true; m.castShadow = shadow(name) && !/Light|Decal|Glass/.test(p.mat); m.computeBoundingSphere(); this.level.add(m);
    }
  }
  private piece(name: string, scale = 1): T.Group { const g = new T.Group(); for (const p of kit.get(name) ?? []) { const m = new T.Mesh(p.geo, this.mats.get(p.mat)); m.applyMatrix4(p.mtx); m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(scale); return g; }
  load(sim: Sim) {
    for (const a of this.actors.values()) a.dispose(); this.actors.clear(); for (const a of this.npcs) a.dispose(); this.npcs = [];
    for (const t of this.things.values()) t.removeFromParent(); this.things.clear(); for (const z of this.zones.values()) { z.removeFromParent(); (z.material as T.Material).dispose(); } this.zones.clear();
    this.level.traverse(o => { if ((o as T.InstancedMesh).isInstancedMesh) (o as T.InstancedMesh).dispose(); }); this.level.clear(); this.fx.clear(); this.seen = {}; this.lampSpots = [];
    const s = (this.sector = sectorOf(sim.floor)), d = sim.d, r = makeRng(sim.floor * 77 + 5);
    this.mats = kitMaterials(s.tint, s.accent);
    this.scene.background = new T.Color(s.fog); this.scene.fog = new T.Fog(s.fog, 27, 48);
    this.hemi.color.set(s.sky); this.hemi.groundColor.set(s.ambient); this.hemi.intensity = d.hub ? 0.6 : 0.42; this.sun.color.set(s.sky); this.sun.intensity = d.hub ? 1.25 : 0.95;
    for (const l of this.pool) l.color.set(s.accent);
    const items = new Map<string, T.Matrix4[]>(), put = (n: string, x: number, y: number, z: number, a = 0, k = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a), new T.Vector3(k, k, k)); (items.get(n) ?? items.set(n, []).get(n)!).push(m); };
    const strips: T.Matrix4[] = [], curbs: T.Matrix4[] = [];
    for (let cy = 0; cy < d.size; cy++) for (let cx = 0; cx < d.size; cx++) if (isFloor(d, cx, cy)) {
      const x = mid(cx), z = mid(cy);
      put(s.floors[r() < 0.62 ? 0 : Math.floor(r() * s.floors.length)], x, 0, z, Math.floor(r() * 4) * Math.PI / 2);
      for (const [dx, dy, a] of [[-1, 0, 0], [0, -1, -Math.PI / 2], [1, 0, Math.PI], [0, 1, Math.PI / 2]]) if (!isFloor(d, cx + dx, cy + dy)) {
        if (dx < 0 || dy < 0) {
          put(pick(r, s.wall), x, 0, z, a);
          if ((cx * 3 + cy * 5) % 4 === 0) { strips.push(new T.Matrix4().makeTranslation(x + dx * 1.86, 2.45, z + dy * 1.86).multiply(new T.Matrix4().makeRotationY(dy ? 0 : Math.PI / 2))); this.lampSpots.push(new T.Vector3(x + dx * 1.1, 2.3, z + dy * 1.1)); }
        } else curbs.push(new T.Matrix4().makeTranslation(x + dx * 2.05, 0.09, z + dy * 2.05).multiply(new T.Matrix4().makeRotationY(dy ? 0 : Math.PI / 2)));
      }
    }
    const bulk = (geo: T.BufferGeometry, mat: T.Material, ms: T.Matrix4[]) => { if (!ms.length) return; const m = new T.InstancedMesh(geo, mat, ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); this.level.add(m); };
    bulk(new T.BoxGeometry(1.7, 0.09, 0.07), this.mats.accent, strips);
    bulk(new T.BoxGeometry(4.2, 0.36, 0.2), this.mats.get('M_Black'), curbs);
    bulk(new T.BoxGeometry(3.7, 0.025, 0.05), this.mats.accent, curbs.map(m => m.clone().multiply(new T.Matrix4().makeTranslation(0, 0.19, 0))));
    this.instanced(items, n => n.startsWith('Wall'));
    for (const p of sim.props) { const [n, k, y] = PROP[p.kind], g = this.piece(n, k); g.position.set(p.x, y, p.z); g.rotation.y = p.rot; this.level.add(g); this.things.set(p.id, g); if (p.kind === 'lamp') this.lampSpots.push(new T.Vector3(p.x, 1.4, p.z)); }
    if (this.hero) this.hero.dispose();
    this.hero = new Actor('hero', 'human', 1.86, { hero: true }); this.scene.add(this.hero.root); this.heroAnim = '';
    this.look.set(sim.x, 0, sim.z); this.last = '';
    this.sync(sim, 0);
    this.r.compile(this.scene, this.cam);
  }
  private addUsable(u: Sim['usables'][number]) {
    const g = new T.Group(); g.position.set(u.x, 0, u.z); g.rotation.y = u.rot;
    if (u.kind === 'chest') g.add(this.piece('Prop_Chest', 1.15));
    else if (u.kind === 'log') { const h = this.piece('Prop_ItemHolder', 1); const o = new T.Mesh(new T.BoxGeometry(0.34, 0.24, 0.05), new T.MeshStandardMaterial({ color: 0, emissive: 0x3f9dff, emissiveIntensity: 3 })); o.position.y = 1; o.name = 'spin'; g.add(h, o); this.lampSpots.push(new T.Vector3(u.x, 1.6, u.z)); }
    else if (u.kind === 'vesna' || u.kind === 'oko') { const a = new Actor(u.kind === 'oko' ? 'oko' : 'npc', 'human', u.kind === 'oko' ? 1.95 : 1.74, { npc: u.kind === 'oko' ? '#ffb04a' : '#b98cff' }); this.npcs.push(a); g.add(a.root); if (u.kind === 'oko') a.root.scale.setScalar(1.05); }
    else { const c = this.sector.accent, base = new T.Mesh(new T.CylinderGeometry(1.75, 1.9, 0.12, 8), this.mats.get('MI_Trim_02')), ring = new T.Mesh(new T.TorusGeometry(1.55, 0.05, 6, 40).rotateX(Math.PI / 2), this.mats.accent), beam = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 5, 24, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); base.position.y = 0.06; ring.position.y = 0.15; beam.position.y = 2.6; base.receiveShadow = true; g.add(base, ring, beam); this.lampSpots.push(new T.Vector3(u.x, 2, u.z)); }
    this.level.add(g); this.things.set(u.id, g);
  }
  private addEnemy(e: Enemy) {
    const d = e.def, elite = e.traits.length ? { Swift: '#59c8ff', Volatile: '#ff5a2a', Shielded: '#7f8dff', Arcing: '#d77bff', Mending: '#5dff9c' }[e.traits[0]] : undefined;
    const a = new Actor(d.model === 'human' ? (d.id === 'gunner' ? 'gunner' : 'husk') : d.model, d.model, d.height * e.scale, { tint: d.tint ?? (e.boss?.id === 'foreman' ? '#ffb08a' : undefined), elite, gild: e.boss?.id === 'choir' }, d.float);
    if (e.boss?.id === 'choir') { const halo = new T.Mesh(new T.TorusGeometry(1.5, 0.07, 8, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#ff4d7a').multiplyScalar(2.2), toneMapped: false })); halo.position.y = d.height + 0.7; a.root.add(halo); }
    if (elite) { const r = new T.Mesh(new T.RingGeometry(e.r + 0.25, e.r + 0.34, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: elite, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); r.position.y = 0.04; a.root.add(r); }
    this.scene.add(a.root); this.actors.set(e.id, a);
    return a;
  }
  sync(sim: Sim, dt: number) {
    this.time += dt;
    const h = this.hero, near = (o: { x: number; z: number }, r = 26) => Math.abs(o.x - sim.x) < r && Math.abs(o.z - sim.z) < r;
    // hero
    h.root.position.set(sim.x, 0, sim.z); let da = ((sim.face - h.root.rotation.y) % 6.283 + 9.425) % 6.283 - 3.1416; h.root.rotation.y += da * Math.min(1, dt * 22 + (dt ? 0 : 1));
    const w = sim.hero.gear.weapon, kind = sim.stats.kind; h.hold(kind, w ? RARITY[w.rarity].color === '#c3ccd6' ? '#5fe6ff' : RARITY[w.rarity].color : '#5fe6ff');
    const act = sim.act, key = sim.dead ? 'dead' : act ? `${act.kind}${act.hits ? '' : ''}` : sim.moving ? 'run' : 'idle';
    if (sim.dead) { if (this.heroAnim !== 'dead') h.play('death', 1.8, true); }
    else if (act && act.t <= dt * 1.5 + 0.02 && this.last !== `${sim.time}`) { if (act.kind === 'attack') h.play(kind === 'pistol' ? 'shoot' : 'slash', act.dur, true); else if (act.kind === 'dodge') h.play('dodge', act.dur + 0.1, true); else h.play(act.kind === 'blink' ? 'slash' : 'cast', 0.32, true); }
    else if (!act) { h.play(sim.moving ? 'run' : kind === 'pistol' ? 'idlePistol' : 'idle'); if (sim.moving) h.speed(sim.stats.speed / 5.4 * (sim.over > 0 ? 1.3 : 1)); }
    this.heroAnim = key; this.last = `${sim.time}`;
    h.flash(sim.flash > 0 ? 1 : 0, 0xff2a2a); h.update(dt);
    this.ring.position.set(sim.x, 0.05, sim.z); this.ring.visible = !sim.dead; ((this.ring.material as T.MeshBasicMaterial).color).set(sim.over > 0 ? '#ff5c7a' : sim.inv > 0 ? '#ffffff' : '#5ff0ff');
    // enemies
    const live = new Set<number>();
    for (const e of sim.enemies) {
      if (!near(e, 24)) { const a = this.actors.get(e.id); if (a) a.root.visible = false; live.add(e.id); continue; }
      live.add(e.id);
      const a = this.actors.get(e.id) ?? this.addEnemy(e); a.root.visible = true;
      const float = e.def.float ? 0.55 + Math.sin(a.bob * 2) * 0.14 : 0;
      let y = float; if (e.state === 'act' && e.def.attack === 'leap') y = Math.sin(Math.min(1, e.t / e.dur) * Math.PI) * 2;
      if (e.state === 'dead') { y = Math.max(0, float - e.t * 2) - Math.max(0, e.t - 3.2) * 0.9; if (e.def.float || e.def.attack === 'explode') a.root.scale.setScalar(Math.max(0.01, 1 - e.t * 2.6)); }
      a.root.position.set(e.x, y, e.z); da = ((e.face - a.root.rotation.y) % 6.283 + 9.425) % 6.283 - 3.1416; a.root.rotation.y += da * Math.min(1, dt * 14 + (dt ? 0 : 1));
      if (this.seen[e.id] !== e.animN) { this.seen[e.id] = e.animN; a.play(e.anim, e.animDur, true); }
      if (e.anim === 'run') a.speed((e.slow > 0 ? 0.5 : 1) * Math.max(0.8, e.speed / 3.6));
      const wind = e.state === 'windup' && Math.sin(e.t * 26) > 0.2;
      a.flash(e.flash > 0 ? 1.1 : wind ? 0.35 : 0, e.flash > 0 ? (e.shield > 0 ? 0x7f8dff : 0xffffff) : 0xff3322);
      a.update(dt);
    }
    for (const [id, a] of this.actors) if (!live.has(id)) { a.dispose(); this.actors.delete(id); }
    for (const n of this.npcs) n.update(dt);
    // usables, drops, shots, drones
    const keep = new Set<number>(sim.props.filter(p => !p.gone).map(p => p.id));
    for (const u of sim.usables) { keep.add(u.id); if (!this.things.has(u.id)) this.addUsable(u); const g = this.things.get(u.id)!; const o = g.getObjectByName('spin'); if (o) { o.rotation.y = this.time * 1.5; o.visible = !u.used; } if (u.kind === 'chest' && u.used && g.children[0]) { const lid = g.children[0].children.at(-1)!; if (!lid.userData.open) { lid.userData.open = true; lid.position.y += 0.18; lid.position.z -= 0.3; lid.rotation.x = -0.75; } } }
    for (const q of sim.drops) {
      keep.add(q.id); let g = this.things.get(q.id);
      if (!g) {
        g = new T.Group(); const c = q.kind === 'item' ? RARITY[q.item!.rarity].color : q.kind === 'cells' ? '#54ff9a' : '#ffc46b';
        const m = new T.Mesh(q.kind === 'item' ? new T.OctahedronGeometry(0.2) : q.kind === 'cells' ? new T.SphereGeometry(0.17, 12, 8) : new T.CylinderGeometry(0.1, 0.1, 0.06, 6), new T.MeshStandardMaterial({ color: q.kind === 'scrap' ? 0xc99544 : 0x111111, metalness: 0.8, roughness: 0.3, emissive: c, emissiveIntensity: q.kind === 'scrap' ? 0.5 : 1.9 })); m.name = 'spin'; g.add(m);
        if (q.kind === 'item' && q.item!.rarity >= 1) { const b = new T.Mesh(new T.CylinderGeometry(0.05, 0.13, [0, 1.6, 4, 9][q.item!.rarity], 10, 1, true), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.6), transparent: true, opacity: q.item!.rarity === 1 ? 0.25 : 0.5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); b.position.y = [0, 0.8, 2, 4.5][q.item!.rarity]; g.add(b); }
        this.level.add(g); this.things.set(q.id, g);
      }
      g.position.set(q.x, 0, q.z); const m = g.getObjectByName('spin')!; m.position.y = 0.4 + Math.sin(this.time * 3 + q.id) * 0.06 + Math.max(0, Math.sin(Math.min(1, q.age * 2.4) * Math.PI)) * 1.3; m.rotation.y = this.time * 2 + q.id;
    }
    for (const s of sim.shots) {
      keep.add(s.id); let g = this.things.get(s.id);
      if (!g) { g = new T.Mesh(s.kind === 'orb' ? new T.SphereGeometry(s.r, 10, 8) : new T.CapsuleGeometry(0.06, 0.7, 3, 8).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(s.color).multiplyScalar(2.6), toneMapped: false })); this.level.add(g); this.things.set(s.id, g); }
      g.position.set(s.x, 1.05, s.z); g.rotation.y = Math.atan2(s.vx, s.vz);
    }
    for (const o of sim.drones) { keep.add(o.id); let g = this.things.get(o.id); if (!g) { const a = new Actor('Enemy_EyeDrone', 'Enemy_EyeDrone', 0.5, { tint: '#4dffa0' }); g = a.root; this.level.add(g); this.things.set(o.id, g); this.fx.burst(o.x, 1.6, o.z, '#7dffb0', 14, 3); } g.position.set(o.x, 1.75 + Math.sin(this.time * 4 + o.id) * 0.1, o.z); g.rotation.y = sim.face; }
    for (const [id, g] of this.things) if (!keep.has(id)) { g.removeFromParent(); this.things.delete(id); }
    // zones
    const zs = new Set<number>();
    for (const z of sim.zones) {
      zs.add(z.id); let m = this.zones.get(z.id);
      if (!m) { m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), zoneMat(z.shape, z.color)); m.position.y = 0.07 + (z.id % 7) * 0.003; this.scene.add(m); this.zones.set(z.id, m); if (z.shape === 'line') (m.material as T.ShaderMaterial).uniforms.asp.value = z.len / 2 / z.r; }
      const active = z.t >= z.delay; (m.material as T.ShaderMaterial).uniforms.p.value = Math.min(1, z.t / z.delay);
      if (z.shape === 'circle') { m.position.x = z.x; m.position.z = z.z; m.scale.set(z.r, 1, z.r); } else { m.position.x = z.x + Math.sin(z.a) * z.len / 2; m.position.z = z.z + Math.cos(z.a) * z.len / 2; m.rotation.y = z.a + Math.PI; m.scale.set(z.r * (active ? 1.15 : 1), 1, z.len / 2); m.position.y = active ? 0.9 : 0.08; }
    }
    for (const [id, m] of this.zones) if (!zs.has(id)) { m.removeFromParent(); (m.material as T.Material).dispose(); m.geometry.dispose(); this.zones.delete(id); }
    // light, camera
    const spots = [...this.lampSpots].sort((a, b) => a.distanceToSquared(this.hero.root.position) - b.distanceToSquared(this.hero.root.position));
    this.pool.forEach((l, i) => { const s = spots[i]; if (s) { if (l.position.distanceToSquared(s) > 0.01) { l.position.copy(s); l.intensity = 0; } l.intensity += (24 - l.intensity) * Math.min(1, dt * 5); } else l.intensity = 0; });
    this.lamp.position.set(sim.x + 0.8, 4.2, sim.z + 0.8);
    const t = new T.Vector3(sim.x, 0.6, sim.z), foe = sim.enemies.find(e => e.boss && e.state !== 'sleep' && e.state !== 'dead');
    // Lean toward an active boss so tall ones stay in frame.
    if (foe) t.add(new T.Vector3(foe.x - sim.x, 0, foe.z - sim.z).multiplyScalar(0.4).clampLength(0, 3.2)).add(new T.Vector3(-1, 0, -1));
    this.look.lerp(t, dt ? 1 - Math.exp(-9 * dt) : 1);
    this.wide += ((foe ? 1.3 : 1) - this.wide) * Math.min(1, dt * 1.5);
    const sh = this.fx.shake * this.fx.shake * 2.2, jit = () => (Math.random() - 0.5) * sh;
    this.cam.position.copy(this.look).addScaledVector(OFFSET, this.zoom * this.wide).add(new T.Vector3(jit(), jit(), jit())); this.cam.lookAt(this.look.x, this.look.y, this.look.z);
    this.sun.position.set(this.look.x - 7, 19, this.look.z + 5); this.sun.target.position.copy(this.look); this.fx.update(dt);
  }
  marker(x: number, z: number, on: boolean) { this.aim.visible = on; this.aim.position.set(x, 0.06, z); }
  handle(e: Ev, sim: Sim) {
    const f = this.fx, x = e.x ?? 0, z = e.z ?? 0;
    switch (e.t) {
      case 'dmg': f.burst(x, 1.1, z, e.crit ? '#ffd24a' : '#ffb27a', e.crit ? 12 : 6, e.crit ? 7 : 5, 0.055); if (e.big || e.crit) f.shake = Math.max(f.shake, 0.16); break;
      case 'swing': if (e.kind === 'pistol') { f.burst(x + Math.sin(e.a!) * 0.9, 1.15, z + Math.cos(e.a!) * 0.9, '#7fe9ff', 4, 3, 0.05, { life: 0.2 }); f.light(x + Math.sin(e.a!), 1.4, z + Math.cos(e.a!), '#7fe9ff', 22, 0.09); } else { const c = sim.hero.gear.weapon?.rarity ? RARITY[sim.hero.gear.weapon.rarity].color : '#5fe6ff'; f.slash(x, z, e.a!, e.kind === 'hammer' ? 3.4 : 2.9, c, e.n === 1, e.kind === 'hammer' ? 1.15 : e.n === 2 ? 1.25 : 1); if (e.kind === 'hammer') { f.ring(x + Math.sin(e.a!) * 1.8, z + Math.cos(e.a!) * 1.8, 1.9, c, 0.3); f.shake = Math.max(f.shake, 0.18); } } break;
      case 'kill': f.burst(x, 1, z, '#ff8a4a', e.big ? 40 : 16, e.big ? 9 : 6, 0.09); f.burst(x, 0.9, z, '#3a3f4a', e.big ? 24 : 9, 5, 0.12, { glow: 1, life: 0.9 }); f.light(x, 1.5, z, '#ff8a4a', e.big ? 90 : 28, 0.25); break;
      case 'nova': f.ring(x, z, e.r!, e.color!, 0.5); f.ring(x, z, e.r! * 0.7, '#ffffff', 0.35); f.burst(x, 0.5, z, e.color!, 34, 12, 0.08, { g: 3, life: 0.45, up: 0.4 }); f.light(x, 2, z, e.color!, 110, 0.4); f.shake = Math.max(f.shake, 0.28); break;
      case 'bolt': f.bolt(x, z, e.x2!, e.z2!); break;
      case 'boom': f.boom(x, z, e.r!, e.color!); break;
      case 'land': if (e.kind === 'lance') { f.pillar(x, z, e.r! * 0.75, e.color!); f.boom(x, z, e.r!, e.color!); f.shake = 0.5; } else if (e.kind === 'beam') { f.light(x, 2, z, e.color!, 60, 0.4); } else if (Math.hypot(x - sim.x, z - sim.z) < 22) { f.ring(x, z, e.r!, e.color!, 0.35); f.burst(x, 0.3, z, e.color!, 18, e.r! * 3, 0.1); f.shake = Math.max(f.shake, e.r! > 3 ? 0.36 : 0.16); if (e.kind === 'mortar') f.pillar(x, z, 0.35, e.color!, 0.25, 9); } break;
      case 'spark': f.burst(x, 1.05, z, e.color!, 6, 4, 0.05, { life: 0.25 }); break;
      case 'eshot': f.burst(x, 1.2, z, '#ff7a4a', 3, 2, 0.05, { life: 0.2 }); break;
      case 'break': f.burst(x, 0.6, z, e.kind === 'barrel' ? '#ff8a3c' : '#5a6270', 22, 6, 0.12, { glow: e.kind === 'barrel' ? 2 : 1, life: 0.8 }); break;
      case 'dodge': f.burst(x, 0.3, z, '#5ff0ff', 8, 3, 0.05, { life: 0.3 }); break;
      case 'cast': if (e.kind === 'blink') { f.burst(x, 1, z, '#b58cff', 26, 6, 0.08, { g: 0, life: 0.5 }); f.light(x, 2, z, '#b58cff', 70, 0.35); } break;
      case 'hurt': f.burst(x, 1.1, z, '#ff3b3b', e.big ? 14 : 6, 5, 0.06); f.shake = Math.max(f.shake, e.big ? 0.42 : 0.2); break;
      case 'heal': f.ring(x, z, 1.8, '#54ff9a', 0.6); f.burst(x, 0.4, z, '#54ff9a', 22, 2, 0.06, { g: -3, life: 0.9 }); break;
      case 'level': f.pillar(x, z, 1.3, '#ffd98a', 1.3, 12); f.ring(x, z, 5, '#ffd98a', 0.8); f.burst(x, 0.6, z, '#ffd98a', 50, 6, 0.08, { g: -1, life: 1.2 }); f.light(x, 3, z, '#ffd98a', 140, 1); break;
      case 'shieldbreak': f.ring(x, z, 1.8, '#7f8dff', 0.35); f.burst(x, 1.1, z, '#7f8dff', 20, 6, 0.09); break;
      case 'mend': f.burst(x, 0.8, z, '#5dff9c', 4, 1, 0.05, { g: -2 }); break;
      case 'summon': f.pillar(x, z, 0.7, '#ff5a3c', 0.5, 8); break;
      case 'phase': f.ring(x, z, 8, '#ff3d6e', 0.8); f.shake = 0.6; break;
      case 'bossdead': for (let i = 0; i < 4; i++) f.ring(x, z, 4 + i * 3, i % 2 ? '#8a6a4a' : '#ffb45e', 0.6 + i * 0.25); f.burst(x, 2, z, '#ffb45e', 160, 14, 0.14, { life: 1.4 }); f.light(x, 3, z, '#ffb45e', 130, 1.2); f.shake = 0.9; break;
      case 'drop': if ((e.n ?? 0) >= 2) { f.pillar(x, z, 0.4, RARITY[e.n as 2].color, 0.8, 12); f.ring(x, z, 1.6, RARITY[e.n as 2].color, 0.6); } break;
      case 'cells': f.burst(x, 0.8, z, '#54ff9a', 8, 2, 0.05, { g: -2 }); break;
    }
  }
  screen(x: number, y: number, z: number): { x: number; y: number } | null { const v = new T.Vector3(x, y, z).project(this.cam); return v.z > 1 ? null : { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  ground(px: number, py: number, h = 0): { x: number; z: number } { const v = new T.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(this.cam).sub(this.cam.position), t = (h - this.cam.position.y) / v.y; return { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t }; }
  render() { if (this.quality === 'high') this.composer.render(); else this.r.render(this.scene, this.cam); }
  get modelsReady() { return models.size > 0; }
}
