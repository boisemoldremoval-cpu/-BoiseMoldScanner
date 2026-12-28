// Playing a friend: each browser runs its own fighter and tells the other about it over the page's live room.
// Fast-changing state (position, health, what is in hand) is sent whole about 30 times a second. Things that must not be
// missed (shots that hit, walls, crates) go in a numbered list that is repeated until the other side confirms it.
import * as T from 'three';
import { Actor } from './actor.js';
import { GUNS, RARITY, ITEMS, AMMO } from './weapons.js';
import { MATS, EDITS } from './building.js';
import { clamp, lerp, wrap, damp } from './util.js';
const GUN = Object.keys(GUNS), ITEM = Object.keys(ITEMS), KIND = ['wall', 'ramp', 'floor', 'roof'], STATE = ['play', 'drop', 'glide'], HOW = ['gun', 'frag', 'ash', 'fall', 'lava'], DELAY = .1;
const num = (v, a, b, d = 0) => Number.isFinite(v) ? clamp(v, a, b) : d, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, low = v => r2(v);
export const packItem = it => it.gun ? { g: GUN.indexOf(it.gun), r: it.rar, m: it.mag } : it.item ? { i: ITEM.indexOf(it.item), n: it.n } : { a: it.ammo, n: it.n };
export const openItem = o => { if (!o || typeof o !== 'object') return null; if (GUN[o.g]) return { gun: GUN[o.g], rar: num(o.r, 0, RARITY.length - 1) | 0, mag: num(o.m, 0, GUNS[GUN[o.g]].mag) | 0 }; if (ITEM[o.i]) return { item: ITEM[o.i], n: num(o.n, 1, ITEMS[ITEM[o.i]].stack, 1) | 0 }; if (Object.hasOwn(AMMO, o.a)) return { ammo: o.a, n: num(o.n, 1, 60, 1) | 0 }; return null; };
const packState = a => [r2(a.pos.x), r2(a.pos.y), r2(a.pos.z), r3(wrap(a.yaw)), r3(a.pitch), r2(a.vel.x), r2(a.vel.y), r2(a.vel.z), (a.grounded ? 1 : 0) | (a.crouching ? 2 : 0) | (a.slideT > 0 ? 4 : 0) | (a.sprinting ? 8 : 0) | (a.in.fire ? 16 : 0) | (a.dead ? 32 : 0) | (a.emote ? 64 : 0), Math.ceil(a.hp), Math.ceil(a.armor), STATE.indexOf(a.state), a.gun ? GUN.indexOf(a.item.gun) : a.item?.item ? 10 + ITEM.indexOf(a.item.item) : -1, r2(a.adsK), r2(a.reloadT), a.use ? r2(a.use.t) : -1, KIND.indexOf(a.build)];

// The friend's fighter on this screen: replays what their browser reports, a tenth of a second behind, so it moves smoothly.
export class Puppet extends Actor {
  constructor(game, who) { super(game, who, true); }
  reset() { super.reset(); this.buf = []; this.off = null; this.code = -9; }
  heardFrom(t, s) { const now = this.game.net.clock, o = now - t; this.off = this.off === null ? o : o < this.off ? o : this.off + Math.min(.004, (o - this.off) * .02); const b = this.buf; if (b.length && t <= b[b.length - 1].t) return; b.push({ t, s }); if (b.length > 40) b.shift(); }
  hurt(d, from, head, kind = 'gun') { // their browser has the last word; this only shows the hit at once and reports it
    const g = this.game; if (this.dead || g.phase !== 'fight' || kind !== 'gun' || from !== g.player) return; const a = Math.min(this.armor, d), broke = a > 0 && this.armor - a <= 0; this.armor -= a; this.hp = Math.max(0, this.hp - (d - a)); from.stats.dmg += d; this.body?.hit(); g.onDamage(from, this, d, head, a > 0, broke); g.net.send(['hit', d, head ? 1 : 0]);
  }
  step(dt) {
    this.prev.copy(this.pos); this.swing = Math.max(0, this.swing - dt); if (this.pumpT > 0 && (this.pumpT -= dt) <= 0) this.snd('pump', .6); const b = this.buf; if (!b.length) return; const t = this.game.net.clock - this.off - DELAY; while (b.length > 2 && b[1].t <= t) b.shift();
    const p = b[0], q = b[1], A = p.s, was = this.grounded, vy = this.vel.y; if (q && t >= p.t) { const B = q.s, k = clamp((t - p.t) / (q.t - p.t || 1), 0, 1); if (Math.hypot(B[0] - A[0], B[2] - A[2]) > 8) this.pos.set(B[0], B[1], B[2]); else this.pos.set(lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)); this.yaw = A[3] + wrap(B[3] - A[3]) * k; this.pitch = lerp(A[4], B[4], k); this.show(k > .5 ? B : A); }
    else { const k = clamp(t - p.t, 0, .2); this.pos.set(A[0] + A[5] * k, A[1] + (A[8] & 1 ? 0 : A[6] * k), A[2] + A[7] * k); this.yaw = A[3]; this.pitch = A[4]; this.show(A); }
    if (this.grounded && !was && vy < -7) this.snd('step0', Math.min(1.2, -vy * .08), .8); if (this.grounded && !this.dead && this.state === 'play') { this.stepD += Math.hypot(this.vel.x, this.vel.z) * dt; if (this.stepD > (this.sprinting ? 2.5 : 1.9)) { this.stepD = 0; this.snd('step' + (Math.random() * 4 | 0) * 2, this.crouching ? .1 : .6, .9 + Math.random() * .2, 34); } }
  }
  show(s) {
    const f = s[8]; this.vel.set(s[5], s[6], s[7]); this.grounded = !!(f & 1); this.crouching = !!(f & 2); this.slideT = f & 4 ? .3 : 0; this.dead = !!(f & 32); this.emote = f & 64 ? 'Dance_Loop' : null; this.hp = s[9]; this.armor = s[10]; this.state = STATE[s[11]] || 'play'; this.in.sprint = !!(f & 8); this.in.z = f & 8 ? 1 : 0; this.in.fire = !!(f & 16); this.triggerHeld = false;
    if (s[12] !== this.code) { this.code = s[12]; const c = this.code; this.slots[0] = GUN[c] ? { gun: GUN[c], rar: 0, mag: 9 } : ITEM[c - 10] ? { item: ITEM[c - 10], n: 1 } : null; this.cur = this.slots[0] ? 0 : -1; if (this.slots[0]) this.snd('equip', .35, 1.1); } this.adsK = s[13]; const g = this.gun; if (g && s[14] > 0 && this.reloadT <= 0) this.snd(g.shells ? 'pump' : 'reload', .6); this.reloadT = g ? s[14] : 0; const d = this.item?.item && ITEMS[this.item.item]; this.use = d?.time && s[15] >= 0 ? { t: s[15], d, it: this.item } : null; this.build = KIND[s[16]] || null;
  }
}

// One match with one other person.
export class Link {
  constructor(game, room, me, peer, mode, named) { Object.assign(this, { g: game, room, me, peer, mode, named, host: me < peer, q: [], sent: 0, got: 0, clock: 0, quiet: 0, beat: 0, round: 0, ids: 0, ready: false, again: [false, false] }); this.un = room.onPeers(c => this.peers(c), () => this.end('The connection was lost.')); }
  // ---- what bots answer to, so the match code can treat a friend like any rival
  step() { } reset() { } tune() { } soft = 1;
  // ---- transport
  send(e) { if (this.q.length < 4000) this.q.push(e); }
  peers({ peers, left }) { const p = peers.find(x => x.peer === this.peer); if (p) { this.gone = 0; const d = p.presence?.duelnet; if (d && d.to === this.me) this.receive(d); } else if (left.some(x => x.peer === this.peer)) this.gone = .001; }
  receive(d) {
    if (d.t === this.lastT) return; this.lastT = d.t; this.quiet = 0; const a = num(d.a, 0, 1e9) | 0; while (this.sent < a && this.q.length) { this.q.shift(); this.sent++; }
    if (Array.isArray(d.e)) d.e.forEach((e, i) => { const n = (d.b | 0) + i; if (n !== this.got || !Array.isArray(e)) return; this.got++; try { this.event(e); } catch (x) { console.warn('skipped an update', x); } });
    if (Array.isArray(d.s) && d.s.length === 17 && d.s.every(Number.isFinite) && d.r === this.round && this.g.net === this && this.g.rival instanceof Puppet) { const s = d.s.slice(); s[0] = clamp(s[0], -100, 100); s[1] = clamp(s[1], -10, 120); s[2] = clamp(s[2], -100, 100); s[9] = clamp(s[9], 0, 100); s[10] = clamp(s[10], 0, 100); this.g.rival.heardFrom(d.t, s); this.theirRing = num(d.w, 0, 9999); }
  }
  pump(dt) { // every frame, menus included
    this.clock += dt; const now = performance.now(); this.quiet += Math.min(1, (now - (this.was || now)) / 1000); this.was = now; this.beat += dt; /* real seconds, but a tab coming back from the background is not a silence */ if (this.gone && (this.gone += dt) > 5) return this.end('Your friend left.'); if (this.quiet > 20) return this.end('Your friend stopped responding.'); const slow = this.quiet > 3; if (slow !== this.slow) { this.slow = slow; document.body.classList.toggle('waiting', slow); } if (this.beat < .03) return; this.beat = 0;
    const e = [], p = this.g.player; let n = 0; for (const x of this.q) { n += JSON.stringify(x).length + 1; if (n > 3000) break; e.push(x); } this.room.presence({ duelnet: { to: this.peer, t: r3(this.clock), a: this.got, b: this.sent, e, r: this.round, s: this.ready && p ? packState(p) : null, w: r2(this.g.roundT || 0) } }).catch(() => { });
  }
  hello(who, wear) { this.my = { who, wear }; this.send(['hi', who, wear]); }
  end(why) { if (this.over) return; this.over = true; this.un(); document.body.classList.remove('waiting'); this.room.presence({ duelnet: null }).catch(() => { }); if (this.named) setTimeout(() => this.room.leave().catch(() => { }), 400); this.g.netOver(why); }
  quit() { if (this.over) return; this.send(['by']); const say = () => { this.beat = 1; this.pump(.001); }; say(); setTimeout(say, 150); setTimeout(say, 300); setTimeout(() => this.end(''), 600); }
  id() { return (this.host ? 'h' : 'g') + this.ids++; }
  // ---- the referee: the host decides who went down first, so both screens always agree
  died(kind) { if (this.host) this.decide(0, kind); else this.send(['die', HOW.indexOf(kind)]); }
  decide(guestLost, kind) { if (this.g.ended || this.g.phase !== 'fight') return; this.send(['over', guestLost, HOW.indexOf(kind)]); this.settle(!!guestLost, kind); }
  settle(rivalDown, kind) { const g = this.g, a = rivalDown ? g.rival : g.player, b = rivalDown ? g.player : g.rival; a.dead = true; a.hp = 0; this.commit = true; g.onDeath(a, b, kind); this.commit = false; const s = g.player.stats; this.send(['st', Math.round(s.dmg), s.shots, s.hits, s.heads, s.built]); }
  rematch() { this.again[0] = true; this.send(['ag']); this.maybe(); } maybe() { if (this.host && this.again[0] && this.again[1]) this.begin(); }
  begin() { const o = this.their.who === this.my.who ? (this.my.who === 'a' ? 'b' : 'a') : this.their.who; this.again = [false, false]; this.send(['go', this.mode, this.my.who, o]); this.start(this.my.who, o); }
  start(mine, theirs) { this.again = [false, false]; this.ready = true; this.who = { mine, theirs }; this.g.startNet(this); }
  item(l) { return ['sp', l.id, packItem(l.it), low(l.x), low(l.y), low(l.z), low(l.vx), low(l.vy), low(l.vz)]; }
  // ---- things the friend did
  event(e) {
    const g = this.g, R = g.rival, P = g.player, B = g.building, N = (i, a, b) => num(e[i], a, b), at = i => [N(i, -100, 100), N(i + 1, -10, 130), N(i + 2, -100, 100)];
    switch (e[0]) {
      case 'hi': this.their = { who: e[1] === 'b' ? 'b' : 'a', wear: String(e[2]).slice(0, 12) }; if (this.host) this.begin(); return;
      case 'go': if (!this.host) { this.mode = e[1] === 'duel' ? 'duel' : 'match'; this.start(e[3] === 'b' ? 'b' : 'a', e[2] === 'b' ? 'b' : 'a'); } return;
      case 'rd': if (!this.host) { g.round = N(1, 1, 9) | 0; g.startRound(N(2, 0, 2 ** 31) | 0); } return;
      case 'ag': this.again[1] = true; g.netAgain?.(); this.maybe(); return;
      case 'by': this.end('Your friend left.'); return;
      case 'st': [R.stats.dmg, R.stats.shots, R.stats.hits, R.stats.heads, R.stats.built] = [1, 2, 3, 4, 5].map(i => N(i, 0, 1e6)); return;
    }
    if (!this.ready || !(R instanceof Puppet)) return;
    switch (e[0]) {
      case 'hit': if (!P.dead) P.hurt(N(1, 0, 400), R, !!e[2]); break;
      case 'ow': g.onDamage(P, R, N(1, 0, 400), false, false, false); break;
      case 'die': if (this.host) this.decide(1, HOW[e[1]] || 'gun'); break;
      case 'over': if (!this.host) this.settle(!e[1], HOW[e[2]] || 'gun'); break;
      case 'sh': { const w = GUNS[GUN[e[1]]]; if (!w) break; const m = R.body.muzzle(new T.Vector3()).clone(), d = R.dir(new T.Vector3()).clone(); for (let i = 2; i + 2 < e.length && i < 12; i += 3) { const [x, y, z] = at(i), q = new T.Vector3(x, y, z); g.fx.tracer(m, q); if (q.distanceTo(P.pos) > 2.2) g.fx.impact({ x, y, z, n: [-d.x, -d.y, -d.z] }, 'dirt'); } g.fx.muzzle(m, d, w.pellets || w.scope ? 1.7 : 1); R.body.fire(); R.snd(w.snd, w.pellets || w.scope ? 1.1 : .75, .96 + Math.random() * .09, 170, .5); g.audio.thump(R.pos.x, R.pos.y, R.pos.z, w.pellets || w.scope ? 1.3 : .6); if (w.pellets || w.scope) R.pumpT = .32; g.rivalPing = g.time; break; }
      case 'me': R.swing = .5; R.body.overlay('OverhandThrow', .87, .2, .64); R.snd('cloth', .5, 1.4); break;
      case 'fr': { const [x, y, z] = at(1); R.body.overlay('OverhandThrow', .8, .25); g.throwFrag(R, x, y, z, N(4, -60, 60), N(5, -60, 60), N(6, -60, 60)); g.frags.at(-1).far = true; break; }
      case 'bm': { const i = g.frags.findIndex(f => f.far), [x, y, z] = at(1); if (i >= 0) { g.scene.remove(g.frags[i].m); g.frags.splice(i, 1); } g.explode({ x, y, z, a: R }); break; }
      case 'sp': { const it = openItem(e[2]), [x, y, z] = at(3); if (it) g.spawn(it, x, y, z, N(6, -20, 20), N(7, -20, 20), N(8, -20, 20), String(e[1]).slice(0, 12)); break; }
      case 'tk': { const l = g.loot.find(l => l.id === e[1]); if (l) g.taken(l, R); break; }
      case 'ch': { const c = g.world.chests[e[1]]; if (c && !c.open) g.lidUp(c, R); break; }
      case 'bp': { const s = { kind: KIND[e[1]], ax: e[2] ? 'x' : 'z', i: N(3, -20, 20) | 0, j: N(4, -20, 20) | 0, l: N(5, 0, 13) | 0, dir: N(6, 0, 3) | 0 }, m = ['timber', 'stone', 'alloy'][e[7]]; if (s.kind && m && B.place(s, m, R)) { R.body.push(); g.version++; g.lift(s); } break; }
      case 'ed': { const p = B.pieces.get(e[1]); if (p?.kind === 'wall' && EDITS.includes(e[2])) B.setEdit(p, e[2]); break; }
      case 'bd': { const p = B.pieces.get(e[1]); if (p) B.damage(p, e[3] ? 1e6 : Math.min(N(2, 0, 1000), p.hp - 1)); break; } // only the side that broke it says it broke
      case 'pd': { const o = g.world.props[e[1]]; if (o && !o.dead && g.world.damage(o, e[3] ? 1e6 : Math.min(N(2, 0, 1000), o.hp - 1))) { g.audio.at('break1', o.x, o.y, o.z, .8); g.fx.debris(o.x, o.y + 1, o.z, MATS[o.gives].color, 8, .6); } break; }
    }
  }
  ring(dt) { return this.host || !this.theirRing ? dt : dt + clamp(this.theirRing - this.g.roundT, -dt, .5) * .2; } // the guest's ash keeps pace with the host's
}

// Finding each other: everyone with the friend screen open sees everyone else who has it open.
export class Lobby {
  constructor(game, draw) { this.g = game; this.draw = draw; this.names = {}; this.list = []; }
  async open() {
    this.on = true; this.say('Connecting'); if (!this.room) { const t = new Promise(r => setTimeout(r, 20000, null)); try { this.room = await Promise.race([globalThis.claude?.use ? claude.use('room') : null, t]); } catch { this.room = null; } if (!this.on) return; if (!this.room) return this.say('Playing a friend needs the game open on claude.ai with both of you signed in.'); globalThis.claude.use('user').then(u => { this.user = u; this.refresh(); }).catch(() => { }); this.un = this.room.onPeers(c => this.peers(c), () => { this.room = null; this.say('Could not connect. Close this and try again.'); }); }
    this.ask = null; this.tell(); this.refresh();
  }
  close() { this.on = false; this.ask = null; this.room?.presence({ duel: null }).catch(() => { }); }
  tell() { const S = this.g.set; this.room?.presence({ duel: { v: 1, who: S.who, ask: this.ask } }).catch(() => { }); }
  peers({ peers }) { this.mine = peers.find(p => p.sameTab)?.peer || this.mine; this.list = peers.filter(p => !p.sameTab && p.kind !== 'agent' && p.presence?.duel?.v === 1).map(p => ({ peer: p.peer, by: p.by, me: p.isMe, who: p.presence.duel.who === 'b' ? 'b' : 'a', ask: p.presence.duel.ask })); this.refresh(); }
  challenge(peer) { const q = this.list.find(p => p.peer === peer); if (!q) return; this.ask = { to: peer, mode: q.ask?.to === this.mine ? (q.ask.mode === 'duel' ? 'duel' : 'match') : this.g.set.mode === 'duel' ? 'duel' : 'match' }; this.tell(); this.refresh(); }
  cancel() { this.ask = null; this.tell(); this.refresh(); }
  async refresh() {
    if (!this.on || !this.room || this.busy) return; const mate = this.ask && this.list.find(p => p.peer === this.ask.to); if (mate?.ask?.to === this.mine && this.mine) return this.join(mate); if (this.ask && !mate) this.ask = null;
    const ids = this.list.map(p => p.by).filter(Boolean).filter(i => !(i in this.names)); if (ids.length && this.user) { ids.forEach(i => this.names[i] = ''); try { const ps = await this.user.profiles(ids); for (const i of ids) this.names[i] = ps[i]?.name || ''; } catch { } if (!this.on || this.busy) return; }
    this.draw(this.list.map(p => ({ ...p, name: p.me ? 'You, on another screen' : this.names[p.by] || 'Someone', state: this.ask?.to === p.peer ? 'asked' : p.ask?.to === this.mine ? 'wants' : '' })), '');
  }
  say(t) { this.draw([], t); }
  async join(m) { // both have asked for each other: meet in a room of our own
    this.busy = true; this.say('Starting the match'); const two = [this.mine, m.peer].sort(), mode = two[0] === this.mine ? this.ask.mode : m.ask.mode === 'duel' ? 'duel' : 'match'; let room = this.room, named = false; try { room = await this.room.join('duel-' + two.map(p => p.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16)).join('-')); named = true; } catch { } // no private room to be had: the shared one carries it
    this.busy = false; const mine = this.mine; this.on = false; this.ask = null; setTimeout(() => this.room?.presence({ duel: null }).catch(() => { }), 1500); this.g.netOpen(new Link(this.g, room, mine, m.peer, mode, named));
  }
}
