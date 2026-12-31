import { BOSSES, ELITE_NAMES, ENEMIES, TRAITS, type BossDef, type BossMove, type EnemyDef, type Trait } from '../data/enemies';
import { SKILLS, type SkillId } from '../data/skills';
import { bossOf, FINAL_FLOOR, isBossFloor } from '../data/sectors';
import { CELL, cellOf, clearLine, flood, makeDungeon, makeHub, mid, walkable, type Dungeon, type Prop } from './dungeon';
import { derive, gainXp, addToBag, skillPower, syncQuest, type Hero, type Stats } from './hero';
import { armorGrowth, makeItem, rollRarity, type Item } from './items';
import { int, makeRng, pick, range, weighted, type Rng } from './rng';

export interface Ev { t: string; x?: number; z?: number; x2?: number; z2?: number; r?: number; n?: number; crit?: boolean; hero?: boolean; id?: number; a?: number; color?: string; text?: string; kind?: string; big?: boolean }
export interface Enemy {
  id: number; def: EnemyDef; boss?: BossDef; traits: Trait[]; name: string; x: number; z: number; face: number; hp: number; max: number; dmg: number; speed: number; r: number; scale: number;
  state: 'sleep' | 'chase' | 'windup' | 'act' | 'recover' | 'dead'; t: number; dur: number; cd: number; slow: number; kx: number; kz: number; shield: number; flash: number; pack: number; strafe: number;
  anim: string; animN: number; animDur: number; tx: number; tz: number; hitOnce: boolean; move: BossMove | null; step: number; phase: number; count: number; mend: number; minion?: boolean;
}
export interface Shot { id: number; x: number; z: number; vx: number; vz: number; r: number; dmg: number; hero: boolean; life: number; color: string; kind: 'bolt' | 'orb' | 'drone' }
/** A telegraphed (hurtsHero) or friendly area that lands when t reaches delay; `linger` keeps ticking. */
export interface Zone { id: number; shape: 'circle' | 'line'; x: number; z: number; r: number; len: number; a: number; t: number; delay: number; dmg: number; hero: boolean; linger: number; tick: number; color: string; kind: string; spin: number }
export interface Drop { id: number; x: number; z: number; kind: 'item' | 'scrap' | 'cells'; item?: Item; n: number; age: number }
export interface Usable { id: number; kind: 'chest' | 'log' | 'lift' | 'vesna' | 'oko' | 'exitlift'; x: number; z: number; rot: number; used: boolean; label: string }
export interface Drone { id: number; x: number; z: number; t: number; cd: number; a: number }
export interface Input { mx: number; mz: number; aimX: number; aimZ: number; attack: boolean; skill: SkillId | null; dodge: boolean; heal: boolean }
export const noInput = (): Input => ({ mx: 0, mz: 0, aimX: 0, aimZ: 0, attack: false, skill: null, dodge: false, heal: false });
export type Order = { kind: 'move'; x: number; z: number } | { kind: 'attack'; id: number } | { kind: 'use'; id: number } | { kind: 'take'; id: number } | null;
interface Act { kind: 'attack' | 'cast' | 'dodge' | 'blink'; t: number; dur: number; at: number; done: boolean; a: number; hits: Set<number>; skill?: SkillId }

const TAU = Math.PI * 2;
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const angDiff = (a: number, b: number) => Math.abs(((((a - b) % TAU) + TAU * 1.5) % TAU) - Math.PI);
const turn = (from: number, to: number, max: number) => { const d = (((to - from) % TAU) + TAU * 1.5) % TAU - Math.PI; return from + Math.max(-max, Math.min(max, d)); };
export const hpScale = (f: number) => (f <= 1 ? 0.88 : Math.pow(1.36, f - 1));
export const dmgScale = (f: number) => (f <= 1 ? 0.68 : Math.pow(1.21, f - 1));
export const MAX_POTIONS = 4;

export class Sim {
  d: Dungeon; r: Rng; events: Ev[] = []; enemies: Enemy[] = []; shots: Shot[] = []; zones: Zone[] = []; drops: Drop[] = []; usables: Usable[] = []; drones: Drone[] = [];
  props: (Prop & { id: number; hp: number; gone: boolean })[] = [];
  x: number; z: number; face = 0; hp: number; energy = 100; act: Act | null = null; combo = 0; moving = false; dead = false; inv = 0; hurtT = 9; flash = 0;
  cds: Record<SkillId, number> = { nova: 0, blink: 0, arc: 0, drone: 0, lance: 0, overdrive: 0 }; dodgeCd = 0; over = 0; potions = 3; potionXp = 0; healT = 0;
  stats: Stats; order: Order = null; time = 0; bossDead = false; combat = 0; stop = 0;
  private uid = 1; private field: Int16Array<ArrayBufferLike>; private fieldT = 0; private goal: Int16Array<ArrayBufferLike>; private goalKey = '';

  constructor(public hero: Hero, public floor: number, seed: number) {
    this.r = makeRng(seed ^ 0x5bd1e995);
    this.d = floor <= 0 ? makeHub() : makeDungeon(seed, floor);
    this.stats = derive(hero);
    this.hp = this.stats.life;
    this.x = this.d.start.x; this.z = this.d.start.z;
    this.field = flood(this.d, this.x, this.z);
    this.goal = new Int16Array(this.field.length);
    this.props = this.d.props.map(p => ({ ...p, id: this.uid++, hp: p.kind === 'barrel' ? 1 : p.kind.startsWith('crate') ? 2 : Infinity, gone: false }));
    const use = (kind: Usable['kind'], x: number, z: number, label: string, rot = 0) => this.usables.push({ id: this.uid++, kind, x, z, rot, used: false, label });
    if (this.d.hub) {
      use('lift', this.d.exit.x, this.d.exit.z, 'Lift');
      for (const n of this.d.npcs) use(n.id, n.x, n.z, n.id === 'vesna' ? 'Vesna' : 'Oko', n.rot);
      this.face = Math.PI;
    } else {
      if (!this.d.bossRoom) use('exitlift', this.d.exit.x, this.d.exit.z, 'Lift down');
      for (const c of this.d.chests) use('chest', c.x, c.z, 'Supply chest', c.rot);
      if (this.d.log && !hero.progress.logs.includes(floor)) use('log', this.d.log.x, this.d.log.z, 'Crew log');
      this.populate();
    }
  }
  emit(e: Ev) { if (this.events.length < 600) this.events.push(e); }
  refresh() { const old = this.stats.life; this.stats = derive(this.hero); this.hp = Math.min(this.stats.life, this.dead ? 0 : Math.max(1, this.hp * this.stats.life / old)); }

  // ---------- population ----------
  spawn(def: EnemyDef, x: number, z: number, o: { elite?: boolean; boss?: BossDef; pack?: number; minion?: boolean; awake?: boolean } = {}): Enemy {
    const r = this.r, traits: Trait[] = [];
    if (o.elite) { const pool = [...TRAITS]; for (let i = 0; i < (this.floor >= 5 ? 2 : 1); i++) traits.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); }
    const hp = def.hp * hpScale(this.floor) * (o.elite ? 3.2 : 1) * (o.boss ? 2.5 : 1);
    const e: Enemy = {
      id: this.uid++, def, boss: o.boss, traits, name: o.elite ? `${pick(r, ELITE_NAMES)} the ${def.name}` : def.name, x, z, face: r() * TAU, hp, max: hp,
      dmg: def.dmg * dmgScale(this.floor) * (o.elite ? 1.25 : o.boss ? 1.6 : 1), speed: def.speed * (traits.includes('Swift') ? 1.4 : 1) * range(r, 0.92, 1.08), r: def.radius * (o.elite ? 1.2 : 1), scale: o.elite ? 1.25 : 1,
      state: o.awake ? 'chase' : 'sleep', t: 0, dur: 0, cd: range(r, 0.2, 1.2), slow: 0, kx: 0, kz: 0, shield: traits.includes('Shielded') ? hp * 0.35 : 0, flash: 0, pack: o.pack ?? -1, strafe: r() < 0.5 ? 1 : -1,
      anim: 'idle', animN: 0, animDur: 0, tx: x, tz: z, hitOnce: false, move: null, step: 0, phase: 0, count: 0, mend: 0, minion: o.minion,
    };
    this.enemies.push(e);
    return e;
  }
  private populate() {
    const r = this.r, f = this.floor;
    const kinds = Object.values(ENEMIES).filter(e => e.from <= f);
    let pack = 0;
    for (const room of this.d.rooms) {
      if (room.dist < 3 || room === this.d.bossRoom) continue;
      const area = room.w * room.h, packs = area >= (f === 1 ? 20 : 16) ? 2 : 1;
      for (let i = 0; i < packs; i++) {
        const def = weighted(r, kinds, k => k.weight * (k.from >= f - 1 ? 1.4 : 1));
        const px = range(r, room.x + 0.8, room.x + room.w - 0.8) * CELL, pz = range(r, room.y + 0.8, room.y + room.h - 0.8) * CELL;
        const n = int(r, ...def.pack) + (f > FINAL_FLOOR ? 1 : 0);
        const put = (d: EnemyDef, elite = false) => { for (let k = 0; k < 12; k++) { const x = px + range(r, -3, 3), z = pz + range(r, -3, 3); if (walkable(this.d, x, z) && !this.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + d.radius)) { this.spawn(d, x, z, { elite, pack }); return; } } };
        for (let k = 0; k < n; k++) put(def);
        // Mixed packs are more interesting to fight than single-type ones.
        if (def.id !== 'husk' && r() < 0.6) for (let k = 0; k < 3; k++) put(ENEMIES.husk);
        if (r() < (f === 1 ? 0.12 : 0.22)) put(weighted(r, kinds.filter(k => k.attack !== 'explode'), k => k.weight), true);
        pack++;
      }
    }
    if (this.d.bossRoom) { const b = BOSSES[bossOf(f)]; const e = this.spawn(b, this.d.exit.x, this.d.exit.z, { boss: b }); e.cd = 1.5; }
  }

  // ---------- movement ----------
  private collide(o: { x: number; z: number }, r: number, props = true) {
    const cx = cellOf(o.x), cz = cellOf(o.z), d = this.d;
    for (const pass of [0, 1]) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      // Sides before corners, so sliding along a wall never catches on a cell corner.
      if ((i !== 0 && j !== 0) !== (pass === 1)) continue;
      const gx = cx + i, gz = cz + j;
      if (gx >= 0 && gz >= 0 && gx < d.size && gz < d.size && d.cells[gz * d.size + gx]) continue;
      const nx = Math.max(gx * CELL, Math.min(o.x, (gx + 1) * CELL)), nz = Math.max(gz * CELL, Math.min(o.z, (gz + 1) * CELL));
      const dx = o.x - nx, dz = o.z - nz, l = Math.hypot(dx, dz);
      if (l < r && l > 0) { o.x = nx + (dx / l) * r; o.z = nz + (dz / l) * r; }
    }
    if (props) for (const p of this.props) if (!p.gone) {
      const dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz), m = r + p.r;
      if (l < m) { const k = l || 1; o.x = p.x + ((l ? dx : 1) / k) * m; o.z = p.z + (dz / k) * m; }
    }
  }
  /** Moves in small steps so nothing can pass through a wall. */
  private step(o: { x: number; z: number }, dx: number, dz: number, r: number, props = true) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.35));
    for (let i = 0; i < n; i++) { const px = o.x, pz = o.z; o.x += dx / n; o.z += dz / n; this.collide(o, r, props); if (!walkable(this.d, o.x, o.z)) { o.x = px; o.z = pz; } }
  }
  private steer(f: Int16Array, x: number, z: number, tx: number, tz: number, pad: number): number {
    if (clearLine(this.d, x, z, tx, tz, pad)) return Math.atan2(tx - x, tz - z);
    const s = this.d.size, cx = cellOf(x), cz = cellOf(z);
    let best = f[cz * s + cx], bx = cx, bz = cz;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = f[(cz + j) * s + cx + i]; if (c >= 0 && c < best) { best = c; bx = cx + i; bz = cz + j; } }
    return Math.atan2(mid(bx) - x, mid(bz) - z);
  }

  // ---------- damage ----------
  roll(mult: number, skill = false) {
    const s = this.stats, crit = this.r() * 100 < s.crit;
    let n = s.dmg * mult * range(this.r, 0.9, 1.1);
    if (skill) n *= 1 + s.skill / 100;
    if (this.over > 0) n *= 1.35;
    if (crit) { n *= 1 + s.critDmg / 100; if (s.powers.has('feedback')) for (const k in this.cds) this.cds[k as SkillId] = Math.max(0, this.cds[k as SkillId] - 0.4); }
    return { n, crit };
  }
  strike(e: Enemy, mult: number, o: { skill?: boolean; push?: number; from?: { x: number; z: number }; proc?: boolean; big?: boolean } = {}) {
    if (e.state === 'dead') return;
    const { n, crit } = this.roll(mult, o.skill);
    const from = o.from ?? this;
    let left = n;
    if (e.shield > 0) { const a = Math.min(e.shield, left); e.shield -= a; left -= a; if (e.shield <= 0) this.emit({ t: 'shieldbreak', x: e.x, z: e.z }); }
    e.hp -= left;
    e.flash = 0.12;
    if (e.state === 'sleep') this.wake(e);
    const l = dist(e, from) || 1, push = (o.push ?? 2) / (e.boss ? 12 : e.def.radius > 0.7 ? 2.5 : 1);
    e.kx += ((e.x - from.x) / l) * push; e.kz += ((e.z - from.z) / l) * push;
    this.emit({ t: 'dmg', x: e.x, z: e.z, n, crit, id: e.id, big: o.big });
    if (!o.skill || this.r() < 0.35) { this.hp = Math.min(this.stats.life, this.hp + this.stats.loh); this.energy = Math.min(100, this.energy + (o.skill ? 0 : this.stats.kind === 'hammer' ? 5 : 3)); }
    if (e.hp <= 0) this.kill(e, o.proc);
    // Small enemies flinch out of a melee windup; big ones and bosses do not.
    else if (crit && e.state === 'windup' && e.def.attack === 'melee') { e.state = 'recover'; e.t = 0; e.dur = 0.35; this.play(e, 'hit', 0.35); }
  }
  private wake(e: Enemy) {
    if (e.state !== 'sleep') return;
    e.state = 'chase';
    if (e.boss) this.emit({ t: 'boss', id: e.id, text: e.name });
    for (const o of this.enemies) if (o.state === 'sleep' && o.pack === e.pack && e.pack >= 0) o.state = 'chase';
  }
  private kill(e: Enemy, proc = false) {
    e.state = 'dead'; e.t = 0; e.hp = 0;
    this.play(e, 'death', 1.2);
    this.emit({ t: 'kill', x: e.x, z: e.z, id: e.id, big: !!e.boss || e.traits.length > 0, kind: e.def.id });
    const h = this.hero, elite = e.traits.length > 0;
    h.kills++;
    if (++this.potionXp >= 11 && this.potions < MAX_POTIONS) { this.potionXp = 0; this.potions++; this.emit({ t: 'potion' }); }
    // Killing far below your level is worth little, so farming floor 1 never beats going deeper.
    const over = Math.max(0, h.level - (this.floor * 1.8 + 3));
    const ups = gainXp(h, e.def.xp * Math.pow(1.3, this.floor - 1) * (elite ? 4 : 1) * (e.minion ? 0.3 : 1) / (1 + over * 0.35));
    if (ups) { this.refresh(); this.hp = this.stats.life; this.energy = 100; this.emit({ t: 'level', x: this.x, z: this.z, n: h.level }); }
    if (this.stats.powers.has('detonate') && !proc) { this.emit({ t: 'boom', x: e.x, z: e.z, r: 2.8, color: '#ff9a3c' }); for (const o of this.enemies) if (o !== e && o.state !== 'dead' && dist(o, e) < 2.8 + o.r) this.strike(o, 0.6, { from: e, proc: true, skill: true }); }
    if (e.traits.includes('Volatile')) this.zone({ x: e.x, z: e.z, r: 3, delay: 1, dmg: e.dmg * 1.2, kind: 'boom', color: '#ff5a2a' });
    this.loot(e, elite);
    if (e.boss) {
      this.bossDead = true;
      this.zones = this.zones.filter(z => z.hero); this.shots = this.shots.filter(s => s.hero);
      for (const o of this.enemies) if (o.state !== 'dead' && o.minion) this.kill(o, true);
      const p = h.progress;
      const firstKill = this.floor <= FINAL_FLOOR && !p.bosses.includes(e.boss.id);
      if (firstKill) p.bosses.push(e.boss.id);
      if (syncQuest(p)) this.emit({ t: 'quest' });
      p.maxFloor = Math.max(p.maxFloor, this.floor + 1);
      this.usables.push({ id: this.uid++, kind: 'exitlift', x: this.d.exit.x, z: this.d.exit.z, rot: 0, used: false, label: 'Lift down' });
      this.emit({ t: 'bossdead', x: e.x, z: e.z, text: e.name });
    }
  }
  private loot(e: Enemy, elite: boolean) {
    const r = this.r, f = this.floor, find = this.stats.find;
    if (e.minion) { if (r() < 0.12) this.drop(e, { kind: 'cells', n: 0.15 }); return; }
    if (e.boss) {
      const first = !this.hero.progress.bosses.includes(e.boss.id);
      this.drop(e, { kind: 'item', item: makeItem(r, f + 1, first || r() < 0.3 ? 3 : 2) });
      this.drop(e, { kind: 'item', item: makeItem(r, f + 1, 2, { slot: 'weapon', kind: this.stats.kind }) });
      for (let i = 0; i < 3; i++) this.drop(e, { kind: 'item', item: makeItem(r, f, Math.max(1, rollRarity(r, find + 60, f)) as 1) });
      for (let i = 0; i < 6; i++) this.drop(e, { kind: 'scrap', n: int(r, 8, 14) * (1 + f * 0.5) });
      return;
    }
    const n = elite ? int(r, 1, 2) : r() < 0.13 ? 1 : 0;
    for (let i = 0; i < n; i++) this.drop(e, { kind: 'item', item: makeItem(r, f, elite ? (Math.max(1, rollRarity(r, find + 80, f)) as 1) : rollRarity(r, find, f)) });
    if (elite || r() < 0.4) this.drop(e, { kind: 'scrap', n: int(r, 3, 7) * (1 + f * 0.5) * (elite ? 3 : 1) });
    if (elite || r() < 0.13) this.drop(e, { kind: 'cells', n: 0.2 });
  }
  drop(at: { x: number; z: number }, d: Omit<Drop, 'id' | 'x' | 'z' | 'age'> | { kind: Drop['kind']; n?: number; item?: Item }) {
    for (let i = 0; i < 10; i++) {
      const a = this.r() * TAU, l = range(this.r, 0.3, 1.8 + i * 0.1), x = at.x + Math.sin(a) * l, z = at.z + Math.cos(a) * l;
      if (!walkable(this.d, x, z) && i < 9) continue;
      const o: Drop = { id: this.uid++, x: walkable(this.d, x, z) ? x : at.x, z: walkable(this.d, x, z) ? z : at.z, kind: d.kind, item: d.item, n: Math.round((d.n ?? 1) * 100) / 100, age: 0 };
      if (o.kind === 'scrap') o.n = Math.round(o.n);
      this.drops.push(o);
      this.emit({ t: 'drop', x: o.x, z: o.z, n: o.item?.rarity ?? -1, id: o.id });
      return;
    }
  }
  hurt(n: number, from?: { x: number; z: number }) {
    if (this.dead || this.inv > 0) return;
    const s = this.stats;
    // Armour is judged against the floor's own growth: matching gear always blocks about the same share.
    n *= 1 - s.armor / (s.armor + 62 * armorGrowth(Math.max(1, this.floor)));
    if (s.powers.has('bulwark') && this.hp < s.life * 0.35) n *= 0.55;
    n = Math.max(1, n * range(this.r, 0.92, 1.08));
    this.hp -= n; this.hurtT = 0; this.flash = 0.15; this.combat = 4;
    this.emit({ t: 'hurt', x: this.x, z: this.z, n, x2: from?.x, z2: from?.z, big: n > s.life * 0.2 });
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true; this.order = null; this.act = null; this.hero.deaths++;
      this.hero.scrap = Math.floor(this.hero.scrap * 0.9);
      this.emit({ t: 'dead', x: this.x, z: this.z });
    }
  }
  zone(z: Partial<Zone> & { x: number; z: number; r: number; delay: number; dmg: number }) {
    this.zones.push({ id: this.uid++, shape: 'circle', len: 0, a: 0, t: 0, hero: false, linger: 0, tick: 0, color: '#ff3b3b', kind: 'boom', spin: 0, ...z });
  }
  private shoot(x: number, z: number, a: number, speed: number, dmg: number, hero: boolean, color: string, kind: Shot['kind'] = 'bolt', r = 0.22, life = 2.4) {
    this.shots.push({ id: this.uid++, x: x + Math.sin(a) * 0.7, z: z + Math.cos(a) * 0.7, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, r, dmg, hero, life, color, kind });
  }
  private play(e: Enemy, anim: string, dur = 0) { if (anim === e.anim && !dur) return; e.anim = anim; e.animN++; e.animDur = dur; }
  private inZone(z: Zone, x: number, y: number, r: number) {
    if (z.shape === 'circle') return Math.hypot(x - z.x, y - z.z) < z.r + r * 0.6;
    const dx = x - z.x, dz = y - z.z, along = dx * Math.sin(z.a) + dz * Math.cos(z.a), side = Math.abs(dx * Math.cos(z.a) - dz * Math.sin(z.a));
    return along > -r && along < z.len + r && side < z.r + r * 0.6;
  }

  // ---------- hero ----------
  cooldown = (id: SkillId) => SKILLS.find(s => s.id === id)!.cd * (1 - this.stats.cdr / 100);
  canCast(id: SkillId) { return !this.dead && this.hero.ranks[id] > 0 && this.cds[id] <= 0 && this.energy >= SKILLS.find(s => s.id === id)!.cost; }
  private cast(id: SkillId, ax: number, az: number) {
    const s = SKILLS.find(k => k.id === id)!;
    this.energy -= s.cost; this.cds[id] = this.cooldown(id);
    this.face = Math.atan2(ax - this.x, az - this.z);
    const p = s.dmg * skillPower(this.hero, id);
    this.emit({ t: 'cast', kind: id, x: this.x, z: this.z, a: this.face });
    if (id === 'blink') { this.act = { kind: 'blink', t: 0, dur: 0.2, at: 0, done: true, a: this.face, hits: new Set(), skill: id }; this.inv = Math.max(this.inv, 0.3); return; }
    this.act = { kind: 'cast', t: 0, dur: 0.32, at: 0, done: true, a: this.face, hits: new Set(), skill: id };
    if (id === 'nova') { this.emit({ t: 'nova', x: this.x, z: this.z, r: 5, color: s.color }); for (const e of [...this.enemies]) if (e.state !== 'dead' && dist(e, this) < 5 + e.r) { e.slow = 2.5; this.strike(e, p, { skill: true, push: 11 }); } this.breakProps(this.x, this.z, 5); }
    if (id === 'arc') this.chain({ x: this.x, z: this.z }, ax, az, p, 6);
    if (id === 'drone') { const n = this.stats.powers.has('swarm') ? 3 : 1; for (let i = 0; i < n; i++) this.drones.push({ id: this.uid++, x: this.x, z: this.z, t: 10, cd: i * 0.12, a: (i / n) * TAU }); while (this.drones.length > 6) this.drones.shift(); }
    if (id === 'lance') { let dx = ax - this.x, dz = az - this.z; const l = Math.hypot(dx, dz); if (l > 13) { dx *= 13 / l; dz *= 13 / l; } for (let i = 0; i < (this.stats.powers.has('barrage') ? 3 : 1); i++) this.zone({ x: this.x + dx + (i ? range(this.r, -3, 3) : 0), z: this.z + dz + (i ? range(this.r, -3, 3) : 0), r: 3, delay: 0.7 + i * 0.35, dmg: p, hero: true, kind: 'lance', color: s.color }); }
    if (id === 'overdrive') { this.over = 8 + this.hero.ranks.overdrive * 0.5; this.emit({ t: 'nova', x: this.x, z: this.z, r: 3, color: s.color }); }
  }
  private chain(from: { x: number; z: number }, ax: number, az: number, mult: number, n: number, skip?: Enemy, proc = false) {
    const hit = new Set<number>(skip ? [skip.id] : []);
    let at = from;
    for (let i = 0; i < n; i++) {
      const aimed = i === 0 && !skip;
      let best: Enemy | null = null, bd = aimed ? 1e9 : 6.5;
      for (const e of this.enemies) {
        if (e.state === 'dead' || hit.has(e.id) || !clearLine(this.d, at.x, at.z, e.x, e.z)) continue;
        const d = aimed ? (dist(e, this) < 12 ? Math.hypot(e.x - ax, e.z - az) : 1e9) : dist(e, at);
        if (d < bd) { bd = d; best = e; }
      }
      if (!best) { if (aimed) { const a = Math.atan2(ax - from.x, az - from.z); this.emit({ t: 'bolt', x: from.x, z: from.z, x2: from.x + Math.sin(a) * 5, z2: from.z + Math.cos(a) * 5 }); } break; }
      hit.add(best.id);
      this.emit({ t: 'bolt', x: at.x, z: at.z, x2: best.x, z2: best.z });
      at = { x: best.x, z: best.z };
      this.strike(best, mult * Math.pow(0.92, i), { skill: true, push: 1, proc });
    }
  }
  breakProps(x: number, z: number, r: number) {
    for (const p of this.props) if (!p.gone && p.hp !== Infinity && Math.hypot(p.x - x, p.z - z) < r + p.r) {
      if (--p.hp > 0) { this.emit({ t: 'clang', x: p.x, z: p.z }); continue; }
      p.gone = true;
      this.emit({ t: 'break', x: p.x, z: p.z, id: p.id, kind: p.kind });
      if (p.kind === 'barrel') {
        this.emit({ t: 'boom', x: p.x, z: p.z, r: 3.4, color: '#ff8a3c' });
        for (const e of [...this.enemies]) if (e.state !== 'dead' && Math.hypot(e.x - p.x, e.z - p.z) < 3.4 + e.r) this.strike(e, 2.4, { skill: true, push: 9, from: p });
        if (Math.hypot(this.x - p.x, this.z - p.z) < 2.4) this.hurt(8 * dmgScale(this.floor), p);
        this.breakProps(p.x, p.z, 3);
      } else if (this.r() < 0.35) this.drop(p, { kind: 'scrap', n: int(this.r, 2, 5) * (1 + this.floor * 0.4) });
    }
  }
  private primary(a: Act) {
    const k = this.stats.kind, aimed = this.enemies.filter(e => e.state !== 'dead');
    this.emit({ t: 'swing', kind: k, x: this.x, z: this.z, a: a.a, n: this.combo });
    if (k === 'pistol') {
      const n = this.stats.powers.has('split') ? 3 : 1;
      for (let i = 0; i < n; i++) this.shoot(this.x, this.z, a.a + (i - (n - 1) / 2) * 0.16, 27, n > 1 ? 0.62 : 1, true, '#7fe9ff', 'bolt', 0.25, 0.65);
      return;
    }
    const reach = k === 'hammer' ? 3.1 : 2.7, arc = k === 'hammer' ? 1.35 : 1.15;
    let hits = 0, first: Enemy | null = null;
    for (const e of aimed) if (dist(e, this) < reach + e.r && (angDiff(Math.atan2(e.x - this.x, e.z - this.z), a.a) < arc || dist(e, this) < 1)) {
      first ??= e; hits++;
      this.strike(e, 1, { push: k === 'hammer' ? 8 : this.combo === 2 ? 5 : 2.5, big: k === 'hammer' || this.combo === 2 });
    }
    this.breakProps(this.x + Math.sin(a.a) * 1.4, this.z + Math.cos(a.a) * 1.4, 1.1);
    if (hits) { this.stop = k === 'hammer' ? 0.07 : this.combo === 2 ? 0.05 : 0.025; if (first && this.stats.powers.has('chain')) this.chain(first, 0, 0, 0.45, 2, first, true); }
  }
  private updateHero(dt: number, i: Input) {
    const s = this.stats, tick = (v: number) => Math.max(0, v - dt);
    for (const k in this.cds) this.cds[k as SkillId] = tick(this.cds[k as SkillId]);
    this.dodgeCd = tick(this.dodgeCd); this.over = tick(this.over); this.inv = tick(this.inv); this.healT = tick(this.healT); this.hurtT += dt; this.combat = tick(this.combat); this.flash = tick(this.flash);
    this.energy = Math.min(100, this.energy + s.regenE * dt);
    if (this.healT > 0) this.hp = Math.min(s.life, this.hp + s.life * 0.45 * dt / 0.6);
    if (this.dead) return;
    if (i.heal && this.potions > 0 && this.hp < s.life && this.healT <= 0) { this.potions--; this.healT = 0.6; this.emit({ t: 'heal', x: this.x, z: this.z }); }
    const haste = this.over > 0 ? 1.3 : 1;
    let mx = i.mx, mz = i.mz, target: Enemy | null = null, wantAttack = i.attack, ax = i.aimX, az = i.aimZ;
    if (mx || mz) this.order = null;
    const reach = s.kind === 'pistol' ? 11 : s.kind === 'hammer' ? 2.5 : 2.2;
    const o = this.order;
    if (o && !i.attack) {
      let tx = 0, tz = 0, near = 0.25, ok = true;
      if (o.kind === 'move') { tx = o.x; tz = o.z; }
      else if (o.kind === 'attack') { target = this.enemies.find(e => e.id === o.id && e.state !== 'dead') ?? null; if (target) { tx = target.x; tz = target.z; near = reach + target.r - 0.2; } else ok = false; }
      else { const u = (o.kind === 'use' ? this.usables : this.drops).find(q => q.id === o.id); if (u) { tx = u.x; tz = u.z; near = o.kind === 'use' ? 2.2 : 1.1; } else ok = false; }
      const l = Math.hypot(tx - this.x, tz - this.z);
      if (!ok) this.order = null;
      else if (l <= near && (o.kind !== 'attack' || clearLine(this.d, this.x, this.z, tx, tz))) {
        if (o.kind === 'attack') { wantAttack = true; ax = tx; az = tz; }
        else { this.order = null; if (o.kind === 'use') this.use(o.id); else if (o.kind === 'take') this.take(o.id); }
      } else {
        const key = `${cellOf(tx)},${cellOf(tz)}`;
        if (key !== this.goalKey) { this.goalKey = key; flood(this.d, tx, tz, this.goal); }
        const a = this.steer(this.goal, this.x, this.z, tx, tz, 0.42);
        mx = Math.sin(a); mz = Math.cos(a);
      }
    }
    if (i.dodge && this.dodgeCd <= 0 && this.act?.kind !== 'blink' && this.act?.kind !== 'dodge') {
      const a = mx || mz ? Math.atan2(mx, mz) : this.face;
      if (s.powers.has('afterimage')) this.zone({ x: this.x, z: this.z, r: 2.8, delay: 0.25, dmg: 1.6, hero: true, kind: 'boom', color: '#b58cff' });
      this.act = { kind: 'dodge', t: 0, dur: 0.42, at: 0, done: true, a, hits: new Set() };
      this.face = a; this.inv = 0.36; this.dodgeCd = 1.1 * (1 - s.cdr / 200);
      this.emit({ t: 'dodge', x: this.x, z: this.z });
    } else if (i.skill && this.canCast(i.skill) && (!this.act || this.act.done && this.act.kind !== 'dodge' && this.act.kind !== 'blink')) this.cast(i.skill, i.aimX, i.aimZ);
    else if (wantAttack && !this.act) {
      this.combo = s.kind === 'pistol' ? 0 : (this.combo + 1) % 3;
      this.face = Math.atan2(ax - this.x, az - this.z);
      this.act = { kind: 'attack', t: 0, dur: 1 / (s.aps * haste), at: s.kind === 'pistol' ? 0.12 : s.kind === 'hammer' ? 0.42 : 0.3, done: false, a: this.face, hits: new Set() };
      this.emit({ t: 'attack', kind: s.kind, n: this.combo });
    }
    const act = this.act;
    this.moving = false;
    if (act) {
      act.t += dt;
      if (act.kind === 'dodge') this.step(this, Math.sin(act.a) * 13 * dt, Math.cos(act.a) * 13 * dt, 0.42);
      else if (act.kind === 'blink') {
        this.step(this, Math.sin(act.a) * 34 * dt, Math.cos(act.a) * 34 * dt, 0.42, false);
        const p = 2.1 * skillPower(this.hero, 'blink');
        for (const e of [...this.enemies]) if (e.state !== 'dead' && !act.hits.has(e.id) && dist(e, this) < 1.7 + e.r) { act.hits.add(e.id); this.strike(e, p, { skill: true, push: 4, big: true }); }
      } else if (act.kind === 'attack') {
        if (!act.done && act.t >= act.dur * act.at) { act.done = true; this.primary(act); }
        if (mx || mz) { const l = Math.hypot(mx, mz); const v = s.speed * haste * (s.kind === 'pistol' ? 0.55 : 0.35); this.step(this, (mx / l) * v * dt, (mz / l) * v * dt, 0.42); }
      }
      if (act.t >= act.dur) this.act = null;
    } else if (mx || mz) {
      const l = Math.max(1, Math.hypot(mx, mz)), v = s.speed * haste;
      this.step(this, (mx / l) * v * dt, (mz / l) * v * dt, 0.42);
      this.face = turn(this.face, Math.atan2(mx, mz), 14 * dt);
      this.moving = true;
    }
  }
  // ---------- pickups ----------
  take(id: number): boolean {
    const n = this.drops.findIndex(d => d.id === id), d = this.drops[n];
    if (!d) return false;
    if (d.kind === 'item') { if (!addToBag(this.hero, d.item!)) { this.emit({ t: 'full' }); return false; } if (d.item!.rarity === 3 && !this.hero.seen.includes(d.item!.name)) this.hero.seen.push(d.item!.name); this.emit({ t: 'gotitem', n: d.item!.rarity, text: d.item!.name }); }
    if (d.kind === 'scrap') { this.hero.scrap += d.n; this.emit({ t: 'scrap', n: d.n, x: d.x, z: d.z }); }
    if (d.kind === 'cells') { this.hp = Math.min(this.stats.life, this.hp + this.stats.life * d.n); this.emit({ t: 'cells', x: d.x, z: d.z }); }
    this.drops.splice(n, 1);
    return true;
  }
  use(id: number) {
    const u = this.usables.find(q => q.id === id);
    if (!u || u.used) return;
    this.face = Math.atan2(u.x - this.x, u.z - this.z);
    if (u.kind === 'chest') {
      u.used = true;
      for (let i = 0; i < 2; i++) this.drop(u, { kind: 'item', item: makeItem(this.r, this.floor, rollRarity(this.r, this.stats.find + 60, this.floor)) });
      this.drop(u, { kind: 'scrap', n: int(this.r, 10, 20) * (1 + this.floor * 0.4) });
    }
    if (u.kind === 'log') { u.used = true; const p = this.hero.progress; if (!p.logs.includes(this.floor)) p.logs.push(this.floor); }
    if (u.kind === 'exitlift') this.hero.progress.maxFloor = Math.max(this.hero.progress.maxFloor, this.floor + 1);
    this.emit({ t: 'use', kind: u.kind, id: u.id, x: u.x, z: u.z });
  }
  nearest(): { use?: Usable; drop?: Drop } | null {
    let best: { use?: Usable; drop?: Drop } | null = null, bd = 2.6;
    for (const u of this.usables) if (!u.used && dist(u, this) < bd) { bd = dist(u, this); best = { use: u }; }
    for (const d of this.drops) if (d.kind === 'item' && dist(d, this) < Math.min(bd + 0.6, 3.2)) { bd = dist(d, this); best = { drop: d }; }
    return best;
  }

  // ---------- enemies ----------
  private begin(e: Enemy, dur: number) { e.state = 'windup'; e.t = 0; e.dur = dur; e.hitOnce = false; e.tx = this.x; e.tz = this.z; e.face = Math.atan2(this.x - e.x, this.z - e.z); this.play(e, 'windup', dur); }
  private telegraph(e: Enemy) {
    const k = e.def.attack, w = e.def.windup;
    if (k === 'slam') this.zone({ x: e.x, z: e.z, r: 3.4 * e.scale, delay: w, dmg: e.dmg, kind: 'slam' });
    if (k === 'leap') { const l = Math.min(e.def.range + 1, dist(e, this)), a = e.face; e.tx = e.x + Math.sin(a) * l; e.tz = e.z + Math.cos(a) * l; this.zone({ x: e.tx, z: e.tz, r: 1.9 * e.scale, delay: w + 0.35, dmg: e.dmg, kind: 'slam' }); }
    if (k === 'charge') this.zone({ shape: 'line', x: e.x, z: e.z, a: e.face, len: 10, r: 1 * e.scale, delay: w, dmg: 0, kind: 'none' });
    if (k === 'explode') this.zone({ x: e.x, z: e.z, r: 2.7, delay: w, dmg: e.dmg, kind: 'boom', color: '#b6ff3b' });
    if (k === 'mortar') for (let i = 0; i < 3; i++) this.zone({ x: this.x + (i ? range(this.r, -3.5, 3.5) : 0), z: this.z + (i ? range(this.r, -3.5, 3.5) : 0), r: 1.9, delay: w + 0.25 + i * 0.25, dmg: e.dmg, kind: 'mortar' });
  }
  private fire(e: Enemy, a: number, speed = 11, mult = 1) { const alien = e.def.model.startsWith('Alien'); this.shoot(e.x + Math.sin(e.face) * e.r * 0.6, e.z + Math.cos(e.face) * e.r * 0.6, a, speed, e.dmg * mult, false, alien ? '#a6ff4d' : '#ff5a3c', 'orb', 0.26, 3); this.emit({ t: 'eshot', x: e.x, z: e.z }); }
  private release(e: Enemy) {
    const k = e.def.attack;
    this.play(e, 'attack', 0.45);
    if (k === 'melee') { if (dist(e, this) < e.def.range + 0.75 && angDiff(e.face, Math.atan2(this.x - e.x, this.z - e.z)) < 1.2) this.hurt(e.dmg, e); this.emit({ t: 'eswing', x: e.x, z: e.z, a: e.face }); return this.rest(e, 0.4); }
    if (k === 'explode') { e.hp = 0; e.minion = true; return this.kill(e, true); }
    if (k === 'leap' || k === 'charge') { e.state = 'act'; e.t = 0; e.dur = k === 'leap' ? 0.35 : 0.75; return; }
    if (k === 'shoot') {
      if (e.def.burst) { e.state = 'act'; e.t = 0; e.dur = e.def.burst * 0.14; e.count = 0; return; }
      const n = e.def.shots ?? 1, a = Math.atan2(this.x - e.x, this.z - e.z);
      for (let i = 0; i < n; i++) this.fire(e, a + (i - (n - 1) / 2) * 0.24);
    }
    this.rest(e, 0.5);
  }
  private rest(e: Enemy, dur: number) { e.state = 'recover'; e.t = 0; e.dur = dur; e.cd = e.def.cd * range(this.r, 0.85, 1.25); }
  private bossBegin(e: Enemy, b: BossDef) {
    const ph = Math.max(0, b.phases.findIndex(p => e.hp / e.max > p.until));
    if (ph !== e.phase) { e.phase = ph; e.step = 0; this.emit({ t: 'phase', x: e.x, z: e.z, id: e.id }); }
    const moves = b.phases[ph].moves, m = moves[e.step++ % moves.length];
    e.move = m;
    const D = e.dmg, near = (n: number, r: number, spread: number, linger = 0) => { for (let i = 0; i < n; i++) this.zone({ x: this.x + (i ? range(this.r, -spread, spread) : 0), z: this.z + (i ? range(this.r, -spread, spread) : 0), r, delay: 0.95 + i * 0.16, dmg: D * 0.9, kind: 'mortar', linger, color: linger ? '#a6ff4d' : '#ff3b3b' }); };
    const w = { slam: 0.95, charge: 0.8, summon: 0.8, ring: 0.8, spiral: 0.7, mortar: 0.7, beams: 0.5, fan: 0.65 }[m];
    this.begin(e, w);
    if (m === 'slam') { const l = Math.min(3, dist(e, this)); this.zone({ x: e.x + Math.sin(e.face) * l, z: e.z + Math.cos(e.face) * l, r: 5, delay: w, dmg: D * 1.4, kind: 'slam' }); }
    if (m === 'charge') this.zone({ shape: 'line', x: e.x, z: e.z, a: e.face, len: 15, r: 1.7, delay: w, dmg: 0, kind: 'none' });
    if (m === 'mortar') near(6 + e.phase * 2, 2.2, 6.5, b.id === 'matriarch' ? 3 : 0);
    if (m === 'beams') { const n = 3 + e.phase, a0 = e.face; for (let i = 0; i < n; i++) this.zone({ shape: 'line', x: e.x, z: e.z, a: a0 + (i / n) * TAU, len: 18, r: 0.55, delay: 1.1, dmg: D * 0.55, linger: 2.6, spin: (e.step % 2 ? 1 : -1) * 0.42, kind: 'beam', color: '#ff4d7a' }); }
  }
  private bossRelease(e: Enemy, b: BossDef) {
    const m = e.move!;
    this.play(e, 'attack', 0.6);
    if (m === 'charge') { e.state = 'act'; e.t = 0; e.dur = 0.95; return; }
    if (m === 'spiral') { e.state = 'act'; e.t = 0; e.dur = 2.4; e.count = 0; return; }
    if (m === 'summon') { const alive = this.enemies.filter(o => o.minion && o.state !== 'dead').length; for (let i = 0; i < Math.min(3 + e.phase, 8 - alive); i++) { const a = this.r() * TAU, x = e.x + Math.sin(a) * 4, z = e.z + Math.cos(a) * 4; if (walkable(this.d, x, z)) { this.spawn(ENEMIES[b.summons], x, z, { minion: true, awake: true }); this.emit({ t: 'summon', x, z }); } } }
    const a = Math.atan2(this.x - e.x, this.z - e.z);
    if (m === 'ring') for (let i = 0; i < 18; i++) this.fire(e, a + ((i + 0.5) / 18) * TAU, 7.5, 0.75);
    if (m === 'fan') for (let i = -3; i <= 3; i++) this.fire(e, a + i * 0.19, 10, 0.75);
    e.state = 'recover'; e.t = 0; e.dur = m === 'beams' ? 2.6 : 0.6; e.cd = b.phases[e.phase].rest;
  }
  private updateEnemy(e: Enemy, dt: number) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt);
    if (e.state === 'dead') return;
    const d = dist(e, this);
    e.slow = Math.max(0, e.slow - dt); e.cd -= dt;
    if (Math.abs(e.kx) + Math.abs(e.kz) > 0.05) { this.step(e, e.kx * dt, e.kz * dt, e.r); const k = Math.exp(-8 * dt); e.kx *= k; e.kz *= k; }
    if (this.dead) { this.play(e, 'idle'); if (e.state !== 'sleep') e.state = 'chase'; return; }
    if (e.state === 'sleep') { if (d < (e.boss ? 13 : 12) && clearLine(this.d, e.x, e.z, this.x, this.z)) this.wake(e); return; }
    this.combat = Math.max(this.combat, d < 18 ? 1.5 : 0);
    if (e.traits.includes('Mending') && (e.mend += dt) > 1) { e.mend = 0; for (const o of this.enemies) if (o.state !== 'dead' && dist(o, e) < 7 && o.hp < o.max && !o.boss) { o.hp = Math.min(o.max, o.hp + o.max * 0.05); this.emit({ t: 'mend', x: o.x, z: o.z }); } }
    if (e.traits.includes('Arcing') && d < 12 && (e.mend += dt) > 3.5) { e.mend = 0; for (let i = 0; i < 6; i++) this.fire(e, e.face + (i / 6) * TAU, 6, 0.6); }
    const spd = e.speed * (e.slow > 0 ? 0.5 : 1);
    if (e.state === 'windup') {
      // Aimed attacks follow you early in the windup, then commit.
      if (!e.boss && (e.def.attack === 'shoot' || e.def.attack === 'melee') && e.t < e.dur * 0.6) e.face = turn(e.face, Math.atan2(this.x - e.x, this.z - e.z), 6 * dt);
      if (e.t >= e.dur) { if (e.boss) this.bossRelease(e, e.boss); else this.release(e); }
      return;
    }
    if (e.state === 'act') {
      const charge = e.boss ? e.move === 'charge' : e.def.attack === 'charge';
      if (charge) {
        this.step(e, Math.sin(e.face) * (e.boss ? 17 : 14) * dt, Math.cos(e.face) * (e.boss ? 17 : 14) * dt, e.r, !e.boss);
        if (!e.hitOnce && d < e.r + 0.9) { e.hitOnce = true; this.hurt(e.dmg * (e.boss ? 1.3 : 1), e); }
      } else if (!e.boss && e.def.attack === 'leap') { const l = Math.hypot(e.tx - e.x, e.tz - e.z), v = l / Math.max(dt, e.dur - e.t + dt); if (l > 0.05) this.step(e, ((e.tx - e.x) / l) * v * dt, ((e.tz - e.z) / l) * v * dt, e.r); }
      else if (e.boss) { while (e.count * 0.09 < e.t) { const a = e.count++ * 0.42 * (e.step % 2 ? 1 : -1); this.fire(e, a, 7.5, 0.6); this.fire(e, a + Math.PI, 7.5, 0.6); } }
      else while (e.count < (e.def.burst ?? 0) && e.count * 0.14 < e.t) { e.count++; e.face = turn(e.face, Math.atan2(this.x - e.x, this.z - e.z), 0.12); this.fire(e, e.face + range(this.r, -0.07, 0.07), 14); }
      if (e.t >= e.dur) { if (e.boss) { e.state = 'recover'; e.t = 0; e.dur = 0.7; e.cd = e.boss.phases[e.phase].rest; } else this.rest(e, 0.6); }
      return;
    }
    if (e.state === 'recover') { if (e.t >= e.dur) e.state = 'chase'; return; }
    // chase
    const see = clearLine(this.d, e.x, e.z, this.x, this.z, 0.2);
    if (e.boss) {
      if (e.cd <= 0 && see && d < 16) return this.bossBegin(e, e.boss);
    } else if (e.cd <= 0 && see && d < e.def.range + (e.def.attack === 'melee' ? 0.45 : 0)) { this.begin(e, e.def.windup); this.telegraph(e); return; }
    const ranged = e.def.attack === 'shoot' || e.def.attack === 'mortar';
    let a = this.steer(this.field, e.x, e.z, this.x, this.z, Math.min(0.6, e.r)), v = spd;
    const hold = e.boss ? 3.4 : ranged ? e.def.range * 0.65 : e.def.attack === 'charge' || e.def.attack === 'leap' ? 2.5 : e.def.range * 0.75;
    if (see && d < hold) { if (ranged && d < hold * 0.6) a += Math.PI; else if (ranged) { a += (Math.PI / 2) * e.strafe; v *= 0.45; } else v = 0; }
    let vx = Math.sin(a) * v, vz = Math.cos(a) * v;
    for (const o of this.enemies) if (o !== e && o.state !== 'dead') { const l = dist(o, e), m = (o.r + e.r) * 1.15; if (l < m && l > 0) { const p = (m - l) * 5; vx += ((e.x - o.x) / l) * p; vz += ((e.z - o.z) / l) * p; } }
    if (Math.hypot(vx, vz) > 0.15) { this.step(e, vx * dt, vz * dt, e.r); this.play(e, 'run'); } else this.play(e, 'idle');
    e.face = turn(e.face, see ? Math.atan2(this.x - e.x, this.z - e.z) : a, 9 * dt);
    if (d < e.r + 0.42 && !e.boss) { const l = d || 1; this.step(e, ((e.x - this.x) / l) * 2 * dt, ((e.z - this.z) / l) * 2 * dt, e.r); }
  }

  // ---------- frame ----------
  update(dt: number, input: Input) {
    if (this.stop > 0) { this.stop -= dt; dt *= 0.12; }
    this.time += dt; this.hero.time += dt;
    this.updateHero(dt, input);
    if ((this.fieldT -= dt) <= 0) { this.fieldT = 0.25; flood(this.d, this.x, this.z, this.field); }
    for (const e of [...this.enemies]) this.updateEnemy(e, dt);
    if (this.enemies.some(e => e.state === 'dead' && e.t > 6)) this.enemies = this.enemies.filter(e => e.state !== 'dead' || e.t <= 6);
    for (const s of [...this.shots]) {
      // Two half-steps stop fast shots skipping past thin targets.
      for (let k = 0; k < 2 && s.life > 0; k++) {
        s.x += s.vx * dt / 2; s.z += s.vz * dt / 2;
        if (!walkable(this.d, s.x, s.z)) { s.life = 0; this.emit({ t: 'spark', x: s.x, z: s.z, color: s.color }); break; }
        const p = this.props.find(q => !q.gone && Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.r);
        if (p) { s.life = 0; this.emit({ t: 'spark', x: s.x, z: s.z, color: s.color }); if (s.hero) this.breakProps(s.x, s.z, 0.4); break; }
        if (s.hero) { const e = this.enemies.find(q => q.state !== 'dead' && Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.r + 0.1); if (e) { s.life = 0; this.strike(e, s.dmg, { skill: s.kind === 'drone', push: 1.5 }); this.emit({ t: 'spark', x: s.x, z: s.z, color: s.color }); } }
        else if (Math.hypot(this.x - s.x, this.z - s.z) < 0.42 + s.r && this.inv <= 0 && !this.dead) { s.life = 0; this.hurt(s.dmg, s); }
      }
      s.life -= dt;
    }
    this.shots = this.shots.filter(s => s.life > 0);
    for (const z of [...this.zones]) {
      const was = z.t; z.t += dt;
      if (z.t < z.delay) continue;
      z.a += z.spin * dt;
      const land = was < z.delay;
      if (land && z.kind !== 'none') { this.emit({ t: 'land', kind: z.kind, x: z.x, z: z.z, r: z.r, color: z.color, hero: z.hero }); if (z.shape === 'circle') this.breakProps(z.x, z.z, z.r); }
      if (land || (z.linger > 0 && (z.tick -= dt) <= 0)) {
        z.tick = 0.4;
        const mult = land && z.kind !== 'beam' ? 1 : z.kind === 'beam' ? 1 : 0.3;
        if (z.hero) { for (const e of [...this.enemies]) if (e.state !== 'dead' && this.inZone(z, e.x, e.z, e.r)) this.strike(e, z.dmg, { skill: true, push: 6, from: z, big: true }); }
        else if (z.dmg > 0 && this.inZone(z, this.x, this.z, 0.4)) this.hurt(z.dmg * mult, z);
      }
    }
    this.zones = this.zones.filter(z => z.t < z.delay + z.linger);
    for (const o of this.drones) {
      o.t -= dt; o.cd -= dt; o.a += dt * 1.6;
      o.x += (this.x + Math.sin(o.a) * 1.7 - o.x) * Math.min(1, 6 * dt); o.z += (this.z + Math.cos(o.a) * 1.7 - o.z) * Math.min(1, 6 * dt);
      if (o.cd <= 0 && walkable(this.d, o.x, o.z)) {
        let e: Enemy | null = null, b = 10;
        for (const q of this.enemies) if (q.state !== 'dead' && q.state !== 'sleep' && dist(q, o) < b && clearLine(this.d, o.x, o.z, q.x, q.z)) { b = dist(q, o); e = q; }
        if (e) { o.cd = 0.4; this.shoot(o.x, o.z, Math.atan2(e.x - o.x, e.z - o.z), 22, 0.55 * skillPower(this.hero, 'drone'), true, '#7dffb0', 'drone', 0.2, 0.8); this.emit({ t: 'dshot', x: o.x, z: o.z }); }
      }
    }
    this.drones = this.drones.filter(o => o.t > 0);
    for (const o of [...this.drops]) {
      o.age += dt;
      if (o.kind === 'item' || o.age < 0.45 || this.dead) continue;
      if (o.kind === 'cells' && this.hp >= this.stats.life) continue;
      const l = dist(o, this);
      if (l < 3.2) { const v = Math.min(l, 14 * dt); o.x += ((this.x - o.x) / (l || 1)) * v; o.z += ((this.z - o.z) / (l || 1)) * v; }
      if (l < 0.7) this.take(o.id);
    }
  }
}
