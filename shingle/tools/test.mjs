// Plays whole years with simple bots: a careful owner should usually make it, a careless one usually shouldn't.
import { CAREERS, SKILLS, NEEDS, EVENTS, CARDS, STATES, cardFor } from '../data.js'; import * as S from '../sim.js'; import { ALL, JOBS } from '../work.js'; import fs from 'fs';
for (const e of EVENTS) for (const o of e.o) for (const c of [o.fx, ...(o.odds || []).map(x => x[2])]) if (c?.card && !CARDS[c.card]) throw Error('missing card ' + c.card);
// every job has real tasks, every task is used, and every picture exists
const mini = fs.readFileSync(new URL('../mini.js', import.meta.url), 'utf8'), hasPic = k => /^[cj]#/.test(k) || new RegExp(`[ {]${k}: ['\`]`).test(mini) || fs.existsSync(new URL(`../assets/item/${k}.webp`, import.meta.url)); let count = 0;
for (const c of CAREERS) { const used = new Set();
  for (const j of [...c.jobs, c.sub]) { const t = JOBS[c.id][j[0]]?.split(' '); if (!t || t.length < 3) throw Error('no tasks for ' + j[0]); for (const id of t) { if (!ALL[c.id][id]) throw Error('no task ' + id); used.add(id); } }
  for (const [id, t] of Object.entries(ALL[c.id])) { count++; if (!used.has(id)) throw Error('unused task ' + c.id + ' ' + id); const pics = [t.tool, t.icon, t.find, t.a, t.b, t.keep, t.pads, t.put, t.items?.map(x => x[1]?.length > 1 ? x[0] : x), t.bins?.map(x => x[1]), t.k === 'pipes' ? [t.from, t.to] : null].flat(3).filter(Boolean); for (const k of pics) if (!hasPic(k)) throw Error(`no picture "${k}" in ${c.id} ${id}`); } }
for (const c of CAREERS) { const all = SKILLS[c.id].flatMap(k => k.of.split(' ')); for (const id of Object.keys(ALL[c.id])) if (all.filter(x => x === id).length !== 1) throw Error('task needs exactly one skill: ' + c.id + ' ' + id); if (all.length !== Object.keys(ALL[c.id]).length) throw Error('skill lists an unknown task: ' + c.id);
  c.jobs.forEach((j, i) => { const n = NEEDS[j[0]]; if (!!n !== i > 2) throw Error('bad needs for ' + j[0]); for (const k in n) if (!SKILLS[c.id].some(x => x.id === k)) throw Error('no skill ' + k); }); }
console.log(count, 'tasks checked');
const CODES = Object.keys(STATES);
function play(id, seed, kind, state) { const smart = kind === 'careful', avg = kind === 'average';
  const s = S.newGame({ career: id, name: 'T', hero: 'worker', owner: 'x', seed, state });
  if (smart) { S.act(s, 'llc'); S.act(s, 'ein'); S.act(s, 'bank'); S.act(s, 'gl'); s.reqs.forEach(r => S.act(s, r)); S.act(s, 'tax', .22); S.act(s, 'profile'); } else { S.act(s, 'sole'); S.act(s, 'profile'); if (avg) { S.act(s, 'gl'); S.act(s, 'bank'); s.reqs.forEach(r => S.act(s, r)); } }
  while (!s.over) {
    const ev = S.rollEvent(s); if (ev) S.choose(s, ev, smart ? 0 : Math.floor(S.rnd(s) * ev.o.length));
    if (avg && s.week % 6 === 3 && s.cash > 800) S.act(s, 'flyers'); if (smart) { if (s.week === 2) S.act(s, 'flyers'); if (s.week === 4 && s.cash > 1500) S.act(s, 'site'); if (s.week % 5 === 0 && s.days > 2) S.act(s, 'network'); if (s.leads.length < 1 && s.cash > 1500) S.act(s, 'flyers'); if (!s.flags.tools && s.cash > 5000) S.act(s, 'tools'); if (s.week === 47) S.act(s, 'annual'); }
    const answer = r => { while (r?.counter) r = S.counter(s, r.L.id, smart ? r.counter > r.L.m * 1.25 + r.L.d * 170 ? 'take' : 'hold' : ['take', 'trim', 'hold', 'walk'][Math.floor(S.rnd(s) * 4)]); };
    for (const b of S.answers(s)) answer(S.decide(s, b.id));
    for (const L of [...s.leads]) if ([...s.jobs, ...s.bids].reduce((a, j) => a + (j.left ?? j.d), 0) < 9) { if (!L.sub && (smart || (avg && S.rnd(s) < .5))) S.visit(s, L.id); const mid = L.sub ? L.fair : (L.going[0] + L.going[1]) / 2; answer(S.quote(s, L.id, Math.round(L.sub ? mid : mid * (smart ? 1.01 : .88 + S.rnd(s) * .3)), smart ? .3 : 0, smart || (avg && S.rnd(s) < .6))); }
    for (const J of [...s.jobs]) if (s.days > 0 && S.surprise(J)) S.resolve(s, J, smart ? 'change' : ['change', 'eat', 'hide'][Math.floor(S.rnd(s) * 3)]);
    for (const J of [...s.jobs].sort((a, b) => a.due - b.due)) if (s.days > 0) S.workJob(s, J.id, smart ? .6 + S.rnd(s) * .4 : (avg ? .4 : .25) + S.rnd(s) * .55);
    if (smart) { const N = S.nextLesson(s); if (N && s.days > 0 && s.cash > 2500 && s.rep >= N.job[4] - .3) { S.train(s, N.k, .8); s.trained = (s.trained || 0) + 1; } } else if (avg && s.week % 9 === 5 && s.days > 0 && s.cash > 2000) { const N = S.nextLesson(s); if (N) S.train(s, N.k, .6); }
    S.endWeek(s); S.checkGoals(s);
    if (![s.cash, s.rep, s.days, s.taxJar].every(Number.isFinite) || s.days < 0 || s.eve < 0 || !Object.values(s.mo).every(Number.isFinite)) throw Error('bad state ' + JSON.stringify(s).slice(0, 300));
  } return s;
}
let bad = 0; // targets: careful 80%+, average 30-90%, careless under 50%
for (const c of CAREERS) { const row = [c.id.padEnd(8)]; for (const kind of ['careful', 'average', 'careless']) { const N = 306, r = []; for (let i = 0; i < N; i++) r.push(play(c.id, i * 7919 + 1, kind, CODES[i % 51])); const live = r.filter(s => s.over === 'year'), up = r.map(s => S.grade(s).up).sort((a, b) => a - b); const L = live.length / N; if (kind === 'careful' ? L < .8 : kind === 'average' ? L < .3 || L > .9 : L > .5) bad++; row.push(`${kind} survive ${(L * 100).toFixed(0)}% median ${up[N >> 1] | 0} jobs ${(r.reduce((a, s) => a + s.done, 0) / N).toFixed(0)} rep ${(r.reduce((a, s) => a + s.rep, 0) / N).toFixed(1)} skill ${(r.reduce((a, s) => a + S.levelSum(s) / 4 + 1, 0) / N).toFixed(1)} open ${(r.reduce((a, s) => a + s.opened.length, 0) / N).toFixed(1)}/4 |`); } console.log(row.join(' ')); }
// every state: the rules read well, and a careful remodeler can make it
for (const k of CODES) {
  for (const id in CARDS) { const c = cardFor(id, { state: k }); if (/undefined|NaN|null/.test(c.b + c.s) && c.s) throw Error(k + ' ' + id + ': ' + c.b); }
  const N = 60; let up = 0; for (let i = 0; i < N; i++) up += play('remodel', i * 104729 + 7, 'careful', k).over === 'year'; if (up / N < .75) { bad++; console.log(k, 'careful remodeler survives only', Math.round(up / N * 100) + '%'); }
}
console.log(bad ? bad + ' balance targets missed' : 'balance ok'); process.exitCode = bad ? 1 : 0;
