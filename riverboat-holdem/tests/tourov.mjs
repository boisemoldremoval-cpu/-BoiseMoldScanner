import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
for (const [W, H] of [[390, 844], [360, 640], [844, 390], [667, 375], [1280, 800], [768, 1024]]) {
  const p = await (await b.newContext({ viewport: {width: W, height: H}, isMobile: W < 900, hasTouch: W < 900 })).newPage();
  const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
  await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload(); await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
  await p.evaluate(() => document.querySelector('[data-playnow]').click()); await p.waitForSelector('#tour .tr-box', {timeout: 25000});
  const bad = [];
  for (let k = 0; k < 8 && await p.$('#tour [data-tour-next]'); k++) {
    const o = await p.evaluate(() => { const a = document.querySelector('#tour .tr-hole').getBoundingClientRect(), bx = document.querySelector('#tour .tr-box').getBoundingClientRect();
      const ov = Math.max(0, Math.min(a.right, bx.right) - Math.max(a.left, bx.left)) * Math.max(0, Math.min(a.bottom, bx.bottom) - Math.max(a.top, bx.top));
      return {t: document.querySelector('#tour h3').textContent, cover: Math.round(100 * ov / Math.max(1, a.width * a.height)), off: bx.left < 0 || bx.top < 0 || bx.right > innerWidth + 1 || bx.bottom > innerHeight + 1}; });
    if (o.cover > 15 || o.off) bad.push(o.t + ' (covers ' + o.cover + '%' + (o.off ? ', off screen' : '') + ')');
    await p.click('#tour [data-tour-next]'); await p.waitForTimeout(200);
  }
  console.log(W + 'x' + H + ': ' + (bad.length ? 'box covers: ' + bad.join(', ') : 'box clear of the highlight on every step'));
}
await b.close();
