import { chromium } from 'playwright'; import fs from 'fs';
const file = process.argv[2], mode = process.argv[3];   // wait | post
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
// open a table and watch until a hand is under way, then sit
await p.click('.tab[data-page="cash"]'); await p.click('[data-play="natchez"]'); await p.click('[data-bs-cancel]').catch(() => {});
await p.click('[data-play="natchez"]'); await p.waitForSelector('[data-bs-go]');
// buy-in sheet: cancel, go to table view by opening without sitting is not offered, so sit via sheet but only after a hand started:
await p.evaluate(() => {}); await p.click('[data-bs-cancel]');
await p.click('[data-play="natchez"]'); await p.click('[data-bs-go]');
await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000});
// let the table get going, leave, come back to the same running table and take a seat mid-game
await p.waitForFunction(() => __ctx.T.handNo >= 2, null, {timeout: 120000});
await p.click('[data-cmd="leave"]'); await p.waitForFunction(() => __ctx.view === 'lobby', null, {timeout: 40000});
await p.click('#navTable'); await p.waitForFunction(() => !__ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 60000});
await p.waitForSelector('[data-sit]', {timeout: 10000}); await p.dispatchEvent('[data-sit]', 'pointerdown'); await p.waitForSelector('[data-buy]', {timeout: 5000}); await p.click('[data-buy]');
await p.waitForFunction(() => __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000});
const st = await p.evaluate(() => { const T = __ctx.T, s = T.seats.find(z => z && z.pid === 'you'); return {hand: T.handNo, wait: !!s.waitBB, inHand: s.inHand}; });
console.log('sat at hand', st.hand, 'waiting for big blind:', st.wait, 'dealt now:', st.inHand);
if (st.wait) {
  console.log('dock:', (await p.textContent('#dock')).replace(/\s+/g, ' ').slice(0, 160));
  console.log('seat label:', await p.textContent('.seat.me .state').catch(() => 'none'));
  if (mode === 'post') { await p.click('[data-cmd="postnow"]'); await p.waitForTimeout(300); console.log('after post:', await p.textContent('.seat.me .state').catch(() => 'none')); }
  const h0 = st.hand;
  await p.waitForFunction(() => __ctx.T.seats.find(z => z && z.pid === 'you').inHand && ['preflop','flop','turn','river'].includes(__ctx.T.phase), null, {timeout: 180000});
  const r = await p.evaluate(() => { const T = __ctx.T, i = T.seats.findIndex(z => z && z.pid === 'you'), s = T.seats[i], el = T.seats.map((z, j) => z && z.inHand ? j : -1).filter(j => j >= 0);
    const posted = T.log.filter(l => l.p === 'you' && /big blind/.test(l.t)).map(l => l.t); return {hand: T.handNo, posted, wait: !!s.waitBB, players: el.length}; });
  console.log('dealt in at hand', r.hand, '(' + (r.hand - h0) + ' hands later)', '| posted:', JSON.stringify(r.posted), '| still waiting flag:', r.wait, '| players in hand:', r.players);
}
// chips must still add up: table + bank unchanged by the wait itself
console.log('errors', JSON.stringify(errs)); await b.close();
