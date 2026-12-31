import { expect, test } from 'vitest';
import { campaign } from './bot';
for (const kind of ['blade', 'hammer', 'pistol'] as const) test(`a bot can finish the campaign with a ${kind}`, () => {
  const rows: Record<number, { tries: number; time: number; level: number; dmg: number; life: number; armor: number; n: number }> = {};
  const N = Number(import.meta.env.VITE_RUNS ?? 4);
  let bad = 0;
  for (let s = 1; s <= N; s++) {
    const c = campaign(s, kind);
    if (c.failed) { bad++; console.log(kind, 'seed', s, 'failed on floor', c.failed, 'stuck', c.stuck, 'level', c.h.level); }
    for (const l of c.log) { const r = (rows[l.floor] ??= { tries: 0, time: 0, level: 0, dmg: 0, life: 0, armor: 0, n: 0 }); r.n++; for (const k of ['tries', 'time', 'level', 'dmg', 'life', 'armor'] as const) r[k] += l[k]; }
  }
  for (const f in rows) { const r = rows[f]; console.log(kind, 'floor', f, Object.entries(r).filter(([k]) => k !== 'n').map(([k, v]) => `${k} ${(v / r.n).toFixed(1)}`).join('  ')); }
  expect(bad).toBe(0);
}, 110000);
