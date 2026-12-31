import { SLOTS, type Power, type Slot, type StatKey, type WeaponKind } from '../data/items';
import { MAX_RANK, RANK_BONUS, SKILLS, type SkillId } from '../data/skills';
import { newProgress, STAGES, type Progress } from '../data/story';
import { itemArmor, itemDmg, makeItem, sellValue, type Item } from './items';
import { makeRng } from './rng';

export const BAG_SIZE = 30;
export interface Hero {
  version: 1; level: number; xp: number; points: number; scrap: number; ranks: Record<SkillId, number>;
  gear: Partial<Record<Slot, Item>>; bag: Item[]; progress: Progress; kills: number; deaths: number; time: number; seen: string[];
}
export interface Stats { dmg: number; kind: WeaponKind; aps: number; crit: number; critDmg: number; life: number; armor: number; regenE: number; loh: number; speed: number; skill: number; cdr: number; find: number; powers: Set<Power> }

export function newHero(): Hero {
  const r = makeRng(7);
  const w = makeItem(r, 1, 0, { kind: 'blade' });
  w.name = 'Salvage Cutter';
  const c = makeItem(r, 1, 0, { slot: 'core' });
  return { version: 1, level: 1, xp: 0, points: 0, scrap: 0, ranks: { nova: 1, blink: 0, arc: 0, drone: 0, lance: 0, overdrive: 0 }, gear: { weapon: w, core: c }, bag: [], progress: newProgress(), kills: 0, deaths: 0, time: 0, seen: [] };
}
const SPEED: Record<WeaponKind, number> = { blade: 1.75, hammer: 1.05, pistol: 2.1 };
export function derive(h: Hero): Stats {
  const sum: Partial<Record<StatKey, number>> = {};
  let armor = 4;
  const powers = new Set<Power>();
  for (const s of SLOTS) {
    const it = h.gear[s];
    if (!it) continue;
    armor += itemArmor(it);
    if (it.power) powers.add(it.power);
    for (const [k, v] of Object.entries(it.stats)) sum[k as StatKey] = (sum[k as StatKey] ?? 0) + v;
  }
  const g = (k: StatKey) => sum[k] ?? 0;
  const w = h.gear.weapon;
  const kind = w?.kind ?? 'blade';
  return {
    kind, powers,
    dmg: (w ? itemDmg(w) : 4) * (1 + 0.035 * (h.level - 1)) * (1 + g('dmgPct') / 100),
    aps: SPEED[kind] * (1 + Math.min(80, g('aspd')) / 100),
    crit: Math.min(75, 5 + g('crit')), critDmg: 60 + g('critDmg'),
    life: Math.round((100 + 14 * (h.level - 1) + g('life')) * (1 + g('lifePct') / 100)),
    armor: Math.round(armor * (1 + g('armorPct') / 100)),
    regenE: 6 + g('regenE'), loh: g('loh'), speed: 6.2 * (1 + Math.min(40, g('speed')) / 100),
    skill: g('skill'), cdr: Math.min(50, g('cdr')), find: g('find'),
  };
}
export const xpNeed = (l: number) => Math.round(90 * Math.pow(1.36, l - 1));
export function gainXp(h: Hero, n: number): number {
  let ups = 0;
  h.xp += Math.round(n);
  while (h.xp >= xpNeed(h.level)) {
    h.xp -= xpNeed(h.level);
    h.level++;
    ups++;
    const s = SKILLS.find(k => k.level === h.level);
    // A newly unlocked skill comes with its first rank; the level still grants a point.
    if (s && !h.ranks[s.id]) h.ranks[s.id] = 1;
    h.points++;
  }
  return ups;
}
export const skillPower = (h: Hero, id: SkillId) => 1 + RANK_BONUS * (h.ranks[id] - 1);
export function rankUp(h: Hero, id: SkillId): boolean {
  if (h.points < 1 || h.ranks[id] < 1 || h.ranks[id] >= MAX_RANK) return false;
  h.points--;
  h.ranks[id]++;
  return true;
}
export const addToBag = (h: Hero, i: Item) => h.bag.length < BAG_SIZE && !!h.bag.push(i);
export function equip(h: Hero, id: string): boolean {
  const n = h.bag.findIndex(i => i.id === id);
  if (n < 0) return false;
  const it = h.bag[n];
  const old = h.gear[it.slot];
  h.gear[it.slot] = it;
  if (old) h.bag[n] = old;
  else h.bag.splice(n, 1);
  return true;
}
export function sell(h: Hero, id: string): number {
  const n = h.bag.findIndex(i => i.id === id);
  if (n < 0) return 0;
  const v = sellValue(h.bag[n]);
  h.bag.splice(n, 1);
  h.scrap += v;
  return v;
}
/** Skip every objective that is already met, so doing things out of order never blocks the story. */
export function syncQuest(p: Progress): boolean {
  let moved = false;
  while (STAGES[p.stage]?.done?.(p)) { p.stage++; moved = true; }
  return moved;
}
export function advanceTalk(p: Progress) {
  if (STAGES[p.stage]?.talk) p.stage++;
  syncQuest(p);
}
