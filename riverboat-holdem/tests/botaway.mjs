import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: {width: 390, height: 844} })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; window.__auto = autoBots; window.__banter = botBanter; window.__elig = eligible; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/');
await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload(); await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForTimeout(1200); await p.keyboard.press('Escape');
await p.evaluate(() => document.querySelector('[data-playnow]').click()); await p.waitForSelector('[data-act]', {timeout: 60000});
// fill the table with bots so a break is allowed
await p.evaluate(() => { for (let k = 0; k < 6; k++) { const e = document.querySelector('.empty .pod .mini'); if (e) e.click(); } }); await p.waitForTimeout(1500);
const r = await p.evaluate(() => {
  const T = __ctx.T, out = []; T.autoBots = true; const real = Math.random;
  // 1) a break: force the dice once
  Math.random = () => 0.01; __auto(T, false); Math.random = real;
  const away = T.seats.find(z => z && z.bot && z.away > 0);
  out.push((away && away.sitOut ? 'PASS' : 'FAIL') + ' a bot steps away: ' + (away ? away.bot + ' sitting out for ' + away.away + ' hands, said "' + ((T.says[away.pid] || {}).k === 19 ? 'brb' : (T.says[away.pid] ? 'something' : 'nothing')) + '"' : 'none'));
  out.push((away && !__elig(T).includes(T.seats.indexOf(away)) ? 'PASS' : 'FAIL') + ' while away it is not dealt in');
  const n = away ? away.away : 0; Math.random = () => 0.99; for (let k = 0; k < n; k++) __auto(T, false); Math.random = real;
  out.push((away && !away.sitOut && away.waitBB && !away.away ? 'PASS' : 'FAIL') + ' it comes back after ' + n + ' hands and waits for the big blind');
  // 2) a goodbye: the bot flagged to go leaves at the next hand end, before any arrival
  const bye = T.seats.find(z => z && z.bot && z !== away); bye.goNext = true; const i = T.seats.indexOf(bye);
  Math.random = () => 0.99; __auto(T, false); Math.random = real;
  out.push((!T.seats[i] || T.seats[i].pid !== bye.pid ? 'PASS' : 'FAIL') + ' ' + bye.bot + ' who said goodbye leaves before the next hand');
  return out;
});
console.log(r.join('\n')); console.log('errors', JSON.stringify(errs)); await b.close();
