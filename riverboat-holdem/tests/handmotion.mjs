import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.setContent('<style>#intro,#loader,#banner{display:none!important}</style>' + html); await p.waitForSelector('#wgo', {timeout: 6000}).catch(() => {}); await p.keyboard.press('Escape');
await p.evaluate(() => { window.__adds = {}; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { const c = n.className || '?'; __adds[c] = (__adds[c] || 0) + 1; }))).observe(document.getElementById('fx'), {childList: true}); });
await p.click('[data-playnow]'); let shot = 0; const t0 = Date.now();
while (Date.now() - t0 < 40000) {
  if (await p.$('[data-act]')) await p.click(Math.random() < 0.5 ? '[data-act="fold"]' : '[data-act="call"],[data-act="check"]').catch(() => {});
  if (!shot && await p.$('#fx .foldc')) { await p.screenshot({path: '/tmp/rb-ms-fold.png'}); shot = 1; }
  await p.waitForTimeout(80);
}
console.log('fx items added:', JSON.stringify(await p.evaluate(() => __adds)), 'REDUCED', await p.evaluate(() => typeof REDUCED !== 'undefined' && REDUCED), 'errors', JSON.stringify(errs)); await b.close();
