import { chromium } from 'playwright'; import fs from 'fs';
const file = process.argv[2], tag = process.argv[3] || 'before', W = 390, H = 844;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage();
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
const out = n => '/tmp/rb-gfx/' + tag + '-' + n + '.png';
await p.screenshot({path: out('lobby')});
await p.evaluate(() => { document.getElementById('buysheet').hidden = true; document.querySelector('[data-playnow]').click(); });
await p.waitForSelector('[data-act]', {timeout: 60000}); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
await p.screenshot({path: out('table')});
for (let k = 0; k < 80; k++) { if (await p.evaluate(() => __ctx.T.board.length >= 3)) break; if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); await p.waitForTimeout(300); }
await p.waitForTimeout(800); await p.screenshot({path: out('flop')});
// close-ups
const crop = async (sel, n) => { const e = await p.$(sel); if (e) await e.screenshot({path: out(n)}).catch(() => {}); };
await crop('#board', 'board'); await crop('.seat.me', 'myseat'); await crop('#dock', 'dock');
await b.close();
