// Shardfall simulation. No DOM. State S is plain JSON; caches live in S.rt (not saved).
const SIM = ((D) => {
  const { N, TPS, T } = D, DT = 1 / TPS, C = (x, y) => (y | 0) * N + (x | 0), sec = s => Math.round(s * TPS);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
  const ROLE = (race, role) => D.races[race].id + '_' + role;
  function rnd(S) { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  // ---------- terrain ----------
  function noise(x, y) { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; }
  function terrain(k) {
    const M = D.maps[k], ht = new Float32Array(N * N), wall = new Uint8Array(N * N), rock = new Uint8Array(N * N), rampC = new Uint8Array(N * N);
    const half = (x, y) => {
      let h = 0; const n = (noise(x * .22, y * .22) - .5) * 3;
      for (const [, a, b, c, d] of M.high) if (Math.max(a - x, x - c, b - y, y - d) + n * .8 < 0) h = 1;
      if (M.center && hyp(x - 47.5, y - 47.5) + n * .5 < M.center) h = 1;
      for (const [x1, y1, x2, y2, w] of [...M.ramps, ...M.cramps]) { const L = hyp(x2 - x1, y2 - y1), dx = (x2 - x1) / L, dy = (y2 - y1) / L, s = (x - x1) * dx + (y - y1) * dy, o = Math.abs((x - x1) * dy - (y - y1) * dx); if (s >= -1 && s <= L + 1 && o <= w) { const rev = M.cramps.some(q => q[0] === x1 && q[1] === y1 && M.center && hyp(x2 - 47.5, y2 - 47.5) < hyp(x1 - 47.5, y1 - 47.5)); const t = cl(s / L, 0, 1); return [rev ? t : 1 - t, 1]; } }
      return [h, 0];
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = half(x, y), b = half(N - 1 - x, N - 1 - y), i = C(x, y);
      if (a[1] || b[1]) { ht[i] = a[1] ? a[0] : b[0]; rampC[i] = 1; } else ht[i] = Math.max(a[0], b[0]);
      for (const [rx, ry, r] of M.rocks) for (const [p, q] of [[x, y], [N - 1 - x, N - 1 - y]]) if (hyp(p - rx, q - ry) + (noise(p * .5, q * .5) - .5) * 2 < r) rock[i] = 1;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = C(x, y); if (x < 2 || y < 2 || x > N - 3 || y > N - 3 || rock[i]) { wall[i] = 1; continue; }
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) if (ht[i] - ht[C(x + p, y + q)] > .4) wall[i] = 1;
    }
    return { ht, wall, rock, rampC };
  }
  function hAt(S, x, y) { const h = S.rt.map.ht, X = cl(x - .5, 0, N - 1.01), Y = cl(y - .5, 0, N - 1.01), a = X | 0, b = Y | 0, f = X - a, g = Y - b, i = b * N + a; return (h[i] * (1 - f) + h[i + 1] * f) * (1 - g) + (h[i + N] * (1 - f) + h[i + N + 1] * f) * g; }

  // ---------- setup ----------
  function hydrate(S) {
    const rt = { map: terrain(S.map), occ: new Uint8Array(N * N), by: new Map(), ver: 1, fields: new Map(), hash: new Map(), vis: [new Uint8Array(N * N), new Uint8Array(N * N)], det: [new Uint8Array(N * N), new Uint8Array(N * N)], exp: [new Uint8Array(N * N), new Uint8Array(N * N)], grow: new Uint8Array(N * N), ev: [] };
    Object.defineProperty(S, 'rt', { value: rt, enumerable: false, configurable: true });
    for (const e of S.e) { const d = T[e.t]; rt.by.set(e.id, e); if (d.kind !== 'u' && !e.up) occupy(S, e, 1); if (d.en && e.en === undefined) e.en = 50; if (d.larva && e.lv === undefined) { e.lv = 1; e.lt = 0; } }
    if (S.expS) { S.expS.forEach((s, p) => { let i = 0, v = 0; for (const n of s.split(',')) { rt.exp[p].fill(v, i, i += +n); v ^= 1; } }); delete S.expS; }
    counts(S); growth(S); vision(S); rehash(S); return S;
  }
  function save(S) { const o = { ...S }; o.expS = S.rt.exp.map(a => { const out = []; let v = 0, n = 0; for (const x of a) { if (x === v) n++; else { out.push(n); v = x; n = 1; } } out.push(n); return out.join(','); }); return JSON.stringify(o); }
  const load = j => hydrate(typeof j === 'string' ? JSON.parse(j) : j);
  function occupy(S, e, v) { const d = T[e.t]; if (e.t === 'gas' && v === 0) return; const s = d.size, x0 = Math.round(e.x - s / 2), y0 = Math.round(e.y - s / 2); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) S.rt.occ[C(x0 + x, y0 + y)] = v; S.rt.ver++; }
  function bases(k) { const o = []; for (const [x, y, a] of D.maps[k].bases) o.push([x, y, a]); return [...o, ...o.map(([x, y, a]) => [N - x, N - y, a + 180])]; }
  function add(S, t, p, x, y, o = {}) {
    const d = T[t], e = { id: S.nid++, t, p, x, y, px: x, py: y, hp: d.hp || 1, f: p ? Math.PI : 0, ...o };
    if (d.kind === 'u') Object.assign(e, { sh: d.sh, w: 0, o: null, q: [], hx: x, hy: y, k: 0 }, o);
    if (d.en) e.en = 50; if (d.larva) { e.lv = o.pr === 1 ? 3 : 1; e.lt = 0; }
    if (d.kind === 'b') { Object.assign(e, { sh: o.pr === 1 ? d.sh : 0, w: 0, pr: 0, q: [], rl: null, seen: [0, 0] }, o); if (e.pr < 1) e.hp = d.hp * .1; }
    S.e.push(e); S.rt.by.set(e.id, e); if (d.kind !== 'u') occupy(S, e, 1); return e;
  }
  function newGame({ map = 0, races = [0, 1], diff = [null, 'normal'], seed = 1, fog = true } = {}) {
    const S = { v: 1, map, seed, rng: seed | 0, tick: 0, nid: 1, e: [], shots: [], zones: [], over: null, fog, nextFall: 150, p: races.map((r, i) => ({ race: r, m: 100, g: 0, used: 0, cap: 0, up: { atk: 0, arm: 0 }, pw: 0, ai: diff[i] ? { diff: diff[i] } : null, st: { made: 0, lost: 0, killed: 0, mined: 0 } })) };
    hydrate(S);
    const bs = bases(map), nb = bs.length / 2;
    bs.forEach(([bx, by, ang], k) => {
      const a = ang * Math.PI / 180, used = new Set();
      for (let i = 0; i < 8; i++) { const b = a + (i - 3.5) * .235, c = Math.cos(b), q = Math.sin(b), r = Math.max(6.5, 5.3 / Math.max(Math.abs(c), Math.abs(q))) + (i % 2) * .9; let x = Math.floor(bx + c * r) + .5, y = Math.floor(by + q * r) + .5; x = cl(x, 2.5, N - 2.5); y = cl(y, 2.5, N - 2.5); const key = x + ',' + y; if (used.has(key)) continue; used.add(key); add(S, 'min', -1, x, y, { amt: k % nb === 0 ? 1500 : 1300 }); }
      for (const s of [-1, 1]) { const b = a + s * 1.35; const c = Math.cos(b), q = Math.sin(b), r = Math.max(7, 5.6 / Math.max(Math.abs(c), Math.abs(q))); add(S, 'gas', -1, cl(Math.round(bx + c * r), 3, N - 3), cl(Math.round(by + q * r), 3, N - 3), { amt: 2400 }); }
    });
    races.forEach((r, p) => {
      const [bx, by, ang] = bs[p * nb], a = ang * Math.PI / 180, hq = add(S, ROLE(r, 'hq'), p, bx, by, { pr: 1 });
      for (let i = 0; i < 8; i++) { const b = a + (i - 3.5) * .3; const w = add(S, ROLE(r, 'wrk'), p, bx + Math.cos(b) * 3.4, by + Math.sin(b) * 3.4); w.o = { t: 'gather' }; }
      S.p[p].start = [hq.x, hq.y];
    });
    counts(S); growth(S); vision(S); rehash(S); return S;
  }

  // ---------- queries ----------
  const get = (S, id) => S.rt.by.get(id), foe = p => 1 - p, isB = e => T[e.t].kind === 'b', isU = e => T[e.t].kind === 'u', isR = e => T[e.t].kind === 'r';
  const rad = e => { const d = T[e.t]; return d.r || d.size / 2; };
  const has = (S, p, t) => S.e.some(e => e.p === p && e.t === t && e.pr === 1);
  const blocked = (S, x, y) => { const i = C(x, y); return x < 0 || y < 0 || x >= N || y >= N || S.rt.map.wall[i] || S.rt.occ[i]; };
  const flies = e => !!(T[e.t].air || e.up), hidden = (S, e) => !!(e.dig || e.clk || e.veil > S.tick);
  const visible = (S, p, e) => { if (!S.fog || e.p === p) return true; const i = C(e.x, e.y); return !!S.rt.vis[p][i] && (!hidden(S, e) || !!S.rt.det[p][i]); };
  const canTrain = b => b.pr === 1 && !b.up && (T[b.t].larva ? b.lv > 0 : b.q.length < 6);
  function gap(a, b) { // edge-to-edge distance
    const d = T[b.t]; if (d.size) { const s = d.size / 2; return hyp(Math.max(0, Math.abs(a.x - b.x) - s), Math.max(0, Math.abs(a.y - b.y) - s)) - rad(a); }
    return hyp(a.x - b.x, a.y - b.y) - rad(a) - rad(b);
  }
  function counts(S) { for (const [p, P] of S.p.entries()) { let u = 0, c = 0; for (const e of S.e) if (e.p === p) { const d = T[e.t]; if (d.kind === 'u') u += e.life ? 0 : d.sup; else { if (e.pr === 1) c += (d.food || 0) + (d.food && e.imp === 1 ? 6 : 0); for (const q of e.q) if (q.go) u += (T[q.u]?.sup || 0) * (T[q.u]?.n || 1); } } P.used = u; P.cap = Math.min(D.CAP, c); } }
  function rehash(S) { const h = S.rt.hash; h.clear(); for (const e of S.e) { if (isR(e)) continue; const k = (e.y >> 2) * 32 + (e.x >> 2); let a = h.get(k); if (!a) h.set(k, a = []); a.push(e); } }
  function near(S, x, y, r, fn) { const h = S.rt.hash; for (let b = Math.max(0, (y - r) >> 2); b <= (y + r) >> 2; b++) for (let a = Math.max(0, (x - r) >> 2); a <= (x + r) >> 2; a++) { const l = h.get(b * 32 + a); if (l) for (const e of l) fn(e); } }
  function growth(S) { const g = S.rt.grow; g.fill(0); for (const e of S.e) if (isB(e) && T[e.t].race === 1 && e.pr === 1) disc(e.x, e.y, T[e.t].role === 'hq' ? 12 : T[e.t].role === 'sup' ? 9 : 7, i => { if (S.rt.map.ht[i] < .5 === S.rt.map.ht[C(e.x, e.y)] < .5 || S.rt.map.rampC[i]) g[i] = e.p + 1; }); }
  function disc(x, y, r, fn) { const X = x | 0, Y = y | 0; for (let b = Math.max(0, Y - r); b <= Math.min(N - 1, Y + r); b++) for (let a = Math.max(0, X - r); a <= Math.min(N - 1, X + r); a++) if ((a - X) ** 2 + (b - Y) ** 2 <= r * r) fn(b * N + a); }
  function vision(S) {
    const { vis, det, exp, map } = S.rt; for (const p of [0, 1]) { vis[p].fill(0); det[p].fill(0); }
    for (const e of S.e) { if (e.p < 0) continue; const d = T[e.t], v = vis[e.p], h = flies(e) || isB(e) ? 2 : map.ht[C(e.x, e.y)] + .35; disc(e.x, e.y, e.pr < 1 ? 4 : d.sight, i => { if (map.ht[i] <= h) v[i] = 1; }); if (d.detect && e.pr === 1) disc(e.x, e.y, d.detect, i => det[e.p][i] = 1); }
    for (const p of [0, 1]) { for (const z of S.zones) if (z.k === 'scan' && z.p === p) disc(z.x, z.y, z.r, i => vis[p][i] = det[p][i] = 1); const v = vis[p], x = exp[p]; for (let i = 0; i < v.length; i++) if (v[i]) x[i] = 1; for (const e of S.e) if (e.p !== p && isB(e) && v[C(e.x, e.y)]) e.seen[p] = 1; }
  }

  // ---------- pathing: one Dijkstra field per goal, shared by everyone going there ----------
  const NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
  function field(S, key, goals) {
    const rt = S.rt, c = rt.fields.get(key); if (c && c.ver === rt.ver) return c.d;
    const d = new Int32Array(N * N).fill(1e9), bk = [[]], { wall } = rt.map, occ = rt.occ;
    for (const g of goals()) if (g >= 0 && g < N * N && !wall[g] && !occ[g]) { d[g] = 0; bk[0].push(g); }
    for (let k = 0; k < bk.length; k++) { const b = bk[k]; if (!b) continue; for (let z = 0; z < b.length; z++) { const i = b[z]; if (d[i] !== k) continue; const x = i % N, y = (i / N) | 0; for (const [dx, dy, w] of NB) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (wall[j] || occ[j]) continue; if (dx && dy && (wall[y * N + X] || occ[y * N + X] || wall[Y * N + x] || occ[Y * N + x])) continue; const v = k + w; if (v < d[j]) { d[j] = v; (bk[v] || (bk[v] = [])).push(j); } } } }
    if (rt.fields.size > 90) rt.fields.clear(); rt.fields.set(key, { ver: rt.ver, d }); return d;
  }
  function freeNear(S, x, y, r = 12) { x = cl(x, 2, N - 3); y = cl(y, 2, N - 3); if (!blocked(S, x, y)) return [x, y]; for (let k = 1; k < r; k++) { let b = null, bd = 1e9; for (let i = -k; i <= k; i++) for (const [a, c] of [[i, -k], [i, k], [-k, i], [k, i]]) { const X = (x | 0) + a + .5, Y = (y | 0) + c + .5; if (!blocked(S, X, Y)) { const q = hyp(X - x, Y - y); if (q < bd) { bd = q; b = [X, Y]; } } } if (b) return b; } return [x, y]; }
  function ring(e) { const s = T[e.t].size || 1, x0 = Math.round(e.x - s / 2) - 1, y0 = Math.round(e.y - s / 2) - 1, o = []; for (let i = 0; i <= s + 1; i++) o.push(C(x0 + i, y0), C(x0 + i, y0 + s + 1), C(x0, y0 + i), C(x0 + s + 1, y0 + i)); return o; }
  function los(S, x, y, X, Y) { const L = hyp(X - x, Y - y), n = Math.ceil(L * 2.5); const nx = -(Y - y) / (L || 1) * .3, ny = (X - x) / (L || 1) * .3; for (let i = 1; i <= n; i++) { const a = x + (X - x) * i / n, b = y + (Y - y) * i / n; if (blocked(S, a + nx, b + ny) || blocked(S, a - nx, b - ny)) return false; } return true; }
  function speed(S, u) { const d = T[u.t]; let v = d.sp; if (u.stim > S.tick) v *= 1.5; if (u.slow > S.tick) v *= .33; if (d.race === 1 && !d.air && S.rt.grow[C(u.x, u.y)] === u.p + 1) v *= 1.25; return v; }
  // Steer toward a point or an entity. Returns true when there.
  function go(S, u, x, y, ent, stop = .25) {
    const d = T[u.t], dist = ent ? gap(u, ent) : hyp(x - u.x, y - u.y); if (dist <= stop) { u.mv = 0; return true; }
    let tx = x, ty = y; u.pd = hyp(x - u.x, y - u.y); // distance left, along the path when there is one
    if (!d.air) {
      const L = hyp(x - u.x, y - u.y), solid = ent && T[ent.t].size && !ent.up;
      if (!(L < 13 && !solid && los(S, u.x, u.y, x, y)) && !(solid && L < 5 + T[ent.t].size && dist < 1)) {
        const F = solid ? field(S, 'e' + ent.id, () => ring(ent)) : field(S, 'c' + C(x, y), () => { const [a, b] = freeNear(S, x, y); return [C(a, b)]; });
        let i = C(u.x, u.y);
        if (F[i] >= 1e9) { let b = -1, bd = 1e9; for (const [dx, dy] of NB) { const j = C(u.x + dx, u.y + dy); if (F[j] < bd) { bd = F[j]; b = j; } } if (b < 0) { const [a, c] = freeNear(S, u.x, u.y); tx = a; ty = c; if (hyp(a - u.x, c - u.y) < .3) { u.mv = 0; return !ent; } } else { tx = b % N + .5; ty = ((b / N) | 0) + .5; } }
        else {
          u.pd = F[i] / 10; if (F[i] === 0 && !solid) { u.mv = 0; return true; }
          let best = i; for (let s = 0; s < 5; s++) { let n = i, bd = F[i]; const cx = i % N, cy = (i / N) | 0; for (const [dx, dy] of NB) { const X = cx + dx, Y = cy + dy, j = Y * N + X; if (F[j] < bd && !(dx && dy && (F[cy * N + X] >= 1e9 || F[Y * N + cx] >= 1e9))) { bd = F[j]; n = j; } } if (n === i) break; i = n; if (s && !los(S, u.x, u.y, i % N + .5, ((i / N) | 0) + .5)) break; best = i; }
          tx = best % N + .5; ty = ((best / N) | 0) + .5;
        }
      }
    }
    const L = hyp(tx - u.x, ty - u.y) || 1, st = Math.min(speed(S, u) * DT, L + .01), vx = (tx - u.x) / L * st, vy = (ty - u.y) / L * st; slide(S, u, vx, vy); u.f = Math.atan2(vx, vy); u.mv = 1; return false;
  }
  function slide(S, u, vx, vy) { const x = cl(u.x + vx, 1, N - 1.01), y = cl(u.y + vy, 1, N - 1.01); if (T[u.t].air || !blocked(S, x, y) || blocked(S, u.x, u.y)) { u.x = x; u.y = y; } else if (!blocked(S, x, u.y)) u.x = x; else if (!blocked(S, u.x, y)) u.y = y; }
  const firm = u => u.dep || u.dig || u.o && u.o.t === 'hold' && !u.mv;
  function separate(S) {
    for (const u of S.e) {
      if (!isU(u) || u.dep || u.dig || mining(u)) continue; const d = T[u.t], hold = firm(u), hx = Math.sin(u.f), hy = Math.cos(u.f); let vx = 0, vy = 0;
      near(S, u.x, u.y, d.r + 1.1, o => {
        if (o === u || !isU(o) || !T[o.t].air !== !d.air || mining(o)) return; const m = d.r + T[o.t].r, dx = u.x - o.x, dy = u.y - o.y, q = dx * dx + dy * dy; if (q >= m * m) return; const L = Math.sqrt(q) || .01, f = firm(o); if (hold && (!f || L > m * .6)) return; // told to hold: nobody shoves you off the spot
        const wt = f && !hold ? 1 : (u.mv && !o.mv && u.p === o.p ? .3 : .5), a = q < .0001 ? u.id : 0; vx += (a ? Math.cos(a) : dx / L) * (m - L) * wt; vy += (a ? Math.sin(a) : dy / L) * (m - L) * wt;
        if (u.mv && !o.mv && hx * dx + hy * dy < 0) { const c = dy * hx - dx * hy; if (!(S.tick - u.sdt < 16)) u.sd = Math.abs(c) < .02 ? (u.id & 1 ? 1 : -1) : Math.sign(c); u.sdt = S.tick; const k = u.sd * Math.min(.09, (m - L) * .8 + .03); vx -= hy * k; vy += hx * k; } // step around, do not push through
      });
      if (vx || vy) { const L = hyp(vx, vy), k = Math.min(L, .16) / L; slide(S, u, vx * k, vy * k); }
    }
  }
  const mining = u => u.o && u.o.t === 'gather';

  // ---------- combat ----------
  function weapon(u) { const d = T[u.t]; if (u.dep) return { d: 38, cd: 2.4, rg: 12, spl: 1.6, pr: 26, air: 0, gnd: 1, bh: 26, min: 2.5 }; if (d.w && u.imp === 1) return u.wi ??= { ...d.w, d: d.w.d * 1.25, rg: d.w.rg + 1 }; return d.w; }
  const canHit = (w, e) => w && (flies(e) ? w.air : w.gnd);
  function acquire(S, u, r) {
    const w = weapon(u); if (!w) return null; let b = null, bs = 1e9;
    near(S, u.x, u.y, r + 2, e => { if (e.p === u.p || e.hp <= 0 || !canHit(w, e) || !visible(S, u.p, e)) return; const g = gap(u, e); if (g > r || (w.min && g < w.min)) return; const armed = T[e.t].w && T[e.t].role !== 'wrk'; const s = g + (isB(e) ? (armed ? 1 : 9) : T[e.t].role === 'wrk' ? 3 : 0) + (e.dig ? 4 : 0) + e.hp / 400; if (s < bs) { bs = s; b = e; } }); return b;
  }
  function hurt(S, e, dmg, from, p) {
    if (e.hp <= 0) return; const d = T[e.t], arm = d.ar + (isU(e) && S.p[e.p] ? S.p[e.p].up.arm : 0); if (e.dig) dmg *= .5; if (e.pr < 1) dmg *= 1.2; dmg = Math.max(.5, dmg - arm); e.hit = S.tick;
    if (e.sh > 0) { const a = Math.min(e.sh, dmg); e.sh -= a; dmg -= a; S.rt.ev.push({ k: 'shield', x: e.x, y: e.y, id: e.id }); } e.hp -= dmg;
    if (e.p >= 0) { const P = S.p[e.p]; P.atk = S.tick; P.ax = e.x; P.ay = e.y; P.ak = isB(e) ? 'base' : d.role === 'wrk' ? 'workers' : 'army'; if (from && hidden(S, from) && !visible(S, e.p, from)) P.hid = { x: from.x, y: from.y, t: S.tick }; }
    if (from && from.hp > 0 && e.p >= 0 && from.p !== e.p && !(S.tick - e.cry < 10) && visible(S, e.p, from)) { e.cry = S.tick; const R = isB(e) ? 10 : 8; near(S, e.x, e.y, R, o => { if (o !== e && o.p === e.p && isU(o) && !o.o && !o.tg && !o.dep && !o.dig && T[o.t].role !== 'wrk' && hyp(o.x - e.x, o.y - e.y) < R && canHit(weapon(o), from)) o.tg = from.id; }); } // idle friends close by join in
    if (from && from.hp > 0 && isU(e) && !e.o && T[e.t].role !== 'wrk' && !e.dep && !e.dig && canHit(weapon(e), from) && !e.tg) { e.tg = from.id; }
    if (e.hp <= 0) { if (p >= 0 && p !== e.p) S.p[p].st.killed++; if (from && from.p !== e.p && isU(from) && isU(e)) { from.k = (from.k || 0) + 1; if (from.k === 4 || from.k === 10) { from.rk = (from.rk || 0) + 1; from.hp += T[from.t].hp * .25; S.rt.ev.push({ k: 'rank', x: from.x, y: from.y, id: from.id }); } } }
  }
  const maxHp = e => T[e.t].hp * (1 + (e.rk || 0) * .15) * (e.imp === 1 ? 1.25 : 1);
  function blast(S, x, y, r, dmg, p, from, air, gnd, skip, ff) { near(S, x, y, r + 2.2, e => { if (e.p === p && !ff || e === skip) return; if (flies(e) ? !air : !gnd) return; const g = Math.max(0, hyp(e.x - x, e.y - y) - rad(e)); if (g <= r) hurt(S, e, dmg * (g > r * .6 ? .6 : 1), from, p); }); }
  function land(S, sh, t) {
    const from = get(S, sh.by); let d = sh.d; if (t) { if (T[t.t].heavy) d += sh.bh; if (t.sh > 0 && T[sh.t].strip) d *= T[sh.t].strip; if (sh.low && !flies(t) && S.rt.map.ht[C(t.x, t.y)] > sh.low - 1 + .5) d *= .7; hurt(S, t, d, from, sh.p); }
    if (sh.spl) blast(S, sh.x, sh.y, sh.spl, d, sh.p, from, sh.air, 1, t);
    if (sh.bn && t) { let b = null, bd = 3.2; near(S, t.x, t.y, 4, e => { if (e.p !== sh.p && e !== t && e.hp > 0) { const q = hyp(e.x - t.x, e.y - t.y); if (q < bd) { bd = q; b = e; } } }); if (b) { S.shots.push({ ...sh, x: t.x, y: t.y, tx: b.x, ty: b.y, to: b.id, d: sh.d * .6, bn: 0 }); } }
    S.rt.ev.push({ k: 'hit', x: sh.x, y: sh.y, r: T[sh.t]?.race, spl: sh.spl, a: t && flies(t), t: sh.t, o: t ? T[t.t].race : -1, d: sh.dep, to: t ? t.id : 0, f: Math.atan2(sh.x - sh.sx, sh.y - sh.sy) });
  }
  function fire(S, u, t) {
    const w = weapon(u), d = T[u.t], P = S.p[u.p]; let cd = w.cd; if (u.stim > S.tick) cd /= 1.5; if (u.rage > S.tick) cd /= 1.4; if (u.slow > S.tick) cd *= 3; u.w = sec(cd); u.f = Math.atan2(t.x - u.x, t.y - u.y); u.at = S.tick;
    const lowH = w.rg > 1.5 && !d.air && !isB(u) ? S.rt.map.ht[C(u.x, u.y)] + 1 : 0;
    const sh = { x: u.x, y: u.y, sx: u.x, sy: u.y, tx: t.x, ty: t.y, to: t.id, by: u.id, p: u.p, t: u.t, d: w.d * (1 + P.up.atk * .12 + (u.rk || 0) * .1), bh: w.bh, spl: w.spl, air: w.air, low: lowH > 1.6 ? 0 : lowH, bn: d.bounce || 0, dep: u.dep ? 1 : 0, v: w.pr };
    if (d.suicide) { u.hp = 0; u.boom = 1; blast(S, u.x, u.y, w.spl, sh.d, u.p, u, 0, 1); S.rt.ev.push({ k: 'boom', x: u.x, y: u.y, big: 0, r: 1 }); return; }
    S.rt.ev.push({ k: 'fire', id: u.id, t: u.t, p: u.p, x: u.x, y: u.y, tx: t.x, ty: t.y, a: flies(t), to: t.id, dep: sh.dep, m: w.rg < 1.5 });
    if (w.pr) S.shots.push(sh); else { sh.x = t.x; sh.y = t.y; land(S, sh, t); }
  }
  function engage(S, u, t, chase) { // true while busy
    const w = weapon(u); if (!t || t.hp <= 0 || !canHit(w, t) || !visible(S, u.p, t)) return false;
    const g = gap(u, t); if (g <= w.rg && !(w.min && g < w.min)) { u.mv = 0; if (u.w <= 0) fire(S, u, t); else u.f = Math.atan2(t.x - u.x, t.y - u.y); return true; }
    if (!chase || u.dep) return false;
    if (w.rg < 3 && g < 4.5 && !T[t.t].size && !T[u.t].air) { // the front rank is full: go round to a free side
      const r = T[u.t].r, dx = t.x - u.x, dy = t.y - u.y, L = hyp(dx, dy) || 1; let s = 0; near(S, u.x, u.y, r + 1.3, o => { if (o === u || o.p !== u.p || !isU(o) || o.mv || T[o.t].air) return; const ax = o.x - u.x, ay = o.y - u.y, q = hyp(ax, ay); if (q < r + T[o.t].r + .25 && (ax * dx + ay * dy) / L > q * .35) s = u.rnd ||= dx * ay - dy * ax > 0 ? -1 : 1; });
      if (s) { const a = Math.atan2(-dy, -dx) + s * .55, R = Math.max(L, r + T[t.t].r + r), X = t.x + Math.cos(a) * R, Y = t.y + Math.sin(a) * R; if (!blocked(S, X, Y)) { go(S, u, X, Y, null, .05); return true; } } else u.rnd = 0;
    }
    go(S, u, t.x, t.y, t, Math.max(.05, w.rg - .15)); return true;
  }

  // ---------- orders ----------
  function next(S, u) { u.o = u.q.shift() || null; u.tg = 0; u.stk = 0; u.mv = 0; if (!u.o) { u.hx = u.x; u.hy = u.y; } }
  function nearestRes(S, u, kind, x = u.x, y = u.y, max = 14) {
    let b = null, bs = 1e9; const load = {}; for (const e of S.e) if (e.o && e.o.t === 'gather' && e.o.id && e !== u) load[e.o.id] = (load[e.o.id] || 0) + 1;
    for (const e of S.e) { const ok = kind === 'g' ? isB(e) && e.p === u.p && T[e.t].role === 'ref' && e.pr === 1 && e.amt > 0 && (load[e.id] || 0) < 3 : (e.t === 'min' || e.t === 'rich') && e.amt > 0; if (!ok) continue; const s = hyp(e.x - x, e.y - y); if (s > max) continue; const v = s + (kind === 'g' ? 0 : Math.max(0, (load[e.id] || 0) - (e.t === 'rich' ? 2 : 0)) * 5); if (v < bs) { bs = v; b = e; } } return b;
  }
  const nearestHq = (S, u) => { let b = null, bd = 1e9; for (const e of S.e) if (e.p === u.p && e.pr === 1 && !e.up && T[e.t].role === 'hq') { const g = hyp(e.x - u.x, e.y - u.y); if (g < bd) { bd = g; b = e; } } return b; };
  // nothing left here: try the fields beside our other headquarters, never wander across the map
  function homeRes(S, u) { let b = null, bd = 1e9; for (const h of S.e) if (h.p === u.p && h.pr === 1 && !h.up && T[h.t].role === 'hq') { const r = nearestRes(S, u, 'm', h.x, h.y, 13); if (r) { const q = hyp(h.x - u.x, h.y - u.y); if (q < bd) { bd = q; b = r; } } } return b; }
  function gather(S, u) {
    const o = u.o; let r = get(S, o.id);
    if (u.car) { const h = nearestHq(S, u); if (!h) { u.mv = 0; return; } if (go(S, u, h.x, h.y, h, .18)) { const P = S.p[u.p], k = P.ai && P.ai.diff === 'brutal' ? 1.35 : 1, v = Math.round(u.car.n * k); P[u.car.k] += v; P.st.mined += v; u.car = null; if (u.q.length) return next(S, u); } return; }
    if (!r || !(r.amt > 0) || (isB(r) && r.pr < 1)) { r = nearestRes(S, u, o.k || 'm', o.x ?? u.x, o.y ?? u.y) || nearestRes(S, u, 'm', u.x, u.y, 14) || homeRes(S, u); if (!r) return next(S, u); o.id = r.id; o.w = 0; }
    o.x = r.x; o.y = r.y; o.k = isB(r) ? 'g' : 'm';
    if (!go(S, u, r.x, r.y, r, .25)) return; u.f = Math.atan2(r.x - u.x, r.y - u.y);
    if (o.w) { r.busy = S.tick + 1; r.bu = u.id; if (S.tick >= o.w) { const n = Math.min(r.amt, r.t === 'rich' ? 9 : o.k === 'g' ? r.imp === 1 ? 5 : 4 : 5); r.amt -= n; u.car = { k: o.k, n }; o.w = 0; r.busy = 0; if (r.amt <= 0 && isR(r)) { r.hp = 0; } } return; }
    if (r.busy >= S.tick && r.bu !== u.id) { if (o.k === 'm' && r.t !== 'rich' && S.tick % 10 === u.id % 10) { const alt = nearestRes(S, u, 'm', r.x, r.y, 10); if (alt && !(alt.busy >= S.tick)) o.id = alt.id; } return; }
    o.w = S.tick + sec(o.k === 'g' ? 1.3 : 1.9); r.busy = S.tick + 1; r.bu = u.id;
  }
  function placeErr(S, p, t, cx, cy, ig) { // cx, cy = top-left cell
    const d = T[t], s = d.size, x = cx + s / 2, y = cy + s / 2; if (cx < 2 || cy < 2 || cx + s > N - 2 || cy + s > N - 2) return 'Out of bounds';
    if (d.role === 'ref') { const g = S.e.find(e => e.t === 'gas' && Math.abs(e.x - x) < .6 && Math.abs(e.y - y) < .6); return !g ? 'Must sit on a gas vent' : S.e.some(e => isB(e) && T[e.t].role === 'ref' && hyp(e.x - g.x, e.y - g.y) < 1) ? 'Vent already in use' : null; }
    const h0 = S.rt.map.ht[C(cx, cy)];
    for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const i = C(cx + a, cy + b); if (S.rt.map.wall[i] || S.rt.occ[i]) return 'Blocked'; if (S.rt.map.rampC[i] || Math.abs(S.rt.map.ht[i] - h0) > .1) return 'Needs flat ground'; if (S.fog && !S.rt.exp[p][i]) return 'Unexplored'; }
    if (d.role === 'hq') { if (S.e.some(e => isR(e) && e.t !== 'rich' && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) < 4.4)) return 'Too close to resources'; }
    else if (d.race === 1) { let ok = 1; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) if (S.rt.grow[C(cx + a, cy + b)] !== p + 1) ok = 0; if (!ok) return 'Must be on your growth'; }
    else if (d.race === 2 && d.role !== 'sup' && !S.e.some(e => e.p === p && e.pr === 1 && T[e.t].role === 'sup' && hyp(e.x - x, e.y - y) <= 7)) return 'Needs an Obelisk within 7 cells';
    let bad = false; near(S, x, y, s + 1, e => { if (isU(e) && !T[e.t].air && e.id !== ig && e.p !== p && Math.abs(e.x - x) < s / 2 + .3 && Math.abs(e.y - y) < s / 2 + .3) bad = true; }); return bad ? 'Units in the way' : null;
  }
  // which cells of a w by w patch could carry building t: the placement grid. Same rules as placeErr, cell by cell
  function placeCells(S, p, t, cx, cy, w, h0) {
    const d = T[t], out = new Uint8Array(w * w), ob = d.race === 2 && d.role !== 'sup' && d.role !== 'hq' ? S.e.filter(e => e.p === p && e.pr === 1 && T[e.t].role === 'sup') : null, rs = d.role === 'hq' ? S.e.filter(e => isR(e) && e.t !== 'rich') : null;
    for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) { const X = cx + a, Y = cy + b, i = C(X, Y); if (X < 2 || Y < 2 || X >= N - 2 || Y >= N - 2 || S.rt.map.wall[i] || S.rt.occ[i] || S.rt.map.rampC[i] || Math.abs(S.rt.map.ht[i] - h0) > .1 || S.fog && !S.rt.exp[p][i]) continue; if (d.race === 1 && d.role !== 'hq' && S.rt.grow[i] !== p + 1) continue; if (ob && !ob.some(e => hyp(e.x - X - .5, e.y - Y - .5) <= 7 + d.size / 2)) continue; if (rs && rs.some(e => Math.max(Math.abs(e.x - X - .5), Math.abs(e.y - Y - .5)) < 2.9)) continue; out[b * w + a] = 1; }
    return out;
  }
  const plans = (S, p) => { const L = []; for (const u of S.e) if (u.p === p && isU(u) && T[u.t].role === 'wrk') for (const o of [u.o, ...(u.q || [])]) if (o && o.t === 'build') L.push({ u, b: o.b, cx: o.cx, cy: o.cy }); return L; };
  const note = (S, p, m, x, y) => S.rt.ev.push({ k: 'note', p, m, x, y });
  function buildOrder(S, u) {
    const o = u.o, d = T[o.b], P = S.p[u.p], x = o.cx + d.size / 2, y = o.cy + d.size / 2, b = { t: o.b, x, y };
    if (!go(S, u, x, y, d.role === 'ref' ? S.e.find(e => e.t === 'gas' && hyp(e.x - x, e.y - y) < 1) || null : null, d.role === 'ref' ? .5 : d.size / 2 + .8) && gap(u, b) > .6) return;
    const err = placeErr(S, u.p, o.b, o.cx, o.cy, u.id); if (err) { note(S, u.p, err, x, y); return next(S, u); }
    if (P.m < d.m || P.g < d.g) { note(S, u.p, P.m < d.m ? 'Not enough shards' : 'Not enough gas', x, y); return next(S, u); }
    P.m -= d.m; P.g -= d.g; const e = add(S, o.b, u.p, x, y); if (d.role === 'ref') { const g = S.e.find(q => q.t === 'gas' && hyp(q.x - x, q.y - y) < 1); e.amt = g.amt; e.gas = g.id; } P.st.made++;
    shove(S, x, y, d.size); S.rt.ev.push({ k: 'place', x, y, p: u.p, t: o.b });
    if (d.race === 0) u.o = { t: 'fix', id: e.id }; else if (d.race === 1) { u.hp = 0; u.gone = 1; } else { next(S, u); if (!u.o) u.o = { t: 'gather' }; }
  }
  function fix(S, u) {
    const b = get(S, u.o.id); if (!b || b.hp <= 0 || (b.pr === 1 && b.hp >= maxHp(b))) { next(S, u); if (!u.o) u.o = { t: 'gather', k: b && b.pr === 1 && T[b.t].role === 'ref' ? 'g' : 'm', id: b && T[b.t].role === 'ref' ? b.id : 0 }; return; }
    if (b.pr < 1 ? gap(u, b) > 1.1 && !go(S, u, b.x, b.y, b, .3) : !go(S, u, b.x, b.y, b, .3)) return; u.f = Math.atan2(b.x - u.x, b.y - u.y); u.mv = 0;
    if (b.pr < 1 && (S.tick + u.id * 7) % 64 < 24) { // work around the site: walk a little way along the wall, then weld
      const h = T[b.t].size / 2 + .5, a = u.id * 1.7 + ((S.tick + u.id * 7) / 64 | 0) * .85, k = h / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), X = b.x + Math.cos(a) * k - u.x, Y = b.y + Math.sin(a) * k - u.y, L = hyp(X, Y), st = Math.min(L, T[u.t].sp * .7 * DT), x0 = u.x, y0 = u.y;
      if (L > .2) { slide(S, u, X / L * st, Y / L * st); if (hyp(u.x - x0, u.y - y0) > .01) { u.f = Math.atan2(u.x - x0, u.y - y0); u.mv = 1; } }
    } if (S.tick % 8 === 0 && !u.mv) S.rt.ev.push({ k: 'weld', x: u.x + Math.sin(u.f) * .5, y: u.y + Math.cos(u.f) * .5 });
    if (b.pr < 1) { if (b.bt !== S.tick) { b.bt = S.tick; prog(S, b); } } else b.hp = Math.min(maxHp(b), b.hp + 12 * DT);
  }
  function prog(S, b) { const d = T[b.t], k = DT / d.t; b.pr += k; b.hp = Math.min(d.hp, b.hp + d.hp * .9 * k); b.sh = Math.min(d.sh, b.sh + d.sh * k); if (b.pr >= 1) { b.pr = 1; S.rt.ev.push({ k: 'done', p: b.p, t: b.t, x: b.x, y: b.y }); counts(S); if (d.race === 1) growth(S); } }
  function unit(S, u) {
    const d = T[u.t]; if (u.w > 0) u.w--; if (d.en) { u.en = Math.min(d.en, u.en + (u.clk ? -3 : D.ENR) * DT); if (u.clk && u.en <= 0) { u.en = 0; u.clk = 0; S.rt.ev.push({ k: 'cloak', x: u.x, y: u.y, id: u.id, p: u.p }); } } if (u.life && S.tick >= u.life) { u.hp = 0; return; }
    if (d.sh && S.tick - (u.hit || -999) > sec(7) && u.sh < d.sh) u.sh = Math.min(d.sh, u.sh + 9 * DT);
    if (d.race === 1 && u.hp < maxHp(u)) u.hp = Math.min(maxHp(u), u.hp + (u.dig ? 9 : S.rt.grow[C(u.x, u.y)] === u.p + 1 ? 2 : .7) * DT);
    if (u.dig) { u.mv = 0; return; } if (u.trans > S.tick) { u.mv = 0; return; }
    const w = weapon(u), o = u.o, scan = (S.tick + u.id) % 6 === 0;
    const reachR = w ? Math.max(w.rg, u.dep ? 12 : d.sight - .5) : 0;
    if (!o) {
      if (!w || d.role === 'wrk') { u.mv = 0; return; } let t = u.tg && get(S, u.tg); if (t && (t.hp <= 0 || !visible(S, u.p, t))) { t = null; u.tg = 0; } if (scan) { const a = acquire(S, u, reachR); if (a && (!t || gap(u, a) < gap(u, t))) { t = a; u.tg = a.id; } }
      if (t && hyp(u.x - u.hx, u.y - u.hy) < 13 && engage(S, u, t, true)) return; u.tg = 0; if (!u.dep && hyp(u.x - u.hx, u.y - u.hy) > 1.6 && !(u.rest > 60)) { u.rest = (u.rest || 0) + 1; go(S, u, u.hx, u.hy, null, 1.2); } else { u.mv = 0; if (u.rest) { u.rest = 0; u.hx = u.x; u.hy = u.y; } } return;
    }
    switch (o.t) {
      case 'gather': return gather(S, u); case 'build': return buildOrder(S, u); case 'fix': return fix(S, u);
      case 'hold': { u.mv = 0; let t = u.tg && get(S, u.tg); if (scan || !t) { t = acquire(S, u, w ? w.rg : 0); u.tg = t ? t.id : 0; } if (t) engage(S, u, t, false); return; }
      case 'attack': { const t = get(S, o.id); if (u.dep) { if (!engage(S, u, t, false)) next(S, u); return; } if (!t || t.hp <= 0 || !canHit(w, t)) return next(S, u); if (!visible(S, u.p, t)) { if (go(S, u, o.x ?? t.x, o.y ?? t.y, isB(t) ? t : null, 1)) next(S, u); return; } o.x = t.x; o.y = t.y; /* where it was last seen */ engage(S, u, t, true); return; }
      case 'follow': { const t = get(S, o.id); if (!t || t.hp <= 0) return next(S, u); go(S, u, t.x, t.y, t, .8); return; }
      case 'cast': { const a = d.ab, L = hyp(o.x - u.x, o.y - u.y); if (L > a.rg && a.id !== 'blink') { go(S, u, o.x, o.y, null, a.rg - .2); return; } cast(S, u, o.x, o.y); return next(S, u); }
      case 'amove': case 'patrol': if (w) { let t = u.tg && get(S, u.tg); if (t && (t.hp <= 0 || !visible(S, u.p, t) || gap(u, t) > reachR + 2)) { t = null; u.tg = 0; } if (scan || !t && S.tick % 3 === u.id % 3) { const a = acquire(S, u, reachR); if (a && (!t || isB(t) || gap(u, t) > w.rg)) { t = a; u.tg = a.id; } } if (t && engage(S, u, t, true)) return; } // falls through
      case 'move': {
        if (u.dep) { if (o.t === 'move') { toggleDep(S, u); } else u.mv = 0; return; }
        const turn = () => { if (o.t !== 'patrol') return next(S, u); [o.x, o.y, o.X, o.Y] = [o.X, o.Y, o.x, o.y]; o.best = 1e9; u.stk = 0; if (u.q.length) next(S, u); }; if (go(S, u, o.x, o.y, null, .3)) return turn();
        if (S.tick % 10 === 0) { const L = u.pd; if (L > (o.best ?? 1e9) - .15) u.stk = (u.stk || 0) + 1; else { u.stk = 0; o.best = L; } if (u.stk > (L < 3.5 ? 2 : L < 7 ? 8 : 60)) turn(); }
      }
    }
  }
  function toggleDep(S, u) { u.dep = !u.dep; u.trans = S.tick + sec(1.6); u.mv = 0; u.tg = 0; S.rt.ev.push({ k: 'deploy', x: u.x, y: u.y }); }
  function cast(S, u, x, y) {
    const a = T[u.t].ab; if (!a || (u.ac || 0) > S.tick || a.cost && !u.clk && u.en < a.cost) return false; const t = S.tick; if (a.cost && !u.clk) u.en -= a.cost;
    if (a.id === 'stim') { if (u.hp <= 15) return false; u.hp -= 10; u.stim = t + sec(8); }
    if (a.id === 'siege') toggleDep(S, u); if (a.id === 'cloak') { u.clk = u.clk ? 0 : 1; S.rt.ev.push({ k: 'cloak', x: u.x, y: u.y, id: u.id, p: u.p }); }
    if (a.id === 'veil') near(S, u.x, u.y, 5, e => { if (e.p === u.p && isU(e) && !T[e.t].air && hyp(e.x - u.x, e.y - u.y) < 5) e.veil = t + sec(9); });
    if (a.id === 'pop') { u.hp = 0; u.boom = 1; blast(S, u.x, u.y, 2, T[u.t].w.d * (1 + S.p[u.p].up.atk * .12), u.p, u, 0, 1); S.rt.ev.push({ k: 'boom', x: u.x, y: u.y, r: 1 }); }
    if (a.id === 'dig') { u.dig = !u.dig; u.mv = 0; }
    if (a.id === 'roar') near(S, u.x, u.y, 7, e => { if (e.p === u.p && isU(e) && hyp(e.x - u.x, e.y - u.y) < 7) e.rage = t + sec(6); });
    if (a.id === 'blink') { const L = hyp(x - u.x, y - u.y), k = Math.min(1, a.rg / (L || 1)); let X = u.x + (x - u.x) * k, Y = u.y + (y - u.y) * k;[X, Y] = freeNear(S, X, Y, 4); for (let q = 9; q >= 0 && blocked(S, X, Y); q--)[X, Y] = freeNear(S, u.x + (x - u.x) * k * q / 10, u.y + (y - u.y) * k * q / 10, 3); if (blocked(S, X, Y)) return false; if (S.fog && !S.rt.exp[u.p][C(X, Y)]) return false; S.rt.ev.push({ k: 'blink', x: u.x, y: u.y }); u.x = u.px = u.hx = X; u.y = u.py = u.hy = Y; }
    if (a.id === 'storm') S.zones.push({ k: 'storm', x, y, r: 2.6, p: u.p, by: u.id, end: t + sec(4) }); if (a.id === 'barrage') S.zones.push({ k: 'barrage', x, y, r: 2.3, p: u.p, by: u.id, end: t + sec(.9) });
    u.ac = t + sec(a.cd); S.rt.ev.push({ k: 'cast', a: a.id, x: u.x, y: u.y, id: u.id, p: u.p }); return true;
  }
  // a built-up building works 30% faster. Units hatched from larvae look to the building that unlocks them
  const pace = (S, b, t) => (t && t.req && T[b.t].larva ? S.e.some(e => e.p === b.p && e.t === t.req && e.imp === 1) : b.imp === 1) ? 1.3 : 1;
  function building(S, b) {
    const d = T[b.t], P = S.p[b.p]; if (b.pr < 1) { if (d.race !== 0) prog(S, b); return; }
    if (d.en) b.en = Math.min(d.en, b.en + .7 * DT); if (d.larva && b.lv < d.larva && (b.lt += DT * (b.imp === 1 ? 1.3 : 1)) >= D.LARVA) { b.lv++; b.lt = 0; }
    if (d.race === 0 && b.hp < d.hp / 3 && S.tick % 20 === 0) b.hp -= 1.5; // burning wrecks fall apart unless repaired
    if (b.up) return flight(S, b);
    if (b.w > 0) b.w--; if (d.sh && S.tick - (b.hit || -999) > sec(8) && b.sh < d.sh) b.sh = Math.min(d.sh, b.sh + 12 * DT); if (d.race === 1 && b.hp < maxHp(b)) b.hp = Math.min(maxHp(b), b.hp + 2 * DT);
    if (b.imp > 0 && b.imp < 1 && (b.imp += DT / D.imp[d.role].t) >= 1) { b.imp = 1; b.hp += d.hp * .25; counts(S); S.rt.ev.push({ k: 'done', imp: 1, p: b.p, t: b.t, x: b.x, y: b.y }); }
    if (d.w) { const rg = weapon(b).rg; let t = b.tg && get(S, b.tg); if (!t || t.hp <= 0 || gap2(b, t) > rg || !visible(S, b.p, t)) { t = null; if ((S.tick + b.id) % 5 === 0) { let bd = rg; near(S, b.x, b.y, rg + 2, e => { if (e.p !== b.p && e.hp > 0 && visible(S, b.p, e)) { const g = gap2(b, e); if (g < bd) { bd = g; t = e; } } }); } b.tg = t ? t.id : 0; } if (t && b.w <= 0) fire(S, b, t); }
    for (let k = 0; k < Math.min(d.par || 1, b.q.length); k++) {
      const q = b.q[k], t = T[q.u]; if (!q.go) { if (t) { if (P.used + t.sup * t.n > P.cap) { if (S.tick % 100 === 0) note(S, b.p, 'Supply blocked', b.x, b.y); continue; } P.used += t.sup * t.n; } q.go = 1; } q.t += DT * pace(S, b, t); if (q.t < q.T) continue; b.q.splice(k--, 1);
      if (q.up) { P.up[q.up]++; S.rt.ev.push({ k: 'upg', p: b.p, u: q.up, n: P.up[q.up] }); continue; }
      for (let i = 0; i < t.n; i++) { const r = b.rl, a = r ? Math.atan2(r.y - b.y, r.x - b.x) : Math.PI / 2; const [x, y] = t.air ? [b.x, b.y] : freeNear(S, b.x + Math.cos(a) * (d.size / 2 + .6) + i * .3, b.y + Math.sin(a) * (d.size / 2 + .6)); const u = add(S, q.u, b.p, x, y); u.f = Math.PI / 2 - a; P.st.made++; if (r) { const e = get(S, r.id); if (e && t.role === 'wrk' && (isR(e) || T[e.t].role === 'ref')) u.o = { t: 'gather', id: e.id, k: isR(e) ? 'm' : 'g' }; else u.o = { t: t.role === 'wrk' ? 'move' : 'amove', x: r.x, y: r.y }; } else if (t.role === 'wrk') u.o = { t: 'gather' }; } S.rt.ev.push({ k: 'born', p: b.p, t: q.u, x: b.x, y: b.y });
    }
  }
  const LIFT = ['hq', 't1', 't2', 't3'], canImp = b => isB(b) && b.pr === 1 && !b.up && !b.imp, canLift = b => T[b.t].race === 0 && LIFT.includes(T[b.t].role) && b.pr === 1;
  function flight(S, b) { // a lifted Vanguard building drifts to b.to, and sets down there if b.to.cx is set
    const o = b.to; if (!o) return; const L = hyp(o.x - b.x, o.y - b.y), v = 1.5 * DT; if (L > v) { b.x += (o.x - b.x) / L * v; b.y += (o.y - b.y) / L * v; return; } b.x = o.x; b.y = o.y; b.to = null; if (o.cx === undefined) return;
    const er = placeErr(S, b.p, b.t, o.cx, o.cy); if (er) return note(S, b.p, er, b.x, b.y); b.up = 0; occupy(S, b, 1); shove(S, b.x, b.y, T[b.t].size); S.rt.ev.push({ k: 'land', x: b.x, y: b.y, p: b.p });
  }
  function shove(S, x, y, s) { near(S, x, y, s, q => { if (isU(q) && !T[q.t].air && blocked(S, q.x, q.y)) { const [a, c] = freeNear(S, q.x, q.y); q.x = a; q.y = c; } }); }
  const gap2 = (b, e) => hyp(e.x - b.x, e.y - b.y) - rad(e) - .8;

  // ---------- step ----------
  function step(S) {
    if (S.over) { S.tick++; return; } S.tick++; const rt = S.rt; rehash(S); if (S.tick % 5 === 0) counts(S);
    for (const e of S.e) { e.px = e.x; e.py = e.y; }
    const n = S.e.length; for (let i = 0; i < n; i++) { const e = S.e[i]; if (e.hp <= 0) continue; const k = T[e.t].kind; if (k === 'u') unit(S, e); else if (k === 'b') building(S, e); }
    separate(S);
    if (S.shots.length) S.shots = S.shots.filter(s => { const t = get(S, s.to); if (t) { s.tx = t.x; s.ty = t.y; } const L = hyp(s.tx - s.x, s.ty - s.y), v = s.v * DT; if (L <= v + .2) { s.x = s.tx; s.y = s.ty; land(S, s, t); return false; } s.x += (s.tx - s.x) / L * v; s.y += (s.ty - s.y) / L * v; return true; });
    if (S.zones.length) S.zones = S.zones.filter(z => {
      if (z.k === 'storm' && S.tick % 10 === 0) blast(S, z.x, z.y, z.r, 10, z.p, get(S, z.by), 1, 1, null, true); if (z.k === 'still') near(S, z.x, z.y, z.r + 1, e => { if (e.p !== z.p && hyp(e.x - z.x, e.y - z.y) < z.r) e.slow = S.tick + 4; });
      if (S.tick < z.end) return true; if (z.k === 'barrage') { blast(S, z.x, z.y, z.r, 65, z.p, get(S, z.by), 1, 1); rt.ev.push({ k: 'boom', x: z.x, y: z.y, big: 1 }); }
      if (z.k === 'lance') { blast(S, z.x, z.y, z.r, 170, z.p, null, 1, 1); rt.ev.push({ k: 'lance', x: z.x, y: z.y }); }
      if (z.k === 'fall') { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) { const x = Math.floor(z.x + a * 1.2) + .5, y = Math.floor(z.y + b * 1.2) + .5; if (!blocked(S, x, y)) { add(S, 'rich', -1, x, y, { amt: 270 }); near(S, x, y, 1, q => { if (isU(q) && !T[q.t].air && blocked(S, q.x, q.y))[q.x, q.y] = freeNear(S, q.x, q.y); }); } } rt.ev.push({ k: 'impact', x: z.x, y: z.y }); } return false; });
    if (S.tick === sec(S.nextFall)) { const f = D.maps[S.map].fall, k = Math.floor(rnd(S) * f.length), [x, y] = f[k], pts = hyp(x - N / 2, y - N / 2) < 3 ? [[x, y]] : [[x, y], [N - x, N - y]]; pts.forEach(([a, b]) => { const [c, d] = freeNear(S, a, b); S.zones.push({ k: 'fall', x: c, y: d, r: 2.5, p: -1, end: S.tick + sec(8) }); }); S.nextFall += 135; rt.ev.push({ k: 'fallwarn', x: pts[0][0], y: pts[0][1] }); }
    let died = 0; for (const e of S.e) if (e.hp <= 0) { died = 1; if (e.gone) { rt.by.delete(e.id); continue; } rt.by.delete(e.id); if (!isU(e)) { if (!e.up) occupy(S, e, 0); if (e.gas) { const g = get(S, e.gas); if (g) { g.amt = e.amt; occupy(S, g, 1); } } } if (e.p >= 0) { if (!e.life) S.p[e.p].st.lost++; if (!e.boom) rt.ev.push({ k: 'die', id: e.id, t: e.t, p: e.p, x: e.x, y: e.y, b: isB(e), f: e.f }); } }
    if (died) { S.e = S.e.filter(e => e.hp > 0); growth(S); for (const p of [0, 1]) if (!S.e.some(e => e.p === p && isB(e))) S.over = { win: foe(p), t: S.tick }; }
    if (S.tick % 5 === 0) vision(S);
  }

  // ---------- commands: the only way players and AI touch the state ----------
  function err(S, p, t) { const d = T[t], P = S.p[p]; if (d.req && !has(S, p, d.req)) return 'Needs ' + T[d.req].name; if (d.kind === 'u' && !has(S, p, d.from)) return 'Needs ' + T[d.from].name; if (P.m < d.m) return 'Not enough shards'; if (P.g < d.g) return 'Not enough gas'; return null; }
  function cmd(S, p, c) {
    if (S.over) return null; const P = S.p[p], us = (c.ids || []).map(i => get(S, i)).filter(e => e && e.p === p && e.hp > 0), units = us.filter(isU);
    const give = (u, o) => { if (u.dig) u.dig = false; if (c.q && u.o && u.o.t !== 'gather') u.q.push(o); else { u.o = o; u.q = []; u.tg = 0; u.stk = 0; } };
    const spread = (list, x, y, fn) => { const g = list.filter(u => !T[u.t].air), a = list.filter(u => T[u.t].air); for (const L of [g, a]) { if (!L.length) continue; const cx = L.reduce((s, u) => s + u.x, 0) / L.length, cy = L.reduce((s, u) => s + u.y, 0) / L.length, ang = Math.atan2(y - cy, x - cx), wd = Math.max(1, Math.ceil(Math.sqrt(L.length * 1.6))), sp = Math.max(...L.map(u => T[u.t].r)) * 2.15; L.sort((A, B) => (T[A.t].w ? T[A.t].w.rg : 9) - (T[B.t].w ? T[B.t].w.rg : 9)); L.forEach((u, i) => { const r = Math.floor(i / wd), k = i % wd, n = Math.min(wd, L.length - r * wd), ox = -r * sp, oy = (k - (n - 1) / 2) * sp; let X = x + Math.cos(ang) * ox - Math.sin(ang) * oy, Y = y + Math.sin(ang) * ox + Math.cos(ang) * oy; if (L === g && (blocked(S, X, Y) || L.length > 1 && !los(S, x, y, X, Y))) { X = x; Y = y; } fn(u, cl(X, 1.5, N - 1.5), cl(Y, 1.5, N - 1.5)); }); } };
    switch (c.c) {
      case 'move': spread(units, c.x, c.y, (u, x, y) => give(u, { t: 'move', x, y })); break;
      case 'amove': if (units.length && units.every(u => u.dep)) return 'Pack up first'; spread(units, c.x, c.y, (u, x, y) => { if (u.dep) return; give(u, { t: 'amove', x, y }); }); break;
      case 'patrol': if (units.length && units.every(u => u.dep)) return 'Pack up first'; spread(units, c.x, c.y, (u, x, y) => { if (!u.dep) give(u, { t: 'patrol', x, y, X: u.x, Y: u.y }); }); break;
      case 'lift': { const L = us.filter(b => isB(b) && canLift(b) && !b.up); if (!L.length) return null; if (L.some(b => b.q.length || b.imp < 1)) return 'Finish or cancel the work first'; L.forEach(b => { occupy(S, b, 0); b.up = 1; b.to = null; b.rl = null; S.rt.ev.push({ k: 'lift', x: b.x, y: b.y, p }); }); return null; }
      case 'land': { const b = us.find(q => q.up); if (!b) return null; const e = placeErr(S, p, b.t, c.cx, c.cy); if (e) return e; const s = T[b.t].size / 2; b.to = { x: c.cx + s, y: c.cy + s, cx: c.cx, cy: c.cy }; return null; }
      case 'sweep': { const b = us.filter(q => T[q.t].role === 'hq' && q.pr === 1).sort((a, q) => q.en - a.en)[0]; if (!b || b.en < D.SWEEP) return 'Not enough energy'; b.en -= D.SWEEP; S.zones.push({ k: 'scan', x: c.x, y: c.y, r: 7, p, end: S.tick + sec(9) }); S.rt.ev.push({ k: 'scan', x: c.x, y: c.y, p }); return null; }
      case 'stop': units.forEach(u => { u.q = []; next(S, u); }); break;
      case 'hold': units.forEach(u => { u.q = []; u.tg = 0; u.o = { t: 'hold' }; }); break;
      case 'attack': { const t = get(S, c.id); if (!t) break; units.forEach(u => give(u, u.dep || canHit(weapon(u), t) ? { t: 'attack', id: c.id, x: t.x, y: t.y } : { t: 'amove', x: t.x, y: t.y })); break; } // those who cannot hit it still come along
      case 'gather': { const r = get(S, c.id); units.forEach(u => { if (T[u.t].role === 'wrk') give(u, { t: 'gather', id: c.id, k: r && isB(r) ? 'g' : 'm' }); else give(u, { t: 'move', x: c.x, y: c.y }); }); break; }
      case 'smart': {
        const t = get(S, c.id), bs = us.filter(isB); if (bs.length && !units.length) { if (bs.every(b => b.up)) { bs.forEach((b, i) => b.to = { x: cl(c.x + i * 4, 3, N - 3), y: cl(c.y, 3, N - 3) }); return 'move'; } bs.forEach(b => b.rl = { x: c.x, y: c.y, id: c.id || 0 }); return 'rally'; }
        if (t && t.p === foe(p)) { cmd(S, p, { ...c, c: 'attack' }); return 'attack'; }
        if (t && (isR(t) && t.t !== 'gas' || t.p === p && isB(t) && T[t.t].role === 'ref' && t.pr === 1) && units.some(u => T[u.t].role === 'wrk')) { cmd(S, p, { ...c, c: 'gather' }); return 'gather'; }
        if (t && t.p === p && isB(t) && (t.pr < 1 || t.hp < maxHp(t)) && T[t.t].race === 0) { const w = units.filter(u => T[u.t].role === 'wrk'); if (w.length) { w.forEach(u => give(u, { t: 'fix', id: t.id })); return 'fix'; } }
        if (t && t.p === p && isB(t) && T[t.t].role === 'hq') { const w = units.filter(u => u.car); if (w.length) { w.forEach(u => give(u, { t: 'gather', k: u.car.k })); return 'gather'; } }
        if (t && t.p === p && isU(t) && !c.ids.includes(t.id)) { units.forEach(u => give(u, { t: 'follow', id: t.id })); return 'move'; }
        cmd(S, p, { ...c, c: 'move' }); return 'move';
      }
      case 'build': { const e = err(S, p, c.b) || placeErr(S, p, c.b, c.cx, c.cy); if (e) return e; const d = T[c.b]; if (plans(S, p).some(q => !(units.includes(q.u) && !c.q) && c.cx < q.cx + T[q.b].size && q.cx < c.cx + d.size && c.cy < q.cy + T[q.b].size && q.cy < c.cy + d.size)) return 'Already planned there'; const x = c.cx + d.size / 2, y = c.cy + d.size / 2; const w = units.filter(u => T[u.t].role === 'wrk').sort((a, b) => (a.o && a.o.t === 'build' ? 99 : 0) + hyp(a.x - x, a.y - y) - (b.o && b.o.t === 'build' ? 99 : 0) - hyp(b.x - x, b.y - y))[0]; if (!w) return 'No worker'; give(w, { t: 'build', b: c.b, cx: c.cx, cy: c.cy }); return null; }
      case 'train': { const d = T[c.u], e = err(S, p, c.u); if (e) return e; if (P.used + d.sup * d.n > P.cap) return P.cap >= D.CAP ? 'Army at maximum size' : 'Build more supply'; const fr = us.filter(q => q.t === d.from), b = fr.filter(canTrain).sort((a, b) => (b.lv || 0) - (a.lv || 0) || a.q.length - b.q.length)[0]; if (!b) return fr[0] && fr[0].up ? 'Land it first' : T[d.from].larva ? 'No larvae left' : 'Queue is full'; if (b.lv) b.lv--; P.m -= d.m; P.g -= d.g; b.q.push({ u: c.u, t: 0, T: d.t }); return null; }
      case 'upgrade': { const b = us.find(q => T[q.t].role === 'lab' && q.pr === 1), l = P.up[c.u]; if (!b || l >= 3) return 'Complete'; if (S.e.some(q => q.p === p && q.q && q.q.some(z => z.up === c.u))) return 'Already in progress'; const k = D.up[l]; if (P.m < k.m) return 'Not enough shards'; if (P.g < k.g) return 'Not enough gas'; if (b.q.length > 4) return 'Queue is full'; P.m -= k.m; P.g -= k.g; b.q.push({ up: c.u, t: 0, T: k.t }); return null; }
      case 'improve': { const L = us.filter(canImp), b = L[0]; if (!b) return 'Already built up'; const k = D.imp[T[b.t].role]; if (P.m < k.m) return 'Not enough shards'; if (P.g < k.g) return 'Not enough gas'; P.m -= k.m; P.g -= k.g; b.imp = 1e-6; return null; }
      case 'cancel': { const b = us[0]; if (!b) return; if (b.imp > 0 && b.imp < 1 && b.pr === 1 && !b.q.length) { const k = D.imp[T[b.t].role]; P.m += k.m; P.g += k.g; b.imp = 0; return null; } if (b.pr < 1) { const d = T[b.t]; P.m += Math.round(d.m * .75); P.g += Math.round(d.g * .75); b.hp = 0; return null; } const q = b.q[c.i ?? b.q.length - 1]; if (!q) return; const d = q.up ? D.up[P.up[q.up]] : T[q.u]; if (T[b.t].larva) b.lv = Math.min(3, b.lv + 1); P.m += d.m; P.g += d.g; b.q.splice(b.q.indexOf(q), 1); return null; }
      case 'ability': { const A = units.filter(u => T[u.t].ab && T[u.t].ab.id === c.a && (u.ac || 0) <= S.tick && !(u.trans > S.tick)), L = A.filter(u => u.clk || !(T[u.t].ab.cost > u.en)); if (!L.length) return A.length ? 'Not enough energy' : 'Not ready yet'; const a = T[L[0].t].ab; if (a.kind === 'self') { if (a.id === 'siege') { const to = L.some(u => !u.dep); L.filter(u => !u.dep === to).forEach(u => { u.o = null; u.q = []; cast(S, u); }); } else if (a.id === 'dig') { const to = L.some(u => !u.dig); L.filter(u => !u.dig === to).forEach(u => { cast(S, u); }); } else if (a.id === 'cloak') { const to = L.some(u => !u.clk); L.filter(u => !u.clk === to).forEach(u => cast(S, u)); } else if (a.id === 'veil') cast(S, L[0]); else L.forEach(u => cast(S, u)); } else if (a.id === 'blink') spread(L, c.x, c.y, (u, x, y) => { cast(S, u, x, y); if (u.o && u.o.t !== 'amove') next(S, u); }); else { const u = L.sort((A, B) => hyp(A.x - c.x, A.y - c.y) - hyp(B.x - c.x, B.y - c.y))[0]; give(u, { t: 'cast', x: c.x, y: c.y }); } return null; }
      case 'power': { if (!has(S, p, ROLE(P.race, 'lab'))) return 'Needs ' + T[ROLE(P.race, 'lab')].name; if (P.pw > S.tick) return 'Power is recharging'; if (S.fog && !S.rt.vis[p][C(c.x, c.y)]) return 'You need vision there'; P.pw = S.tick + sec(110); if (P.race === 0) S.zones.push({ k: 'lance', x: c.x, y: c.y, r: 3, p, end: S.tick + sec(2) }); if (P.race === 2) S.zones.push({ k: 'still', x: c.x, y: c.y, r: 5, p, end: S.tick + sec(6) }); if (P.race === 1) { for (let i = 0; i < 8; i++) { const [x, y] = freeNear(S, c.x + Math.cos(i * .8) * 1.3, c.y + Math.sin(i * .8) * 1.3); const u = add(S, 'm_inf', p, x, y, { life: S.tick + sec(20) }); u.o = { t: 'amove', x: c.x, y: c.y }; } S.rt.ev.push({ k: 'boom', x: c.x, y: c.y, r: 1, big: 1 }); } S.rt.ev.push({ k: 'power', p, r: P.race, x: c.x, y: c.y }); return null; }
    }
    return null;
  }
  return { placeCells, plans, newGame, step, cmd, save, load, get, has, err, placeErr, blocked, visible, hAt, gap, near, bases, maxHp, noise, isB, isU, isR, foe, ROLE, C, flies, hidden, canTrain, canLift, canImp, sec, rad, freeNear, rnd, weapon };
})(typeof DATA !== 'undefined' ? DATA : require('./data.js'));
if (typeof module !== 'undefined') module.exports = SIM;
