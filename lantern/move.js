// How bodies move: feet that stay where they are put, knees that bend, skates that roll, and hands
// that reach for the real place of a thing, take it, show it, hand it over or put it in a pocket.
"use strict";
const ease = k => k * k * (3 - 2 * k), towards = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau));
// One step of this length, in room units, for the speed someone is moving at. Everything else follows from it.
const stepOf = A => { const v = Math.max(.08, A.speed || .2) * 10; return v / (A.skate ? 1.5 + v * .06 : 3.5 + v * .24); }, stride = A => Math.PI / stepOf(A);

const slack = (r, m) => { const k = m - .05; return r < k ? r : k + (m - k) * (1 - Math.exp(-(r - k) / (m - k))); }; // a knee straightens softly; it never locks
Actor.prototype.legStep = function (dt, t) {
  const G = this.legs[0], T = -G.shin.position.y, Q = -G.foot.position.y, L = T + Q, W = this.W_ || 0, k = this.k || 1;
  this.duck = towards(this.duck || 0, this.duckTo || 0, dt, 85);
  const S = this.S_ = towards(this.S_ || stepOf(this), stepOf(this), dt, 60) / k, E = Math.min(L * .86, S * 1.16), duty = E / (2 * S), fl = Math.max(0, .5 - duty) * 2, C = this.gait / 6.28318, foot = [];
  let need = 0; const shuffle = clamp(Math.abs(this.rv) * 6 - .25, 0, 1) * (1 - W);
  for (let i = 0; i < 2; i++) {
    const p = (((C + i / 2) % 1) + 1) % 1; let z, y = 0, a = 0, out = 0;
    if (this.skate) { // one leg carries, the other pushes out and swings back under
      if (p < .5) z = lerp(.16, -.06, p * 2) * L; else if (p < .82) { const u = ease((p - .5) / .32); z = lerp(-.06, -.62, u) * L; out = u * .5; a = u * 16; y = u * .03 * L; } else { const u = ease((p - .82) / .18); z = lerp(-.62, .16, u) * L; out = .5 * (1 - u); y = Math.sin(u * Math.PI) * .24 * L; a = 16 * (1 - u); }
    } else if (p < duty) { const u = p / duty; z = E / 2 - E * u; a = u < .16 ? -14 * (1 - u / .16) : u > .62 ? 34 * ease((u - .62) / .38) : 0; y = Math.max(0, a) / 34 * .075 * L; if (p < duty) need = Math.max(need, L - Math.sqrt(Math.max(.2, L * L - z * z)) - y * .8); }
    else { const u = (p - duty) / (1 - duty), m = -E / duty * (1 - duty) * .55, u2 = u * u, u3 = u2 * u; z = (2 * u3 - 3 * u2 + 1) * -E / 2 + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * E / 2 + (u3 - u2) * m; y = Math.sin(Math.PI * u ** .8) * (.13 + fl * .5) * (this.fit?.long ? .3 : 1) * L + .075 * L * (1 - u); a = lerp(40, -14, ease(Math.min(1, u * 1.25))); }
    foot.push([z, y, a * (this.fit?.long ? .5 : 1), out]);
  }
  const beat = Math.cos(2 * (this.gait - duty * Math.PI)); // lowest as a foot takes the weight, highest between steps
  const want = W * (this.skate ? -.13 * L + .02 * L * beat : -need - .02 * L + fl * L * .2 * (1 - beat) / 2 - fl * .05 * L) - this.duck * .44 * L - .008 * L; this.hipQ = towards(this.hipQ || 0, want, dt, 26); { let top = 9; for (const [z, y] of foot) top = Math.min(top, Math.sqrt(Math.max(.2, .95 * L * L - z * z)) - L + y); const o = (this.hipQ - top) / (.03 * L); this.hipY = this.skate ? this.hipQ : lerp(this.hipQ, this.hipQ - .03 * L * (o > 20 ? o : Math.log(1 + Math.exp(o))), W); } // the hips never ride higher than the planted leg can reach, so feet stay where they are put
  const sway = (this.skate ? .1 : .035) * Math.sin(this.gait) * W * (this.style || 1); this.body.position.set(sway, this.hipY, 0);
  const lk = this.leanK || 0, idle = this.stance ? 1 - W : 0, calm = GENTLE[this.who] ? .55 : 1, hipX = lk * (.05 + .03 * calm) * idle * (1 - this.duck); this.body.position.x += hipX; this.bod.rotation.z += lk * (.045 + .03 * calm) * idle; if (idle && !this.asleep) { const q = idle * calm * (1 - (this.low || 0) * .4); this.bod.rotation.y += (lk * .085 + .045 * Math.sin(t * .00067 + this.ph) + .02 * Math.sin(t * .0017 + this.ph * 2)) * q; this.bod.rotation.x += .018 * Math.sin(t * .00051 + this.ph * 3) * q; this.hipQ -= Math.max(0, 1 - Math.abs(lk)) * .012 * L * q; } /* nobody stands like a post: the weight goes over, the shoulders answer, the knees give a little in the middle */
  if (this.skate) { this.body.rotation.z += -Math.sin(this.gait) * .07 * W; this.bod.rotation.x += .17 * W; }
  this.bod.rotation.x += this.duck * .42; if (fl) this.bod.rotation.x += fl * .1 * W;
  { const q = this.low || 0; if (q > .002) { this.hipY -= q * (Q + .07 - (this.fit?.legR || .06)); this.body.position.y = this.hipY; } } this.hipDrop = 0;
  for (const [i, l] of this.legs.entries()) {
    const [fz, fy, fa, out] = foot[i], S_ = i ? -1 : 1, free = Math.max(0, S_ * lk) * idle, z = fz * W + free * .07 * L + this.duck * (i ? .1 : -.12) * L, y = fy * W + shuffle * Math.max(0, Math.sin(t * .0145 + i * Math.PI)) ** 2 * .1 * L, h = Math.max(.12 * L, L + this.hipY - y), rr = clamp(Math.hypot(z, h) / L, .3, 2), d = L * lerp(Math.min(rr, .9995), slack(rr, .991), Math.min(1, W * 1.5));
    const knee = Math.PI - Math.acos(clamp((T * T + Q * Q - d * d) / (2 * T * Q), -1, 1)), hip = Math.atan2(z, h) + Math.acos(clamp((T * T + d * d - Q * Q) / (2 * T * d), -1, 1));
    l.leg.rotation.x = -hip; l.shin.rotation.x = knee; l.foot.rotation.x = hip - knee + (fa * W) * D + (this.tap && !i ? Math.max(0, Math.sin(t * .012)) * -.35 : 0);
    if (this.low > .002) { const q = this.low; l.leg.rotation.x = lerp(l.leg.rotation.x, -.06 - (i ? .1 : 0), q); l.shin.rotation.x = lerp(l.shin.rotation.x, 1.6 + (i ? .1 : 0), q); l.foot.rotation.x = lerp(l.foot.rotation.x, 1.15, q); } // down on both knees, shins along the floor
    l.leg.rotation.z = S_ * (.035 * idle + out * W * .8 + this.duck * .2) - (out ? 0 : (sway + hipX) / L) - (this.fit?.long ? S_ * .075 * W : 0);
  }
};
// ---------- hands
const palm = a => { const f = -a.hand.position.y + .14; return [-a.fore.position.y, f]; }, armLen = A => { const [u, f] = palm(A.arms[1]); return (u + f) * A.k; };
const DOWN = new THREE.Vector3(), Quat = new THREE.Group().quaternion.constructor, AIMQ = new Quat(), upQ = new Quat();
Actor.prototype.reach = function (p, i = 1, from) { if (!this.arms[i]) return; this.grabs ||= []; const g = this.grabs[i]; if (g) { g.goal = p.clone(); g.on = 1; g.sw = 0; } else this.grabs[i] = { p: (from || p).clone(), goal: p.clone(), w: 0, on: 1 }; };
Actor.prototype.letGo = function (i) { for (const [n, g] of (this.grabs || []).entries()) if (g && (i === undefined || i === n)) g.on = 0; };
Actor.prototype.armStep = function (dt) {
  if (!this.grabs) return; for (const [i, g] of this.grabs.entries()) { if (!g) continue; g.u = towards(g.u ?? g.w, g.on, dt, g.on ? 62 : 85); g.w = towards(g.w, g.u, dt, g.on ? 50 : 75); if (!g.on && g.w < .004) { this.grabs[i] = null; if (this.give) { this.arms[i].arm.scale.y = this.arms[i].hand.scale.y = 1; } continue; } (g.m ||= g.p.clone()).lerp(g.goal, 1 - Math.exp(-dt / 58)); g.p.lerp(g.m, 1 - Math.exp(-dt / 48)); const a = this.arms[i], [u, f] = palm(a);
    this.bod.updateWorldMatrix(true, false); const v = this.bod.worldToLocal(g.p.clone()).sub(a.arm.position), v0 = v.length(), d = clamp(v0, Math.abs(u - f) + .06, (u + f) * .985), k = Math.PI - Math.acos(clamp((u * u + f * f - d * d) / (2 * u * f), -1, 1));
    DOWN.set(0, -u - f * Math.cos(k), f * Math.sin(k)).normalize(); AIMQ.setFromUnitVectors(DOWN, v.normalize()); if (g.sw) AIMQ.premultiply(upQ.setFromAxisAngle(v, (i ? -1 : 1) * g.sw)); if (this.give) { const st = 1 + (clamp(v0 / ((u + f) * .985), 1, this.give) - 1) * g.w; a.arm.scale.y = st; a.hand.scale.y = 1 / st; } a.arm.quaternion.slerp(AIMQ, g.w); a.fore.rotation.x = lerp(a.fore.rotation.x, -k, g.w); a.fore.rotation.z *= 1 - g.w; a.hand.rotation.x = lerp(a.hand.rotation.x, -.25, g.w); }
};
// The last word on both arms. Hands on the hips really rest on the hips, whatever shape the person is, and hands go round a tummy, a head, a bun or a hat, never through it.
// It is worked out as a small extra turn of each joint, and that turn is itself eased in and out, so an arm can never snap from one side of somebody to the other.
const ea = new THREE.Vector3(), pa = new THREE.Vector3(), fa_ = new THREE.Vector3(), ta = new THREE.Vector3(), na = new THREE.Vector3(), da = new THREE.Vector3(), qa = upQ.clone(), qb = upQ.clone(), qc = upQ.clone(), NOQ = new Quat();
const LUMPS = { poppy: f => [1, -1].map(s => [s * f.w * 1.36, f.cy + f.h * .42, 0, .2, .2, .2]), zac: f => [[0, f.cy + f.h * .62, 0, f.w * 1.2, f.h * .75, f.d * 1.2]], keeper: f => [[0, f.cy + f.h * .6, 0, f.w * 1.05, f.h * .6, f.d * 1.05]], nia: f => [[0, f.cy + f.h * 1.1, -.02, .17, .17, .17]] };
Actor.prototype.solid = function () { // the head and whatever is on it, as a few smooth eggs
  const f = this.fit; if (!f) return this.eggs = []; return this.eggs = [[0, f.cy, 0, f.w, f.h, f.d], ...(LUMPS[this.who]?.(f) || [])]; };
const CLASPS = ["mary", "gran", "magda", "thomas", "boy"]; // these wait with their hands together
Actor.prototype.clearArms = function (dt) {
  if (!this.round || this.asleep) return; const on = this.poseName === "hips" && !(this.W_ > .3); this.hipK = towards(this.hipK || 0, on ? 1 : 0, dt, 110); const pr_ = this.poseName === "pray", meet = (pr_ || this.poseName === "clasp" || this.poseName === "rest" && CLASPS.includes(this.who)) && !(this.W_ > .3) && !this.card && !this.card2; this.meetK = towards(this.meetK || 0, meet ? 1 : 0, dt, 110); this.prayK = towards(this.prayK || 0, pr_ ? 1 : 0, dt, 110); const E = this.eggs || this.solid(), H = this.head, ease1 = 1 - Math.exp(-dt / 42);
  for (const [i, a] of this.arms.entries()) { const S0 = a.arm.position, s = Math.sign(S0.x) || 1, [u, f] = palm(a), g = this.grabs?.[i]?.w || 0; ea.set(0, -u, 0).applyQuaternion(a.arm.quaternion); qa.copy(a.arm.quaternion).multiply(a.fore.quaternion); fa_.set(0, -f, 0).applyQuaternion(qa); ta.copy(ea).add(fa_).add(S0); const dir = fa_.normalize();
    const hk = this.hipK * (1 - g); let moved = 0; const mk_ = this.meetK * (1 - g); if (mk_ > .002) { const z = (this.hz ||= []); z[i] = ta.z; const y = z.y ||= []; y[i] = ta.y; const o = this.prayK, my = y.length > 1 ? (y[0] + y[1]) / 2 : ta.y, mz = z.length > 1 ? (z[0] + z[1]) / 2 : ta.z; ta.x = lerp(ta.x, s * lerp(.052, .07, o), mk_); ta.y = lerp(ta.y, my + (i ? 1 : -1) * .022 * (1 - o), mk_); ta.z = lerp(ta.z, mz + (i ? -1 : 1) * .042 * (1 - o), mk_); moved = 1; } /* hands that belong together meet in the middle, one over the other */ if (hk > .002) { const y = Math.max(this.hipAt ?? .12, S0.y - (u + f) * .8); na.set(s * (this.round(s, y, 0) + .035), y, .035); ta.lerp(na, hk); na.set(s * .82, -.25, -.5).multiplyScalar(u); ea.lerp(na, hk); moved = 1; }
    for (let k = 0; k < 6; k++) { da.set(0, 0, 0); // how far each part of the hand is inside the clothes, or inside the head
      for (const [q, r] of [[0, .045], [hk < .5 ? .1 : 0, .02], [-.13, .05]]) { const x = ta.x + dir.x * q, y = ta.y + dir.y * q, z = ta.z + dir.z * q, o = this.round(x, y, z); if (o) { const fx = x, fz = z + (hk > .5 ? 0 : .1), w = Math.hypot(fx, fz) || 1, d = Math.max(0, o + r - Math.hypot(x, z)); if (d * d > da.lengthSq()) da.set(fx / w * d, 0, fz / w * d); }
        if (H && g < .5 && q >= 0) for (const e of E) { const m = H.scale, rx = e[3] * m.x + r, ry = e[4] * m.y + r, rz = e[5] * m.z + r, ux = (x - e[0] * m.x) / rx, uy = (y - H.position.y - e[1] * m.y) / ry, uz = (z - e[2] * m.z) / rz + .12, n = Math.hypot(ux, uy, uz); if (n < 1) { const d = (1 - n) * (1 - g * 2) / (n || 1), X = ux * rx * d, Y = uy * ry * d, Z = uz * rz * d; if (X * X + Y * Y + Z * Z > da.lengthSq()) da.set(X, Y, Z); } } }
      if (da.lengthSq() < 1e-6) break; ta.add(da); moved = 1; const far = na.copy(ta).sub(S0).length(), R = (u + f) * .97; if (far > R) { ta.sub(S0).multiplyScalar(R / far); ta.y += (far - R) * 1.4; ta.add(S0); } }
    const c1 = a.c1 ||= new Quat(), c2 = a.c2 ||= new Quat(), k1 = a.k1 ||= new Quat(), k2 = a.k2 ||= new Quat(); qb.copy(NOQ); qc.copy(NOQ);
    if (moved) { ta.sub(S0); const L = clamp(ta.length(), Math.abs(u - f) + .05, (u + f) * .995); ta.normalize(); const c = clamp((u * u + L * L - f * f) / (2 * u * L), -1, 1); na.copy(ea).addScaledVector(ta, -ea.dot(ta)); if (na.lengthSq() < 1e-6) na.set(s, 0, -.6).addScaledVector(ta, -(s * ta.x - .6 * ta.z)); na.normalize().multiplyScalar(u * Math.sqrt(1 - c * c)).addScaledVector(ta, u * c); ta.multiplyScalar(L).sub(na).normalize(); // the elbow keeps its side, and the hand reaches its place
      ea.set(0, -1, 0).applyQuaternion(a.arm.quaternion); qb.setFromUnitVectors(ea, na.normalize()); pa.set(0, -1, 0).applyQuaternion(qa); qc.setFromUnitVectors(pa, ta); }
    c1.slerp(qb, ease1); k1.slerp(c1, ease1); c2.slerp(qc, ease1); k2.slerp(c2, ease1); if (Math.abs(k1.w) > .99999 && Math.abs(k2.w) > .99999) continue; qa.premultiply(k2); a.arm.quaternion.premultiply(k1); a.fore.quaternion.copy(a.arm.quaternion).invert().multiply(qa); }
};
const HELD = .5; function holdItem(A, i, k = HELD) { if (!A?.grip) return; if (A.card) { A.grip.remove(A.card); free(A.card); A.card = null; } if (i) { A.card = grp(null, itemModel(i)); A.card.scale.setScalar(k / A.k); A.grip.add(A.card); } }
// A point in front of someone, measured from the way they face: sideways, height, forward
const before = (A, x, y, z) => { const r = A.face_ * D, p = posOf(A); return V3(p.x + Math.cos(r) * x + Math.sin(r) * z, y, p.z - Math.sin(r) * x + Math.cos(r) * z); };
const SHOULDER = A => (A.bod.position.y + (A.arms[1]?.arm.position.y || .7)) * A.k, pocket_ = A => before(A, -.3, A.bod.position.y * A.k + .1, .12), chest = A => before(A, -.12, SHOULDER(A) + .02, .55 * A.k);

// Walks a hero a step or two nearer without changing where the story says they are
function shiftTo(A, x, z, ms = 0) { if (!can()) { A.off = null; return Promise.resolve(); } const [a, b] = A.off || [0, 0], d = Math.hypot(x - a, z - b); if (d < .03) return Promise.resolve(); const T = ms || 170 + d * 300; let u = 0, k0 = 0; A.speed = d / T * 100;
  return new Promise(done => { A.step_ = dt => { u += dt; const k = ease(Math.min(1, u / T)); A.off = [lerp(a, x, k), lerp(b, z, k)]; A.gait += d * (k - k0) * stride(A); k0 = k; A.walk = u < T * .85 ? .9 : 0; stand(A.who); if (u >= T) { A.step_ = null; A.speed = 0; A.walk = 0; if (!x && !z) A.off = null; done(); } }; A.stepDone = done; }); }
let deal = null, focus = null; // the thing being handled right now, and what everyone is looking at
const headingTo = (A, to, max = 122) => { const p = posOf(A); return clamp(Math.atan2(to.x - p.x, to.z - p.z) / D, -max, max); };
function surface(n, p) { // where a hand would touch this thing
  const c = n.pick.getWorldPosition(V3()), s = n.pick.scale; if (n.A) { const A = n.A; return V3(c.x, clamp(SHOULDER(A) || s.y * .6, .5, 1.9), c.z + .1); }
  return V3(c.x, s.y > 1.3 ? clamp(c.y, 1.0, 1.35) : c.y, c.z + s.z * .32); }
async function goReach(A, to, person) { // turn, step in, bend down if it is low, then stretch out the hand
  const p = posOf(A), dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), R = armLen(A) * (person ? 1.7 : .82), go_ = clamp(d - R, 0, person ? .7 : 1.1); A.face_ = headingTo(A, to, person ? 78 : 122); A.busy = 1; if (go_ > .05) await shiftTo(A, (A.off?.[0] || 0) + dx / d * go_, clamp((A.off?.[1] || 0) + dz / d * go_, -.95 - (p.z - (A.off?.[1] || 0)), 1)); else await wait(130);
  A.duckTo = person ? 0 : clamp((1.02 - to.y) / .62, 0, 1); if (A.duckTo) A.busy = 1; }
function release(A) { // hands down, stand up, step back
  if (!A) return; if (deal?.A === A) { const i = deal.item; if (i && A.card && !deal.gone) stow(A); deal.n?.A?.letGo(); deal = null; } A.letGo(); A.duckTo = 0; focus = null; if (A.off) { A.face_ = clamp(A.face_, -60, 60); shiftTo(A, 0, 0).then(() => { A.busy = 0; }); } else { A.busy = 0; if (Math.abs(A.face_) > 62) A.face_ = Math.sign(A.face_) * 48; } }
function stow(A, then) { // slides whatever is held into a pocket
  const c = A.card; if (!c) return then?.(); const k = c.scale.x; A.reach(pocket_(A)); return tw(q => c.scale.setScalar(k * (1 - ease(q) * .9)), 330, 60).then(() => { if (A.card === c) holdItem(A, null); if (deal?.A !== A) A.letGo(); then?.(); }); }

async function gesture(v, p, item) {
  const n = nodeAt(p.id); if (!can() || !n) { if (v !== "look" && v !== "talk" && !p.edge && n) objSound(p.id, n); return; }
  const A = heroA[S.hero], to = surface(n, p), who = n.A && n.A.who !== "linda" ? n.A : null; focus = to; if (p.edge) return; A.strike("rest");
  if (item) {
    deal = { A, n, item, to }; A.face_ = headingTo(A, to, who ? 78 : 122); A.reach(pocket_(A)); await wait(170); holdItem(A, item, HELD * .2); const c = A.card; sound("cloth", .5, 1.2); tw(k => c.scale.setScalar(HELD / A.k * (.2 + .8 * ease(k))), 240); A.reach(chest(A)); await wait(260); await goReach(A, to, who);
    if (who) { const h = before(A, -.05, clamp((SHOULDER(A) + SHOULDER(who)) / 2 - .08, .7, 1.7), armLen(A) * .86); A.reach(h); if (who.arms[1] && !who.asleep) { who.busy = 1; who.reach(h, 1, pocket_(who)); setTimeout(() => { if (!deal) who.letGo(); who.busy = 0; }, 900); } who.feel?.("happy", 1200); if (!who.arms.length) who.move("hop"); objSound(p.id, n); }
    else { A.reach(to.clone()); await wait(230); touch(p.id, S.hero); if (!DO[`use ${item} ${p.id}`] && !n.A && p.id !== "lantern") await bounceOff(A, to); } await wait(200);
  } else if (v === "take" || v === "use" || BODY[v]) {
    if (n.A && v === "take") { A.face_ = headingTo(A, to); await wait(120); }
    await goReach(A, to, who); A.reach(to, 1, before(A, -.25, .9 * A.k, .3)); if (v === "use" && !who) A.reach(to.clone().add(V3(.16, 0, 0)), 0, before(A, .25, .9 * A.k, .3)); await wait(270); if (BODY[v]) { await heave(v, p.id); A.letGo(); return; } touch(p.id, S.hero); deal = { A, n, to }; await wait(170);
  } else { A.face_ = headingTo(A, to, v === "talk" ? 74 : 100); if (to.y < .7 && v === "look") A.duckTo = .35; if (v === "talk" && who?.arms[1] && !who.asleep) { const x = posOf(A).x - posOf(who).x, gap = 1.02 + .22 * who.k; if (Math.abs(x) < gap) shiftTo(A, (A.off?.[0] || 0) + (Math.sign(x) || -1) * (gap - Math.abs(x)), A.off?.[1] || 0); } await wait(v === "talk" ? 90 : 210); }
}
async function gain(i, A) { // a new thing: grab it, hold it up for a proud look, then pocket it
  A.quit();  const B = deal?.n?.A, given = B?.grip && B.arms[1] && !B.asleep && deal.A === A; A.pocketing = 1;
  if (given) { const h = before(A, 0, (SHOULDER(A) + SHOULDER(B)) / 2, armLen(A) * .8); holdItem(B, i); B.reach(h, 1, pocket_(B)); A.reach(h, 1, pocket_(A)); await wait(430); holdItem(B, null); B.letGo(); }
  holdItem(A, i); if (!A.grabs?.[1]) A.reach(chest(A), 1, pocket_(A)); A.duckTo = 0; A.feel("happy", 1700); sound("cloth", .4); if (Math.abs(A.face_) > 62) A.face_ = Math.sign(A.face_) * 42; await wait(130); const up = before(A, -.62, SHOULDER(A) + .16, .4 * A.k); A.reach(up); burst(up, "#ffe45e", 18); await wait(720);
  const c = A.card; if (c) { A.reach(pocket_(A)); const k = c.scale.x; await tw(q => c.scale.setScalar(k * (1 - ease(q) * .9)), 330, 80); if (A.card === c) holdItem(A, null); } A.letGo(); A.pocketing = 0;
  const b = document.querySelector(`.item[data-i="${i}"]`); b?.animate?.([{ transform: "scale(.4)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
}
