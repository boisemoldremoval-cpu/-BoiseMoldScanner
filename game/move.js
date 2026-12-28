// How bodies move: feet that stay where they are put, knees that bend, skates that roll, and hands
// that reach for the real place of a thing, take it, show it, hand it over or put it in a pocket.
"use strict";
const ease = k => k * k * (3 - 2 * k), towards = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau));
// One step of this length, in room units, for the speed someone is moving at. Everything else follows from it.
const stepOf = A => { const v = Math.max(.08, A.speed || .2) * 10; return v / (A.skate ? 1.5 + v * .06 : 3.5 + v * .24); }, stride = A => Math.PI / stepOf(A);

Actor.prototype.legStep = function (dt, t) {
  const G = this.legs[0], T = -G.shin.position.y, Q = -G.foot.position.y, L = T + Q, W = this.walk, k = this.k || 1;
  this.duck = towards(this.duck || 0, this.duckTo || 0, dt, 85);
  const S = this.S_ = towards(this.S_ || stepOf(this), stepOf(this), dt, 60) / k, E = Math.min(L * 1.02, S * 1.16), duty = E / (2 * S), fl = Math.max(0, .5 - duty) * 2, C = this.gait / 6.28318, foot = [];
  let need = 0; const shuffle = clamp(Math.abs(this.rv) * 6 - .25, 0, 1) * (1 - W);
  for (let i = 0; i < 2; i++) {
    const p = (((C + i / 2) % 1) + 1) % 1; let z, y = 0, a = 0, out = 0;
    if (this.skate) { // one leg carries, the other pushes out and swings back under
      if (p < .5) z = lerp(.16, -.06, p * 2) * L; else if (p < .82) { const u = ease((p - .5) / .32); z = lerp(-.06, -.62, u) * L; out = u * .5; a = u * 16; y = u * .03 * L; } else { const u = ease((p - .82) / .18); z = lerp(-.62, .16, u) * L; out = .5 * (1 - u); y = Math.sin(u * Math.PI) * .24 * L; a = 16 * (1 - u); }
    } else if (p < duty) { const u = p / duty; z = E / 2 - E * u; a = u < .16 ? -14 * (1 - u / .16) : u > .62 ? 34 * ease((u - .62) / .38) : 0; y = Math.max(0, a) / 34 * .075 * L; if (p < duty) need = Math.max(need, L - Math.sqrt(Math.max(.2, L * L - z * z)) - y * .8); }
    else { const u = (p - duty) / (1 - duty), m = -E / duty * (1 - duty) * .55, u2 = u * u, u3 = u2 * u; z = (2 * u3 - 3 * u2 + 1) * -E / 2 + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * E / 2 + (u3 - u2) * m; y = Math.sin(Math.PI * u ** .8) * (.13 + fl * .5) * L + .075 * L * (1 - u); a = lerp(40, -14, ease(Math.min(1, u * 1.25))); }
    foot.push([z, y, a, out]);
  }
  const beat = Math.cos(2 * (this.gait - duty * Math.PI)); // lowest as a foot takes the weight, highest between steps
  const want = W * (this.skate ? -.13 * L + .02 * L * beat : -need - .02 * L + fl * L * .2 * (1 - beat) / 2 - fl * .05 * L) - this.duck * .44 * L - .008 * L; this.hipY = towards(this.hipY || 0, want, dt, 26);
  const sway = (this.skate ? .1 : .035) * Math.sin(this.gait) * W * (this.style || 1); this.body.position.set(sway, this.hipY, 0);
  const lk = this.leanK || 0, idle = this.stance ? 1 - W : 0, hipX = lk * .05 * idle * (1 - this.duck); this.body.position.x += hipX; this.bod.rotation.z += lk * .045 * idle;
  if (this.skate) { this.body.rotation.z += -Math.sin(this.gait) * .07 * W; this.bod.rotation.x += .17 * W; }
  this.bod.rotation.x += this.duck * .42; if (fl) this.bod.rotation.x += fl * .1 * W;
  for (const [i, l] of this.legs.entries()) {
    const [fz, fy, fa, out] = foot[i], S_ = i ? -1 : 1, free = Math.max(0, S_ * lk) * idle, z = fz * W + free * .07 * L + this.duck * (i ? .1 : -.12) * L, y = fy * W + shuffle * Math.max(0, Math.sin(t * .021 + i * Math.PI)) * .13 * L, h = Math.max(.12 * L, L + this.hipY - y), d = clamp(Math.hypot(z, h), .3 * L, L * .9995);
    const knee = Math.PI - Math.acos(clamp((T * T + Q * Q - d * d) / (2 * T * Q), -1, 1)), hip = Math.atan2(z, h) + Math.acos(clamp((T * T + d * d - Q * Q) / (2 * T * d), -1, 1));
    l.leg.rotation.x = -hip; l.shin.rotation.x = knee; l.foot.rotation.x = hip - knee + (fa * W) * D + (this.tap && !i ? Math.max(0, Math.sin(t * .012)) * -.35 : 0);
    l.leg.rotation.z = S_ * (.035 * idle + out * W * .8 + this.duck * .2) - (out ? 0 : (sway + hipX) / L);
  }
};
// ---------- hands
const palm = a => { const f = -a.hand.position.y + .14; return [-a.fore.position.y, f]; }, armLen = A => { const [u, f] = palm(A.arms[1]); return (u + f) * A.k; };
const DOWN = new THREE.Vector3(), Quat = new THREE.Group().quaternion.constructor, AIMQ = new Quat(), upQ = new Quat();
Actor.prototype.reach = function (p, i = 1, from) { if (!this.arms[i]) return; this.grabs ||= []; const g = this.grabs[i]; if (g) { g.goal = p.clone(); g.on = 1; g.sw = 0; } else this.grabs[i] = { p: (from || p).clone(), goal: p.clone(), w: 0, on: 1 }; };
Actor.prototype.letGo = function (i) { for (const [n, g] of (this.grabs || []).entries()) if (g && (i === undefined || i === n)) g.on = 0; };
Actor.prototype.armStep = function (dt) {
  if (!this.grabs) return; for (const [i, g] of this.grabs.entries()) { if (!g) continue; g.w = towards(g.w, g.on, dt, g.on ? 80 : 130); if (!g.on && g.w < .02) { this.grabs[i] = null; if (this.give) { this.arms[i].arm.scale.y = this.arms[i].hand.scale.y = 1; } continue; } g.p.lerp(g.goal, 1 - Math.exp(-dt / 95)); const a = this.arms[i], [u, f] = palm(a);
    this.bod.updateWorldMatrix(true, false); const v = this.bod.worldToLocal(g.p.clone()).sub(a.arm.position), v0 = v.length(), d = clamp(v0, Math.abs(u - f) + .06, (u + f) * .985), k = Math.PI - Math.acos(clamp((u * u + f * f - d * d) / (2 * u * f), -1, 1));
    DOWN.set(0, -u - f * Math.cos(k), f * Math.sin(k)).normalize(); AIMQ.setFromUnitVectors(DOWN, v.normalize()); if (g.sw) AIMQ.premultiply(upQ.setFromAxisAngle(v, (i ? -1 : 1) * g.sw)); if (this.give) { const st = 1 + (clamp(v0 / ((u + f) * .985), 1, this.give) - 1) * g.w; a.arm.scale.y = st; a.hand.scale.y = 1 / st; } a.arm.quaternion.slerp(AIMQ, g.w); a.fore.rotation.x = lerp(a.fore.rotation.x, -k, g.w); a.fore.rotation.z *= 1 - g.w; a.hand.rotation.x = lerp(a.hand.rotation.x, -.25, g.w); }
  for (const c of [this.card, this.card2]) if (c) { c.parent.updateWorldMatrix(true, false); c.quaternion.copy(c.parent.getWorldQuaternion(upQ).invert()); } // whatever is held stays the right way up
};
const HELD = .5; function holdItem(A, i, k = HELD) { if (!A?.grip) return; if (A.card) { A.grip.remove(A.card); free(A.card); A.card = null; } if (i) { A.card = grp(null, itemModel(i)); A.card.scale.setScalar(k / A.k); A.grip.add(A.card); } }
// A point in front of someone, measured from the way they face: sideways, height, forward
const before = (A, x, y, z) => { const r = A.face_ * D, p = posOf(A); return V3(p.x + Math.cos(r) * x + Math.sin(r) * z, y, p.z - Math.sin(r) * x + Math.cos(r) * z); };
const SHOULDER = A => (A.bod.position.y + (A.arms[1]?.arm.position.y || .7)) * A.k, pocket_ = A => before(A, -.3, A.bod.position.y * A.k + .1, .12), chest = A => before(A, -.12, SHOULDER(A) + .02, .55 * A.k);

// Walks a hero a step or two nearer without changing where the story says they are
function shiftTo(A, x, z, ms = 0) { if (!can()) { A.off = null; return Promise.resolve(); } const [a, b] = A.off || [0, 0], d = Math.hypot(x - a, z - b); if (d < .03) return Promise.resolve(); const T = ms || 170 + d * 300; let u = 0, k0 = 0; A.speed = d / T * 100;
  return new Promise(done => { A.step_ = dt => { u += dt; const k = ease(Math.min(1, u / T)); A.off = [lerp(a, x, k), lerp(b, z, k)]; A.gait += d * (k - k0) * stride(A); k0 = k; A.walk = lerp(A.walk, u < T * .85 ? .9 : 0, .22); stand(A.who); if (u >= T) { A.step_ = null; A.speed = 0; A.walk = 0; if (!x && !z) A.off = null; done(); } }; A.stepDone = done; }); }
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
    else { A.reach(to.clone()); await wait(230); touch(p.id, S.hero); } await wait(260);
  } else if (v === "take" || v === "use" || BODY[v]) {
    if (n.A && v === "take") { A.face_ = headingTo(A, to); await wait(120); }
    await goReach(A, to, who); A.reach(to, 1, before(A, -.25, .9 * A.k, .3)); if (v === "use" && !who) A.reach(to.clone().add(V3(.16, 0, 0)), 0, before(A, .25, .9 * A.k, .3)); await wait(270); if (BODY[v]) { await heave(v, p.id); A.letGo(); return; } touch(p.id, S.hero); deal = { A, n, to }; await wait(170);
  } else { A.face_ = headingTo(A, to, v === "talk" ? 74 : 100); if (to.y < .7 && v === "look") A.duckTo = .35; await wait(v === "talk" ? 90 : 210); }
}
function lost(i) { // the thing in your hand has just been used up: somebody takes it, or it goes into whatever it was used on
  const d = deal; if (!d || d.item !== i || d.gone || !d.A.card || !can()) return; d.gone = 1; const B = d.n?.A, C = d.A;
  if (B?.grip && B.arms[1]) { holdItem(C, null); holdItem(B, i); C.letGo(); sound("pick", .4, 1.1); setTimeout(() => { B.reach(chest(B)); B.move("nod"); setTimeout(() => { stow(B, () => B.letGo()); }, 900); }, 120); }
  else { const c = C.card, at = c.getWorldPosition(V3()), k = c.getWorldScale(V3()).x, m = grp(null, itemModel(i)); holdItem(C, null); scene.add(m); m.position.copy(at); burst(d.to.clone().add(V3(0, .1, .3)), "#ffe45e", 16); tw(q => { m.position.lerpVectors(at, d.to, ease(q)); m.position.y += Math.sin(q * Math.PI) * .22; m.scale.setScalar(Math.max(.01, k * (1 - q * q))); m.rotation.z = q * 3; if (q >= 1) { scene.remove(m); free(m); } }, 380); C.letGo(); }
}
async function gain(i, A) { // a new thing: grab it, hold it up for a proud look, then pocket it
  A.quit();  const B = deal?.n?.A, given = B?.grip && B.arms[1] && !B.asleep && deal.A === A; A.pocketing = 1;
  if (given) { const h = before(A, 0, (SHOULDER(A) + SHOULDER(B)) / 2, armLen(A) * .8); holdItem(B, i); B.reach(h, 1, pocket_(B)); A.reach(h, 1, pocket_(A)); await wait(430); holdItem(B, null); B.letGo(); }
  holdItem(A, i); if (!A.grabs?.[1]) A.reach(chest(A), 1, pocket_(A)); A.duckTo = 0; A.feel("happy", 1700); sound("cloth", .4); if (Math.abs(A.face_) > 62) A.face_ = Math.sign(A.face_) * 42; await wait(130); const up = before(A, -.62, SHOULDER(A) + .16, .4 * A.k); A.reach(up); burst(up, "#ffe45e", 18); await wait(720);
  const c = A.card; if (c) { A.reach(pocket_(A)); const k = c.scale.x; await tw(q => c.scale.setScalar(k * (1 - ease(q) * .9)), 330, 80); if (A.card === c) holdItem(A, null); } A.letGo(); A.pocketing = 0;
  const b = document.querySelector(`.item[data-i="${i}"]`); b?.animate?.([{ transform: "scale(.4)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
}
async function meld(a, b) { // two things, two hands, one idea
  if (!can()) return; const A = heroA[S.hero]; if (!A?.grip) return; A.strike("rest"); A.face_ = clamp(A.face_, -24, 24); holdItem(A, a, .44); const c2 = A.card2 = grp([0, -.2, .1], itemModel(b)); c2.scale.setScalar(.44 / A.k); A.arms[0].hand.add(c2); const y = SHOULDER(A) - .02, z = .52 * A.k;
  A.reach(before(A, -.5, y, z), 1, pocket_(A)); A.reach(before(A, .5, y, z), 0, before(A, .3, .8, .1)); await wait(420); for (let i = 0; i < 2; i++) { A.reach(before(A, -.13, y, z)); A.reach(before(A, .13, y, z), 0); await wait(170); burst(before(A, 0, y, z + .1), "#ffe45e", 12); if (!i) { A.reach(before(A, -.32, y, z)); A.reach(before(A, .32, y, z), 0); await wait(170); } }
  A.arms[0].hand.remove(c2); free(c2); A.card2 = null; holdItem(A, null); A.letGo(); }
