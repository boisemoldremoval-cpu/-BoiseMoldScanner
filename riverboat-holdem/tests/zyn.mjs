import { chromium } from 'playwright'; import fs from 'fs';
const file = process.argv[2], W = +(process.argv[3] || 390), H = +(process.argv[4] || 844);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: W, height: H}, isMobile: W < 1000, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { (localStorage.setItem('rb-intro', '1'), localStorage.setItem('rb-tour', '1')); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
await p.click('[data-playnow]'); await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000});
const res = []; const ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
// 1. act-in-advance boxes while waiting
await p.waitForFunction(() => { const T = __ctx.T, i = T.seats.findIndex(s => s && s.pid === 'you'), s = T.seats[i]; return s.inHand && !s.folded && T.toAct >= 0 && T.toAct !== i && ['preflop','flop','turn','river'].includes(T.phase); }, null, {timeout: 60000});
await p.waitForSelector('[data-pre-act]', {timeout: 5000}); const pre = await p.$$eval('[data-pre-act]', a => a.map(x => x.textContent));
ok(pre.length === 3, 'act-in-advance boxes: ' + pre.join(' | '));
await p.screenshot({path: '/tmp/rb-zyn-pre-' + W + '.png'});
// 2. hand name under your seat (needs a board)
await p.waitForFunction(() => __ctx.T.board.length >= 3 || __ctx.T.phase === 'showdown', null, {timeout: 60000}).catch(() => {});
await p.evaluate(() => { const T = __ctx.T, s = T.seats.find(z => z && z.pid === 'you'); if (!__ctx.hole) return; s.folded = false; s.inHand = true; if (T.board.length < 3) { const used = new Set(__ctx.hole); T.board = [0,1,2,3,4,5,6,7,8].filter(c => !used.has(c)).slice(0, 3); } dispatchEvent(new Event('resize')); }); await p.waitForTimeout(300);
await p.screenshot({path: '/tmp/rb-zyn-hstr-' + W + '.png'});
const hs = await p.$('.seat.me .hstr'); const me = await p.evaluate(() => { const s = __ctx.T.seats.find(z => z && z.pid === 'you'); return {f: s.folded, b: __ctx.T.board.length}; });
ok(hs || me.f || me.b < 3, 'hand name under your seat: ' + (hs ? await hs.textContent() : 'n/a (folded or no board)'));
// 3. side pots: plant an all-in for 100 with two others in for 300
await p.waitForFunction(() => __ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting', null, {timeout: 90000});
await p.waitForFunction(() => ['preflop','flop','turn','river'].includes(__ctx.T.phase), null, {timeout: 30000});
const pots = await p.evaluate(() => { const T = __ctx.T, L = T.seats.map((s, i) => s && s.inHand ? i : -1).filter(i => i >= 0).slice(0, 3); if (L.length < 3) return 'skip';
  L.forEach((i, k) => { const s = T.seats[i]; s.folded = false; s.bet = 0; s.contrib = k === 0 ? 100 : 300; s.allIn = k === 0; }); T.seats.forEach((s, i) => { if (s && s.inHand && !L.includes(i)) { s.folded = true; s.contrib = 0; s.bet = 0; } });
  dispatchEvent(new Event('resize')); return document.getElementById('potrow').textContent; });
ok(pots === 'skip' || /Main pot 300.*Side pot 400/.test(pots), 'side pots: ' + pots);
// 4. show cards after an uncontested win
await p.waitForFunction(() => __ctx.T.phase === 'showdown' || __ctx.T.phase === 'waiting', null, {timeout: 90000});
await p.waitForFunction(() => ['preflop','flop','turn','river'].includes(__ctx.T.phase) && __ctx.T.seats.find(z => z && z.pid === 'you').inHand, null, {timeout: 60000});
await p.evaluate(() => { const T = __ctx.T, i = T.seats.findIndex(s => s && s.pid === 'you'); T.seats.forEach((s, j) => { if (s && j !== i) s.folded = true; }); T.result = {at: Date.now(), winners: [{s: i, amt: 300, hand: null}]}; T.phase = 'showdown'; T.toAct = -1; __ctx.dockKey = ''; dispatchEvent(new Event('resize')); });
await p.waitForSelector('[data-cmd="showcards"]', {timeout: 4000}); await p.click('[data-cmd="showcards"]'); await p.waitForTimeout(500);
const shown = await p.evaluate(() => { const s = __ctx.T.seats.find(z => z && z.pid === 'you'); return !!s.shown && __ctx.T.log.slice(-3).some(l => l.p === 'you' && /shows/.test(l.t)); });
ok(shown, 'show cards after everyone folds');
console.log(W + 'x' + H + '\n' + res.join('\n') + '\nerrors ' + JSON.stringify(errs)); await b.close();
