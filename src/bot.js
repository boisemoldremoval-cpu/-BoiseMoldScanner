// The rival. Uses exactly the same rules and inputs as the player: it loots, harvests, builds, heals and rotates.
import { height, slope, LAVA_R, SEA } from './terrain.js';
import { GUNS, ITEMS } from './weapons.js';
import { clamp, rand, wrap, dampAngle, damp } from './util.js';
export const LEVELS = {
  easy: { name: 'Easy', err: .13, react: .95, turn: 3.4, build: .1, burst: .3, sight: 42, grace: 45 },
  rookie: { name: 'Rookie', err: .075, react: .55, turn: 5, build: .25, burst: .45, sight: 55 },
  veteran: { name: 'Veteran', err: .036, react: .3, turn: 9, build: .65, burst: .7, sight: 80 },
  elite: { name: 'Elite', err: .017, react: .17, turn: 14, build: 1, burst: .95, sight: 110 },
};
const N = 149, OFF = 74.5; // cell centres sit on whole metres, so doorways line up
// navigation grid, one metre cells
export class Bot {
  constructor(game, a, level) { this.g = game; this.a = a; this.base0 = this.L = LEVELS[level]; this.level = level; this.soft = 1; this.block = new Uint8Array(N * N); this.reset(); }
  reset() { Object.assign(this, { path: null, pi: 0, goal: null, think: 0, seen: 0, lost: 99, strafe: 1, strafeT: 0, err: 0, errP: 0, errT: 0, stuck: 0, lx: 0, lz: 0, last: null, navV: -1, buildT: 0, hurtT: 9, jumpT: 1, harvest: null, repath: 0, skip: new Map(), mode: 'loot', combo: null, ready: 0 }); }
  // How hard to try this round. The first round is a warm-up, a player who is behind gets some slack, and one on a run gets less. Elite never bends.
  tune(round, score, form) {
    const B = this.base0; if (this.level === 'elite') return; const k = this.ease = clamp((round === 1 ? .45 : 0) + (score[1] - score[0]) * .45 - form * .3, -.3, 1), up = Math.max(0, k);
    this.L = { ...B, err: B.err * (1 + k * .9), react: B.react * (1 + k * .8), turn: B.turn / (1 + up * .4), burst: Math.min(1, B.burst * (1 - k * .35)), build: Math.min(1, B.build * (1 - k * .4)), sight: B.sight * (1 - up * .2), grace: (B.grace || 0) + (round === 1 ? { easy: 15, rookie: 30, veteran: 15 }[this.level] : 0) }; this.soft = (this.level === 'easy' ? .8 : 1) * (1 - up * .3);
  }
  nav() { // which cells are walkable at foot height, refreshed when anything is built or destroyed
    const g = this.g, P = g.phys; if (this.navV === g.building.version) return; this.navV = g.building.version; const B = this.block; if (!this.base) { this.base = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - OFF + .5, z = j - OFF + .5, y = height(x, z); this.base[j * N + i] = y < SEA - .7 || Math.hypot(x, z) < LAVA_R + 1.8 || slope(x, z) > 2.2 ? 1 : 0; } } B.set(this.base);
    const mark = c => { const y = height((c.b[0] + c.b[3]) / 2, (c.b[2] + c.b[5]) / 2); if (c.t === 0 && c.h[1] < .13 && c.a[1][1] > .9) return; if (c.b[1] > y + 1.7 || c.b[4] < y + .45) return; const p = c.owner?.kind === 'ramp' ? -.6 : .28; for (let i = Math.floor(c.b[0] - p + OFF); i <= Math.floor(c.b[3] + p + OFF); i++) for (let j = Math.floor(c.b[2] - p + OFF); j <= Math.floor(c.b[5] + p + OFF); j++) if (i >= 0 && j >= 0 && i < N && j < N) { const x = i - OFF + .5, z = j - OFF + .5; if (x > c.b[0] - p && x < c.b[3] + p && z > c.b[2] - p && z < c.b[5] + p) B[j * N + i] = 1; } };
    const st = ++P.stamp; for (const l of P.grid.values()) for (const c of l) if (c.s !== st) { c.s = st; mark(c); }
  }
  free(i, j) { return i >= 0 && j >= 0 && i < N && j < N && !this.block[j * N + i]; }
  route(tx, tz) { // A* with a binary heap
    this.nav(); const a = this.a, near = (x, z) => { let i = Math.floor(x + OFF), j = Math.floor(z + OFF); if (this.free(i, j)) return [i, j]; for (let r = 1; r < 6; r++) for (let q = -r; q <= r; q++) for (const [u, w] of [[q, -r], [q, r], [-r, q], [r, q]]) if (this.free(i + u, j + w)) return [i + u, j + w]; return null; }, s = near(a.pos.x, a.pos.z), t = near(tx, tz); if (!s || !t) return null;
    const G = this.gs ||= new Float32Array(N * N), F = this.fr ||= new Int32Array(N * N); G.fill(1e9); const S = s[1] * N + s[0], E = t[1] * N + t[0], h = k => { const x = Math.abs(k % N - t[0]), z = Math.abs((k / N | 0) - t[1]); return Math.max(x, z) + .41 * Math.min(x, z); }, hp = [], push = (k, f) => { let i = hp.length; hp.push([f, k]); while (i) { const p = i - 1 >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } }, pop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[i][0] <= hp[c][0]) break;[hp[c], hp[i]] = [hp[i], hp[c]]; i = c; } } return r; };
    G[S] = 0; F[S] = -1; push(S, h(S)); let n = 0; while (hp.length && n++ < 14000) { const [f, k] = pop(); if (k === E) break; if (f > G[k] + h(k) + .01) continue; const i = k % N, j = k / N | 0; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) if ((u || w) && this.free(i + u, j + w) && (!u || !w || this.free(i + u, j) && this.free(i, j + w))) { const q = k + u + w * N, c = G[k] + (u && w ? 1.41 : 1); if (c < G[q]) { G[q] = c; F[q] = k; push(q, c + h(q)); } } }
    if (G[E] > 1e8) return null; const o = []; for (let k = E; k !== -1; k = F[k]) o.push([k % N - OFF + .5, (k / N | 0) - OFF + .5]); o.reverse(); const out = [o[0]]; let i = 0; while (i < o.length - 1) { let j = Math.min(o.length - 1, i + 14); while (j > i + 1 && !this.clear(o[i], o[j])) j--; out.push(o[j]); i = j; } return out;
  }
  clear(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.5); for (let k = 0; k <= n; k++) if (!this.free(Math.floor(a[0] + (b[0] - a[0]) * k / n + OFF), Math.floor(a[1] + (b[1] - a[1]) * k / n + OFF))) return false; return true; }
  go(x, z, dt, sprint = true) { // follow a route; returns distance left
    const a = this.a, I = a.in, d = Math.hypot(x - a.pos.x, z - a.pos.z); this.repath -= dt; if (!this.path || this.repath <= 0 || Math.hypot(this.gx - x, this.gz - z) > 2.5) { this.path = this.route(x, z); this.pi = 1; this.gx = x; this.gz = z; this.repath = rand(1.2, 2.2); if (!this.path) this.path = [[a.pos.x, a.pos.z], [x, z]]; }
    let p = this.path[Math.min(this.pi, this.path.length - 1)]; while (this.pi < this.path.length - 1 && Math.hypot(p[0] - a.pos.x, p[1] - a.pos.z) < .7) p = this.path[++this.pi]; const yaw = Math.atan2(-(p[0] - a.pos.x), -(p[1] - a.pos.z)); this.move(yaw, d > .4 ? 1 : 0); I.sprint = sprint; if (!this.fighting) this.look(yaw, Math.sin(this.g.time * .7) * .06, dt, 7);
    // no real progress for a while: hop and sidestep, then break whatever is in the way, then give up on this errand
    this.pt = (this.pt || 0) + dt; if (this.pt > .8) { const m = Math.hypot(a.pos.x - this.lx, a.pos.z - this.lz); this.jam = m < .7 && d > .9 ? (this.jam || 0) + 1 : 0; this.pt = 0; this.lx = a.pos.x; this.lz = a.pos.z; this.side = Math.random() < .5 ? -1 : 1; if (this.jam === 2 || this.jam === 5) this.path = null; if (this.jam > 6) { this.jam = 0; this.path = null; this.skipGoal(); } }
    if (this.jam === 1) { I.jump = this.pt < .1; I.x += this.side * .8; } else if (this.jam > 1) { const s = Math.sin(yaw), c = Math.cos(yaw); let o = null, low = 0; for (const y of [1.3, .4]) { const h = this.g.phys.ray(a.pos.x, a.pos.y + y, a.pos.z, -s, 0, -c, 1.5); if (h?.c?.owner?.isPiece || h?.c?.owner?.prop) { o = h.c.owner; low = y < 1 ? 1 : 0; break; } } if (o) { a.select(-1); this.look(yaw, low ? -.65 : -.1, dt, 14); I.fire = true; } else { I.jump = this.pt < .1; I.x += this.side; } } return d;
  }
  skipGoal() { if (this.goal?.ref) this.skip.set(this.goal.ref, this.g.time + 14); this.goal = null; }
  move(yaw, k = 1) { const r = wrap(yaw - this.a.yaw); this.a.in.x = -Math.sin(r) * k; this.a.in.z = Math.cos(r) * k; }
  look(yaw, pitch, dt, k = this.L.turn) { const a = this.a; a.yaw = dampAngle(a.yaw, yaw, k, dt); a.pitch = damp(a.pitch, pitch, k, dt); }
  sees() { const a = this.a, t = this.g.player; if (t.dead) return false; const dx = t.pos.x - a.pos.x, dy = t.pos.y + 1.2 - a.pos.y - a.eye, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dy, dz); if (d > this.L.sight) return false; const loud = this.g.time - (this.heard ?? -9) < 3; if (!loud && this.lost > 4 && d > 9 && Math.abs(wrap(Math.atan2(-dx, -dz) - a.yaw)) > 1.25) return false; for (const y of [1.55, .8]) { const ey = t.pos.y + (t.crouching ? y * .62 : y) - a.pos.y - a.eye, q = Math.hypot(dx, ey, dz), h = this.g.phys.ray(a.pos.x, a.pos.y + a.eye, a.pos.z, dx / q, ey / q, dz / q, q - .5); if (!h) return true; } return false; }
  best(d) { // pick the gun that suits the range
    const a = this.a; let b = -1, bs = -1; a.slots.forEach((s, i) => { if (!s?.gun) return; const g = GUNS[s.gun]; if (!s.mag && !a.ammo[g.ammo]) return; const f = { shotgun: d < 9 ? 10 : d < 15 ? 3 : 0, smg: d < 22 ? 7 : 3, rifle: d < 9 ? 5 : 8, sniper: d > 32 ? 9 : 1.5, pistol: 2.5 }[s.gun] + s.rar * .6 + (i === a.cur ? .8 : 0) - (s.mag ? 0 : 2.5); if (f > bs) { bs = f; b = i; } }); return b;
  }
  step(dt) {
    const a = this.a, I = a.in, g = this.g, t = g.player; I.x = I.z = 0; I.jump = I.fire = I.crouch = I.sprint = I.ads = false; if (a.dead || g.phase !== 'fight' && g.phase !== 'over') return; if (g.phase === 'over') return;
    if (a.state !== 'play') { const s = this.land ||= [[2, 38], [-38, 2], [40, -3], [0, -40]].sort((p, q) => Math.hypot(p[0] - a.pos.x, p[1] - a.pos.z) - Math.hypot(q[0] - a.pos.x, q[1] - a.pos.z))[Math.random() * 2 | 0]; const y = Math.atan2(-(s[0] - a.pos.x), -(s[1] - a.pos.z)); this.look(y, -.4, dt, 4); if (Math.hypot(s[0] - a.pos.x, s[1] - a.pos.z) > 3) I.z = 1; return; }
    this.hurtT += dt; if (a.lastHit === g.time - 0 || g.time - a.lastHit < dt * 1.5) { this.hurtT = 0; this.heard = g.time; }
    const vis = this.sees(); if (vis) { this.seen += dt; this.lost = 0; this.last = { x: t.pos.x, y: t.pos.y, z: t.pos.z }; } else { this.lost += dt; if (this.lost > .8) this.seen = 0; }
    const dist = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z), armed = this.best(dist) >= 0, R = g.ring, rd = Math.hypot(a.pos.x - R.x, a.pos.z - R.z), out = rd > R.r - 2; if (t.slots.some(s => s?.gun)) this.ready = (this.ready || 0) + dt; const wait = this.L.grace && g.mode === 'match' && g.roundT < this.L.grace && !(this.ready > 6) && g.time - a.lastHit > 4; // the easy rival lets you find a gun first
    this.fighting = !wait && armed && (vis || this.lost < 2.2) && this.last; this.buildT -= dt; a.build = null;
    const hurt = a.hp < 55 || a.armor < 1 && a.hp < 80, heal = a.slots.findIndex(s => s && ITEMS[s.item] && !ITEMS[s.item].frag && (ITEMS[s.item].hp ? a.hp < Math.min(ITEMS[s.item].cap, 90) - 8 : a.armor < 60));
    if (a.use) { if (vis && this.seen > .5) this.wall(); if (out) this.go(R.x, R.z, dt); else I.crouch = this.lost < 4; return; }
    if (heal >= 0 && !vis && this.lost > 1.1 && (hurt || this.lost > 6) && !out) { a.select(heal); if (a.drawT <= 0) { I.fire = true; } return; }
    if (this.fighting) return this.fight(dt, vis, dist, heal, out, hurt);
    if (rd > R.nr + (R.shrink ? -3 : 0) && (R.wait < 16 || out || R.shrink) || out) { this.go(R.nx, R.nz, dt); return; }
    this.loot(dt, armed);
  }
  loot(dt, armed) {
    const a = this.a, g = this.g, I = a.in; this.think -= dt; const guns = a.slots.filter(s => s?.gun).length, mats = a.mats.timber + a.mats.stone + a.mats.alloy;
    if (!this.goal || this.think <= 0 || this.goal.gone?.()) {
      this.think = 1.4; let b = null, bs = 1e9; const ok = (x, z) => Math.hypot(x - g.ring.nx, z - g.ring.nz) < g.ring.nr + 4 || g.ring.wait > 25, sk = r => (this.skip.get(r) || 0) > g.time, low = y => (p => Math.abs(y - height(p[0], p[1])) < .9);
      for (const c of g.world.chests) if (!c.open && !sk(c) && ok(c.x, c.z) && low(c.y)([c.x, c.z])) { const s = Math.hypot(c.x - a.pos.x, c.z - a.pos.z) - (guns < 2 ? 14 : 0); if (s < bs && guns < 4) { bs = s; b = { x: c.x, z: c.z, ref: c, gone: () => c.open, act: () => g.openChest(c, a) }; } }
      for (const l of g.loot) if (!sk(l) && ok(l.x, l.z) && low(l.y)([l.x, l.z]) && (l.it.ammo || a.slots.includes(null) && !(l.it.gun && a.slots.some(s => s?.gun === l.it.gun)))) { const s = Math.hypot(l.x - a.pos.x, l.z - a.pos.z) - (l.it.gun && !guns ? 25 : 3); if (s < bs) { bs = s; b = { x: l.x, z: l.z, ref: l, gone: () => l.dead, act: () => g.pickup(l, a) }; } }
      if (guns && mats < 160 && (!b || bs > 12 || Math.random() < .3)) { let p = null, ps = 60; for (const o of g.world.props) if (!o.dead && !sk(o) && o.gives !== 'stone' && ok(o.x, o.z) && Math.abs(o.y - height(o.x, o.z)) < .3) { const s = Math.hypot(o.x - a.pos.x, o.z - a.pos.z); if (s < ps) { ps = s; p = o; } } if (p) b = { x: p.x, z: p.z, ref: p, chop: p, gone: () => p.dead }; }
      if (!b && guns) { const e = g.player; b = { x: e.pos.x * .7 + rand(-9, 9), z: e.pos.z * .7 + rand(-9, 9), hunt: 1 }; } if (!b) b = { x: rand(-30, 30), z: rand(-30, 30), hunt: 1 }; if (!(this.goal?.chop && !this.goal.gone() && b.hunt)) this.goal = b;
    }
    const q = this.goal, d = this.go(q.x, q.z, dt); if (q.chop && d < (q.chop.cols[0]?.r || .6) + 1.5) { if (a.cur !== -1) a.select(-1); I.x = 0; I.z = d > (q.chop.cols[0]?.r || .5) + 1 ? .5 : 0; this.look(Math.atan2(-(q.x - a.pos.x), -(q.z - a.pos.z)), clamp((q.chop.y + Math.min(1.1, q.chop.h * .5) - a.pos.y - a.eye) * .7, -1, .2), dt, 10); I.fire = true; this.jam = 0; this.chopT = this.chopO === q.chop ? this.chopT + dt : 0; this.chopO = q.chop; if (this.chopT > 8) { this.skipGoal(); return; } if (a.mats.timber + a.mats.alloy > 260) this.goal = null; }
    else if (q.act && d < 1.7) { q.act(); this.goal = null; this.think = .4; } else if (q.hunt && d < 3) this.goal = null; if (!q.chop && a.cur < 0 && guns) a.select(this.best(20));
  }
  wall() { if (this.buildT > 0 || this.a.mats.timber + this.a.mats.stone + this.a.mats.alloy < 10) return; const a = this.a, t = this.last; if (!t || Math.random() > this.L.build) { this.buildT = .5; return; } a.tryBuild('wall', Math.atan2(-(t.x - a.pos.x), -(t.z - a.pos.z)), 0); this.buildT = rand(.35, .9) / this.L.build; }
  fight(dt, vis, d, heal, out, hurt) {
    const a = this.a, I = a.in, g = this.g, t = g.player, L = this.L, p = vis ? t.pos : this.last, dx = p.x - a.pos.x, dz = p.z - a.pos.z, yaw = Math.atan2(-dx, -dz), dy = p.y - a.pos.y, mats = a.mats.timber + a.mats.stone + a.mats.alloy;
    const b = this.best(d); if (b >= 0 && a.cur !== b && (a.cd < .2 || a.cur < 0 || !a.slots[a.cur]?.gun)) a.select(b); const w = a.gun;
    this.errT -= dt; if (this.errT <= 0) { this.errT = rand(.25, .6); const e = L.err * (1 + Math.min(1, d / 60)) * (1 + Math.hypot(t.vel.x, t.vel.z) * .07) * clamp(1.7 - this.seen * .5, .75, 1.7); this.err = rand(-e, e); this.errP = rand(-e, e) * .7; }
    const lead = vis ? d * .003 : 0, ty = p.y + (t.crouching ? .7 : 1.15) + (L.err < .02 && w && !w.pellets ? .28 : 0), pitch = Math.atan2(ty - a.pos.y - a.eye, Math.hypot(dx, dz)); this.look(Math.atan2(-(dx + t.vel.x * lead), -(dz + t.vel.z * lead)) + this.err, pitch + this.errP, dt);
    // cover: throw a wall up when hit or when hurt, then heal behind it
    if (this.hurtT < .12 && mats >= 10) this.wall(); if (hurt && heal >= 0 && mats >= 10 && !this.combo && vis && this.buildT <= 0) { this.wall(); }
    // strafe, keep a sensible range, take height
    this.strafeT -= dt; if (this.strafeT <= 0) { this.strafeT = rand(.5, 1.5); this.strafe = Math.random() < .5 ? -1 : 1; } const ideal = w?.pellets ? 5 : w?.scope ? 45 : a.item?.gun === 'smg' ? 11 : 20; let fwd = d > ideal + 5 ? 1 : d < ideal - 6 ? -.8 : 0; if (hurt) fwd = Math.min(fwd, 0) - .3; if (!vis && this.lost > .5) fwd = 1;
    if (out) { this.go(g.ring.nx, g.ring.nz, dt, true); } else if (!vis && this.lost > .7) { this.go(p.x, p.z, dt, d > 12); } else { I.z = fwd; I.x = this.strafe * (vis ? .9 : .3); const s = Math.sin(a.yaw), c = Math.cos(a.yaw), nx = a.pos.x + (I.x * c - I.z * s) * 1.4, nz = a.pos.z + (-I.x * s - I.z * c) * 1.4; this.nav(); if (!this.free(Math.floor(nx + OFF), Math.floor(nz + OFF)) && a.pos.y - height(a.pos.x, a.pos.z) < .5) { this.strafe *= -1; this.strafeT = .8; I.x = 0; I.z = 0; } }
    if (dy > 2.2 && d < 26 && mats >= 20 && L.build > .3 && this.buildT <= 0 && Math.random() < L.build) { a.tryBuild('ramp', yaw, 0); this.buildT = .32; I.z = 1; I.x = 0; I.sprint = true; }
    else if (vis && d < 24 && d > 7 && mats > 80 && L.build > .5 && this.hurtT < 2.5 && this.buildT <= 0) { if (Math.random() < .4) { a.tryBuild('ramp', yaw, 0); I.z = 1; } this.buildT = rand(1.4, 3); }
    this.jumpT -= dt; if (this.jumpT <= 0 && vis && d < 14) { this.jumpT = rand(.7, 2.4); I.jump = Math.random() < .55 * L.burst; } I.ads = vis && d > 10 && !!w; if (w?.pellets) I.ads = d > 7;
    // grenades at a rival who is dug in
    const fr = a.slots.findIndex(s => s?.item === 'frag'); if (!vis && this.lost > 1 && this.lost < 2 && fr >= 0 && d > 7 && d < 24 && Math.random() < dt * 1.2 && a.cd <= 0) { a.cur = fr; a.pitch = clamp(d * .014, .1, .5); a.throwFrag(); this.lost = 2.3; return; }
    if (!w || a.gun !== w) return; if (a.item.mag <= 0) { a.reload(); return; } const blocked = !vis && this.lost < 2; if (blocked) { const h = g.phys.ray(a.pos.x, a.pos.y + a.eye, a.pos.z, dx / d, (ty - a.pos.y - a.eye) / d, dz / d, Math.min(d, 12)); if (h?.c?.owner?.isPiece && !w.scope && a.item.mag > w.mag * .3) { a.aim = null; I.fire = true; } return; }
    if (vis && this.seen > L.react && Math.abs(wrap(yaw - a.yaw)) < .16 + 1 / Math.max(3, d)) { const ph = (g.time * 1.3 + this.strafe) % 1; if (w.scope || w.pellets || d < 12 || ph < L.burst) I.fire = !w.pellets || d < 17; }
  }
}
