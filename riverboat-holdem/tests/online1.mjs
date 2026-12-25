// one player online (with the stand-in database): keep playing hand after hand, then miss a turn
import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const file = process.argv[2];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const ctx = await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await connect(p, store, 'u-ann', 'Ann');
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
console.log('online:', await p.evaluate(() => !ctx_local()).catch(() => null), await p.evaluate(() => ({local: __ctx.local, me: __ctx.me, bank: __ctx.bank && __ctx.bank.balance})));
await p.click('[data-playnow]');
await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'u-ann'), null, {timeout: 20000});
console.log('seated; host:', await p.evaluate(() => __ctx.isHost), 'players:', await p.evaluate(() => __ctx.T.seats.filter(Boolean).map(s => s.bot || s.pid).join(',')));
const me = () => p.evaluate(() => { const s = __ctx.T.seats.find(z => z && z.pid === 'u-ann'); return s && {stack: s.stack, inHand: s.inHand, sitOut: s.sitOut, waitBB: s.waitBB, hand: __ctx.T.handNo, phase: __ctx.T.phase}; });
const rebuy = async () => { if (await p.$('#dock [data-refill]')) await p.click('#dock [data-refill]').catch(() => {}); if (await p.$('[data-cmd="addchips"]') && (await me()).stack === 0) await p.click('[data-cmd="addchips"]').catch(() => {}); if (await p.$('[data-addon]')) { await p.waitForTimeout(150); await p.click('[data-addon]').catch(() => {}); } };
let played = new Set(); const t0 = Date.now();
while (Date.now() - t0 < 120000 && played.size < 6) { const m = await me(); if (m && m.inHand) played.add(m.hand); if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); if (await p.$('[data-cmd="postnow"]')) await p.click('[data-cmd="postnow"]').catch(() => {}); await rebuy(); await p.waitForTimeout(400); }
console.log('hands I was dealt while acting:', [...played].join(','), '| now', JSON.stringify(await me()));
const waitTurn = async () => { for (let k = 0; k < 200 && !(await p.$('[data-act]')); k++) { await rebuy(); if (await p.$('[data-cmd="postnow"]')) await p.click('[data-cmd="postnow"]').catch(() => {}); await p.waitForTimeout(400); } };
const idle = async () => { await waitTurn(); await p.waitForFunction(() => !document.querySelector('[data-act]'), null, {timeout: 40000}); await p.waitForTimeout(800); };
await idle(); const a1 = await me(); console.log('missed one turn → sitting out?', a1.sitOut);
const h1 = a1.hand; let dealt = false; for (let k = 0; k < 300 && !dealt; k++) { const m = await me(); if (m.hand > h1 && m.inHand) dealt = true; if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); await rebuy(); await p.waitForTimeout(300); }
console.log('dealt into a later hand after one miss:', dealt);
await idle(); const b1 = await me(); if (!b1.sitOut) { await idle(); }
const b2 = await me(); console.log('missed two in a row → sitting out?', b2.sitOut, '| big button shown:', !!(await p.$('#dock .big[data-cmd="sitout"]')));
await p.click('#dock .big[data-cmd="sitout"]'); await p.waitForTimeout(500); const h2 = (await me()).hand;
let back = false; for (let k = 0; k < 300 && !back; k++) { const m = await me(); if (m.hand > h2 && m.inHand) back = true; await rebuy(); await p.waitForTimeout(300); }
console.log("after tapping I'm back, dealt in again:", back);
console.log('errors', JSON.stringify(errs)); await b.close();
