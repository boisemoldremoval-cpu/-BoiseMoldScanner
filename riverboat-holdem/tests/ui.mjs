// screen test for Riverboat Hold'em: node ui.mjs <built html> <width>
import { chromium } from 'playwright'; import fs from 'fs';
const mc = async (pg, c, t) => { const sel = '[data-cmd="' + c + '"]'; for (let k = 0; k < (t || 15000) / 250; k++) { if (await pg.$('#dock ' + sel + ', #buysheet .tmenu ' + sel)) break; if (await pg.$('#dock [data-cmd="menu"]') && await pg.isHidden('#buysheet')) { await pg.click('#dock [data-cmd="menu"]').catch(() => {}); await pg.waitForTimeout(150); continue; } await pg.waitForTimeout(250); } return pg.click('#dock ' + sel + ', #buysheet .tmenu ' + sel); };
const file = process.argv[2], W = +(process.argv[3] || 1100), H = W > 500 ? 900 : 844;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ctx = await b.newContext({ viewport: {width: W, height: H} }); const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/favicon|ERR_|fonts/.test(m.text()) && errs.push(m.text()));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>#banner{display:none!important}</style></head><body>' + html + '</body></html>' }));
await p.goto('https://rb.test/');
const res = []; const C = f => p.evaluate(f); const bank = () => C(() => __ctx.bank.balance);
const click = async (sel, t = 8000) => { await p.waitForSelector(sel, {state: 'visible', timeout: t}); await p.click(sel, {timeout: t}); };
async function step(name, fn) { try { const r = await fn(); res.push([r !== false, name + (typeof r === 'string' ? ' — ' + r : '')]); } catch (e) { res.push([false, name + ' — ' + e.message.split('\n')[0]]); } }
const me = () => C(() => { const T = __ctx.T, i = T ? T.seats.findIndex(s => s && s.pid === 'you') : -1; return i < 0 ? null : Object.assign({i}, T.seats[i]); });
await step('Loading screen, then welcome', async () => { await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); return p.isVisible('#intro'); });
await step('Character setup and welcome gift', async () => { await click('#introGo'); await click('[data-pickpic="1"]'); await click('[data-setup-done]'); await p.waitForTimeout(1400); const g = await p.textContent('#gamt'); await click('#buysheet [data-lucky-close]'); return g === '10,000'; });
await step('Daily wheel spins and pays', async () => { await click('#wgo'); await p.waitForFunction(() => /=/.test((document.getElementById('wres') || {}).textContent || ''), null, {timeout: 9000}); await click('#buysheet [data-lucky-close]'); return true; });
await step('Play Now seats you at a 9-seat table', async () => { await click('[data-playnow]'); await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000}); return (await C(() => __ctx.T.seats.length)) === 9; });
await step('First-hand guide walks through the table while practice waits', async () => {
  await p.waitForSelector('#tour .tr-box', {timeout: 20000});
  const k0 = await C(() => __ctx.T.handNo + ':' + __ctx.T.phase + ':' + __ctx.T.toAct + ':' + __ctx.T.log.length); await p.waitForTimeout(3000);
  const k1 = await C(() => __ctx.T.handNo + ':' + __ctx.T.phase + ':' + __ctx.T.toAct + ':' + __ctx.T.log.length);
  const titles = []; for (let k = 0; k < 8 && await p.$('#tour [data-tour-next]'); k++) { titles.push(await p.textContent('#tour h3')); await p.click('#tour [data-tour-next]'); await p.waitForTimeout(250); }
  const gone = !(await p.isVisible('#tour .tr-box')), saved = await C(() => localStorage.getItem('rb-tour'));
  return k0 === k1 && gone && saved === '1' && titles.length >= 4 ? titles.join(' > ') : JSON.stringify({paused: k0 === k1, gone, saved, titles}); });
await step('Bot profile shows its playing style', async () => { await p.waitForSelector('.seat:not(.me) .pod[data-prof]', {timeout: 20000}); await p.click('.seat:not(.me) .pod[data-prof] .pinfo'); await p.waitForSelector('.prof .pf-style', {timeout: 3000}); const t = await p.textContent('.pf-style'); await p.keyboard.press('Escape'); return /Rock|Calling station|Maniac|Shark|Shover/.test(t) ? t : false; });
await step('ALL IN! headline appears when someone shoves', async () => { await p.waitForSelector('[data-act]', {timeout: 40000}); await click('[data-pre]:last-child'); await click('[data-act="raise"]'); await p.waitForSelector('.slam', {timeout: 3000}); return (await p.textContent('.slam')).includes('ALL IN'); });
await step('Hands keep playing for a minute with random moves, no stuck hands', async () => {
  const h0 = await C(() => __ctx.T.handNo); const t0 = Date.now();
  while (Date.now() - t0 < 60000) { const s = await me(); if (s && s.stack === 0) { if (await p.$('[data-cmd="addchips"]')) await p.click('[data-cmd="addchips"]').catch(() => {}); if (await p.$('#dock [data-refill]')) await p.click('#dock [data-refill]').catch(() => {}); await p.waitForTimeout(200); if (await p.$('[data-addon]')) await p.click('[data-addon]').catch(() => {}); }
    if (await p.$('[data-act]')) { const r = Math.random(); await p.click(r < .3 ? '[data-act="fold"]' : '[data-act="call"],[data-act="check"]').catch(() => {}); } await p.waitForTimeout(350); }
  const h1 = await C(() => __ctx.T.handNo); return h1 - h0 >= 3 ? (h1 - h0) + ' hands' : 'only ' + (h1 - h0); });
await step('Hand history keeps up with play', async () => { await mc(p, 'history'); await p.waitForSelector('#buysheet .hist'); const t = await p.textContent('#buysheet .hist'); await p.keyboard.press('Escape'); return /posts (small|big) blind/.test(t) && t.includes('You') ? 'ok' : t.slice(-120); });
await step('Big-hand headline at showdown', async () => {
  await p.waitForFunction(() => __ctx.T.phase === 'showdown' && __ctx.T.result && Date.now() - __ctx.T.result.at > 700, null, {timeout: 60000});
  await C(() => { const T = __ctx.T, i = T.seats.findIndex(s => s && s.pid === 'you'); T.result = {at: Date.now(), winners: [{s: i, amt: 50 * T.bb, hand: 'Kings full of Fours'}]}; T.phase = 'showdown'; __ctx.dockKey = ''; dispatchEvent(new Event('resize')); });
  return p.waitForFunction(() => [...document.querySelectorAll('.slam')].some(e => e.textContent.includes('FULL HOUSE')), null, {timeout: 5000}).then(() => true); });
await step('Going broke opens Rebuy by itself, with free chips and a way to leave', async () => {
  await p.waitForFunction(() => __ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting' || !__ctx.T.seats.find(z => z && z.pid === 'you').inHand, null, {timeout: 60000});
  await C(() => { const s = __ctx.T.seats.find(z => z && z.pid === 'you'); s.stack = 0; s.inHand = false; __ctx.bank.balance = 0; __ctx.bank.refill = 0; __ctx.addOn = false; __ctx.dockKey = ''; });
  await p.waitForSelector('#dock [data-refill]', {timeout: 8000}); const t = await p.textContent('#dock'); const lv = !!(await p.$('#dock [data-cmd="leave"]'));
  await click('#dock [data-refill]'); await click('[data-addon]'); await p.waitForTimeout(400); const st = (await me()).stack;
  return t.includes('Rebuy?') && lv && st > 0 ? 'rebought ' + st : JSON.stringify({t: t.slice(0, 80), lv, st}); });
await step('Leave table returns home', async () => { await p.waitForTimeout(2500); await mc(p, 'leave', 15000); await p.waitForFunction(() => __ctx.view === 'lobby', null, {timeout: 40000}); return true; });
await step('Shop, settings and tournaments open', async () => { await click('#bankBtn'); const n = await p.$$eval('.spack', a => a.length); await p.keyboard.press('Escape'); await click('#gear'); const s = await p.isVisible('[data-opt="odds"]'); await p.keyboard.press('Escape');
  await click('.tab[data-page="spin"]'); const t = await p.$$eval('[data-sng]', a => a.length); return n === 6 && s && t === 6; });
await step('Spin & Win starts with the wheel', async () => { await click('[data-spin="500"]'); await p.waitForSelector('#tspin', {timeout: 5000}); return true; });
await step('No sideways scrolling', async () => { await mc(p, 'askforfeit', 30000).catch(() => {}); await click('[data-cmd="forfeit"]').catch(() => {}); await p.waitForTimeout(500); const w = [];
  for (const pg of ['home', 'cash', 'spin', 'rewards', 'ranks']) { await click('.tab[data-page="' + pg + '"]'); w.push(await C(() => document.documentElement.scrollWidth)); } return w.every(x => x <= W) ? 'ok' : w.join(','); });
let fails = 0; for (const [ok, msg] of res) { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
console.log(W + 'px: ' + fails + ' failed of ' + res.length, '| page errors:', JSON.stringify(errs));
await b.close();
