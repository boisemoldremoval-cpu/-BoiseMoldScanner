/* ---------- hand evaluation ---------- */
const rk = c => c % 13, st = c => Math.floor(c / 13);
function straightHigh(set) {
  for (let h = 12; h >= 3; h--) {
    let ok = true;
    for (let k = 0; k < 5; k++) { let r = h - k; if (r < 0) r = 12; if (!set.has(r)) { ok = false; break; } }
    if (ok) return h;
  }
  return -1;
}
function enc(cat, ks) { let v = cat; for (let i = 0; i < 5; i++) v = v * 13 + (ks[i] ?? 0); return v; }
function evalHand(cards) {
  const rc = new Array(13).fill(0), sc = [[],[],[],[]];
  for (const c of cards) { rc[rk(c)]++; sc[st(c)].push(rk(c)); }
  for (const s of sc) if (s.length >= 5) { const h = straightHigh(new Set(s)); if (h >= 0) return enc(8, [h]); }
  const byCount = n => { const a = []; for (let r = 12; r >= 0; r--) if (rc[r] === n) a.push(r); return a; };
  const quads = byCount(4), trips = byCount(3), pairs = byCount(2);
  const others = ex => { const a = []; for (let r = 12; r >= 0; r--) if (rc[r] && !ex.includes(r)) a.push(r); return a; };
  if (quads.length) return enc(7, [quads[0], others([quads[0]])[0]]);
  if (trips.length && (trips.length > 1 || pairs.length)) {
    const t = trips[0]; const p = Math.max(trips[1] ?? -1, pairs[0] ?? -1);
    return enc(6, [t, p]);
  }
  for (const s of sc) if (s.length >= 5) return enc(5, s.slice().sort((a, b) => b - a).slice(0, 5));
  const sh = straightHigh(new Set(cards.map(rk))); if (sh >= 0) return enc(4, [sh]);
  if (trips.length) return enc(3, [trips[0], ...others([trips[0]]).slice(0, 2)]);
  if (pairs.length >= 2) return enc(2, [pairs[0], pairs[1], others([pairs[0], pairs[1]])[0]]);
  if (pairs.length) return enc(1, [pairs[0], ...others([pairs[0]]).slice(0, 3)]);
  return enc(0, others([]).slice(0, 5));
}
const catOf = v => Math.floor(v / 371293);
const RN = ["Twos","Threes","Fours","Fives","Sixes","Sevens","Eights","Nines","Tens","Jacks","Queens","Kings","Aces"];
const RN1 = ["Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Jack","Queen","King","Ace"];
function handName(v) {
  const cat = catOf(v); const k1 = Math.floor(v / 28561) % 13, k2 = Math.floor(v / 2197) % 13;
  switch (cat) {
    case 8: return k1 === 12 ? "Royal flush" : RN1[k1] + "-high straight flush";
    case 7: return "Four " + RN[k1];
    case 6: return RN[k1] + " full of " + RN[k2];
    case 5: return RN1[k1] + "-high flush";
    case 4: return RN1[k1] + "-high straight";
    case 3: return "Three " + RN[k1];
    case 2: return RN[k1] + " and " + RN[k2];
    case 1: return "Pair of " + RN[k1];
    default: return RN1[k1] + " high";
  }
}

/* ---------- randomness & crypto ---------- */
const rand = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
function shuffledDeck() { const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = rand(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
const EC = {name: "ECDH", namedCurve: "P-256"};
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function genKeys() {
  const k = await crypto.subtle.generateKey(EC, true, ["deriveKey"]);
  return {priv: await crypto.subtle.exportKey("jwk", k.privateKey), pub: await crypto.subtle.exportKey("jwk", k.publicKey)};
}
async function sealFor(pubJwk, data) {
  const pub = await crypto.subtle.importKey("jwk", pubJwk, EC, false, []);
  const eph = await crypto.subtle.generateKey(EC, true, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({name: "ECDH", public: pub}, eph.privateKey, {name: "AES-GCM", length: 256}, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name: "AES-GCM", iv}, key, new TextEncoder().encode(JSON.stringify(data)));
  return {epk: await crypto.subtle.exportKey("jwk", eph.publicKey), iv: b64(iv), ct: b64(ct)};
}
async function openSealed(privJwk, box) {
  const priv = await crypto.subtle.importKey("jwk", privJwk, EC, false, ["deriveKey"]);
  const epk = await crypto.subtle.importKey("jwk", box.epk, EC, false, []);
  const key = await crypto.subtle.deriveKey({name: "ECDH", public: epk}, priv, {name: "AES-GCM", length: 256}, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({name: "AES-GCM", iv: unb64(box.iv)}, key, unb64(box.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------- game engine (runs only on the dealer's browser) ---------- */
function newTable(cfg) {
  return {v: 2, id: cfg.id, sb: cfg.sb, bb: cfg.bb, minBuy: cfg.minBuy, maxBuy: cfg.maxBuy, turn: cfg.turn || TURN_MS, max: cfg.max || N, epoch: Date.now(), hostId: null, handNo: 0, phase: "waiting",
    seats: new Array(N).fill(null), button: -1, toAct: -1, turnStart: 0, curBet: 0, minRaise: cfg.bb, board: [], log: [], result: null,
    lastN: {}, credits: {}, updated: Date.now()};
}
// chips owed back to a player's bank (cash-outs and refused buy-ins); cumulative so a player applies each total once
function credit(T, pid, amt) { if (!pid || pid.startsWith("bot:") || !(amt > 0)) return; T.credits = T.credits || {}; T.credits[pid] = (T.credits[pid] || 0) + amt; }
const botBuy = T => Math.round((T.minBuy + T.maxBuy) / 2);
function freshSeat(pid, extra) {
  return Object.assign({pid, stack: 0, bet: 0, contrib: 0, inHand: false, folded: false, allIn: false, acted: false,
    sitOut: false, leaving: false, shown: null, enc: null, pub: null, bot: null, tb: 3, tbHands: 0}, extra || {});
}
const live = T => T.seats.map((s, i) => s && s.inHand && !s.folded ? i : -1).filter(i => i >= 0);
const potOf = T => T.seats.reduce((a, s) => a + (s && s.inHand ? s.contrib : 0), 0);
function nextFrom(from, pred) { for (let k = 1; k <= N; k++) { const i = (((from + k) % N) + N) % N; if (pred(i)) return i; } return -1; }
function log(T, p, t) { T.logN = (T.logN || 0) + 1; T.log.push({p, t}); if (T.log.length > 60) T.log.splice(0, T.log.length - 60); }
function put(s, amt) { const a = Math.max(0, Math.min(amt, s.stack)); s.stack -= a; s.bet += a; s.contrib += a; if (s.stack === 0) s.allIn = true; return a; }
function dealCard(P) { return P.deck[P.ptr++]; }

function refundUncalled(T) {
  let hi = -1, top = -1, second = 0;
  T.seats.forEach((s, i) => { if (!s || !s.inHand) return; if (s.bet > top) { second = Math.max(second, top); top = s.bet; hi = i; } else second = Math.max(second, s.bet); });
  if (hi >= 0 && top > second) { const s = T.seats[hi], d = top - second; s.stack += d; s.bet -= d; s.contrib -= d; if (s.stack > 0) s.allIn = false; }
}
function endBets(T) { T.seats.forEach(s => { if (s) { s.bet = 0; s.acted = false; s.faced = 0; } }); T.curBet = 0; T.minRaise = T.bb; }
// you may raise if you haven't acted yet this round, or if the bet has gone up by at least a full raise since you last acted
// (a short all-in alone doesn't reopen the betting, but several of them adding up to a full raise do)
const mayRaise = (T, s) => !s.acted || T.curBet - (s.faced || 0) >= T.minRaise;

function afterAction(T, P, from) {
  const L = live(T);
  if (L.length <= 1) return finishUncontested(T, L[0]);
  const actors = L.filter(i => !T.seats[i].allIn);
  const needs = i => !T.seats[i].acted || T.seats[i].bet < T.curBet;
  const pending = actors.filter(needs);
  const complete = pending.length === 0 || (actors.length <= 1 && actors.every(i => T.seats[i].bet >= T.curBet));
  if (!complete) { T.toAct = nextFrom(from, i => actors.includes(i) && needs(i)); T.turnStart = Date.now(); return; }
  refundUncalled(T); endBets(T);
  if (T.phase === "river") return showdown(T, P);
  if (actors.length <= 1) {
    // nobody left can bet: turn every hand face up and deal the rest one street at a time (the host's tick does the dealing)
    T.toAct = -1; T.runout = true; T.runAt = Date.now();
    for (const i of L) T.seats[i].shown = P.holes[i];
    T.eq = equities(T, P);
    log(T, null, "All-in. Hands are turned up.");
    return;
  }
  dealStreet(T, P);
  T.toAct = nextFrom(T.button, i => actors.includes(i)); T.turnStart = Date.now();
}
// deal the next street of an all-in run-out; returns false once the hand is over
function runoutStep(T, P) {
  if (!T.runout) return false;
  if (!BETTING.includes(T.phase)) { T.runout = false; T.eq = null; return false; }
  if (T.phase === "river") { T.runout = false; T.eq = null; showdown(T, P); return false; }
  dealStreet(T, P); T.eq = equities(T, P); T.runAt = Date.now();
  return true;
}
// each live hand's share of the pot if the board ran out now (ties split); exact on the turn, sampled earlier
function equities(T, P) {
  const L = live(T); if (L.length < 2) return null;
  const used = new Set(T.board); L.forEach(i => P.holes[i].forEach(c => used.add(c)));
  const rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  const need = 5 - T.board.length, share = Object.fromEntries(L.map(i => [i, 0]));
  let n = 0;
  const score = extra => {
    const b = T.board.concat(extra); let best = -1, win = [];
    for (const i of L) { const v = evalHand(P.holes[i].concat(b)); if (v > best) { best = v; win = [i]; } else if (v === best) win.push(i); }
    for (const i of win) share[i] += 1 / win.length; n++;
  };
  if (need === 0) score([]);
  else if (need === 1) rest.forEach(c => score([c]));
  else if (need === 2) { for (let a = 0; a < rest.length; a++) for (let b = a + 1; b < rest.length; b++) score([rest[a], rest[b]]); }
  else for (let it = 0; it < 1500; it++) {
    for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
    score(rest.slice(0, need));
  }
  return Object.fromEntries(L.map(i => [i, Math.round(share[i] / n * 100)]));
}
function dealStreet(T, P) {
  dealCard(P);
  if (T.phase === "preflop") { T.board.push(dealCard(P), dealCard(P), dealCard(P)); T.phase = "flop"; }
  else if (T.phase === "flop") { T.board.push(dealCard(P)); T.phase = "turn"; }
  else { T.board.push(dealCard(P)); T.phase = "river"; }
  log(T, null, T.phase[0].toUpperCase() + T.phase.slice(1) + ": " + T.board.map(cardText).join(" "));
  savePriv();
}
function finishUncontested(T, w) {
  refundUncalled(T);
  const pot = potOf(T); T.seats[w].stack += pot;
  T.seats.forEach(s => { if (s) s.bet = 0; });
  T.result = {at: Date.now(), winners: [{s: w, amt: pot, hand: null}]};
  T.phase = "showdown"; T.toAct = -1; T.runout = false; T.eq = null;
  T.seats.forEach(s => { if (s) s.contrib = 0; });
  log(T, T.seats[w].pid, "wins " + fmt(pot) + " uncontested");
}
function showdown(T, P) {
  T.runout = false; T.eq = null;
  const L = live(T), score = {};
  for (const i of L) { score[i] = evalHand([...P.holes[i], ...T.board]); T.seats[i].shown = P.holes[i]; }
  const contrib = T.seats.map(s => s && s.inHand ? s.contrib : 0);
  const total = contrib.reduce((a, b) => a + b, 0);
  const levels = [...new Set(L.map(i => contrib[i]))].sort((a, b) => a - b);
  const won = {}; let prev = 0, given = 0, lastW = [];
  const order = i => (i - T.button - 1 + N) % N;
  for (const lv of levels) {
    const amount = contrib.reduce((a, c) => a + Math.min(c, lv) - Math.min(c, prev), 0);
    const elig = L.filter(i => contrib[i] >= lv);
    const best = Math.max(...elig.map(i => score[i]));
    const ws = elig.filter(i => score[i] === best).sort((a, b) => order(a) - order(b));
    const share = Math.floor(amount / ws.length); let rem = amount - share * ws.length;
    for (const i of ws) { won[i] = (won[i] || 0) + share + (rem-- > 0 ? 1 : 0); }
    given += amount; prev = lv; lastW = ws;
  }
  if (total > given && lastW.length) won[lastW[0]] += total - given;
  T.result = {at: Date.now(), winners: Object.keys(won).map(Number).filter(i => won[i] > 0).map(i => ({s: i, amt: won[i], hand: handName(score[i])}))};
  for (const w of T.result.winners) { T.seats[w.s].stack += w.amt; log(T, T.seats[w.s].pid, "wins " + fmt(w.amt) + " with " + w.hand); }
  for (const i of L) if (!won[i]) log(T, T.seats[i].pid, "shows " + P.holes[i].map(cardText).join(" ") + " (" + handName(score[i]) + ")");
  T.seats.forEach(s => { if (s) s.bet = 0; });
  T.phase = "showdown"; T.toAct = -1;
}
function act(T, P, i, kind, to) {
  const s = T.seats[i]; if (!s || T.toAct !== i || !BETTING.includes(T.phase)) return false;
  const toCall = T.curBet - s.bet;
  if (kind === "allin") { kind = "raise"; to = s.bet + s.stack; }
  if (kind === "fold") { s.folded = true; log(T, s.pid, "folds"); }
  else if (kind === "check") { if (toCall > 0) return false; log(T, s.pid, "checks"); }
  else if (kind === "call") {
    if (toCall <= 0) log(T, s.pid, "checks");
    else { const a = put(s, toCall); log(T, s.pid, "calls " + fmt(a) + (s.allIn ? " (all-in)" : "")); }
  } else if (kind === "raise") {
    const max = s.bet + s.stack; to = Math.floor(Number(to) || 0); if (to >= max) to = max;
    if (to <= T.curBet) { if (toCall > 0) { put(s, toCall); log(T, s.pid, "calls" + (s.allIn ? " all-in" : "")); } else log(T, s.pid, "checks"); }
    else {
      if (to < T.curBet + T.minRaise && to < max) return false;
      if (!mayRaise(T, s)) return false;
      const inc = to - T.curBet; const wasBet = T.curBet === 0;
      put(s, to - s.bet); T.curBet = to;
      if (inc >= T.minRaise) T.minRaise = inc;
      log(T, s.pid, (wasBet ? "bets " : "raises to ") + fmt(to) + (s.allIn ? " (all-in)" : ""));
    }
  } else return false;
  s.acted = true; s.faced = T.curBet; afterAction(T, P, i); return true;
}
function eligible(T) { return T.seats.map((s, i) => s && s.stack > 0 && !s.sitOut && !s.leaving ? i : -1).filter(i => i >= 0); }
function betweenHands(T) {
  // tournament places: players busted in the same hand are ranked by the chips they started it with
  const alive = T.tourney ? T.seats.filter(o => o && o.stack > 0).length : 0;
  const busted = T.tourney ? T.seats.map((o, j) => o && o.stack === 0 ? j : -1).filter(j => j >= 0) : [];
  const startOf = T.seats.map(o => o ? o.contrib : 0);
  T.seats.forEach((s, i) => {
    if (!s) return;
    if (s.leaving) { credit(T, s.pid, s.stack); T.seats[i] = null; log(T, s.pid, "leaves the table" + (s.bot || !s.stack ? "" : " with " + fmt(s.stack))); return; }
    Object.assign(s, {inHand: false, bet: 0, contrib: 0, folded: false, allIn: false, acted: false, faced: 0, shown: null, enc: null});
    if (T.tourney && s.stack === 0) {
      // tournament: busted players are out, finishing behind everyone still seated; equal starting stacks tie and split those places
      const mine = startOf[i], ahead = busted.filter(j => startOf[j] > mine).length, tied = busted.filter(j => startOf[j] === mine).length;
      const place = Math.max(2, alive + 1 + ahead), pays = T.tourney.pays || [];
      let pool = 0; for (let q = place; q < place + tied; q++) pool += pays[q - 1] || 0;
      const won = Math.floor(pool / tied) + (busted.filter(j => startOf[j] === mine)[0] === i ? pool % tied : 0);   // an odd chip goes to the first tied seat
      T.tourney.out.push({pid: s.pid, place, prize: won, tied: tied > 1}); T.seats[i] = null;
      log(T, s.pid, "is out in " + ORD[place] + " place" + (won ? " and wins " + fmt(won) : "")); return;
    }
    if (s.bot && s.stack === 0) {
      if (T.autoBots !== false && Math.random() < 0.5) { T.seats[i] = null; log(T, s.pid, "is out of chips and leaves"); return; }
      s.stack = botBuy(T); log(T, s.pid, "reloads " + fmt(s.stack));
    }
  });
  T.phase = "waiting"; T.toAct = -1; T.result = null; T.board = []; T.waitSince = Date.now(); T.runout = false; T.eq = null;
  if (T.tourney && !T.tourney.winner) {
    const still = T.seats.filter(Boolean);
    if (still.length === 1) { T.tourney.winner = still[0].pid; log(T, still[0].pid, "wins the tournament and " + fmt((T.tourney.pays || [T.tourney.prize])[0]) + " chips"); }
  }
}
function abortHand(T) {
  // live players get their own bets back; chips from anyone who folded (or left) stay in play and are shared by the live players
  const live = T.seats.filter(s => s && s.inHand && !s.folded);
  if (!live.length) T.seats.forEach(s => { if (s && s.inHand) s.stack += s.contrib; });
  else {
    let dead = 0; T.seats.forEach(s => { if (s && s.inHand && s.folded) dead += s.contrib; });
    live.forEach(s => { s.stack += s.contrib; });
    const share = Math.floor(dead / live.length); live.forEach((s, k) => { s.stack += share + (k === 0 ? dead - share * live.length : 0); });
  }
  betweenHands(T); T.board = [];
  log(T, null, "Hand cancelled because the dealer changed. Bets returned to the players still in the hand.");
}

/* ---------- bots ---------- */
function equity(hole, board, nOpp, iters) {
  const used = new Set([...hole, ...board]); const rest = []; for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
  const need = nOpp * 2 + (5 - board.length); let win = 0;
  for (let it = 0; it < iters; it++) {
    for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
    const b = board.concat(rest.slice(nOpp * 2, need)); const me = evalHand(hole.concat(b));
    let best = 0; for (let o = 0; o < nOpp; o++) best = Math.max(best, evalHand([rest[o * 2], rest[o * 2 + 1], ...b]));
    win += me > best ? 1 : me === best ? .5 : 0;
  }
  return win / iters;
}
// each bot has a style, so tables feel different and players can learn to read them
// styles modelled on the players you meet in free-chip poker apps: mostly loose, plenty of all-ins, a few solid regulars
const BOT_STYLES = {
  rock: {name: "Rock", d: "Plays few hands and bets big when strong", tight: 0.25, aggro: 0.8, bluff: 0.3, call: -0.06, trap: 0.1, shove: 0.01, minraise: 0},
  station: {name: "Calling station", d: "Calls almost anything and chases draws", tight: -0.15, aggro: 0.45, bluff: 0.3, call: 0.12, trap: 0.25, shove: 0.02, minraise: 0.25},
  maniac: {name: "Maniac", d: "Raises and bluffs often", tight: -0.3, aggro: 1.8, bluff: 2.6, call: 0.05, trap: 0.05, shove: 0.06, minraise: 0.2},
  shover: {name: "Shover", d: "Goes all-in a lot, especially before the flop", tight: -0.1, aggro: 1.3, bluff: 1.4, call: 0.08, trap: 0.05, shove: 0.2, minraise: 0.05},
  shark: {name: "Shark", d: "Solid and tricky: traps with big hands", tight: 0.12, aggro: 1.15, bluff: 1.2, call: 0, trap: 0.3, shove: 0.02, minraise: 0},
};
// 3 in 10 calling stations, 2 maniacs, 2 shovers, 2 rocks, 1 shark
const STYLE_POOL = ["station", "station", "station", "maniac", "maniac", "shover", "shover", "rock", "rock", "shark"];
function styleOf(name) {
  // the regular cast gets the mix in a fixed rotation; any other name falls back to a hash
  const k = typeof BOTS !== "undefined" ? BOTS.indexOf(name) : -1;
  if (k >= 0) return BOT_STYLES[STYLE_POOL[(k * 7) % STYLE_POOL.length]];
  let h = 7; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BOT_STYLES[STYLE_POOL[h % STYLE_POOL.length]];
}
function botMove(T, P, i) {
  const s = T.seats[i], toCall = Math.min(T.curBet - s.bet, s.stack), pot = potOf(T);
  const L = live(T), opp = Math.max(1, Math.min(4, L.length - 1));
  // the same hand on the same street against the same field: reuse the estimate, so bots never stall the screen
  P.eqMemo = P.eqMemo || {}; const ek = i + ":" + T.board.length + ":" + opp;
  const eq = P.eqMemo[ek] ?? (P.eqMemo[ek] = equity(P.holes[i], T.board, opp, 220)), r = Math.random(), r2 = Math.random();
  // on tilt after a bad beat, any bot plays looser and wilder for a few hands
  const base = styleOf(s.bot), soft = typeof CFG !== "undefined" && CFG[T.id] && CFG[T.id].beginner;
  // beginner tables: the same cast, playing gently. Far fewer all-ins and bluffs, small raises, and they pay off good hands.
  const sty = soft ? Object.assign({}, base, {aggro: Math.min(base.aggro, 1) * 0.55, bluff: base.bluff * 0.3, shove: base.shove * 0.1, trap: base.trap * 0.4, call: base.call + 0.04, minraise: Math.max(base.minraise, 0.5)})
    : (s.tilt || 0) > 0 ? Object.assign({}, base, {tight: base.tight - 0.2, aggro: base.aggro * 1.5, bluff: base.bluff * 2, shove: base.shove * 2 + 0.03}) : base, t = sty.tight;
  const hole = P.holes[i], ace = hole.some(c => rk(c) === 12), pair = rk(hole[0]) === rk(hole[1]);
  const strength = eq * (opp + 1);              // above 1 = better than an average hand against this many opponents
  const late = i === T.button;
  const odds = toCall / (pot + toCall || 1);
  const big = toCall > s.stack * 0.35;
  const BB = T.bb, round = v => Math.max(BB, Math.round(v / (BB >= 100 ? 50 : 10)) * (BB >= 100 ? 50 : 10));
  let openTo = 0;
  if (T.phase === "preflop") {
    const limpers = Math.max(0, T.seats.filter(o => o && o.inHand && !o.folded && o.bet === BB).length - 1);
    openTo = T.curBet === BB ? round(BB * (2.5 + r) + limpers * BB) : T.curBet * 3;
  }
  const raiseTo = frac => r2 < sty.minraise ? T.curBet + T.minRaise : Math.max(T.curBet + T.minRaise, T.phase === "preflop" ? openTo : T.curBet + round(pot * frac));
  // the free-chip shove: all-in before the flop, more often with an ace, a pair or anything decent
  if (T.phase === "preflop" && r < sty.shove * (strength > 0.95 ? 1 : ace || pair ? 0.6 : 0.15)) return ["allin"];
  if (strength > 2.3 + t && (r < 0.2 * sty.aggro || s.stack <= pot) && !(soft && s.stack > pot * 3)) return ["allin"];
  if (strength > 1.75 + t) {
    // big hand: usually bet it, sometimes slow-play (trap) by just checking or calling
    if (r < sty.trap && T.phase !== "river") return toCall === 0 ? ["check"] : ["call"];
    return r < Math.min(1, 0.55 + 0.4 * sty.aggro) ? ["raise", raiseTo(0.6 + r * 0.25 * sty.aggro)] : toCall === 0 ? ["check"] : ["call"];
  }
  if (strength > 1.3 + t && !big && r < (late ? 0.45 : 0.25) * sty.aggro) return ["raise", raiseTo(0.5 + r * 0.2)];
  if (toCall === 0) return r < (late ? 0.14 : 0.07) * sty.bluff && opp <= 2 && T.phase !== "preflop" ? ["raise", raiseTo(0.45 + 0.1 * (sty.bluff > 2))] : ["check"];
  // a maniac sometimes re-raises with nothing
  if (sty.bluff > 2 && !big && r < 0.07 && opp <= 2) return ["raise", raiseTo(0.6)];
  // loose players call big bets and all-ins with any ace or pair before the flop, and chase or hero-call after it
  if (big && sty.call >= 0.08 && (T.phase === "preflop" ? (ace || pair) && r < 0.8 : eq >= odds - 0.12)) return ["call"];
  // and they limp: just calling the big blind with lots of hands
  if (T.phase === "preflop" && toCall <= BB && sty.call >= 0.05 && strength > 0.55 + t) return ["call"];
  if (eq >= odds + (big ? 0.12 : 0.03) - sty.call || (toCall <= BB && strength > 0.75 + t)) return ["call"];
  return ["fold"];
}
function bestFive(cards) {
  let best = -1, pick = [];
  const n = cards.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
    const h = [cards[a], cards[b], cards[c], cards[d], cards[e]], v = evalHand(h);
    if (v > best) { best = v; pick = h; }
  }
  return pick;
}


