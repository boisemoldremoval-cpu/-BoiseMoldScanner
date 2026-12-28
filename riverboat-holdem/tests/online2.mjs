// two real players at one online table (stand-in database), random play for a few minutes,
// then the host leaves and the other player's browser must take over dealing
import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const mc = async (pg, c, t) => { const sel = '[data-cmd="' + c + '"]'; for (let k = 0; k < (t || 15000) / 250; k++) { if (await pg.$('#dock ' + sel + ', #buysheet .tmenu ' + sel)) break; if (await pg.$('#dock [data-cmd="menu"]') && await pg.isHidden('#buysheet')) { await pg.click('#dock [data-cmd="menu"]').catch(() => {}); await pg.waitForTimeout(150); continue; } await pg.waitForTimeout(250); } return pg.click('#dock ' + sel + ', #buysheet .tmenu ' + sel); };
const file = process.argv[2], MIN = +(process.argv[3] || 3);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
const errs = [];
async function player(id, name) {
  const ctx = await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(id + ': ' + e.message)); await connect(p, store, id, name);
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
  await p.evaluate(() => { try { (localStorage.setItem('rb-intro', '1'), localStorage.setItem('rb-tour', '1')); } catch (e) {} }); await p.reload();
  await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('[data-playnow]'); await p.waitForFunction(i => __ctx.T && __ctx.T.seats.some(s => s && s.pid === i), id, {timeout: 30000});
  return {id, p, turns: 0, hands: new Set(), acts: 0};
}
const A = await player('u-ann', 'Ann'); await new Promise(r => setTimeout(r, 4000)); const B = await player('u-bob', 'Bob');
const info = q => q.p.evaluate(i => { const T = __ctx.T, s = T && T.seats.find(z => z && z.pid === i); return {host: __ctx.isHost, table: __ctx.tableId, hand: T ? T.handNo : -1, phase: T ? T.phase : '', inHand: !!(s && s.inHand), stack: s ? s.stack : null, bank: __ctx.bank && __ctx.bank.balance, sitOut: s && s.sitOut, wait: s && s.waitBB}; }, q.id);
console.log('Ann:', JSON.stringify(await info(A))); console.log('Bob:', JSON.stringify(await info(B)));
async function step(q) {
  const p = q.p; const m = await info(q).catch(() => null); if (!m) return;
  if (m.inHand) q.hands.add(m.hand);
  if (await p.$('[data-cmd="postnow"]')) await p.click('[data-cmd="postnow"]').catch(() => {});
  if (await p.$('#dock .big[data-cmd="sitout"]')) await p.click('#dock .big[data-cmd="sitout"]').catch(() => {});
  if (await p.$('#dock [data-refill]')) await p.click('#dock [data-refill]').catch(() => {});
  if (m.stack === 0 && await p.$('[data-cmd="addchips"]')) await p.click('[data-cmd="addchips"]').catch(() => {});
  if (await p.$('[data-addon]')) await p.click('[data-addon]').catch(() => {});
  if (await p.$('[data-act]')) { q.turns++; const r = Math.random(); const sel = r < .2 ? '[data-act="fold"]' : r < .8 ? '[data-act="call"],[data-act="check"]' : '[data-act="raise"]';
    await p.click(sel).catch(() => {}); q.acts++; }
}
let lastHand = -1, lastChange = Date.now(), stalls = 0; const t0 = Date.now();
while (Date.now() - t0 < MIN * 60000) {
  await Promise.all([step(A), step(B)]);
  const h = (await info(A)).hand; if (h !== lastHand) { lastHand = h; lastChange = Date.now(); } else if (Date.now() - lastChange > 60000) { stalls++; lastChange = Date.now(); console.log('STALL at hand', h, JSON.stringify(await info(A)), JSON.stringify(await info(B))); }
  await new Promise(r => setTimeout(r, 350));
}
const ha = await info(A), hb = await info(B);
console.log('after', MIN, 'min: hands played', ha.hand, '| Ann dealt', A.hands.size, 'hands, took', A.turns, 'turns | Bob dealt', B.hands.size, 'hands, took', B.turns, 'turns | stalls', stalls);
console.log('both see the same hand number:', ha.hand === hb.hand || Math.abs(ha.hand - hb.hand) <= 1, ha.hand, hb.hand);
// the host leaves (closes the page): the other player's browser must take over
const host = ha.host ? A : B, other = host === A ? B : A; console.log('host is', host.id, '— closing it');
await host.p.close(); const hh = (await info(other)).hand; const t1 = Date.now();
await other.p.waitForFunction(h => __ctx.isHost && __ctx.T.handNo > h, hh, {timeout: 120000}).then(() => console.log(other.id, 'took over dealing after', Math.round((Date.now() - t1) / 1000), 's; hands continue')).catch(() => console.log('TAKEOVER FAILED'));
// cash-out: the remaining player leaves and gets their stack back in the bank
for (let k = 0; k < 40 && (await other.p.$('[data-act]')); k++) { await other.p.click('[data-act="fold"]').catch(() => {}); await other.p.waitForTimeout(300); }
const before = await info(other); before.seatInfo = await other.p.evaluate(i => { const T = __ctx.T, s = T && T.seats.find(z => z && z.pid === i); return s && {phase: T.phase, hand: T.handNo, inHand: s.inHand, folded: s.folded, bet: s.bet, contrib: s.contrib}; }, other.id); await mc(other.p, 'leave').catch(() => {});
await other.p.waitForFunction(i => !__ctx.tables[__ctx.tableId || 'main'] || !Object.values(__ctx.tables).some(T => T.seats.some(s => s && s.pid === i)), other.id, {timeout: 60000}).catch(() => {});
let after = 0; for (let k = 0; k < 30; k++) { await other.p.waitForTimeout(1000); after = await other.p.evaluate(() => __ctx.bank.balance); if (after === before.bank + before.stack) { console.log('  credited after', k + 1, 's'); break; } }
console.log('  debug:', JSON.stringify(await other.p.evaluate(i => { const T = __ctx.tables.main; return {busy: __ctx.busy, result: T && T.result && {age: Date.now() - T.result.at, chat: T.result.chat, w: T.result.winners.length}, toAct: T && T.toAct, credits: T && T.credits, epoch: T && T.epoch, applied: __ctx.bank.applied, seated: T && T.seats.some(s => s && s.pid === i), leaving: T && (T.seats.find(s => s && s.pid === i) || {}).leaving, host: __ctx.isHost, view: __ctx.view, tableId: __ctx.tableId, phase: T && T.phase}; }, other.id)));
console.log('  at leave time:', JSON.stringify(before.seatInfo), '| log after:', JSON.stringify(await other.p.evaluate(() => { const T = Object.values(__ctx.tables).find(t => t && t.log); return T ? T.log.slice(-12).map(l => (l.p || '').slice(0, 10) + ' ' + l.t) : []; })));
console.log('leaving: stack', before.stack, '+ bank', before.bank, '→ bank now', after, after === before.bank + before.stack ? '(exact)' : '(CHECK: differs by ' + (after - before.bank - before.stack) + ')');
console.log('errors', JSON.stringify(errs.slice(0, 5))); await b.close();
