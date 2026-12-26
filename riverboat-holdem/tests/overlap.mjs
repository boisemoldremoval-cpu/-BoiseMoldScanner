import { chromium } from 'playwright'; import fs from 'fs';
const [W, H] = [+process.argv[2], +process.argv[3]]; const tag = W + 'x' + H;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ctx = await b.newContext({ viewport: {width: W, height: H}, isMobile: W < 1000, hasTouch: W < 1000 }); const p = await ctx.newPage();
const html = fs.readFileSync('/home/user/-BoiseMoldScanner/riverboat-holdem/index.html', 'utf8').replace('\nboot();\n', '\nwindow.__ctx = ctx; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
await p.goto('https://rb.test/'); await p.evaluate(() => localStorage.setItem('rb-intro', '1')); await p.reload();
await p.waitForSelector('#loader', {state: 'hidden', timeout: 15000}); await p.waitForSelector('#wgo', {timeout: 5000}).catch(() => {}); await p.keyboard.press('Escape');
await p.click('.tab[data-page="cash"]'); await p.click('[data-play="main"]'); await p.click('[data-bs-go]');
await p.waitForSelector('.seat', {timeout: 20000});
for (let k = 0; k < 8; k++) { const e = await p.$('.empty .pod .mini'); if (!e) break; await e.click().catch(() => {}); await p.waitForTimeout(250); }
const ov = () => p.evaluate(() => {
  const items = []; const add = (sel, kind) => document.querySelectorAll(sel).forEach((e, i) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); if (r.width && r.height && s.visibility !== 'hidden' && +s.opacity > 0.05) items.push({kind, seat: e.closest('.seat') ? [...document.querySelectorAll('.seat')].indexOf(e.closest('.seat')) : -1, r, t: (e.textContent || '').trim().slice(0, 14)}); });
  add('.seat .pod', 'pod'); add('.seat .who', 'name'); add('.seat .stk', 'stack'); add('.center .board .card', 'board'); add('#msg', 'msg'); add('.seat.me .hole .card', 'mycard'); add('.bet', 'bet'); add('.seat .bubble', 'actlabel'); add('.seat .state', 'state'); add('.dealer', 'dealer'); add('.tmeta', 'meta'); add('.potrow', 'pot'); add('.kick', 'kick'); add('.seat:not(.me) .hole', 'hole');
  const out = []; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], c = items[j]; if (a.seat >= 0 && a.seat === c.seat) continue; if (a.kind === c.kind && (a.kind === 'board' || a.kind === 'mycard')) continue;
    const w = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), h = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top); if (w > 3 && h > 3) out.push(a.kind + '(' + a.t + ') x ' + c.kind + '(' + c.t + ') ' + Math.round(w) + 'x' + Math.round(h)); }
  const tr = [...document.querySelectorAll('.seat .who')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent + ' ' + e.scrollWidth + '>' + e.clientWidth);
  return out.join('\n  ') + (tr.length ? '\n  NAME TRUNC: ' + tr.join(', ') : ''); });
console.log('== ' + tag + ' preflop'); await p.waitForTimeout(3000); console.log('  ' + await ov()); await p.screenshot({path: '/tmp/rb-review3/' + tag + '-60full-preflop.png'});
await p.waitForFunction(() => __ctx.T.board && __ctx.T.board.length >= 4, null, {timeout: 60000}).catch(() => {}); 
for (let k = 0; k < 30; k++) { if (await p.$('[data-act="check"]')) { await p.click('[data-act="check"]').catch(() => {}); } else if (await p.$('[data-act="call"]')) await p.click('[data-act="call"]').catch(() => {}); if (await p.evaluate(() => __ctx.T.board && __ctx.T.board.length >= 5)) break; await p.waitForTimeout(500); }
await p.waitForTimeout(600);
console.log('== ' + tag + ' board ' + await p.evaluate(() => __ctx.T.board.length)); console.log('  ' + await ov()); await p.screenshot({path: '/tmp/rb-review3/' + tag + '-61full-board.png'});
await b.close();
