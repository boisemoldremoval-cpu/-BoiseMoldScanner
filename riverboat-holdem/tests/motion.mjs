// texture close-ups at 3x, frame strips of the deal and pot push, and frame-time stats under a 4x slower CPU
import { chromium } from 'playwright'; import fs from 'fs';
const file = process.argv[2], out = process.env.SHOTS || '/tmp/rb-anim/'; fs.mkdirSync(out, {recursive: true});
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ctx = await b.newContext({ viewport: {width: 390, height: 844}, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
await p.click('[data-playnow]'); await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000});
// frame-time recorder
await p.evaluate(() => { window.__ft = []; let last = performance.now(); const f = t => { __ft.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
// deal strip: wait for a new hand, then grab frames
const h0 = await p.evaluate(() => __ctx.T.handNo);
await p.waitForFunction(h => __ctx.T.handNo > h || __ctx.T.phase === 'preflop', h0, {timeout: 60000});
for (let k = 0; k < 6; k++) { await p.screenshot({path: out + 'deal-' + k + '.png', clip: {x: 0, y: 80, width: 390, height: 520}, scale: 'css'}); await p.waitForTimeout(110); }
// pot push strip at the next showdown
await p.waitForFunction(() => __ctx.T.phase === 'showdown', null, {timeout: 90000});
for (let k = 0; k < 6; k++) { await p.screenshot({path: out + 'push-' + k + '.png', clip: {x: 0, y: 80, width: 390, height: 520}, scale: 'css'}); await p.waitForTimeout(140); }
// play on for 20 s, folding/calling, to collect frame times
const t0 = Date.now(); while (Date.now() - t0 < 20000) { if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); await p.waitForTimeout(300); }
const ft = await p.evaluate(() => __ft.slice(5));
await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1});
ft.sort((a, b) => a - b); const pct = q => Math.round(ft[Math.floor(ft.length * q)]);
console.log('frames', ft.length, 'median ms', pct(0.5), 'p95', pct(0.95), 'p99', pct(0.99), 'over 50ms', ft.filter(x => x > 50).length);
// close-ups at full 3x resolution
await p.waitForTimeout(800);
await p.screenshot({path: out + 'felt-3x.png', clip: {x: 60, y: 260, width: 270, height: 220}});
const card = await p.$('.seat.me .card'); if (card) await card.screenshot({path: out + 'mycard-3x.png'});
const chip = await p.$('.bet .chips, #potrow .chips'); if (chip) await chip.screenshot({path: out + 'chips-3x.png'});
const pod = await p.$('.seat:not(.me) .pod'); if (pod) await pod.screenshot({path: out + 'pod-3x.png'});
await b.close();
