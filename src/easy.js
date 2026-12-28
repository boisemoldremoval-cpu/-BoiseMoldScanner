// Help for thumbs: gentle aim, a gun that fires when you are on target, hands that pick things up, and short first-match hints.
import { clamp, wrap } from './util.js';
const $ = s => document.querySelector(s), dry = (p, s) => s?.gun && !s.mag && !p.ammo[{ rifle: 'light', smg: 'light', pistol: 'light', shotgun: 'shell', sniper: 'heavy' }[s.gun]];
export class Easy {
  constructor(game) { this.g = game; this.reset(); this.done = new Set(); this.ui = {}; for (const n of ['fire', 'jump', 'crouch', 'ads', 'reload', 'use', 'heal', 'build']) this.ui[n] = $(`#pad [data-a=${n}]`); }
  reset() { this.on = 0; this.vis = false; this.visT = 0; this.ang = 9; this.dist = 99; this.nearT = 0; this.nearO = null; this.fix = null; this.calm = 0; this.look = 0; this.hop = 0; this.pulse = false; }
  // ---- aim: where the rival sits relative to the crosshair, and whether a shot could reach
  track() {
    const g = this.g, p = g.player, c = g.camera.position; let f = g.rival; if (g.mode === 'practice') { let b = 9; for (const q of [g.rival, ...g.range.plates]) { const P = q.pos || q.m.position, a = q.dead ? 9 : Math.abs(wrap(Math.atan2(c.x - P.x, c.z - P.z) - p.yaw)); if (a < b) { b = a; f = q.pos ? q : { pos: P }; } } } this.ang = 9; if (!p.gun || p.build || p.state !== 'play' || f.dead || g.phase !== 'fight') { this.vis = false; return; }
    const y = f.pos.y + (f.crouching ? .72 : 1.08), dx = f.pos.x - c.x, dy = y - c.y, dz = f.pos.z - c.z, h = Math.hypot(dx, dz) || 1; this.dist = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); this.ey = wrap(Math.atan2(-dx, -dz) - p.yaw); this.ep = Math.atan2(dy, h) - p.pitch; this.ang = Math.hypot(this.ey, this.ep);
    if (--this.visT <= 0) { this.visT = 5; const ex = f.pos.x - p.pos.x, ez = f.pos.z - p.pos.z, sy = p.pos.y + p.eye, ty = y - sy, l = Math.hypot(ex, ty, ez) || 1; this.vis = l < 70 && !g.phys.ray(p.pos.x, sy, p.pos.z, ex / l, ty / l, ez / l, Math.max(.1, l - .4)); }
  }
  turned(dx) { this.look = clamp(this.look * .6 + dx * .4, -40, 40); } // which way the thumb is dragging, so help never fights it
  drag() { return this.g.set.assist && this.vis && this.ang < .10 ? 1.7 : 1; } // the view slows a little as it crosses the rival
  step(dt, I) {
    const g = this.g, S = g.set, p = g.player; if (p.dead) return; this.track(); this.look *= .86; const w = p.gun;
    if (S.assist && this.vis && w && this.dist < 46) { const W = this.dist < 9 ? .30 : I.ads ? .20 : .17; if (this.ang < W && this.ang > .004) { const away = Math.abs(this.look) > 2.5 && Math.sign(-this.look) !== Math.sign(this.ey); const k = (1 - this.ang / W * .6) * (away ? .12 : 1) * (w.scope ? .6 : 1), m = 2 * dt; p.yaw += clamp(this.ey * 7 * k * dt, -m, m); p.pitch = clamp(p.pitch + clamp(this.ep * 7 * k * dt, -m, m), -1.45, 1.45); } }
    // the trigger: long rifles stay in the player's hands, everything else fires itself
    const reach = !w || w.scope ? 0 : w.pellets ? 13 : Math.min(60, w.far * 1.2); this.on = S.autofire && this.vis && this.dist < reach && this.ang * this.dist < .5 && !p.use ? this.on + dt : 0; if (this.on > .13) { this.pulse = !this.pulse; if (w.auto || this.pulse) I.fire = true; }
    if (p.cur < 0 && !p.build && S.autofire && p.state === 'play' && !I.fire) { const h = g.cast({ x: p.pos.x, y: p.pos.y + p.eye, z: p.pos.z }, p.dir(this.v ||= g.camera.position.clone()).setY(0).normalize(), 2.3, p); if (h?.c?.owner?.prop && !h.c.owner.dead) I.fire = true; } // the hatchet swings at whatever it can harvest
    this.calm = this.vis && this.ang < 1.2 || g.time - p.lastHit < 2 ? 0 : this.calm + dt; if (w && this.calm > 2.5 && p.item.mag < w.mag * .5 && !I.fire) p.reload();
    if (dry(p, p.item) && !this.fix) { const i = p.slots.findIndex(s => s?.gun && !dry(p, s)); if (i >= 0) p.select(i); }
    // hands
    const n = g.near, o = n && (n.chest || n.loot); if (o !== this.nearO) { this.nearO = o; this.nearT = 0; } else if (o) this.nearT += dt; if (o && S.grab && this.nearT > .28 && (n.chest || this.wants(n.loot.it))) { g.interact(p); this.nearT = -1; }
    if (this.fix) this.mend(dt);
    // feet: step up onto anything about waist high instead of catching on it
    this.hop -= dt; if (p.touch && p.grounded && this.hop <= 0 && Math.hypot(I.x, I.z) > .5 && !p.crouching) { const l = Math.hypot(I.x, I.z), s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = (I.x * c - I.z * s) / l, z = (-I.x * s - I.z * c) / l, R = (y, d) => g.phys.ray(p.pos.x, p.pos.y + y, p.pos.z, x, 0, z, d); if (R(.45, .75) && !R(1.4, 1.3) && !R(2.6, .9)) { I.jump = true; this.hop = .7; } }
  }
  wants(it) { const p = this.g.player, room = p.slots.includes(null); if (it.ammo) return true; if (it.item) return room || p.slots.some(s => s?.item === it.item && s.n < 6); return room && !p.slots.some(s => s?.gun === it.gun); }
  // ---- one button that picks the right remedy, uses it, and puts the gun back
  remedy() { const p = this.g.player, f = id => p.slots.findIndex(s => s?.item === id), o = []; if (p.hp < 45) o.push('medkit', 'bandage'); if (p.hp < 75) o.push('bandage', 'medkit'); if (p.armor <= 60) o.push('plate'); if (p.hp < 90) o.push('medkit'); for (const id of o) if (f(id) >= 0) return { i: f(id), id }; return null; }
  heal() { const p = this.g.player, r = this.remedy(); if (this.fix || p.use) { this.fix = null; p.use = null; const i = p.slots.findIndex(s => s?.gun); if (p.item?.item) p.select(i); return; } if (!r || p.state !== 'play') return; const back = p.cur; p.select(r.i); this.fix = { i: r.i, back, t: 0, go: false }; }
  mend(dt) { const p = this.g.player, F = this.fix; F.t += dt; if (p.cur !== F.i || p.build) { this.fix = null; return; } if (!F.go) { if (p.drawT <= 0) { F.go = true; if (!p.startUse()) this.finish(); } } else if (!p.use) this.finish(); }
  finish() { const p = this.g.player, b = this.fix.back; this.fix = null; p.select(p.slots[b]?.gun ? b : p.slots.findIndex(s => s?.gun)); }
  // ---- buttons appear only when they do something
  hud(dt) {
    const g = this.g, p = g.player, I = g.input, U = this.ui, show = (e, v) => { if (e.hidden === v) e.hidden = !v; }, text = (e, t) => { if (e.textContent !== t) e.textContent = t; }, bm = I.bm && p.state === 'play'; $('#pad').classList.toggle('building', bm); const play = p.state === 'play', n = g.near, w = p.gun;
    show(U.use, !bm && !!n); if (n) text(U.use, n.chest ? 'Open' : this.wants(n.loot.it) ? 'Take' : 'Swap'); const r = this.remedy(); show(U.heal, play && !!(r || p.use || this.fix)); text(U.heal, p.use || this.fix ? 'Stop' : r?.id === 'plate' ? 'Armor' : 'Heal'); U.heal.classList.toggle('need', p.hp < 45 && !p.use);
    show(U.reload, !bm && !!w && p.item.mag < w.mag && p.reloadT <= 0); show(U.ads, !bm && !!w); show(U.fire, !bm && play); show(U.crouch, !bm && play); show(U.build, play); text(U.build, bm ? 'Done' : 'Build'); text(U.jump, play ? 'Jump' : p.state === 'drop' ? 'Glide' : ''); show(U.jump, p.state !== 'glide'); const it = p.item?.item; text(U.fire, p.cur < 0 ? 'Chop' : it === 'frag' ? 'Throw' : it ? 'Use' : 'Fire'); U.ads.classList.toggle('on', !!I.ta); U.crouch.classList.toggle('on', !!I.tc); this.coach(dt);
  }
  coach(dt) { // one short hint at a time, only until the thing has been done once
    const g = this.g, p = g.player, S = g.set, e = $('#coach'); if (S.coached || g.phase !== 'fight' || p.dead) { e.hidden = true; return; }
    const armed = p.slots.some(s => s?.gun), H = [['steer', p.state !== 'play', 'Slide your left thumb to steer down', 6], ['loot', p.state === 'play' && !armed, 'Run to a crate, the orange squares on the map. It opens by itself', 12], ['aim', armed && p.state === 'play', S.autofire ? 'Drag your right thumb to look. Your gun fires when you are on target' : 'Drag your right thumb to look, then hold Fire', 7], ['run', armed && p.state === 'play', 'Push your left thumb far up to keep running', 6], ['build', armed && p.state === 'play', 'Under fire? Tap Build, then Wall, for cover', 7]];
    const h = H.find(h => h[1] && !this.done.has(h[0])); if (!h) { e.hidden = true; if (this.done.has('build') && this.done.has('aim') && this.done.has('run')) { S.coached = true; g.save(); } return; } if (this.ch !== h[0]) { this.ch = h[0]; this.ct = 0; e.textContent = h[2]; } e.hidden = false; this.ct += dt; if (this.ct > h[3] || h[0] === 'run' && g.input.run && this.ct > 1.5 || h[0] === 'build' && p.stats.built && this.ct > 1.5) this.done.add(h[0]);
  }
}
