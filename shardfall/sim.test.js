// Computer vs computer: checks invariants, save/load and faction balance.
// node sim.test.js [seeds] [difficulty] [verbose] [first seed]; run several first seeds side by side to go faster
const D = require('./data.js'), M = require('./sim.js'), AI = require('./ai.js'), assert = require('assert');
const seeds = +process.argv[2] || 2, diff = process.argv[3] || 'hard', s0 = +process.argv[5] || 0, tally = {}, dur = []; let slow = 0;
for (let m = 0; m < D.maps.length; m++) { // every base reachable from every other
  const S = M.newGame({ map: m }); const bs = M.bases(m); const u = S.e.find(M.isU);
  const seen = new Uint8Array(D.N ** 2), st = [M.C(...M.freeNear(S, bs[0][0] + 4, bs[0][1] + 4))]; seen[st[0]] = 1; while (st.length) { const i = st.pop(); for (const j of [i + 1, i - 1, i + D.N, i - D.N]) if (!seen[j] && !M.blocked(S, j % D.N, Math.floor(j / D.N))) { seen[j] = 1; st.push(j); } }
  bs.forEach(b => { const [x, y] = M.freeNear(S, b[0], b[1]); assert(seen[M.C(x, y)], `map ${m} base ${b} unreachable`); if (bs.indexOf(b) % (bs.length / 2)) assert(!M.placeErr({ ...S, fog: false, rt: S.rt }, 0, 'v_hq', b[0] - 2, b[1] - 2), `map ${m} base ${b}: ` + M.placeErr({ ...S, fog: false, rt: S.rt }, 0, 'v_hq', b[0] - 2, b[1] - 2)); });
}
for (let r = 0; r < 3; r++) for (let m = 0; m < 3; m++) { // workers all sent to one patch must spread out, not queue forever
  const S = M.newGame({ map: m, races: [r, 0] }), w = S.e.filter(e => e.p === 0 && M.isU(e)).map(e => e.id), a = S.e.find(e => e.t === 'min');
  M.cmd(S, 0, { c: 'gather', ids: w, id: a.id }); for (let i = 0; i < 1200; i++) M.step(S); assert(S.p[0].st.mined > 300, `race ${r} map ${m}: workers only mined ${S.p[0].st.mined} in a minute`);
}
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let s = s0; s < s0 + seeds; s++) {
  let S = M.newGame({ map: s % 3, races: [a, b], diff: [diff, diff], seed: 11 + s * 97 + a * 5 + b }); const t0 = Date.now(); let peak = 0;
  while (!S.over && S.tick < 20 * 60 * 30) { M.step(S); for (const p of [0, 1]) AI.think(S, p); S.rt.ev.length = 0; peak = Math.max(peak, S.e.length); if (S.tick === 6000) S = M.load(M.save(S)); if (S.tick % 200 === 0) for (const e of S.e) { assert(Number.isFinite(e.x + e.y + e.hp), e.t); if (M.isU(e) && !D.T[e.t].air) assert(!S.rt.map.wall[M.C(e.x, e.y)], e.t + ' in wall'); assert(S.p.every(P => P.m >= 0 && P.g >= 0)); } }
  const ms = (Date.now() - t0) / S.tick; slow = Math.max(slow, ms); const w = S.over ? S.over.win : -1, k = [a, b].sort().join(''); dur.push(S.tick / 1200); (tally[k] ??= [0, 0, 0, 0])[w < 0 ? 3 : [a, b][w]]++;
  if (+process.argv[4]) console.log(D.races[a].name, 'v', D.races[b].name, 'map', s % 3, 'win', w < 0 ? 'none' : D.races[[a, b][w]].name + '(p' + w + ')', (S.tick / 1200).toFixed(1) + 'min', 'peak', peak, ms.toFixed(2) + 'ms/tick', S.p.map(P => P.st.mined + '/' + P.st.made + '/' + P.st.killed).join('  '));
}
for (const k in tally) console.log(k.split('').map(i => D.races[i].name).join(' v '), D.races.map((r, i) => r.name + ' ' + tally[k][i]).join(', '), 'undecided', tally[k][3]);
console.log('minutes', dur.map(x => x.toFixed(0)).join(' '), '| slowest', slow.toFixed(2), 'ms/tick');
