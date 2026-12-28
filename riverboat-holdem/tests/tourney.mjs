import { chromium } from 'playwright'; import fs from 'fs';
const mc = async (pg, c, t) => { const sel = '[data-cmd="' + c + '"]'; for (let k = 0; k < (t || 15000) / 250; k++) { if (await pg.$('#dock ' + sel + ', #buysheet .tmenu ' + sel)) break; if (await pg.$('#dock [data-cmd="menu"]') && await pg.isHidden('#buysheet')) { await pg.click('#dock [data-cmd="menu"]').catch(() => {}); await pg.waitForTimeout(150); continue; } await pg.waitForTimeout(250); } return pg.click('#dock ' + sel + ', #buysheet .tmenu ' + sel); };
const file = process.argv[2], W = +(process.argv[3] || 390), H = +(process.argv[4] || 844);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, isMobile: W < 1000, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' / ')));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { (localStorage.setItem('rb-intro', '1'), localStorage.setItem('rb-tour', '1')); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
await p.evaluate(() => { __ctx.bank.balance = 60000; __ctx.lobbyKey = ''; });
const res = []; const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m); const C = f => p.evaluate(f);
const step = async (name, fn) => { try { const r = await fn(); ok(r !== false, name + (typeof r === 'string' ? ' — ' + r : '')); } catch (e) { ok(false, name + ' — ' + e.message.split('\n')[0]); } };
const sh = n => p.screenshot({path: '/tmp/rb-t-' + n + '-' + W + '.png'});
await step('Spin & Win: a prize wheel spins and lands on the multiplier', async () => {
  await p.click('.tab[data-page="spin"]'); await p.click('[data-spin="500"]'); await p.waitForSelector('#tspin', {timeout: 3000}); await p.waitForTimeout(900); await sh('spinning');
  await p.waitForSelector('.spinbox.landed', {timeout: 5000}); const t = await p.textContent('#wheelp'); const m = await C(() => __ctx.T.tourney.mult); await sh('landed');
  await p.waitForTimeout(2000); const gone = await p.isHidden('#overlay');
  return t.includes('×' + m) && gone ? t : t + ' gone=' + gone; });
await step('Live tournament info and the blinds schedule', async () => {
  await p.waitForSelector('#dock [data-cmd="menu"]', {timeout: 20000}); const meta = await p.textContent('#meta'); await mc(p, 'blinds'); const bl = await p.$$eval('.stand.blinds li', a => a.length); await p.keyboard.press('Escape');
  return /Rank/.test(meta) && /Avg/.test(meta) && /→/.test(meta) && bl === 12 ? meta.replace(/\s+/g, ' ') : meta + ' levels ' + bl; });
await step('9-player Sit & Go: seats fill up, then shuffle up and deal', async () => {
  await mc(p, 'askforfeit').catch(() => {}); await p.click('[data-cmd="forfeit"]').catch(() => {}); await p.waitForFunction(() => __ctx.view === 'lobby', null, {timeout: 10000});
  await p.click('.tab[data-page="spin"]'); await p.click('[data-sng="1000"][data-size="9"]'); await p.waitForSelector('.fillbox', {timeout: 3000}); await p.waitForTimeout(1300); await sh('fill');
  const c = await p.textContent('#fillc'); const n = await p.$$eval('.fillrow .fp', a => a.length);
  await p.waitForSelector('.slam', {timeout: 4000}); const sl = await p.textContent('.slam');
  return n === 9 && /SHUFFLE/.test(sl) ? c + ' · ' + sl : c + ' ' + n + ' ' + sl; });
const bust = idxs => p.evaluate(ix => { const T = __ctx.T; T.seats.forEach(s => { if (s) { s.inHand = false; s.bet = 0; s.contrib = 0; s.folded = false; } }); ix.forEach(i => { if (T.seats[i]) T.seats[i].stack = 0; }); T.phase = 'showdown'; T.result = {at: Date.now() - 9000, winners: []}; }, idxs);
await step('You get knocked out, can watch the rest, and the tournament plays on', async () => {
  await p.waitForFunction(() => __ctx.T.handNo >= 1 && (__ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting' || __ctx.T.toAct >= 0), null, {timeout: 20000});
  await bust([0]); await p.waitForSelector('#overlay [data-watch]', {timeout: 8000}); const head = await p.textContent('#overlay .ohead'); await p.click('#overlay [data-watch]'); await p.waitForTimeout(400);
  const hidden = await p.isHidden('#overlay'); const h0 = await C(() => __ctx.T.handNo);
  await p.waitForFunction(h => __ctx.T.handNo > h + 1, h0, {timeout: 30000}); const h1 = await C(() => __ctx.T.handNo);
  return hidden && h1 > h0 ? head + ' · watching, hands ' + h0 + '→' + h1 : head + ' hidden=' + hidden; });
await step('Bubble, heads-up and the final standings', async () => {
  await p.waitForFunction(() => __ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting', null, {timeout: 30000});
  const alive = await C(() => __ctx.T.seats.map((s, i) => s ? i : -1).filter(i => i >= 0)); await bust(alive.slice(0, alive.length - 4));
  const bub = await p.waitForFunction(() => [...document.querySelectorAll('.slam')].some(e => /BUBBLE/.test(e.textContent)), null, {timeout: 8000}).then(() => true).catch(() => false);
  await p.waitForFunction(() => __ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting', null, {timeout: 30000});
  const a2 = await C(() => __ctx.T.seats.map((s, i) => s ? i : -1).filter(i => i >= 0)); if (a2.length > 2) await bust(a2.slice(0, a2.length - 2));
  const hu = await p.waitForFunction(() => [...document.querySelectorAll('.slam')].some(e => /HEADS UP/.test(e.textContent)), null, {timeout: 8000}).then(() => true).catch(() => false);
  await p.waitForTimeout(1500); await p.waitForFunction(() => __ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting', null, {timeout: 30000});
  const a3 = await C(() => __ctx.T.seats.map((s, i) => s ? i : -1).filter(i => i >= 0)); await bust(a3.slice(0, 1));
  await p.waitForSelector('#overlay .stand li', {timeout: 10000}); await p.waitForTimeout(400); await sh('standings'); const rows = await p.$$eval('#overlay .stand li', a => a.map(x => x.textContent));
  return bub && hu && rows.length === 9 ? 'bubble + heads-up shown; ' + rows.slice(0, 3).join(' | ') : JSON.stringify({bub, hu, rows}); });
console.log(W + 'x' + H + '\n' + res.join('\n') + '\nerrors ' + JSON.stringify(errs)); await b.close();
