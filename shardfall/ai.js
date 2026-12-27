// Computer opponent. minT: earliest attack in seconds; prod, lazy: how much and how reliably it trains.
// Plays through SIM.cmd like a person does; only Brutal gets extra income.
const AI = ((D, M) => {
  const T = D.T, hyp = Math.hypot, R = M.ROLE;
  const LV = { easy: { every: 50, workers: 15, first: 10, grow: 5, micro: 0, ups: 0, army: 26, exp: 480, minT: 420, prod: 1, lazy: .55, pause: 45 }, normal: { every: 24, workers: 28, first: 18, minT: 330, prod: 2, lazy: .3, grow: 11, micro: .5, ups: 1, army: 60, exp: 190, pause: 25 }, hard: { every: 10, minT: 270, prod: 9, lazy: 0, workers: 44, first: 26, grow: 15, micro: 1, ups: 1, army: 75, exp: 140, pause: 10 }, brutal: { every: 6, minT: 210, prod: 9, lazy: 0, workers: 48, first: 24, grow: 15, micro: 1, ups: 1, army: 80, exp: 125, pause: 5 } };
  const MIX = [{ v_inf: 5, v_fir: 1.5, v_sge: 2.2, v_air: 1, v_big: 1.6 }, { m_inf: 5, m_bst: 1, m_rng: 4, m_air: 1.4, m_big: 1.8 }, { a_inf: 3, a_rng: 3.4, a_cst: 1, a_air: 1.2, a_big: 1.7 }];
  function spot(S, p, t, bx, by) {
    const s = T[t].size, hq = [], res = S.e.filter(e => M.isR(e) && hyp(e.x - bx, e.y - by) < 13), a0 = M.rnd(S) * 6.28;
    for (let r = 4; r < 15; r += 1) for (let k = 0; k < 14; k++) {
      const a = a0 + k * .449, cx = Math.round(bx + Math.cos(a) * r - s / 2), cy = Math.round(by + Math.sin(a) * r - s / 2), x = cx + s / 2, y = cy + s / 2;
      if (res.some(e => hyp(e.x - x, e.y - y) < s / 2 + 2.6 || Math.abs(Math.atan2(e.y - by, e.x - bx) - Math.atan2(y - by, x - bx)) < .2 && r < 7)) continue;
      if (S.e.some(e => M.isB(e) && Math.abs(e.x - x) < (T[e.t].size + s) / 2 + 1 && Math.abs(e.y - y) < (T[e.t].size + s) / 2 + 1)) continue;
      if (!M.placeErr(S, p, t, cx, cy)) return [cx, cy];
    } return null;
  }
  function think(S, p) {
    const P = S.p[p], A = P.ai; if (!A || S.over) return; const L = LV[A.diff]; if ((S.tick + p * 3) % L.every) return;
    const r = P.race, t = S.tick / D.TPS, mine = S.e.filter(e => e.p === p), my = x => mine.filter(e => e.t === R(r, x)), done = x => my(x).filter(e => e.pr === 1);
    const wk = my('wrk'), hqs = done('hq'), army = mine.filter(e => M.isU(e) && T[e.t].role !== 'wrk' && !e.life), sup = army.reduce((a, u) => a + T[u.t].sup, 0);
    const foes = S.e.filter(e => e.p === 1 - p && M.visible(S, p, e)), go = c => M.cmd(S, p, c);
    A.wave ??= L.first + M.rnd(S) * 4; A.res ??= { m: 0, g: 0 }; const home = hqs[0] || mine.find(M.isB); if (!home) return;
    if (!my('hq').length && sup < 12 && (!wk.length || P.m < T[R(r, 'hq')].m && wk.length < 3)) { S.over = { win: 1 - p, t: S.tick, gg: 1 }; return; } // concede a lost game
    // shards left beside our headquarters: running dry means expand now, bone dry and broke means fight with what is left
    const left = S.e.reduce((a, e) => a + (e.t === 'min' && mine.some(h => T[h.t].role === 'hq' && hyp(h.x - e.x, h.y - e.y) < 13) ? e.amt : 0), 0), dry = left < 2200, broke = !left && P.m < T[R(r, 'hq')].m && !wk.some(u => u.car || u.o && u.o.t === 'build');
    if (broke && !army.length && !mine.some(b => M.isB(b) && b.q.length)) { S.over = { win: 1 - p, t: S.tick, gg: 1 }; return; }
    const pend = wk.filter(u => u.o && u.o.t === 'build'); const rs = { m: 0, g: 0 }; pend.forEach(u => { rs.m += T[u.o.b].m; rs.g += T[u.o.b].g; });
    const can = (d, k = 1) => P.m - rs.m >= d.m * k && P.g - rs.g >= d.g * k;
    const count = x => my(x).length + pend.filter(u => u.o.b === R(r, x)).length;
    // --- workers
    for (const u of wk) if (!u.o) go({ c: 'gather', ids: [u.id], id: 0 }); else if (u.o.t === 'gather' && u.o.k !== 'g' && S.tick % 60 < L.every && hqs.length > 1) { const h = hqs.map(h => [h, wk.filter(w => hyp(w.x - h.x, w.y - h.y) < 10).length]).sort((a, b) => a[1] - b[1]), here = hqs.find(q => hyp(q.x - u.x, q.y - u.y) < 10); if (here && here !== h[0][0] && h.find(q => q[0] === here)[1] - h[0][1] > 5) { const m = S.e.find(e => e.t === 'min' && hyp(e.x - h[0][0].x, e.y - h[0][0].y) < 10); if (m) { go({ c: 'gather', ids: [u.id], id: m.id }); break; } } }
    for (const g of done('ref')) if (g.amt > 0) { const on = wk.filter(u => u.o && u.o.t === 'gather' && u.o.id === g.id).length; if (on < 3 && wk.length > 9) { const w = wk.filter(u => u.o && u.o.t === 'gather' && u.o.k !== 'g' && !u.car).sort((a, b) => hyp(a.x - g.x, a.y - g.y) - hyp(b.x - g.x, b.y - g.y))[0]; if (w) go({ c: 'gather', ids: [w.id], id: g.id }); } }
    if (r === 0) for (const b of mine) if (M.isB(b) && (b.pr < 1 || b.hp < T[b.t].hp * .7) && !wk.some(u => u.o && u.o.t === 'fix' && u.o.id === b.id)) { const w = wk.filter(u => u.o && u.o.t === 'gather').sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y))[0]; if (w) go({ c: 'smart', ids: [w.id], id: b.id, x: b.x, y: b.y }); }
    const wantW = Math.min(L.workers, hqs.length * 20 + 2), qW = mine.reduce((a, b) => a + (b.q && M.isB(b) ? b.q.filter(q => q.u === R(r, 'wrk')).length : 0), 0), wT = T[R(r, 'wrk')];
    const wLim = r === 1 && wk.length > 13 && sup < 6 ? 0 : hqs.length * (r === 1 ? 2 : 1); if (wk.length + qW < wantW && qW < wLim) for (const h of hqs) if (r === 1 ? h.lv > 0 : h.q.length < 2) { go({ c: 'train', u: wT.id, ids: [h.id] }); if (!h.rl) { const m = S.e.find(e => e.t === 'min' && hyp(e.x - h.x, e.y - h.y) < 10); if (m) go({ c: 'smart', ids: [h.id], x: m.x, y: m.y, id: m.id }); } }
    // --- buildings: first thing on this list that is missing gets saved for
    const place = (x, near = home) => { const b = R(r, x), d = T[b]; if (d.req && !M.has(S, p, d.req)) return false; if (!can(d)) return true; let c; if (x === 'ref') { const g = S.e.find(e => e.t === 'gas' && hqs.some(h => hyp(h.x - e.x, h.y - e.y) < 11) && !S.e.some(q => M.isB(q) && hyp(q.x - e.x, q.y - e.y) < 1) && !pend.some(u => u.o.b === b && hyp(u.o.cx + 1 - e.x, u.o.cy + 1 - e.y) < 1)); if (!g) return false; c = [g.x - 1, g.y - 1]; } else c = spot(S, p, b, near.x, near.y); if (!c) return false; const w = wk.filter(u => u.o && u.o.t === 'gather' && !u.o.w || !u.o).sort((a, q) => hyp(a.x - c[0], a.y - c[1]) - hyp(q.x - c[0], q.y - c[1]))[0]; if (!w) return false; if (!go({ c: 'build', ids: [w.id], b, cx: c[0], cy: c[1] })) { rs.m += d.m; rs.g += d.g; } return true; };
    let saving = false; const prod = count('t1') + count('t2') + count('t3'), room = P.cap + (count('sup') - done('sup').length) * 10 + (count('hq') - hqs.length) * 0 - P.used, need = 3 + (r === 1 ? hqs.length * 3 : prod * 2) + t / 120;
    if (P.cap < D.CAP && room < need && wk.length > 8) saving = place('sup', hqs[Math.floor(M.rnd(S) * hqs.length)] || home);
    if (r === 2 && !saving && !done('sup').length && !count('sup') && wk.length > 8) saving = place('sup');
    const wantHq = dry ? 9 : t > L.exp * 3 ? 4 : t > L.exp * 2 ? 3 : t > L.exp ? 2 : 1;
    if (!saving && !pend.some(u => T[u.o.b].role === 'hq') && (count('hq') < Math.min(wantHq, A.diff === 'easy' && !dry ? 2 : dry ? 9 : 4)) && !A.danger) {
      const d = T[R(r, 'hq')]; if (can(d)) { const free = M.bases(S.map).map((b, i) => ({ b, d: hyp(b[0] - P.start[0], b[1] - P.start[1]) + (hyp(b[0] - S.p[1 - p].start[0], b[1] - S.p[1 - p].start[1]) < 32 ? 200 : 0) })).filter(o => !S.e.some(e => M.isB(e) && T[e.t].role === 'hq' && hyp(e.x - o.b[0], e.y - o.b[1]) < 6)).sort((a, b) => a.d - b.d)[0]; if (free && free.d < 150) { const w = wk.filter(u => !u.car).sort((a, b) => hyp(a.x - free.b[0], a.y - free.b[1]) - hyp(b.x - free.b[0], b.y - free.b[1]))[0]; const cx = free.b[0] - 2, cy = free.b[1] - 2; if (w) { if (S.fog && !S.rt.exp[p][M.C(cx, cy)]) { if (!A.sc || t - A.sc > 20) { A.sc = t; go({ c: 'move', ids: [w.id], x: free.b[0], y: free.b[1] }); } } else if (!go({ c: 'build', ids: [w.id], b: d.id, cx, cy })) { rs.m += d.m; } saving = true; } } } else if (P.m > 150 || dry) { saving = sup > 8; if (dry && saving) rs.m += d.m; }
    }
    const plan = A.diff === 'easy' ? [['t1', 1, 10], ['ref', 1, 12], ['lab', 1, 13], ['t2', 1, 14], ['tur', 1, 14], ['t3', 1, 15]] : [['t1', 1, 10], ['ref', 1, 11], ['t1', r === 1 ? 1 : 2, 14], ['lab', 1, 15], ['ref', 2, 18], ['t2', 1, 18], ['tur', 2, 20], ['t3', 1, 24], ['ref', 3, 28], ...(r === 1 ? [] : [['t1', 3, 26], ['t2', 2, 28], ['t1', 4, 32], ['t3', 2, 36]]), ['ref', 5, 34], ['tur', 3, 34]];
    if (!saving) for (const [x, n, w] of plan) if (wk.length >= w && count(x) < n && !(x === 'tur' && P.m < 180)) { if (place(x, x === 'tur' ? hqs[hqs.length - 1] || home : home)) { saving = P.m < 420; break; } }
    if (!saving && r === 1 && P.m > 650 && count('hq') < 6) place('hq');
    // --- army
    if (sup < L.army && M.rnd(S) >= L.lazy) {
      const mix = MIX[r], have = {}; army.forEach(u => have[u.t] = (have[u.t] || 0) + T[u.t].sup); let tot = 0; const airFoe = foes.filter(e => T[e.t].air).length;
      for (let k = 0; k < Math.min(L.prod, r === 1 ? 6 : 5); k++) { const o = Object.keys(mix).filter(u => { const d = T[u]; return (!d.req || M.has(S, p, d.req)) && mine.some(b => b.t === d.from && b.pr === 1 && (r === 1 ? b.lv > 0 : b.q.length < 2)); }).map(u => [u, (have[u] || 0) / (mix[u] * (airFoe > 2 && T[u].w.air ? 2.5 : 1))]).sort((a, b) => a[1] - b[1]); if (!o.length) break; let ok = false; for (const [u] of o) { const d = T[u]; if (saving && (P.m - rs.m < d.m + 110)) continue; if (!can(d)) { if (d.g > P.g && d.m < P.m - rs.m) continue; break; } if (go({ c: 'train', u, ids: mine.filter(b => b.t === d.from).map(b => b.id) }) === null) { have[u] = (have[u] || 0) + d.sup * d.n; ok = true; break; } } if (!ok) break; }
    }
    if (L.ups && done('lab').length && sup > 14) for (const u of ['atk', 'arm']) if (P.up[u] < (A.diff === 'normal' ? 2 : 3)) go({ c: 'upgrade', u, ids: done('lab').map(b => b.id) });
    // --- spare shards go into building up what already stands
    if (!saving && sup > 24 && P.m - rs.m > 420 && !mine.some(b => b.imp > 0 && b.imp < 1)) for (const x of ['t1', 't2', 'hq', 't3', 'lab', 'ref', 'tur']) { const b = done(x).find(M.canImp), k = D.imp[x]; if (b && P.m - rs.m > k.m + 250 && P.g - rs.g > k.g + (k.g ? 60 : 0)) { go({ c: 'improve', ids: [b.id] }); break; } }
    // --- fight
    const threat = foes.filter(e => T[e.t].w && (T[e.t].role !== 'wrk') && M.isU(e) && mine.some(b => M.isB(b) && hyp(b.x - e.x, b.y - e.y) < 13)); A.danger = threat.length > 1;
    const enemy = S.p[1 - p].start, ids = army.map(u => u.id); if (S.e.length && !A.rally) { const n = M.bases(S.map).slice(p * M.bases(S.map).length / 2)[1]; A.rally = [n[0] + (48 - n[0]) * .22, n[1] + (48 - n[1]) * .22]; }
    if (A.go) {
      const dist = u => hyp(u.x - A.tx, u.y - A.ty);
      if (sup < A.sent * .5 && threat.length === 0 || !army.length) { A.go = 0; A.next = t + L.pause; go({ c: 'move', ids, x: A.rally[0], y: A.rally[1] }); }
      else { const tgt = S.e.filter(e => e.p === 1 - p && M.isB(e)).sort((a, b) => hyp(a.x - A.cx, a.y - A.cy) - hyp(b.x - A.cx, b.y - A.cy))[0]; A.cx = army.reduce((a, u) => a + u.x, 0) / army.length; A.cy = army.reduce((a, u) => a + u.y, 0) / army.length; if (tgt) { A.tx = tgt.x; A.ty = tgt.y; const lag = army.filter(u => !u.dep && (!u.o || u.o.t === 'move')); if (lag.length) { const near = army.filter(u => hyp(u.x - A.cx, u.y - A.cy) < 9).length; go({ c: 'amove', ids: lag.map(u => u.id), x: tgt.x, y: tgt.y }); } } }
    } else if (threat.length) { const h = threat[0], idle = army.filter(u => !u.dep && !(u.o && u.o.t === 'amove' && hyp(u.o.x - h.x, u.o.y - h.y) < 6)); if (idle.length) go({ c: 'amove', ids: idle.map(u => u.id), x: h.x, y: h.y }); if (sup < 4 && threat.length < 5 && t < 260) go({ c: 'attack', ids: wk.slice(0, 7).map(u => u.id), id: h.id }); }
    else {
      const far = army.filter(u => !u.o && !u.dep && hyp(u.x - A.rally[0], u.y - A.rally[1]) > 7); if (far.length) go({ c: 'amove', ids: far.map(u => u.id), x: A.rally[0], y: A.rally[1] });
      if ((sup >= A.wave || broke || P.used >= D.CAP - 4) && t > Math.max(L.minT, A.next || 0)) { A.go = 1; A.sent = sup; A.wave = Math.min(L.army * .9, A.wave + L.grow); A.cx = A.rally[0]; A.cy = A.rally[1]; const e = S.e.filter(q => q.p === 1 - p && M.isB(q)).sort((a, b) => hyp(a.x - A.cx, a.y - A.cy) - hyp(b.x - A.cx, b.y - A.cy))[0]; if (e) { A.tx = e.x; A.ty = e.y; go({ c: 'amove', ids: army.map(u => u.id), x: e.x, y: e.y }); } }
    }
    wk.forEach(u => { if (u.o && u.o.t === 'attack' && !threat.length) go({ c: 'gather', ids: [u.id], id: 0 }); });
    // --- abilities
    if (L.micro) {
      const enemyU = foes.filter(e => M.isU(e) && T[e.t].role !== 'wrk'), clump = (u, rg, rr) => { let b = null, bn = 0; for (const e of enemyU) if (hyp(e.x - u.x, e.y - u.y) < rg) { const n = enemyU.filter(q => hyp(q.x - e.x, q.y - e.y) < rr).reduce((a, q) => a + T[q.t].sup, 0) - army.filter(q => hyp(q.x - e.x, q.y - e.y) < rr).length * .7; if (n > bn) { bn = n; b = e; } } return [b, bn]; };
      for (const u of army) {
        const a = T[u.t].ab; if (!a || M.rnd(S) > L.micro) continue; const nr = enemyU.length ? Math.min(...enemyU.map(e => hyp(e.x - u.x, e.y - u.y))) : 99, cast = o => go({ c: 'ability', a: a.id, ids: [u.id], ...o });
        if (a.id === 'siege') { const g = foes.some(e => !T[e.t].air && hyp(e.x - u.x, e.y - u.y) < 11.5); if (!u.dep && g) cast(); else if (u.dep && !g) { cast(); } }
        else if ((u.ac || 0) > S.tick || a.cost && !u.clk && u.en < a.cost) continue; else if (a.id === 'cloak') { if (u.clk ? nr > 12 : nr < 8 && u.en > 60) cast(); } else if (a.id === 'veil') { if (nr < 9 && !(u.veil > S.tick) && army.filter(q => !T[q.t].air && !(q.veil > S.tick) && hyp(q.x - u.x, q.y - u.y) < 5).length > 3) cast(); } else if (a.id === 'stim' && nr < 6 && u.hp > 30) cast(); else if (a.id === 'roar' && nr < 5) cast(); else if (a.id === 'dig') { if (u.dig ? u.hp > 90 || nr < 1 && u.hp > 70 : u.hp < 32 && nr > 3) cast(); }
        else if (a.id === 'blink' && u.sh <= 0 && u.hp < 40 && nr < 7) cast({ x: u.x + (P.start[0] - u.x) * .2, y: u.y + (P.start[1] - u.y) * .2 }); else if (a.id === 'storm' || a.id === 'barrage') { const [e, n] = clump(u, 9, 2.4); if (n >= 3) cast({ x: e.x, y: e.y }); }
      }
      if (P.hid && S.tick - P.hid.t < 40 && !S.zones.some(z => z.k === 'scan' && z.p === p && hyp(z.x - P.hid.x, z.y - P.hid.y) < 5)) go({ c: 'sweep', ids: hqs.map(h => h.id), x: P.hid.x, y: P.hid.y });
      if (P.pw <= S.tick && army.length && done('lab').length) { const [e, n] = clump({ x: A.go ? A.cx : enemyU[0]?.x ?? 0, y: A.go ? A.cy : enemyU[0]?.y ?? 0 }, 14, 3.2); if (n >= 5) go({ c: 'power', x: e.x, y: e.y }); }
    }
  }
  return { think, LV };
})(typeof DATA !== 'undefined' ? DATA : require('./data.js'), typeof SIM !== 'undefined' ? SIM : require('./sim.js'));
if (typeof module !== 'undefined') module.exports = AI;
