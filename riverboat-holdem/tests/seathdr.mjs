import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [W, H] of [[360, 640], [390, 844]]) {
  const p = await (await b.newContext({ viewport: {width: W, height: H}, isMobile: true, hasTouch: true })).newPage();
  const html = fs.readFileSync(process.argv[2], 'utf8');
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
  await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload(); await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
  await p.evaluate(() => document.querySelector('[data-playnow]').click()); await p.waitForSelector('[data-act]', {timeout: 60000});
  await p.click('#navLobby'); await p.waitForTimeout(800);
  const r = await p.evaluate(() => ({hs: document.documentElement.scrollWidth > innerWidth, nav: !!document.querySelector('#navTable:not([hidden])'), navVis: (() => { const e = document.getElementById('navTable'); const r = e.getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth; })()}));
  console.log(W, JSON.stringify(r)); await p.screenshot({path: '/tmp/rb-gfx/seathdr-' + W + '.png'});
}
await b.close();
