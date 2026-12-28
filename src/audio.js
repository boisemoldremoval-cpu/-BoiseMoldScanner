import { rand, clamp } from './util.js';
const FILES = 'boom boom2 break1 chest chop cloth coins confirm equip error glass gong head hit hover hurt metal1 metal2 pickup pistol pump reload reload2 rifle shotgun smg sniper splash spring step0 step2 step4 step6 stone1 ui wood1 wood2'.split(' ');
export class Audio {
  constructor() { this.buf = {}; this.vol = .8; this.L = { x: 0, y: 0, z: 0, yaw: 0 }; this.raw = Promise.all(FILES.map(f => fetch(`assets/snd/${f}.mp3`).then(r => r.arrayBuffer()).then(b => [f, b]).catch(() => null))); }
  sleep(off) { const c = this.ctx; if (!c) return; if (off) c.suspend().catch(() => { }); else if (c.state !== 'running') c.resume().catch(() => { }); } // a call or another app silences the page; it has to be woken again
  async start() { // called from a click, as browsers require
    if (this.ctx) { this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C();
    this.out = c.createGain(); this.out.gain.value = this.vol; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.out.connect(k).connect(c.destination);
    // a short outdoor tail, so shots ring across the island
    const n = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4) * (i < 1500 ? i / 1500 : 1); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .3; this.rev.connect(rg).connect(this.out); this.ambience();
    for (const x of await this.raw) if (x) c.decodeAudioData(x[1].slice(0)).then(b => this.buf[x[0]] = b).catch(() => { });
  }
  setVolume(v) { this.vol = v; if (this.out) this.out.gain.value = v; }
  noise(sec) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 8; } return b; }
  ambience() {
    const c = this.ctx, b = this.noise(6), mk = (f, q, g, rate, depth) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const a = c.createGain(); a.gain.value = g; const o = c.createOscillator(), og = c.createGain(); o.frequency.value = rate; og.gain.value = depth; o.connect(og).connect(a.gain); o.start(); s.connect(fl).connect(a).connect(this.out); s.start(0, Math.random() * 5); return a; };
    mk(420, .5, .10, .07, .05); this.sea = mk(700, .4, .0, .12, .04); this.storm = mk(140, .7, 0, .3, .0);
  }
  play(n, v = 1, rate = 1, dest) { const c = this.ctx, b = this.buf[n]; if (!c || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(dest || this.out); s.start(); return s; }
  at(n, x, y, z, v = 1, rate = 1, far = 90, wet = 0) {
    const c = this.ctx; if (!c || !this.buf[n]) return; const dx = x - this.L.x, dy = y - this.L.y, dz = z - this.L.z, d = Math.hypot(dx, dy, dz); if (d > far) return;
    const g = c.createGain(); g.gain.value = 1 / (1 + d * .09) * (1 - d / far * .5); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(19000 - d * 230, 1400, 19000); const p = c.createStereoPanner(), r = dx * Math.cos(this.L.yaw) - dz * Math.sin(this.L.yaw); p.pan.value = clamp(r / (d + 2), -1, 1) * .85; f.connect(g).connect(p).connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(this.rev); } this.play(n, v, rate, f);
  }
  thump(x, y, z, k = 1) { // low body under gunfire and blasts
    const c = this.ctx; if (!c) return; const d = Math.hypot(x - this.L.x, z - this.L.z), o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .11 * k); g.gain.setValueAtTime(.55 * Math.min(1.4, k) / (1 + d * .08), t); g.gain.exponentialRampToValueAtTime(.001, t + .16 * k); o.connect(g).connect(this.out); o.start(); o.stop(t + .2 * k);
  }
  chord(ns, gap = .09, v = .11) { const c = this.ctx; if (!c) return; ns.forEach((n, i) => { const t = c.currentTime + i * gap; for (const det of [-4, 4]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; o.type = 'sawtooth'; o.frequency.value = 220 * 2 ** (n / 12); o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); o.connect(f).connect(g).connect(this.rev); g.connect(this.out); o.start(t); o.stop(t + 1.6); } }); }
}
