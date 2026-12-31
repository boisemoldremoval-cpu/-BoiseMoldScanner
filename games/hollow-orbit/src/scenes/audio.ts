import type { Ev } from '../systems/sim';
/** Every sound is synthesised, so there are no audio files to load or license. */
export class Audio {
  private c: AudioContext | null = null; private out!: GainNode; private mus!: GainNode; private echo!: DelayNode; private noise!: AudioBuffer; private step = 0; private nextT = 0; private last: Record<string, number> = {};
  sfx = 0.7; music = 0.5; heat = 0; mode: 'hub' | 'dungeon' | 'boss' = 'hub'; root = 0;
  start() {
    if (this.c) { void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch { return; }
    const c = this.c, comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.out = c.createGain(); this.mus = c.createGain(); this.out.connect(comp); this.mus.connect(comp);
    this.echo = c.createDelay(1); this.echo.delayTime.value = 0.36; const fb = c.createGain(); fb.gain.value = 0.42; const w = c.createGain(); w.gain.value = 0.35; this.echo.connect(fb).connect(this.echo); this.echo.connect(w).connect(this.mus);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.volumes(); this.nextT = c.currentTime + 0.1;
  }
  volumes() { if (this.c) { this.out.gain.value = this.sfx * 0.8; this.mus.gain.value = this.music * 0.55; } }
  private tone(f: number, f2: number, dur: number, v: number, type: OscillatorType = 'sine', at = 0, dest: AudioNode = this.out, att = 0.004) {
    const c = this.c!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  private hiss(dur: number, v: number, f: number, f2: number, q = 1, at = 0, type: BiquadFilterType = 'bandpass', dest: AudioNode = this.out) {
    const c = this.c!, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  ui(k: 'click' | 'open' | 'equip' | 'bad' | 'upgrade') { if (!this.c) return; if (k === 'click') this.tone(900, 700, 0.05, 0.12, 'square'); if (k === 'open') { this.tone(300, 620, 0.12, 0.12, 'triangle'); } if (k === 'equip') { this.hiss(0.08, 0.3, 3000, 900); this.tone(220, 330, 0.12, 0.2, 'triangle'); } if (k === 'bad') this.tone(170, 110, 0.16, 0.2, 'square'); if (k === 'upgrade') for (let i = 0; i < 3; i++) this.tone(440 * [1, 1.25, 1.5][i], 440 * [1, 1.25, 1.5][i], 0.25, 0.14, 'triangle', i * 0.07); }
  handle(e: Ev, hx: number, hz: number) {
    if (!this.c || this.c.state !== 'running') return;
    const now = this.c.currentTime, d = e.x === undefined ? 0 : Math.hypot(e.x - hx, (e.z ?? hz) - hz), v = Math.max(0, 1 - d / 24), gap = e.t === 'dmg' ? 0.035 : 0.045;
    if (v <= 0 || now - (this.last[e.t] ?? -1) < gap) return; this.last[e.t] = now; const p = 0.92 + Math.random() * 0.16;
    switch (e.t) {
      case 'swing': if (e.kind === 'pistol') { this.tone(1500 * p, 240, 0.12, 0.2, 'sawtooth'); this.hiss(0.06, 0.25, 5000, 1500); } else if (e.kind === 'hammer') { this.hiss(0.26, 0.4, 260, 900, 1.5); this.tone(130 * p, 45, 0.28, 0.5); } else { this.hiss(0.15, 0.34, 1200 * p, 4200, 2.2); this.tone(420 * p, 760, 0.09, 0.07, 'sawtooth'); } break;
      case 'dmg': this.hiss(0.09, 0.32 * v, 1900 * p, 500, 1.2); this.tone((e.crit ? 240 : 170) * p, 60, 0.11, (e.crit ? 0.42 : 0.26) * v, 'triangle'); if (e.crit) this.tone(1700 * p, 1100, 0.12, 0.1 * v, 'square'); break;
      case 'kill': this.hiss(e.big ? 0.8 : 0.3, 0.5 * v, 900, 110, 0.7); this.tone(150 * p, 32, e.big ? 0.7 : 0.26, 0.45 * v); break;
      case 'hurt': this.tone(200 * p, 80, 0.2, 0.42, 'sawtooth'); this.hiss(0.12, 0.35, 700, 200); break;
      case 'nova': this.tone(90, 420, 0.1, 0.4, 'sawtooth'); this.tone(420, 50, 0.5, 0.4, 'triangle', 0.08); this.hiss(0.5, 0.45, 4000, 300, 0.6); break;
      case 'bolt': for (let i = 0; i < 4; i++) this.hiss(0.05, 0.3 * v, 3000 + Math.random() * 4000, 1500, 3, i * 0.03); this.tone(900 * p, 90, 0.16, 0.16 * v, 'square'); break;
      case 'boom': case 'land': if (e.kind === 'none') break; this.tone(110 * p, 26, 0.55, 0.65 * v); this.hiss(0.5, 0.55 * v, 1500, 80, 0.5, 0, 'lowpass'); if (e.kind === 'lance') this.tone(2400, 120, 0.4, 0.2 * v, 'sawtooth'); break;
      case 'cast': if (e.kind === 'blink') { this.tone(260, 1500, 0.16, 0.24, 'sawtooth'); this.hiss(0.22, 0.3, 700, 6000); } if (e.kind === 'drone') { this.tone(520, 1040, 0.18, 0.16, 'square'); this.tone(780, 1560, 0.18, 0.12, 'square', 0.1); } if (e.kind === 'lance') this.tone(1900, 380, 0.7, 0.12, 'sine'); if (e.kind === 'overdrive') { this.tone(70, 300, 0.6, 0.45, 'sawtooth'); } break;
      case 'eshot': this.tone(560 * p, 210, 0.14, 0.12 * v, 'square'); break;
      case 'dshot': this.tone(1900 * p, 900, 0.06, 0.05 * v, 'square'); break;
      case 'dodge': this.hiss(0.2, 0.24, 500, 2200, 1); break;
      case 'break': case 'clang': this.hiss(0.2, 0.36 * v, 2400, 350); this.tone(330 * p, 140, 0.12, 0.2 * v, 'square'); break;
      case 'heal': for (let i = 0; i < 4; i++) this.tone(330 * 1.26 ** i, 330 * 1.26 ** i, 0.22, 0.13, 'sine', i * 0.06); break;
      case 'scrap': this.tone(1500 * p, 2100, 0.07, 0.1, 'triangle'); this.tone(2200 * p, 2700, 0.07, 0.07, 'triangle', 0.04); break;
      case 'cells': this.tone(480, 960, 0.12, 0.14); break;
      case 'drop': if ((e.n ?? 0) >= 2) { const m = e.n === 3 ? [1, 1.5, 2, 3] : [1, 1.5]; m.forEach((k, i) => this.tone(523 * k, 523 * k, 0.7, 0.2, 'triangle', i * 0.09)); } else if (e.n! >= 0) this.tone(700 * p, 480, 0.09, 0.12 * v, 'triangle'); break;
      case 'gotitem': this.ui('equip'); break;
      case 'level': [1, 1.25, 1.5, 2, 2.5].forEach((k, i) => this.tone(392 * k, 392 * k, 0.6, 0.2, 'triangle', i * 0.08)); break;
      case 'boss': case 'phase': this.tone(62, 40, 1.8, 0.6, 'sawtooth', 0, this.out, 0.3); this.tone(93, 58, 1.6, 0.3, 'sawtooth', 0.1, this.out, 0.3); break;
      case 'bossdead': this.tone(200, 24, 2.2, 0.8); this.hiss(2, 0.6, 3000, 60, 0.4, 0, 'lowpass'); [1, 1.5, 2, 2.5, 3].forEach((k, i) => this.tone(262 * k, 262 * k, 1.4, 0.18, 'triangle', 0.8 + i * 0.14)); break;
      case 'dead': this.tone(300, 30, 1.8, 0.5, 'sawtooth'); this.hiss(1.5, 0.4, 900, 60); break;
      case 'shieldbreak': this.hiss(0.3, 0.4 * v, 6000, 1500, 3); this.tone(1300, 300, 0.25, 0.2 * v, 'triangle'); break;
      case 'use': this.ui('open'); break;
      case 'quest': [1, 1.33, 2].forEach((k, i) => this.tone(330 * k, 330 * k, 0.5, 0.15, 'triangle', i * 0.12)); break;
    }
  }
  /** Generative score: a drone and sparse bells that gain a pulse and drums as fights heat up. */
  update(combat: boolean, dt: number) {
    if (!this.c || this.c.state !== 'running') return;
    this.heat += ((combat ? 1 : 0) - this.heat) * Math.min(1, dt * (combat ? 1.4 : 0.35));
    if (this.nextT < this.c.currentTime - 0.5) this.nextT = this.c.currentTime + 0.05;
    const bpm = this.mode === 'boss' ? 132 : 104, len = 60 / bpm / 4;
    while (this.nextT < this.c.currentTime + 0.15) {
      const at = Math.max(0, this.nextT - this.c.currentTime), s = this.step, bar = Math.floor(s / 16), h = this.mode === 'boss' ? Math.max(0.85, this.heat) : this.mode === 'hub' ? 0 : this.heat;
      const base = 55 * 2 ** ((this.root + [0, 0, -4, -2, 0, 3, -4, -5][bar % 8]) / 12), scale = [0, 3, 5, 7, 10, 12, 15];
      if (s % 32 === 0) { for (const k of [1, 1.498, 2.004]) this.tone(base * k, base * k, len * 36, 0.13, 'sawtooth', at, this.lp(420 + h * 500), len * 9); }
      if (s % 4 === 0 && Math.random() < (this.mode === 'hub' ? 0.55 : 0.28)) this.tone(base * 8 * 2 ** (scale[Math.floor(Math.random() * 7)] / 12), base * 8, 1.1, 0.05, 'sine', at, this.echo);
      if (h > 0.25) {
        if (s % 2 === 0) this.tone(base * [1, 1, 2, 1, 1, 1.5, 1, 2][(s / 2) % 8], base * 0.98, len * 1.7, 0.2 * h, 'sawtooth', at, this.lp(300 + h * 900));
        if (s % 8 === 0 || (this.mode === 'boss' && s % 16 === 10)) this.tone(130, 38, 0.24, 0.62 * h, 'sine', at, this.mus);
        if (s % 16 === 4 || s % 16 === 12) this.hiss(0.16, 0.26 * h, 1900, 700, 0.8, at, 'bandpass', this.mus);
        if (s % 2 === 1) this.hiss(0.035, 0.1 * h, 9000, 7000, 1, at, 'highpass', this.mus);
      }
      this.step++; this.nextT += len;
    }
  }
  private lp(f: number) { const b = this.c!.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = 2; b.connect(this.mus); return b; }
}
