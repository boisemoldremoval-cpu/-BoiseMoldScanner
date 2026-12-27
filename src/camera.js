// The over-the-shoulder camera. It moves as a small ball, never a point, so no wall edge slips past it; feelers to each side draw it in before a corner arrives.
import * as T from 'three';
import { height } from './terrain.js';
import { clamp, damp, lerp } from './util.js';
const thin = c => c.t === 1 && c.r < .45, X = new T.Vector3(), Y = new T.Vector3(), UP = new T.Vector3(0, 1, 0), B2 = new T.Vector3();
const BALL = .15;
// how far a ball can travel from o along the unit vector d
export function sweep(phys, o, d, max, r = BALL) {
  X.crossVectors(Math.abs(d.y) > .95 ? Y.set(1, 0, 0) : UP, d).normalize(); const u = Y.crossVectors(d, X).clone(), s = X.clone(); let t = max;
  for (const [a, b] of [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) { const h = phys.ray(o.x + s.x * a + u.x * b, o.y + s.y * a + u.y * b, o.z + s.z * a + u.z * b, d.x, d.y, d.z, max + r, thin); if (h) t = Math.min(t, h.t - r); }
  return Math.max(0, t);
}
const inside = (phys, x, y, z, buf) => phys.near(x, z, 1, buf).some(c => phys.sphere(c, x, y, z, .06));
export class Rig {
  constructor() { this.shoulder = 1; this.reset(); }
  reset() { Object.assign(this, { d: null, len: null, side: 0, lift: 0, eye: 1.62, auto: 1, pinch: 0, open: 0, near: false, t: 0 }); }
  swap() { this.shoulder *= -1; this.auto = 1; }
  // smooth trembling instead of random jitter, so a hit rocks the view without scrambling the aim
  shake(e, k, dt) { this.t += dt; const t = this.t * 34; e.x += k * (Math.sin(t) + .5 * Math.sin(t * 2.3 + 1)) * .6; e.y += k * (Math.sin(t * .83 + 2) + .5 * Math.sin(t * 1.9)) * .6; }
  place(cam, phys, p, foot, ads, dt) { // cam already points where the player looks
    const q = cam.quaternion, right = new T.Vector3(1, 0, 0).applyQuaternion(q), back = new T.Vector3(0, 0, 1).applyQuaternion(q), fly = p.state !== 'play';
    this.eye = damp(this.eye, p.crouching ? 1.12 : 1.62, 12, dt); const head = new T.Vector3(foot.x, foot.y + this.eye + (fly ? .7 : .06), foot.z), piv = head.clone();
    // shoulder: slide to the open side when a wall fills the chosen one, but never while aiming
    const want = fly ? 0 : lerp(.64, .53, ads), room = s => sweep(phys, head, B2.copy(right).multiplyScalar(s), want, .2), own = this.shoulder * this.auto;
    if (want) { const a = room(this.shoulder); if (this.auto > 0) { this.pinch = a < .2 && ads < .3 && room(-this.shoulder) > want * .95 ? this.pinch + dt : 0; if (this.pinch > .3) { this.auto = -1; this.open = 0; } } else { this.open = a > want * .95 || room(-this.shoulder) < .2 ? this.open + dt : 0; if (this.open > .7 && ads < .3) { this.auto = 1; this.pinch = 0; } } }
    this.side = damp(this.side, own * want, 11, dt); const sg = this.side < 0 ? -1 : 1; { const m = want ? room(sg) : 0, a = Math.abs(this.side); if (a > m) { const e = damp(a, m, 24, dt); B2.copy(head).addScaledVector(right, sg * e); this.side = sg * (inside(phys, B2.x, B2.y, B2.z, this.buf ||= []) || phys.ray(head.x, head.y, head.z, right.x * sg, right.y * sg, right.z * sg, e + .1) ? m : e); } } piv.addScaledVector(right, this.side);
    // boom length: solid walls stop it at once, feelers and tree trunks only ease it in
    const len = fly ? 6.5 : lerp(p.build ? 3.6 : p.sprinting ? 3.05 : 2.8, 1.45, ads); this.len = damp(this.len ?? len, len, ads > .05 ? 13 : 5, dt); const hard = sweep(phys, piv, back, this.len); let soft = hard;
    for (const [a, w] of [[.22, .5], [-.22, .5], [.45, .22], [-.45, .22]]) { B2.copy(back).multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a)); const h = phys.ray(piv.x, piv.y, piv.z, B2.x, B2.y, B2.z, this.len + .2, thin); if (h) soft = Math.min(soft, lerp(this.len, Math.max(.5, h.t - .2), w)); }
    const trunk = phys.ray(piv.x, piv.y, piv.z, back.x, back.y, back.z, this.len + .25, c => !thin(c)); if (trunk?.c && this.d !== null && Math.abs(this.d - trunk.t - .2) < .75) this.d = Math.min(this.d, Math.max(.45, trunk.t - .2)); if (trunk?.c) soft = Math.min(soft, Math.max(.45, trunk.t - .25));
    if (this.d === null) this.d = Math.min(hard, soft); else { let e = damp(this.d, soft, soft < this.d ? 14 : 5, dt); if (e > hard) { e = damp(Math.min(this.d, this.len), hard, 26, dt); B2.copy(piv).addScaledVector(back, e); if (e - hard < .3 || B2.y < height(B2.x, B2.z) + .2 || inside(phys, B2.x, B2.y, B2.z, this.buf ||= [])) e = hard; } this.d = e; } // a corner swinging in behind is a quick glide, not a cut, as long as the glide stays in open air
    const c = cam.position.copy(piv).addScaledVector(back, this.d);
    // squeezed against a wall: rise a little, to look over the shoulder and not through the head
    const up = fly ? 0 : clamp(1 - this.d / 1.2, 0, 1) * .26; this.lift = damp(this.lift, up, 9, dt); if (this.lift > .005) c.y += sweep(phys, c, UP, this.lift);
    for (let i = 0; i < 3; i++) { let any = false; for (const o of phys.near(c.x, c.z, 1, this.buf ||= [])) { if (thin(o)) continue; const n = phys.sphere(o, c.x, c.y, c.z, BALL - .01); if (n && n[3] < .4) { c.x += n[0] * n[3]; c.y += n[1] * n[3]; c.z += n[2] * n[3]; any = true; } } if (!any) break; }
    c.y = Math.max(c.y, height(c.x, c.z) + .18); const gap = c.distanceTo(head); this.near = gap < (this.near ? .66 : .52); return !this.near;
  }
}
