// Rules shared by the player and the rival: movement, health, inventory, shooting, harvesting and building.
import * as T from 'three';
import { height, LAVA_R, LAVA_Y, SEA } from './terrain.js';
import { GUNS, RARITY, ITEMS, AMMO, gun, stack } from './weapons.js';
import { MATS } from './building.js';
import { clamp, damp, rand } from './util.js';
const v = new T.Vector3(), o3 = new T.Vector3(), m3 = new T.Vector3();
export class Actor {
  constructor(game, who, isBot) { Object.assign(this, { game, who, isBot }); this.pos = new T.Vector3(); this.prev = new T.Vector3(); this.vel = new T.Vector3(); this.in = { x: 0, z: 0 }; this.reset(); }
  reset() {
    Object.assign(this, { hp: 100, armor: 0, yaw: 0, pitch: 0, state: 'play', grounded: false, crouching: false, slideT: 0, slots: [null, null, null, null, null], cur: -1, last: 0, cd: 0, reloadT: 0, bloom: 0, use: null, swing: 0, coyote: 0, build: null, mat: 'timber', dead: false, adsK: 0, air: 0, stepD: 0, drawT: 0, pumpT: 0, lastHit: -9, emote: null, triggerHeld: false, buildCd: 0, floor: null, regen: 0, jumpBuf: 0, fireBuf: 0 });
    this.mats = { timber: 0, stone: 0, alloy: 0 }; this.ammo = { light: 0, heavy: 0, shell: 0 }; this.vel.set(0, 0, 0); this.in = { x: 0, z: 0 }; this.stats ||= { dmg: 0, shots: 0, hits: 0, built: 0, heads: 0 };
  }
  get item() { return this.cur >= 0 ? this.slots[this.cur] : null; }
  get gun() { return this.item?.gun ? GUNS[this.item.gun] : null; }
  get eye() { return this.crouching ? 1.02 : 1.58; }
  get sprinting() { return this.in.sprint && this.in.z > .3 && !this.in.ads && !this.crouching && !this.use && !this.triggerHeld && this.grounded; }
  dir(out, spread = 0) { const p = this.pitch + (spread ? (Math.random() + Math.random() - 1) * spread : 0), y = this.yaw + (spread ? (Math.random() + Math.random() - 1) * spread : 0), c = Math.cos(p); return out.set(-Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c); }
  select(i) { if (i === this.cur && !this.build) return; if (i >= 0 && !this.slots[i]) return; if (this.cur >= 0 && this.cur !== i) this.last = this.cur; this.cur = i; this.build = null; this.reloadT = 0; this.use = null; this.drawT = .28; this.cd = Math.max(this.cd, .25); this.snd('equip', .35, 1.1); this.game.dirty = true; }
  snd(n, vol = 1, rate = 1, far, wet) { this.game.audio.at(n, this.pos.x, this.pos.y + 1, this.pos.z, vol, rate, far, wet); }
  // ---- inventory
  take(it) { // returns what is left on the ground, or null
    if (it.ammo) { this.ammo[it.ammo] = Math.min(AMMO[it.ammo].max, this.ammo[it.ammo] + it.n); return null; }
    if (it.item) { const s = this.slots.find(q => q?.item === it.item && q.n < ITEMS[it.item].stack); if (s) { const n = Math.min(it.n, ITEMS[it.item].stack - s.n); s.n += n; it.n -= n; if (!it.n) return null; } }
    let i = this.slots.indexOf(null); if (i < 0) { if (this.cur < 0) return it; i = this.cur; const old = this.slots[i]; this.slots[i] = it; this.reloadT = 0; this.use = null; this.game.drop(old, this.pos.x, this.pos.y + 1, this.pos.z, this.yaw); return null; }
    this.slots[i] = it; if (this.cur < 0 && it.gun && !this.swing) this.select(i); return null;
  }
  reload() { const g = this.gun, it = this.item; if (!g || this.reloadT > 0 || it.mag >= g.mag || !this.ammo[g.ammo]) return; this.reloadT = g.reload; this.use = null; this.snd(g.shells ? 'pump' : it.gun === 'smg' ? 'reload2' : 'reload', .7, g.shells ? 1.25 : 1.55 / g.reload * 1.1); }
  startUse() { const it = this.item, d = it?.item && ITEMS[it.item]; if (!d || d.frag || this.use) return false; if ((d.hp && this.hp >= d.cap) || (d.armor && this.armor >= d.cap)) { if (!this.isBot) this.game.hud.toast(d.hp ? 'Health is already full' : 'Armor is already full'); return false; } this.use = { t: d.time, d, it }; this.snd('cloth', .7); return true; }
  throwFrag() { const it = this.item; if (this.cd > 0) return; this.cd = .9; it.n--; if (this.body) { this.body.release = .56; this.body.overlay('OverhandThrow', .8, .25); } this.snd('cloth', .9, .9); setTimeout(() => { if (this.dead) return; this.dir(v); const h = this.body ? this.body.palm('r', o3, .03) : o3.set(this.pos.x, this.pos.y + this.eye, this.pos.z); if (this.game.phys.ray(this.pos.x, this.pos.y + this.eye, this.pos.z, v.x, v.y, v.z, .9)) h.set(this.pos.x, this.pos.y + this.eye, this.pos.z); this.game.throwFrag(this, h.x, h.y, h.z, v.x * 17 + this.vel.x * .4, v.y * 17 + 4.2, v.z * 17 + this.vel.z * .4); }, 240); if (!it.n) { this.slots[this.cur] = null; setTimeout(() => { if (!this.item) this.select(this.slots.findIndex(s => s?.gun)); }, 500); } this.game.dirty = true; }
  // ---- damage
  hurt(d, from, head, kind = 'gun') {
    if (this.dead || this.game.phase !== 'fight') return; const g = this.game; let a = 0; if (kind !== 'ash') { a = Math.min(this.armor, d); this.armor -= a; } const broke = a > 0 && this.armor <= 0; this.hp -= d - a; this.lastHit = g.time; if (this.use && d > 0 && kind === 'gun') this.use = this.use; this.body?.hit();
    if (from && from !== this) { from.stats.dmg += d; g.onDamage(from, this, d, head, a > 0, broke); } g.onHurt(this, d, from, kind); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.vel.x *= .3; this.vel.z *= .3; g.onDeath(this, from, kind); }
  }
  // ---- firing
  shoot() {
    const it = this.item, g = this.gun, G = this.game; if (this.cd > 0 || this.reloadT > (g.shells ? 0 : 0) && !(g.shells && it.mag > 0)) return false; if (it.mag <= 0) { if (this.ammo[g.ammo]) this.reload(); else if (!this.triggerHeld) { this.snd('hit', .5, .7); if (!this.isBot) G.hud.toast('Out of ' + AMMO[g.ammo].name.toLowerCase()); } return false; }
    this.reloadT = 0; it.mag--; this.cd = 1 / g.rate; this.stats.shots++; const ads = this.adsK > .6; let sp = (ads ? g.ads : g.spread) + this.bloom; const sv = Math.hypot(this.vel.x, this.vel.z); if (!g.pellets) { sp += sv * (ads ? .0008 : .003); if (!this.grounded) sp += .03; if (this.crouching) sp *= .7; } this.bloom = Math.min(.05, this.bloom + g.bloom);
    const ends = []; const muzzle = this.body.muzzle(m3).clone(), o = o3.set(this.pos.x, this.pos.y + this.eye, this.pos.z).clone(), base = new T.Vector3(); if (this.aim) base.copy(this.aim).sub(o).normalize(); else this.dir(base); let hitAny = false, tot = 0, head = false, vic = null;
    for (let p = 0; p < (g.pellets || 1); p++) {
      const d = base.clone(), a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * sp, side = new T.Vector3(-d.z, 0, d.x).normalize(), up = side.clone().cross(d); d.addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize(); const h = G.cast(o, d, 260, this); const end = h ? v.set(h.x, h.y, h.z).clone() : o.clone().addScaledVector(d, 160); if (p % 3 === 0) { G.fx.tracer(muzzle, end); ends.push(...end.toArray().map(q => Math.round(q * 10) / 10)); }
      if (!h) continue; const fall = h.t > g.far ? Math.max(.35, 1 - (h.t - g.far) / (g.far * 1.6)) : 1, dm = g.dmg * RARITY[it.rar].k * fall;
      if (h.actor) { hitAny = true; vic = h.actor; tot += dm * (h.head ? g.head : 1); head ||= h.head; G.fx.hitActor(h.x, h.y, h.z, h.actor.armor > 0); }
      else { const ow = h.c?.owner; if (ow?.isPiece) { G.hitPiece(ow, g.struct * RARITY[it.rar].k, this); G.fx.impact(h, ow.mat === 'tile' ? 'stone' : ow.mat); if (p === 0) G.audio.at(ow.mat === 'timber' ? 'wood2' : ow.mat === 'alloy' ? 'metal2' : 'stone1', h.x, h.y, h.z, .35, rand(1, 1.3)); } else if (ow?.prop) { G.hitProp(ow, g.struct * .6, this); G.fx.impact(h, ow.gives); } else if (ow?.target) G.bot.struck(ow, dm, h, g.head); else G.fx.impact(h, h.c ? 'timber' : 'dirt'); }
    }
    if (vic) { this.stats.hits++; if (head) this.stats.heads++; vic.hurt(Math.max(1, Math.round(tot * (this.isBot ? G.bot.soft : 1))), this, head); } if (!this.isBot) { G.bot.shot?.(); G.net?.send(['sh', Object.keys(GUNS).indexOf(it.gun), ...ends]); }
    this.dir(v); G.fx.muzzle(muzzle, base, g.pellets || g.scope ? 1.7 : it.gun === 'rifle' ? 1.1 : .8); if (!g.pellets) G.fx.shell(this.pos.x, this.pos.y + this.eye - .1, this.pos.z, this.yaw); this.body.fire(); this.snd(g.snd, g.pellets || g.scope ? 1.1 : .75, rand(.96, 1.05), 170, .5); G.audio.thump(this.pos.x, this.pos.y, this.pos.z, g.pellets || g.scope ? 1.3 : .6); if (g.pellets || g.scope) this.pumpT = .32; G.onShot(this, g); G.dirty = true; return true;
  }
  melee() { // hatchet: harvest, break builds, or a desperate hit
    if (this.cd > 0) return; this.cd = .52; this.swing = .5; this.body.overlay('OverhandThrow', .87, .2, .64); this.snd('cloth', .5, 1.4); this.hitT = .2; if (!this.isBot) this.game.net?.send(['me']);
  }
  meleeHit() {
    const G = this.game, o = o3.set(this.pos.x, this.pos.y + this.eye, this.pos.z); let h = null; const dirs = this.aim ? [v.copy(this.aim).sub(o).normalize().clone()] : [this.dir(v).clone()]; const f = this.dir(new T.Vector3()); f.y = 0; f.normalize(); dirs.push(f, f.clone().setY(-.45).normalize(), f.clone().setY(-.9).normalize()); for (const d of dirs) { h = G.cast(o, d, 2.7, this); if (h && (h.actor || h.c)) break; } if (!h) return;
    if (h.actor) { h.actor.hurt(22, this, false); G.fx.hitActor(h.x, h.y, h.z); this.snd('chop', .8); return; } const ow = h.c?.owner; if (!ow || (!ow.isPiece && !ow.prop)) { G.fx.impact(h, 'dirt'); return; }
    const m = ow.isPiece ? (ow.mat === 'tile' ? 'stone' : ow.mat) : ow.gives; G.fx.impact(h, m); this.snd(m === 'timber' ? 'chop' : m === 'stone' ? 'stone1' : 'metal1', .8, rand(.9, 1.15)); let amt = 0;
    if (ow.isPiece) { G.hitPiece(ow, 55, this); if (ow.owner !== this) amt = 8; } else { const crit = Math.random() < .3; if (G.hitProp(ow, crit ? 100 : 55, this)) { this.snd('break1', .8); G.fx.debris(ow.x, ow.y + 1, ow.z, MATS[m].color, 8, .6); } amt = ow.amt * (crit ? 2 : 1); }
    if (amt) { this.mats[m] = Math.min(999, this.mats[m] + amt); if (!this.isBot) G.hud.gain(MATS[m].name, amt); G.dirty = true; }
  }
  tryBuild(kind, yaw = this.yaw, pitch = this.pitch) {
    const G = this.game, B = G.building; if (this.buildCd > 0) return false; if (!this.isBot && G.input.touch) this.mat = ['timber', 'stone', 'alloy'].reduce((a, b) => this.mats[b] > this.mats[a] ? b : a); let m = this.mat; // on a phone, build with whatever there is most of
    if (this.mats[m] < 10) { m = ['timber', 'stone', 'alloy'].find(k => this.mats[k] >= 10); if (!m) { if (!this.isBot && !this.warned) { G.hud.toast('Not enough materials: harvest with the hatchet'); G.audio.play('error', .4); this.warned = 1; setTimeout(() => this.warned = 0, 1500); } return false; } this.mat = m; }
    const s = B.target(this, kind, yaw, pitch); if (s.bad) return false; const p = B.place(s, m, this); if (!p) return false; this.mats[m] -= 10; this.stats.built++; this.body?.push(); this.buildCd = .09; G.dirty = true; G.version++;
    G.lift(s); if (!this.isBot) G.net?.send(['bp', ['wall', 'ramp', 'floor', 'roof'].indexOf(kind), s.ax === 'x' ? 1 : 0, s.i, s.j, s.l, s.dir || 0, ['timber', 'stone', 'alloy'].indexOf(m)]); return true;
  }
  // ---- one fixed simulation step
  step(dt) {
    const I = this.in, G = this.game; this.prev.copy(this.pos); this.cd = Math.max(0, this.cd - dt); this.buildCd = Math.max(0, this.buildCd - dt); this.drawT = Math.max(0, this.drawT - dt); this.swing = Math.max(0, this.swing - dt); this.bloom = damp(this.bloom, 0, 7, dt);
    if (this.hitT > 0 && (this.hitT -= dt) <= 0 && !this.dead) this.meleeHit(); if (this.pumpT > 0 && (this.pumpT -= dt) <= 0) this.snd('pump', .6);
    if (this.dead) { this.vel.y -= 22 * dt; this.vel.x *= .94; this.vel.z *= .94; G.phys.move(this, dt); return; }
    if (this.state === 'drop' || this.state === 'glide') return this.fly(dt);
    const g = this.gun; this.adsK = damp(this.adsK, I.ads && g && !this.build && !this.reloadT ? 1 : 0, 16, dt);
    // crouch and slide
    if (I.crouch && !this.wasCrouch && this.grounded && Math.hypot(this.vel.x, this.vel.z) > 5.6) { this.slideT = .75; const k = 9.4 / Math.hypot(this.vel.x, this.vel.z); this.vel.x *= k; this.vel.z *= k; this.snd('cloth', .8, .8); } this.wasCrouch = I.crouch;
    if (this.slideT > 0) { this.slideT -= dt; if (!I.crouch || !this.grounded && this.slideT < .5) this.slideT = 0; } const want = I.crouch || this.slideT > 0; if (this.crouching && !want) { if (!G.phys.ray(this.pos.x, this.pos.y + 1, this.pos.z, 0, 1, 0, .85)) this.crouching = false; } else this.crouching = want;
    // run
    const wet = this.pos.y < SEA - .35 ? .55 : 1; let sp = this.crouching ? 2.5 : this.sprinting ? 6.9 : 4.5; if (this.adsK > .5) sp = Math.min(sp, 2.9); if (this.use) sp = Math.min(sp, 2.6); sp *= wet; const l = Math.hypot(I.x, I.z), s = Math.sin(this.yaw), c = Math.cos(this.yaw), ix = l > 1 ? I.x / l : I.x, iz = l > 1 ? I.z / l : I.z, tx = (ix * c - iz * s) * sp, tz = (-ix * s - iz * c) * sp;
    if (this.slideT > 0) { const k = Math.exp(-dt * .9); this.vel.x *= k; this.vel.z *= k; } else { const k = this.grounded ? 13 : 3.2; if (this.grounded || l > .1) { this.vel.x = damp(this.vel.x, tx, k, dt); this.vel.z = damp(this.vel.z, tz, k, dt); } }
    this.coyote = this.grounded ? .1 : this.coyote - dt; this.jumpBuf = I.jump && !this.jumpHeld ? .13 : this.jumpBuf - dt; if (this.jumpBuf > 0 && this.coyote > 0) { this.jumpBuf = 0; this.vel.y = 8.4; this.grounded = false; this.coyote = 0; this.slideT = 0; this.snd('cloth', .4, 1.3); } this.jumpHeld = I.jump;
    this.vel.y -= 22 * dt; const fall = this.vel.y, was = this.grounded; G.phys.move(this, dt);
    if (this.grounded && !was) { if (fall < -7) this.snd('step0', Math.min(1.2, -fall * .08), .8); if (fall < -17.5) this.hurt(Math.round((-fall - 17.5) * 7), null, false, 'fall'); } if (this.grounded) { this.stepD += Math.hypot(this.vel.x, this.vel.z) * dt; if (this.stepD > (this.sprinting ? 2.5 : 1.9) && !this.slideT) { this.stepD = 0; const f = this.floor?.owner, m = f?.mat; this.snd(m === 'alloy' ? 'metal2' : m ? 'wood2' : 'step' + (Math.random() * 4 | 0) * 2, (this.crouching ? .08 : m ? .16 : .42) * (this.isBot ? 1.5 : 1), rand(.9, 1.15), 34); if (this.pos.y < SEA) this.snd('splash', .25, 1.4); } }
    const r = Math.hypot(this.pos.x, this.pos.z); if (r > 84) { this.pos.x *= 84 / r; this.pos.z *= 84 / r; } if (this.pos.y < -3) this.pos.y = -3;
    if (r < LAVA_R + .4 && this.pos.y < LAVA_Y + .25) { this.lavaT = (this.lavaT || 0) - dt; if (this.lavaT <= 0) { this.lavaT = .5; this.vel.y = 9; this.hurt(20, null, false, 'lava'); this.snd('boom2', .3, 2); } }
    for (const q of G.world.vents) if (Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 1.25 && this.pos.y - q.y < .8) { this.vel.y = 21; const k = 4 / Math.max(1, r); this.vel.x += -this.pos.x * k * .3; this.vel.z += -this.pos.z * k * .3; this.launched = true; this.snd('spring', .9, .7); this.snd('boom2', .5, 1.5); G.fx.puff(q.x, q.y + .3, q.z, 16, [.8, .76, .7], { up: 4, s0: .6, s1: 3, a: .4 }); } if (this.launched && this.vel.y < 1) { this.launched = false; if (this.pos.y - height(this.pos.x, this.pos.z) > 5) { this.state = 'glide'; this.snd('cloth', 1, .7); return; } } if (this.grounded) this.launched = false;
    // reload and item timers
    if (this.reloadT > 0 && this.gun === g && g && (this.reloadT -= dt) <= 0) { const it = this.item, n = g.shells ? 1 : Math.min(g.mag - it.mag, this.ammo[g.ammo]); it.mag += n; this.ammo[g.ammo] -= n; this.reloadT = 0; G.dirty = true; if (g.shells && it.mag < g.mag && this.ammo[g.ammo] && !I.fire) this.reload(); }
    if (this.use) { if (this.item !== this.use.it) this.use = null; else if ((this.use.t -= dt) <= 0) { const { d, it } = this.use; if (d.hp) this.hp = Math.min(d.cap, this.hp + d.hp); else this.armor = Math.min(d.cap, this.armor + d.armor); this.snd(d.hp ? 'confirm' : 'metal1', .5); if (--it.n <= 0) { this.slots[this.cur] = null; this.use = null; this.select(this.slots.findIndex(q => q?.gun)); } this.use = null; G.dirty = true; } }
    // hands
    this.fireBuf = I.fire && !this.triggerHeld ? .22 : this.fireBuf - dt; // a click a touch early, while the pump cycles or the gun comes up, still fires
    if (this.build) { if (I.fire && this.tryBuild(this.build)) { } this.fireBuf = 0; } else if ((I.fire || g && this.fireBuf > 0) && this.drawT <= 0) { if (this.cur < 0) this.melee(); else if (g) { if (g.auto || this.fireBuf > 0 || this.isBot) { if (this.shoot()) this.fireBuf = 0; } } else if (!this.triggerHeld) { ITEMS[this.item?.item]?.frag ? this.throwFrag() : this.startUse(); } } this.triggerHeld = !!I.fire && !this.build; if (g && this.item?.mag <= 0 && this.reloadT <= 0 && this.cd <= 0) this.reload();
  }
  fly(dt) {
    const I = this.in, h = this.pos.y - height(this.pos.x, this.pos.z); if (this.state === 'drop' && (h < 26 || I.jump && !this.jumpHeld && h < 60)) { this.state = 'glide'; this.snd('cloth', 1.1, .6); this.jumpHeld = true; }
    const gl = this.state === 'glide', sp = gl ? 11 : 15, l = Math.hypot(I.x, I.z) || 1, s = Math.sin(this.yaw), c = Math.cos(this.yaw), ix = I.x / Math.max(1, l), iz = I.z / Math.max(1, l), dive = Math.max(0, -this.pitch); this.vel.x = damp(this.vel.x, (ix * c - iz * s) * sp, 2.2, dt); this.vel.z = damp(this.vel.z, (-ix * s - iz * c) * sp, 2.2, dt); this.vel.y = damp(this.vel.y, gl ? -4.4 - dive * 3 : -17 - dive * 9, 2.6, dt);
    this.grounded = false; this.G = 0; this.game.phys.move(this, dt); const r = Math.hypot(this.pos.x, this.pos.z); if (r > 70) { this.pos.x *= 70 / r; this.pos.z *= 70 / r; } if (this.grounded) { this.state = 'play'; this.vel.y = 0; this.snd('step0', 1, .8); this.game.fx.puff(this.pos.x, this.pos.y + .1, this.pos.z, 7, [.5, .42, .32], { v: 2, s1: 1.3, a: .4 }); this.game.onLand(this); }
  }
}
