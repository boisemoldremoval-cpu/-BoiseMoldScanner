import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.setContent('<style>#intro,#loader,#banner{display:none!important}</style>' + html); await p.waitForSelector('#wgo', {timeout: 6000}).catch(() => {}); await p.keyboard.press('Escape');
await p.click('[data-playnow]'); await p.waitForSelector('[data-act]', {timeout: 60000});
await p.evaluate(() => { window.__n = 0; window.__why = []; const d = document.getElementById('dock'); new MutationObserver(ms => { for (const m of ms) if (m.target === d) { __n++; } }).observe(d, {childList: true});
  const orig = window.renderDock; });
await p.waitForTimeout(5000);
console.log('dock rebuilt', await p.evaluate(() => __n), 'times in 5 s of my turn');
// try the menu by real taps several times
let ok = 0; for (let k = 0; k < 5; k++) { if (!(await p.$('[data-act]'))) break; await p.tap('#dock [data-cmd="menu"]', {timeout: 3000}).then(() => ok++).catch(e => console.log('tap fail', e.message.split('\n')[0])); await p.waitForTimeout(300); const open = await p.isVisible('#buysheet .tmenu'); console.log('menu open', open); await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
await b.close();
