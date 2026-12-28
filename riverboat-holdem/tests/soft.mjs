// same spots, same bots: how often they shove, raise and bluff at the beginner table vs a normal one
import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const p = await (await b.newContext()).newPage();
const html = fs.readFileSync(process.argv[2], 'utf8').replace('\nboot();\n', '\nwindow.__bm = botMove; window.__deck = shuffledDeck; window.__BOTS = BOTS; boot();\n');
await p.route('https://rb.test/', r => r.fulfill({ contentType: 'text/html', body: html })); await p.goto('https://rb.test/'); await p.waitForTimeout(1500);
const res = await p.evaluate(() => {
  const out = {};
  for (const id of ['natchez', 'main']) {
    const c = {allin: 0, raise: 0, call: 0, check: 0, fold: 0, n: 0, bluffRaise: 0, weak: 0, bigRaise: 0};
    for (let k = 0; k < 4000; k++) {
      const d = __deck(), N = 6, phase = ['preflop', 'flop', 'turn', 'river'][k % 4], board = d.slice(20, 20 + [0, 3, 4, 5][k % 4]);
      const facing = k % 3 === 0;   // a third of spots face a bet
      const seats = Array.from({length: N}, (_, i) => ({pid: 'b' + i, bot: __BOTS[(k + i) % __BOTS.length], stack: 1000, bet: 0, contrib: 20, inHand: true, folded: false, allIn: false}));
      const T = {id, bb: 20, sb: 10, phase, board, seats, curBet: facing ? 60 : (phase === 'preflop' ? 20 : 0), minRaise: 20, button: 0};
      if (phase === 'preflop') { seats[1].bet = 10; seats[2].bet = 20; }
      if (facing) seats[3].bet = 60;
      const P = {holes: seats.map((_, i) => [d[i * 2], d[i * 2 + 1]])};
      const i = 4, [kind, to] = __bm(T, P, i); c[kind]++; c.n++;
      if (kind === 'raise' && to > T.curBet * 3 + 100) c.bigRaise++;
    }
    out[id] = Object.fromEntries(Object.entries(c).filter(([k]) => k !== 'n' && k !== 'bluffRaise' && k !== 'weak').map(([k, v]) => [k, (100 * v / c.n).toFixed(1) + '%']));
  }
  return out;
});
console.log('beginner (Natchez):', JSON.stringify(res.natchez)); console.log('normal (Riverboat):', JSON.stringify(res.main)); await b.close();
