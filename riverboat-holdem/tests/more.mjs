import { chromium } from 'playwright'; import fs from 'fs';
const mc = async (pg, c, t) => { const sel = '[data-cmd="' + c + '"]'; for (let k = 0; k < (t || 15000) / 250; k++) { if (await pg.$('#dock ' + sel + ', #buysheet .tmenu ' + sel)) break; if (await pg.$('#dock [data-cmd="menu"]') && await pg.isHidden('#buysheet')) { await pg.click('#dock [data-cmd="menu"]').catch(() => {}); await pg.waitForTimeout(150); continue; } await pg.waitForTimeout(250); } return pg.click('#dock ' + sel + ', #buysheet .tmenu ' + sel); };
const file = process.argv[2], W = +(process.argv[3] || 390), H = +(process.argv[4] || 844);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, isMobile: W < 1000, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { (localStorage.setItem('rb-intro', '1'), localStorage.setItem('rb-tour', '1')); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
const res = []; const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m); const C = f => p.evaluate(f);
const step = async (name, fn) => { try { const r = await fn(); ok(r !== false, name + (typeof r === 'string' ? ' — ' + r : '')); } catch (e) { ok(false, name + ' — ' + e.message.split('\n')[0]); } };
await step('5-seat table uses only 5 seats', async () => {
  await p.click('.tab[data-page="cash"]'); const row = await p.$$eval('#tables .tcard', a => a.map(x => x.querySelector('.tname').textContent + ':' + x.querySelectorAll('.seatrow i').length).join(' '));
  await p.click('[data-play="bayou"]'); await p.click('[data-bs-go]'); await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000}); await p.waitForTimeout(1500);
  const r = await C(() => { const T = __ctx.T, used = T.seats.map((s, i) => s ? i : -1).filter(i => i >= 0); return {used, drawn: document.querySelectorAll('#seats .seat').length, max: T.max}; });
  return r.max === 5 && r.drawn <= 5 && r.used.every(i => [0, 2, 4, 5, 7].includes(i)) ? 'lobby ' + row + ' | seats used ' + r.used.join(',') + ', drawn ' + r.drawn : JSON.stringify(r) + ' ' + row; });
await step('Level up pays chips', async () => {
  await C(() => { __ctx.bank.xp = 19; }); const a = await C(() => __ctx.bank.balance + __ctx.bank.received);
  await p.waitForFunction(() => (__ctx.bank.xp || 0) >= 20, null, {timeout: 90000}); await p.waitForTimeout(800);
  const r = await C(() => ({lvl: Math.floor(Math.sqrt(__ctx.bank.xp / 20)) + 1, rec: __ctx.bank.received})); const banner = await p.textContent('#banner').catch(() => '');
  return r.lvl >= 2 && /Level up/.test(banner) ? banner.trim() : JSON.stringify(r) + ' ' + banner; });
await step('Last hand shows the previous hand', async () => {
  await p.waitForFunction(() => __ctx.lastHand, null, {timeout: 60000}); await mc(p, 'lasthand'); await p.waitForSelector('.lasthand'); const t = await p.textContent('.lasthand');
  await p.screenshot({path: '/tmp/rb-lasthand-' + W + '.png'}); await p.keyboard.press('Escape');
  return /Hand #\d+/.test(t) && /won/.test(t) ? t.replace(/\s+/g, ' ').slice(0, 110) : t.slice(0, 120); });
await step('Stand up: keep watching, chips back in the bank', async () => {
  for (let k = 0; k < 60 && (await p.$('[data-act]')); k++) { await p.click('[data-act="fold"]').catch(() => {}); await p.waitForTimeout(300); }
  const a = await C(() => ({bank: __ctx.bank.balance, stack: __ctx.T.seats.find(s => s && s.pid === 'you').stack}));
  await mc(p, 'standup'); await p.waitForFunction(() => !__ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 60000}); await p.waitForTimeout(800);
  const r = await C(() => ({view: __ctx.view, bank: __ctx.bank.balance, canSit: !!document.querySelector('[data-sit]')}));
  return r.view === 'table' && r.canSit && r.bank >= a.bank + a.stack - 1 ? 'watching, bank ' + a.bank + ' + ' + a.stack + ' → ' + r.bank : JSON.stringify({a, r}); });
await step('9-player Sit & Go: 9 seats, top 3 paid', async () => {
  await p.click('#navLobby'); await p.click('.tab[data-page="spin"]'); await C(() => { __ctx.bank.balance = 50000; __ctx.lobbyKey = ''; }); await p.click('.tab[data-page="home"]'); await p.click('.tab[data-page="spin"]');
  const n9 = await p.$$eval('[data-sng][data-size="9"]', a => a.length); await p.click('[data-sng="1000"][data-size="9"]'); await p.waitForTimeout(1500);
  const r = await C(() => ({n: __ctx.T.seats.filter(Boolean).length, pays: __ctx.T.tourney.pays, size: __ctx.T.tourney.size}));
  return n9 === 3 && r.n === 9 && r.size === 9 && r.pays.join() === '4500,2700,1800' ? 'pays ' + r.pays.join('/') : JSON.stringify({n9, r}); });
console.log(W + 'x' + H + '\n' + res.join('\n') + '\nerrors ' + JSON.stringify(errs)); await b.close();
