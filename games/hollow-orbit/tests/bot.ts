import { SLOTS, type WeaponKind } from '../src/data/items';
import { SKILLS } from '../src/data/skills';
import { clearLine } from '../src/systems/dungeon';
import { derive, equip, newHero, rankUp, sell, type Hero } from '../src/systems/hero';
import { itemDmg, score, upgradeCost, MAX_UP } from '../src/systems/items';
import { noInput, Sim } from '../src/systems/sim';

/** A middling player: reacts late, dodges some telegraphs, uses skills when they are up. */
export function playFloor(h: Hero, floor: number, seed: number, limit = 900) {
  const s = new Sim(h, floor, seed), dt = 1 / 30;
  let think = 0, dodgeFor = 0, took = 0, stuck = 0, lx = 0, lz = 0;
  const visited = new Set<number>();
  while (s.time < limit && !s.dead) {
    const i = noInput(), live = s.enemies.filter(e => e.state !== 'dead');
    const d = (o: { x: number; z: number }) => Math.hypot(o.x - s.x, o.z - s.z);
    const foe = live.filter(e => e.state !== 'sleep' && clearLine(s.d, s.x, s.z, e.x, e.z)).sort((a, b) => d(a) - d(b))[0];
    const range = s.stats.kind === 'pistol' ? 10 : 2.3;
    const danger = s.zones.find(z => !z.hero && z.dmg > 0 && z.t > 0.35 && z.shape === 'circle' && Math.hypot(z.x - s.x, z.z - s.z) < z.r + 0.5);
    think -= dt; dodgeFor -= dt;
    if (danger && s.r() < 0.12 && s.dodgeCd <= 0) { const l = d(danger) || 1; i.mx = (s.x - danger.x) / l || 1; i.mz = (s.z - danger.z) / l; i.dodge = true; }
    else if (danger && s.zones.indexOf(danger) % 2 === 0) { const l = d(danger) || 1; i.mx = (s.x - danger.x) / l || 1; i.mz = (s.z - danger.z) / l; }
    else if (foe) {
      i.aimX = foe.x; i.aimZ = foe.z;
      const near = live.filter(e => e.state !== 'sleep' && d(e) < 4.5).length;
      if (think <= 0) { think = 0.5; i.skill = (['overdrive', 'drone', 'lance', 'nova', 'arc'] as const).find(k => s.canCast(k) && (k !== 'nova' || near >= 2) && (k !== 'overdrive' || near >= 3 || foe.boss)) ?? null; }
      if (d(foe) < range + foe.r) i.attack = true; else { s.order = { kind: 'attack', id: foe.id }; }
    } else if (!s.order) {
      const drop = s.drops.find(q => q.kind === 'item' && !visited.has(q.id));
      const chest = s.usables.find(u => !u.used && (u.kind === 'chest' || u.kind === 'log') && !visited.has(u.id));
      const next = live.sort((a, b) => d(a) - d(b))[0];
      if (drop) { visited.add(drop.id); s.order = { kind: 'take', id: drop.id }; }
      else if (next) s.order = { kind: 'move', x: next.x, z: next.z };
      else if (chest) { visited.add(chest.id); s.order = { kind: 'use', id: chest.id }; }
      else { const u = s.usables.find(q => q.kind === 'exitlift')!; if (d(u) < 2.4) { s.use(u.id); break; } s.order = { kind: 'use', id: u.id }; }
    }
    if (s.hp < s.stats.life * 0.4) i.heal = true;
    const hp = s.hp;
    s.update(dt, i);
    if (s.hp < hp) took += hp - s.hp;
    if (!Number.isFinite(s.x + s.z + s.hp + s.energy)) throw new Error('not a number');
    if (Math.hypot(s.x - lx, s.z - lz) > 0.5 || s.act || foe) { stuck = 0; lx = s.x; lz = s.z; } else if ((stuck += dt) > 6) { s.order = null; if (stuck > 25) break; }
    if (s.events.some(e => e.t === 'gotitem')) { while (h.points && rankUp(h, SKILLS.filter(k => h.ranks[k.id]).sort((a, b) => h.ranks[a.id] - h.ranks[b.id])[0].id)); tidy(h, s.stats.kind); s.refresh(); }
    s.events.length = 0;
  }
  return { sim: s, dead: s.dead, time: s.time, cleared: s.enemies.every(e => e.state === 'dead'), left: s.hero.progress.maxFloor > floor, took, stuck: stuck > 25 };
}
export function tidy(h: Hero, kind: WeaponKind) {
  for (const it of [...h.bag]) {
    const cur = h.gear[it.slot];
    if ((it.slot !== 'weapon' || it.kind === kind) && (!cur || score(it) > score(cur))) equip(h, it.id);
  }
  for (const it of [...h.bag]) sell(h, it.id);
}
export function shop(h: Hero) {
  for (;;) {
    const it = SLOTS.map(s => h.gear[s]).filter(i => i && i.up < MAX_UP && upgradeCost(i) <= h.scrap).sort((a, b) => itemDmg(b!) - itemDmg(a!) || upgradeCost(a!) - upgradeCost(b!))[0];
    if (!it) return;
    h.scrap -= upgradeCost(it); it.up++;
  }
}
export function campaign(seed: number, kind: WeaponKind = 'blade', floors = 6) {
  const h = newHero(), log: { floor: number; tries: number; time: number; level: number; dmg: number; life: number; armor: number }[] = [];
  if (kind !== 'blade') { const w = h.gear.weapon!; w.kind = kind; w.base = kind; w.dmg = kind === 'hammer' ? 17 : 7.6; }
  for (let f = 1; f <= floors; f++) {
    let tries = 0, time = 0;
    for (;;) {
      const r = playFloor(h, f, seed * 1000 + f * 50 + tries);
      tries++; time += r.time;
      tidy(h, kind); shop(h);
      if (r.left) break;
      if (tries > 12) return { h, log, failed: f, stuck: r.stuck };
    }
    const s = derive(h);
    log.push({ floor: f, tries, time: Math.round(time), level: h.level, dmg: Math.round(s.dmg), life: s.life, armor: s.armor });
  }
  return { h, log, failed: 0, stuck: false };
}
