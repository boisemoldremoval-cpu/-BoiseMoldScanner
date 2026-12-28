// online table: the guide shows, steps aside on your turn (you can act), then comes back
import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n'); const errs = [];
const c = await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true }); const p = await c.newPage();
p.on('pageerror', e => errs.push(e.message)); await connect(p, store, 'u-ann', 'Ann');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
await p.click('[data-playnow]'); await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'u-ann'), null, {timeout: 30000});
console.log('online:', await p.evaluate(() => !__ctx.local));
let shown = false, yielded = false, actedWhileOpen = false, back = false;
const t0 = Date.now();
while (Date.now() - t0 < 120000 && !(shown && yielded && back)) {
  const st = await p.evaluate(() => ({tour: !!__ctx.tour, vis: !!document.querySelector('#tour .tr-box') && !document.getElementById('tour').hidden, held: !!(__ctx.tour && __ctx.tour.held)}));
  if (st.vis) shown = true;
  if (st.held) { yielded = true; if (await p.$('[data-act]')) { await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); actedWhileOpen = true; } }
  if (yielded && !st.held && st.vis) back = true;
  if (!st.tour && shown) break;
  if (await p.$('[data-cmd="postnow"]')) await p.click('[data-cmd="postnow"]').catch(() => {});
  await p.waitForTimeout(250);
}
console.log((shown ? 'PASS' : 'FAIL') + ' guide shows at an online table');
console.log((yielded && actedWhileOpen ? 'PASS' : 'FAIL') + ' guide steps aside on your turn so you can act');
console.log((back ? 'PASS' : 'FAIL') + ' guide comes back after you act');
console.log('errors', JSON.stringify(errs)); await b.close();
