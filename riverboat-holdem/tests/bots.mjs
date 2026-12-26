import { chromium } from 'playwright'; import fs from 'fs';
const file = process.argv[2], MIN = +(process.argv[3] || 3);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(file, 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => { try { localStorage.setItem('rb-intro', '1'); } catch (e) {} }); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 12000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
await p.click('[data-playnow]'); await p.waitForFunction(() => __ctx.T && __ctx.T.seats.some(s => s && s.pid === 'you'), null, {timeout: 10000});
// record how long each bot takes, and everything they say or toss
await p.evaluate(() => { window.__w = {times: [], says: 0, sayText: {}, throws: 0, tilt: 0}; let last = null, since = 0; const seen = {says: {}, throws: {}};
  setInterval(() => { const T = __ctx.T; if (!T) return; const key = T.handNo + ':' + T.phase + ':' + T.toAct + ':' + T.logN;
    if (key !== last) { const s = last !== null && T.seats[+last.split(':')[2]]; if (s && s.bot && since) __w.times.push(Date.now() - since); last = key; since = Date.now(); }
    for (const [pid, v] of Object.entries(T.says || {})) if (seen.says[pid] !== v.at) { seen.says[pid] = v.at; if (pid.startsWith('bot:')) { __w.says++; const t = ['Nice hand','Good game','Well played','Unlucky','Wow','Thanks','Good luck','Thinking…','Your move','nh','lol','Ship it!','All in!','gl'][v.k]; __w.sayText[t] = (__w.sayText[t] || 0) + 1; } }
    for (const [pid, v] of Object.entries(T.throws || {})) if (seen.throws[pid] !== v.at) { seen.throws[pid] = v.at; if (pid.startsWith('bot:')) __w.throws++; }
    if (T.seats.some(s => s && s.bot && s.tilt > 0)) __w.tilt++; }, 100); });
const t0 = Date.now();
while (Date.now() - t0 < MIN * 60000) {
  if (await p.$('#dock [data-refill]')) await p.click('#dock [data-refill]').catch(() => {}); if (await p.$('[data-addon]')) await p.click('[data-addon]').catch(() => {});
  if (await p.$('[data-act]')) await p.click('[data-act="call"],[data-act="check"]').catch(() => {});
  await p.waitForTimeout(300);
}
const w = await p.evaluate(() => { const T = __ctx.T; return Object.assign(__w, {hands: T.handNo, log: T.log.map(l => l.t)}); });
const ts = w.times.filter(x => x < 20000).sort((a, b) => a - b), q = f => ts[Math.floor(ts.length * f)];
const allins = w.log.filter(t => /all-in/.test(t)).length, tb = w.log.filter(t => /time bank/.test(t)).length, shows = w.log.filter(t => /^shows [2-9TJQKA]/.test(t)).length;
console.log('hands', w.hands, '| bot decisions', ts.length, '| think time: fastest', q(0), 'ms, median', q(0.5), 'ms, slowest 10%', q(0.9), 'ms+');
console.log('all-in moves in log', allins, '| bot time-bank uses', tb, '| bots showed cards', shows, '| bot chat lines', w.says, JSON.stringify(w.sayText), '| gifts tossed', w.throws, '| tilt seen', w.tilt > 0);
console.log('errors', JSON.stringify(errs)); await b.close();
