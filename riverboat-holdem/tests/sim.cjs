// plays bot-only hands with the real engine; checks chips are conserved and the four styles differ
const fs = require('fs'), vm = require('vm'), H = process.argv[2];
const src = `const ORD=["","1st","2nd","3rd","4th","5th","6th","7th","8th","9th"];const N=9,TURN_MS=18000;const BETTING=["preflop","flop","turn","river"];
const BOTS=["Ada","Boone","Cass","Dex","Ezra","Fern","Gus","Hollis","Ivy","Juno","Lola","Moss","Nell","Otis","Pearl","Rufus","Sadie","Tex","Vera","Wade","Della","Jasper","Mabel","Silas"];const fmt=n=>String(n);const RANKS="23456789TJQKA";const cardText=c=>RANKS[c%13]+"shdc"[Math.floor(c/13)];function savePriv(){}const crypto=require('crypto').webcrypto;
${fs.readFileSync(H + '/engine.js', 'utf8')}
module.exports={newTable,freshSeat,act,afterAction,runoutStep,betweenHands,botMove,styleOf,potOf,put,nextFrom,dealCard,shuffledDeck,eligible};`;
const m = {exports: {}}; vm.runInNewContext(src, {module: m, require, Math, Date, console}); const E = m.exports;
const names = ["Ada","Boone","Cass","Dex","Ezra","Fern","Gus","Hollis","Ivy","Juno","Lola","Moss","Nell","Otis","Pearl","Rufus","Sadie","Tex"];
const byStyle = {}; for (const n of names.concat(["Hollis","Juno","Lola","Moss","Nell","Otis","Pearl","Rufus","Sadie","Tex","Vera","Wade","Della","Jasper","Mabel","Silas"])) { const k = E.styleOf(n).name; (byStyle[k] = byStyle[k] || []).push(n); }
// one of each style, 4-handed... use 6 seats: 2 extra
const pick = Object.values(byStyle).map(a => a[0]).concat(Object.values(byStyle).map(a => a[1]).filter(Boolean)).slice(0, 7);
const T = E.newTable({id: 't', sb: 10, bb: 20, minBuy: 400, maxBuy: 2000});
pick.forEach((n, i) => { T.seats[i] = E.freshSeat('bot:' + n, {bot: n, stack: 2000}); });
const st = {}; pick.forEach(n => st[n] = {hands: 0, vpip: 0, raises: 0, acts: 0, net: 0, shoves: 0, minr: 0, callAllin: 0, facedAllin: 0});
let bad = 0, hands = 0, start = 2000 * pick.length, refills = 0;
for (let h = 0; h < 3000; h++) {
  T.seats.forEach(s => { if (s && s.stack === 0) { s.stack = 2000; refills += 2000; } });
  const el = E.eligible(T); if (el.length < 2) break;
  const pre = T.seats.reduce((a, s) => a + (s ? s.stack : 0), 0);
  T.handNo++; T.board = []; T.result = null; T.toAct = -1; T.curBet = T.bb; T.minRaise = T.bb; T.runout = false; T.eq = null;
  T.seats.forEach((s, i) => { if (s) Object.assign(s, {inHand: el.includes(i), bet: 0, contrib: 0, folded: false, allIn: false, acted: false, shown: null, capped: false}); });
  T.button = E.nextFrom(T.button < 0 ? 8 : T.button, i => el.includes(i));
  const P = {handNo: T.handNo, deck: E.shuffledDeck(), ptr: 0, holes: {}};
  const sbI = el.length === 2 ? T.button : E.nextFrom(T.button, i => el.includes(i)), bbI = E.nextFrom(sbI, i => el.includes(i));
  for (const i of el) P.holes[i] = [E.dealCard(P), E.dealCard(P)];
  E.put(T.seats[sbI], T.sb); E.put(T.seats[bbI], T.bb); T.phase = 'preflop'; E.afterAction(T, P, bbI);
  const vp = new Set();
  for (let g = 0; g < 400 && T.phase !== 'showdown'; g++) {
    if (T.runout) { E.runoutStep(T, P); continue; }
    const i = T.toAct; if (i < 0) break; const s = T.seats[i], [k, to] = E.botMove(T, P, i);
    const n = s.bot; st[n].acts++; if (k === 'raise' || k === 'allin') st[n].raises++;
    if (k === 'allin' && T.phase === 'preflop') st[n].shoves++;
    if (k === 'raise' && to === T.curBet + T.minRaise) st[n].minr++;
    if (T.curBet - s.bet >= s.stack && T.curBet > T.bb * 5) { st[n].facedAllin++; if (k === 'call') st[n].callAllin++; }
    if (T.phase === 'preflop' && (k === 'call' || k === 'raise' || k === 'allin') && !(i === bbI && T.curBet === s.bet)) vp.add(n);
    if (!E.act(T, P, i, k, to)) E.act(T, P, i, 'call');
  }
  if (T.phase !== 'showdown') { bad++; console.log('stuck hand', h, T.phase); break; }
  el.forEach(i => st[T.seats[i].bot].hands++); vp.forEach(n => st[n].vpip++);
  const tot = T.seats.reduce((a, s) => a + (s ? s.stack : 0), 0);
  if (tot !== pre) { bad++; console.log('chip mismatch at hand', h, tot, pre); break; }
  T.autoBots = false; E.betweenHands(T); hands++;
}
T.seats.forEach(s => { if (s) st[s.bot].net = s.stack - 2000; });
console.log('hands', hands, 'chip errors', bad);
for (const n of pick) { const x = st[n]; console.log((E.styleOf(n).name + '        ').slice(0, 16), n.padEnd(7), 'plays', Math.round(x.vpip / x.hands * 100) + '%', ' raises', Math.round(x.raises / x.acts * 100) + '% of actions', ' preflop all-ins', (x.shoves / x.hands * 100).toFixed(1) + '% of hands', ' min-raises', x.minr, ' calls an all-in', x.facedAllin ? Math.round(x.callAllin / x.facedAllin * 100) + '%' : '-'); }
const all = ["Ada","Boone","Cass","Dex","Ezra","Fern","Gus","Hollis","Ivy","Juno","Lola","Moss","Nell","Otis","Pearl","Rufus","Sadie","Tex","Vera","Wade","Della","Jasper","Mabel","Silas"], cnt = {};
for (const n of all) { const k = E.styleOf(n).name; cnt[k] = (cnt[k] || 0) + 1; } console.log('the 24 bot characters:', JSON.stringify(cnt));
