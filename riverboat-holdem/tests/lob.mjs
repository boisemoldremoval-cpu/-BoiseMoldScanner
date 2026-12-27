import { chromium } from 'playwright'; import fs from 'fs';
const [file, tag, W, H, dpr] = [process.argv[2], process.argv[3] || 'lb', +(process.argv[4] || 390), +(process.argv[5] || 844), +(process.argv[6] || 2)];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, deviceScaleFactor: dpr, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(800);
const out = n => '/tmp/rb-gfx/' + tag + '-' + n + '.png';
for (const pg of ['home', 'cash', 'spin', 'rewards', 'ranks']) {
  await p.evaluate(g => { const t = document.querySelector('.tab[data-page="' + g + '"]'); t && t.click(); scrollTo(0, 0); }, pg); await p.waitForTimeout(700);
  await p.screenshot({path: out(pg), fullPage: true});
  const hs = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  if (hs) console.log('HSCROLL on', pg);
}
console.log('errors', JSON.stringify(errs)); await b.close();
