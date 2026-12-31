// Pure game rules. No drawing in here, so tools/test.mjs can play whole years quickly.
import { CAREERS, SKILLS, NEEDS, LEVELS, EVENTS, FOLKS, ASKS, GOALS, HIDDEN, stateOf, regFee, regApplies, regJobs } from './data.js';
import { tasks } from './work.js';

export const YEAR = 52, TAX_WEEKS = { 15: 'April', 24: 'June', 37: 'September' }, TAX = .22, DRAW = 500;
export const career = s => CAREERS.find(c => c.id === s.career);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const money = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');

export function rnd(s) { // seeded, so a saved game stays the same game
  s.seed = (s.seed + 0x6D2B79F5) | 0; let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];

export const EVENINGS = 3, CARD_FEE = .029, SLOW = 1500; // site visits a week; what card processors keep; jobs this big take a few days to decide
export const PAYCHECK = 700; // a week of take-home pay from the day job, a game estimate
const newMonth = () => ({ rev: 0, mat: 0, over: 0, misc: 0, draw: 0 });
export function fix(s) { s.bids ??= []; s.eve ??= EVENINGS; s.mo ??= newMonth(); s.hr ??= 8; s.energy ??= 100; s.talks ??= 0; s.knocks ??= []; s.found ??= 0; if (!s.skills) oldSkills(s); for (const L of s.leads) if (!L.sub && !L.going) dress(s, L); return s; } // brings older saves up to date

export function newGame({ career: id, name, hero, owner, state = 'ID', seed = (Math.random() * 1e9) | 0 }) {
  const c = CAREERS.find(x => x.id === id);
  const s = { v: 1, seed, career: id, name, hero, owner, state, reqs: c.reqs.filter(r => r !== 'register' || regApplies(stateOf({ state }))), week: 1, days: 5, cash: c.cash, start: c.cash, rep: 2.2, done: 0, lost: 0, won: 0, best: 0, crew: 0,
    structure: null, flags: {}, taxRate: 0, taxJar: 0, qProfit: 0, taxOwed: 0, loan: 0, ads: 0, flyers: 0, network: 0, leads: [], jobs: [], owed: 0, invoices: [], cards: [], seen: {}, goals: [], log: [],
    bids: [], eve: EVENINGS, mo: newMonth(), rev: 0, cost: 0, fines: 0, drawTotal: 0, red: 0, nextId: 1, hist: [c.cash], over: null, hr: 8, energy: 100, talks: 0, knocks: [], found: 0, skills: {}, opened: [] };
  addLead(s, { job: 0 }); addLead(s, { job: 1 });
  return s;
}

export const month = s => Math.min(11, Math.floor((Math.min(s.week, 52) - 1) / 52 * 12));
export const maxDays = s => (s.dayjob ? 2 : 5) + s.crew * 4; // with a day job, only weekends are yours
export const learn = (s, id) => { if (id && !s.cards.includes(id)) { s.cards.push(id); return true; } return false; };
export const owedTotal = s => s.invoices.reduce((a, i) => a + i.amt, 0);
const sync = s => { s.owed = owedTotal(s); };

function spend(s, n, biz = true, cat = 'misc') { s.cash -= n; if (biz) { s.cost += n; s.qProfit -= n; s.mo[cat] += n; } }
// Pulled over. A ticket, the damage you did, and people read the name on your truck
export function ticket(s, stars, hits) {
  const fine = [0, 85, 170, 320][stars] || 85, fix = Math.min(300, hits * 75), total = fine + fix; spend(s, total); s.fines += total; const seen = stars > 1; if (seen) s.rep = clamp(s.rep - .05, 1, 5); learn(s, 'auto'); return { fine, fix, total, seen };
}
export function earn(s, n) { // returns the part that went into the tax jar
  s.cash += n; s.rev += n; s.qProfit += n; s.mo.rev += n;
  const j = Math.round(n * s.taxRate); s.cash -= j; s.taxJar += j; return j;
}

// ---------- skills ----------
const XP = [0, 0, 30, 100, 250, 540]; // points to reach each level, Beginner to Master
export const skills = s => SKILLS[s.career];
export const lvl = (s, k) => { const x = s.skills[k] || 0; let n = 1; while (n < 5 && x >= XP[n + 1]) n++; return n; };
export const progress = (s, k) => { const n = lvl(s, k); return n > 4 ? 1 : ((s.skills[k] || 0) - XP[n]) / (XP[n + 1] - XP[n]); };
export const skillOf = (s, task) => skills(s).find(k => k.of.split(' ').includes(task)) || skills(s)[0];
export const needs = (s, job) => Object.entries(NEEDS[job] || {}).map(([k, n]) => ({ k, n, name: skills(s).find(x => x.id === k).n, ok: lvl(s, k) >= n }));
export const canDo = (s, j) => needs(s, j[0]).every(n => n.ok);
export const levelSum = s => skills(s).reduce((a, k) => a + lvl(s, k.id) - 1, 0); // 0 to 16
export const skillCalls = s => levelSum(s) * .035; // extra calls a week because people have heard you're good
function oldSkills(s) { s.skills = {}; s.opened = []; if (s.done > 3) career(s).jobs.forEach((j, i) => { if (i > 2 && i < 6 && s.rep >= j[4]) { s.opened.push(i); for (const [k, n] of Object.entries(NEEDS[j[0]] || {})) s.skills[k] = Math.max(s.skills[k] || 0, XP[n]); } }); } // saves from before skills keep the jobs they had
function gain(s, list) { // list: [skill, points]. Returns what changed, for the screen
  const out = {}; for (const [k, p] of list) { const o = out[k.id] ??= { k, from: lvl(s, k.id), xp: 0 }; o.xp += p; s.skills[k.id] = Math.min(XP[5], (s.skills[k.id] || 0) + p); } return Object.values(out).map(o => ({ ...o, xp: Math.round(o.xp), to: lvl(s, o.k.id), at: progress(s, o.k.id) }));
}
// Bigger jobs you've just become ready for. Word gets around, so the first call comes right away
export function unlock(s) {
  const got = []; career(s).jobs.forEach((j, i) => { if (i > 2 && !s.opened.includes(i) && s.rep >= j[4] && canDo(s, j)) { s.opened.push(i); got.push(j); if (s.leads.length < 7) addLead(s, { job: i }); } }); return got;
}
export const classCost = (s, k) => [0, 80, 140, 240, 380, 0][lvl(s, k)];
export const nextLesson = s => { for (const j of career(s).jobs) { const n = needs(s, j[0]).find(n => !n.ok); if (n) return { ...n, job: j }; } return null; }; // what the next bigger job is waiting for
export function train(s, id, score) { // a day in class, with your hands on the real thing
  const k = skills(s).find(x => x.id === id), c = classCost(s, id); if (!k || !c || s.days < 1 || s.cash < c) return null; spend(s, c); s.days--; s.worked = true; s.hr = Math.max(s.hr, 16); s.energy = clamp(s.energy - 20, 0, 100);
  const cards = [learn(s, 'classes') && 'classes', s.career === 'remodel' && learn(s, 'leadsafe') && 'leadsafe'].filter(Boolean); const [up] = gain(s, [[k, 26 + 14 * score]]); return { up, cards, open: unlock(s) };
}

// What you know from the phone call alone: rough numbers, and maybe a problem nobody mentioned
function dress(s, L) {
  const r10 = n => Math.round(n / 10) * 10; L.seen = false; L.em = r10(L.m * (.75 + rnd(s) * .5)); L.ed = L.d > 2 ? Math.max(1, L.d + Math.round((rnd(s) - .6) * L.d * .5)) : L.d;
  L.going = [r10(L.fair * (.68 + rnd(s) * .14)), r10(L.fair * (1.15 + rnd(s) * .22))];
  if (rnd(s) < (L.d > 1 ? .42 : .18)) L.hid = { n: pick(s, HIDDEN[s.career]), m: r10(L.m * .1 + L.fair * .05) + 20, d: L.d > 1 ? 1 : 0 };
}
export function visit(s, id) { // an evening trip to see the job
  const L = s.leads.find(l => l.id === id); if (!L || L.seen || s.eve < 1) return null; s.eve--; s.hr = clamp(Math.max(s.hr, 17) + 1.25, 0, 23); s.energy = clamp(s.energy - 8, 0, 100); L.seen = true; learn(s, 'visit'); let found = null;
  if (L.hid && rnd(s) < .85) { found = L.hid; L.hid = null; L.fair = Math.round((L.fair + found.m * 1.25 + found.d * L.fair / L.d * .7) / 10) * 10; L.m += found.m; L.d += found.d; }
  L.em = L.m; L.ed = L.d; L.going = [Math.round(L.fair * .088) * 10, Math.round(L.fair * .114) * 10]; return { L, found };
}

export function addLead(s, { job, sub, house, who } = {}) {
  const c = career(s); let j;
  if (sub) { const [n, m, d, p] = c.sub; j = { n, m, d, fair: p, sub: true }; }
  else {
    const open = c.jobs.map((x, i) => [x, i]).filter(([x]) => s.rep >= x[4] && canDo(s, x));
    const w = open.map(([, i]) => i < 3 ? 3 - levelSum(s) * .1 : 2.1 + levelSum(s) * .06); let r = rnd(s) * w.reduce((a, b) => a + b, 0), k = 0;
    while ((r -= w[k]) > 0 && k < w.length - 1) k++;
    const [n, m, d, p] = c.jobs[job ?? open[k][1]]; j = { n, m, d, fair: p };
  }
  const v = .9 + rnd(s) * .25, free = FOLKS.filter(x => ![...s.leads, ...s.bids, ...s.jobs].some(l => l.who === x[0])), f = pick(s, free.length ? free : FOLKS);
  const used = new Set([...s.leads, ...s.bids, ...s.jobs].map(x => x.house)); let h = Math.floor(rnd(s) * 18), t = 0; if (house != null) h = house;
  while (used.has(h) && t++ < 18) h = (h + 1) % 18;
  const L = { id: s.nextId++, ...j, m: Math.round(j.m * v / 5) * 5, fair: Math.round(j.fair * v / 10) * 10, who: f[0], name: f[1], ask: pick(s, ASKS), house: h, ttl: 2, mood: .92 + rnd(s) * .2 };
  if (sub) { L.who = 'male-e'; L.name = 'Finch Builders'; L.ask = 'My price, my schedule. I pay 30 days after you finish.'; } else dress(s, L);
  if (who) [L.who, L.name] = who; s.leads.push(L); return L;
}

// ---------- ordinary life ----------
// Leaving your job. how: 'now', 'notice' (two more weeks of pay) or 'keep' (weekends only until you're ready)
export function leaveJob(s, how) {
  learn(s, 'cushion'); if (how === 'now') { s.dayjob = null; learn(s, 'health'); } else s.dayjob = how; if (how === 'notice') s.notice = 2; s.days = Math.max(maxDays(s), how === 'now' ? s.days : 0); if (how !== 'now') s.days = maxDays(s);
}
export const dayName = s => { const L = s.dayjob ? ['Saturday', 'Sunday'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], per = maxDays(s) / L.length, k = Math.ceil((maxDays(s) - s.days) / per - 1e-6) - (s.worked ? 1 : 0); return s.days <= 0 && !s.worked ? s.dayjob ? 'Sunday' : 'Saturday' : L[clamp(k, 0, L.length - 1)]; };
export const clock = s => { const h = Math.floor(s.hr) % 24, m = Math.floor(s.hr % 1 * 4) * 15; return `${h % 12 || 12}${m ? ':' + m : ''} ${h < 12 ? 'AM' : 'PM'}`; };
// The next morning. A day you didn't work is still a day gone
export function sleep(s, free) { const late = s.hr > 23.4; if (!s.worked && !free && s.days > 0) s.days -= Math.min(s.days, Math.max(1, Math.round(maxDays(s) / (s.dayjob ? 2 : 5)))); s.worked = false; s.hr = 8; s.energy = late ? 75 : 100; return { late, over: s.days <= 0 }; }
const tire = (s, n, hr) => { s.energy = clamp(s.energy - n, 0, 100); s.hr = clamp(s.hr + (hr || 0), 0, 23.9); };
export const TALKS = 8, FOUND = 2; // people you can chat up in a week, and how many of them can turn into work
// Talk to someone you meet. how: 'ask' about them, hand over a 'card', or go straight to the 'pitch'
export function meet(s, how, who, base) {
  s.talks++; tire(s, 3, .25); s.metAny = true; const p = (base ?? { ask: .42, card: .24, pitch: .12 }[how]) * (.7 + s.rep / 10); learn(s, 'hello');
  if (rnd(s) < p && s.found < FOUND && s.leads.length < 7) { s.found++; return { lead: addLead(s, { who }) }; }
  if (how === 'pitch' && rnd(s) < .4) { s.rep = clamp(s.rep - .02, 1, 5); return { cold: true }; } if (rnd(s) < .35) { s.network = Math.max(s.network, 1); return { friend: true }; } return {};
}
export const noSign = h => h % 5 === 2; // these homes have a "no soliciting" sign
export function knock(s, h, how) {
  s.knocks.push(h); s.metAny = true; tire(s, 4, .3); const dark = s.hr > 20 || s.hr < 9; if (noSign(h) || dark) { s.rep = clamp(s.rep - .04, 1, 5); return { cold: true, dark, sign: noSign(h) }; }
  if (rnd(s) < (how === 'see' ? .4 : .2) && s.found < FOUND && s.leads.length < 7) { s.found++; learn(s, 'cooling'); return { lead: addLead(s, { house: h }) }; } return {};
}
export function treat(s, id) { const [cost, up, hr] = { coffee: [4, 20, .2], meal: [14, 45, .7] }[id]; s.cash -= cost; s.energy = clamp(s.energy + up, 0, 100); s.hr = clamp(s.hr + hr, 0, 23.9); return cost; }

export function leadRate(s) {
  const c = career(s), F = s.flags;
  let r = .84 + (F.profile ? .4 : 0) + (F.site ? .25 : 0) + (F.signs ? .12 : 0) + (s.network > 0 ? .3 : 0) + Math.min(.15, s.done * .02) + skillCalls(s);
  let season = 1; if (c.seasonal) season = [.6, .7, 1, 1.2, 1.25, 1.2, 1.15, 1.1, 1.05, 1, .7, .55][month(s)];
  return (r * c.lead * (.72 + s.rep / 5 * .28) + (s.flyers > 0 ? .6 : 0)) * season * .9 + s.ads / c.cpl;
}

// ---------- quoting ----------
export function chance(s, L, price, dep, paper) {
  if (L.sub) return 1;
  const top = 1.09 + (s.rep - 3) * .09 + (L.seen ? .05 : -.04); // people trust someone who came to look
  let p = 1 / (1 + Math.exp((price / L.fair / L.mood - top) * 8.5));
  if (dep >= .5) p *= .9; if (paper) p *= 1.03; if (s.flags.gl) p *= 1.04;
  return clamp(p, .02, .96);
}
export function needsReg(s, price) {
  const R = stateOf(s).reg; if (!R || !s.reqs.includes('register') || s.flags.register) return false;
  const n = R.per === 'year' ? s.rev + price : price; return R.op === 'gt' ? n > R.min : n >= R.min;
}
// What a helper costs a week: $18 an hour or the state minimum, plus Social Security, Medicare and unemployment tax
export const helperWage = s => Math.max(18, stateOf(s).wage);
export function helperWeek(s) {
  const st = stateOf(s), pay = helperWage(s) * 40, unemployment = 7000 * (.6 + st.futa) / 100 + Math.min(st.base, pay * 52) * (st.sui ?? 2.7) / 100;
  return Math.round(pay * 1.0765 + unemployment / 52);
}
export const compWeek = s => Math.round(28 * stateOf(s).comp / 1.1); // $28 in Idaho, scaled by each state's average rate

// Send a price. Small jobs get an answer now; bigger ones wait until the end of the week.
export function quote(s, id, price, dep, paper) {
  const i = s.leads.findIndex(l => l.id === id), L = s.leads[i]; if (!L) return null;
  s.leads.splice(i, 1); const B = { ...L, price, dep, paper, ready: L.sub || L.fair < SLOW }; s.bids.push(B);
  return B.ready ? decide(s, id) : { wait: true, L: B };
}
export const answers = s => s.bids.filter(b => b.ready);
const drop = (s, b, why) => { s.bids = s.bids.filter(x => x !== b); if (why !== 'coi') s.lost++; return { won: false, why, L: b }; };
export function decide(s, id) {
  const b = s.bids.find(x => x.id === id); if (!b) return null; if (b.counter) return { counter: b.counter, L: b };
  if (b.sub && !s.flags.gl) return drop(s, b, 'coi');
  if (needsReg(s, b.price) && rnd(s) < .4) return drop(s, b, 'reg');
  if (rnd(s) <= chance(s, b, b.price, b.dep, b.paper)) return win(s, b);
  const c = Math.round(Math.min(b.price * .95, b.fair * b.mood * (.9 + rnd(s) * .1)) / 10) * 10; // close, so they haggle
  if (b.price > b.fair * .85 && b.price < b.fair * 1.4 && c > b.m * 1.1 && rnd(s) < .5) { b.counter = c; learn(s, 'haggle'); return { counter: c, L: b }; }
  return drop(s, b, b.price > b.fair * 1.12 ? 'price' : 'rick');
}
export function counter(s, id, how) { // take their price, trim the job to fit it, hold firm, or walk away
  const b = s.bids.find(x => x.id === id); if (!b?.counter) return null; const c = b.counter;
  if (how === 'take') { b.price = c; return win(s, b); }
  if (how === 'trim' && rnd(s) < .72) { b.price = c; b.trim = true; b.m = Math.round(b.m * .85); b.em = Math.round(b.em * .85); if (b.d > 3) { b.d--; b.ed = Math.max(1, b.ed - 1); } return win(s, b); }
  if (how === 'hold' && rnd(s) < .4) return win(s, b);
  return drop(s, b, how === 'walk' ? 'walk' : 'price');
}
function win(s, b) {
  s.bids = s.bids.filter(x => x !== b); if (needsReg(s, b.price)) s.bigUnreg = true;
  const cut = s.flags.tools && b.d > 2 ? 1 : 0, d = b.d - cut, J = { ...b, left: d, d, ed: Math.max(1, (b.ed ?? b.d) - cut), q: null, started: false, due: s.week + 4 };
  s.jobs.push(J); s.won++; s.best = Math.max(s.best, b.price); J.up = Math.round(b.price * b.dep); if (J.up) earn(s, J.up);
  return { won: true, L: J, up: J.up };
}

// ---------- work ----------
// The steps you'll do on this visit. A job's steps are spread over its days, in order, so finishing it means doing all of them
export function nextTasks(s, J) {
  const all = tasks(s.career, J.n); if (J.redo) return [all[all.length - 1]];
  const n = Math.min(s.days, J.left), at = d => Math.round(all.length * d / J.d), was = Math.max(0, J.d - J.left), a = at(was), b = J.left <= n ? all.length : at(was + n); return a < b ? all.slice(a, b) : [all[Math.min(a, all.length - 1)]];
}
export const jobLevel = (s, J) => { const r = J.sub ? 0 : career(s).jobs.find(x => x[0] === J.n)?.[4] || 0; return r >= 3 ? 2 : r ? 1 : 0; };
export function startJob(s, J) { if (J.started) return 0; J.started = true; spend(s, J.m, true, 'mat'); return J.m; }
// The problem nobody mentioned. how: 'change' asks the customer to pay, 'eat' pays for it yourself, 'hide' covers it up
export const surprise = J => !J.started && J.hid && !J.hid.how ? J.hid : null;
export const extraFor = J => Math.round((J.hid.m * 1.3 + J.hid.d * J.price / J.d * .7) / 10) * 10;
export function resolve(s, J, how) {
  const h = J.hid; h.how = how; learn(s, 'change'); if (how === 'hide') return { how };
  const extra = extraFor(J), yes = how === 'change' && rnd(s) < (J.paper ? .88 : .5); if (yes) { J.price += extra; J.extra = extra; }
  J.m += h.m; J.left += h.d; J.d += h.d; if (how === 'eat') s.rep = clamp(s.rep + .05, 1, 5); return { how, yes, extra };
}
export function workJob(s, id, score, each) { // score 0..1 from the mini-game, or null for a plain day of work
  const J = s.jobs.find(j => j.id === id); if (!J || s.days < 1) return null;
  if (surprise(J)) resolve(s, J, 'eat'); const mats = startJob(s, J), steps = nextTasks(s, J), learned = score == null ? [] : gain(s, steps.map((t, i) => [skillOf(s, t.id), (3 + 5 * (each?.[i] ?? score)) * (1 + jobLevel(s, J) * .4)])); const n = Math.min(s.days, J.left); J.left -= n; s.days -= n; s.worked = true; s.hr = 17; s.energy = clamp(s.energy - 40, 0, 100);
  if (score != null) J.q = J.q == null ? score : (J.q + score) / 2;
  if (J.left > 0) return { J, n, mats, finished: false, learned, open: unlock(s) };
  if (J.q != null && J.q < .4 && !J.redo) { J.redo = true; J.left = 1; learn(s, 'callback'); return { J, n, mats, finished: false, redo: true, learned, open: unlock(s) }; } // not good enough: go back and fix it for free
  s.jobs = s.jobs.filter(j => j !== J); s.done++; const caught = J.hid?.how === 'hide' && rnd(s) < .6 ? J.hid.m * 3 + 150 : 0;
  const q = J.q ?? .7, stars = q > .85 ? 5 : q > .62 ? 4 : q > .4 ? 3 : 2;
  const late = s.week > J.due ? 1 : 0, given = caught ? 1 : Math.max(1, stars - late); if (caught) { spend(s, caught); s.fines += caught; }
  const w = s.done < 4 ? .28 : .13; const was = s.rep; s.rep = clamp(s.rep + (given - s.rep) * w, 1, 5);
  let bal = J.price - (J.up ?? Math.round(J.price * J.dep)), note = '', paid = 0, jar = 0, dispute = 0, fee = 0;
  if (!J.paper && !J.sub && rnd(s) < .16) { dispute = Math.min(bal, Math.round(J.price * .35)); bal -= dispute; learn(s, 'contract'); }
  if (J.sub) { s.invoices.push({ who: J.name, amt: bal, wk: 4 + Math.floor(rnd(s) * 2) }); note = 'net30'; learn(s, 'sub'); }
  else if (rnd(s) < (s.flags.soft ? .1 : .24)) { s.invoices.push({ who: J.name, amt: bal, wk: 1 + Math.floor(rnd(s) * 3) }); note = 'late'; learn(s, 'cashflow'); }
  else { paid = bal; jar = earn(s, bal); if (rnd(s) < .45) { fee = Math.round(bal * CARD_FEE); spend(s, fee); if (fee > 20) learn(s, 'cards'); } }
  learn(s, 'costing');
  if (given === 5 && !caught && rnd(s) < .35) { addLead(s); note += ' referral'; }
  sync(s); const open = unlock(s);
  return { J, n, mats, finished: true, learned, open, stars: given, late, paid, jar, bal, dispute, fee, caught, note, profit: J.price - dispute - fee - caught - J.m, repUp: s.rep - was };
}

// ---------- errands ----------
export const glWeekly = s => career(s).gl / 4.33;
export function act(s, id, v) {
  const F = s.flags, day = () => { if (s.days < 1) return false; s.days--; s.worked = true; s.hr = Math.max(s.hr, 16); s.energy = clamp(s.energy - 20, 0, 100); return true; };
  switch (id) {
    case 'quit': s.dayjob = null; s.notice = 0; s.days += 3; learn(s, 'health'); return 'You handed in your badge. No more paycheck, and no more boss. All five weekdays are yours.';
    case 'sole': s.structure = 'sole'; learn(s, 'structure'); return 'You’re a sole proprietor. No filing needed. Just remember, it’s all on you.';
    case 'llc': spend(s, costOf(s, 'llc')); s.structure = 'llc'; learn(s, 'structure'); return `${s.name} is now an LLC.${stateOf(s).rep == null ? '' : ' File the annual report before the year ends.'}`;
    case 'ein': F.ein = true; learn(s, 'ein'); return 'Here’s your EIN. It cost nothing, as it should.';
    case 'register': spend(s, costOf(s, 'register')); F.register = true; learn(s, 'register'); return `Your contractor ${stateOf(s).reg.kind} came through. You can take on ${stateOf(s).reg.per === 'year' ? 'as much work as you like' : regJobs(stateOf(s).reg)}.`;
    case 'lookup': F.lookup = true; learn(s, 'register'); return 'Good habit. Always check before you quote.';
    case 'food': spend(s, 200); if (!day()) s.days = 0; F.food = true; learn(s, 'food'); return 'You passed the inspection. The license is on the wall and the seller’s permit was free.';
    case 'annual': spend(s, costOf(s, 'annual')); F.annual = true; learn(s, 'annual'); return `Report filed. It took five minutes and cost ${money(costOf(s, 'annual'))}.`;
    case 'bank': F.bank = true; return 'Your business account is open. Your groceries and your payroll can stop sharing a wallet.';
    case 'tax': s.taxRate = v; if (v) learn(s, 'taxes'); return v ? `The bank will move ${Math.round(v * 100)}% of every payment into your tax jar.` : 'Nothing is being set aside. Bold.';
    case 'loan': s.cash += 5000; s.loan = 5520; return '$5,000 is in your account. You’ll pay back $53 a week for two years.';
    case 'payloan': { const n = Math.min(s.loan, Math.max(0, s.cash)); s.cash -= n; s.loan -= n; return `You paid ${money(n)} on the loan.`; }
    case 'gl': F.gl = true; learn(s, 'gl'); return 'You’re covered. The agent emails your certificate of insurance.';
    case 'nogl': F.gl = false; if (F.register && stateOf(s).reg?.gl) { F.register = false; return 'Policy canceled. Your contractor paperwork went with it.'; } return 'Policy canceled. Drive carefully.';
    case 'comp': F.comp = true; learn(s, 'comp'); return 'Workers’ comp is active. Your crew is covered.';
    case 'profile': if (!day()) return null; F.profile = true; return 'Your free business profile is live. People can find you now.';
    case 'site': spend(s, 400); F.site = true; return 'Your website is up, and it even works on phones.';
    case 'signs': spend(s, 120); F.signs = true; return 'Yard signs ordered. Every job now advertises the next one.';
    case 'flyers': if (!day()) return null; spend(s, 60); s.flyers = 3; return 'You put 300 flyers on 300 doors. One dog had notes.';
    case 'network': if (!day()) return null; spend(s, 25); s.network = 5; return 'Breakfast with the local business group. Your pocket is full of cards.';
    case 'askrev': if (!day()) return null; F.askWeek = s.week; s.rep = clamp(s.rep + .12, 1, 5); learn(s, 'reviews'); return 'You asked past customers for honest reviews. Several said yes.';
    case 'ads': s.ads = v; learn(s, 'ads'); return v ? `Ads are running at ${money(v)} a week.` : 'Ads are off.';
    case 'tools': spend(s, 1200); F.tools = true; return 'Better tools! The work goes easier, and longer jobs take a day less.';
    case 'soft': F.soft = true; return 'Invoices now go out the minute a job is done, and fewer people pay late.';
    case 'hire': s.crew++; s.days += 4; learn(s, 'hire'); return 'You hired a helper! That’s four more work days a week, and one more person counting on you.';
    case 'fire': s.crew = Math.max(0, s.crew - 1); s.days = Math.min(s.days, maxDays(s)); return 'You had the hard talk. It never feels good.';
  }
  return null;
}
const FIXED = { food: 200, site: 400, signs: 120, flyers: 60, network: 25, tools: 1200 };
export const costOf = (s, id) => id === 'llc' ? stateOf(s).llc : id === 'annual' ? stateOf(s).rep || 0 : id === 'register' ? regFee(s) : FIXED[id] || 0;

// ---------- events ----------
export function applyFx(s, fx, out) {
  if (!fx) return;
  if (fx.cash > 0) { earn(s, fx.cash); out.cash += fx.cash; } else if (fx.cash) { spend(s, -fx.cash); out.cash += fx.cash; if (fx.cash <= -300) s.fines -= fx.cash; }
  if (fx.rep) { s.rep = clamp(s.rep + fx.rep, 1, 5); out.rep += fx.rep; }
  if (fx.days) { const n = Math.max(-s.days, fx.days); s.days += n; out.days += n; }
  if (fx.rest) s.energy = 100;
  if (fx.flag) s.flags[fx.flag] = true;
  if (fx.card && learn(s, fx.card)) out.cards.push(fx.card);
  for (let i = 0; i < (fx.lead || 0); i++) { addLead(s); out.leads++; }
  for (let i = 0; i < (fx.sub || 0); i++) { addLead(s, { sub: true }); out.leads++; }
  if (fx.insured) { const pay = s.flags.gl ? 500 : fx.insured; spend(s, pay); s.fines += pay; out.cash -= pay; out.note = s.flags.gl ? `Your insurance pays the rest. You pay the ${money(500)} deductible.` : `You have no insurance, so all ${money(pay)} is on you.`; }
  if (fx.collect && s.invoices.length) { const i = s.invoices.shift(); earn(s, i.amt); out.cash += i.amt; }
  if (fx.slow && s.invoices.length) s.invoices[0].wk += fx.slow;
  if (fx.invoice) s.invoices.push({ who: 'Dr. Lin', amt: fx.invoice[0], wk: fx.invoice[1] });
  sync(s);
}
export function choose(s, ev, i) {
  const o = ev.o[i], out = { cash: 0, rep: 0, days: 0, leads: 0, cards: [], note: '', text: o.r || '' };
  applyFx(s, o.fx, out);
  if (o.odds) { let r = rnd(s), k = 0; while (k < o.odds.length - 1 && (r -= o.odds[k][0]) > 0) k++; out.text = o.odds[k][1]; applyFx(s, o.odds[k][2], out); }
  return out;
}
export function rollEvent(s) {
  if (s.week < 2) return null;
  const urgent = EVENTS.filter(e => ['inspector', 'nofood', 'nocomp'].includes(e.id));
  const ok = e => e.need(s) && (s.seen[e.id] == null || (e.once === false && s.week - s.seen[e.id] >= e.gap));
  let e = urgent.find(x => ok(x) && rnd(s) < .35);
  if (!e) { if (rnd(s) > .5) return null; const pool = EVENTS.filter(x => ok(x) && !urgent.includes(x)); if (!pool.length) return null;
    let r = rnd(s) * pool.reduce((a, x) => a + x.w, 0); for (e of pool) if ((r -= e.w) <= 0) break; }
  s.seen[e.id] = s.week; if (e.id === 'inspector') s.bigUnreg = false; return e;
}

// ---------- end of week ----------
export function weeklyBills(s) {
  const c = career(s), b = [['Take-home pay for you', DRAW, false], ['Phone, fuel and rent', Math.round(c.bills / 4.33), true]];
  if (s.flags.gl) b.push(['Liability insurance', Math.round(glWeekly(s)), true]);
  if (s.crew) b.push([s.crew > 1 ? `${s.crew} helpers, with payroll tax` : 'Helper, with payroll tax', helperWeek(s) * s.crew, true]);
  if (s.flags.comp) b.push(['Workers’ comp', compWeek(s) * Math.max(1, s.crew), true]);
  if (s.ads) b.push(['Search ads', s.ads, true]);
  if (s.flags.soft) b.push(['Invoicing app', 9, true]);
  if (s.loan > 0) b.push(['Loan payment', Math.min(53, s.loan), false]);
  if (s.taxOwed > 0) b.push(['IRS payment plan', Math.min(60, s.taxOwed), false]);
  return b;
}
export const owesReport = s => s.structure === 'llc' && !s.flags.annual && stateOf(s).rep != null;
export function endWeek(s) {
  const R = { week: s.week, bills: weeklyBills(s), paid: [], expired: 0, tax: null, news: [], before: s.cash };
  for (const [n, a, biz] of R.bills) { spend(s, a, biz, 'over'); if (n === 'Take-home pay for you') { s.drawTotal += a; s.mo.draw += a; } if (n === 'Loan payment') s.loan -= a; if (n === 'IRS payment plan') s.taxOwed -= a; }
  if (s.dayjob) { s.cash += PAYCHECK; R.paid.push(['Your day job', PAYCHECK]); }
  s.invoices.forEach(i => i.wk--); for (const i of s.invoices.filter(i => i.wk <= 0)) { earn(s, i.amt); R.paid.push([i.who, i.amt]); } s.invoices = s.invoices.filter(i => i.wk > 0);
  s.leads.forEach(l => l.ttl--); R.expired = s.leads.filter(l => l.ttl <= 0).length; s.leads = s.leads.filter(l => l.ttl > 0);
  for (const j of s.jobs) if (s.week === j.due) R.news.push(`${j.name} is tired of waiting for “${j.n}.” Finish it soon or lose a star.`);
  if (TAX_WEEKS[s.week]) R.tax = payTax(s, TAX_WEEKS[s.week]);
  if (s.flyers) s.flyers--; if (s.network) s.network--;
  if (s.cash < 0 && s.flags.gl && s.cash < -800) { s.flags.gl = false; const reg = s.flags.register && stateOf(s).reg?.gl; if (reg) s.flags.register = false; R.news.push(reg ? 'Your insurance payment bounced. The policy lapsed, and your contractor paperwork went with it.' : 'Your insurance payment bounced, and the policy lapsed.'); }
  if (s.week === 46 && owesReport(s)) R.news.push(`A notice from the state: your LLC report is due soon. It costs ${money(costOf(s, 'annual'))}. File it at the State Office.`);
  if (s.week === 14) R.news.push('Tax day is next week. Check your tax jar in the books.');
  const m0 = month(s); s.week++; if (s.notice && !--s.notice) { s.dayjob = null; learn(s, 'health'); R.news.push('Your two weeks are up. They bought a cake with your name spelled wrong. It’s all you now.'); if (s.leads.length < 7) addLead(s); } s.hr = 8; s.energy = 100; s.worked = false; s.talks = s.found = 0; s.knocks = []; s.days = maxDays(s); s.eve = EVENINGS; s.bids.forEach(b => b.ready = true);
  if (month(s) !== m0 || s.week > YEAR) { R.month = { m: m0, ...s.mo, owed: owedTotal(s) }; s.last = R.month; s.mo = newMonth(); learn(s, 'pnl'); }
  if (s.week <= YEAR && rnd(s) < ({ lawn: .18, food: .16, remodel: .1 }[s.career] || 0)) { s.days--; const m = month(s); R.news.push(m < 2 || m > 10 ? 'Snow and ice this week. You lose a day, and the bills don’t.' : m > 4 && m < 8 ? 'A storm washes out Tuesday. You lose a work day.' : 'It rains all Monday. You lose a work day.'); }
  if (s.week <= YEAR) { let n = 0, L = leadRate(s), p = Math.exp(-L), k = 0, r = rnd(s), c = p; while (r > c && k < 7) { k++; p *= L / k; c += p; } n = k; while (n-- > 0 && s.leads.length < 7) addLead(s); if (s.flags.gl && s.done > 1 && rnd(s) < .09) addLead(s, { sub: true }); }
  if (s.week <= YEAR) { for (const j of unlock(s)) R.news.push(`Word is getting around. Someone called about a bigger job: ${j[0].toLowerCase()}.`); const N = nextLesson(s); if (N && s.rep >= N.job[4] - .2 && rnd(s) < .3) { learn(s, 'grow'); R.news.push(`Someone called about a bigger job: ${N.job[0].toLowerCase()}. You had to say “not yet.” It takes ${N.name.toLowerCase()} at level ${N.n}, and the trade school can help.`); } }
  s.hist.push(s.cash); s.red = s.cash < 0 ? s.red + 1 : 0; sync(s);
  if (s.cash < -3000 || s.red >= 4) s.over = 'broke';
  else if (s.week > YEAR) { R.final = payTax(s, 'January'); if (owesReport(s)) { R.dissolved = true; } s.over = 'year'; }
  R.after = s.cash; return R;
}
export function payTax(s, when) {
  const due = Math.max(0, Math.round(s.qProfit * TAX)), jar = Math.min(due, s.taxJar); s.taxJar -= jar; let rest = due - jar, plan = 0;
  const can = Math.max(0, Math.min(rest, s.cash - 200)); s.cash -= can; rest -= can;
  if (rest > 0) { plan = Math.round(rest * 1.05); s.taxOwed += plan; }
  const profit = s.qProfit; s.qProfit = 0; learn(s, 'taxes'); learn(s, 'draw'); s.taxPaid = (s.taxPaid || 0) + due - rest;
  return { when, due, jar, can, plan, profit };
}
export function checkGoals(s) { const got = []; for (const g of GOALS) if (!s.goals.includes(g.id) && !(g.skip && g.skip(s)) && g.ok(s)) { s.goals.push(g.id); got.push(g); } return got; }
export const goal = s => GOALS.find(g => !s.goals.includes(g.id) && !(g.skip && g.skip(s)));
export function grade(s) {
  const net = s.cash + s.taxJar + owedTotal(s) - s.loan - s.taxOwed, up = net - s.start;
  const pts = (up > 0 ? 2 : 0) + (up > 12000 ? 1 : 0) + (up > 35000 ? 1 : 0) + (s.rep >= 3.8 ? 1 : 0) + (s.rep >= 4.4 ? 1 : 0) + (s.cards.length >= 18 ? 1 : 0) + (s.flags.gl ? 1 : 0);
  return { net, up, g: s.over === 'broke' ? 'Closed' : pts >= 7 ? 'A' : pts >= 5 ? 'B' : pts >= 3 ? 'C' : 'D' };
}
