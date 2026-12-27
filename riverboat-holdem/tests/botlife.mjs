// a few minutes at a practice table: what the bots say and do, how long they think, and that the table never stalls
import { chromium } from 'playwright'; import fs from 'fs';
const [file, MIN] = [process.argv[2], +(process.argv[3] || 4)];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; window.__PH = PHRASES; window.__persona = persona; window.__styleOf = styleOf; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
await p.evaluate(() => document.querySelector('[data-playnow]').click()); await p.waitForSelector('[data-act]', {timeout: 60000});
// watch from inside the page: every chat line, every bot action with its think time
await p.evaluate(() => {
  window.__w = {says: [], acts: [], perHand: {}, events: []}; let lastSays = {}, lastLog = 0, turnAt = 0, turnKey = '';
  setInterval(() => { const T = __ctx.T; if (!T) return;
    for (const [pid, v] of Object.entries(T.says || {})) if (!lastSays[pid] || lastSays[pid].at !== v.at) { lastSays[pid] = v; const s = T.seats.find(z => z && z.pid === pid);
      __w.says.push({who: s ? (s.bot || 'you') : pid, line: __PH[v.k], hand: T.handNo}); __w.perHand[T.handNo] = (__w.perHand[T.handNo] || 0) + 1; }
    const k = T.handNo + ':' + T.toAct + ':' + T.log.length; if (k !== turnKey) { turnKey = k; turnAt = Date.now(); }
    for (let i = lastLog; i < T.log.length; i++) { const l = T.log[i], s = T.seats.find(z => z && z.pid === l.p) || {};
      if (/joins|leaves|sits out|is back|out of chips|reloads|time bank|shows/.test(l.t)) __w.events.push((l.p || '').split(':')[1] + ' ' + l.t); }
    lastLog = T.log.length;
  }, 60);
  // think times: measure from the moment a bot's turn starts to its action
  let cur = null; setInterval(() => { const T = __ctx.T; if (!T || !["preflop","flop","turn","river"].includes(T.phase)) { cur = null; return; }
    const s = T.seats[T.toAct]; const k = T.handNo + ':' + T.phase + ':' + T.toAct + ':' + T.log.length;
    if (cur && cur.k !== k) { __w.acts.push({bot: cur.bot, ms: Date.now() - cur.t, style: cur.style}); cur = null; }
    if (!cur && s && s.bot && T.seats.some(z => z && !z.bot && z.inHand && !z.folded)) cur = {k, bot: s.bot, t: Date.now(), style: __styleOf(s.bot).name}; }, 30);
});
let lastHand = 0, lastChange = Date.now(), stalls = 0; const t0 = Date.now();
while (Date.now() - t0 < MIN * 60000) {
  if (await p.$('[data-act]')) { const r = Math.random(); await p.click(r < 0.25 ? '[data-act="fold"]' : r < 0.9 ? '[data-act="call"],[data-act="check"]' : '[data-act="raise"]').catch(() => {}); }
  if (await p.$('[data-refill]')) await p.click('[data-refill]').catch(() => {});
  if (await p.$('[data-addon]')) await p.click('[data-addon]').catch(() => {});
  const h = await p.evaluate(() => __ctx.T.handNo); if (h !== lastHand) { lastHand = h; lastChange = Date.now(); } else if (Date.now() - lastChange > 45000) { stalls++; lastChange = Date.now(); console.log('STALL at hand', h); }
  await p.waitForTimeout(400);
}
const w = await p.evaluate(() => __w);
console.log('hands played:', lastHand, '| stalls:', stalls);
console.log('chat lines:', w.says.length, '| most lines in one hand:', Math.max(0, ...Object.values(w.perHand)));
const count = {}; w.says.forEach(s => count[s.line] = (count[s.line] || 0) + 1); console.log('what was said:', JSON.stringify(count));
console.log('sample:', w.says.slice(0, 14).map(s => s.who + ': "' + s.line + '"').join(' | '));
console.log('table events:', w.events.filter(e => !/reloads/.test(e)).slice(0, 25).join(' | '));
const by = {}; w.acts.forEach(a => { (by[a.style] = by[a.style] || []).push(a.ms); });
for (const [st, v] of Object.entries(by)) { v.sort((a, b) => a - b); console.log('think time ' + st + ': median ' + v[Math.floor(v.length / 2)] + ' ms, fastest ' + v[0] + ', slowest ' + v[v.length - 1] + ' (' + v.length + ' actions)'); }
console.log('errors', JSON.stringify(errs)); await b.close();
