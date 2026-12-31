import { describe, expect, test } from 'vitest';
import { DIALOGUE, dialogueFor, newProgress, STAGES } from '../src/data/story';
import { EXOTICS, SLOTS } from '../src/data/items';
import { BOSSES } from '../src/data/enemies';
import { cellOf, flood, makeDungeon, makeHub, walkable } from '../src/systems/dungeon';
import { addToBag, advanceTalk, BAG_SIZE, derive, equip, gainXp, newHero, rankUp, sell, syncQuest, xpNeed } from '../src/systems/hero';
import { buyValue, makeItem, rollRarity, sellValue } from '../src/systems/items';
import { makeRng } from '../src/systems/rng';
import { parseSave } from '../src/systems/save';
import { noInput, Sim } from '../src/systems/sim';

describe('dungeons', () => {
  test('everything can be reached on 60 seeds of 9 floors', () => {
    for (let f = 1; f <= 9; f++) for (let s = 0; s < 60; s++) {
      const sim = new Sim(newHero(), f, s * 977 + f), d = sim.d, m = flood(d, d.start.x, d.start.z);
      const ok = (o: { x: number; z: number }) => m[cellOf(o.z) * d.size + cellOf(o.x)] >= 0;
      expect(d.rooms.length).toBeGreaterThan(4);
      for (const o of [d.exit, ...d.chests, ...sim.enemies, ...sim.usables, ...(d.log ? [d.log] : [])]) expect(ok(o), `floor ${f} seed ${s}`).toBe(true);
      for (const o of [...d.chests, d.exit, d.start]) expect(d.props.some(p => Math.hypot(p.x - o.x, p.z - o.z) < p.r + 0.4)).toBe(false);
      expect(d.cells.every((c, i) => !c || (i % d.size > 0 && i % d.size < d.size - 1 && i >= d.size && i < d.size * (d.size - 1)))).toBe(true);
    }
  });
  test('hub people and lift are reachable', () => { const d = makeHub(), m = flood(d, d.start.x, d.start.z); for (const o of [d.exit, ...d.npcs]) expect(m[cellOf(o.z) * d.size + cellOf(o.x)]).toBeGreaterThanOrEqual(0); });
  test('the same seed gives the same floor', () => expect(makeDungeon(5, 3)).toEqual(makeDungeon(5, 3)));
});

describe('items', () => {
  test('selling never pays more than buying, at any rarity or upgrade', () => { const r = makeRng(1); for (let i = 0; i < 800; i++) { const it = makeItem(r, 1 + (i % 12), (i % 4) as 0); it.up = i % 6; expect(sellValue(it)).toBeLessThan(buyValue(it)); expect(Object.values(it.stats).every(Number.isFinite)).toBe(true); } });
  test('each exotic power can be made on its own base', () => { const r = makeRng(2); for (const e of EXOTICS) { const i = makeItem(r, 5, 3, { power: e.power }); expect(i.name).toBe(e.name); expect(SLOTS).toContain(i.slot); } });
  test('drop rarities stay in order', () => { const r = makeRng(3), c = [0, 0, 0, 0]; for (let i = 0; i < 20000; i++) c[rollRarity(r, 0, 3)]++; expect(c[1]).toBeGreaterThan(c[2]); expect(c[2]).toBeGreaterThan(c[3]); expect(c[3]).toBeGreaterThan(100); });
  test('equipping swaps with the bag, and a full bag refuses more', () => {
    const h = newHero(), r = makeRng(4), old = h.gear.weapon!, w = makeItem(r, 3, 2, { slot: 'weapon' });
    addToBag(h, w); expect(equip(h, w.id)).toBe(true); expect(h.gear.weapon).toBe(w); expect(h.bag).toEqual([old]);
    expect(sell(h, old.id)).toBeGreaterThan(0); expect(sell(h, old.id)).toBe(0); expect(h.bag.length).toBe(0);
    for (let i = 0; i < BAG_SIZE; i++) expect(addToBag(h, makeItem(r, 1, 0))).toBe(true);
    expect(addToBag(h, makeItem(r, 1, 0))).toBe(false);
  });
});

describe('levels', () => {
  test('a large gain crosses several levels and unlocks skills', () => { const h = newHero(); gainXp(h, xpNeed(1) + xpNeed(2) + 5); expect(h.level).toBe(3); expect(h.xp).toBe(5); expect(h.ranks.blink).toBe(1); expect(h.ranks.arc).toBe(1); expect(h.points).toBe(2); });
  test('points cannot go into locked skills', () => { const h = newHero(); h.points = 1; expect(rankUp(h, 'lance')).toBe(false); expect(rankUp(h, 'nova')).toBe(true); expect(rankUp(h, 'nova')).toBe(false); });
});

describe('story', () => {
  const reach = (from: string) => { const seen = new Set([from]), q = [from]; while (q.length) for (const c of DIALOGUE[q.pop()!].choices) if (c.to && !seen.has(c.to)) { expect(DIALOGUE[c.to], c.to).toBeTruthy(); seen.add(c.to); q.push(c.to); } return seen; };
  test('every line is reachable and every conversation can end', () => {
    const roots = new Set<string>();
    for (let s = 0; s < STAGES.length; s++) for (const c of ['free', 'purge'] as const) roots.add(dialogueFor('vesna', { ...newProgress(), stage: s, choice: c }));
    roots.add(dialogueFor('oko', newProgress())); roots.add(dialogueFor('oko', { ...newProgress(), met: ['oko'] })); roots.add(dialogueFor('oko', { ...newProgress(), logs: [1, 2, 3, 4, 5, 6] })); roots.add(dialogueFor('oko', { ...newProgress(), logsRewarded: true }));
    const all = new Set<string>(); for (const r of roots) for (const n of reach(r)) { all.add(n); expect([...reach(n)].some(k => DIALOGUE[k].choices.some(c => !c.to))).toBe(true); }
    expect([...all].sort()).toEqual(Object.keys(DIALOGUE).sort());
  });
  test('the story completes in order', () => { const p = newProgress(); for (const b of ['', 'foreman', 'matriarch', 'choir']) { if (b) p.bosses.push(b); syncQuest(p); advanceTalk(p); } expect(p.stage).toBe(7); });
  test('killing every boss before talking to anyone does not block it', () => { const p = newProgress(); p.bosses = ['choir', 'foreman', 'matriarch']; for (let i = 0; i < 9; i++) advanceTalk(p); expect(p.stage).toBe(7); });
});

describe('saves', () => {
  test('round trip', () => { const h = newHero(); h.level = 6; h.bag.push(makeItem(makeRng(1), 4, 2)); h.progress.stage = 3; expect(parseSave(JSON.stringify(h))).toEqual(h); });
  test('missing, damaged and foreign saves never crash', () => {
    for (const t of [null, '', '{', 'null', '[]', '{"version":99}', '7']) expect(parseSave(t)).toBeNull();
    const h = parseSave('{"version":1,"level":"x","gear":{"weapon":{"id":3}},"bag":[null,{}],"progress":{"stage":500,"logs":"no"}}')!;
    expect(h.level).toBe(1); expect(h.bag).toEqual([]); expect(h.gear.weapon).toBeUndefined(); expect(h.progress.stage).toBe(7); expect(derive(h).dmg).toBeGreaterThan(0);
  });
});

describe('combat', () => {
  test('dodging avoids damage, standing still does not', () => {
    const run = (dodge: boolean) => { const s = new Sim(newHero(), 1, 3); s.enemies = []; s.zone({ x: s.x, z: s.z, r: 1, delay: 0.1, dmg: 20 }); for (let i = 0; i < 15; i++) s.update(1 / 60, { ...noInput(), dodge: dodge && i === 2 }); return s.hp; };
    expect(run(true)).toBe(derive(newHero()).life); expect(run(false)).toBeLessThan(derive(newHero()).life);
  });
  test('death ends the run once, costs a tenth of scrap and stops further damage', () => { const h = newHero(); h.scrap = 100; const s = new Sim(h, 1, 3); s.hurt(1e6); s.hurt(1e6); expect([s.dead, s.hp, h.deaths, h.scrap]).toEqual([true, 0, 1, 90]); });
  test('each boss opens the way down and advances the quest', () => {
    for (const [f, b] of [[2, 'foreman'], [4, 'matriarch'], [6, 'choir']] as const) { const h = newHero(), s = new Sim(h, f, 9), e = s.enemies.find(q => q.boss)!; expect(BOSSES[b].name).toBe(e.name); while (e.state !== 'dead') s.strike(e, 1e4); expect(h.progress.bosses).toContain(b); expect(s.usables.some(u => u.kind === 'exitlift')).toBe(true); expect(s.drops.some(q => q.item?.rarity === 3)).toBe(true); expect(h.progress.maxFloor).toBe(f + 1); }
  });
  test('nobody ends up inside a wall during a long chaotic fight', () => {
    const s = new Sim(newHero(), 5, 21); for (const e of s.enemies) e.state = 'chase';
    for (let i = 0; i < 3000; i++) { s.hp = 1e5; s.energy = 100; s.update(1 / 30, { ...noInput(), mx: Math.sin(i / 40), mz: Math.cos(i / 31), aimX: s.x + Math.sin(i), aimZ: s.z + 1, attack: i % 3 === 0, skill: i % 20 === 0 ? 'nova' : i % 33 === 0 ? 'blink' : null, dodge: i % 50 === 0 }); expect(walkable(s.d, s.x, s.z)).toBe(true); s.events.length = 0; }
    for (const e of s.enemies) expect(walkable(s.d, e.x, e.z)).toBe(true);
  });
});
