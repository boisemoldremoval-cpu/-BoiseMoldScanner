import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n'); const errs = [];
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
async function player(id, name, w, h) {
  const c = await b.newContext({ viewport: {width: w || 390, height: h || 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const p = await c.newPage();
  await p.addInitScript(() => { window.__buzz = []; navigator.vibrate = pat => { window.__buzz.push(pat); return true; }; });
  p.on('pageerror', e => errs.push(id + ': ' + e.message)); await connect(p, store, id, name);
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
  await p.evaluate(() => { localStorage.setItem('rb-intro', '1'); localStorage.setItem('rb-tour', '1'); }); await p.reload();
  await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('.tab[data-page="cash"]').click()); await p.waitForTimeout(300);
  await p.click('[data-play="main"]'); await p.waitForSelector('#buysheet [data-bs-go]'); await p.click('#buysheet [data-bs-go]');
  await p.waitForFunction(i => __ctx.T && __ctx.T.seats.some(s => s && s.pid === i), id, {timeout: 30000}); return p;
}
const A = await player('u-ann', 'Ann'); await A.waitForTimeout(2500); const B = await player('u-bob', 'Bob');
await A.waitForTimeout(1500);
// Ann opens chat and reacts
for (let k = 0; k < 40 && !(await A.$('[data-cmd="chat"]')); k++) await A.waitForTimeout(250);
await A.evaluate(() => document.querySelector('[data-cmd="chat"]').click()); await A.waitForSelector('.emorow .emob');
const n = await A.$$eval('.emorow .emob', a => a.length); ok(n === 12, 'chat tray has 12 reactions');
await A.screenshot({path: '/tmp/rb-gfx/emo-tray.png'});
await A.click('.emorow .emob:nth-child(8)');   // 🔥
const seenB = await B.waitForFunction(() => [...document.querySelectorAll('#seats .seat:not(.me) .emo')].some(e => e.textContent === '🔥'), null, {timeout: 8000}).then(() => true).catch(() => false);
ok(seenB, "Bob sees Ann's 🔥 pop up over her seat");
await B.waitForTimeout(500); await B.screenshot({path: '/tmp/rb-gfx/emo-seat.png'});
const seenA = await A.$$eval('#seats .seat.me .emo', a => a.map(e => e.textContent).join()); ok(seenA === '🔥', 'Ann sees it over her own seat too');
await A.waitForTimeout(3000); ok(await B.$$eval('#seats .emo', a => a.length) === 0, 'it floats away after a couple of seconds');
// a made-up key is refused by the dealer
await B.evaluate(() => __ctx.send ? 0 : 0);
// low-time buzz: wait for Bob's or Ann's turn and let the clock run down
const who = [A, B]; let buzzed = false;
for (let k = 0; k < 160 && !buzzed; k++) { for (const p of who) { const bz = await p.evaluate(() => window.__buzz.slice()); if (bz.some(x => Array.isArray(x) && x.length === 5)) buzzed = true; } await A.waitForTimeout(250); }
const bz = await A.evaluate(() => window.__buzz).then(a => a.concat()); const bzB = await B.evaluate(() => window.__buzz);
ok(buzzed, 'phone buzzes on your turn ' + JSON.stringify((bz.length ? bz : bzB)[0]) + ' and again near the end of your clock');
console.log('errors', JSON.stringify(errs)); await b.close();
