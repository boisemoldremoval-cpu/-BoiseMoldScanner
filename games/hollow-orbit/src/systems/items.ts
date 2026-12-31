import { AFFIXES, BASES, EXOTICS, PREFIX, SUFFIX, type Base, type Power, type Rarity, type Slot, type StatKey, type WeaponKind } from '../data/items';
import { int, pick, range, weighted, type Rng } from './rng';

export interface Item { id: string; base: string; slot: Slot; kind?: WeaponKind; name: string; rarity: Rarity; ilvl: number; up: number; dmg: number; armor: number; stats: Partial<Record<StatKey, number>>; power?: Power }
export const GROWTH = 1.24;
export const armorGrowth = (ilvl: number) => Math.pow(1.17, ilvl - 1);
export const MAX_UP = 5;

export function rollRarity(r: Rng, find: number, floor: number): Rarity {
  const f = 1 + find / 100;
  const n = r();
  const exotic = Math.min(0.12, (0.008 + floor * 0.0025) * f);
  const proto = Math.min(0.45, 0.11 * f);
  return n < exotic ? 3 : n < exotic + proto ? 2 : n < exotic + proto + 0.42 ? 1 : 0;
}
export function makeItem(r: Rng, ilvl: number, rarity: Rarity, want?: { slot?: Slot; power?: Power; kind?: WeaponKind }): Item {
  let base: Base;
  let name: string;
  let power: Power | undefined;
  if (rarity === 3) {
    const pool = EXOTICS.filter(e => (!want?.power || e.power === want.power) && (!want?.slot || BASES.find(b => b.id === e.base)!.slot === want.slot));
    const e = pick(r, pool.length ? pool : EXOTICS);
    base = BASES.find(b => b.id === e.base)!;
    name = e.name;
    power = e.power;
  } else {
    const pool = BASES.filter(b => (!want?.slot || b.slot === want.slot) && (!want?.kind || b.kind === want.kind));
    base = weighted(r, pool, b => (b.slot === 'weapon' ? 0.8 : 1));
    name = pick(r, base.names);
    if (rarity >= 1) name = `${pick(r, PREFIX)} ${name}`;
    if (rarity === 2) name += ` ${pick(r, SUFFIX)}`;
  }
  const mult = [1, 1.06, 1.12, 1.2][rarity];
  const item: Item = {
    id: Math.floor(r() * 2 ** 48).toString(36), base: base.id, slot: base.slot, kind: base.kind, name, rarity, ilvl, up: 0,
    dmg: base.dmg ? +(base.dmg * Math.pow(GROWTH, ilvl - 1) * mult * range(r, 0.94, 1.06)).toFixed(1) : 0,
    armor: base.armor ? Math.round(base.armor * armorGrowth(ilvl) * mult * range(r, 0.92, 1.08)) : 0,
    stats: {}, power,
  };
  let n = [0, int(r, 1, 2), int(r, 3, 4), 4][rarity];
  // Jewellery has no armour, so even a Standard one gets a stat.
  if (!item.dmg && !item.armor) n = Math.max(1, n);
  const pool = AFFIXES.filter(a => a.tier <= Math.max(1, rarity) && (!a.slots || a.slots.includes(base.slot)));
  while (n-- > 0 && pool.length) {
    const a = pool.splice(Math.floor(r() * pool.length), 1)[0];
    let v = range(r, a.base[0], a.base[1]) * (rarity >= 2 ? 1.2 : 1);
    if (a.grow) v *= armorGrowth(ilvl);
    item.stats[a.key] = a.key === 'regenE' ? +v.toFixed(1) : Math.max(1, Math.round(v));
  }
  return item;
}
export const upgradeMult = (up: number) => 1 + up * 0.07;
export const itemDmg = (i: Item) => i.dmg * upgradeMult(i.up);
export const itemArmor = (i: Item) => Math.round(i.armor * upgradeMult(i.up));
export const sellValue = (i: Item) => Math.round((6 + i.ilvl * 4) * [1, 2, 4.5, 10][i.rarity] * (1 + i.up * 0.2));
export const buyValue = (i: Item) => sellValue(i) * 4;
export const upgradeCost = (i: Item) => Math.round((14 + i.ilvl * 9) * [1, 1.3, 1.8, 2.6][i.rarity] * (1 + i.up * 0.6));
/** Rough power score, used for the green/red arrows and by the test bot. */
export function score(i: Item): number {
  let s = itemDmg(i) * (i.kind === 'pistol' ? 1.25 : i.kind === 'hammer' ? 0.62 : 1) * 6 + itemArmor(i) * 1.6;
  const w: Record<StatKey, number> = { dmgPct: 2.4, crit: 3, critDmg: 0.7, aspd: 2.4, life: 0.9, lifePct: 2.6, armorPct: 0.6, regenE: 5, loh: 3, speed: 1.4, skill: 1.2, cdr: 1.6, find: 0.4 };
  const m = armorGrowth(i.ilvl);
  for (const [k, v] of Object.entries(i.stats)) s += v * w[k as StatKey] * (k === 'life' || k === 'loh' ? 1 : m);
  return Math.round(s * (i.power ? 1.15 : 1));
}
