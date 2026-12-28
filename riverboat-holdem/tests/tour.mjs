import { chromium } from 'playwright'; import fs from 'fs';
const [file, W, H] = [process.argv[2], +(process.argv[3] || 390), +(process.argv[4] || 844)];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, deviceScaleFactor: 2, isMobile: W < 900, hasTouch: W < 900 })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
console.log('tour flag before:', await p.evaluate(() => localStorage.getItem('rb-tour')));
await p.evaluate(() => document.querySelector('[data-playnow]').click());
const shown = await p.waitForSelector('#tour .tr-box', {timeout: 25000}).then(() => true).catch(() => false);
console.log('guide shown:', shown, await p.evaluate(() => JSON.stringify({view: __ctx.view, tour: __ctx.tour, phase: __ctx.T && __ctx.T.phase, sheet: !document.getElementById('buysheet').hidden, sheetHtml: document.getElementById('buysheet').textContent.slice(0, 80)})));
if (shown) {
  const k = () => p.evaluate(() => __ctx.T.handNo + ':' + __ctx.T.phase + ':' + __ctx.T.toAct + ':' + __ctx.T.log.length);
  const k0 = await k(); await p.waitForTimeout(3000); console.log((k0 === await k() ? 'PASS' : 'FAIL') + ' practice table waits while the guide is open');
  let n = 0; while (await p.$('#tour [data-tour-next]') && n < 8) { await p.screenshot({path: '/tmp/rb-gfx/tour-' + W + '-' + n + '.png'}); console.log('  step', n + 1, await p.textContent('#tour h3')); await p.click('#tour [data-tour-next]'); await p.waitForTimeout(300); n++; }
  console.log((await p.isVisible('#tour .tr-box') ? 'FAIL' : 'PASS') + ' guide closes after the last step');
  console.log((await p.evaluate(() => localStorage.getItem('rb-tour')) === '1' ? 'PASS' : 'FAIL') + ' remembered, so it shows only once');
  const moved = await p.waitForFunction(k0 => (__ctx.T.handNo + ':' + __ctx.T.phase + ':' + __ctx.T.toAct + ':' + __ctx.T.log.length) !== k0, await k(), {timeout: 25000}).then(() => true).catch(() => false);
  console.log((moved || await p.$('[data-act]') ? 'PASS' : 'FAIL') + ' play carries on afterwards');
}
console.log('errors', JSON.stringify(errs)); await b.close();
