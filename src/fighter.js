// The visible body of an actor: blended animation, aiming, and hands solved onto whatever weapon is held.
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GUNS } from './weapons.js';
import { meshOf } from './assets.js';
import { clamp, damp, dampAngle, lerp, wrap, box, merge } from './util.js';
const UP = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), e1 = new T.Euler(0, 0, 0, 'YXZ');
const UPPER = /^(spine_02|spine_03|neck|Head|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/, FINGER = /^(index|middle|ring|pinky|thumb)/;
const split = {}; // clips cut in two so legs keep running while the arms do something else
const half = (A, n, up) => split[n + up] || (split[n + up] = (() => { const c = A.clips[n].clone(); c.tracks = c.tracks.filter(t => UPPER.test(t.name) === up); c.name = n + (up ? '_u' : '_l'); return c; })());
export const NAMES = { a: 'Cole Harrow', b: 'Nadia Voss' };
export class Fighter {
  constructor(scene, A, who) {
    this.scene = scene; this.A = A; this.who = who; this.root = clone(who === 'a' ? A.fighterA : A.fighterB); this.B = {}; this.mats = [];
    this.root.traverse(o => { if (o.isBone || o.type === 'Object3D' || o.isBone === undefined) this.B[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); this.tune(o.material); this.mats.push(o.material); } });
    scene.add(this.root); this.mixer = new T.AnimationMixer(this.root); this.act = {}; this.lower = this.upper = null; this.legYaw = 0; this.yaw = 0; this.pitch = 0; this.lean = 0; this.kick = 0; this.hold = new T.Group(); scene.add(this.hold); this.guns = {}; this.recoil = 0; this.w = { gun: 0, sprint: 0, reload: 0, ads: 0 }; this.time = 0; this.flash = 0;
    this.calibrate(); this.axe = meshOf(A.parts.axe, 1.55); const h = this.B.hand_r; h.add(this.axe); this.axe.position.set(.02, .085, .035); this.axe.rotation.set(1.45, 0, 0); this.axe.visible = false;
    this.canopy = this.makeCanopy(); this.canopy.visible = false; scene.add(this.canopy); this.play('Idle_Loop', 'Idle_Loop', 0);
  }
  tune(m) {
    const n = m.name; m.envMapIntensity = 1; m.metalness = 0; if (n === 'hair' || n === 'eyebrows' || n === 'eyelashes') { m.side = T.DoubleSide; m.alphaTest = n === 'hair' ? .35 : .3; m.roughness = .6; }
    if (n === 'eyes') { m.roughness = .12; } if (n === 'skin') { m.roughness = .62; m.color.multiplyScalar(this.who === 'a' ? .74 : .94); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{float nl=dot(normal,directionalLights[0].direction);float wrapL=smoothstep(-.35,.25,nl)*smoothstep(.45,.0,nl);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.55,.13,.07)*wrapL*.22*directionalLights[0].color*.32;}
#endif`); }; }
  }
  calibrate() { // learn from the library's two-handed aiming pose how each palm sits relative to the aim direction
    const a = this.mixer.clipAction(this.A.clips.Pistol_Aim_Neutral); a.play(); this.mixer.update(0); this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.root.updateMatrixWorld(true);
    const inv = new T.Quaternion().setFromAxisAngle(UP, Math.PI).invert(); this.off = {}; for (const s of ['r', 'l']) this.off[s] = inv.clone().multiply(this.B['hand_' + s].getWorldQuaternion(new T.Quaternion()));
    this.curl = {}; for (const n in this.B) if (FINGER.test(n)) this.curl[n] = this.B[n].quaternion.clone(); a.stop(); this.mixer.uncacheAction(this.A.clips.Pistol_Aim_Neutral);
    this.offL2 = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -.55)).multiply(this.off.l);
  }
  makeCanopy() {
    const g = new T.SphereGeometry(2.7, 28, 8, 0, Math.PI * 2, 0, 1.05), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.floor((a + Math.PI) / (Math.PI / 6)) % 2; p.setY(i, p.getY(i) * .72 - Math.abs(Math.sin(a * 6)) * .07); const q = new T.Color(k ? (this.who === 'a' ? 0x59683a : 0xb4562a) : 0xd9cfb8); c.push(q.r, q.g, q.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new T.Group(), m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .72 })); m.position.y = 2.2; m.castShadow = true; o.add(m);
    const l = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; l.push(Math.cos(a) * 2.32, 3.05, Math.sin(a) * 2.32, Math.cos(a) * .16, 0, Math.sin(a) * .1); } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(l, 3)); o.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x2c2a26 }))); return o;
  }
  play(lo, up, fade = .18, ts = 1) {
    const set = (slot, n, u) => { const k = n + u; let a = this.act[k]; if (!a) a = this.act[k] = this.mixer.clipAction(half(this.A, n, u)); if (this[slot] !== a) { a.reset().setEffectiveWeight(1).fadeIn(fade).play(); if (['Jump_Start', 'Death01', 'Slide_Loop'].includes(n)) { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } this[slot]?.fadeOut(fade); this[slot] = a; } a.timeScale = ts; };
    set('lower', lo, false); if (!this.over) set('upper', up, true);
  }
  overlay(n, dur, start = 0) { const c = half(this.A, n, true), k = n + 'o'; let a = this.act[k]; if (!a) { a = this.act[k] = this.mixer.clipAction(c.clone()); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } a.reset(); a.time = start; a.timeScale = (c.duration - start) / dur; a.setEffectiveWeight(1).fadeIn(.08).play(); this.upper?.fadeOut(.08); this.upper = null; this.over?.fadeOut(.08); this.over = a; this.overT = dur; }
  setGun(id) { if (this.gunId === id) return; if (this.gunId) this.guns[this.gunId].visible = false; this.gunId = id; this.w.gun = 0; if (id) { if (!this.guns[id]) { const V = GUNS[id].view, m = meshOf(this.A.parts[id], V.s), g = new T.Group(); m.position.set(-V.grip[0] * V.s, -V.grip[1] * V.s, 0); const r = new T.Group(); r.rotation.y = Math.PI / 2; r.add(m); g.add(r); this.hold.add(g); this.guns[id] = g; } this.guns[id].visible = true; } }
  local(p, out) { const V = GUNS[this.gunId].view; return out.set(0, (p[1] - V.grip[1]) * V.s, -(p[0] - V.grip[0]) * V.s); }
  muzzle(out) { if (!this.gunId) return this.B.hand_r.getWorldPosition(out); return this.local(GUNS[this.gunId].view.muzzle, out).applyQuaternion(this.hold.quaternion).add(this.hold.position); }
  turn(b, q) { b.parent.getWorldQuaternion(q1); q2.copy(q1).invert().multiply(q).multiply(q1); b.quaternion.premultiply(q2); b.updateWorldMatrix(false, true); }
  arm(s, target, handQ, pole, w) {
    const U = this.B['upperarm_' + s], F = this.B['lowerarm_' + s], H = this.B['hand_' + s], S = U.getWorldPosition(v1), E = F.getWorldPosition(v2), W = H.getWorldPosition(v3), a = S.distanceTo(E), b = E.distanceTo(W); const t = v4.copy(target); if (w < 1) t.lerpVectors(W, target, w);
    const d = t.clone().sub(S); const L = clamp(d.length(), .12, (a + b) * .998); d.normalize(); const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), n = v5.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); const el = S.clone().addScaledVector(d, x).addScaledVector(n, h), end = S.clone().addScaledVector(d, L);
    this.turn(U, q3.setFromUnitVectors(E.clone().sub(S).normalize(), el.clone().sub(S).normalize())); F.getWorldPosition(v2); H.getWorldPosition(v3); this.turn(F, q3.setFromUnitVectors(v3.clone().sub(v2).normalize(), end.sub(v2).normalize()));
    F.getWorldQuaternion(q1); const lq = q1.invert().multiply(handQ); H.quaternion.slerp(lq, w); H.updateWorldMatrix(false, true);
  }
  // s: what the actor is doing right now
  update(dt, s) {
    this.time += dt; const B = this.B, sp = Math.hypot(s.vx, s.vz); this.yaw = s.yaw; this.pitch = damp(this.pitch, s.pitch, 30, dt);
    if (this.overT > 0 && (this.overT -= dt) <= 0) { this.over.fadeOut(.15); this.over = null; }
    // legs face the way we travel, torso keeps facing the aim
    let ly = 0, back = false; if (sp > .6 && s.grounded) { ly = wrap(Math.atan2(-s.vx, -s.vz) - s.yaw); if (Math.abs(ly) > 1.75) { back = true; ly = wrap(ly + Math.PI); } ly = clamp(ly, -1.35, 1.35); } this.legYaw = dampAngle(this.legYaw, ly, 12, dt);
    let lo = 'Idle_Loop', ts = 1; if (s.dead) lo = 'Death01'; else if (s.glide || s.drop) lo = 'Jump_Loop'; else if (!s.grounded) lo = s.vy > 3 ? 'Jump_Start' : 'Jump_Loop'; else if (s.slide) lo = 'Slide_Loop'; else if (s.crouch) { lo = sp > .5 ? 'Crouch_Fwd_Loop' : 'Crouch_Idle_Loop'; ts = sp > .5 ? clamp(sp / 1.6, .7, 1.7) : 1; } else if (sp > 5.6 && !back) { lo = 'Sprint_Loop'; ts = sp / 6.6; } else if (sp > 2.2) { lo = 'Jog_Fwd_Loop'; ts = clamp(sp / 4.1, .7, 1.35); } else if (sp > .5) { lo = 'Walk_Loop'; ts = sp / 1.5; } if (s.pose) lo = s.pose;
    this.play(lo, lo, s.dead ? .12 : .18, back ? -ts : ts); this.mixer.update(dt);
    const lean = s.slide || s.dead ? 0 : clamp((this.lastYaw === undefined ? 0 : wrap(s.yaw - this.lastYaw)) / Math.max(dt, .001) * -.012, -.12, .12) * (sp > 5 ? 1 : 0); this.lean = damp(this.lean, lean, 8, dt); this.lastYaw = s.yaw;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw + Math.PI + this.legYaw, this.lean); this.root.updateMatrixWorld(true);
    this.canopy.visible = !!s.glide; if (s.glide) { this.canopy.position.set(s.x, s.y + 1.5, s.z); this.canopy.rotation.set(clamp(-sp * .012, -.2, 0), s.yaw, Math.sin(this.time * 1.3) * .04, 'YXZ'); }
    const armed = this.gunId && !s.dead && !s.pose && !s.drop && !s.glide && !this.over; this.w.gun = damp(this.w.gun, armed ? 1 : 0, 14, dt); this.hold.visible = !!this.gunId && !s.dead && !s.glide && !s.drop && !this.over; this.axe.visible = !!s.axe && !s.dead;
    if (s.dead || s.pose) return;
    const fwd = q3.setFromAxisAngle(UP, -this.legYaw * .34).clone(); for (const n of ['spine_01', 'spine_02', 'spine_03']) this.turn(B[n], fwd);
    const right = v1.set(Math.cos(s.yaw), 0, -Math.sin(s.yaw)).clone(), aimP = armed || s.build ? 1 : .5; const bend = new T.Quaternion().setFromAxisAngle(right, this.pitch * .3 * aimP); this.turn(B.spine_02, bend); this.turn(B.spine_03, bend); this.turn(B.neck_01, new T.Quaternion().setFromAxisAngle(right, this.pitch * .3));
    if (!armed || this.w.gun < .02) return;
    const V = GUNS[this.gunId].view, W = this.w; W.sprint = damp(W.sprint, s.sprint && !s.firing ? 1 : 0, 11, dt); W.reload = damp(W.reload, s.reload ? 1 : 0, 12, dt); W.ads = damp(W.ads, s.ads ? 1 : 0, 14, dt); this.recoil = damp(this.recoil, 0, 13, dt);
    const head = B.Head.getWorldPosition(v2).clone(), Y = q2.setFromAxisAngle(UP, s.yaw).clone(), bob = Math.sin(this.time * (sp > 1 ? 11 : 1.7)) * (sp > 1 ? .008 : .004);
    const p = new T.Vector3(lerp(.13, .075, W.ads) - W.sprint * .06, lerp(-.29, -.16, W.ads) - V.sight * V.s * .6 - W.sprint * .1 - W.reload * .05 + bob, -(.26 - V.back + (V.oneHand ? .16 : 0) - this.recoil * .085 - W.sprint * .02)); const pq = new T.Quaternion().setFromAxisAngle(right, this.pitch);
    p.applyQuaternion(Y).applyQuaternion(pq); const cen = head.add(v3.set(0, -.02, 0)); this.hold.position.copy(cen).add(p);
    e1.set(this.pitch + this.recoil * .1 - W.sprint * .5 + W.reload * (.34 + Math.sin(this.time * 9) * .05), s.yaw + W.sprint * .85 + W.reload * .2, W.reload * -.35 + W.sprint * .15, 'YXZ'); this.hold.quaternion.setFromEuler(e1); this.hold.updateMatrixWorld(true);
    const hq = this.hold.quaternion, wR = this.w.gun; // wrist sits a little behind and below the grip
    const tr = v1.set(.012, V.oneHand ? -.03 : -.012, V.oneHand ? .012 : .058).applyQuaternion(hq).add(this.hold.position).clone(), poleR = new T.Vector3(.75, -1, .25).applyQuaternion(Y), poleL = new T.Vector3(-.7, -1, .1).applyQuaternion(Y);
    const HR = hq.clone().multiply(this.off.r); this.arm('r', tr, HR, poleR, wR);
    const f = this.local(V.fore, new T.Vector3()); if (V.oneHand) f.add(v3.set(-.045, -.035, .02)); else f.add(v3.set(-.025, -.018, .055)); if (s.reload) { const k = Math.sin(clamp(s.reloadK, 0, 1) * Math.PI); f.lerp(v3.set(-.12, -.3, .05), k * .85); } f.applyQuaternion(hq).add(this.hold.position);
    this.arm('l', f, hq.clone().multiply(V.oneHand ? this.off.l : this.offL2), poleL, wR); for (const n in this.curl) B[n].quaternion.slerp(this.curl[n], wR);
  }
  fire() { this.recoil = Math.min(1.6, this.recoil + 1); }
  hit() { this.flash = 1; }
  dispose() { this.scene.remove(this.root, this.hold, this.canopy); }
}
