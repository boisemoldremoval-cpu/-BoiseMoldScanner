// online: the dealer closes the page in the middle of a hand they're still in.
// Expect: the other player's browser takes over quickly, the hand is cancelled, the leaver's bets are NOT refunded
// to them (they go to the players still in), and no chips appear or vanish.
import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const file = process.argv[2];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
const errs = [];
async function player(id, name) {
  const c = await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true }); const p = await c.newPage();
  p.on('pageerror', e => errs.push(id + ': ' + e.message)); await connect(p, store, id, name);
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
  await p.evaluate(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} }); await p.reload();
  await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('[data-playnow]'); await p.waitForFunction(i => __ctx.T && __ctx.T.seats.some(s => s && s.pid === i), id, {timeout: 30000});
  return p;
}
const A = await player('u-ann', 'Ann'); await new Promise(r => setTimeout(r, 3000)); const B = await player('u-bob', 'Bob');
const res = [];
// wait for a betting round where Ann (the dealer) is still in the hand and has chips in the pot, and Bob is in too
let snap = null; const t0 = Date.now();
while (Date.now() - t0 < 120000) {
  if (await B.$('[data-cmd="postnow"]')) await B.click('[data-cmd="postnow"]').catch(() => {});
  if (await A.$('[data-cmd="postnow"]')) await A.click('[data-cmd="postnow"]').catch(() => {});
  snap = await A.evaluate(() => { const T = __ctx.T; if (!__ctx.isHost || !["preflop", "flop", "turn", "river"].includes(T.phase) || T.runout) return null;
    const a = T.seats.find(s => s && s.pid === 'u-ann'), bb = T.seats.find(s => s && s.pid === 'u-bob');
    if (!a || !bb || !a.inHand || a.folded || !bb.inHand || bb.folded || a.contrib <= 0) return null;
    return {hand: T.handNo, seats: T.seats.map(s => s && {pid: s.pid, stack: s.stack, contrib: s.contrib, live: s.inHand && !s.folded, folded: s.inHand && s.folded}), credits: Object.assign({}, T.credits)}; });
  if (snap) break;
  // keep things moving: Bob calls/checks, Ann calls/checks
  for (const p of [A, B]) if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {});
  await new Promise(r => setTimeout(r, 250));
}
if (!snap) { console.log('FAIL never found a suitable hand'); process.exit(1); }
const ann = snap.seats.find(s => s && s.pid === 'u-ann'), bob = snap.seats.find(s => s && s.pid === 'u-bob');
const totalBefore = snap.seats.reduce((t, s) => t + (s ? s.stack + s.contrib : 0), 0);
console.log('hand', snap.hand, '| Ann stack', ann.stack, 'in pot', ann.contrib, '| Bob stack', bob.stack, 'in pot', bob.contrib, '| players still in', snap.seats.filter(s => s && s.live).length);
const t1 = Date.now(); await A.close({runBeforeUnload: true});
await B.waitForFunction(() => __ctx.isHost, null, {timeout: 60000});
const took = Math.round((Date.now() - t1) / 100) / 10;
await B.waitForTimeout(800);
const after = await B.evaluate(h => { const T = __ctx.T; return {log: T.log.map(l => (l.p || '') + ' ' + l.t).slice(-12), seats: T.seats.map(s => s && {pid: s.pid, stack: s.stack, contrib: s.contrib}), credits: Object.assign({}, T.credits), hand: T.handNo}; }, snap.hand);
const annCred = (after.credits['u-ann'] || 0) - (snap.credits['u-ann'] || 0);
const annSeat = after.seats.find(s => s && s.pid === 'u-ann');
const totalAfter = after.seats.reduce((t, s) => t + (s && s.pid !== 'u-ann' ? s.stack + s.contrib : 0), 0) + annCred + (annSeat ? annSeat.stack : 0);
const bobAfter = after.seats.find(s => s && s.pid === 'u-bob');
const cancelled = after.log.some(l => /cancelled/.test(l)), folded = after.log.some(l => /u-ann.*folds and leaves|Ann.*folds and leaves/.test(l));
res.push((took <= 10 ? 'PASS' : 'FAIL') + ' Bob took over dealing in ' + took + ' s');
res.push((cancelled ? 'PASS' : 'FAIL') + ' the hand was cancelled');
res.push((annCred + (annSeat ? annSeat.stack : 0) === ann.stack ? 'PASS' : 'FAIL') + ' Ann gets back only her stack (' + (annCred + (annSeat ? annSeat.stack : 0)) + ' of ' + ann.stack + '), not her ' + ann.contrib + ' in the pot');
res.push((bobAfter && bobAfter.stack + (after.hand > snap.hand ? bobAfter.contrib : 0) >= bob.stack + bob.contrib + Math.floor(ann.contrib / snap.seats.filter(s => s && s.live).length) ? 'PASS' : 'FAIL') + ' Bob gets his bets back plus a share of Ann\'s (' + bob.stack + ' + ' + bob.contrib + ' → ' + (bobAfter && bobAfter.stack + (after.hand > snap.hand ? bobAfter.contrib : 0)) + ' before the next blinds)');
res.push((totalAfter === totalBefore ? 'PASS' : 'FAIL') + ' no chips created or lost (' + totalBefore + ' → ' + totalAfter + ')');
console.log(res.join('\n')); console.log('log tail:', after.log.slice(-5).join(' | ')); console.log('errors', JSON.stringify(errs)); await b.close();
