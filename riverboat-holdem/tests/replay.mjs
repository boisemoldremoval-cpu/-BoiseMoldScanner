import { chromium } from 'playwright'; import fs from 'fs';
const [file, W, H] = [process.argv[2], +(process.argv[3] || 390), +(process.argv[4] || 844)];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, deviceScaleFactor: 2, isMobile: W < 900, hasTouch: W < 900 })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { localStorage.setItem('rb-intro', '1'); localStorage.setItem('rb-tour', '1'); }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
await p.evaluate(() => document.querySelector('[data-playnow]').click()); await p.waitForSelector('#seats .seat.me .pod', {timeout: 20000});
// play three hands, always calling/checking so we reach showdowns
const t0 = Date.now();
while (Date.now() - t0 < 150000) { const n = await p.evaluate(() => JSON.parse(localStorage.getItem('rb-replays') || '[]').length); if (n >= 3) break;
  if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); await p.waitForTimeout(300); }
const L = await p.evaluate(() => JSON.parse(localStorage.getItem('rb-replays') || '[]'));
ok(L.length >= 3, L.length + ' hands saved for replay; frames per hand: ' + L.map(h => h.frames.length).join(', '));
const dealt = L.filter(h => h.frames.some(f => f.s.some(z => z && z.p === 'you'))); const hasMine = dealt.length > 0 && dealt.every(h => h.frames.some(f => f.s.some(z => z && z.p === 'you' && z.c)));
const leak = L.some(h => h.frames.some(f => f.s.some(z => z && z.p !== 'you' && z.c && !(h.frames.slice(h.frames.indexOf(f)).some(g => g.ph === 'showdown')))));
ok(hasMine, 'your own cards are in every replay you were dealt into (' + dealt.length + ')'); ok(!leak, "other players' cards appear only once they were shown");
ok(L.every(h => h.frames[h.frames.length - 1].w), 'every saved hand ends with its winner');
// open from the menu
for (let k = 0; k < 60 && !(await p.$('[data-cmd="menu"]')); k++) { if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {}); await p.waitForTimeout(250); }
await p.evaluate(() => document.querySelector('[data-cmd="menu"]').click()); await p.waitForSelector('#buysheet [data-cmd="replays"]'); await p.click('#buysheet [data-cmd="replays"]');
await p.waitForSelector('#buysheet [data-replay]', {timeout: 3000}); const items = await p.$$eval('#buysheet [data-replay]', a => a.length); ok(items === L.length, 'Hand replays lists ' + items + ' hands, newest first');
await p.click('#buysheet [data-replay]'); await p.waitForSelector('#rpView .rp-seats');
const s0 = await p.textContent('.rp-step'); await p.waitForTimeout(2500); const s1 = await p.textContent('.rp-step'); ok(s0 !== s1, 'replay plays by itself (' + s0 + ' -> ' + s1 + ')');
await p.click('[data-rp="play"]'); const sp = await p.textContent('.rp-step'); await p.waitForTimeout(1500); ok(sp === await p.textContent('.rp-step'), 'Pause stops it');
await p.click('[data-rp="first"]'); const f1 = await p.textContent('.rp-step'); await p.click('[data-rp="next"]'); const f2 = await p.textContent('.rp-step'); ok(/^1 \//.test(f1) && /^2 \//.test(f2), 'start and step forward work (' + f1 + ', ' + f2 + ')');
await p.click('[data-rp="last"]'); await p.waitForTimeout(200); const endTxt = await p.textContent('.rp-act'); ok(/wins? /.test(endTxt), 'the last step shows who won: ' + endTxt);
await p.waitForTimeout(300); await p.screenshot({path: '/tmp/rb-gfx/replay-' + W + '.png'});
const over = await p.evaluate(() => { const bs = document.querySelector('#buysheet .bs'); return bs.scrollWidth > bs.clientWidth + 1; }); ok(!over, 'no sideways scrolling in the replay');
await p.click('#buysheet [data-lucky-close]'); await p.waitForTimeout(1500); ok(await p.evaluate(() => !__ctx.rp), 'closing stops the replay');
console.log('errors', JSON.stringify(errs)); await b.close();
