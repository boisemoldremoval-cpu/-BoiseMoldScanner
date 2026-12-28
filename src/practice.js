// The practice range: every weapon, endless supplies, steel plates, and a sparring partner who never shoots back.
import * as T from 'three';
import { height } from './terrain.js';
import { gun, stack, AMMO } from './weapons.js';
import { boxUV, box, merge } from './util.js';
const AT = { x: -14, z: -26 }, FACE = 0, DIST = [9, 17, 26, 36];
export class Range {
  constructor(game) { this.g = game; this.plates = []; this.down = 0; this.t = 0; this.soft = 1; }
  tune() { } reset() { this.t = 0; this.down = 0; }
  clear() { const g = this.g; for (const p of this.plates) { g.scene.remove(p.m); for (const c of p.cols) g.phys.remove(c); } this.plates = []; }
  spot(d, s) { const c = Math.cos(this.yaw), n = Math.sin(this.yaw), x = this.x - n * d + c * s, z = this.z - c * d - n * s; return [x, height(x, z), z]; }
  // the flattest open strip on the island, found once
  site() { if (Range.best) return Range.best; const full = new Set(), K = (x, z) => Math.floor(x / 3) + ',' + Math.floor(z / 3), mark = (x, z, r) => { for (let i = -r; i <= r; i += 1.5) for (let j = -r; j <= r; j += 1.5) full.add(K(x + i, z + j)); }; for (const p of this.g.building.pieces.values()) mark(p.cx, p.cz, 4.5); for (const c of this.g.world.chests) mark(c.x, c.z, 3); for (const v of this.g.world.vents) mark(v.x, v.z, 4.5); mark(-12, -38, 4.5); let b = null, bs = 1e9; // level ground matters most; a stray house or shore only rules a strip out if it is in the lane
    for (let x = -56; x <= 56; x += 3) for (let z = -56; z <= 56; z += 3) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, n = Math.sin(a), c = Math.cos(a); let lo = 1e9, hi = -1e9, bad = false; for (let d = -4; d <= 38 && !bad; d += 3) for (const s of [-4, 0, 4]) { const X = x - n * d + c * s, Z = z - c * d - n * s, y = height(X, Z), r = Math.hypot(X, Z); if (y < .05 || r < 12 || r > 66 || full.has(K(X, Z))) { bad = true; break; } lo = Math.min(lo, y); hi = Math.max(hi, y); } if (!bad && hi - lo < bs) { bs = hi - lo; b = { x, z, yaw: a, fall: hi - lo }; } }
    return Range.best = b || { x: AT.x, z: AT.z, yaw: FACE }; }
  start() {
    const g = this.g, S = this.site(); this.clear(); Object.assign(this, { x: S.x, z: S.z, yaw: S.yaw }); const P = g.player, c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    for (const o of g.world.props) { const dx = o.x - this.x, dz = o.z - this.z, d = -dx * n - dz * c, s = dx * c - dz * n; if (!o.dead && d > -7 && d < 44 && Math.abs(s) < 7) { o.dead = true; for (const k of o.cols) g.phys.remove(k); if (o.inst.i >= 0) g.world.pools[o.k].remove(o.inst); } }
    DIST.forEach((d, i) => this.plate(d, i % 2 ? 2.6 : -2.6)); const [x, y, z] = this.spot(0, 0); P.pos.set(x, y + .1, z); P.vel.set(0, 0, 0); P.yaw = this.yaw; P.slots = ['rifle', 'shotgun', 'smg', 'sniper', 'pistol'].map(k => gun(k, 1)); P.cur = 0; P.armor = 50; this.shelf = [['medkit', 1], ['bandage', 5], ['plate', 2], ['frag', 3]].map(([k, q], i) => ({ k, q, at: this.spot(-2.5, i * 1.4 - 2.1), l: null, t: 0 })); this.stock(9); this.partner();
  }
  plate(d, s) {
    const g = this.g, [x, y, z] = this.spot(d, s), k = new T.Group(), steel = g.A.mats.alloy, face = this.fm ||= [new T.MeshStandardMaterial({ color: 0xf0e6d2, roughness: .6 }), new T.MeshStandardMaterial({ color: 0xe4641f, roughness: .6 })], disc = new T.Mesh(this.dg ||= box(.62, .9, .05, 0, 0, 0, 0xffffff), face[0]), post = new T.Mesh(this.pg ||= boxUV(merge([box(.09, 1.15, .09, 0, .57, -.09, 0x6d655c), box(.9, .06, .3, 0, .03, -.05, 0x6d655c)]), .5), steel); disc.position.y = 1.0; const head = new T.Mesh(this.hg ||= box(.34, .34, .05, 0, .64, 0, 0xffffff), face[1]); head.castShadow = true; disc.add(head); for (const m of [disc, post]) m.castShadow = m.receiveShadow = true; k.add(disc, post); k.position.set(x, y, z); k.rotation.y = this.yaw; g.scene.add(k); const c = Math.cos(this.yaw), n = Math.sin(this.yaw), ax = [[c, 0, -n], [0, 1, 0], [n, 0, c]], o = { target: true, m: k, disc, a: 0, v: 0, cols: [] }; o.cols.push(g.phys.box(x, y + 1, z, .31, .45, .04, ax, o), g.phys.box(x, y + 1.64, z, .17, .17, .04, ax, { target: true, head: true, of: o })); this.plates.push(o);
  }
  struck(o, d, h, crit) { const g = this.g, p = o.of || o; p.v += 5; g.fx.impact(h, 'alloy'); g.audio.at('metal1', h.x, h.y, h.z, .7, o.head ? 1.5 : 1.15); this.sum = (this.sum || 0) + d * (o.head ? crit : 1); this.top ||= !!o.head; this.where = h; }
  shot() { if (!this.sum) return; const g = this.g, v = new T.Vector3(this.where.x, this.where.y + .5, this.where.z); g.player.stats.hits++; g.hud.number(v, Math.round(this.sum), this.top, false); g.hud.marker(this.top, false); g.audio.play(this.top ? 'head' : 'hit', .5, this.top ? 1.3 : 1.1); this.sum = 0; this.top = false; }
  partner() { const g = this.g, R = g.rival, [x, y, z] = this.spot(14, 0); const w = R.stats; R.reset(); R.stats = w; R.pos.set(x, y + .05, z); R.prev.copy(R.pos); R.yaw = this.yaw + Math.PI; R.armor = 50; R.slots[0] = gun('rifle', 0); R.cur = 0; }
  fell() { this.down = 2; this.g.hud.feed('Partner down. Back in a moment'); }
  stock(dt) { for (const s of this.shelf) { if (s.l && !s.l.dead) continue; if ((s.t -= dt) <= 0) { s.l = this.g.spawn(stack(s.k, s.q), s.at[0], s.at[1], s.at[2]); s.t = 2.5; } } }
  step(dt) { // stands in for the rival's brain
    const g = this.g, P = g.player, R = g.rival, I = R.in; this.t += dt; I.x = I.z = 0; I.fire = I.jump = I.crouch = I.sprint = I.ads = false; for (const k in P.ammo) P.ammo[k] = AMMO[k].max; for (const k in P.mats) if (P.mats[k] < 300) { P.mats[k] = 300; g.dirty = true; } this.stock(dt);
    for (const p of this.plates) if (p.a || p.v) { p.v += (-p.a * 90 - p.v * 5) * dt; p.a += p.v * dt; if (Math.abs(p.a) + Math.abs(p.v) < .004) p.a = p.v = 0; p.disc.rotation.x = -Math.min(1.1, p.a); }
    if (R.dead) { if ((this.down -= dt) <= 0) this.partner(); return; } const d = Math.floor(this.t / 1.6), side = [1, 0, -1, -1, 0, 1][d % 6], [x, , z] = this.spot(14, 0), out = Math.hypot(R.pos.x - x, R.pos.z - z) > 6; R.yaw = Math.atan2(-(P.pos.x - R.pos.x), -(P.pos.z - R.pos.z)); if (out) { const w = Math.atan2(-(x - R.pos.x), -(z - R.pos.z)) - R.yaw; I.x = -Math.sin(w); I.z = Math.cos(w); } else I.x = side * .8; I.crouch = d % 9 === 4; I.jump = d % 7 === 3 && this.t % 1.6 < .05;
  }
}
