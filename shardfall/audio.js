// Shardfall sound: recorded effects placed on the battlefield, unit replies, a race adviser and music.
// Clips live in snd/*.js as MP3 data and load after the game is on screen, so sound never delays the start.
const SND_BANK = {}, SND_WAIT = {}; function SND_ADD(name, d) { for (const k in d) SND_BANK[k] = d[k].map(b => ({ b })); SND_WAIT[name]?.(); }
const AUDIO = (D, M, g) => { // g: live view of the game { S, V, me, live, opt, talk(on, id) }
  const T = D.T, load = n => load[n] || (load[n] = new Promise(ok => { SND_WAIT[n] = ok; const s = document.createElement('script'); s.src = 'snd/' + n + '.js'; s.onerror = ok; document.head.appendChild(s); }));
  const FIRE = { v_wrk: 'weld', v_inf: 'rifle', v_fir: 'flame', v_sge: 'cannon', v_air: 'missile', v_big: 'cannon', v_tur: 'turret', m_wrk: 'claw', m_inf: 'claw', m_rng: 'spit', m_air: 'barb', m_big: 'gore', m_tur: 'spit', a_wrk: 'orb', a_inf: 'blade', a_rng: 'prism', a_cst: 'orb', a_air: 'orb', a_big: 'beam', a_tur: 'prism' };
  const GAP = { rifle: 45, claw: 60, hit: 70, splat: 80, spit: 70, shield: 110, mine: 0, weld: 160, boom: 70, flame: 130 }, MAXV = 30;
  const RID = 'vma', last = {}, seq = {}; let c = null, bus = {}, playing = 0, unitV = null, advQ = [], advOn = null, annoy = { id: 0, n: 0 }, mus = null, musId = 0, musName = '', mineAt = 0;
  const ok = (k, ms) => { const n = performance.now(); if (n - (last[k] || -1e9) < ms) return false; last[k] = n; return true; };
  function start() {
    if (c) { if (c.state === 'suspended' && !document.hidden) c.resume(); return; }
    try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch { c = null; return; }
    const G = (to, v = 1) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }, lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18; lim.connect(c.destination);
    bus.fx = G(lim); bus.vo = G(lim); bus.mu = G(lim); bus.duck = G(bus.mu); // music passes through duck, which dips under the adviser
    const L = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) - y) * .22; d[i] = y * Math.pow(1 - i / L, 3.2); } }
    const cv = c.createConvolver(); cv.buffer = ir; bus.rev = G(cv, .5); cv.connect(bus.fx); volume(); if (want) music(want);
  }
  function volume() { if (!c) return; const o = g.opt; bus.fx.gain.value = o.vol * 1.1; bus.vo.gain.value = o.voi * 1.35; bus.mu.gain.value = o.mus * .9; }
  function buf(x) { return x.p || (x.p = (async () => { const s = atob(x.b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); x.b = null; try { return x.d = await new Promise((y, n) => c.decodeAudioData(a.buffer, y, n)); } catch { return x.d = null; } })()); }
  // round robin with a little pitch and level variation, so repeated shots never sound stamped
  function clip(key) { const L = SND_BANK[key]; if (!L || !c) return null; seq[key] = ((seq[key] ?? Math.floor(Math.random() * L.length)) + 1) % L.length; return L[seq[key]]; }
  async function play(key, v = 1, pan = 0, o = {}) {
    if (!c || c.state !== 'running' || playing > MAXV && !o.must) return; const x = clip(key); if (!x) return; const t0 = c.currentTime, b = x.d || await buf(x); if (!b || c.currentTime - t0 > .35 && !o.must) return;
    const s = c.createBufferSource(), a = c.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .12)); a.gain.value = v * (.85 + Math.random() * .3); s.connect(a); let end = a;
    if (o.far > .3) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000 - 7600 * Math.min(1, o.far); a.connect(f); end = f; } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.85, Math.min(.85, pan)); end.connect(p); end = p; }
    end.connect(bus.fx); if (o.rev) { const r = c.createGain(); r.gain.value = o.rev; end.connect(r); r.connect(bus.rev); } playing++; s.onended = () => { playing--; end.disconnect(); }; s.start(c.currentTime + (o.at || 0));
  }
  // a sound at a map position: louder and centred near the middle of the view, dull and quiet at its edge
  function at(key, x, y, v = 1, o = {}) { const V = g.V.view, dx = x - V.x, d = Math.hypot(dx, (y - V.y) * 1.2) / (V.z * .75), k = d < .35 ? 1 : Math.max(0, 1 - (d - .35) / 1.1), z = 1.15 - Math.min(.4, V.z / 110); if (k < .05) return; play(key, v * k * z, dx / (V.z * .8), { far: d * .7, ...o }); }
  function ev(e) {
    if (!c || c.state !== 'running' || e.x === undefined) return; const S = g.S; if (S.fog && g.live && !S.rt.vis[g.me][M.C(e.x, e.y)] && e.p !== g.me) return; const d = T[e.t], A = (k, v, o) => { if (ok(k, GAP[k] ?? 55)) at(k, e.x, e.y, v, o); };
    switch (e.k) {
      case 'fire': { const k = e.dep ? 'siege' : FIRE[e.t]; if (k) A(k, d.role === 'big' ? .95 : d.role === 'wrk' ? .35 : k === 'claw' ? .55 : .7, { rate: e.t === 'v_big' ? .82 : e.t === 'a_air' ? .8 : e.t === 'm_wrk' ? 1.3 : 1, rev: e.dep ? .5 : d.role === 'big' ? .3 : .12 }); break; }
      case 'hit': if (e.d) A('boom', .9, { rev: .5 }); else if (e.spl > 1) A('boom', .45, { rate: 1.3 }); else if (e.o === 1) A('splat', .4); else if (e.o === 0 && Math.random() < .5) A('hit', .35); break;
      case 'shield': A('shield', .5); break;
      case 'die': if (e.b) A(d.race === 1 ? 'die_mbig' : 'bigboom', 1, { rev: .7, rate: d.size > 2 ? .9 : 1.15 }); else if (d.race === 1) A(d.role === 'big' ? 'die_mbig' : 'die_m', .8, { rate: { m_inf: 1.25, m_wrk: 1.3, m_air: 1.05 }[e.t] || .95 }); else if (d.race === 2) { A('die_a', .75, { rev: .4 }); if (d.role === 'big' || d.air) A('glass', .8); } else if (d.r < .5 && d.role !== 'wrk') A('die_v', .75); else A(d.role === 'big' ? 'bigboom' : 'boom', .9, { rev: .4 }); break;
      case 'boom': A(e.big ? 'bigboom' : e.r === 1 ? 'splat' : 'boom', 1, { rev: .5 }); if (e.r === 1) A('boom', .5, { rate: 1.2 }); break;
      case 'lance': case 'impact': A('bigboom', 1.3, { rev: 1, rate: .8, must: 1 }); break;
      case 'place': A('place_' + (d ? RID[d.race] : 'v'), .8, { rev: .2 }); break; case 'land': A('place_v', .9, { rev: .2 }); break; case 'lift': A('lift', .9); break;
      case 'deploy': A('deploy', .8); break; case 'weld': A('weld', .3); break; case 'born': if (d.race === 1) A('hatch', .6); break; case 'cloak': A('cloak', .7); break; case 'blink': A('blink', .7, { rev: .3 }); break; case 'scan': A('scan', .9, { rev: .3 }); break;
      case 'power': A(e.r === 2 ? 'still' : e.r === 0 ? 'scan' : 'gore', 1, { rev: .6, must: 1 }); break;
      case 'cast': if (e.a === 'stim') A('stim', .6); if (e.a === 'roar') A('roar', 1, { rev: .5 }); if (e.a === 'veil') A('cloak', .9, { rate: .7, rev: .5 }); if (e.a === 'barrage') A('missile', 1, { rate: .8 }); if (e.a === 'dig') A('hatch', .7, { rate: .7 }); break;
    }
  }
  function tick(dt) { // things without an event of their own: pickaxes on crystal, storms
    const S = g.S; if (!c || c.state !== 'running' || !g.live) return; mineAt -= dt; if (mineAt < 0) { mineAt = .22 + Math.random() * .3; const V = g.V.view, L = S.e.filter(e => e.o && e.o.w && e.o.k !== 'g' && Math.abs(e.x - V.x) < V.z && Math.abs(e.y - V.y) < V.z * .8 && (e.p === g.me || M.visible(S, g.me, e))); if (L.length) { const e = L[Math.random() * L.length | 0]; at('mine', e.x, e.y, .4); } }
    for (const z of S.zones) if (z.k === 'storm' && M.C && (!S.fog || S.rt.vis[g.me][M.C(z.x, z.y)]) && ok('storm', 420)) at('storm', z.x, z.y, .8, { rev: .4 });
  }
  // ---------- voices: one unit speaks at a time; a new selection cuts the old reply short ----------
  async function speak(key, id, o = {}) {
    if (!c || !g.opt.voi || !SND_BANK[key]) return false; if (unitV && !o.cut) return false; const x = clip(key), tk = speak.t = (speak.t || 0) + 1, b = x.d || await buf(x); if (!b || tk !== speak.t || c.state !== 'running') return false; hush();
    const s = c.createBufferSource(), a = c.createGain(); s.buffer = b; a.gain.value = advOn ? .55 : 1; s.connect(a); a.connect(bus.vo); unitV = { s, a }; g.talk(true, id); s.onended = () => { if (unitV && unitV.s === s) { unitV = null; g.talk(false, id); } }; s.start(); return true;
  }
  function hush() { if (unitV) { const { s, a } = unitV; unitV = null; a.gain.setTargetAtTime(0, c.currentTime, .015); s.onended = null; s.stop(c.currentTime + .08); } }
  function sel(e) { // clicked the same unit again and again? it has opinions
    if (!e) return; const d = T[e.t]; if (e.p !== g.me || d.kind !== 'u') { annoy.id = 0; if (d.kind === 'b' && e.p === g.me) play(['deploy', 'hatch', 'orb'][d.race], .3, 0, { vary: .05 }); else play('click', .6); return; }
    annoy = annoy.id === e.id && performance.now() - annoy.at < 2600 ? { id: e.id, n: annoy.n + 1 } : { id: e.id, n: 1 }; annoy.at = performance.now(); if (annoy.n > 4) { if (!unitV) speak(e.t + '.pis', e.id); return; } speak(e.t + '.sel', e.id, { cut: 1 });
  }
  function ack(kind, e) { annoy.n = 0; if (!e || T[e.t].kind !== 'u') return play('click', .5); if (ok('ack', 350)) speak(e.t + (kind === 'attack' ? '.atk' : '.yes'), e.id, { cut: !unitV || performance.now() - (last.ack0 || 0) > 900 }), last.ack0 = performance.now(); }
  const ready = (t, id) => { if (ok('rdy' + t, 2500)) speak(t + '.rdy', id); };
  // ---------- adviser: queued, never talks over itself, and never repeats a warning straight away ----------
  function adv(k, gap = 7000) { if (!c || !ok('adv' + k, gap)) return; if (advQ.length < 3) advQ.push(k); if (!advOn) advNext(); }
  async function advNext() { const k = advQ.shift(); if (!k) { advOn = null; if (c) bus.duck.gain.setTargetAtTime(1, c.currentTime, .5); return; } advOn = k; const x = clip('adv.' + k), b = x && g.opt.voi && (x.d || await buf(x)); if (!b || c.state !== 'running') { advOn = null; return; } bus.duck.gain.setTargetAtTime(.4, c.currentTime, .1); const s = c.createBufferSource(), a = c.createGain(); a.gain.value = 1.2; s.buffer = b; s.connect(a); a.connect(bus.vo); s.onended = () => setTimeout(advNext, 180); s.start(); }
  // ---------- music: decoded small and one song at a time, to keep memory low on phones ----------
  let want = ''; async function music(n) {
    want = n; if (!c || musName === n) return; musName = n; const id = ++musId; if (mus) { const m = mus; mus = null; m.a.gain.setTargetAtTime(0, c.currentTime, .6); m.s.onended = null; m.s.stop(c.currentTime + 3); } if (!n) return;
    const list = n === 'menu' ? ['menu'] : [n, 'x']; let i = 0; const next = async () => { if (id !== musId) return; const q = list[i++ % list.length]; await load('mus_' + q); const x = SND_BANK['mus_' + q]?.[0]; if (!x || id !== musId) return; if (x.b) { const s = atob(x.b); x.u = Uint8Array.from(s, y => y.charCodeAt(0)); x.b = null; } let b; try { b = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000).decodeAudioData(x.u.buffer.slice(0)); } catch { return; } if (id !== musId) return; const s = c.createBufferSource(), a = c.createGain(); s.buffer = b; a.gain.setValueAtTime(0, c.currentTime); a.gain.linearRampToValueAtTime(1, c.currentTime + 1.5); s.connect(a); a.connect(bus.duck); mus = { s, a }; s.onended = () => setTimeout(next, 4000); s.start(); }; next();
  }
  document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume(); });
  return { start, volume, load, ok, ev, tick, sel, ack, ready, adv, music, hush, at, ui: () => play('click', .7, 0, { vary: .04 }), bad: () => ok('bad', 250) && play('bad', .8, 0, { vary: 0 }), alert: () => ok('alarm', 3000) && play('alarm', .9, 0, { vary: 0 }), good: () => play('good', .8, 0, { vary: 0 }), get ctx() { return c; }, get state() { return { ctx: c && c.state, music: musName, on: !!mus, unit: !!unitV, adv: advOn, playing }; } };
};
