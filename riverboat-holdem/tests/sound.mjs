import { chromium } from 'playwright'; import fs from 'fs';
const file = process.argv[2];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
let html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n').replace('const SBUF = {};', 'const SBUF = window.__SBUF = {};').replace('function play(k, when, vol) {', 'function play(k, when, vol) { (window.__played = window.__played || []).push(k);');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {});
await p.mouse.click(5, 5); await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
const dec = await p.evaluate(() => Object.fromEntries(Object.entries(window.__SBUF).map(([k, v]) => [k, v.filter(Boolean).length + ' (' + v.filter(Boolean).map(x => x.duration.toFixed(2) + 's').join(',') + ')'])));
console.log('decoded:', JSON.stringify(dec));
await p.click('[data-playnow]'); const t0 = Date.now();
while (Date.now() - t0 < 50000) { if (await p.$('[data-act]')) await p.click(Math.random() < 0.3 ? '[data-act="raise"]' : '[data-act="call"],[data-act="check"]').catch(() => {}); await p.waitForTimeout(400); }
const pl = await p.evaluate(() => { const c = {}; for (const k of window.__played || []) c[k] = (c[k] || 0) + 1; return c; });
console.log('recorded sounds played during 50 s of play:', JSON.stringify(pl), '| errors', JSON.stringify(errs)); await b.close();
