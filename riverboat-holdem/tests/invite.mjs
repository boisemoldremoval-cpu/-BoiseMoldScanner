import { chromium } from 'playwright'; import fs from 'fs'; import { makeStore, connect } from './fakedb.mjs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const store = makeStore();
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n'); const errs = [];
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
async function open(id, name, hash, fresh) {
  const c = await b.newContext({ viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await c.grantPermissions(['clipboard-read', 'clipboard-write'], {origin: 'https://rb.test'});
  const p = await c.newPage(); p.on('pageerror', e => errs.push(id + ': ' + e.message)); await connect(p, store, id, name);
  await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
  if (!fresh) { await p.goto('https://rb.test/'); await p.evaluate(() => { localStorage.setItem('rb-intro', '1'); localStorage.setItem('rb-tour', '1'); }); }
  await p.goto('https://rb.test/' + (hash || '')); if (!fresh) await p.reload();
  await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); return p;
}
const A = await open('u-ann', 'Ann'); await A.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await A.keyboard.press('Escape'); await A.waitForTimeout(300);
await A.evaluate(() => document.querySelector('.tab[data-page="cash"]').click()); await A.waitForTimeout(300);
await A.click('[data-pcreate="0"]'); await A.waitForSelector('#buysheet [data-bs-go]', {timeout: 5000}); 
await A.evaluate(() => { const bt = document.querySelector('#buysheet [data-bs-go]'); bt.click(); });
await A.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'u-ann'), null, {timeout: 20000});
const code = await A.evaluate(() => __ctx.T.id.replace(/^p-?/i, '')); 
await A.waitForSelector('[data-invite]', {timeout: 10000}); const inv = await A.getAttribute('[data-invite]', 'data-invite');
await A.click('[data-invite]'); await A.waitForSelector('#invLink'); const link = await A.inputValue('#invLink');
ok(link === 'https://claude.ai/artifact/SwNNVMd2obspww45Hiss35#join-' + inv.toLowerCase(), 'invite sheet shows the link: ' + link);
await A.screenshot({path: '/tmp/rb-gfx/invite.png'});
await A.click('[data-copyinv]'); await A.waitForTimeout(300); const clip = await A.evaluate(() => navigator.clipboard.readText()).catch(e => 'ERR ' + e.message);
ok(clip.includes(link) && clip.includes(inv), 'Copy invite puts the link and code on the clipboard: ' + clip);
await A.click('#buysheet [data-lucky-close]');
// Bob: brand new, opens the link
const B = await open('u-bob', 'Bob', '#join-' + inv.toLowerCase(), true);
ok(await B.isVisible('#intro'), 'a brand-new friend sees the welcome first');
await B.click('#introGo'); await B.click('[data-pickpic="1"]'); await B.click('[data-setup-done]'); await B.waitForTimeout(1500);
for (let k = 0; k < 6; k++) { const s = await B.evaluate(() => { const bs = document.querySelector('#buysheet'); return bs.hidden ? '' : bs.textContent.slice(0, 60); }); if (!s || /Buy in|buy-in|Sit down|Take a seat/i.test(s)) break; await B.evaluate(() => { const c = document.querySelector('#buysheet [data-lucky-close], #buysheet [data-bs-cancel]'); if (c) c.click(); }); await B.waitForTimeout(700); }
const sheet = await B.evaluate(() => ({vis: !document.getElementById('buysheet').hidden, t: document.getElementById('buysheet').textContent.slice(0, 120), buyFor: __ctx.buyFor}));
ok(sheet.vis && String(sheet.buyFor || '').toUpperCase().includes(inv), "then the friend's table opens, ready to sit: " + JSON.stringify(sheet).slice(0, 160));
ok(await B.evaluate(() => location.hash === ''), 'the link part is cleared so a reload does not re-open it');
await B.evaluate(() => { const bt = document.querySelector('#buysheet [data-bs-go]'); bt && bt.click(); });
const seated = await B.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'u-bob'), null, {timeout: 20000}).then(() => true).catch(() => false);
const sameT = seated && await B.evaluate(() => __ctx.T.seats.filter(Boolean).map(s => s.pid).join());
ok(seated && /u-ann/.test(sameT), 'Bob sits at Ann\'s table: ' + sameT);
console.log('errors', JSON.stringify(errs)); await b.close();
