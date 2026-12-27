// SB / BB tags sit on exactly the seats that posted the blinds, every hand, and move round with the button
import { chromium } from 'playwright'; import fs from 'fs';
const [file, W, H] = [process.argv[2], +(process.argv[3] || 390), +(process.argv[4] || 844)];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, deviceScaleFactor: 2, isMobile: W < 900, hasTouch: W < 900 })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
await p.evaluate(() => document.querySelector('[data-playnow]').click()); await p.waitForSelector('[data-act]', {timeout: 60000});
const seen = new Set(); let bad = 0, checked = 0, shot = false;
for (let k = 0; k < 400 && checked < 6; k++) {
  const r = await p.evaluate(() => { const T = __ctx.T; if (!T || !["preflop", "flop", "turn", "river"].includes(T.phase)) return null;
    const lines = T.log.map(l => l.t), h = lines.lastIndexOf('#Hand ' + T.handNo), mine = T.log.slice(h);
    const who = re => { const l = mine.find(x => re.test(x.t)); return l ? T.seats.findIndex(s => s && s.pid === l.p) : -1; };
    const tag = cls => [...document.querySelectorAll('#seats .sw')].findIndex(w => w.querySelector('.blind.' + cls));
    return {hand: T.handNo, sbLog: who(/^posts small blind/), bbLog: who(/^posts big blind/), sbTag: tag('sb'), bbTag: tag('bb'), nSb: document.querySelectorAll('.blind.sb').length, nBb: document.querySelectorAll('.blind.bb').length, button: T.button}; });
  if (r && !seen.has(r.hand)) { seen.add(r.hand); checked++;
    const ok = r.sbTag === r.sbLog && r.bbTag === r.bbLog && r.nSb === 1 && r.nBb === 1; if (!ok) bad++;
    console.log((ok ? 'ok ' : 'BAD') + ' hand ' + r.hand + ': button ' + r.button + ' | SB posted by seat ' + r.sbLog + ', tag on ' + r.sbTag + ' | BB posted by seat ' + r.bbLog + ', tag on ' + r.bbTag);
    if (r.sbTag === 0 || r.bbTag === 0) { await p.waitForTimeout(400); await p.screenshot({path: '/tmp/rb-gfx/blinds-me-' + W + '.png'}); }
    if (!shot) { shot = true; await p.waitForTimeout(500); await p.screenshot({path: '/tmp/rb-gfx/blinds-' + W + '.png'}); } }
  if (await p.$('[data-act]')) await p.click('[data-act="fold"]').catch(() => {});
  await p.waitForTimeout(250);
}
console.log(bad ? 'FAIL ' + bad + ' hands wrong' : 'PASS tags matched the blinds in ' + checked + ' hands'); console.log('errors', JSON.stringify(errs)); await b.close();
