import { SLOTS } from '../data/items';
import { newProgress } from '../data/story';
import { newHero, type Hero } from './hero';
const KEY = 'hollow-orbit-save';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const num = (v: unknown, d: number, min = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= min ? v : d);
const okItem = (i: any) => !!i && typeof i.id === 'string' && typeof i.name === 'string' && SLOTS.includes(i.slot) && [0, 1, 2, 3].includes(i.rarity) && ['ilvl', 'up', 'dmg', 'armor'].every(k => Number.isFinite(i[k])) && typeof i.stats === 'object' && i.stats && Object.values(i.stats).every(Number.isFinite);
/** Returns null when the text is not a usable save. Damaged parts fall back to defaults. */
export function parseSave(text: string | null): Hero | null {
  if (!text) return null;
  try {
    const d = JSON.parse(text);
    if (!d || typeof d !== 'object' || d.version !== 1) return null;
    const h = newHero();
    for (const k of ['xp', 'points', 'scrap', 'kills', 'deaths', 'time'] as const) h[k] = num(d[k], h[k]);
    h.level = Math.floor(num(d.level, 1, 1));
    for (const k of Object.keys(h.ranks) as (keyof Hero['ranks'])[]) h.ranks[k] = num(d.ranks?.[k], h.ranks[k]);
    if (d.gear && typeof d.gear === 'object') { h.gear = {}; for (const s of SLOTS) if (okItem(d.gear[s]) && d.gear[s].slot === s) h.gear[s] = d.gear[s]; }
    h.bag = Array.isArray(d.bag) ? d.bag.filter(okItem).slice(0, 30) : [];
    h.seen = Array.isArray(d.seen) ? d.seen.filter((x: unknown) => typeof x === 'string') : [];
    const p = d.progress ?? {}, q = newProgress();
    const arr = (v: unknown, t: string) => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === t))] : []);
    h.progress = { stage: Math.min(7, Math.floor(num(p.stage, 0))), maxFloor: Math.max(1, Math.floor(num(p.maxFloor, 1))), bosses: arr(p.bosses, 'string') as string[], logs: arr(p.logs, 'number') as number[], logsRewarded: !!p.logsRewarded, choice: ['free', 'purge'].includes(p.choice) ? p.choice : q.choice, met: arr(p.met, 'string') as string[], ended: !!p.ended };
    return h;
  } catch { return null; }
}
export const saveHero = (h: Hero, s: Store = localStorage) => { try { s.setItem(KEY, JSON.stringify(h)); return true; } catch { return false; } };
export const loadHero = (s: Store = localStorage) => { try { return parseSave(s.getItem(KEY)); } catch { return null; } };
export const wipeSave = (s: Store = localStorage) => { try { s.removeItem(KEY); } catch { /* storage blocked */ } };
