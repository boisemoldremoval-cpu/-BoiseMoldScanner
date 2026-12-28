// screenshots + clipping checks at one viewport: node land.mjs <html> <W> <H> <tag>
import { chromium } from 'playwright'; import fs from 'fs';
const mc = async (pg, c, t) => { const sel = '[data-cmd="' + c + '"]'; for (let k = 0; k < (t || 15000) / 250; k++) { if (await pg.$('#dock ' + sel + ', #buysheet .tmenu ' + sel)) break; if (await pg.$('#dock [data-cmd="menu"]') && await pg.isHidden('#buysheet')) { await pg.click('#dock [data-cmd="menu"]').catch(() => {}); await pg.waitForTimeout(150); continue; } await pg.waitForTimeout(250); } return pg.click('#dock ' + sel + ', #buysheet .tmenu ' + sel); };
const [file, W, H, tag] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
const out = '/tmp/rb-shots/'; fs.mkdirSync(out, {recursive: true});
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ctx = await b.newContext({ viewport: {width: W, height: H}, isMobile: W < 1000, hasTouch: true }); const p = await ctx.newPage();
await p.addInitScript(() => { try { localStorage.setItem('rb-tour', '1'); } catch (e) {} });
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
await p.goto('https://rb.test/');
const rep = [];
// is the open dialog fully reachable? (fits, or scrolls)
const sheetCheck = name => p.evaluate(n => { const s = document.querySelector('#buysheet .bs'); if (!s) return n + ': no sheet'; const r = s.getBoundingClientRect(), sc = s.scrollHeight > s.clientHeight + 2 && getComputedStyle(s).overflowY !== 'visible';
  const fits = r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1; return n + ': ' + (fits ? 'fits' : sc ? 'scrolls' : 'CUT top=' + Math.round(r.top) + ' bottom=' + Math.round(r.bottom) + '/' + innerHeight + ' w=' + Math.round(r.width) + '/' + innerWidth); }, name);
const sh = n => p.screenshot({path: out + tag + '-' + n + '.png'});
const hscroll = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
await p.waitForTimeout(700); await sh('1loader');
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await sh('2intro');
rep.push('intro: ' + await p.evaluate(() => { const b = document.getElementById('introGo').getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0 ? 'button visible' : 'BUTTON CUT ' + Math.round(b.top) + '-' + Math.round(b.bottom) + '/' + innerHeight; }));
await p.click('#introGo'); await p.waitForSelector('.setup'); await p.waitForTimeout(300); await sh('3setup'); rep.push(await sheetCheck('setup'));
await p.click('[data-setup-done]'); await p.waitForTimeout(1300); await sh('4gift'); rep.push(await sheetCheck('gift'));
await p.click('#buysheet [data-lucky-close]'); await p.waitForSelector('#wgo', {timeout: 5000}); await p.waitForTimeout(300); await sh('5wheel'); rep.push(await sheetCheck('wheel'));
await p.keyboard.press('Escape'); await p.waitForTimeout(300); await sh('6home'); rep.push('home hscroll ' + await hscroll());
await p.click('#bankBtn'); await p.waitForTimeout(300); await sh('7shop'); rep.push(await sheetCheck('shop')); await p.keyboard.press('Escape');
await p.click('#gear'); await p.waitForTimeout(300); rep.push(await sheetCheck('settings')); await p.keyboard.press('Escape');
await p.click('.tab[data-page="cash"]'); await p.click('[data-play="main"]'); await p.waitForTimeout(300); await sh('8buy'); rep.push(await sheetCheck('buyin'));
await p.click('[data-bs-go]'); await p.waitForSelector('[data-act]', {timeout: 40000}); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600); await sh('9table');
rep.push('table: ' + await p.evaluate(() => {
  const out = []; const vis = el => { const r = el.getBoundingClientRect(); return r; };
  const acts = [...document.querySelectorAll('[data-act]')].map(vis); const me = document.querySelector('.seat.me'); const dock = document.getElementById('dock').getBoundingClientRect();
  if (acts.some(r => r.bottom > innerHeight + 1 || r.right > innerWidth + 1)) out.push('ACTION BUTTONS CUT');
  const side = dock.left > (me ? me.getBoundingClientRect().right : 0);
  if (me) { const r = me.getBoundingClientRect(); if (!side && r.bottom > dock.top + 4) out.push('YOUR SEAT UNDER DOCK by ' + Math.round(r.bottom - dock.top)); if (r.top < 0) out.push('YOUR SEAT ABOVE TOP'); if (r.bottom > innerHeight) out.push('YOUR SEAT BELOW SCREEN by ' + Math.round(r.bottom - innerHeight)); }
  const tb = document.getElementById('table').getBoundingClientRect(); if (tb.top < 0) out.push('TABLE TOP CUT ' + Math.round(tb.top)); out.push(side ? 'side-by-side' : 'stacked');
  for (const s of document.querySelectorAll('.seat:not(.me) .pod')) { const r = s.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) out.push('seat off top/bottom'); }
  for (const s of document.querySelectorAll('.seat:not(.me) .pod')) { const r = s.getBoundingClientRect(); if (r.left < -2 || r.right > innerWidth + 2) out.push('seat off side'); }
  out.push('dock h=' + Math.round(dock.height) + ' of ' + innerHeight); out.push('hscroll ' + (document.documentElement.scrollWidth - innerWidth)); return out.join(', '); }));
await p.click('.seat:not(.me) .pod[data-prof] .pinfo').catch(() => {}); await p.waitForTimeout(400); rep.push(await sheetCheck('profile')); await sh('10profile'); await p.keyboard.press('Escape');
await mc(p, 'leave').catch(() => {}); await p.waitForFunction(() => __ctx.view === 'lobby', null, {timeout: 40000}).catch(() => {});
await p.click('.tab[data-page="spin"]'); await p.click('[data-spin="500"]'); await p.waitForTimeout(1500); await sh('11spin');
rep.push('spin wheel: ' + await p.evaluate(() => { const o = document.querySelector('#overlay .obox'); if (!o) return 'none'; const r = o.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1 ? 'fits' : 'CUT ' + Math.round(r.top) + '-' + Math.round(r.bottom) + '/' + innerHeight; }));
await p.waitForTimeout(3500);
await p.evaluate(() => { const T = __ctx.T; for (const s of T.seats) if (s && s.pid !== 'you') s.stack = 0; T.seats.forEach(s => { if (s) { s.inHand = false; s.contrib = 0; s.bet = 0; } }); T.phase = 'showdown'; T.result = {at: Date.now() - 9000, winners: []}; });
await p.waitForSelector('#overlay [data-spin]', {timeout: 20000}).catch(() => {}); await p.waitForTimeout(500); await sh('12win');
rep.push('tourney win box: ' + await p.evaluate(() => { const o = document.querySelector('#overlay .obox'), bt = document.querySelector('#overlay [data-spin]'); if (!o || !bt) return 'none'; const r = bt.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight ? 'button visible' : (o.scrollHeight > o.clientHeight ? 'scrolls' : 'CUT ' + Math.round(r.top) + '-' + Math.round(r.bottom)); }));
console.log(tag, W + 'x' + H, '\n  ' + rep.join('\n  '), '\n  errors', JSON.stringify(errs));
await b.close();
