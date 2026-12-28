/* ---------- sound (synthesized, starts after the first click or key) ---------- */
const SND = {ac: null, on: true, unlocked: false};
try { SND.on = localStorage.getItem("rb-sound") !== "off"; } catch (e) {}
function audio() {
  if (!SND.on || !SND.unlocked) return null;
  if (!SND.ac) { try { SND.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (SND.ac.state === "suspended") SND.ac.resume().catch(() => {});
  loadSounds();
  return SND.ac;
}
// recorded card and chip sounds (see sounds.js), decoded once the first tap unlocks audio
const SBUF = {};
function loadSounds() {
  const a = SND.ac; if (!a || loadSounds.done || typeof SOUNDS === "undefined") return; loadSounds.done = true;
  for (const [k, list] of Object.entries(SOUNDS)) { SBUF[k] = []; list.forEach((uri, i) => {
    try { const bin = atob(uri.slice(uri.indexOf(",") + 1)), u8 = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) u8[j] = bin.charCodeAt(j);
      const ok = buf => { SBUF[k][i] = buf; }, r = a.decodeAudioData(u8.buffer, ok, () => {}); if (r && r.then) r.then(ok, () => {}); } catch (e) {} }); }
}
function play(k, when, vol) {
  const a = audio(); if (!a) return false;
  const list = (SBUF[k] || []).filter(Boolean); if (!list.length) return false;
  const src = a.createBufferSource(), g = a.createGain(); src.buffer = list[Math.floor(Math.random() * list.length)]; g.gain.value = vol == null ? 0.8 : vol;
  src.connect(g); g.connect(a.destination); src.start(a.currentTime + (when || 0)); return true;
}
function noise(dur, freq, q, gain, when) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + (when || 0), len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
}
function tone(freq, dur, gain, when, type) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + (when || 0);
  const o = a.createOscillator(), g = a.createGain(); o.type = type || "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
// recorded sounds where we have them, synthesized ones as the fallback
const sfx = {
  card: w => play("deal", w, 0.45) || noise(0.06, 2400, 0.8, 0.55, w),
  tick: w => noise(0.05, 2600, 0.8, 0.45, w),
  place: w => play("place", w, 0.7) || noise(0.06, 2400, 0.8, 0.55, w),
  shuffle: () => play("shuffle", 0, 0.55),
  raise: w => play("raise", w, 0.75) || sfx.chip(w),
  chip: w => play("chip", w, 0.75) || (noise(0.025, 5200, 7, 0.6, w), noise(0.03, 4100, 7, 0.45, (w || 0) + 0.05)),
  chips: w => { if (play("pot", w, 0.8)) { play("chip", (w || 0) + 0.14, 0.6); play("pot", (w || 0) + 0.26, 0.55); return; }
    for (let k = 0; k < 5; k++) noise(0.025, 3800 + Math.random() * 1800, 6, 0.4, (w || 0) + k * 0.045 + Math.random() * 0.02); },
  check: () => { tone(150, 0.07, 0.35, 0, "triangle"); tone(150, 0.07, 0.3, 0.12, "triangle"); },
  fold: () => play("fold", 0, 0.55) || noise(0.16, 900, 0.5, 0.3),
  turn: () => { tone(784, 0.16, 0.08); tone(1175, 0.24, 0.07, 0.11); },
  win: () => [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.32, 0.07, k * 0.09, "triangle")),
};
/* background music: a slow parlour-piano stride, made on the fly */
const MUS = {on: false, gain: null, next: 0, bar: 0, timer: null};
const PROG = [[48, [64, 67, 72]], [45, [61, 64, 67]], [50, [65, 69, 72]], [43, [65, 67, 71]], [48, [64, 67, 72]], [53, [65, 69, 72]], [43, [62, 65, 71]], [48, [64, 67, 72]]];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function pnote(a, m, t, dur, vol) {
  for (const [mul, v, ty] of [[1, 1, "triangle"], [2, 0.25, "sine"]]) {
    const o = a.createOscillator(), g = a.createGain(); o.type = ty; o.frequency.value = hz(m) * mul;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(MUS.sgain); o.start(t); o.stop(t + dur + 0.05);
  }
}
function musicTick() {
  const a = SND.ac; if (!a || !MUS.timer) return;
  const beat = 0.62;
  while (MUS.next < a.currentTime + 0.8) {
    const t0 = Math.max(MUS.next, a.currentTime + 0.05), [bass, ch] = PROG[MUS.bar % PROG.length], r = rng("bar" + MUS.bar);
    pnote(a, bass, t0, beat * 0.95, 0.5); pnote(a, bass + 7, t0 + 2 * beat, beat * 0.95, 0.42);
    for (const b of [1, 3]) ch.forEach(m => pnote(a, m, t0 + b * beat, beat * 0.6, 0.2));
    for (let i = 0; i < 8; i++) if (r() < 0.55) pnote(a, ch[Math.floor(r() * 3)] + 12, t0 + i * beat / 2, beat * 0.5, 0.22);
    MUS.next = t0 + 4 * beat; MUS.bar++;
  }
}
// Menu music: a recorded ragtime track on the intro, lobby and menus. It fades out when you sit at a
// table, so the cards and chips are all you hear while you play, and comes back when you leave.
const MUSIC_VOL = 0.32;
function syncMusic() {
  const want = MUS.on && SND.on && SND.unlocked && ctx.view !== "table" && !document.hidden;
  // the recorded track arrives just after the game starts; until then stay quiet (the built-in tune is only a fallback)
  if (!window.RB_MUSIC && !MUS.synth) { if (document.readyState === "complete") MUS.synth = true; else { if (!MUS.waiting) { MUS.waiting = true; addEventListener("rb-music", () => syncMusic(), {once: true}); addEventListener("load", () => syncMusic(), {once: true}); } return; } }
  if (MUS.synth) { if (want !== !!MUS.timer) synthMusic(want); return; }
  let el = MUS.el;
  if (!el) {
    if (!want) return;
    try { el = MUS.el = new Audio(window.RB_MUSIC); } catch (e) { MUS.synth = true; return syncMusic(); }
    el.loop = true; el.preload = "auto"; el.setAttribute("playsinline", "");
    el.addEventListener("error", () => { MUS.synth = true; MUS.el = null; syncMusic(); });
    try { const a = audio(); if (a) { MUS.node = a.createMediaElementSource(el); MUS.gain = a.createGain(); MUS.gain.gain.value = 0.0001; MUS.node.connect(MUS.gain); MUS.gain.connect(a.destination); } } catch (e) { MUS.gain = null; }
  }
  const a = SND.ac, g = MUS.node && MUS.gain && a;
  clearInterval(MUS.fade);
  if (want) {
    if (el.paused) el.play().catch(() => {});
    if (g) { MUS.gain.gain.cancelScheduledValues(a.currentTime); MUS.gain.gain.setTargetAtTime(MUSIC_VOL, a.currentTime, 0.7); } else el.volume = MUSIC_VOL;
  } else if (!el.paused) {
    if (g) { MUS.gain.gain.cancelScheduledValues(a.currentTime); MUS.gain.gain.setTargetAtTime(0.0001, a.currentTime, 0.25); }
    else { let v = el.volume; MUS.fade = setInterval(() => { v = Math.max(0, v - 0.04); el.volume = v; if (!v) clearInterval(MUS.fade); }, 40); }
    MUS.fade2 && clearTimeout(MUS.fade2); MUS.fade2 = setTimeout(() => { if (!(MUS.on && SND.on && ctx.view !== "table" && !document.hidden)) el.pause(); }, 1200);
  }
}
function setMusic(on) { MUS.on = !!on; syncMusic(); }
// fallback when the recording can't play: the old made-on-the-fly parlour piano
function synthMusic(on) {
  clearInterval(MUS.timer); MUS.timer = null;
  if (!on) { if (MUS.sgain && SND.ac) MUS.sgain.gain.setTargetAtTime(0.0001, SND.ac.currentTime, 0.3); return; }
  if (!SND.unlocked) return;
  if (!SND.ac) { try { SND.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  const a = SND.ac; if (a.state === "suspended") a.resume().catch(() => {});
  if (!MUS.sgain) { MUS.sgain = a.createGain(); MUS.sgain.connect(a.destination); }
  MUS.sgain.gain.cancelScheduledValues(a.currentTime); MUS.sgain.gain.setValueAtTime(0.0001, a.currentTime); MUS.sgain.gain.setTargetAtTime(0.09, a.currentTime, 0.6);
  MUS.next = a.currentTime + 0.1; musicTick(); MUS.timer = setInterval(musicTick, 250);
}
document.addEventListener("visibilitychange", () => syncMusic());
// Phones only let a page start sound inside a real tap, and iPhones may ignore the first one (or a pointerdown),
// so keep trying on every tap until the audio is actually running.
function unlockAudio() {
  const first = !SND.unlocked; SND.unlocked = true;
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}   // play even with the iPhone silent switch on
  if (first) MUS.on = !!loadOpts().music;
  const a = audio(); if (!a) return;
  if (a.state !== "running") a.resume().catch(() => {});
  if (!SND.primed) { try { const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0); SND.primed = true; } catch (e) {} }
  if (!SND.el) { try { SND.el = new Audio(SILENT_MP3); SND.el.loop = true; SND.el.volume = 0.01; SND.el.setAttribute("playsinline", ""); SND.el.play().catch(() => { SND.el = null; }); } catch (e) {} }
  syncMusic();
  if (a.state === "running" && SND.el) for (const ev of ["pointerdown", "touchend", "click", "keydown"]) removeEventListener(ev, unlockAudio, true);
}
// a short silent clip: playing it through an audio element moves iPhones to the "media" sound channel
const SILENT_MP3 = "data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAyAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAWAAAJsQAdHR0dKCgoKCgzMzMzPT09PT1ISEhIU1NTU1NeXl5eaWlpaWlzc3Nzfn5+fn6JiYmJlJSUlJSenp6enqmpqam0tLS0tL+/v7/KysrKytTU1NTf39/f3+rq6ur19fX19f////8AAAAATGF2YzYzLjEuAAAAAAAAAAAAAAAAJAQvAAAAAAAACbFJCZGpAAAAAAAAAAAAAAAAAP/zQMQAAAADSAAAAABMQU1FNC4xIChhbHBoYSAwKVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxFsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xIChhbHBoYSAwKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xIChhbHBoYSAwKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjEgKGFscGhhIDApVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjEgKGFscGhhIDApVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xIChhbHBoYSAwKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xIChhbHBoYSAwKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjEgKGFscGhhIDApVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjEgKGFscGhhIDApVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xIChhbHBoYSAwKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xIChhbHBoYSAwKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjEgKGFscGhhIDApVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsSjAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjEgKGFscGhhIDApVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMSAoYWxwaGEgMClVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=";
for (const ev of ["pointerdown", "touchend", "click", "keydown"]) addEventListener(ev, unlockAudio, true);
document.addEventListener("visibilitychange", () => { if (!document.hidden && SND.ac && SND.ac.state !== "running") SND.ac.resume().catch(() => {}); });
const ico = n => '<span class="ico" style="background-image:var(--ic-' + n + ')" aria-hidden="true"></span>';
function renderSnd() {
  const b = $("snd"); b.setAttribute("aria-pressed", SND.on ? "true" : "false");
  b.innerHTML = ico(SND.on ? "sound" : "soundoff") + (SND.on ? "Sound on" : "Sound off");
}
$("snd").addEventListener("click", () => { SND.on = !SND.on; try { localStorage.setItem("rb-sound", SND.on ? "on" : "off"); } catch (e) {} renderSnd(); if (SND.on) { unlockAudio(); sfx.chip(); } syncMusic(); });
renderSnd();

/* ---------- features borrowed from the big poker apps ---------- */
const PHRASES = ["Nice hand", "Good game", "Well played", "Unlucky", "Wow", "Thanks", "Good luck", "Thinking…", "Your move", "nh", "lol", "Ship it!", "All in!", "gl",
  "Hi all", "Ugh", "Sick river", "Let's go!", "Hmm…", "brb", "Back", "gg, I'm out"];
// emoji reactions ride on the same channel as quick chat, as keys from 100 up
const EMOJIS = ["😂", "😎", "😮", "😡", "😭", "👍", "👏", "🔥", "💰", "🍀", "🤔", "🙏"];
const EMO = 100, isEmo = k => k >= EMO && k < EMO + EMOJIS.length;
const SAY = {e_lol: EMO, e_cool: EMO + 1, e_wow: EMO + 2, e_mad: EMO + 3, e_cry: EMO + 4, e_thumb: EMO + 5, e_clap: EMO + 6, e_fire: EMO + 7, e_money: EMO + 8, e_luck: EMO + 9, e_think: EMO + 10, e_pray: EMO + 11,
  nice: 0, gg: 1, wp: 2, unlucky: 3, wow: 4, thanks: 5, goodluck: 6, thinking: 7, nh: 9, lol: 10, ship: 11, allin: 12, gl: 13, hi: 14, ugh: 15, sick: 16, letsgo: 17, hmm: 18, brb: 19, back: 20, out: 21};
const TB_SECS = 20;
const DAILY = [1000, 1500, 2000, 2500, 3000, 4000, 5000];
// things you can toss at another player from their profile
const ITEMS = [["🍺", "a beer"], ["🌹", "a rose"], ["🍅", "a tomato"], ["💋", "a kiss"], ["🎉", "confetti"], ["🍀", "a lucky clover"]];
// achievements: each pays free chips once
const ACH = [
  {id: "first", t: "First pot", d: "Win your first hand", r: 500, ok: s => s.wins >= 1},
  {id: "regular", t: "Regular", d: "Play 100 hands", r: 2000, ok: s => s.hands >= 100},
  {id: "grinder", t: "River rat", d: "Play 1,000 hands", r: 10000, ok: s => s.hands >= 1000},
  {id: "shark", t: "Card shark", d: "Win 100 hands", r: 5000, ok: s => s.wins >= 100},
  {id: "bigpot", t: "Big pot", d: "Win a pot of 10,000 or more", r: 2500, ok: s => s.biggest >= 10000},
  {id: "boat", t: "Full boat", d: "Show down a full house or better", r: 1500, ok: s => (s.best || 0) >= 6 * 371293},
  {id: "quads", t: "Four of a kind", d: "Show down four of a kind", r: 5000, ok: s => (s.best || 0) >= 7 * 371293},
  {id: "royal", t: "Royal flush", d: "Show down a royal flush", r: 50000, ok: s => s.royal >= 1},
  {id: "allin", t: "All or nothing", d: "Win an all-in showdown", r: 1500, ok: s => s.allin >= 1},
  {id: "champ", t: "Champion", d: "Win a Spin or Sit & Go", r: 2500, ok: s => s.twins >= 1},
  {id: "lvl10", t: "Old hand", d: "Reach level 10", r: 5000, ok: (s, b) => levelOf(b.xp) >= 10},
  {id: "week", t: "Loyal deckhand", d: "Collect a 7-day bonus streak", r: 5000, ok: (s, b) => ((b.daily || {}).streak || 0) >= 7},
];
// weekly leaderboard: weeks start Monday; each bank keeps its net at the start of the week
const WEEK_PRIZES = [50000, 25000, 10000];
const weekKey = (off = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7); return "W" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
const netOf = (pid, d) => d.balance + chipsOnTables(pid) - d.received + (d.spent || 0);   // chips spent on looks aren't losses
function weekScore(pid, d, key) {
  if (!d || typeof d.balance !== "number") return null;
  if (d.week && d.week.k === key) return netOf(pid, d) - d.week.base;
  if (d.prevWeek && d.prevWeek.k === key) return d.prevWeek.net;
  return null;
}
function rollWeek(b) {
  const k = weekKey(); if (b.week && b.week.k === k) return;
  const net = netOf(ctx.me, b);
  if (b.week) b.prevWeek = {k: b.week.k, net: net - b.week.base, claimed: false};
  b.week = {k, base: net};
}
const statsOf = b => Object.assign({hands: 0, wins: 0, biggest: 0, best: 0, royal: 0, allin: 0, twins: 0}, (b && b.stats) || {});
function checkAch(b) {
  const s = statsOf(b), got = []; b.ach = b.ach || {};
  for (const a of ACH) if (!b.ach[a.id] && a.ok(s, b)) { b.ach[a.id] = Date.now(); b.balance += a.r; b.received += a.r; got.push(a); }
  return got;
}
const MISSIONS = [
  {id: "play", t: "Play 15 hands", n: 15, r: 800}, {id: "flop", t: "See 6 flops", n: 6, r: 600},
  {id: "win", t: "Win 4 pots", n: 4, r: 1200}, {id: "big", t: "Win a pot of 20+ big blinds", n: 1, r: 1500},
  {id: "strong", t: "Win with two pair or better", n: 1, r: 1000}, {id: "river", t: "Reach showdown 3 times", n: 3, r: 900},
  {id: "allin", t: "Win an all-in showdown", n: 1, r: 2000}];
const SPIN_BUYINS = [500, 2000, 10000], SPIN_STACK = 500, SPIN_LEVEL_MS = 90000;
const SPIN_MULTS = [[2, 0.50], [3, 0.36], [4, 0.10], [6, 0.03], [8, 0.01]];
// sit & go: five players, equal stacks, no rebuys, top two paid
const SNG_BUYINS = [1000, 5000, 25000], SNG_STACK = 1500, SNG_LEVEL_MS = 150000, SNG_PAYS = [0.7, 0.3], SNG9_PAYS = [0.5, 0.3, 0.2];
// lucky bonus: a free wheel every two hours
const LUCKY_MS = 2 * 3600 * 1000, LUCKY = [[500, 0.28], [1000, 0.26], [1500, 0.18], [2500, 0.13], [5000, 0.09], [10000, 0.05], [25000, 0.01]];
const SPIN_LEVELS = [[10, 20], [15, 30], [20, 40], [30, 60], [40, 80], [60, 120], [80, 160], [100, 200], [150, 300], [200, 400], [300, 600], [500, 1000]];
CFG.spin = {id: "spin", name: "Riverboat Spin", sb: 10, bb: 20, minBuy: 0, maxBuy: 0, felt: ["#3a2c5c", "#56428a", "#1f1636"], note: "3 players · winner takes all"};
CFG.sng = {id: "sng", name: "Riverboat Sit & Go", sb: 10, bb: 20, minBuy: 0, maxBuy: 0, felt: ["#20304f", "#2c4470", "#121c30"], note: "5 players · top 2 paid"};
const tName = t => t && t.kind === "sng" ? "Sit & Go" : "Spin";
const againAttr = t => t && t.kind === "sng" ? 'data-sng="' + t.buyIn + '" data-size="' + (t.size || 5) + '"' : 'data-spin="' + t.buyIn + '"';
const turnMs = T => (T && T.turn) || TURN_MS;
const OPT_DEF = {max: true, rebuy: false, topoff: false, music: true, buzz: true, odds: false};
// settings live in this browser; if storage is blocked they still work for this visit
let optsMem = null;
function loadOpts() { let v = null; try { v = JSON.parse(localStorage.getItem("rb-opts") || "null"); } catch (e) {} return Object.assign({}, OPT_DEF, v || optsMem || {}); }
function saveOpts(o) { optsMem = Object.assign({}, o); try { localStorage.setItem("rb-opts", JSON.stringify(o)); } catch (e) {} }
const luckyLeft = b => b ? Math.max(0, (b.lucky || 0) + LUCKY_MS - Date.now()) : LUCKY_MS;
const dayKey = (off = 0) => { const d = new Date(Date.now() + off * 86400000); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const levelOf = xp => Math.floor(Math.sqrt((xp || 0) / 20)) + 1;

/* ---------- context ---------- */
const ctx = {db: null, user: null, me: null, tab: Math.random().toString(36).slice(2, 9), local: false, canWrite: false,
  isHost: false, T: null, P: null, keys: null, hole: null, holeHand: -1, names: {}, pending: false, busy: false,
  botKey: "", botDue: 0, raiseTo: 0, dockKey: "", logKey: "", pre: null, preHand: -1, avatars: {},
  tableId: null, page: "home", buyFor: null, private: false, chatOpen: false, forfeit: false, view: "lobby", tables: {}, bank: null, banks: {}, buySeat: -1, addOn: false, buyAmt: 0, switchTo: null, lobbyKey: ""};
let tableRef = null, hostGen = 0;

function savePriv() {
  if (!ctx.db || !ctx.isHost || !ctx.P || !ctx.tableId) return;
  ctx.db.doc("data/users/" + ctx.me + "/dealer-" + ctx.tableId).set(clone(ctx.P)).catch(() => {});
}
let writing = false, dirty = false;
// what a finishing place pays: the winner takes 1st; tied busts share their places
function prizeOf(t, pid) { if (t.winner === pid) return (t.pays || [t.prize])[0] || 0; const o = t.out.find(x => x.pid === pid); return !o ? 0 : o.prize != null ? o.prize : (t.pays || [])[o.place - 1] || 0; }
function spinPayout(T) {
  const t = T.tourney; if (!t || t.paid) return;
  const out = t.out.find(o => o.pid === ctx.me), place = t.winner === ctx.me ? 1 : out ? out.place : 0;
  if (!place) return;
  t.paid = true; const amt = prizeOf(t, ctx.me);
  if (amt > 0) { bankOp(b => { b.balance += amt; if (place === 1) { b.stats = statsOf(b); b.stats.twins++; } }); setTimeout(() => sfx.win(), 200); }
}
async function pushT() {
  if (ctx.private && ctx.T && ctx.T.tourney) spinPayout(ctx.T);
  if (ctx.local && ctx.T && !ctx.private) { ctx.tables[ctx.T.id] = ctx.T; applyCredits(ctx.T.id, ctx.T); }
  render();
  if (!ctx.db || !ctx.isHost || !ctx.T || ctx.private) return;
  // a dealer whose claim has lapsed (say, a throttled background tab) must not overwrite the new dealer's table
  if (Date.now() - (ctx.leaseAt || 0) > 14000) { stopHost(); return; }
  ctx.T.updated = Date.now();
  dirty = true; if (writing) return; writing = true;
  while (dirty && ctx.isHost && ctx.T) {
    dirty = false;
    // a save that never answers must not block every later save
    try { await Promise.race([db_table(ctx.T.id).set(clone(ctx.T)), new Promise((_, no) => setTimeout(() => no({code: "timeout"}), 8000))]); }
    catch (e) { if (e && e.code === "revoked") stopHost(); else if (e && e.code === "timeout") dirty = true; }
  }
  writing = false;
}
const db_table = id => ctx.db.doc("tables/" + id);

async function startHand() {
  const T = ctx.T; const all = eligible(T); if (all.length < 2) return;
  // wait for the big blind (as in Zynga): someone who sat down mid-game is dealt in when the big blind reaches them, or once they post it
  let ready = all.filter(i => !T.seats[i].waitBB || T.seats[i].postNow);
  if (ready.length < 3 || T.tourney) { all.forEach(i => { T.seats[i].waitBB = false; T.seats[i].postNow = false; }); ready = all; }
  let btn = nextFrom(T.button < 0 ? N - 1 : T.button, i => ready.includes(i));
  if (ready.length === 2 && ready.includes(T.lastBB) && T.seats[T.lastBB] && T.seats[T.lastBB].pid === T.lastBBpid) btn = T.lastBB;
  const sbI = ready.length === 2 ? btn : nextFrom(btn, i => ready.includes(i));
  const bbI = nextFrom(sbI, i => all.includes(i));        // a waiting player right after the small blind takes the big blind
  const el = ready.includes(bbI) ? ready : ready.concat([bbI]);
  ctx.busy = true;
  if (T.tourney) tourneyBlinds(T);
  T.runout = false; T.eq = null;
  T.handNo++; T.board = []; T.result = null; T.toAct = -1; T.curBet = T.bb; T.minRaise = T.bb;
  for (const i of el) { const z = T.seats[i]; z.startStack = z.stack; if (z.tilt > 0) z.tilt--; z.tbHands = (z.tbHands || 0) + 1; if (z.tbHands >= 10 && (z.tb ?? 3) < 3) { z.tb = (z.tb ?? 3) + 1; z.tbHands = 0; } }
  T.seats.forEach((s, i) => { if (s) Object.assign(s, {inHand: el.includes(i), bet: 0, contrib: 0, folded: false, allIn: false, acted: false, faced: 0, shown: null, enc: null}); });
  T.button = btn;
  const deck = shuffledDeck(); const P = {handNo: T.handNo, deck, ptr: 0, holes: {}};
  let d = sbI; for (let r = 0; r < 2; r++) for (let k = 0; k < el.length; k++) { (P.holes[d] = P.holes[d] || []).push(dealCard(P)); d = nextFrom(d, i => el.includes(i)); }
  ctx.P = P;
  log(T, null, "#Hand " + T.handNo);
  put(T.seats[sbI], T.sb); log(T, T.seats[sbI].pid, "posts small blind " + fmt(T.seats[sbI].bet));
  put(T.seats[bbI], T.bb); log(T, T.seats[bbI].pid, "posts big blind " + fmt(T.seats[bbI].bet)); T.lastBB = bbI; T.lastBBpid = T.seats[bbI].pid;
  T.blinds = {h: T.handNo, sb: sbI, bb: bbI};   // shown as SB / BB tags on those seats
  for (const i of el) { const z = T.seats[i];
    if (z.postNow && i !== sbI && i !== bbI) { put(z, T.bb); log(T, z.pid, "posts the big blind to play now"); }
    else if (z.postNow && i === sbI && T.bb > T.sb) { put(z, T.bb - T.sb); log(T, z.pid, "posts the rest of the big blind to play now"); }
    z.waitBB = false; z.postNow = false; }
  T.curBet = Math.max(0, ...el.map(i => T.seats[i].bet));   // a big blind all-in for less leaves less to call
  T.phase = "preflop";
  if (ctx.db) {
    for (const i of el) { const s = T.seats[i]; if (!s.bot && s.pub) { try { s.enc = Object.assign(await sealFor(s.pub, P.holes[i]), {h: T.handNo}); } catch (e) { s.enc = null; } } }
    savePriv();
  }
  if (ctx.T !== T || T.phase !== "preflop" || T.result || T.handNo !== P.handNo) { ctx.busy = false; pushT(); return; }
  afterAction(T, P, bbI);
  ctx.busy = false;
  pushT();
}

function handleAction(pid, a) {
  const T = ctx.T, P = ctx.P; if (!T || !a) return;
  const seatOf = T.seats.findIndex(s => s && s.pid === pid);
  const s = seatOf >= 0 ? T.seats[seatOf] : null;
  const amt = Math.floor(Number(a.amount) || 0);
  switch (a.type) {
    case "join": {
      if (s) { if (a.pub) s.pub = a.pub; credit(T, pid, amt); break; }
      if (amt < T.minBuy || amt > T.maxBuy) { credit(T, pid, amt); break; }
      const i = Number.isInteger(a.seat) && a.seat >= 0 && a.seat < N && !T.seats[a.seat] && seatOk(T, a.seat) ? a.seat : T.seats.findIndex((x, j) => !x && seatOk(T, j));
      if (i < 0) { credit(T, pid, amt); break; }
      const midGame = !T.tourney && T.handNo > 0 && eligible(T).length >= 2;
      T.seats[i] = freshSeat(pid, {pub: a.pub || null, stack: amt, waitBB: midGame}); log(T, pid, "sits down with " + fmt(amt));
      { const bs = T.seats.filter(z => z && z.bot); if (bs.length) botSay(T, bs[Math.floor(Math.random() * bs.length)], [SAY.hi, SAY.gl, SAY.goodluck], 0.5); }
      break;
    }
    case "addon": {
      const ok = s && amt > 0 && !(s.inHand && BETTING.includes(T.phase)) && s.stack + amt <= T.maxBuy;
      if (!ok) { credit(T, pid, amt); break; }
      s.stack += amt; s.sitOut = false; s.allIn = false; log(T, pid, "adds " + fmt(amt) + " chips");
      break;
    }
    case "leave": if (s) leaveSeat(T, P, seatOf); break;
    case "sitout": if (s && !T.tourney) { const was = s.sitOut; s.sitOut = !!a.on; s.missed = 0; if (was && !a.on && T.handNo > 0) { s.waitBB = true; s.postNow = false; } log(T, pid, a.on ? "sits out" : "is back"); } break;
    case "act": if (s && a.hand === T.handNo && act(T, P, seatOf, a.kind, a.to)) s.missed = 0; break;
    case "bot": {
      if (!s && pid !== ctx.me) break;
      const i = Number(a.seat); if (!(i >= 0 && i < N) || T.seats[i] || !seatOk(T, i)) break;
      const used = new Set(T.seats.filter(x => x && x.bot).map(x => x.bot));
      const name = BOTS.find(n => !used.has(n)) || "Bot";
      const midGame = !T.tourney && T.handNo > 0 && eligible(T).length >= 2;
      T.seats[i] = freshSeat("bot:" + name + ":" + Date.now().toString(36), {bot: name, stack: botBuy(T), waitBB: midGame});
      log(T, T.seats[i].pid, "joins the table");
      break;
    }
    case "timebank": {
      if (!s || T.toAct !== seatOf || !BETTING.includes(T.phase) || (s.tb ?? 3) <= 0) break;
      s.tb = (s.tb ?? 3) - 1; T.turnStart += TB_SECS * 1000; log(T, pid, "uses the time bank (+" + TB_SECS + "s)"); break;
    }
    case "throw": {
      const j = Number(a.to), o = T.seats[j], k = Number(a.k);
      if (!s || !o || j === seatOf || !(k >= 0 && k < ITEMS.length)) break;
      T.throws = T.throws || {}; const prev = T.throws[pid], now = Date.now();
      if (prev && now - prev.at < 2500) break;
      for (const [p, v] of Object.entries(T.throws)) if (now - v.at > 60000) delete T.throws[p];
      T.throws[pid] = {to: o.pid, k, at: now}; break;
    }
    case "show": {
      // the winner of an uncontested pot may flash their cards, as in Zynga
      const P = ctx.P; if (!s || T.phase !== "showdown" || !T.result || s.shown || !P || !P.holes[seatOf] || P.handNo !== T.handNo) break;
      if (!T.result.winners.some(w => w.s === seatOf && !w.hand)) break;
      s.shown = P.holes[seatOf]; log(T, pid, "shows " + s.shown.map(cardText).join(" ")); break;
    }
    case "postnow": if (s && s.waitBB && !s.inHand) { s.postNow = true; log(T, pid, "will post the big blind to play next hand"); } break;
    case "say": {
      const k = Number(a.k); if (!(k >= 0 && k < PHRASES.length) && !isEmo(k)) break;
      say(T, pid, k); break;
    }
    case "autobots": { if (!s && pid !== ctx.me) break; T.autoBots = !!a.on; log(T, pid, a.on ? "turns automatic bots on" : "turns automatic bots off"); break; }
    case "kick": {
      if (!s && pid !== ctx.me) break;
      const i = Number(a.seat); const b = T.seats[i]; if (!b || !b.bot) break;
      leaveSeat(T, P, i); break;
    }
  }
}
function leaveSeat(T, P, i) {
  const s = T.seats[i];
  if (s.inHand && BETTING.includes(T.phase) && !s.folded && (s.allIn || T.runout)) { s.leaving = true; log(T, s.pid, "will leave after this hand"); }
  else if (s.inHand && BETTING.includes(T.phase) && !s.folded) {
    s.leaving = true; s.folded = true; s.acted = true; log(T, s.pid, "folds and leaves");
    if (T.toAct === i || live(T).length <= 1) afterAction(T, P, i);
  } else if (s.inHand && T.phase !== "waiting") { s.leaving = true; }
  else { credit(T, s.pid, s.stack); T.seats[i] = null; log(T, s.pid, "leaves the table" + (s.bot || !s.stack ? "" : " with " + fmt(s.stack))); }
}

function say(T, pid, k) {
  T.says = T.says || {}; const prev = T.says[pid], now = Date.now();
  if (prev && now - prev.at < (isEmo(k) ? 1200 : 2500)) return false;
  for (const [p, v] of Object.entries(T.says)) if (now - v.at > 60000) delete T.says[p];
  T.says[pid] = {k, at: now}; return true;
}
// each bot has its own manner: how much it talks and how quickly it plays (fixed per name, so regulars feel familiar)
const PERSONAS = new Map();
function persona(name) {
  if (PERSONAS.has(name)) return PERSONAS.get(name);
  let h = 11; for (const c of String(name)) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const st = styleOf(name).name;
  const p = {talk: [0.3, 0.6, 1, 1, 1.4, 1.8][h % 6],                    // quiet … chatty
    pace: st === "Rock" ? 1.3 : st === "Shark" ? 1.1 : st === "Maniac" || st === "Shover" ? 0.72 : 1,   // careful players take longer
    brash: st === "Maniac" || st === "Shover"};
  PERSONAS.set(name, p); return p;
}
// a bot says one of these, sometimes: chattier bots more often; the table hears at most two bot lines a hand, a few seconds apart
function botSay(T, s, ks, p) {
  if (!s || !s.bot || Math.random() >= p * persona(s.bot).talk) return false;
  const now = Date.now(); if (!T.chatCap || T.chatCap.h !== T.handNo) T.chatCap = {h: T.handNo, n: 0, at: 0};
  if (T.chatCap.n >= 2 || now - T.chatCap.at < 3500) return false;
  if (!say(T, s.pid, ks[Math.floor(Math.random() * ks.length)])) return false;
  T.chatCap.n++; T.chatCap.at = now; return true;
}
function tourneyBlinds(T) {
  const lvl = Math.max(0, Math.min(SPIN_LEVELS.length - 1, Math.floor((Date.now() - T.tourney.start) / (T.tourney.levelMs || SPIN_LEVEL_MS))));
  const [sb, bb] = SPIN_LEVELS[lvl];
  if (lvl !== T.tourney.level || T.bb !== bb) { T.tourney.level = lvl; T.sb = sb; T.bb = bb; if (lvl > 0) log(T, null, "Blinds go up to " + fmt(sb) + "/" + fmt(bb) + "."); }
}
// after each hand the bots react like people: a word to the winner, a groan after a bad beat, a goodbye before leaving
function botBanter(T) {
  if (!T.result || T.result.chat) return false;
  T.result.chat = true;
  const wins = new Set(T.result.winners.map(w => w.s)); let said = false;
  const pick = a => a[Math.floor(Math.random() * a.length)], top = T.result.winners[0] && T.seats[T.result.winners[0].s];
  const pot = T.result.winners.reduce((t, w) => t + (w.amt || w.won || 0), 0) || T.seats.reduce((t, z) => t + (z ? Math.max(0, (z.startStack || 0) - z.stack) : 0), 0);
  // now and then a bot that took the pot without a showdown shows what it had (a bluff, or the goods)
  for (const w of T.result.winners) { const s = T.seats[w.s]; if (s && s.bot && !w.hand && !s.shown && ctx.P && ctx.P.holes[w.s] && Math.random() < 0.18) { s.shown = ctx.P.holes[w.s]; log(T, s.pid, "shows " + s.shown.map(cardText).join(" ")); said = true; } }
  const order = T.seats.map((s, i) => i).sort(() => Math.random() - 0.5);
  for (const i of order) {
    const s = T.seats[i]; if (!s || !s.bot || !s.inHand) continue;
    const lost = (s.startStack || 0) - s.stack, won = s.stack - (s.startStack || 0);
    // a big loss puts a bot on tilt for a few hands
    if (!wins.has(i) && lost >= Math.max(20 * T.bb, (s.startStack || 0) * 0.45)) {
      s.tilt = 3 + Math.floor(Math.random() * 4);
      said = botSay(T, s, T.board.length === 5 && s.shown ? [SAY.sick, SAY.ugh, SAY.unlucky, SAY.e_cry, SAY.e_mad] : [SAY.ugh, SAY.wow, SAY.unlucky, SAY.e_mad], 0.6) || said; continue;
    }
    if (wins.has(i)) {
      said = botSay(T, s, won >= 25 * T.bb ? (persona(s.bot).brash ? [SAY.ship, SAY.letsgo, SAY.lol, SAY.e_fire, SAY.e_cool] : [SAY.letsgo, SAY.ship, SAY.thanks, SAY.e_money]) : [SAY.thanks, SAY.ship, SAY.gg, SAY.e_cool], won >= 25 * T.bb ? 0.45 : 0.18) || said;
      // up a lot: sometimes takes the money and runs
      if (!T.tourney && T.autoBots !== false && s.stack >= botBuy(T) * 2.2 && Math.random() < 0.3) { s.goNext = true; botSay(T, s, [SAY.out, SAY.gg], 3) || said; }
    } else if (s.shown) said = botSay(T, s, [SAY.nh, SAY.nice, SAY.wp, SAY.e_clap, SAY.e_thumb], 0.3) || said;
  }
  // a person who wins a big pot gets a word from the table
  if (top && !top.bot && pot >= 15 * T.bb) {
    const pool = T.seats.filter(o => o && o.bot && o.inHand); if (pool.length) said = botSay(T, pick(pool), [SAY.nh, SAY.nice, SAY.wp, SAY.wow, SAY.e_clap, SAY.e_wow], 0.55) || said;
  }
  // now and then someone tosses something at the winner: a beer or a rose, or a tomato from a sore loser
  if (top && Math.random() < 0.14) {
    const pool = T.seats.filter(o => o && o.bot && o !== top), who = pool.length && pick(pool);
    if (who) { const sore = who.inHand && !wins.has(T.seats.indexOf(who)); T.throws = T.throws || {}; T.throws[who.pid] = {to: top.pid, k: sore ? 2 : pick([0, 1, 4]), at: Date.now()}; said = true; }
  }
  // cash tables: someone may decide this was their last hand and say goodbye (they leave before the next deal)
  if (!T.tourney && T.autoBots !== false && !T.seats.some(z => z && z.goNext)) {
    const filled = T.seats.filter(Boolean), over = filled.length > (T.botTarget || 5);
    const leaver = filled.length > 2 && T.seats.find(z => z && z.bot && !z.away && Math.random() < (over ? 0.3 : 0.05));
    if (leaver) { leaver.goNext = true; said = botSay(T, leaver, [SAY.out, SAY.gg, SAY.thanks], 2.5) || said; }
  }
  return said;
}

function addBot(T, i) {
  const used = new Set(T.seats.filter(x => x && x.bot).map(x => x.bot));
  const pool = BOTS.filter(n => !used.has(n)); const name = pool.length ? pool[Math.floor(Math.random() * pool.length)] : "Bot";
  const midGame = !T.tourney && T.handNo > 0 && eligible(T).length >= 2;
  T.seats[i] = freshSeat("bot:" + name + ":" + Date.now().toString(36), {bot: name, stack: botBuy(T), waitBB: midGame});
  log(T, T.seats[i].pid, "joins the table");
  botSay(T, T.seats[i], [SAY.hi, SAY.gl, SAY.goodluck], 0.4);
}
function autoBots(T, needCompany) {
  if (T.autoBots === false) return false;
  const filled = T.seats.filter(Boolean), bots = filled.filter(s => s.bot);
  const free = T.seats.map((s, i) => (s ? -1 : i)).filter(i => i >= 0 && seatOk(T, i) && !(ctx.local && i === ctx.buySeat));
  if (!T.botTarget || Math.random() < 0.12) T.botTarget = 3 + Math.floor(Math.random() * 4);
  if (needCompany) {
    if (free.length <= 2) return false;
    addBot(T, free[Math.floor(Math.random() * free.length)]); return true;
  }
  let changed = false;
  // short breaks: a bot steps away for a few hands ("brb"), then comes back and waits for the big blind like anyone else
  for (const b of bots) if (b.away > 0 && --b.away === 0) { b.sitOut = false; b.waitBB = true; botSay(T, b, [SAY.back], 1.5); log(T, b.pid, "is back"); changed = true; }
  if (!T.tourney && eligible(T).length >= 4 && Math.random() < 0.035) {
    const b = bots.find(z => !z.away && !z.goNext && !z.inHand && z.stack > 0) || bots.find(z => !z.away && !z.goNext && z.stack > 0);
    if (b) { b.sitOut = true; b.away = 2 + Math.floor(Math.random() * 3); botSay(T, b, [SAY.brb], 2); log(T, b.pid, "sits out for a moment"); changed = true; }
  }
  // at most one departure and one arrival per hand (whoever said goodbye goes first)
  const leaver = bots.find(z => z.goNext);
  if (leaver && filled.length > 2) {
    const i = T.seats.indexOf(leaver); T.seats[i] = null; log(T, leaver.pid, "cashes out and leaves"); changed = true;
  } else if (filled.length < T.botTarget && free.length > 2 && Math.random() < 0.55) {
    addBot(T, free[Math.floor(Math.random() * free.length)]); changed = true;
  }
  return changed;
}

let tickTimer = null, unsubActions = null;
function hostTick() {
  const T = ctx.T; if (!T || !ctx.isHost) return;
  if (ctx.tour && ctx.local) return;   // practice waits while the first-hand guide is open
  const now = Date.now();
  // safety nets: a hand set-up that never finished, or an end-of-hand screen with no result, can't freeze the table
  if (ctx.busy) { if (!ctx.busySince) ctx.busySince = now; if (now - ctx.busySince < 15000) return; ctx.busy = false; }
  ctx.busySince = 0;
  if (T.phase === "showdown" && !T.result) { betweenHands(T); pushT(); return; }
  if (T.tourney && (T.tourney.winner || now < T.tourney.start)) return;
  if (T.runout) { if (now - T.runAt > 1150) { runoutStep(T, ctx.P); pushT(); } return; }
  if (T.phase === "showdown" && T.result && !T.result.chat && now - T.result.at > 1000) { if (botBanter(T)) pushT(); return; }
  if (T.phase === "showdown" && T.result && now - T.result.at > (!T.seats.some(z => z && !z.bot) ? 1200 : T.result.winners.some(w => w.hand) ? NEXT_MS : NEXT_QUIET_MS)) { betweenHands(T); autoBots(T, false); if (eligible(T).length >= 2) startHand(); else pushT(); return; }
  if (T.phase === "waiting") {
    if (eligible(T).length >= 2) return startHand();
    // someone is waiting alone: a bot sits down after a short beat
    const ready = eligible(T).filter(i => !T.seats[i].bot).length;
    if (ready && T.autoBots !== false && now - (T.waitSince || 0) > 1800 && autoBots(T, true)) { T.waitSince = now; pushT(); }
    return;
  }
  if (!BETTING.includes(T.phase) || T.toAct < 0) return;
  const s = T.seats[T.toAct]; if (!s) return;
  if (s.bot) {
    const key = T.id + ":" + T.handNo + ":" + T.phase + ":" + T.toAct + ":" + (T.logN || T.log.length);
    if (key !== ctx.botKey) {
      // give a freshly dealt street a beat before the first bot acts
      const fresh = T.curBet === 0 && T.seats.every(o => !o || !o.acted);
      // once no person is still in the hand, the bots play it out quickly
      const peopleIn = T.seats.some(o => o && !o.bot && o.inHand && !o.folded);
      const plan = botMove(T, ctx.P, T.toAct), toCall = T.curBet - s.bet, r = Math.random();
      const hard = plan[0] === "allin" || (plan[0] === "call" && toCall >= s.stack * 0.3) || (plan[0] === "raise" && plan[1] - s.bet >= s.stack * 0.4) || (plan[0] === "fold" && toCall >= s.stack * 0.3);
      const easy = !hard && (plan[0] === "check" || (plan[0] === "fold" && toCall <= T.bb * 2));
      let wait = peopleIn ? (hard ? 1000 + r * 1700 : easy ? 280 + r * 450 : 450 + r * 700) + (fresh ? 250 : 0) : 140 + Math.random() * 180;
      if (peopleIn) {
        const pe = persona(s.bot); wait *= pe.pace * ((s.tilt || 0) > 0 ? 0.7 : 1);     // careful players take longer; tilted ones speed up
        if (!hard && Math.random() < 0.12) wait = 180 + Math.random() * 160;            // a snap check or fold, like someone acting in advance
        if (hard && wait > 1500) botSay(T, s, [SAY.hmm, SAY.thinking, SAY.e_think], 0.15);           // talks it over in a big spot
      }
      // a tough spot sometimes gets the time bank, like a real player thinking it over
      if (peopleIn && hard && Math.random() < 0.05 && (s.tb ?? 3) > 0 && turnMs(T) > 10000) { s.tb = (s.tb ?? 3) - 1; T.turnStart += TB_SECS * 1000; log(T, s.pid, "uses the time bank (+" + TB_SECS + "s)"); wait += 2000 + r * 2500; pushT(); }
      if (plan[0] === "allin" && peopleIn) botSay(T, s, persona(s.bot).brash ? [SAY.allin, SAY.ship, SAY.lol] : [SAY.allin], 0.18);
      ctx.botKey = key; ctx.botPlan = plan; ctx.botDue = now + Math.max(150, Math.min(wait, T.turnStart + turnMs(T) - now - 1200)); return;
    }
    if (now < ctx.botDue) return;
    const [kind, to] = ctx.botPlan || botMove(T, ctx.P, T.toAct); ctx.botPlan = null;
    if (!act(T, ctx.P, T.toAct, kind, to)) act(T, ctx.P, T.toAct, "call");
    pushT(); return;
  }
  if (now - T.turnStart > turnMs(T)) {
    const i = T.toAct; const canCheck = T.curBet === s.bet;
    log(T, s.pid, "ran out of time");
    act(T, ctx.P, i, canCheck ? "check" : "fold");
    // like Zynga: one slow turn just checks or folds for you; two in a row sit you out until you say you're back
    s.missed = (s.missed || 0) + 1;
    if (!ctx.local && !T.tourney && s.missed >= 2) { s.sitOut = true; s.missed = 0; log(T, s.pid, "missed two turns and is sitting out"); }
    pushT();
  }
}
const SEATS_WIDE = [[50, 97], [24, 90], [6, 64], [8, 28], [31, 4], [69, 4], [92, 28], [94, 64], [76, 90]];
const SEATS_PHONE = [[50, 97], [15, 86], [11, 61], [11, 35], [29, 7], [71, 7], [89, 35], [89, 61], [85, 86]];
/* private tables: the code carries the stakes (first character) so anyone with it opens the same table */
const PRIV_STAKES = ["natchez", "main", "memphis", "orleans"], CODE_CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function privCfg(code) {
  code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[0-3][A-HJ-NP-Z2-9]{4}$/.test(code)) return null;
  const id = "p" + code.toLowerCase();
  if (!CFG[id]) {
    const base = CFG[PRIV_STAKES[Number(code[0])]];
    CFG[id] = Object.assign({}, base, {id, name: "Private " + code.slice(1), code, priv: true, beginner: false, note: "Invite-only · code " + code});
  }
  if (ctx.db && !CFG[id].watched) { CFG[id].watched = true; watchTable(CFG[id]); }
  return CFG[id];
}
const newCode = idx => String(idx) + Array.from({length: 4}, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join("");
function privList() { try { return (JSON.parse(localStorage.getItem("rb-priv") || "[]") || []).filter(c => privCfg(c)); } catch (e) { return []; } }
function rememberPriv(code) { const l = [code].concat(privList().filter(c => c !== code)).slice(0, 6); try { localStorage.setItem("rb-priv", JSON.stringify(l)); } catch (e) {} ctx.lobbyKey = ""; }
function openPriv(code) { const cfg = privCfg(code); if (!cfg) return flash("That code doesn't look right. Codes are 5 characters, like 1K7QM."); rememberPriv(cfg.code);
  const here = playingAt(); if (here === cfg.id) return attach(cfg.id); if (here) { ctx.switchTo = cfg.id; ctx.lobbyKey = ""; return renderLobby(); } openBuy(cfg.id); }
// table docs can be written by any player, so numbers in them are made numbers before use
function sanT(T) {
  if (!T || typeof T !== "object") return T; const n = v => Number.isFinite(+v) ? +v : 0;
  for (const k of ["handNo", "max"]) if (k in T) T[k] = n(T[k]);
  if (Array.isArray(T.eq)) T.eq = T.eq.map(v => v == null ? v : n(v));
  if (T.blinds && typeof T.blinds === "object") T.blinds = {h: n(T.blinds.h), sb: n(T.blinds.sb), bb: n(T.blinds.bb)}; else delete T.blinds;
  if (Array.isArray(T.seats)) T.seats.forEach(s => { if (s && typeof s === "object") for (const k of ["stack", "bet", "contrib"]) if (k in s) s[k] = n(s[k]); });
  const t = T.tourney; if (t && typeof t === "object") { for (const k of ["mult", "size", "level", "buyIn", "prize", "start", "levelMs"]) if (k in t) t[k] = n(t[k]); if (Array.isArray(t.pays)) t.pays = t.pays.map(n); }
  return T;
}
function watchTable(cfg) {
  db_table(cfg.id).onSnapshot(snap => {
    const T = snap.exists ? sanT(snap.data()) : null;
    if (T) ctx.tables[cfg.id] = Object.assign({}, T, {id: cfg.id, sb: cfg.sb, bb: cfg.bb, minBuy: cfg.minBuy, maxBuy: cfg.maxBuy});
    else delete ctx.tables[cfg.id];
    if (T) applyCredits(cfg.id, ctx.tables[cfg.id]);
    if (cfg.id === ctx.tableId && !ctx.isHost) { ctx.T = ctx.tables[cfg.id] || null; ctx.pending = false; if (ctx.T) decryptMine(); }
    render();
  }, () => {});
}
// invite links: the game's own link with #join-<code>; opening it takes a friend straight to the table
const GAME_URL = "https://claude.ai/artifact/SwNNVMd2obspww45Hiss35";
const inviteLink = code => GAME_URL + "#join-" + String(code).toLowerCase();
function copyInvite(code) {
  const cfg = privCfg(code); if (!cfg) return;
  const link = inviteLink(cfg.code);
  $("buysheet").innerHTML = '<div class="bs invite"><div class="olab">Private table · blinds ' + fmt(cfg.sb) + "/" + fmt(cfg.bb) + '</div><h3 id="bsTitle">Invite friends</h3>' +
    '<p class="sub">Send this link. It opens the game and takes them straight to your table.</p>' +
    '<input id="invLink" class="invlink" readonly value="' + esc(link) + '" aria-label="Invite link">' +
    '<p class="fine">Or they can enter code <span class="codechip">' + esc(cfg.code) + "</span> under Cash games › Private tables.</p>" +
    '<div class="bs-row"><button class="big" data-lucky-close>Close</button><button class="big raise" data-copyinv="' + esc(cfg.code) + '">Copy invite</button></div></div>';
  ctx.buyFor = null; showSheet();
  const inp = $("invLink"); if (inp) inp.addEventListener("focus", () => inp.select());
}
async function copyInviteText(code) {
  const cfg = privCfg(code); if (!cfg) return;
  const txt = "Join my Riverboat Hold'em table (blinds " + fmt(cfg.sb) + "/" + fmt(cfg.bb) + "): " + inviteLink(cfg.code) + "  (or enter code " + cfg.code + ")";
  try { await navigator.clipboard.writeText(txt); flash("Invite copied. Paste it in a message to your friends."); }
  catch (e) { const inp = $("invLink"); if (inp) { inp.focus(); inp.select(); } flash("Copy the link above and send it to your friends."); }
}
function readInviteHash() {
  const m = /^#join-([a-z0-9]{5})$/i.exec(location.hash || ""); if (!m) return;
  ctx.pendingJoin = m[1].toUpperCase();
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { try { location.hash = ""; } catch (e2) {} }
  tryPendingJoin();
}
function tryPendingJoin() {
  const code = ctx.pendingJoin; if (!code) return;
  const introOpen = !$("intro").hidden && getComputedStyle($("intro")).display !== "none";
  if (!ctx.bank || !$("loader").hidden || introOpen || !$("buysheet").hidden || ctx.view !== "lobby") return;
  ctx.pendingJoin = null; flash("Opening your friend's table…"); openPriv(code);
}
addEventListener("hashchange", readInviteHash);
const seatOk = (T, i) => !T.max || T.max >= N || SEAT5.includes(i);
function fitConfig(T, cfg) {
  for (const k of ["id", "sb", "bb", "minBuy", "maxBuy"]) T[k] = cfg[k];
  T.turn = cfg.turn || TURN_MS; T.max = cfg.max || N;
  T.credits = T.credits || {}; T.lastN = T.lastN || {}; T.log = T.log || [];
  return T;
}
async function becomeHost(gen) {
  const id = ctx.tableId, cfg = CFG[id];
  ctx.isHost = true;
  let T, P = null;
  try { const snap = await db_table(id).get(); T = snap.exists ? sanT(clone(snap.data())) : null; } catch (e) { ctx.isHost = false; return; }
  if (gen !== hostGen) { ctx.isHost = false; return; }
  if (T && Array.isArray(T.seats) && T.seats.length < N) while (T.seats.length < N) T.seats.push(null);
  if (!T || !Array.isArray(T.seats) || T.seats.length !== N) { T = newTable(cfg); if (cfg.priv) T.autoBots = false; }
  fitConfig(T, cfg);
  if (BETTING.includes(T.phase)) {
    if (T.hostId === ctx.me) { try { const ps = await ctx.db.doc("data/users/" + ctx.me + "/dealer-" + id).get(); if (ps.exists && ps.data().handNo === T.handNo) P = clone(ps.data()); } catch (e) {} }
    if (!P) abortHand(T);
  }
  if (gen !== hostGen) { ctx.isHost = false; return; }
  T.hostId = ctx.me;
  ctx.T = T; ctx.P = P || {handNo: T.handNo, deck: [], ptr: 0, holes: {}};
  pushT();
  unsubActions = ctx.db.collection("actions").onSnapshot(qs => {
    if (!ctx.isHost || !ctx.T) return; let changed = false; const now = Date.now();
    for (const d of qs.docs) {
      const a = d.data(); if (!a || typeof a.n !== "number" || a.table !== ctx.T.id) continue;
      if (a.n <= (ctx.T.lastN[d.id] || 0)) continue;
      if (Array.isArray(a.carry)) for (const c of a.carry.slice(0, 5)) if (c && typeof c.n === "number" && c.n > (ctx.T.lastN[d.id] || 0) && c.n < a.n && c.amount > 0) credit(ctx.T, d.id, Math.floor(c.amount));
      ctx.T.lastN[d.id] = a.n; changed = true;
      if (a.n < now - 120000) { if (a.amount > 0) credit(ctx.T, d.id, Math.floor(a.amount)); continue; }
      handleAction(d.id, a);
    }
    if (changed) pushT();
  }, () => stopHost());
  tickTimer = setInterval(hostTick, 150);
}
// leases have no release call, so shrink ours to the 1-second minimum and let it lapse
function releaseHost(id) { try { ctx.db.doc("meta/host-" + id).acquire({holder: ctx.me + ":" + ctx.tab, ttlMs: 1000}).catch(() => {}); } catch (e) {} ctx.leaseAt = 0; }
// a dealer who closes the page mid-hand folds, so they can't cancel a losing all-in by leaving
addEventListener("pagehide", () => {
  if (!ctx.isHost || ctx.local || ctx.private || !ctx.T || !ctx.db) return; const T = ctx.T, s = T.seats[mySeat()];
  if (s && s.inHand && !s.folded && BETTING.includes(T.phase)) { s.folded = true; s.leaving = true; log(T, s.pid, "folds and leaves"); }
  T.updated = Date.now(); try { db_table(T.id).set(clone(T)).catch(() => {}); } catch (e) {} releaseHost(T.id);
});
function stopHost() {
  if (!ctx.isHost) return;
  ctx.isHost = false; clearInterval(tickTimer); tickTimer = null;
  if (unsubActions) { unsubActions(); unsubActions = null; }
}
async function leaseLoop(gen) {
  if (gen !== hostGen || !ctx.tableId) return;
  // the dealer renews a short claim often, so if they leave another player's browser takes over within seconds
  let wait = 4000 + Math.random() * 3000;
  try {
    const r = await ctx.db.doc("meta/host-" + ctx.tableId).acquire({holder: ctx.me + ":" + ctx.tab, ttlMs: 15000});
    if (gen !== hostGen) return;
    if (r.acquired) ctx.leaseAt = Date.now();
    if (r.acquired && !ctx.isHost) await becomeHost(gen);
    else if (!r.acquired && ctx.isHost) stopHost();
    if (ctx.isHost) wait = 5000;
  } catch (e) {
    if (e && (e.code === "invalid_argument" || e.code === "revoked" || e.code === "not_granted")) { stopHost(); ctx.canWrite = false; render(); return; }
  }
  setTimeout(() => leaseLoop(gen), wait);
}

/* ---------- player side ---------- */
async function send(a) {
  if (ctx.isHost || ctx.local) { handleAction(ctx.me, a); pushT(); return true; }
  if (!ctx.canWrite || !ctx.tableId) return false;
  // a buy-in or add-on must reach the dealer before the next action replaces it
  if (ctx.chipSent) { const want = ctx.chipSent; for (let k = 0; k < 50; k++) { const L = ctx.T && ctx.T.lastN; if (!L || (L[ctx.me] || 0) >= want || ctx.T.id !== ctx.tableId) break; await new Promise(r => setTimeout(r, 100)); } ctx.chipSent = 0; }
  const seen = (ctx.T && ctx.T.id === ctx.tableId && ctx.T.lastN && ctx.T.lastN[ctx.me]) || 0;
  ctx.carry = (ctx.carry || []).filter(c => c.n > seen && c.table === ctx.tableId).slice(-5);
  if (ctx.carry.length) a = Object.assign({}, a, {carry: ctx.carry.map(c => ({n: c.n, amount: c.amount}))});
  ctx.pending = true; renderDock(true);
  let ok = true;
  const n = Date.now(); if (a.type === "join" || a.type === "addon") { ctx.chipSent = n; if (a.amount > 0) ctx.carry.push({n, amount: a.amount, table: ctx.tableId}); }
  try { await ctx.db.doc("actions/" + ctx.me).set(Object.assign({n, table: ctx.tableId}, a)); }
  catch (e) { ok = false; ctx.pending = false; flash("That didn't go through. Check your connection and try again."); renderDock(true); }
  setTimeout(() => { if (ctx.pending) { ctx.pending = false; renderDock(true); } }, 8000);
  return ok;
}
// a tournament you're still alive in
function liveTourney() { const T = ctx.private && ctx.T; if (!T || !T.tourney || T.tourney.winner) return null; const s = T.seats[mySeat()]; return s && s.stack > 0 ? T : null; }
function mySeat() { const T = ctx.T; return T ? T.seats.findIndex(s => s && s.pid === ctx.me) : -1; }
// where you're playing now; a seat you've asked to leave doesn't count
function playingAt() {
  if (ctx.private) return null;
  if (ctx.local) { const s = ctx.T && ctx.T.seats[mySeat()]; return s && !s.leaving ? ctx.tableId : null; }
  for (const [id, T] of Object.entries(ctx.tables)) if (T && T.seats && T.seats.some(z => z && z.pid === ctx.me && !z.leaving)) return id;
  return null;
}
function seatedAt() { for (const id of Object.keys(ctx.tables)) { const T = ctx.tables[id]; if (T && T.seats && T.seats.some(s => s && s.pid === ctx.me)) return id; } return null; }
function myHole() {
  const T = ctx.T, i = mySeat(); if (i < 0 || !T.seats[i].inHand) return null;
  if (ctx.isHost || ctx.local) return ctx.P && ctx.P.handNo === T.handNo ? ctx.P.holes[i] || null : null;
  return ctx.holeHand === T.handNo ? ctx.hole : null;
}
async function decryptMine() {
  const T = ctx.T, i = mySeat(); if (i < 0 || !ctx.keys) return;
  const s = T.seats[i]; if (!s.enc || s.enc.h !== T.handNo || ctx.holeHand === T.handNo) return;
  try { const h = await openSealed(ctx.keys.priv, s.enc); if (ctx.T && ctx.T.id === T.id) { ctx.hole = h; ctx.holeHand = T.handNo; render(); } } catch (e) {}
}

/* ---------- bank: free chips only ---------- */
let bankChain = Promise.resolve();
function bankOp(fn) {
  const run = bankChain.then(async () => {
    if (!ctx.bank) return false;
    // another tab or device may have changed the bank since we last saw it
    try {
      let fresh = null;
      if (ctx.local) fresh = JSON.parse(localStorage.getItem("rb-bank") || "null");
      else if (ctx.db && ctx.me) { const snap = await ctx.db.doc("bank/" + ctx.me).get(); fresh = snap.exists ? snap.data() : null; }
      if (fresh && typeof fresh.balance === "number" && (fresh.at || 0) > (ctx.bank.at || 0)) ctx.bank = clone(fresh);
    } catch (e) {}
    const b = clone(ctx.bank); b.applied = b.applied || {};
    if (fn(b) === false) return false;
    rollWeek(b); const got = checkAch(b);
    if (got.length) setTimeout(() => { sfx.win(); flash("Achievement unlocked: " + got.map(a => a.t + " (+" + fmt(a.r) + ")").join(", ")); }, 300);
    const prev = ctx.bank; b.at = Date.now(); ctx.bank = b; renderBank();
    if (ctx.local) { try { localStorage.setItem("rb-bank", JSON.stringify(b)); } catch (e) {} return true; }
    try { await ctx.db.doc("bank/" + ctx.me).set(b); return true; }
    catch (e) { if (ctx.bank === b) { ctx.bank = prev; renderBank(); } flash("Your bank couldn't be saved. Check your connection and try again."); return false; }
  });
  bankChain = run.catch(() => false);
  return run;
}
function applyCredits(id, T) {
  if (!ctx.bank || !T || !T.credits || !ctx.me) return;
  // each new copy of a table starts its credits at zero, so remember them per copy
  const k = T.epoch ? id + "@" + T.epoch : id;
  const total = T.credits[ctx.me] || 0, done = (ctx.bank.applied || {})[k] || 0;
  if (total <= done) return;
  bankOp(b => {
    const d = b.applied[k] || 0; if (total <= d) return false;
    b.applied[k] = total; b.balance += total - d;
    const ks = Object.keys(b.applied); if (ks.length > 80) ks.slice(0, ks.length - 80).forEach(x => { if (x !== k) delete b.applied[x]; });
    flash(fmt(total - d) + " chips went back to your bank from " + CFG[id].name + ".");
  });
}
function chipsOnTables(pid) {
  let n = 0;
  for (const T of Object.values(ctx.tables)) for (const s of (T && T.seats) || []) if (s && s.pid === pid) n += s.stack + (s.inHand && T.phase !== "waiting" && T.phase !== "showdown" ? s.contrib : 0);
  return n;
}
async function buyIn(seat, amt) {
  // ignore a second tap while the first buy-in is still on its way
  if (ctx.buying) return; ctx.buying = true;
  try { await buyInOnce(seat, amt); } finally { ctx.buying = false; }
}
async function buyInOnce(seat, amt) {
  const T = ctx.T; if (!T || !ctx.bank) return;
  amt = Math.floor(amt);
  if (amt < T.minBuy || amt > T.maxBuy) return flash("The buy-in here is " + fmt(T.minBuy) + " to " + fmt(T.maxBuy) + " chips.");
  if (amt > ctx.bank.balance) return flash("You only have " + fmt(ctx.bank.balance) + " in your bank. Get more free chips at the cashier.");
  const ok = await bankOp(b => { if (b.balance < amt) return false; b.balance -= amt; });
  if (!ok) return;
  ctx.buySeat = -1;
  const sent = await send({type: "join", seat, amount: amt, pub: ctx.keys && ctx.keys.pub});
  if (!sent) bankOp(b => { b.balance += amt; });
}
async function addChips(amt) {
  const T = ctx.T, s = T && T.seats[mySeat()]; if (!s || !ctx.bank) return;
  amt = Math.floor(amt);
  if (!(amt > 0) || amt > ctx.bank.balance) return flash("You only have " + fmt(ctx.bank.balance) + " in your bank.");
  const ok = await bankOp(b => { if (b.balance < amt) return false; b.balance -= amt; });
  if (!ok) return;
  ctx.addOn = false;
  const sent = await send({type: "addon", amount: amt});
  if (!sent) bankOp(b => { b.balance += amt; });
}
function claimMission(id) {
  const x = MISSIONS.find(m => m.id === id); if (!x) return;
  bankOp(b => { const m = missionsOf(b); if (m.claimed[id] || (m.p[id] || 0) < x.n) return false; m.claimed[id] = true; b.balance += x.r; b.received += x.r; })
    .then(ok => { if (ok) { sfx.chips(); flash("Mission complete: " + fmt(x.r) + " free chips added to your bank."); } });
}
/* ---------- prize wheels: the daily spin and the 2-hour lucky bonus ---------- */
const DAILY_WHEEL = [500, 1000, 750, 2500, 1000, 5000, 750, 1500, 1000, 10000, 1500, 50000];
const DAILY_W = {500: 0.2, 750: 0.18, 1000: 0.2, 1500: 0.15, 2500: 0.12, 5000: 0.08, 10000: 0.05, 50000: 0.02};
const WHEEL_COL = ["#7a1f24", "#1f5a44", "#2c2550", "#8a5a1c"];
const kfmt = v => v >= 1000 ? (v % 1000 ? (v / 1000).toFixed(1) : v / 1000) + "K" : String(v);
const dailyReady = b => !!b && (b.daily || {}).last !== dayKey();
const dailyDay = b => { const d = (b && b.daily) || {}; return d.last === dayKey() ? d.streak : d.last === dayKey(-1) ? (d.streak || 0) + 1 : 1; };
function wheelSVG(segs, lab, gid) {
  lab = lab || kfmt; gid = gid || "wspin";
  const n = segs.length, a = 360 / n, R = 100; let g = "";
  const pt = (deg, r) => { const t = (deg - 90) * Math.PI / 180; return (110 + r * Math.cos(t)).toFixed(2) + " " + (110 + r * Math.sin(t)).toFixed(2); };
  segs.forEach((v, k) => {
    const jack = v === Math.max(...segs) && n > 8, fill = jack ? "url(#wjack)" : WHEEL_COL[k % WHEEL_COL.length];
    g += '<path d="M110 110 L' + pt(k * a, R) + " A" + R + " " + R + " 0 0 1 " + pt((k + 1) * a, R) + 'Z" fill="' + fill + '" stroke="#e9c96b" stroke-width="1.4"/>';
    g += '<text transform="rotate(' + (k * a + a / 2) + ' 110 110)" x="110" y="' + (n > 8 ? 36 : 40) + '" text-anchor="middle" class="wl' + (jack ? " jack" : "") + '">' + lab(v) + "</text>";
  });
  let pegs = ""; for (let k = 0; k < n; k++) pegs += '<circle cx="' + pt(k * a, 104).split(" ")[0] + '" cy="' + pt(k * a, 104).split(" ")[1] + '" r="2.6" fill="#fff3c8" stroke="#6e5220" stroke-width=".8"/>';
  return '<svg viewBox="0 0 220 220" class="wsvg" aria-hidden="true"><defs><linearGradient id="wjack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#c9932f"/></linearGradient>' +
    '<radialGradient id="whub" cx="40%" cy="35%"><stop offset="0" stop-color="#fff3c8"/><stop offset=".5" stop-color="#e2bd68"/><stop offset="1" stop-color="#8a6420"/></radialGradient></defs>' +
    '<circle cx="110" cy="110" r="108" fill="#2a1a10" stroke="#e9c96b" stroke-width="3"/><g id="' + gid + '">' + g + "</g>" + pegs +
    '<circle cx="110" cy="110" r="20" fill="url(#whub)" stroke="#6e5220" stroke-width="2"/><text x="110" y="115" text-anchor="middle" class="whubt">SPIN</text></svg>';
}
// opts: {kind, title, sub, segs, pick() -> value, extra, commit(value) -> Promise<{ok, total, text}>}
function openWheel(o) {
  $("buysheet").innerHTML = '<div class="bs wheelbox"><div class="olab">' + o.kind + '</div><h3 id="bsTitle">' + o.title + "</h3>" + (o.sub ? '<div class="sub">' + o.sub + "</div>" : "") +
    '<div class="wwrap"><div class="wptr" aria-hidden="true"></div>' + wheelSVG(o.segs) + "</div>" + (o.extra || "") +
    '<div class="wres" id="wres" aria-live="polite"></div><div class="bs-row"><button class="big" data-lucky-close>Later</button><button class="big raise" id="wgo">Spin!</button></div></div>';
  ctx.buyFor = null; showSheet();
  $("wgo").onclick = async () => {
    const go = $("wgo"); go.disabled = true; document.querySelector('#buysheet [data-lucky-close]').disabled = true;
    const v = o.pick(), idxs = o.segs.map((x, k) => x === v ? k : -1).filter(k => k >= 0), k = idxs[Math.floor(Math.random() * idxs.length)];
    ctx.bankHold = ctx.bank ? ctx.bank.balance : null;
    const res = await o.commit(v);
    if (!res || !res.ok) { ctx.bankHold = null; renderBank(); go.disabled = false; document.querySelector('#buysheet [data-lucky-close]').disabled = false; return; }
    const a = 360 / o.segs.length, target = 360 * (REDUCED ? 1 : 6) + (360 - (k * a + a / 2)) + (Math.random() - 0.5) * a * 0.6;
    const dur = REDUCED ? 600 : 4600, t0 = performance.now(), spin = $("wspin"); let lastSeg = -1;
    const box = spin.closest(".wheelbox");
    const frame = now => {
      if (!spin.isConnected) return;
      const t = Math.min(1, (now - t0) / dur), ang = target * (1 - Math.pow(1 - t, 4));
      spin.setAttribute("transform", "rotate(" + ang.toFixed(2) + " 110 110)");
      const seg = Math.floor((ang + a / 2) / a); if (seg !== lastSeg) { lastSeg = seg; sfx.tick(); }
      if (t < 1) return requestAnimationFrame(frame);
      ctx.bankHold = null; renderBank(); sfx.win(); if (v >= 10000) setTimeout(() => sfx.win(), 350);
      box.classList.add("landed"); if (v >= 10000) box.classList.add("jackpot");
      box.querySelector(".wres").innerHTML = res.text; go.remove();
      const c = box.querySelector("[data-lucky-close]"); c.disabled = false; c.textContent = "Collect"; c.classList.add("raise"); c.focus();
    };
    requestAnimationFrame(frame);
  };
}
function pickW(table) { const r = Math.random(); let acc = 0; for (const [v, w] of table) { acc += w; if (r < acc) return v; } return table[0][0]; }
function openDaily() {
  const b = ctx.bank; if (!b) return;
  if (!dailyReady(b)) return flash("You've spun today's wheel. Come back tomorrow for another spin and a bigger streak bonus.");
  const day = dailyDay(b), bonus = DAILY[Math.min(day, DAILY.length) - 1];
  const dots = DAILY.map((v, k) => '<span class="' + (k < day - 1 ? "done" : k === day - 1 ? "now" : "") + '"><b>' + (k + 1) + "</b>+" + kfmt(v) + "</span>").join("");
  openWheel({kind: "Daily reward", title: "Spin the daily wheel", sub: "Day " + day + " streak bonus: <b>+" + fmt(bonus) + "</b> on top of whatever you spin", segs: DAILY_WHEEL,
    extra: '<div class="wstreak">' + dots + "</div>", pick: () => pickW(Object.entries(DAILY_W).map(([v, w]) => [Number(v), w])),
    commit: v => { let total = 0, d2 = day, bn = bonus;
      return bankOp(x => { const d = x.daily || {}, today = dayKey(); if (d.last === today) return false;
        d2 = d.last === dayKey(-1) ? (d.streak || 0) + 1 : 1; bn = DAILY[Math.min(d2, DAILY.length) - 1];
        x.daily = {last: today, streak: d2}; total = v + bn; x.balance += total; x.received += total; })
        .then(ok => ({ok, text: (v >= 50000 ? "<b class=\"jk\">JACKPOT!</b> " : "") + "You spun <b>" + fmt(v) + "</b> + day " + d2 + " bonus <b>" + fmt(bn) + "</b> = <b class=\"tot\">" + fmt(v + bn) + "</b> free chips"})); }});
}
function spinLucky() {
  if (!ctx.bank || luckyLeft(ctx.bank) > 0) return;
  const vals = LUCKY.map(x => x[0]);
  openWheel({kind: "Lucky bonus", title: "Free spin every 2 hours", segs: vals, pick: () => pickW(LUCKY),
    commit: v => bankOp(b => { if (luckyLeft(b) > 0) return false; b.lucky = Date.now(); b.balance += v; b.received += v; })
      .then(ok => ({ok, text: "<b class=\"tot\">" + fmt(v) + "</b> free chips added to your bank. Spin again in 2 hours."}))});
}
/* ---------- chip shop and the free refill ---------- */
const refillLeft = b => b ? Math.max(0, (b.refill || 0) + REFILL.every - Date.now()) : REFILL.every;
const refillOk = b => !!b && b.balance + chipsOnTables(ctx.me) < REFILL.below && !refillLeft(b);
const hm = ms => { const m = Math.ceil(ms / 60000); return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m"; };
function freeRows() {
  const b = ctx.bank; if (!b) return "";
  const dr = dailyReady(b), ll = luckyLeft(b), low = b.balance + chipsOnTables(ctx.me) < REFILL.below, rl = refillLeft(b);
  const row = (t, d, btn) => '<div class="fr"><b>' + t + "</b><span>" + d + "</span>" + (btn || "") + "</div>";
  return '<div class="freebar">' +
    row("Daily wheel", dr ? "Ready to spin" : "Spin again tomorrow", dr ? '<button class="mini gold" data-daily>Spin</button>' : "") +
    row("Lucky bonus", ll ? "Next spin in " + hm(ll) : "Ready to spin", ll ? "" : '<button class="mini gold" data-lucky>Spin</button>') +
    row("Free refill", low ? (rl ? "Next refill in " + hm(rl) : "You're low on chips: take " + fmt(REFILL.amt)) : "When you're under " + fmt(REFILL.below) + " chips, every " + (REFILL.every / 3600e3 === 1 ? "hour" : REFILL.every / 3600e3 + " hours"),
      refillOk(b) ? '<button class="mini gold" data-refill>+' + fmt(REFILL.amt) + "</button>" : "") + "</div>";
}
function openShop() {
  const base = SHOP[0].chips / parseFloat(SHOP[0].price.slice(1));
  $("buysheet").innerHTML = '<div class="bs shop"><div class="olab">Chip shop</div><h3 id="bsTitle">Get more chips</h3>' +
    '<div class="sub">Free chips</div>' + freeRows() + '<div class="sub" style="margin-top:4px">Chip packs</div>' +
    '<div class="shopgrid">' + SHOP.map(p => { const bonus = Math.round((p.chips / parseFloat(p.price.slice(1)) / base - 1) * 100);
      return '<div class="spack' + (p.tag ? " hot" : "") + '">' + (p.tag ? '<span class="stag">' + p.tag + "</span>" : "") +
        '<div class="sart"' + (SHOP_ART[p.id] ? ' style="background-image:url(' + SHOP_ART[p.id] + ')">' : ">" + chipsHTML(Math.min(p.chips / 100, 9000))) + "</div>" +
        '<div class="samt">' + fmt(p.chips) + '</div><div class="sbonus">' + (bonus > 0 ? "+" + bonus + "% more chips" : "&nbsp;") + "</div>" +
        '<button class="sbuy" data-buypack="' + p.id + '">' + p.price + "</button></div>"; }).join("") + "</div>" +

    '<p class="fine" style="margin:0">Chips are for entertainment only. They have no cash value and can\'t be cashed out or traded.</p>' +
    '<div class="bs-row"><button class="big" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}
function buyPack(id) {
  const p = SHOP.find(x => x.id === id); if (!p) return;
  if (!STORE.live) {
    $("buysheet").innerHTML = '<div class="bs gift"><div class="olab">Chip shop</div><div class="gico" aria-hidden="true"></div><h3 id="bsTitle">The shop opens soon</h3>' +
      '<div class="sub">Buying ' + fmt(p.chips) + " chips for " + p.price + " isn't switched on yet. Until then, these are free:</div>" + freeRows() +
      '<div class="bs-row"><button class="big" data-shop>Back to shop</button><button class="big raise" data-lucky-close>OK</button></div></div>';
    return;
  }
}
function takeRefill() {
  bankOp(b => { if (!refillOk(b)) return false; b.refill = Date.now(); b.balance += REFILL.amt; b.received += REFILL.amt; })
    .then(ok => { if (ok) { sfx.chips(); flash(fmt(REFILL.amt) + " free chips added to your bank."); if (!$("buysheet").hidden && document.querySelector(".shop")) openShop(); } });
}
function topUp(amt) {
  bankOp(b => { b.balance += amt; b.received += amt; }).then(ok => { if (ok) { sfx.chips(); flash(fmt(amt) + " free chips added to your bank."); } });
}

/* ---------- settings ---------- */
function openSettings() {
  const o = loadOpts(), box = (k, t, d, on) => '<label><input type="checkbox" data-opt="' + k + '"' + (on ? " checked" : "") + "><span>" + t + "<br><small>" + d + "</small></span></label>";
  $("buysheet").innerHTML = '<div class="bs"><h3 id="bsTitle">Settings</h3><div class="bs-opts">' +
    box("music", "Music", "Ragtime on the intro and menus. It stops while you play at a table.", o.music) + box("sfx", "Sound effects", "Cards, chips and table sounds", SND.on) +
    box("buzz", "Buzz on my turn", "Your phone vibrates when it's your move", o.buzz) + box("odds", "Win-chance helper", "Shows your chance of winning the hand — great for learning", o.odds) +
    "</div><div class=\"sub\">At cash tables</div><div class=\"bs-opts\">" + box("max", "Buy in at max", "Always bring the most chips the table allows", o.max) +
    box("topoff", "Auto top-off", "After each hand, refill your stack to your buy-in", o.topoff) + box("rebuy", "Auto re-buy", "If you run out, buy back in automatically", o.rebuy) +
    '</div><div class="bs-row"><button class="big raise" data-lucky-close>Done</button></div></div>';
  ctx.buyFor = null; showSheet();
}

/* ---------- tournament info ---------- */
function tInfo(T) {
  const t = T.tourney, left = T.seats.filter(Boolean), tot = left.reduce((a, s) => a + s.stack + (s.inHand && BETTING.includes(T.phase) ? s.contrib : 0), 0);
  const mine = left.find(s => s.pid === ctx.me), rank = mine ? left.filter(s => s.stack > mine.stack).length + 1 : 0, nx = SPIN_LEVELS[Math.min(SPIN_LEVELS.length - 1, t.level + 1)];
  return {left: left.length, rank, avg: left.length ? Math.round(tot / left.length) : 0, next: nx};
}
function openBlinds() {
  const t = ctx.T && ctx.T.tourney; if (!t) return;
  const mins = (t.levelMs || SPIN_LEVEL_MS) / 60000;
  $("buysheet").innerHTML = '<div class="bs"><div class="olab">' + (t.kind === "sng" ? "Sit &amp; Go" : "Spin &amp; Win") + '</div><h3 id="bsTitle">Blind levels</h3><div class="sub">Blinds go up every ' + mins + " minutes.</div>" +
    '<ol class="stand blinds">' + SPIN_LEVELS.map(([sb, bb], k) => '<li class="' + (k === t.level ? "me" : "") + '"><span>' + (k + 1) + "</span><b>" + fmt(sb) + " / " + fmt(bb) + "</b><em>" + (k === t.level ? "now" : k < t.level ? "" : "in " + Math.round((k * mins - (Date.now() - t.start) / 60000) * 10) / 10 + " min") + "</em></li>").join("") + "</ol>" +
    '<div class="bs-row"><button class="big raise" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}

/* ---------- table menu, hand history, hand rankings ---------- */
function openMenu() {
  const T = ctx.T; if (!T) return; const me = mySeat(), s = me >= 0 ? T.seats[me] : null;
  const canBot = !T.tourney && (ctx.local || (ctx.canWrite && (me >= 0 || ctx.isHost)));
  const it = (cmd, label, sub) => '<button class="mi" data-cmd="' + cmd + '"><b>' + label + "</b>" + (sub ? "<span>" + sub + "</span>" : "") + "</button>";
  $("buysheet").innerHTML = '<div class="bs tmenu"><div class="olab">' + esc((CFG[ctx.tableId] || {}).name || "Table") + '</div><h3 id="bsTitle">Table menu</h3><div class="milist">' + [
    ctx.lastHand && ctx.lastHand.table === T.id ? it("lasthand", "Last hand", "Hand #" + ctx.lastHand.no) : "",
    it("history", "Hand history", "Every action this session"), it("rankings", "Hand rankings", "What beats what"),
    it("replays", "Hand replays", "Watch your recent hands again"), it("tour", "How to play", "A quick guide to the table"), it("looks", "Table looks", "Felts, card backs, seat frames"),
    T.tourney ? it("blinds", "Blind levels", "Level " + (T.tourney.level + 1)) : "",
    s && canPicture() ? it("pic", ctx.avatars[ctx.me] ? "Change picture" : "Add picture") : "",
    canBot ? it("autobots", "Auto bots", T.autoBots !== false ? "On: bots come and go" : "Off") : "",
    s && !ctx.local && !T.tourney ? it("sitout", s.sitOut ? "I'm back" : "Sit out", s.sitOut ? "Deal me in again" : "Skip hands without leaving") : "",
    s && !T.tourney && !s.leaving ? it("standup", "Stand up", "Give up your seat, keep watching") : "",
    s && !T.tourney && !s.leaving ? it("leave", "Leave table", "Chips go back to your bank") : "",
    s && T.tourney && !T.tourney.winner ? it("askforfeit", "Leave tournament") : "",
    '<button class="mi" data-settings><b>Settings</b><span>Sound, music, helpers</span></button>'].join("") +
    '</div><div class="bs-row"><button class="big" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}
function openHistory() {
  const vis = ctx.logVis; ctx.logVis = true; ctx.logKey = ""; ctx.logBase = ""; if (ctx.T) renderLog(); ctx.logVis = vis;
  $("buysheet").innerHTML = '<div class="bs"><div class="olab">This table</div><h3 id="bsTitle">Hand history</h3><ul class="log hist">' + $("log").innerHTML + '</ul><div class="bs-row">' +
    (loadReplays().length ? '<button class="big" data-cmd="replays">▶ Replays</button>' : "") + '<button class="big raise" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet(); const l = document.querySelector("#buysheet .hist"); if (l) l.scrollTop = l.scrollHeight;
}
function openRankings() {
  $("buysheet").innerHTML = '<div class="bs"><div class="olab">Texas Hold\'em</div><h3 id="bsTitle">Hand rankings</h3><div class="sub">Best at the top. Your best five of seven cards count.</div>' +
    document.querySelector(".lower .ranks").outerHTML + '<div class="bs-row"><button class="big raise" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}

/* ---------- guided first hand ---------- */
// The first time someone sits down, point at each part of the table in turn. Practice tables wait while you read.
const TOUR = [
  {sel: "#seats .seat.me .hole", t: "Your cards", d: "These two cards are yours. Only you can see them."},
  {sel: "#board", t: "The shared cards", d: "Five cards everyone can use are dealt here: three (the flop), then one (the turn), then one more (the river). Your best five cards out of your two plus these five make your hand."},
  {sel: "#potrow", t: "The pot", d: "Every bet goes into the pot. The best hand at the end wins it, or the last player left if everyone else folds."},
  {sel: "#seats .dealer", t: "Dealer and blinds", d: "D is the dealer button. The next two players post the small blind (SB) and big blind (BB) to start the betting. The button moves one seat each hand."},
  {sel: "#dock", t: "Your move", d: "When it's your turn: Fold to give up the hand, Check or Call to stay in, or Raise to bet more. Use ½ Pot, Pot or the slider to pick an amount. The ring on your picture shows your time."},
  {sel: ".dock-tools", t: "Menu and chat", d: "Chat, hand rankings, hand history and settings live here. You can replay this guide from the Menu any time."},
];
function tourWanted() { try { return !localStorage.getItem("rb-tour"); } catch (e) { return false; } }
function maybeTour() {
  if (ctx.tour || !tourWanted() || ctx.view !== "table" || ctx.private || !$("buysheet").hidden) return;
  const T = ctx.T, me = mySeat(); if (!T || me < 0 || !BETTING.includes(T.phase) || !T.seats[me].inHand || !myHole()) return;
  startTour();
}
// online tables can't wait for one reader: when your turn comes the guide steps aside, and comes back after you act
function tourTurn() { const T = ctx.T, me = mySeat(); return !!(T && me >= 0 && BETTING.includes(T.phase) && T.toAct === me); }
function tourYield() {
  const tr = ctx.tour, el = $("tour"); if (!tr || !el) return;
  if (tourTurn()) { if (!tr.held) { tr.held = true; el.hidden = true; } }
  else if (tr.held) { tr.held = false; showTourStep(); }
}
function startTour() {
  if (!ctx.local && tourTurn()) return;   // wait until it isn't your turn
  ctx.tour = {i: 0, at: Date.now()};
  let el = $("tour"); if (!el) { el = document.createElement("div"); el.id = "tour"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
  showTourStep();
}
function showTourStep() {
  const el = $("tour"), tr = ctx.tour; if (!el || !tr) return;
  while (tr.i < TOUR.length && !document.querySelector(TOUR[tr.i].sel)) tr.i++;   // skip anything not on screen right now
  if (tr.i >= TOUR.length) return endTour();
  const st = TOUR[tr.i], tgt = document.querySelector(st.sel);
  tgt.scrollIntoView({block: "nearest"});
  const r = tgt.getBoundingClientRect(), pad = 8;
  el.hidden = false;
  el.innerHTML = '<div class="tr-hole" style="left:' + (r.left - pad) + "px;top:" + (r.top - pad) + "px;width:" + (r.width + pad * 2) + "px;height:" + (r.height + pad * 2) + 'px"></div>' +
    '<div class="tr-box">' +
    '<div class="tr-step">' + (tr.i + 1) + " of " + TOUR.length + "</div><h3>" + st.t + "</h3><p>" + st.d + "</p>" +
    '<div class="tr-row"><button class="mini" data-tour-skip>Skip guide</button><button class="mini gold" data-tour-next>' + (tr.i === TOUR.length - 1 ? "Let's play" : "Next") + "</button></div></div>";
  // put the explanation wherever there's room: below or above the highlighted part, else beside it, else at the bottom
  const box = el.querySelector(".tr-box"), gap = pad + 12, vw = innerWidth, vh = innerHeight;
  let bw = box.offsetWidth, bh = box.offsetHeight;
  const room = {below: vh - r.bottom - gap, above: r.top - gap, right: vw - r.right - gap - 6, left: r.left - gap - 6};
  let place = (room.below >= bh || room.above >= bh) ? (room.below >= room.above ? "below" : "above") : room.right >= bw ? "right" : room.left >= bw ? "left" : "bottom";
  if (place === "bottom") {   // short landscape screens: a narrower box beside the highlight, if one fits
    const side = room.right >= room.left ? "right" : "left";
    if (room[side] >= 210) { box.style.width = room[side] + "px"; bw = box.offsetWidth; bh = box.offsetHeight; if (bh <= vh - 20) place = side; else box.style.width = ""; }
  }
  const cy = Math.max(10, Math.min(vh - bh - 10, r.top + r.height / 2 - bh / 2));
  Object.assign(box.style, place === "below" ? {top: r.bottom + gap + "px"} : place === "above" ? {top: r.top - gap - bh + "px"} :
    place === "right" ? {top: cy + "px", left: r.right + gap + "px", right: "auto", margin: 0} : place === "left" ? {top: cy + "px", left: r.left - gap - bw + "px", right: "auto", margin: 0} : {bottom: "10px"});
  const nb = el.querySelector("[data-tour-next]"); if (nb) nb.focus({preventScroll: true});
}
function endTour() {
  const el = $("tour"); if (el) { el.hidden = true; el.innerHTML = ""; }
  try { localStorage.setItem("rb-tour", "1"); } catch (e) {}
  const T = ctx.T, paused = ctx.tour && ctx.local && T;
  // practice: the table waited, so whoever was thinking gets their full time back
  if (paused && BETTING.includes(T.phase)) { T.turnStart = Date.now(); ctx.botDue = Date.now() + 600; }
  ctx.tour = null; render();
}
addEventListener("resize", () => { if (ctx.tour) showTourStep(); });

/* ---------- unlockable looks: felts, card backs, seat frames ---------- */
// Each unlocks at a level, or right away for chips. Choices live in the bank, so other players see your seat frame.
const LOOKS = {
  felt: {t: "Table felt", items: [
    {id: "table", t: "House felt", d: "Each table's own colour"},
    {id: "emerald", t: "Emerald", c: ["#14583a", "#1f7a52", "#0a2e1f"], lv: 2, p: 5000},
    {id: "royal", t: "Royal blue", c: ["#173c6e", "#245a9c", "#0c1f3c"], lv: 4, p: 10000},
    {id: "crimson", t: "Crimson", c: ["#6b1620", "#962634", "#360a10"], lv: 6, p: 20000},
    {id: "midnight", t: "Midnight", c: ["#24183f", "#3b2a66", "#110b20"], lv: 9, p: 35000},
    {id: "onyx", t: "Onyx", c: ["#1c1c1f", "#34343a", "#09090a"], lv: 14, p: 60000}]},
  back: {t: "Card backs", items: [
    {id: "table", t: "House deck", d: "Each table's own deck"},
    {id: "main", t: "Riverboat", lv: 1}, {id: "classic", t: "Classic", lv: 2, p: 5000}, {id: "natchez", t: "Natchez", lv: 3, p: 8000},
    {id: "memphis", t: "Memphis", lv: 5, p: 15000}, {id: "orleans", t: "New Orleans", lv: 8, p: 30000}, {id: "spin", t: "Royal", lv: 12, p: 50000}]},
  frame: {t: "Seat frame", items: [
    {id: "none", t: "Plain"}, {id: "brass", t: "Brass", lv: 3, p: 8000}, {id: "silver", t: "Silver", lv: 7, p: 25000},
    {id: "ruby", t: "Ruby", lv: 10, p: 40000}, {id: "gold", t: "Gold", lv: 13, p: 60000}, {id: "diamond", t: "Diamond", lv: 18, p: 150000}]},
};
const looksOf = b => Object.assign({felt: "table", back: "table", frame: "none", own: {}}, (b && b.looks) || {});
function lookItem(cat, id) { const L = LOOKS[cat]; return L && (L.items.find(x => x.id === id) || L.items[0]); }
function lookOpen(b, cat, it) { return !it.lv || levelOf(b && b.xp) >= it.lv || !!looksOf(b).own[cat + ":" + it.id]; }
// what someone actually shows: a choice they no longer qualify for (or a bad value) falls back to the default
function lookUsed(b, cat) { const it = lookItem(cat, looksOf(b)[cat]); return it && lookOpen(b, cat, it) ? it : LOOKS[cat].items[0]; }
function frameOf(pid) { const b = pid === ctx.me ? ctx.bank : ctx.banks[pid]; const f = b ? lookUsed(b, "frame").id : "none"; return f === "none" ? "" : " fr-" + f; }
function backPic(id) { return id === "classic" ? null : BACK_PICS[id] || BACK_PICS.main; }
function lookPreview(cat, it) {
  if (cat === "felt") { const c = it.c || ["#1d5b3f", "#2a7b56", "#0c2a1c"]; return '<span class="lk-felt' + (it.c ? "" : " house") + '" style="--f0:' + c[0] + ";--f1:" + c[1] + ";--f2:" + c[2] + '"></span>'; }
  if (cat === "back") return '<span class="lk-back"' + (it.id === "table" ? ' data-house' : it.id === "classic" ? "" : ' style="background-image:url(&quot;' + backPic(it.id) + '&quot;)"') + "></span>";
  return '<span class="lk-frame pod' + (it.id === "none" ? "" : " fr-" + it.id) + '"><span class="av" style="--h:30">' + esc((nameOf(ctx.me) || "Y")[0]) + "</span></span>";
}
function openLooks() {
  const b = ctx.bank; if (!b) return flash("Your bank is still opening.");
  const L = looksOf(b), lv = levelOf(b.xp);
  const tile = (cat, it) => {
    const open = lookOpen(b, cat, it), on = lookUsed(b, cat).id === it.id;
    const armed = ctx.lookArm && ctx.lookArm.k === cat + ":" + it.id && Date.now() - ctx.lookArm.at < 5000;
    const foot = on ? '<span class="lk-on">✓ In use</span>' : open ? '<span class="lk-use">Use</span>' : armed ? '<span class="lk-buy armed">Tap again to buy for ' + fmt(it.p) + "</span>" :
      '<span class="lk-lock">🔒 Level ' + it.lv + "</span>" + (it.p ? '<span class="lk-buy">or ' + fmt(it.p) + "</span>" : "");
    return '<button class="lk' + (on ? " on" : "") + (open ? "" : " locked") + '" data-look="' + cat + ":" + it.id + '" aria-pressed="' + on + '">' + lookPreview(cat, it) + "<b>" + esc(it.t) + "</b>" + foot + "</button>";
  };
  $("buysheet").innerHTML = '<div class="bs looks"><div class="olab">Level ' + lv + " · " + fmt(b.balance) + ' chips</div><h3 id="bsTitle">Table looks</h3>' +
    '<div class="sub">Unlock new looks as you level up, or get one now with chips. Your seat frame shows to everyone at the table.</div>' +
    Object.entries(LOOKS).map(([cat, g]) => '<h4 class="lk-h">' + g.t + '</h4><div class="lk-grid">' + g.items.map(it => tile(cat, it)).join("") + "</div>").join("") +
    '<div class="bs-row"><button class="big raise" data-lucky-close>Done</button></div></div>';
  ctx.buyFor = null; showSheet();
}
function pickLook(key) {
  const [cat, id] = key.split(":"), it = lookItem(cat, id), b = ctx.bank; if (!it || it.id !== id || !b) return;
  const refresh = () => { const sc = document.querySelector("#buysheet .looks"); const top = sc ? sc.scrollTop : 0; openLooks(); const s2 = document.querySelector("#buysheet .looks"); if (s2) s2.scrollTop = top; ctx.dockKey = ""; $("table").dataset.t = ""; render(); };
  if (lookOpen(b, cat, it)) return bankOp(x => { x.looks = looksOf(x); x.looks[cat] = id; }).then(ok => { if (ok) { sfx.chips(); refresh(); } });
  if (!it.p) return flash("Reach level " + it.lv + " to unlock " + it.t + ".");
  if (b.balance < it.p) return flash("You need " + fmt(it.p) + " chips in your bank for " + it.t + ".");
  // first tap asks, second tap (within a few seconds) buys
  if (!ctx.lookArm || ctx.lookArm.k !== key || Date.now() - ctx.lookArm.at > 5000) { ctx.lookArm = {k: key, at: Date.now()}; return refresh(); }
  ctx.lookArm = null;
  bankOp(x => { if (x.balance < it.p) return false; x.looks = looksOf(x); x.looks.own = Object.assign({}, x.looks.own, {[cat + ":" + id]: 1}); x.looks[cat] = id;
    x.balance -= it.p; x.spent = (x.spent || 0) + it.p; })
    .then(ok => { if (ok) { sfx.win(); flash(it.t + " unlocked."); refresh(); } else flash("Couldn't unlock that. Check your bank and try again."); });
}

/* ---------- last hand ---------- */
function openLastHand() {
  const h = ctx.lastHand; if (!h) return;
  const cards = (cs, cls) => '<div class="lh-cards' + (cls ? " " + cls : "") + '">' + (cs && cs.length ? cs.map(c => cardHTML(c, "")).join("") : '<span class="sub">–</span>') + "</div>";
  const who = pid => esc(pid === ctx.me ? "You" : nameOf(pid));
  $("buysheet").innerHTML = '<div class="bs lasthand"><div class="olab">Last hand</div><h3 id="bsTitle">Hand #' + h.no + "</h3>" +
    '<div class="sub">Board</div>' + cards(h.board) +
    (h.mine ? '<div class="sub">Your cards' + (h.myFold ? " (folded)" : "") + "</div>" + cards(h.mine) : "") +
    h.winners.map(w => '<div class="lh-row win"><b>' + who(w.pid) + " won " + fmt(w.amt) + "</b><span>" + (w.hand ? esc(w.hand) : "everyone else folded") + "</span>" + (w.cards ? cards(w.cards, "sm") : "") + "</div>").join("") +
    h.others.map(o => '<div class="lh-row"><b>' + who(o.pid) + " showed</b><span>" + esc(o.hand) + "</span>" + cards(o.cards, "sm") + "</div>").join("") +
    '<div class="bs-row">' + (loadReplays().some(x => x.table === h.table && x.no === h.no) ? '<button class="big" data-replay="' + esc(h.table + ":" + h.no) + '">▶ Watch replay</button>' : "") +
    '<button class="big raise" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}

/* ---------- player profiles ---------- */
function profileOf(pid) {
  const T = ctx.T, s = T && T.seats.find(z => z && z.pid === pid);
  if (s && s.bot) { const r = rng(s.bot); const hands = 300 + Math.floor(r() * 4000), wins = Math.floor(hands * (0.12 + r() * 0.1));
    return {bot: s.bot, lvl: 2 + Math.floor(rng(s.bot)() * 30), st: {hands, wins, biggest: Math.round(2000 + r() * 30000), bestName: ["Kings full of Fours", "Ace-high flush", "Four Nines", "Jack-high straight"][Math.floor(r() * 4)]}, ach: {}}; }
  const b = pid === ctx.me ? ctx.bank : ctx.banks[pid];
  return {bot: false, lvl: levelOf(b && b.xp), st: statsOf(b), ach: (b && b.ach) || {}};
}
function openProfile(pid) {
  const p = profileOf(pid), st = p.st, T = ctx.T, mine = mySeat(), j = T ? T.seats.findIndex(z => z && z.pid === pid) : -1;
  const canThrow = pid !== ctx.me && mine >= 0 && j >= 0 && !ctx.private;
  const box = (v, l) => "<div><b>" + v + "</b><span>" + l + "</span></div>";
  const earned = ACH.filter(a => p.ach[a.id]);
  ensureChar(pid);
  $("buysheet").innerHTML = '<div class="bs prof"><div class="pf-top">' + avHTML(pid, "pf-av") + '<div><h3 id="bsTitle">' + esc(nameOf(pid)) + (p.bot ? ' <span class="tag">BOT</span>' : "") + "</h3>" +
    '<div class="sub"><span class="lvl sm">' + (p.lvl || 1) + "</span> Level " + (p.lvl || 1) + (pid === ctx.me ? " · that's you" : p.bot ? " · house player" : "") + "</div>" +
    (p.bot ? '<div class="pf-style"><b>' + esc(styleOf(p.bot).name) + "</b> · " + esc(styleOf(p.bot).d) + (ctx.T && (CFG[ctx.T.id] || {}).beginner ? ". Plays gently at beginner tables." : "") + "</div>" : "") + "</div></div>" +
    '<div class="stat pf-stats">' + box(fmt(st.hands), "Hands played") + box(fmt(st.wins), "Pots won") + box(st.hands ? Math.round(st.wins / st.hands * 100) + "%" : "–", "Win rate") +
    box(fmt(st.biggest), "Biggest pot") + box(esc(st.bestName || "–"), "Best hand") + (p.bot ? "" : box(earned.length + "/" + ACH.length, "Achievements")) + "</div>" +
    (p.bot ? "" : '<div class="pf-ach">' + (earned.length ? earned.map(a => '<span class="badge-a" title="' + esc(a.d) + '">🏅 ' + esc(a.t) + "</span>").join("") : '<span class="sub">No achievements yet.</span>') + "</div>") +
    (canThrow ? '<div class="sub">Send something across the table</div><div class="pf-throw">' + ITEMS.map((it, k) => '<button class="mini" data-throw="' + k + '" data-to="' + j + '" title="Toss ' + it[1] + '">' + it[0] + "</button>").join("") + "</div>" : "") +
    '<div class="bs-row"><button class="big" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}

/* ---------- moving between the lobby and tables ---------- */
function setView(v) {
  if (v === "table" && !ctx.tableId) v = "lobby";
  ctx.view = v; document.body.classList.toggle("in-lobby", v === "lobby"); document.body.classList.toggle("at-table", v === "table");
  $("lobbyView").hidden = v !== "lobby"; $("tableView").hidden = v !== "table";
  $("lobbyView").dataset.page = ctx.page;
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-current", t.dataset.page === ctx.page ? "page" : "false"));
  $("navLobby").setAttribute("aria-current", v === "lobby" ? "page" : "false");
  $("navTable").setAttribute("aria-current", v === "table" ? "page" : "false");
  ctx.dockKey = ""; ctx.logKey = ""; ctx.lobbyKey = "";
  render();
}
function detach() {
  if (ctx.isHost && ctx.db && ctx.T && !ctx.private && !ctx.local) { const last = clone(ctx.T); last.updated = Date.now(); db_table(last.id).set(last).catch(() => {}); releaseHost(last.id); }
  stopHost(); hostGen++;
  if (ctx.private) { ctx.private = false; ctx.forfeit = false; }
  else if (ctx.local && ctx.T) {
    // a practice table only exists while you're at it, so cash out whatever you have there
    const s = ctx.T.seats[mySeat()];
    if (s) { const back = s.stack; if (back > 0) bankOp(b => { b.balance += back; }); }   // chips already in the pot stay there, like a fold
    delete ctx.tables[ctx.T.id];
  }
  ctx.tableId = null; ctx.T = null; ctx.P = null; ctx.hole = null; ctx.holeHand = -1; ctx.buySeat = -1; ctx.addOn = false; ctx.pre = null;
}
// a dealer who moves on lets the hand in progress finish first, so nobody's bets get cancelled
async function finishHandFirst() {
  const T = ctx.T; if (!ctx.isHost || ctx.local || ctx.private || !T || !BETTING.includes(T.phase)) return;
  flash("Finishing this hand first…"); const h = T.handNo;
  for (let k = 0; k < 120 && ctx.isHost && ctx.T === T && T.handNo === h && BETTING.includes(T.phase); k++) await new Promise(r => setTimeout(r, 500));
}
async function attach(id) {
  ctx.switchTo = null;
  if (ctx.tableId === id) return setView("table");
  if (ctx.tableId) { await finishHandFirst(); if (ctx.tableId === id) return setView("table"); }
  detach();
  ctx.tableId = id; const gen = hostGen;
  anim.hand = -1; anim.logN = -1; anim.resultAt = 0; anim.bubbles = {};
  if (ctx.local) {
    const T = newTable(CFG[id]); T.hostId = "you";
    // a few bots are already playing when you arrive; seat 1 stays open for you
    const open = Array.from({length: N - 1}, (_, k) => k + 1).filter(i => seatOk(T, i)).sort(() => Math.random() - 0.5), n = Math.min(open.length - 1, 2 + Math.floor(Math.random() * 3));
    for (let k = 0; k < n; k++) addBot(T, open[k]);
    log(T, null, "Practice table: bots come and go, and seat 1 is open for you.");
    ctx.T = T; ctx.P = {handNo: 0, deck: [], ptr: 0, holes: {}}; ctx.tables[id] = T; ctx.isHost = true;
    tickTimer = setInterval(hostTick, 150);
  } else {
    ctx.T = ctx.tables[id] || null;
    if (ctx.T) decryptMine();
    const i = mySeat(); if (i >= 0 && ctx.keys && JSON.stringify(ctx.T.seats[i].pub) !== JSON.stringify(ctx.keys.pub)) send({type: "join", pub: ctx.keys.pub});
    if (ctx.canWrite) leaseLoop(gen);
  }
  $("navTable").hidden = false; $("navTable").textContent = CFG[id].name;
  setView("table");
}
/* ---------- app flow: home, quick seat, buy-in sheet ---------- */
function goPage(pg) {
  ctx.page = pg; ctx.lobbyKey = "";
  if (ctx.view !== "lobby") setView("lobby"); else setView("lobby");
  scrollTo(0, 0);
}
function loadPref() { try { const p = JSON.parse(localStorage.getItem("rb-pref") || "null"); return p && CFG[p.id] && p.id !== "spin" ? p : null; } catch (e) { return null; } }
function savePref(id, amt) { try { localStorage.setItem("rb-pref", JSON.stringify({id, amt})); } catch (e) {} ctx.lobbyKey = ""; }
const clampBuy = (cfg, amt, bal) => Math.max(cfg.minBuy, Math.min(cfg.maxBuy, bal, Math.round(amt)));
function playNowPick() {
  const bal = ctx.bank ? ctx.bank.balance : 0, pref = loadPref();
  if (pref && bal >= CFG[pref.id].minBuy) return {id: pref.id, amt: clampBuy(CFG[pref.id], loadOpts().max ? CFG[pref.id].maxBuy : pref.amt, bal)};
  // brand-new players start at the beginner table
  const beg = TABLES.find(t => t.beginner);
  if (beg && levelOf(ctx.bank && ctx.bank.xp) < 3 && bal >= beg.minBuy) return {id: beg.id, amt: clampBuy(beg, beg.maxBuy, bal)};
  // otherwise the biggest game you can sit at with a quarter of your bank, else the smallest one you can afford
  const norm = TABLES.filter(t => !t.turn), fit = norm.slice().reverse().find(t => bal >= t.maxBuy * 4) || norm.find(t => bal >= t.minBuy);
  return fit ? {id: fit.id, amt: clampBuy(fit, fit.maxBuy, bal)} : null;
}
function openBuy(id) {
  const cfg = CFG[id], pref = loadPref(), bal = ctx.bank ? ctx.bank.balance : 0;
  ctx.buyFor = id; ctx.buyAmt = clampBuy(cfg, pref && pref.id === id && !loadOpts().max ? pref.amt : cfg.maxBuy, bal);
  renderBuy(); showSheet();
  const go = document.querySelector("[data-bs-go]") || document.querySelector("#buysheet button"); if (go) go.focus();
}
// every popup uses the one dialog: move keyboard focus into it, and back when it closes
function showSheet() {
  const sh = $("buysheet"); if (sh.hidden) ctx.sheetFrom = document.activeElement; sh.hidden = false;
  setTimeout(() => { const f = sh.querySelector("#wgo, button.raise:not(:disabled), input:not([type=range]), button:not(:disabled)"); if (f && !sh.contains(document.activeElement)) f.focus(); }, 30);
}
function closeBuy() {
  if (ctx.pendingJoin) setTimeout(tryPendingJoin, 300);
  if (ctx.pendingComeback) { const a = ctx.pendingComeback; ctx.pendingComeback = 0; collectComeback(a); }
  const back = ctx.sheetFrom; ctx.sheetFrom = null; if (back && back.isConnected && back.focus) setTimeout(() => back.focus(), 0); $("buysheet").hidden = true; ctx.buyFor = null; if (ctx.bankHold != null) { ctx.bankHold = null; renderBank(); } if (ctx.view === "lobby") { ctx.lobbyKey = ""; setTimeout(renderLobby, 0); } }
function renderBuy() {
  const id = ctx.buyFor; if (!id) return;
  const cfg = CFG[id], bal = ctx.bank ? ctx.bank.balance : 0, lo = cfg.minBuy, hi = Math.min(cfg.maxBuy, bal), step = cfg.bb >= 100 ? 100 : 10;
  const head = '<div class="bs-top"><div class="bs-pic" style="background-image:var(--la-' + id + ')"></div><div><h3 id="bsTitle">' + esc(cfg.name) + '</h3><div class="sub">Blinds ' + fmt(cfg.sb) + "/" + fmt(cfg.bb) + " · buy-in " + fmt(lo) + "–" + fmt(cfg.maxBuy) + "</div></div></div>";
  $("buysheet").innerHTML = '<div class="bs">' + head + (hi < lo ?
    '<p class="sub">You need at least ' + fmt(lo) + " chips to sit here, and your bank has " + fmt(bal) + '.</p><div class="bs-row"><button class="big" data-bs-cancel>Cancel</button><button class="big raise" data-page-go="rewards">Get free chips</button></div>' :
    '<div class="bs-amt" id="bsAmt">' + fmt(ctx.buyAmt) + '</div><input type="range" id="bsr" min="' + lo + '" max="' + hi + '" step="' + step + '" value="' + ctx.buyAmt + '" aria-label="Chips to bring to the table">' +
    '<div class="bs-q"><button class="mini" data-bs-q="' + lo + '">Min</button><button class="mini" data-bs-q="' + clampBuy(cfg, Math.round((lo + hi) / 2 / step) * step, bal) + '">Half</button><button class="mini" data-bs-q="' + hi + '">Max</button></div>' +
    '<div class="sub" id="bsLeft">Your bank keeps ' + fmt(bal - ctx.buyAmt) + ' chips.</div>' + optsHTML() +
    '<div class="bs-row"><button class="big" data-bs-cancel>Cancel</button><button class="big raise" data-bs-go>Sit down</button></div>') + "</div>";
}
function optsHTML() {
  const o = loadOpts(), box = (k, t, d) => '<label><input type="checkbox" data-opt="' + k + '"' + (o[k] ? " checked" : "") + "><span>" + t + "<br><small>" + d + "</small></span></label>";
  return '<div class="bs-opts">' + box("max", "Buy in at max", "Always bring the most chips the table allows") +
    box("topoff", "Auto top-off", "After each hand, refill your stack to your buy-in") + box("rebuy", "Auto re-buy", "If you run out, buy back in automatically") + "</div>";
}
// auto top-off and auto re-buy run between hands, from your bank
function autoChips() {
  const T = ctx.T; if (!T || ctx.private || T.tourney || ctx.pending) return;
  const i = mySeat(), s = i >= 0 ? T.seats[i] : null; if (!s || s.leaving || !ctx.bank) return;
  if (s.inHand && BETTING.includes(T.phase)) return;
  const key = T.id + ":" + T.handNo; if (ctx.autoKey === key) return;
  const o = loadOpts();
  // like Zynga: going broke opens the rebuy panel by itself (once per bust), with free chips there if the bank is empty
  if (s.stack === 0 && !o.rebuy && !ctx.addOn && ctx.bustKey !== key) { ctx.bustKey = key; ctx.addOn = true; ctx.buyAmt = 0; ctx.autoKey = key; sfx.fold(); renderDock(true); return; }
  if (!o.topoff && !o.rebuy) return;
  const pref = loadPref(), want = ctx.autoBuy && ctx.autoBuy.id === T.id ? ctx.autoBuy.amt : pref && pref.id === T.id ? pref.amt : T.maxBuy;
  const target = Math.min(T.maxBuy, o.max ? T.maxBuy : want);
  let add = 0;
  if (s.stack === 0 && o.rebuy) add = target;
  else if (o.topoff && s.stack < target) add = target - s.stack;
  ctx.autoKey = key;
  add = Math.min(add, T.maxBuy - s.stack, ctx.bank.balance);
  if (add >= (s.stack === 0 ? T.minBuy : 1)) addChips(add);
}
async function quickSeat(id, amt) {
  savePref(id, amt); closeBuy(); ctx.autoBuy = {id, amt};
  if (ctx.tableId !== id) await attach(id); else setView("table");
  if (ctx.tableId !== id) return;
  if (mySeat() >= 0) return;
  for (let k = 0; k < 40 && !ctx.T; k++) await new Promise(r => setTimeout(r, 200));
  if (!ctx.T) return flash("The table is still opening. Choose a seat when it appears.");
  await buyIn(-1, amt);
}
async function switchTable(id) {
  const cur = ctx.tableId, T = ctx.T, i = mySeat();
  ctx.switchTo = null;
  if (cur && T && i >= 0 && !ctx.local) await send({type: "leave"});
  await attach(id);
}

/* ---------- rendering helpers ---------- */
// SB / BB tag on the seats that posted this hand's blinds
function blindTag(T, i) {
  const b = T.blinds; if (!b || b.h !== T.handNo || T.phase === "waiting") return "";
  return b.sb === i ? '<span class="blind sb" title="Small blind">SB</span>' : b.bb === i ? '<span class="blind bb" title="Big blind">BB</span>' : "";
}
// After each render: size the board so no seat covers it, then move bet chips and the dealer button
// to the nearest free spot so nothing sits on a seat, a card, the pot or the table message.
const fitKey = {k: ""};
function fitBoard(tbl) {
  const b = $("board"); if (!b) return;
  const pods = [...document.querySelectorAll("#seats .seat:not(.empty) .pod")];
  const key = tbl.clientWidth + "x" + tbl.clientHeight + ":" + pods.map(p => p.closest(".seat").style.left + p.closest(".seat").style.top).join("|");
  if (fitKey.k === key) return; fitKey.k = key;
  delete b.dataset.fit; b.style.removeProperty("--bcw");
  const probe = b.querySelector(".card, .slot"); if (!probe) { fitKey.k = ""; return; }
  const cw0 = parseFloat(getComputedStyle(probe).width) || 46, gap = parseFloat(getComputedStyle(b).columnGap) || 7;
  const br = b.getBoundingClientRect(), cx = br.left + br.width / 2, top = br.top, rects = pods.map(p => p.getBoundingClientRect());
  for (let cw = cw0; cw >= 28; cw -= 1) {
    const w = 5 * cw + 4 * gap, L = cx - w / 2 - 3, R = cx + w / 2 + 3, B = top + cw * 1.4;
    if (!rects.some(q => L < q.right && R > q.left && top < q.bottom && B > q.top)) {
      if (cw < cw0) { b.dataset.fit = "1"; b.style.setProperty("--bcw", cw + "px"); }
      return;
    }
  }
  b.dataset.fit = "1"; b.style.setProperty("--bcw", "28px");
}
function keepClear(tbl) {
  fitBoard(tbl);
  // when the message, board or pot changes, settle everything again from its own spot
  const msgE = $("msg"), sig = (msgE ? msgE.textContent : "") + "|" + $("board").children.length + "|" + $("potrow").textContent + "|" + $("seats").textContent + "|" + tbl.clientWidth + "x" + tbl.clientHeight;
  if (keepClear.sig !== sig) { keepClear.sig = sig;
    // cards fly in for a moment, so look again once they've landed
    clearTimeout(keepClear.later); keepClear.later = setTimeout(() => { keepClear.sig = ""; keepClear(tbl); }, 750);
    document.querySelectorAll("#seats .bet[data-ok], #seats .dealer[data-ok]").forEach(e => { if (e.dataset.l0) { e.style.left = e.dataset.l0; e.style.top = e.dataset.t0; } delete e.dataset.ok; }); }
  const movers = [...document.querySelectorAll("#seats .bet, #seats .dealer")].filter(e => !e.dataset.ok);
  if (!movers.length) return;
  const tr = tbl.getBoundingClientRect(), box = r => ({l: r.left, t: r.top, r: r.right, b: r.bottom});
  const solid = [...document.querySelectorAll("#seats .seat:not(.empty) .pod, #seats .seat .hole .card, #board > *, #potrow > *")].map(e => e.getBoundingClientRect()).filter(r => r.width).map(box);
  const msg = $("msg"); if (msg && msg.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(msg); const r = rg.getBoundingClientRect(); if (r.width) solid.push(box(r)); }
  // bets and buttons that are already settled count as obstacles too
  document.querySelectorAll("#seats .bet[data-ok], #seats .dealer[data-ok]").forEach(e => solid.push(box(e.getBoundingClientRect())));
  const hit = (a) => solid.some(q => a.l < q.r && a.r > q.l && a.t < q.b && a.b > q.t);
  const steps = []; for (let d = 6; d <= 96; d += 6) for (let a = 0; a < 16; a++) steps.push([d * Math.cos(a * Math.PI / 8), d * Math.sin(a * Math.PI / 8)]);
  for (const e of movers) {
    e.dataset.ok = "1";
    const r = e.getBoundingClientRect(), w = r.width, h = r.height, x0 = r.left + w / 2, y0 = r.top + h / 2;
    const at = (x, y) => ({l: x - w / 2 - 2, t: y - h / 2 - 2, r: x + w / 2 + 2, b: y + h / 2 + 2});
    const inside = a => a.l >= tr.left && a.r <= tr.right && a.t >= tr.top && a.b <= tr.bottom;
    if (!hit(at(x0, y0))) { solid.push(at(x0, y0)); continue; }
    // prefer spots toward the middle of the table
    const mx = tr.left + tr.width / 2 - x0, my = tr.top + tr.height / 2 - y0, ml = Math.hypot(mx, my) || 1;
    const cands = steps.map(([dx, dy]) => [dx, dy, Math.hypot(dx, dy) - 0.35 * (dx * mx + dy * my) / ml]).sort((a, b) => a[2] - b[2]);
    let c = cands.find(([dx, dy]) => { const a = at(x0 + dx, y0 + dy); return inside(a) && !hit(a); });
    if (!c) {   // nowhere fully clear: take the spot that covers the least
      const cover = a => solid.reduce((t, q) => t + Math.max(0, Math.min(a.r, q.r) - Math.max(a.l, q.l)) * Math.max(0, Math.min(a.b, q.b) - Math.max(a.t, q.t)), 0);
      let best = null, bv = cover(at(x0, y0));
      for (const cd of cands) { const a = at(x0 + cd[0], y0 + cd[1]); if (!inside(a)) continue; const v = cover(a) + cd[2] * 0.5; if (v < bv) { bv = v; best = cd; } }
      if (!best) { solid.push(at(x0, y0)); continue; } c = best;
    }
    const nx = x0 + c[0], ny = y0 + c[1];
    if (!e.dataset.l0) { e.dataset.l0 = e.style.left; e.dataset.t0 = e.style.top; }
    e.style.left = ((nx - tr.left) / tr.width * 100).toFixed(2) + "%"; e.style.top = ((ny - tr.top) / tr.height * 100).toFixed(2) + "%";
    solid.push(at(nx, ny));
  }
}
const cardText = c => (RANKS[rk(c)] === "T" ? "10" : RANKS[rk(c)]) + SYM[SUITS[st(c)]];
// classic pip positions (x%, y%) inside the card's pip area
const PIPS = {2: [[50, 14], [50, 86]], 3: [[50, 14], [50, 50], [50, 86]], 4: [[22, 14], [78, 14], [22, 86], [78, 86]],
  5: [[22, 14], [78, 14], [50, 50], [22, 86], [78, 86]], 6: [[22, 14], [78, 14], [22, 50], [78, 50], [22, 86], [78, 86]],
  7: [[22, 14], [78, 14], [50, 32], [22, 50], [78, 50], [22, 86], [78, 86]],
  8: [[22, 14], [78, 14], [50, 32], [22, 50], [78, 50], [50, 68], [22, 86], [78, 86]],
  9: [[22, 13], [78, 13], [22, 37], [78, 37], [50, 50], [22, 63], [78, 63], [22, 87], [78, 87]],
  10: [[22, 13], [78, 13], [50, 25], [22, 37], [78, 37], [22, 63], [78, 63], [50, 75], [22, 87], [78, 87]]};
const SU = s => '<svg class="su" aria-hidden="true"><use href="#su-' + s + '"/></svg>';
/* court cards: a double-ended royal drawn in SVG, one half mirrored like a real deck */
const GOLD = "#d9a93f", GOLDD = "#8a6420", SKIN = "#f6dcc0";
function courtHalf(r, suit) {
  const red = suit === "h" || suit === "d", acc = red ? "#1f3d7a" : "#b3262b", main = "currentColor";
  let g = '<path d="M2 31C3 23 10 19.5 20 19.5S37 23 38 31Z" fill="' + main + '"/>';
  g += '<path d="M13.5 31 20 21 26.5 31Z" fill="' + acc + '"/><path d="M13.5 31 20 21 26.5 31" fill="none" stroke="' + GOLD + '" stroke-width="1.3"/>';
  g += '<path d="M4 27Q20 18 36 27" fill="none" stroke="' + GOLD + '" stroke-width=".8" stroke-dasharray="1.3 1"/>';
  if (r === "K") g += '<path d="M10 21.5Q20 17 30 21.5 28 24 20 22.5 12 24 10 21.5Z" fill="#fff"/>' + [14, 17.5, 22.5, 26].map(x => '<circle cx="' + x + '" cy="21.6" r=".55" fill="#222"/>').join("");
  g += '<rect x="17.5" y="15" width="5" height="6" fill="' + SKIN + '"/><rect x="17.5" y="15" width="5" height="2" fill="#00000018"/>';
  if (r === "Q") g += '<path d="M12.5 10C12 22 14 25 16 25H24C26 25 28 22 27.5 10Z" fill="#c98f2e"/>';
  g += '<ellipse cx="20" cy="11.5" rx="5.3" ry="6.2" fill="' + SKIN + '"/>';
  g += '<circle cx="18" cy="11" r=".75" fill="#2a1a12"/><circle cx="22" cy="11" r=".75" fill="#2a1a12"/><path d="M17 9.6 18.9 9.4M21.1 9.4 23 9.6" stroke="#5a3a24" stroke-width=".45"/>';
  g += '<path d="M20 11.6 19.3 13.8H20.7" fill="none" stroke="#b07a5a" stroke-width=".5"/><circle cx="17" cy="13.4" r="1" fill="#e0707033"/><circle cx="23" cy="13.4" r="1" fill="#e0707033"/>';
  g += '<path d="M18.6 15.3Q20 16.1 21.4 15.3" fill="none" stroke="#a0352c" stroke-width=".6"/>';
  if (r === "K") {
    g += '<path d="M14.7 10.5C14.5 6 25.5 6 25.3 10.5V12.5L24 10.3H16L14.7 12.5Z" fill="#5a3a24"/>';
    g += '<path d="M14.8 12.6C15 19.5 18 21 20 21S25 19.5 25.2 12.6C24 15.6 22 16.6 20 16.4S16 15.6 14.8 12.6Z" fill="#6b4a2e"/><path d="M17.6 14.6Q20 13.6 22.4 14.6" stroke="#6b4a2e" stroke-width="1" fill="none"/>';
    g += '<path d="M14 7.6V2.5L16.3 4.8 18.2 1.2 20 4.2 21.8 1.2 23.7 4.8 26 2.5V7.6Z" fill="' + GOLD + '" stroke="' + GOLDD + '" stroke-width=".4"/><circle cx="20" cy="6.1" r=".85" fill="' + acc + '"/><circle cx="16.4" cy="6.3" r=".6" fill="#2f8a5a"/><circle cx="23.6" cy="6.3" r=".6" fill="#2f8a5a"/>';
    g += '<path d="M33 30 35.2 9" stroke="#c9ced6" stroke-width="1.3"/><path d="M33 30 35.2 9" stroke="#ffffff" stroke-width=".35"/><path d="M31.8 12.4 37.6 13" stroke="' + GOLD + '" stroke-width="1.3"/><circle cx="35.4" cy="8.3" r=".95" fill="' + GOLD + '"/>';
    g += '<use href="#su-' + suit + '" x="2.5" y="2.5" width="6" height="6" fill="currentColor"/>';
  } else if (r === "Q") {
    g += '<path d="M14.8 11C14.5 5.5 25.5 5.5 25.2 11 23 8.6 17 8.6 14.8 11Z" fill="#c98f2e"/>';
    g += '<path d="M15 7.4Q20 3 25 7.4 22.5 6.4 20 6.6 17.5 6.4 15 7.4Z" fill="' + GOLD + '" stroke="' + GOLDD + '" stroke-width=".3"/><circle cx="20" cy="4.3" r="1.15" fill="' + acc + '" stroke="' + GOLD + '" stroke-width=".45"/><circle cx="17" cy="5.6" r=".45" fill="#fff"/><circle cx="23" cy="5.6" r=".45" fill="#fff"/>';
    g += '<path d="M7 30 8.6 21" stroke="#2e6b3a" stroke-width=".8"/><path d="M8 25.5 5.5 24Q6.5 22.8 8 24.4Z" fill="#2e6b3a"/><circle cx="8.8" cy="20" r="2.5" fill="#c22f3a"/><path d="M7.6 19.6Q8.8 18.4 10 19.8M8 20.8Q8.8 21.6 9.8 20.6" stroke="#8a1a24" stroke-width=".5" fill="none"/>';
    g += '<use href="#su-' + suit + '" x="31.5" y="2.5" width="6" height="6" fill="currentColor"/>';
  } else {
    g += '<path d="M14.6 12C14 6.5 26 6.5 25.4 12V15.6L24 12.6H16L14.6 15.6Z" fill="#7a4a22"/>';
    g += '<path d="M13.5 8.2C13.5 3.6 26.5 2.9 27.6 6.9L13.5 8.8Z" fill="' + acc + '"/><path d="M13.6 8.4 27.2 6.7" stroke="' + GOLD + '" stroke-width=".9"/>';
    g += '<path d="M25 6.2C27 1.6 31 .3 34.2 .9 31.2 2.1 28.6 3.9 26.3 7Z" fill="' + GOLD + '" stroke="' + GOLDD + '" stroke-width=".3"/><path d="M26 6 32.5 1.3" stroke="' + GOLDD + '" stroke-width=".25"/>';
    g += '<path d="M6 30V6" stroke="#8a6420" stroke-width="1.1"/><path d="M6 8.2 2.3 6.2V12.4L6 10.8Z" fill="#c9ced6" stroke="#8b929c" stroke-width=".3"/><path d="M6 6V2.8" stroke="#c9ced6" stroke-width="1.1"/>';
    g += '<use href="#su-' + suit + '" x="31.5" y="9" width="5.5" height="5.5" fill="currentColor"/>';
  }
  return g;
}
const courtCache = {};
function courtSVG(r, suit) {
  const k = r + suit; if (courtCache[k]) return courtCache[k];
  const h = courtHalf(r, suit);
  return (courtCache[k] = '<svg viewBox="0 0 40 62" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="40" height="62" fill="#f7ecd3"/>' +
    '<rect x=".8" y=".8" width="38.4" height="60.4" fill="none" stroke="#c9a24a" stroke-width=".6"/><g>' + h + '</g><g transform="rotate(180 20 31)">' + h +
    '</g><path d="M0 31H40" stroke="currentColor" stroke-width=".6"/></svg>');
}
function cardHTML(c, cls, style) {
  const st_ = style ? ' style="' + style + '"' : "";
  if (c == null) return '<div class="card back ' + (cls || "") + '"' + st_ + ' aria-label="face-down card"></div>';
  const r = RANKS[rk(c)] === "T" ? "10" : RANKS[rk(c)], s = SUITS[st(c)], face = "JQK".includes(r), su = SU(s);
  const ix = '<span class="ix"><b>' + r + "</b>" + su + "</span>";
  const big = (cls || "").includes("lg");
  // painted court cards replace the whole face wherever a card is shown large
  if ((face || r === "A") && (big || (cls || "").includes("artok")) && COURT_PICS[r + s])
    return '<div class="card art art-' + r + s + " " + (cls || "") + '"' + st_ + ' aria-label="' + r + SYM[s] + '"></div>';
  let art = "";
  if (big) {
    if (face) art = '<span class="court">' + courtSVG(r, s) + "</span>";
    else if (r === "A") art = '<span class="pips"><i class="ace" style="left:50%;top:50%">' + su + "</i></span>";
    else art = '<span class="pips">' + PIPS[rk(c) + 2].map(([x, y]) => "<i" + (y > 55 ? ' class="d"' : "") + ' style="left:' + x + "%;top:" + y + '%">' + su + "</i>").join("") + "</span>";
  } else art = '<span class="pip' + (face ? " face" : "") + '">' + (face ? r : su) + "</span>";
  return '<div class="card s-' + s + " " + (cls || "") + '"' + st_ + ' aria-label="' + r + SYM[s] + '">' + ix + art + ix.replace('class="ix"', 'class="ix b"') + "</div>";
}
// one stylesheet holds the painted card faces, so re-rendering never resends image data
(function courtCss() {
  const el = document.createElement("style");
  el.textContent = Object.entries(COURT_PICS).map(([k, v]) => ".card.art.art-" + k + '{background-image:url("' + v + '")}').join("\n");
  document.head.appendChild(el);
})();
// painted textures: felt grain, leather rail, the steamboat print, brass and wood details
(function textures() {
  const r = document.documentElement.style;
  r.setProperty("--tex-felt", 'url("' + TEX.felt + '")'); r.setProperty("--tex-leather", 'url("' + TEX.leather + '")');
  r.setProperty("--tex-boat", 'url("' + TEX.boat + '")'); r.setProperty("--tex-brass", 'url("' + TEX.brass + '")'); r.setProperty("--tex-wood", 'url("' + TEX.wood + '")'); r.setProperty("--tex-coin", 'url("' + TEX.coin + '")');
  for (const v of [1, 5, 25, 100, 500, 1000]) { r.setProperty("--ct-" + v, 'url("' + CHIP_TOP[v] + '")'); r.setProperty("--cs-" + v, 'url("' + CHIP_SIDE[v] + '")'); }
  for (const [k, v] of Object.entries(LOBBY_ART)) r.setProperty("--la-" + k, 'url("' + v + '")');
  if (!LOBBY_ART.express) r.setProperty("--la-express", 'url("' + LOBBY_ART.main + '")');
  if (!LOBBY_ART.bayou) r.setProperty("--la-bayou", 'url("' + (LOBBY_ART.natchez || LOBBY_ART.main) + '")');
  for (const [k, v] of Object.entries(ICONS)) r.setProperty("--ic-" + k, 'url("' + v + '")');
  r.setProperty("--fx-coin", 'url("' + FX.coin + '")'); r.setProperty("--fx-sparkle", 'url("' + FX.sparkle + '")');
  r.setProperty("--tex-waitart", 'url("' + TEX.waitart + '")');
  r.setProperty("--tex-feltlogo", 'url("' + TEX.feltlogo + '")');
  { const im = new Image(); im.onload = () => r.setProperty("--fl-ratio", (im.naturalWidth / im.naturalHeight).toFixed(3)); im.src = TEX.feltlogo; }
  r.setProperty("--tex-wordmark", 'url("' + TEX.wordmark + '")');
  { const im = new Image(); im.onload = () => r.setProperty("--wm-ratio", (im.naturalWidth / im.naturalHeight).toFixed(3)); im.src = TEX.wordmark; }
  r.setProperty("--tex-emblem", 'url("' + TEX.emblem + '")'); r.setProperty("--tex-room", 'url("' + TEX.room + '")');
  document.querySelector(".felt").classList.add("printed");
})();
/* the card back, drawn once */
(function cardBack() {
  let wheel = "";
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    wheel += '<path d="M' + (50 + 4 * c).toFixed(2) + " " + (70 + 4 * s).toFixed(2) + "L" + (50 + 15 * c).toFixed(2) + " " + (70 + 15 * s).toFixed(2) + '"/>';
    const px = 50 + 12.5 * c, py = 70 + 12.5 * s;
    wheel += '<rect x="' + (px - 1.6).toFixed(2) + '" y="' + (py - 3.6).toFixed(2) + '" width="3.2" height="7.2" transform="rotate(' + (k * 45 + 90) + " " + px.toFixed(2) + " " + py.toFixed(2) + ')"/>';
  }
  const corner = (x, y) => '<path d="M' + x + " " + (y - 4) + "L" + (x + 4) + " " + y + "L" + x + " " + (y + 4) + "L" + (x - 4) + " " + y + 'Z" fill="#e2c070"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none"><defs>' +
    '<pattern id="l" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M3.5 0 7 3.5 3.5 7 0 3.5Z" fill="none" stroke="#f0d58a" stroke-opacity=".34" stroke-width=".55"/><circle cx="3.5" cy="3.5" r=".65" fill="#f0d58a" fill-opacity=".42"/></pattern>' +
    '<radialGradient id="b" cx="50%" cy="38%" r="78%"><stop offset="0" stop-color="#ad2d34"/><stop offset="1" stop-color="#4a0f13"/></radialGradient>' +
    '<radialGradient id="m" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#7a1c22"/><stop offset="1" stop-color="#3e0b0f"/></radialGradient></defs>' +
    '<rect width="100" height="140" fill="#fbf8f1"/><rect x="5.5" y="5.5" width="89" height="129" rx="5" fill="url(#b)"/><rect x="5.5" y="5.5" width="89" height="129" rx="5" fill="url(#l)"/>' +
    '<rect x="9" y="9" width="82" height="122" rx="3.5" fill="none" stroke="#e2c070" stroke-width="1.2"/><rect x="11.5" y="11.5" width="77" height="117" rx="2.5" fill="none" stroke="#e2c070" stroke-opacity=".45" stroke-width=".5"/>' +
    corner(9, 9) + corner(91, 9) + corner(9, 131) + corner(91, 131) +
    '<circle cx="50" cy="70" r="21" fill="url(#m)" stroke="#e2c070" stroke-width="1.5"/><circle cx="50" cy="70" r="17.5" fill="none" stroke="#e2c070" stroke-opacity=".55" stroke-width=".5"/>' +
    '<g fill="none" stroke="#e2c070" stroke-width="1"><circle cx="50" cy="70" r="15"/><circle cx="50" cy="70" r="4"/>' + wheel + '</g><circle cx="50" cy="70" r="1.6" fill="#e2c070"/>' +
    '<path d="M50 44 52 47 50 50 48 47Z M50 90 52 93 50 96 48 93Z" fill="#e2c070"/></svg>';
  document.documentElement.style.setProperty("--card-back", 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")');
})();
const DENOMS = [[1000, "#d9782a"], [500, "#6b3fa0"], [100, "#24201d"], [25, "#2a8a4a"], [5, "#b8322f"], [1, "#e8e2d4"]];
function chipsHTML(amount) {
  const list = []; let left = amount;
  for (const [v] of DENOMS) { let n = Math.floor(left / v); left -= n * v; while (n-- > 0 && list.length < 14) list.push(v); }
  const cols = [list.slice(0, 7), list.slice(7, 14)].filter(x => x.length);
  return '<span class="chips">' + cols.map(col => '<span class="col" style="--n:' + (col.length - 1) + '">' +
    col.map((v, k) => '<span class="chip" style="--img:var(--cs-' + v + ");bottom:" + k * 4 + 'px"></span>').join("") + "</span>").join("") + "</span>";
}
function hueOf(pid) { let h = 0; for (const ch of String(pid)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function nameOf(pid) {
  if (!pid) return "";
  if (pid.startsWith("bot:")) return pid.split(":")[1];
  if (pid === ctx.me) return "You";
  const nk = cleanNick((ctx.banks[pid] || {}).nick); if (nk) return nk;
  if (ctx.local) return "Player";
  return ctx.names[pid] || "Player";
}
let nameFetch = null;
function wantNames() {
  if (!ctx.user || nameFetch) return;
  const ids = new Set(Object.keys(ctx.banks));
  for (const T of Object.values(ctx.tables)) (T.seats || []).forEach(s => s && !s.bot && ids.add(s.pid));
  if (ctx.T) { ctx.T.log.forEach(l => l.p && !l.p.startsWith("bot:") && ids.add(l.p)); if (ctx.T.hostId) ids.add(ctx.T.hostId); }
  const missing = [...ids].filter(id => !(id in ctx.names) && id !== ctx.me); if (!missing.length) return;
  nameFetch = ctx.user.profiles(missing).then(ps => { for (const id of missing) ctx.names[id] = (ps[id] && ps[id].name) || ""; nameFetch = null; render(); }).catch(() => { nameFetch = null; });
}
function flash(text) { const b = $("banner"); b.textContent = text; b.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { b.hidden = true; }, 6000); }
// "You folds" -> "You fold"
const YOU_VERB = {wins: "win", folds: "fold", checks: "check", calls: "call", raises: "raise", bets: "bet", posts: "post", shows: "show", sits: "sit", leaves: "leave", rebuys: "rebuy", joins: "join", is: "are", turns: "turn", adds: "add"};
const youText = t => t.replace(/^(\w+)/, w => YOU_VERB[w] || w);
function bubbleOf(t) {
  if (/^folds/.test(t)) return ["Fold", "fold"];
  if (/^checks/.test(t)) return ["Check", "check"];
  if (/all-in/.test(t)) return ["All-in", "allin"];
  let m = t.match(/^calls ([\d,]+)/); if (m) return ["Call " + m[1], "call"];
  m = t.match(/^raises to ([\d,]+)/); if (m) return ["Raise " + m[1], "raise"];
  m = t.match(/^bets ([\d,]+)/); if (m) return ["Bet " + m[1], "raise"];
  return null;
}

/* ---------- transitions: what changed since the last frame ---------- */
const anim = {says: {}, flopSeen: "", hand: -1, dealAt: 0, boardAt: [], shownAt: {}, bubbles: {}, logN: -1, bets: [], betPos: [], resultAt: 0, myTurnKey: "", popAt: {}};
const since = t => (Date.now() - t) / 1000;
function animStyle(start, delay, dur) { const el = since(start) - delay; return el > dur ? null : "animation-delay:" + (-el).toFixed(3) + "s"; }
function potPoint() {
  const tb = $("table").getBoundingClientRect(), p = $("potrow").getBoundingClientRect();
  if (!tb.width) return {x: 50, y: 40};
  return {x: (p.left + p.width / 2 - tb.left) / tb.width * 100, y: (p.top + p.height / 2 - tb.top) / tb.height * 100};
}
function throwFx(from, to, emo) {
  const fx = $("fx"), el = document.createElement("span"); el.className = "toss"; el.textContent = emo;
  el.style.left = from.x + "%"; el.style.top = from.y + "%"; fx.appendChild(el); sfx.chip();
  setTimeout(() => { el.style.left = to.x + "%"; el.style.top = (to.y - 4) + "%"; el.classList.add("go"); }, 40);
  setTimeout(() => { el.classList.add("land"); sfx.check(); }, REDUCED ? 60 : 760);
  setTimeout(() => el.remove(), 2600);
}
function foldFx(at) {
  if (REDUCED || ctx.view !== "table") return; const fx = $("fx");
  for (let k = 0; k < 2; k++) {
    const el = document.createElement("span"); el.className = "foldc"; el.innerHTML = cardHTML(null, "");
    el.style.left = at.x + "%"; el.style.top = at.y + "%"; el.style.transform = "translate(-50%,-50%) rotate(" + (k ? 8 : -8) + "deg)"; fx.appendChild(el);
    const dx = (50 - at.x) / 100 * fx.clientWidth, dy = (45 - at.y) / 100 * fx.clientHeight;
    setTimeout(() => { el.style.transform = "translate(calc(-50% + " + dx.toFixed(0) + "px), calc(-50% + " + dy.toFixed(0) + "px)) rotate(" + (k ? 160 : 200) + "deg) scale(.6)"; el.style.opacity = "0"; }, 20 + k * 40);
    setTimeout(() => el.remove(), 700);
  }
}
function fly(from, to, n, delay, keep) {
  if (REDUCED) return;
  const fx = $("fx");
  for (let k = 0; k < n; k++) {
    const el = document.createElement("span"); el.className = "fly" + (keep ? " quick" : "");
    el.innerHTML = '<span class="chipi" style="--img:var(--ct-' + DENOMS[(k + 1) % 5][0] + ')"></span>';
    el.style.left = (from.x + (Math.random() - .5) * 2) + "%"; el.style.top = (from.y + (Math.random() - .5) * 2) + "%";
    fx.appendChild(el);
    const dx = (to.x - from.x + (Math.random() - .5) * 2) / 100 * fx.clientWidth, dy = (to.y - from.y + (Math.random() - .5) * 2) / 100 * fx.clientHeight;
    setTimeout(() => { el.style.transform = "translate(calc(-50% + " + dx.toFixed(1) + "px), calc(-50% + " + dy.toFixed(1) + "px))"; el.style.opacity = "0"; }, 30 + (delay || 0) + k * 40);
    setTimeout(() => el.remove(), 900 + (delay || 0) + k * 40);
  }
}
function slam(text, kind) {
  if (ctx.view !== "table") return;
  const fx = $("fx"), el = document.createElement("div"); el.className = "slam k-" + kind; el.textContent = text;
  fx.querySelectorAll(".slam").forEach(x => x.remove()); fx.appendChild(el); setTimeout(() => el.remove(), 1800);
  if (kind !== "allin") sparks({x: 50, y: 40}, 26);
}
function shake() { if (REDUCED) return; const t = $("table"); t.classList.remove("shake"); void t.offsetWidth; t.classList.add("shake"); setTimeout(() => t.classList.remove("shake"), 500); }
function sparks(at, n) {
  if (REDUCED || ctx.view !== "table") return;
  const fx = $("fx");
  for (let k = 0; k < n; k++) {
    const el = document.createElement("span"), a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 70;
    el.className = "spark"; el.style.left = at.x + "%"; el.style.top = at.y + "%";
    el.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px"); el.style.setProperty("--dy", (Math.sin(a) * d - 20).toFixed(0) + "px");
    el.style.animationDelay = (Math.random() * 0.15).toFixed(2) + "s";
    fx.appendChild(el); setTimeout(() => el.remove(), 1300);
  }
}
function missionsOf(b) { const day = dayKey(); if (!b.missions || b.missions.day !== day) b.missions = {day, p: {}, claimed: {}}; return b.missions; }
function todaysMissions() { const r = rng("missions-" + dayKey()); return MISSIONS.slice().sort(() => r() - 0.5).slice(0, 3); }
// levelling up pays free chips and gets a celebration, as in Zynga
const levelPrize = l => Math.min(50000, l * 1000);
function track(ev, xp, st) {
  if (!ctx.bank || !ctx.me) return;
  let up = 0, prize = 0;
  bankOp(b => { const l0 = levelOf(b.xp); b.xp = (b.xp || 0) + xp; const m = missionsOf(b); for (const k in ev) m.p[k] = (m.p[k] || 0) + ev[k]; if (st) { b.stats = statsOf(b); st(b.stats); }
    const l1 = levelOf(b.xp); if (l1 > l0) { up = l1; prize = levelPrize(l1); b.balance += prize; b.received += prize; } })
    .then(ok => { if (ok && up) { sfx.win(); if (ctx.view === "table") setTimeout(() => slam("LEVEL " + up + "!", "win"), 900); flash("Level up! You reached level " + up + " and won " + fmt(prize) + " free chips."); } });
}
/* ---------- hand replay ---------- */
// Each browser records the hands it watched, frame by frame, from what it could see (your own cards, and
// whatever was shown at the end). The last 15 hands are kept on this device.
const REPLAY_MAX = 15;
function loadReplays() { if (ctx.replays) return ctx.replays; try { ctx.replays = JSON.parse(localStorage.getItem("rb-replays") || "[]"); } catch (e) { ctx.replays = []; } if (!Array.isArray(ctx.replays)) ctx.replays = []; return ctx.replays; }
function recordFrame(T) {
  if (!T || !T.seats || T.tourney && T.tourney.winner) return;
  const live = BETTING.includes(T.phase) || T.phase === "showdown";
  if (!live) return;
  const r = T.result && T.phase === "showdown" ? T.result.at : 0;
  const sig = T.handNo + "|" + T.phase + "|" + (T.logN || T.log.length) + "|" + T.board.length + "|" + r + "|" + T.toAct;
  if (ctx.recSig === sig) return; ctx.recSig = sig;
  let rec = ctx.rec;
  if (!rec || rec.no !== T.handNo || rec.table !== T.id) {
    if (rec && !rec.done) saveReplay(rec);   // a hand that ended without a showdown we saw (we left, it was aborted)
    rec = ctx.rec = {no: T.handNo, table: T.id, name: (CFG[T.id] || {}).name || "Table", at: Date.now(), bb: T.bb, frames: [], done: false};
  }
  if (rec.done) return;
  const me = T.seats.findIndex(z => z && z.pid === ctx.me), mh = me >= 0 ? myHole() : null;
  const last = T.log[T.log.length - 1], act = last && !last.t.startsWith("#") ? (last.p ? nameOf(last.p) + " " : "") + last.t : "";
  const f = {ph: T.phase, b: T.board.slice(), pot: potOf(T), act, to: BETTING.includes(T.phase) ? T.toAct : -1, d: T.button,
    s: T.seats.map((z, i) => z && (z.inHand || z.shown) ? {p: z.pid, st: z.stack, bt: z.bet, f: !!z.folded, a: !!z.allIn, c: z.shown ? z.shown.slice() : i === me && mh ? mh.slice() : null} : null)};
  if (T.result && T.phase === "showdown") f.w = T.result.winners.map(w => ({s: w.s, amt: w.amt, hand: w.hand || ""}));
  const prev = rec.frames[rec.frames.length - 1];
  if (prev && JSON.stringify(prev) === JSON.stringify(f)) return;
  rec.frames.push(f); if (rec.frames.length > 80) rec.frames.splice(1, 1);
  if (f.w) { rec.done = true; saveReplay(rec); }
}
function saveReplay(rec) {
  if (!rec || rec.frames.length < 2 || rec.saved) return; rec.saved = true;
  const names = {}; for (const f of rec.frames) for (const z of f.s) if (z) names[z.p] = z.p === ctx.me ? "You" : nameOf(z.p);
  const L = loadReplays().filter(x => !(x.no === rec.no && x.table === rec.table));
  L.push({no: rec.no, table: rec.table, name: rec.name, at: rec.at, bb: rec.bb, names, frames: rec.frames});
  while (L.length > REPLAY_MAX) L.shift();
  ctx.replays = L;
  try { localStorage.setItem("rb-replays", JSON.stringify(L)); } catch (e) { while (L.length > 3) { L.shift(); try { localStorage.setItem("rb-replays", JSON.stringify(L)); break; } catch (e2) {} } }
}
function openReplays() {
  const L = loadReplays().slice().reverse();
  $("buysheet").innerHTML = '<div class="bs"><div class="olab">Saved on this device</div><h3 id="bsTitle">Hand replays</h3>' +
    (L.length ? '<div class="milist">' + L.map(h => { const f = h.frames[h.frames.length - 1], w = (f.w || [])[0], wn = w && f.s[w.s] ? h.names[f.s[w.s].p] : "";
      return '<button class="mi" data-replay="' + esc(h.table + ":" + h.no) + '"><b>▶ Hand #' + h.no + " · " + esc(h.name) + "</b><span>" + (wn ? esc(wn) + " won " + fmt(w.amt) + (w.hand ? " · " + esc(w.hand) : "") : "Unfinished hand") + "</span></button>"; }).join("") + "</div>"
      : '<p class="sub">Play a hand and it will show up here to watch again.</p>') +
    '<div class="bs-row"><button class="big raise" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet();
}
function openReplay(key) {
  const h = loadReplays().find(x => x.table + ":" + x.no === key); if (!h) return flash("That replay is no longer saved.");
  clearInterval(ctx.rpTimer); ctx.rp = {h, i: 0, play: true};
  $("buysheet").innerHTML = '<div class="bs replay"><div class="olab">' + esc(h.name) + " · blinds " + fmt(h.bb / 2) + "/" + fmt(h.bb) + '</div><h3 id="bsTitle">Hand #' + h.no + ' replay</h3><div id="rpView"></div>' +
    '<div class="rp-ctl"><button class="mini" data-rp="first" aria-label="Back to the start">⏮</button><button class="mini" data-rp="prev" aria-label="Step back">◀</button>' +
    '<button class="mini gold" data-rp="play" id="rpPlay">Pause</button><button class="mini" data-rp="next" aria-label="Step forward">▶</button><button class="mini" data-rp="last" aria-label="Jump to the end">⏭</button></div>' +
    '<div class="bs-row"><button class="big" data-rp="list">All replays</button><button class="big raise" data-lucky-close>Close</button></div></div>';
  ctx.buyFor = null; showSheet(); drawReplay();
  ctx.rpTimer = setInterval(() => { const r = ctx.rp; if (!r || !$("rpView") || $("buysheet").hidden) { clearInterval(ctx.rpTimer); ctx.rp = null; return; } if (!r.play) return;
    if (r.i < r.h.frames.length - 1) { r.i++; drawReplay(); } else { r.play = false; drawReplay(); } }, 1100);
}
const PH_NAME = {preflop: "Pre-flop", flop: "Flop", turn: "Turn", river: "River", showdown: "Showdown"};
function drawReplay() {
  const r = ctx.rp, v = $("rpView"); if (!r || !v) return;
  const h = r.h, f = h.frames[r.i], wins = new Map((f.w || []).map(w => [w.s, w]));
  const board = [0, 1, 2, 3, 4].map(k => f.b[k] != null ? cardHTML(f.b[k], "") : '<div class="slot"></div>').join("");
  v.innerHTML = '<div class="rp-top"><span class="rp-ph">' + (PH_NAME[f.ph] || f.ph) + '</span><span class="rp-pot">Pot <b>' + fmt(f.pot) + "</b></span></div>" +
    '<div class="rp-board">' + board + "</div>" +
    '<div class="rp-act" aria-live="polite">' + (f.w ? f.w.map(w => { const nm = h.names[(f.s[w.s] || {}).p] || "?"; return esc(nm) + (nm === "You" ? " win " : " wins ") + fmt(w.amt); }).map((t, k) => t + (f.w[k].hand ? " with " + esc(f.w[k].hand) : "")).join(" · ") : esc(f.act || "Cards are dealt")) + "</div>" +
    '<ul class="rp-seats">' + f.s.map((z, i) => !z ? "" : '<li class="' + (z.f ? "fold" : "") + (i === f.to ? " to" : "") + (wins.has(i) ? " win" : "") + '">' +
      '<span class="rp-nm">' + (i === f.d ? '<i class="rp-d">D</i>' : "") + esc(h.names[z.p] || "?") + "</span>" +
      '<span class="rp-cards">' + (z.c ? z.c.map(c => cardHTML(c, "")).join("") : z.f ? "" : cardHTML(null, "") + cardHTML(null, "")) + "</span>" +
      '<span class="rp-st">' + fmt(z.st) + (z.bt ? '<em>bet ' + fmt(z.bt) + "</em>" : z.f ? "<em>folded</em>" : z.a ? "<em>all-in</em>" : "") + "</span></li>").join("") + "</ul>" +
    '<div class="rp-bar"><i style="width:' + Math.round((r.i + 1) / h.frames.length * 100) + '%"></i></div><div class="rp-step">' + (r.i + 1) + " / " + h.frames.length + "</div>";
  const pb0 = $("rpPlay"); if (pb0) pb0.textContent = r.play ? "Pause" : r.i >= h.frames.length - 1 ? "Replay" : "Play";
}
function replayCmd(c) {
  const r = ctx.rp; if (!r) return; const n = r.h.frames.length;
  if (c === "list") { clearInterval(ctx.rpTimer); ctx.rp = null; return openReplays(); }
  if (c === "play") { if (!r.play && r.i >= n - 1) r.i = 0; r.play = !r.play; }
  else { r.play = false; r.i = c === "first" ? 0 : c === "last" ? n - 1 : c === "prev" ? Math.max(0, r.i - 1) : Math.min(n - 1, r.i + 1); }
  drawReplay();
}

function noteTransitions(T, pos) {
  try { recordFrame(T); } catch (e) {}
  const now = Date.now(), me = mySeat();
  const newHand = T.handNo !== anim.hand;
  if (newHand && anim.hand !== -1 && me >= 0 && T.seats[me].inHand && BETTING.includes(T.phase)) track({play: 1}, 1, st => { st.hands++; });
  if (me >= 0 && T.board.length >= 3 && anim.flopSeen !== T.id + T.handNo && T.seats[me].inHand && !T.seats[me].folded) { anim.flopSeen = T.id + T.handNo; track({flop: 1}, 0); }
  // tournaments: announce knockouts, the bubble and heads-up play
  if (T.tourney && Date.now() > T.tourney.start) {
    const t = T.tourney, key = t.start; if (anim.tKey !== key) { anim.tKey = key; anim.tOut = t.out.length; anim.tFlags = {}; }
    if (t.out.length > anim.tOut) { for (const o of t.out.slice(anim.tOut)) if (o.pid !== ctx.me) { const pz = prizeOf(t, o.pid); flash(nameOf(o.pid) + " finished " + ORD[o.place] + (pz ? " and won " + fmt(pz) : "") + "."); } anim.tOut = t.out.length; }
    const left = T.seats.filter(Boolean).length, paid = (t.pays || [1]).length;
    if (!t.winner && left === 2 && (t.size || 3) > 2 && !anim.tFlags.hu) { anim.tFlags.hu = true; setTimeout(() => slam("HEADS UP!", "hand"), 600); }
    else if (!t.winner && left === paid + 1 && left > 2 && !anim.tFlags.bub) { anim.tFlags.bub = true; setTimeout(() => slam("BUBBLE!", "allin"), 600); }
  }
  // things tossed between players
  anim.throws = anim.throws || {};
  for (const [p, v] of Object.entries(T.throws || {})) {
    if (anim.throws[p] === v.at) continue; const fresh = anim.throws[p] !== undefined || anim.hand !== -1; anim.throws[p] = v.at;
    if (!fresh || now - v.at > 8000) continue;
    const a = T.seats.findIndex(z => z && z.pid === p), b = T.seats.findIndex(z => z && z.pid === v.to);
    if (a >= 0 && b >= 0 && pos[a] && pos[b]) throwFx(pos[a], pos[b], (ITEMS[v.k] || ITEMS[0])[0]);
  }
  // quick chat bubbles (timed from when this view first saw them)
  for (const [p, v] of Object.entries(T.says || {})) { const seen = anim.says[p]; if (!seen || seen.at !== v.at) { anim.says[p] = {at: v.at, k: v.k, seenAt: seen || anim.hand !== -1 ? now : 0}; if (isEmo(v.k) && anim.says[p].seenAt && now - v.at < 4000) sfx.chip(); } }
  if (newHand) {
    anim.hand = T.handNo; anim.boardAt = []; anim.shownAt = {}; anim.bets = [];
    if (BETTING.includes(T.phase)) {
      anim.dealAt = now;
      // a quick riffle, then the cards slide out (not every card, so the deal stays crisp)
      const n = T.seats.filter(s => s && s.inHand).length; sfx.shuffle(); for (let k = 0; k < Math.min(n * 2, 8); k++) sfx.card(0.35 + k * 0.11);
    }
    ctx.pre = null;
  }
  // board cards
  for (let j = 0; j < T.board.length; j++) if (!anim.boardAt[j]) {
    const first = T.board.findIndex((_, x) => !anim.boardAt[x]);
    anim.boardAt[j] = now + (j - first) * (j >= 3 ? 300 : 110) + 180; sfx.place((anim.boardAt[j] - now) / 1000);
  }
  // revealed hands
  T.seats.forEach((s, i) => { if (s && s.shown && !anim.shownAt[i]) anim.shownAt[i] = now; });
  // action bubbles + sounds from new log lines
  const logN = T.logN || T.log.length;
  if (anim.logN >= 0 && logN > anim.logN && !newHand) {
    const fresh = T.log.slice(-Math.min(logN - anim.logN, T.log.length));
    for (const l of fresh) {
      if (!l.p) continue; const b = bubbleOf(l.t); if (!b) continue;
      anim.bubbles[l.p] = {text: b[0], kind: b[1], at: now};
      if (b[1] === "fold") sfx.fold(); else if (b[1] === "check") sfx.check(); else if (b[1] === "raise" || b[1] === "allin") sfx.raise(); else sfx.chip();
      if (b[1] === "allin") slam("ALL IN!", "allin");
    }
  }
  anim.logN = logN;
  // bets swept into the pot at the end of a street
  const bets = T.seats.map(s => (s && s.inHand ? s.bet : 0));
  if (!newHand && anim.bets.some(b => b > 0) && bets.every(b => b === 0)) {
    const pp = potPoint(); let k = 0;
    anim.bets.forEach((b, i) => { if (b > 0 && anim.betPos[i]) fly(anim.betPos[i], pp, Math.min(4, 1 + Math.floor(b / 100)), (k++) * 60); });
    sfx.chips(0.15);
  }
  if (!newHand) bets.forEach((b, i) => { if (b > (anim.bets[i] || 0)) { anim.popAt[i] = now + 300; if (pos[i]) fly({x: pos[i].x, y: pos[i].y}, {x: pos[i].bx, y: pos[i].by}, Math.min(3, 1 + Math.floor(b / (T.bb * 4))), 0, true); } });
  // folded cards slide into the middle and vanish
  anim.foldSeen = anim.foldSeen || {};
  T.seats.forEach((z, i) => { const k = T.handNo + ":" + i; if (z && z.inHand && z.folded && !anim.foldSeen[k] && !newHand) { anim.foldSeen[k] = 1; if (pos[i]) foldFx(pos[i]); } });
  anim.bets = bets; anim.betPos = pos.map(p => p && {x: p.bx, y: p.by});
  // pot pushed to the winners
  if (T.result && T.phase === "showdown" && T.result.at !== anim.resultAt) {
    anim.resultAt = T.result.at;
    // remember this hand for the Last hand button
    { const mh = myHole(), wins = new Set(T.result.winners.map(w => w.s));
      ctx.lastHand = {no: T.handNo, table: T.id, board: T.board.slice(), mine: me >= 0 && mh ? mh.slice() : null, myFold: me >= 0 && T.seats[me].folded,
        winners: T.result.winners.map(w => ({pid: T.seats[w.s] && T.seats[w.s].pid, amt: w.amt, hand: w.hand, cards: T.seats[w.s] && T.seats[w.s].shown ? T.seats[w.s].shown.slice() : null})),
        others: T.seats.map((z, i) => z && z.shown && !wins.has(i) ? {pid: z.pid, cards: z.shown.slice(), hand: T.board.length === 5 ? handName(evalHand([...z.shown, ...T.board])) : ""} : null).filter(Boolean)}; }
    const pp = potPoint();
    T.result.winners.forEach((w, k) => { if (pos[w.s]) { fly(pp, {x: pos[w.s].x, y: pos[w.s].y}, 7, 500 + k * 200); setTimeout(() => sparks(pos[w.s], w.s === me ? 34 : 20), 900 + k * 200); } });
    setTimeout(() => sfx.chips(), 550);
    if (T.result.winners.some(w => w.s === me)) setTimeout(() => sfx.win(), 650);
    // the big moments get a headline: monster hands, and big pots you win
    const top = T.result.winners.reduce((a, w) => (w.amt > (a ? a.amt : -1) ? w : a), null), hn = top && top.hand || "";
    const head = /Royal flush/.test(hn) ? "ROYAL FLUSH!" : /straight flush/i.test(hn) ? "STRAIGHT FLUSH!" : /^Four /.test(hn) ? "FOUR OF A KIND!" :
      / full of /.test(hn) ? "FULL HOUSE!" : /flush/i.test(hn) ? "FLUSH!" : /straight/i.test(hn) ? "STRAIGHT!" : "";
    const mine = T.result.winners.find(w => w.s === me);
    if (head) setTimeout(() => slam(head, "hand"), 700);
    else if (mine && mine.amt >= 30 * T.bb) setTimeout(() => slam("BIG WIN!", "win"), 700);
    if (mine && (head || mine.amt >= 30 * T.bb)) setTimeout(() => shake(), 760);
    if (me >= 0 && T.seats[me].inHand) {
      const mw = T.result.winners.find(w => w.s === me), shown = !!T.seats[me].shown, ev = {};
      if (shown) ev.river = 1;
      if (mw) { ev.win = 1; if (mw.amt >= 20 * T.bb) ev.big = 1; if (mw.hand && !/^Pair of|\bhigh$/.test(mw.hand)) ev.strong = 1; if (shown && T.seats[me].allIn) ev.allin = 1; }
      const sh = T.seats[me].shown, sc = sh && T.board.length === 5 ? evalHand([...sh, ...T.board]) : 0;
      track(ev, mw ? 3 : 0, st => {
        if (mw) { st.wins++; st.biggest = Math.max(st.biggest, mw.amt); if (ev.allin) st.allin++; }
        if (sc > st.best) { st.best = sc; st.bestName = handName(sc); }
        if (sc && handName(sc) === "Royal flush") st.royal++;
      });
    }
  }
  // my turn
  const turnKey = T.handNo + ":" + T.phase + ":" + T.curBet + ":" + T.toAct;
  if (me >= 0 && T.toAct === me && BETTING.includes(T.phase) && turnKey !== anim.myTurnKey) {
    anim.myTurnKey = turnKey;
    if (!runPreAction(T, me)) { sfx.turn(); if (loadOpts().buzz && navigator.vibrate) { try { navigator.vibrate([90, 60, 90]); } catch (e) {} } }
  }
}
function prePrune(T) { if (ctx.pre === "call" && T.curBet !== ctx.preBet) ctx.pre = null; if (ctx.pre === "check" && T.seats[mySeat()] && T.curBet > T.seats[mySeat()].bet) ctx.pre = null; }
function runPreAction(T, me) {
  if (!ctx.pre || ctx.preHand !== T.handNo) { ctx.pre = null; return false; }
  const s = T.seats[me], toCall = T.curBet - s.bet, pre = ctx.pre;
  let kind = null;
  if (pre === "checkfold") kind = toCall > 0 ? "fold" : "check";
  else if (pre === "fold") kind = "fold";
  else if (pre === "check") kind = toCall > 0 ? null : "check";                       // someone bet: you decide
  else if (pre === "call") kind = T.curBet === ctx.preBet ? (toCall > 0 ? "call" : "check") : null;  // the bet changed: you decide
  else if (pre === "callany") kind = toCall > 0 ? "call" : "check";
  ctx.pre = null;
  if (!kind) return false;
  setTimeout(() => doAct(kind), 350);
  return true;
}

/* ---------- character pictures ---------- */
const PIC_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
// every seat a bot ever takes shares one picture: key bots by name, people by id
const avId = pid => String(pid).startsWith("bot:") ? "bot:" + String(pid).split(":")[1] : String(pid);
function avKey(pid) { let h = 2166136261; for (const ch of avId(pid)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return "a" + (h >>> 0).toString(36); }
/* illustrated characters: everyone without an uploaded picture gets one, drawn from their id */
function rng(seed) {
  let h = 2166136261; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h = (h + 0x6D2B79F5) | 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function characterSVG(seed) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)];
  const skin = pick(["#f3cfb3", "#e8b48f", "#d39a6a", "#b07444", "#8a5534", "#5f3a24"]);
  const hair = pick(["#1f1611", "#3b2416", "#6b3e1f", "#a8672f", "#d8b06a", "#9c9c9c", "#e6e1d6", "#7a2a1f"]);
  const hue = Math.floor(r() * 360);
  const shirt = pick(["#efe7d6", "#2b2f3a", "#6b1f2a", "#1f4d42", "#3a2a1a", "#c9a24a"]);
  const vest = r() < 0.5 ? pick(["#3b2a1a", "#1b1b1b", "#5a1820", "#22324a", "#2e4a2a"]) : null;
  const hat = pick(["none", "none", "bowler", "top", "visor", "cap", "cowboy"]);
  const style = pick(["short", "side", "long", "bald", "curly"]);
  const glasses = r() < 0.25, stache = r() < 0.35, beard = r() < 0.2, tie = pick(["bow", "none", "tie"]);
  const smile = (37.2 + r() * 1.6).toFixed(1);
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g" cx="50%" cy="32%" r="75%"><stop offset="0" stop-color="hsl(' + hue + ' 40% 46%)"/><stop offset="1" stop-color="hsl(' + hue + ' 45% 18%)"/></radialGradient></defs><rect width="64" height="64" fill="url(#g)"/>';
  s += '<path d="M5 64C7 50 20 45 32 45S57 50 59 64Z" fill="' + (vest || shirt) + '"/>';
  s += vest ? '<path d="M27 45 32 58 37 45Z" fill="' + shirt + '"/>' : '<path d="M26 45 32 52 38 45Z" fill="#0000002a"/>';
  if (tie === "bow") s += '<path d="M27 47 32 49.5 37 47 37 52 32 49.5 27 52Z" fill="#8a1d26"/>';
  else if (tie === "tie") s += '<path d="M31 47h2l1 10-2 3-2-3Z" fill="#8a1d26"/>';
  s += '<rect x="27" y="35" width="10" height="11" rx="3" fill="' + skin + '"/><rect x="27" y="35" width="10" height="5" fill="#00000026"/>';
  if (style === "long") s += '<path d="M18 26C18 44 22 46 24 46H40C42 46 46 44 46 26Z" fill="' + hair + '"/>';
  s += '<circle cx="20.5" cy="29" r="3" fill="' + skin + '"/><circle cx="43.5" cy="29" r="3" fill="' + skin + '"/><ellipse cx="32" cy="27" rx="11.5" ry="13.5" fill="' + skin + '"/>';
  s += '<ellipse cx="32" cy="34" rx="9" ry="6" fill="#00000010"/>';
  if (hat === "none") {
    if (style === "short") s += '<path d="M20.5 25C20 13 44 13 43.5 25 41 19 34 17.5 26 19.5 24 21 22 23 20.5 25Z" fill="' + hair + '"/>';
    else if (style === "side") s += '<path d="M20.5 26C19 12 45 12 43.5 24 38 18 30 22 24 19 23 22 22 24 20.5 26Z" fill="' + hair + '"/>';
    else if (style === "long") s += '<path d="M20 28C18 11 46 11 44 28 42 18 35 16 32 17 27 17 22 20 20 28Z" fill="' + hair + '"/>';
    else if (style === "curly") s += [[22, 19], [26, 15.5], [31, 14], [36, 15], [41, 18], [43.5, 23], [20.5, 24]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="4.2" fill="' + hair + '"/>').join("");
    else s += '<path d="M20.5 28C20 24 21 22 22 21V27ZM43.5 28C44 24 43 22 42 21V27Z" fill="' + hair + '"/>';
  } else s += '<path d="M20.5 21H23.5V29L20.5 28ZM43.5 21H40.5V29L43.5 28Z" fill="' + hair + '"/>';
  s += '<path d="M24.5 23.5 29 23M35 23 39.5 23.5" stroke="' + hair + '" stroke-width="1.5" stroke-linecap="round"/>';
  s += '<circle cx="27" cy="27.5" r="1.6" fill="#1d1612"/><circle cx="37" cy="27.5" r="1.6" fill="#1d1612"/><circle cx="27.5" cy="27" r=".5" fill="#fff"/><circle cx="37.5" cy="27" r=".5" fill="#fff"/>';
  s += '<path d="M32 28 30.5 32.5 32.5 32.8" stroke="#00000044" stroke-width="1" fill="none" stroke-linecap="round"/>';
  s += '<circle cx="24.5" cy="32" r="2.2" fill="#e0606026"/><circle cx="39.5" cy="32" r="2.2" fill="#e0606026"/>';
  if (beard) s += '<path d="M21 30C21 42 27 41.5 32 41.5S43 42 43 30C41 37 37 38 32 38S23 37 21 30Z" fill="' + hair + '"/>';
  s += '<path d="M28.5 35.5Q32 ' + smile + ' 35.5 35.5" stroke="#6b2d22" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
  if (stache) s += '<path d="M26.5 34.2Q29 32 32 33.4 35 32 37.5 34.2 35 35 32 34.4 29 35 26.5 34.2Z" fill="' + hair + '"/>';
  if (glasses) s += '<g fill="#ffffff22" stroke="#1d1612" stroke-width="1.1"><circle cx="27" cy="27.5" r="3.6"/><circle cx="37" cy="27.5" r="3.6"/><path d="M30.6 27.5H33.4" fill="none"/></g>';
  if (hat === "bowler") s += '<ellipse cx="32" cy="17" rx="16" ry="3.2" fill="#161210"/><path d="M21 17C21 4 43 4 43 17Z" fill="#241c18"/><rect x="21" y="13.5" width="22" height="2.6" fill="#6b1f2a"/><path d="M25 8C27 6 30 5.5 32 5.5" stroke="#ffffff22" stroke-width="1.2" fill="none"/>';
  else if (hat === "top") s += '<ellipse cx="32" cy="16.5" rx="15" ry="3" fill="#121010"/><rect x="23" y="1" width="18" height="16" rx="1.5" fill="#1c1715"/><rect x="23" y="12" width="18" height="3" fill="#c9a24a"/><rect x="25" y="2" width="2" height="9" fill="#ffffff14"/>';
  else if (hat === "visor") s += '<path d="M19 20.5Q32 15 45 20.5V22Q32 17.5 19 22Z" fill="#14321f"/><path d="M18 21Q32 14.5 46 21L42 26Q32 21.5 22 26Z" fill="#2f9a5a" fill-opacity=".82"/><path d="M22 23Q32 19.5 42 23" stroke="#ffffff33" stroke-width=".8" fill="none"/>';
  else if (hat === "cap") s += '<path d="M20 20C20 8 44 8 44 20Z" fill="#5b4a3a"/><path d="M20 20Q36 17 50 21.5 36 23.5 20 21.5Z" fill="#4a3b2e"/><circle cx="32" cy="9.5" r="1.3" fill="#3a2e24"/><path d="M24 12C27 10 30 9.5 33 9.5" stroke="#ffffff1a" stroke-width="1.2" fill="none"/>';
  else if (hat === "cowboy") s += '<path d="M8 19Q32 25 56 19 50 23.5 32 24 14 23.5 8 19Z" fill="#7a5230"/><path d="M21 20C20 8 27 6 32 9 37 6 44 8 43 20Q32 22 21 20Z" fill="#8a5d36"/><path d="M21 17.5Q32 19.5 43 17.5V19.5Q32 21.5 21 19.5Z" fill="#3a2414"/>';
  return s + "</svg>";
}
const charCss = {};
let charDirty = false;
function ensureChar(pid) {
  if (!pid) return; const id = avId(pid); if (id in charCss) return;
  const bot = id.startsWith("bot:") ? id.slice(4) : null;
  // bots wear their own portrait; people without an upload get one of the painted defaults, always the same one
  const pic = bot ? BOT_PICS[bot] : DEFAULT_PICS[parseInt(avKey(id).slice(1), 36) % DEFAULT_PICS.length];
  charCss[id] = pic ? 'url("' + pic + '")' : 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(characterSVG(bot ? "bot-" + bot : id)) + '")';
  charDirty = true;
}
function applyAvatars() {
  // pictures live in one stylesheet so re-rendering the table never re-sends image data; uploads come last and win
  let css = "";
  for (const [pid, url] of Object.entries(charCss)) css += '.av[data-av="' + avKey(pid) + '"]{background-image:' + url + "}\n";
  for (const [pid, img] of Object.entries(ctx.avatars)) if (PIC_RE.test(img)) css += '.av[data-av="' + avKey(pid) + '"]{background-image:url(' + img + ")}\n";
  $("avcss").textContent = css; charDirty = false;
}
function loadImage(file) {
  return new Promise((ok, bad) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(url); ok(im); }; im.onerror = () => { URL.revokeObjectURL(url); bad(); }; im.src = url; });
}
async function pictureFromFile(file) {
  const im = await loadImage(file);
  const side = Math.min(im.naturalWidth, im.naturalHeight); if (!side) throw new Error("empty");
  const cv = document.createElement("canvas"); cv.width = cv.height = 192;
  const g = cv.getContext("2d");
  g.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2.6, side, side, 0, 0, 192, 192);
  let q = 0.85, out = cv.toDataURL("image/jpeg", q);
  while (out.length > 60000 && q > 0.4) { q -= 0.12; out = cv.toDataURL("image/jpeg", q); }
  return out;
}
async function savePicture(img) {
  const me = ctx.me; if (!me) return;
  if (img) ctx.avatars[me] = img; else delete ctx.avatars[me];
  applyAvatars(); ctx.dockKey = ""; render();
  if (ctx.local) { try { img ? localStorage.setItem("rb-avatar", img) : localStorage.removeItem("rb-avatar"); } catch (e) {} return; }
  try { const ref = ctx.db.doc("avatars/" + me); img ? await ref.set({img, at: Date.now()}) : await ref.delete(); }
  catch (e) { flash(e && e.code === "quota_exceeded" ? "The table's picture storage is full, so your picture couldn't be saved." : "Your picture couldn't be saved. Check your connection and try again."); }
}
$("avfile").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  if (!/^image\//.test(f.type)) return flash("That file isn't an image. Choose a JPG, PNG or WebP picture.");
  try { await savePicture(await pictureFromFile(f)); flash("Picture updated. Everyone at the table sees it now."); }
  catch (err) { flash("That picture couldn't be opened. Try a JPG or PNG file."); }
});
const canPicture = () => !!ctx.me && (ctx.local || ctx.canWrite);
const picTools = () => !canPicture() ? "" : '<button class="mini" data-cmd="pic">' + (ctx.avatars[ctx.me] ? "Change picture" : "Add picture") + "</button>" +
  (ctx.avatars[ctx.me] ? '<button class="mini" data-cmd="nopic" aria-label="Remove your picture">Remove</button>' : "");

/* ---------- render ---------- */
function render() {
  wantNames(); if (MUS.view !== ctx.view) { MUS.view = ctx.view; syncMusic(); }
  if (ctx.view === "lobby") return renderLobby();
  const T = ctx.T, cfg = CFG[ctx.tableId] || TABLES[1];
  const tbl0 = $("table");
  const myFelt = lookUsed(ctx.bank, "felt"), myBack = lookUsed(ctx.bank, "back"), lookKey = cfg.id + "|" + myFelt.id + "|" + myBack.id;
  if (tbl0.dataset.t !== lookKey) {
    tbl0.dataset.t = lookKey;
    const fc = myFelt.c || cfg.felt;
    tbl0.style.setProperty("--felt", fc[0]); tbl0.style.setProperty("--felt-hi", fc[1]); tbl0.style.setProperty("--felt-lo", fc[2]);
    tbl0.querySelector(".mark").textContent = cfg.name.toUpperCase();
    // each table deals from its own painted deck, unless you picked a card back
    const back = myBack.id === "table" ? BACK_PICS[{main: "main", natchez: "natchez", memphis: "memphis", orleans: "orleans", spin: "spin", sng: "memphis", express: "main", bayou: "natchez"}[cfg.id]] || BACK_PICS.main : backPic(myBack.id);
    if (back) tbl0.style.setProperty("--card-back", 'url("' + back + '")'); else tbl0.style.removeProperty("--card-back");
  }
  const meta = $("meta");
  const hostTxt = ctx.local ? "Practice table" : !T || !T.hostId ? "Finding a dealer…" : T.hostId === ctx.me && ctx.isHost ? "You're dealing" : "Dealer: " + esc(nameOf(T.hostId));
  const players = T ? T.seats.filter(Boolean).length : 0;
  let metaH;
  if (T && T.tourney) { const ti = tInfo(T); metaH = '<span><b>' + esc(cfg.name) + '</b></span><span>Prize <b>' + (T.tourney.kind === "sng" ? T.tourney.pays.map(fmt).join(" / ") : Date.now() < T.tourney.start - 900 ? "spinning…" : fmt(T.tourney.prize) + " (×" + T.tourney.mult + ")") + "</b></span>" +
    '<span>Blinds <b>' + fmt(T.sb) + "/" + fmt(T.bb) + '</b> → ' + fmt(ti.next[0]) + "/" + fmt(ti.next[1]) + ' in <b data-lvl>–</b></span><span>Left <b>' + ti.left + "/" + (T.tourney.size || 3) + "</b></span>" + (ti.rank ? "<span>Rank <b>" + ti.rank + "</b></span>" : "") + "<span>Avg <b>" + fmt(ti.avg) + "</b></span>"; }
  else metaH = '<span><span class="dot ' + (T && T.hostId ? "on" : "") + '"></span>' + hostTxt + "</span><span><b>" + esc(cfg.name) + "</b>" + (cfg.beginner ? ' <span class="begtag">Beginner</span>' : "") + "</span><span>Blinds <b>" + fmt(cfg.sb) + "/" + fmt(cfg.bb) + "</b></span>" + (T && T.turn && T.turn < TURN_MS ? '<span><b>Fast</b> · ' + T.turn / 1000 + "s</span>" : "") + (cfg.priv ? '<span class="invite">Code <b class="codechip">' + cfg.code + '</b><button class="mini" data-invite="' + cfg.code + '">Invite</button></span>' : "") +
    (T && T.handNo ? "<span>Hand <b>#" + T.handNo + "</b></span>" : "") + "<span>Seated <b>" + players + "/" + (T && T.max || N) + "</b></span>";
  if (meta.dataset.h !== metaH) { meta.innerHTML = metaH; meta.dataset.h = metaH; }
  if (!T) {
    // nobody has dealt at this table yet: show the open seats so someone can sit and start it
    ctx.T = null;
    $("potrow").innerHTML = ""; $("board").innerHTML = '<div class="slot"></div>'.repeat(5);
    $("msg").textContent = ctx.isHost ? "Setting up the table…" : "Waiting for a dealer to open this table…";
    $("seats").innerHTML = ""; $("seats").dataset.n = ""; $("log").innerHTML = "<li>No hands played yet.</li>"; renderDock(); return;
  }
  const me = mySeat(), base = me >= 0 ? me : 0, hole = myHole();
  const winners = new Map((T.result ? T.result.winners : []).map(w => [w.s, w]));
  const canSit = !T.tourney && ctx.canWrite && me < 0 && (ctx.local || !!ctx.keys) && !!ctx.bank;
  const canBot = !T.tourney && (ctx.local || (ctx.canWrite && (me >= 0 || ctx.isHost)));
  const tbl = $("table"), W = tbl.clientWidth || 800, H = tbl.clientHeight || 430;
  const rx = Math.min(46, 50 - ((W < 720 ? 50 : 78) + 2) / W * 100), tall = H > W * 0.8;
  $("table").classList.toggle("crowd", (W < 720 || tall) && T.seats.filter(Boolean).length >= 6);
  const pos = [];
  for (let i = 0; i < N; i++) {
    // a 5-seat table spreads its five players evenly around the same rail
    const k = T.max === 5 && SEAT5.includes(i) && SEAT5.includes(base) ? SEAT5[(SEAT5.indexOf(i) - SEAT5.indexOf(base) + 5) % 5] : (i - base + N) % N;
    // nine fixed spots around the rail, like the big poker apps; you're always bottom centre
    if (N === 9) { const [x, y] = (tall ? SEATS_PHONE : SEATS_WIDE)[k], ang = Math.atan2(y - 50, x - 50);
      pos[i] = {x, y, bx: 50 + (x - 50) * (tall ? 0.5 : 0.66), by: 50 + (y - 50) * (tall ? 0.7 : 0.56), ang}; continue; }
    const ang = (90 + k * 360 / N) * Math.PI / 180, cx = Math.cos(ang), cy = Math.sin(ang);
    pos[i] = {x: 50 + rx * cx, y: 50 + 45 * cy + (W < 720 && Math.abs(cx) > 0.9 ? 14 : 0), bx: 50 + rx * 0.64 * cx, by: 50 + 28 * cy, ang};
  }
  noteTransitions(T, pos);

  // winning cards to highlight
  const best = new Set();
  if (T.phase === "showdown" && T.result) for (const w of T.result.winners) { const s = T.seats[w.s]; if (s && s.shown && T.board.length === 5) bestFive([...s.shown, ...T.board]).forEach(c => best.add(c)); }
  const showBest = best.size > 0;

  let html = ""; const marks = [];
  for (let i = 0; i < N; i++) {
    marks[i] = html.length;
    const {x, y, bx, by, ang} = pos[i], s = T.seats[i];
    if (!s) {
      if (T.tourney || !seatOk(T, i)) continue;
      if (canSit || canBot) {
        html += '<div class="seat empty" style="left:' + x + "%;top:" + y + '%"><div class="pod">' +
          (canSit ? '<button class="mini gold" data-sit="' + i + '"' + (ctx.buySeat === i ? ' aria-pressed="true"' : "") + ">Sit here</button>" : "") +
          (canBot ? '<button class="mini" data-bot="' + i + '" aria-label="Add a bot to seat ' + (i + 1) + '">+ Bot</button>' : "") + "</div></div>";
      } else html += '<div class="seat empty" style="left:' + x + "%;top:" + y + '%"><div class="pod"><span>Open</span></div></div>';
      continue;
    }
    const isMe = i === me, turn = T.toAct === i && BETTING.includes(T.phase), w = winners.get(i);
    const fx = ((50 - x) / 100 * W).toFixed(0) + "px", fy = ((46 - y) / 100 * H).toFixed(0) + "px";
    let cards = "";
    if (s.inHand && T.phase !== "waiting") {
      const order = (i - T.button + N) % N;
      const dealSt = k => { const st = animStyle(anim.dealAt, (k * T.seats.filter(o => o && o.inHand).length + order) * 0.07, 0.45); return st; };
      const cls = (c, k, extra) => { const st = dealSt(k); return {c: (st ? "deal " : "") + (extra || "") + (showBest && c != null ? (best.has(c) ? " best" : "") : ""), st}; };
      if (s.shown) {
        const fl = animStyle(anim.shownAt[i] || 0, 0, 0.45);
        cards = s.shown.map((c, k) => cardHTML(c, (fl && !isMe ? "flip" : "") + (showBest && best.has(c) ? " best" : "") + (isMe && W >= 720 ? " artok" : ""), fl && !isMe ? fl : "")).join("");
      } else if (isMe && hole) cards = hole.map((c, k) => { const o = cls(c, k); return cardHTML(c, o.c + (W >= 720 ? " artok" : ""), o.st); }).join("");
      else if (!s.folded) cards = [0, 1].map(k => { const o = cls(null, k); return cardHTML(null, o.c, o.st); }).join("");
    }
    const state = s.allIn && s.inHand && !s.folded && BETTING.includes(T.phase) ? '<div class="state allin">All-in</div>' :
      s.waitBB && !s.inHand ? '<div class="state wait">' + (s.postNow ? "Plays next hand" : "Waits for BB") + "</div>" :
      s.sitOut ? '<div class="state">Sitting out</div>' : s.stack === 0 && !s.inHand ? '<div class="state">Busted</div>' : "";
    const bub = anim.bubbles[s.pid], bst = bub && animStyle(bub.at, 0, 1.7);
    const sy = anim.says[s.pid], emo = sy && isEmo(sy.k), syst = sy && sy.seenAt && animStyle(sy.seenAt, 0, emo ? 2.6 : 3.2);
    const eq = T.eq && T.eq[i] != null ? T.eq[i] : null, eqTop = eq != null && eq === Math.max(...Object.values(T.eq));
    const xp = s.bot ? null : s.pid === ctx.me ? ctx.bank && ctx.bank.xp : ctx.banks[s.pid] && ctx.banks[s.pid].xp;
    const lvl = s.bot ? 2 + Math.floor(rng(s.bot)() * 30) : xp != null ? levelOf(xp) : null;
    const nm = nameOf(s.pid);
    html += '<div class="seat' + (isMe ? " me" : "") + (turn ? " turn" : "") + (s.folded && s.inHand ? " folded" : "") + (!s.inHand && T.phase !== "waiting" ? " out" : "") + (w ? " win" : "") + (y < 20 ? " toprow" : "") +
      '" style="left:' + x + "%;top:" + y + "%;--fx:" + fx + ";--fy:" + fy + '">' +
      '<div class="hole">' + cards + "</div>" +
      '<div class="pod' + (s.bot ? "" : frameOf(s.pid)) + '" data-prof="' + esc(s.pid) + '" role="button" tabindex="0" title="See ' + esc(nm) + '\'s profile">' + blindTag(T, i) + (s.bot && canBot ? '<button class="kick" data-kick="' + i + '" aria-label="Remove ' + esc(s.bot) + '">×</button>' : "") +
      (ensureChar(s.pid), "") + '<div class="av pic' + (isMe && canPicture() ? " mine" : "") + '" data-av="' + avKey(s.pid) + '" style="--h:' + hueOf(s.pid) + '"' + (turn ? " data-timer" : "") +
        (isMe && canPicture() ? ' role="button" tabindex="0" title="Change your picture"' : "") + ">" + esc((nm[0] || "?").toUpperCase()) + "</div>" +
      '<div class="pinfo"><div class="who">' + esc(nm) + (s.bot ? '<span class="tag">BOT</span>' : "") + "</div>" +
      '<div class="stk">' + fmt(s.stack) + "</div>" + state + "</div>" + (lvl ? '<span class="lvl" title="Level ' + lvl + '">' + lvl + "</span>" : "") + "</div>" +
      (bst ? '<div class="bubble k-' + bub.kind + '" style="' + bst + '">' + esc(bub.text) + "</div>" : "") +
      (w ? '<div class="won">+' + fmt(w.amt) + "</div>" : "") +
      (isMe && hole && T.board.length >= 3 && s.inHand && !s.folded && (BETTING.includes(T.phase) || T.phase === "showdown") ? '<div class="hstr">' + esc(handName(evalHand([...hole, ...T.board]))) + "</div>" : "") +
      (eq != null ? '<div class="eq' + (eqTop ? " top" : "") + '" title="Chance to win from here">' + eq + "%</div>" : "") +
      (syst ? emo ? '<div class="emo" style="' + syst + '" aria-label="reacts ' + EMOJIS[sy.k - EMO] + '">' + EMOJIS[sy.k - EMO] + "</div>" : '<div class="say" style="' + syst + '">' + esc(PHRASES[sy.k] || "") + "</div>" : "") + "</div>";
    if (s.bet > 0) {
      const pst = anim.popAt[i] ? animStyle(anim.popAt[i], 0, 0.3) : null;
      html += '<div class="bet' + (pst ? " pop" : "") + '" style="left:' + bx + "%;top:" + by + "%" + (pst ? ";--pd:" + pst.split(":")[1] : "") + '">' + chipsHTML(s.bet) + "<span>" + fmt(s.bet) + "</span></div>";
    }
    if (T.button === i && T.phase !== "waiting") {
      // phones: keep the puck beside its seat so it never sits on the board
      const tx = -Math.sin(ang), ty = Math.cos(ang);
      const pull = tall && W >= 720 ? 0.42 : 0.4;   // in from the seat, toward the middle of the table
      let dx = tall ? x + (50 - x) * pull + tx * 9 : 50 + rx * 0.74 * Math.cos(ang - 0.36);
      let dy = tall ? y + (50 - y) * pull + ty * 5 : 50 + 33 * Math.sin(ang - 0.36);
      if (T.seats[i] && T.seats[i].pid === ctx.me) { dx = x + (tall ? 25 : 14); dy = y - (tall ? 6 : 10); }   // beside your seat, not under your cards
      html += '<div class="dealer" style="left:' + dx + "%;top:" + dy + '%" title="Dealer button">D</div>';
    }
  }
  // update only the seats whose look changed: rebuilding all nine on every bet or bubble made phones stutter
  { const box = $("seats"); marks.push(html.length);
    if (box.children.length !== N || box.dataset.n !== String(N)) { box.innerHTML = '<div class="sw"></div>'.repeat(N); box.dataset.n = String(N); }
    for (let i = 0; i < N; i++) { const part = html.slice(marks[i], marks[i + 1]), w = box.children[i]; if (w.dataset.h !== part) { w.innerHTML = part; w.dataset.h = part; } } }
  keepClear(tbl);
  if (!ctx.tour && tourWanted()) setTimeout(maybeTour, 0);
  else if (ctx.tour && !ctx.local) setTimeout(tourYield, 0);
  if (charDirty) applyAvatars();
  const spot = $("spot"), ta = BETTING.includes(T.phase) && T.toAct >= 0 ? pos[T.toAct] : null;
  if (ta) { spot.style.left = ta.x + "%"; spot.style.top = (50 + (ta.y - 50) * 0.72) + "%"; spot.style.opacity = "1"; } else spot.style.opacity = "0";

  const pot = T.phase === "waiting" ? 0 : potOf(T) - T.seats.reduce((a, s) => a + (s && s.inHand ? s.bet : 0), 0);
  const showPot = pot > 0 && !(T.phase === "showdown" && T.result && since(T.result.at) > 0.6);
  // like Zynga, an all-in splits the pot: show the main pot and each side pot
  const pots = showPot ? potsOf(T) : [];
  $("potrow").innerHTML = !showPot ? "" : pots.length > 1 ? chipsHTML(pot) + pots.map((v, k) => '<span class="pot">' + (k ? "Side pot " + (pots.length > 2 ? k + " " : "") : "Main pot ") + fmt(v) + "</span>").join("") :
    chipsHTML(pot) + '<span class="pot">Pot ' + fmt(pot) + "</span>";
  let bh = "";
  for (let j = 0; j < 5; j++) {
    const c = T.board[j];
    if (c == null) { bh += '<div class="slot"></div>'; continue; }
    const at = anim.boardAt[j] || 0;
    if (at > Date.now()) { bh += '<div class="slot"></div>'; scheduleRender(at - Date.now() + 5); continue; }
    const st = animStyle(at, 0, 0.45);
    bh += cardHTML(c, (st ? "deal" : "") + (W >= 720 ? " lg" : "") + (showBest ? (best.has(c) ? " best" : " dim") : ""), st || "");
  }
  // between hands the board shows the paddlewheel crest instead of empty slots
  if (!T.board.length) bh = '<div class="waitart" aria-hidden="true"></div>';
  $("board").innerHTML = bh;

  const msg = $("msg"); let m = "", big = false;
  if (T.result && T.phase === "showdown") {
    big = true;
    const w0 = T.result.winners;
    m = w0.map(w => esc(nameOf(T.seats[w.s] ? T.seats[w.s].pid : "")) + " " + (T.seats[w.s] && T.seats[w.s].pid === ctx.me ? "win " : "wins ") + fmt(w.amt)).join(" · ") +
      (w0[0] && w0[0].hand ? "<small>" + esc(w0[0].hand) + "</small>" : "");
  } else if (T.phase === "waiting") {
    const el = eligible(T).length;
    m = el >= 2 ? "Shuffling up…" : T.seats.some(Boolean) ? "Waiting for one more player. Invite a friend or add a bot." : "The table is empty. Take a seat to start.";
  } else if (T.runout) {
    m = "<strong>All-in!</strong> Running out the board…";
  } else if (T.toAct >= 0) {
    m = T.toAct === me ? "<strong>Your move</strong>" : esc(nameOf(T.seats[T.toAct].pid)) + " is thinking…";
  }
  const key = (big ? "B" : "") + m;
  if (msg.dataset.k !== key) { msg.dataset.k = key; msg.className = "msg" + (big ? " big" : ""); msg.innerHTML = m; }

  // keep animations that run on timers moving
  const pendingBubble = Object.values(anim.bubbles).some(b => since(b.at) < 1.8) || Object.values(anim.says).some(b => b.seenAt && since(b.seenAt) < 3.3);
  if (pendingBubble || since(anim.dealAt) < 1.5) scheduleRender(400);
  if (T.result && T.phase === "showdown" && since(T.result.at) < 0.7) scheduleRender(650);
  if (T.tourney && Date.now() < T.tourney.start + 600) scheduleRender(300);
  renderDock(); renderLog(); updateTimers(); renderOverlay(T, me); autoChips();
}
function renderOverlay(T, me) {
  const ov = $("overlay"); if (!ov) return;
  queueMicrotask(() => document.body.classList.toggle("ovl", !ov.hidden));
  const t = T && T.tourney;
  if (!t) { ov.hidden = true; ov.dataset.k = ""; ov.classList.remove("victory"); return; }
  if (Date.now() < t.start) { if (t.kind === "sng") { if (ov.dataset.k !== "fill") showFill(t); } else if (ov.dataset.k !== "wheel") showWheel(t); return; }
  const out = t.out.find(o => o.pid === ctx.me);
  const done = t.winner || out;
  if (!done || (out && !t.winner && ctx.watchT === t.start)) { if ((ov.dataset.k === "wheel" || ov.dataset.k === "fill") && Date.now() > t.start + 400 || ov.dataset.k.startsWith("end")) { ov.hidden = true; ov.dataset.k = ""; } return; }
  const k = "end" + (t.winner || "") + (out ? out.place : "");
  if (ov.dataset.k === k) return; ov.dataset.k = k;
  const place = t.winner === ctx.me ? 1 : out ? out.place : 2, prize = prizeOf(t, ctx.me), won = prize > 0;
  ov.classList.toggle("victory", won);
  ov.innerHTML = '<div class="obox' + '"><div class="opic ' + (won ? "win" : "lose") + '" role="img" aria-label="' + (won ? "Tournament winner's trophy" : "A losing hand") + '"></div><div class="olab">' + (t.kind === "sng" ? "Sit &amp; Go · " + (t.size || 5) + " players" : "Riverboat Spin · ×" + t.mult) + "</div>" +
    '<div class="ohead">' + (won ? (place === 1 ? "You won " : (out && out.tied ? "Tied for " : "") + ORD[place] + " place · ") + fmt(prize) + "!" : "You finished " + ORD[place]) + "</div>" +
    '<div class="osub">' + (won ? "The prize is in your bank." : t.kind === "sng" ? "The top " + (t.pays || []).length + " players get paid. Better luck next time." : "Winner takes all. Better luck in the next spin.") + "</div>" +
    (t.winner ? standings(t) : "") +
    '<div class="orow"><button class="big raise" ' + againAttr(t) + '>Play again · ' + fmt(t.buyIn) + "</button>" + (!t.winner ? '<button class="mini" data-watch>Watch the rest</button>' : "") + '<button class="mini" data-endspin>Back to lobby</button></div></div>';
  ov.hidden = false;
}
// Spin & Win: a prize wheel spins before the first hand and lands on the multiplier, as in Zynga
const SPIN_WHEEL = [2, 3, 2, 4, 2, 3, 2, 6, 3, 2, 3, 8];
function standings(t) {
  const rows = [{pid: t.winner, place: 1}].concat(t.out.slice().sort((a, b) => a.place - b.place));
  return '<ol class="stand">' + rows.map(r => { const pz = prizeOf(t, r.pid); return '<li class="' + (r.pid === ctx.me ? "me" : "") + '"><span>' + ORD[r.place] + "</span><b>" + esc(r.pid === ctx.me ? "You" : nameOf(r.pid)) + "</b><em>" + (pz ? "+" + fmt(pz) : "") + "</em></li>"; }).join("") + "</ol>";
}
function showWheel(t) {
  const ov = $("overlay"); ov.dataset.k = "wheel"; ov.hidden = false;
  ov.innerHTML = '<div class="obox spinbox"><div class="olab">Spin &amp; Win · prize multiplier</div><div class="wwrap"><div class="wptr" aria-hidden="true"></div>' + wheelSVG(SPIN_WHEEL, v => "×" + v, "tspin") + '</div><div class="osub" id="wheelp">Buy-in ' + fmt(t.buyIn) + ' · spinning…</div></div>';
  const idx = SPIN_WHEEL.map((v, k) => v === t.mult ? k : -1).filter(k => k >= 0), k = idx[Math.floor(Math.random() * idx.length)] ?? 0;
  const a = 360 / SPIN_WHEEL.length, target = 360 * (REDUCED ? 1 : 5) + (360 - (k * a + a / 2)) + (Math.random() - 0.5) * a * 0.5;
  const dur = Math.max(1200, Math.min(2800, t.start - 900 - Date.now())), t0 = performance.now(); let last = -1;
  const frame = now => {
    const g = $("tspin"); if (!g || !ctx.T || ctx.T.tourney !== t) return;
    const p = Math.min(1, (now - t0) / dur), ang = target * (1 - Math.pow(1 - p, 4)); g.setAttribute("transform", "rotate(" + ang.toFixed(2) + " 110 110)");
    const seg = Math.floor((ang + a / 2) / a); if (seg !== last) { last = seg; sfx.tick(); }
    if (p < 1) return requestAnimationFrame(frame);
    ov.querySelector(".spinbox").classList.add("landed"); $("wheelp").innerHTML = "<b>×" + t.mult + "</b> · winner takes <b>" + fmt(t.prize) + "</b> chips";
    if (t.mult >= 4) { sfx.win(); setTimeout(() => slam("×" + t.mult + " PRIZE!", "hand"), 200); } else sfx.chips();
  };
  requestAnimationFrame(frame);
}
// Sit & Go: seats fill up before the cards come out
function showFill(t) {
  const ov = $("overlay"); ov.dataset.k = "fill"; ov.hidden = false;
  const ps = ctx.T.seats.filter(Boolean);
  ov.innerHTML = '<div class="obox fillbox"><div class="olab">Sit &amp; Go · ' + (t.size || 5) + ' players</div><div class="ohead" id="fillc">Finding players…</div><div class="fillrow">' +
    ps.map((s, k) => '<span class="fp" style="animation-delay:' + (k * 0.22).toFixed(2) + 's">' + avHTML(s.pid) + "<b>" + esc(s.pid === ctx.me ? "You" : nameOf(s.pid)) + "</b></span>").join("") + "</div>" +
    '<div class="osub">' + fmt(SNG_STACK) + " chips each · pays " + t.pays.map((v, k) => ORD[k + 1] + " " + fmt(v)).join(" · ") + "</div></div>";
  ps.forEach((_, k) => setTimeout(() => { const c = $("fillc"); if (c && ov.dataset.k === "fill") { c.textContent = "Finding players… " + (k + 1) + "/" + ps.length; sfx.chip(); } }, k * 220));
  setTimeout(() => { if (ctx.T && ctx.T.tourney === t) slam("SHUFFLE UP AND DEAL!", "hand"); }, Math.max(0, t.start - Date.now() - 300));
}
function startSpin(buy) { return startTourney("spin", buy); }
async function startTourney(kind, buy, size) {
  if (ctx.tStarting) return; ctx.tStarting = true;
  try { return await startTourney1(kind, buy, size); } finally { setTimeout(() => { ctx.tStarting = false; }, 600); }
}
async function startTourney1(kind, buy, size) {
  if (!ctx.bank || !ctx.me) return flash("Your bank isn't ready yet. Try again in a moment.");
  if (ctx.bank.balance < buy) return flash("You need " + fmt(buy) + " chips for this tournament. Get free chips at the cashier.");
  await finishHandFirst();
  const ok = await bankOp(b => { if (b.balance < buy) return false; b.balance -= buy; });
  if (!ok) return;
  detach();
  const r = Math.random(); let acc = 0, mult = 2; for (const [m, w] of SPIN_MULTS) { acc += w; if (r < acc) { mult = m; break; } }
  const sng = kind === "sng", T = newTable(CFG[kind]); T.autoBots = false; T.hostId = ctx.me;
  const n = sng && size === 9 ? 9 : 5, payP = n === 9 ? SNG9_PAYS : SNG_PAYS;
  const pool = buy * n, stack = sng ? SNG_STACK : SPIN_STACK, levelMs = sng ? SNG_LEVEL_MS : SPIN_LEVEL_MS;
  const pays = payP.map(f => Math.round(pool * f)); pays[0] += pool - pays.reduce((a, b) => a + b, 0);
  T.tourney = sng ? {kind, size: n, buyIn: buy, mult: 1, prize: pool, pays, start: Date.now() + 2600, levelMs, level: 0, out: [], winner: null, paid: false} :
    {kind, size: 3, buyIn: buy, mult, prize: buy * mult, pays: [buy * mult], start: Date.now() + 3600, levelMs, level: 0, out: [], winner: null, paid: false};
  T.seats[0] = freshSeat(ctx.me, {stack, pub: ctx.keys && ctx.keys.pub});
  for (const i of !sng ? [3, 6] : n === 9 ? [1, 2, 3, 4, 5, 6, 7, 8] : [2, 4, 5, 7]) { addBot(T, i); T.seats[i].stack = stack; }
  log(T, null, sng ? "Sit & Go: " + n + " players, " + fmt(stack) + " chips each, no rebuys. " + pays.map((v, k) => ORD[k + 1] + " wins " + fmt(v)).join(", ") + "." :
    "Riverboat Spin: three players, " + fmt(stack) + " chips each, blinds rise every " + levelMs / 60000 + " minutes.");
  ctx.tableId = kind; ctx.private = true; ctx.T = T; ctx.P = {handNo: 0, deck: [], ptr: 0, holes: {}}; ctx.isHost = true; ctx.forfeit = false;
  anim.hand = -1; anim.logN = -1; anim.resultAt = 0; anim.bubbles = {}; anim.says = {};
  tickTimer = setInterval(hostTick, 150);
  $("navTable").hidden = false; $("navTable").textContent = sng ? "Sit & Go" : "Spin";
  setView("table");
}
function endSpin() { detach(); $("navTable").hidden = true; setView("lobby"); }
let renderTimer = null;
function scheduleRender(ms) { if (renderTimer) return; renderTimer = setTimeout(() => { renderTimer = null; render(); }, ms); }

// the hand history only redraws while it is on screen, so it never slows the table
ctx.logVis = true;
if (window.IntersectionObserver) new IntersectionObserver(es => { ctx.logVis = es[0].isIntersecting; if (ctx.logVis && ctx.T && ctx.view === "table") { ctx.logKey = ""; renderLog(); } }).observe($("log"));
function renderLog() {
  if (!ctx.logVis) return;
  const T = ctx.T; const key = (T.logN || T.log.length) + ":" + (T.log[T.log.length - 1] || {}).t + ":" + Object.keys(ctx.names).length;
  if (key === ctx.logKey) return; ctx.logKey = key;
  const li = l => l.t.startsWith("#") ? '<li class="hd">' + esc(l.t.slice(1)) + "</li>" :
    "<li>" + (l.p ? "<b>" + esc(nameOf(l.p)) + "</b> " : "") + esc(l.p === ctx.me ? youText(l.t) : l.t) + "</li>";
  const el = $("log"), n = T.logN || T.log.length, base = T.id + ":" + Object.keys(ctx.names).length, add = n - (ctx.logN || 0);
  // usually only a line or two is new: add those instead of rebuilding the whole list
  if (ctx.logBase === base && add > 0 && add <= Math.min(10, T.log.length) && el.children.length) {
    el.insertAdjacentHTML("beforeend", T.log.slice(-add).map(li).join(""));
    while (el.children.length > 40) el.firstElementChild.remove();
  } else el.innerHTML = T.log.slice(-40).map(li).join("") || "<li>No hands played yet.</li>";
  ctx.logBase = base; ctx.logN = n;
  if (!ctx.logScroll) { ctx.logScroll = true; requestAnimationFrame(() => { ctx.logScroll = false; el.scrollTop = el.scrollHeight; }); }
}

// chance to win from here against everyone still in, by dealing the rest out a few hundred times
const oddsMemo = {k: "", v: 0};
function winChance(hole, board, opp) {
  const key = hole.join() + "|" + board.join() + "|" + opp; if (oddsMemo.k === key) return oddsMemo.v;
  const used = new Set([...hole, ...board]), deck = []; for (let c = 0; c < 52; c++) if (!used.has(c)) deck.push(c);
  const bl = 5 - board.length, need = bl + 2 * opp, n = opp > 3 ? 240 : 340; let win = 0;
  for (let it = 0; it < n; it++) {
    for (let j = 0; j < need; j++) { const r = j + Math.floor(Math.random() * (deck.length - j)); const x = deck[j]; deck[j] = deck[r]; deck[r] = x; }
    const b = board.concat(deck.slice(0, bl)), mine = evalHand(hole.concat(b));
    let lose = false, tie = 0;
    for (let o = 0; o < opp && !lose; o++) { const v = evalHand([deck[bl + 2 * o], deck[bl + 2 * o + 1], ...b]); if (v > mine) lose = true; else if (v === mine) tie++; }
    if (!lose) win += 1 / (tie + 1);
  }
  oddsMemo.k = key; oddsMemo.v = Math.round(win / n * 100); return oddsMemo.v;
}
// chips already in the middle (not counting this street's bets), split at each all-in player's level
function potsOf(T) {
  const set = T.seats.map(o => o && o.inHand ? Math.max(0, o.contrib - o.bet) : 0);
  const caps = [...new Set(T.seats.map((o, i) => o && o.inHand && !o.folded && o.allIn && set[i] > 0 ? set[i] : 0).filter(v => v > 0))].sort((a, b) => a - b);
  const out = []; let prev = 0;
  for (const lv of caps.concat([Infinity])) { const amt = set.reduce((a, c) => a + Math.min(c, lv) - Math.min(c, prev), 0); if (amt > 0) out.push(amt); prev = lv; }
  return out;
}
function renderDock(force) {
  const T = ctx.T, dock = $("dock"), me = mySeat();
  const s = me >= 0 && T ? T.seats[me] : null;
  const myTurn = !!(s && T.toAct === me && BETTING.includes(T.phase));
  const key = [ctx.lastHand && ctx.lastHand.no, s && s.waitBB, s && s.postNow, ctx.chatOpen, ctx.forfeit, s && s.tb, T && T.tourney && T.tourney.winner, ctx.tableId, ctx.buySeat, ctx.addOn, ctx.bank && ctx.bank.balance, !!T, me, s && s.stack, s && s.bet, s && s.sitOut, s && s.leaving, s && s.folded, T && T.handNo, T && T.phase, T && T.toAct, T && T.curBet, T && T.minRaise,
    T && T.board.length, ctx.pending, ctx.canWrite, !!ctx.keys, ctx.pre, (myHole() || []).join()].join("|");
  if (!force && key === ctx.dockKey) return; ctx.dockKey = key;
  dock.classList.toggle("yours", myTurn);
  if (!T) { dock.innerHTML = '<div class="dock-title">Opening ' + esc((CFG[ctx.tableId] || {}).name || "the table") + '…</div><div class="hint">The first person to open a table deals its cards. This takes a few seconds.</div>'; return; }
  const bal = ctx.bank ? ctx.bank.balance : 0;
  const buyPanel = (title, lo, hi, def, confirmAttr, cancelAttr, note) => {
    if (hi < lo) {
      const b0 = ctx.bank, free = refillOk(b0) ? '<button class="mini gold" data-refill>Take ' + fmt(REFILL.amt) + " free chips</button>" :
        dailyReady(b0) ? '<button class="mini gold" data-daily>Spin the daily wheel</button>' : b0 && !luckyLeft(b0) ? '<button class="mini gold" data-lucky>Spin the Lucky bonus</button>' : "";
      const wait = free ? "" : " Your next free refill is in " + hm(refillLeft(b0)) + ".";
      if (bal >= lo) return '<div class="dock-top"><div class="dock-title">' + title + '</div></div><div class="hint">Your stack is already at, or just under, this table\'s maximum, so there\'s no room to add more.</div><div class="dock-tools"><button class="mini" ' + cancelAttr + ">OK</button></div>";
      return '<div class="dock-top"><div class="dock-title">' + title + '</div></div><div class="hint">You need at least ' + fmt(lo) + " chips and your bank has " + fmt(bal) + "." + wait +
        '</div><div class="dock-tools">' + free + '<button class="mini' + (free ? "" : " gold") + '" data-shop>More free chips</button><button class="mini" ' + cancelAttr + ">Cancel</button></div>";
    }
    if (!(ctx.buyAmt >= lo && ctx.buyAmt <= hi)) ctx.buyAmt = Math.max(lo, Math.min(hi, def));
    return '<div class="dock-top"><div class="dock-title">' + title + " <small>Bank " + fmt(bal) + "</small></div></div>" +
      '<div class="buyin"><input type="range" id="ba" min="' + lo + '" max="' + hi + '" step="' + (T.bb >= 100 ? 100 : 10) + '" value="' + ctx.buyAmt + '" aria-label="Chips to bring">' +
      '<output id="bao">' + fmt(ctx.buyAmt) + '</output><button class="big raise" ' + confirmAttr + ">" + (confirmAttr.includes("addon") ? "Add chips" : "Sit down") + '</button><button class="mini" ' + cancelAttr + ">Cancel</button></div>" +
      '<div class="hint">' + note + "</div>";
  };
  if (!s && ctx.buySeat >= 0 && !T.seats[ctx.buySeat]) {
    dock.innerHTML = buyPanel("Buy in at seat " + (ctx.buySeat + 1), T.minBuy, Math.min(T.maxBuy, bal), loadOpts().max ? T.maxBuy : Math.round(T.maxBuy / 2), "data-buy", "data-cancel-buy",
      "Buy-in " + fmt(T.minBuy) + "–" + fmt(T.maxBuy) + ". Chips go back to your bank when you leave the table.");
    return;
  }
  if (s && ctx.addOn) {
    dock.innerHTML = buyPanel(s.stack === 0 ? "You're out of chips · Rebuy?" : "Add chips", T.bb >= 100 ? 100 : 10, Math.min(T.maxBuy - s.stack, bal), T.maxBuy - s.stack, "data-addon", "data-cancel-addon",
      "You can have up to " + fmt(T.maxBuy) + " chips at this table. Chips come out of your bank.");
    // broke: you can always walk away from the table instead
    if (s.stack === 0 && !s.leaving) { const tools = dock.querySelector(".dock-tools"), lv = '<button class="mini" data-cmd="leave">Leave table</button>';
      if (tools) tools.insertAdjacentHTML("beforeend", lv); else dock.insertAdjacentHTML("beforeend", '<div class="dock-tools">' + lv + "</div>"); }
    return;
  }
  if (T.tourney && T.tourney.winner) {
    const won = T.tourney.winner === ctx.me, out = T.tourney.out.find(o => o.pid === ctx.me);
    const pl = won ? 1 : out ? out.place : 2, pz = prizeOf(T.tourney, ctx.me);
    dock.innerHTML = '<div class="dock-top"><div class="dock-title">Tournament over</div><div class="dock-tools"><button class="mini gold" ' + againAttr(T.tourney) + '>Play again · ' + fmt(T.tourney.buyIn) +
      '</button><button class="mini" data-endspin>Back to lobby</button></div></div><div class="hint">You finished ' + ORD[pl] + (pz ? " and won " + fmt(pz) + " chips. They're in your bank." : ".") + "</div>";
    return;
  }
  if (!s && T.tourney) {
    const out = T.tourney.out.find(o => o.pid === ctx.me);
    dock.innerHTML = '<div class="dock-top"><div class="dock-title">' + (out ? "You're out of this tournament" : "Tournament") + '</div><div class="dock-tools"><button class="mini gold" ' + againAttr(T.tourney) + '>Play again · ' + fmt(T.tourney.buyIn) +
      '</button><button class="mini" data-endspin>Back to lobby</button></div></div><div class="hint">' + (out ? "You finished " + ORD[out.place] + (prizeOf(T.tourney, ctx.me) ? " and won " + fmt(prizeOf(T.tourney, ctx.me)) + " chips" : "") + ". The rest play on: " + T.seats.filter(Boolean).length + " left." : "") + "</div>";
    return;
  }
  if (!s) {
    let t, h;
    if (!ctx.canWrite) { t = "You're watching"; h = "This view can't take a seat. To play, the table's owner needs to share it with you with edit access."; }
    else if (!ctx.local && !ctx.keys) { t = "Getting your seat ready…"; h = "Setting up the private key that keeps your cards hidden from everyone else."; }
    else if (!ctx.bank) { t = "Opening your bank…"; h = "Your chips will be ready in a moment."; }
    else { t = "Pick a seat"; h = "Choose any open seat. Buy-in " + fmt(T.minBuy) + "–" + fmt(T.maxBuy) + " from your bank of " + fmt(bal) + ". Empty seats can also take a bot."; }
    const pt = ctx.canWrite && (ctx.local || ctx.keys) ? picTools() : "";
    dock.innerHTML = '<div class="dock-top"><div class="dock-title">' + t + '</div>' + (pt ? '<div class="dock-tools">' + pt + "</div>" : "") + '</div><div class="hint">' + h + "</div>";
    return;
  }
  const hole = myHole();
  let hn = hole && T.board.length >= 3 && !s.folded ? '<span class="handname">' + esc(handName(evalHand([...hole, ...T.board]))) + "</span>" : "";
  if (hole && loadOpts().odds && s.inHand && !s.folded && BETTING.includes(T.phase) && !T.eq) {
    const opp = Math.min(6, T.seats.filter((o, j) => o && j !== me && o.inHand && !o.folded).length);
    if (opp > 0) { const w = winChance(hole, T.board, opp); hn += '<span class="odds' + (w < 25 ? " lo" : w < 45 ? " mid" : "") + '" title="Your chance to win if everyone stays in">Win chance ' + w + "%</span>"; }
  }
  const canAdd = s.stack < T.maxBuy && !(s.inHand && BETTING.includes(T.phase)) && !s.leaving;
  const chatBtn = '<button class="mini" data-cmd="chat" aria-label="Chat" aria-pressed="' + ctx.chatOpen + '">' + ico("chat") + '<span class="lbl">Chat</span></button>';
  const chatRow = ctx.chatOpen ? '<div class="emorow" role="group" aria-label="Reactions">' + EMOJIS.map((e, k) => '<button class="emob" data-say="' + (EMO + k) + '" aria-label="React ' + e + '">' + e + "</button>").join("") + "</div>" +
    '<div class="chatrow">' + PHRASES.map((p, k) => '<button class="mini" data-say="' + k + '">' + esc(p) + "</button>").join("") + "</div>" : "";
  const autoBtn = T.tourney ? "" : '<button class="mini" data-cmd="autobots" aria-pressed="' + (T.autoBots !== false) + '" title="Let bots join and leave this table on their own">Auto bots</button>';
  const leaveBtn = T.tourney ? (T.tourney.winner ? "" : ctx.forfeit ? '<button class="mini danger" data-cmd="forfeit">Leave and forfeit ' + fmt(T.tourney.buyIn) + '</button><button class="mini" data-cmd="noforfeit">Keep playing</button>' :
    '<button class="mini" data-cmd="askforfeit">Leave tournament</button>') : "";
  const lastBtn = (ctx.lastHand && ctx.lastHand.table === T.id ? '<button class="mini" data-cmd="lasthand">Last hand</button>' : "") + (T.tourney ? '<button class="mini" data-cmd="blinds">Blinds</button>' : "");
  // the panel keeps only what you need mid-hand; everything else lives in the table menu
  const menuBtn = '<button class="mini" data-cmd="menu" aria-haspopup="dialog" aria-label="Table menu">☰<span class="lbl"> Menu</span></button>';
  const tools = chatBtn + menuBtn + (canAdd && !T.tourney ? '<button class="mini' + (s.stack === 0 ? " gold" : "") + '" data-cmd="addchips">' + (s.stack === 0 ? "Rebuy" : "Add chips") + "</button>" : "") +
    (T.tourney && ctx.forfeit ? leaveBtn : "");
  if (!myTurn) {
    if (ctx.pre) prePrune(T);
    const ti0 = T.tourney && tInfo(T);
    const t = ti0 ? "Rank " + ti0.rank + "/" + ti0.left + " <small>" + fmt(s.stack) + " chips · avg " + fmt(ti0.avg) + "</small>" : "Seat " + (me + 1) + " <small>" + fmt(s.stack) + " chips</small>";
    const inPlay = s.inHand && !s.folded && !s.allIn && BETTING.includes(T.phase);
    let h = T.runout ? "All-in. The rest of the board is being dealt." : s.sitOut ? "You're sitting out. You won't be dealt in until you come back." :
      T.phase === "waiting" ? "Waiting for the next hand." :
      s.inHand && !s.folded && BETTING.includes(T.phase) ? "Waiting for " + esc(nameOf(T.seats[T.toAct] ? T.seats[T.toAct].pid : "")) + "." :
      T.phase === "showdown" ? "Next hand starts in a few seconds." : "You're out of this hand.";
    if (s.leaving) h = "You'll leave when this hand ends.";
    if (ti0) h += ' Next blinds ' + fmt(ti0.next[0]) + "/" + fmt(ti0.next[1]) + ' in <b data-lvl>–</b>.';
    const waitBB = s.waitBB && !s.inHand && !s.leaving;
    if (waitBB) h = s.postNow ? "You'll be dealt in next hand." : "You'll be dealt in when the big blind reaches you, or post it now to play the next hand.";
    const iWonQuiet = T.phase === "showdown" && T.result && !s.shown && T.result.winners.some(w => w.s === me && !w.hand);
    if (iWonQuiet) h = "Everyone folded. Show your cards, or keep them hidden.";
    const toCall = T.curBet - s.bet;
    // the same act-in-advance boxes Zynga shows while you wait
    const pb = (v, label) => '<button class="mini" data-pre-act="' + v + '" aria-pressed="' + (ctx.pre === v) + '">' + label + "</button>";
    const back = s.sitOut && !s.leaving ? '<div class="pre"><button class="big raise" data-cmd="sitout" style="flex:1">I\'m back · deal me in</button></div>' : "";
    const pre = back + (inPlay ? '<div class="pre"><span>Act in advance:</span>' + (toCall > 0 ?
      pb("fold", "Fold") + pb("call", "Call " + fmt(Math.min(toCall, s.stack))) + pb("callany", "Call any") :
      pb("checkfold", "Check / Fold") + pb("check", "Check") + pb("callany", "Call any")) + "</div>" : "");
    const showBtn = (iWonQuiet ? '<div class="pre"><button class="mini gold" data-cmd="showcards">Show cards</button></div>' : "") +
      (waitBB && !s.postNow ? '<div class="pre"><button class="mini gold" data-cmd="postnow">Post big blind now · ' + fmt(T.bb) + "</button></div>" : "");
    dock.innerHTML = '<div class="dock-top"><div class="dock-title">' + t + "</div>" + hn + '<div class="dock-tools">' + tools + '</div></div>' + chatRow + '<div class="hint">' + h + "</div>" + pre + showBtn;
    return;
  }
  const toCall = Math.min(T.curBet - s.bet, s.stack), max = s.bet + s.stack;
  const minTo = Math.min(max, T.curBet + T.minRaise);
  const canRaise = max > T.curBet && mayRaise(T, s) && T.seats.some((o, j) => j !== me && o && o.inHand && !o.folded && !o.allIn);
  if (!(ctx.raiseTo >= minTo && ctx.raiseTo <= max)) ctx.raiseTo = minTo;
  const pot = potOf(T), dis = ctx.pending ? " disabled" : "";
  const word = T.curBet === 0 ? "Bet" : "Raise to";
  // presets land on the same steps the slider moves in, so button, slider and box always agree
  const rstep = max - minTo >= T.bb * 4 ? (T.bb >= 100 ? 50 : 10) : 1;
  const clampTo = v => Math.max(minTo, Math.min(max, minTo + Math.round((v - minTo) / rstep) * rstep));
  const tbLeft = s.tb ?? 3;
  const tbBtn = '<button class="mini' + (tbLeft ? " gold" : "") + '" data-cmd="timebank"' + (tbLeft ? "" : " disabled") + ' title="Add ' + TB_SECS + ' seconds to your clock">' + ico("timebank") + '+' + TB_SECS + "s (" + tbLeft + ")</button>";
  dock.innerHTML = '<div class="dock-top"><div class="dock-title">Your move <small data-count></small></div>' + hn + '<div class="dock-tools">' + tbBtn + tools + "</div></div>" + chatRow +
    (canRaise ? '<div class="raisebox"><div class="presets">' +
      '<button class="mini" data-pre="' + minTo + '">Min</button>' +
      '<button class="mini" data-pre="' + clampTo(T.curBet + Math.round((pot + toCall) / 2)) + '">½ pot</button>' +
      '<button class="mini" data-pre="' + clampTo(T.curBet + Math.round((pot + toCall) * 0.75)) + '">¾ pot</button>' +
      '<button class="mini" data-pre="' + clampTo(T.curBet + pot + toCall) + '">Pot</button>' +
      '<button class="mini" data-pre="' + max + '">All-in</button></div>' +
      '<div class="rrow"><input type="range" id="rr" min="' + minTo + '" max="' + max + '" step="' + rstep + '" value="' + ctx.raiseTo + '" aria-label="Raise amount">' +
      '<input type="number" id="rn" min="' + minTo + '" max="' + max + '" value="' + ctx.raiseTo + '" aria-label="Raise amount in chips"></div></div>' : "") +
    '<div class="acts">' +
    '<button class="big fold" data-act="fold"' + dis + ">Fold</button>" +
    (toCall > 0 ? '<button class="big call" data-act="call"' + dis + ">Call " + fmt(toCall) + "</button>" : '<button class="big call" data-act="check"' + dis + ">Check</button>") +
    (canRaise ? '<button class="big raise" data-act="raise"' + dis + ">" + (ctx.raiseTo >= max ? "All-in" : word + " " + fmt(ctx.raiseTo)) + "</button>" : "") +
    "</div>" + '<div class="hint keys"><kbd>F</kbd> fold · <kbd>C</kbd> check or call · <kbd>R</kbd> ' + word.toLowerCase() + " · " + Math.round(turnMs(T) / 1000) + "s per decision</div>";
  updateTimers();
}
function setRaise(v) {
  const T = ctx.T, s = T.seats[mySeat()]; if (!s) return;
  const max = s.bet + s.stack, minTo = Math.min(max, T.curBet + T.minRaise);
  v = Math.max(minTo, Math.min(max, Math.round(Number(v) || minTo))); ctx.raiseTo = v;
  const rr = $("rr"), rn = $("rn"), b = document.querySelector('[data-act="raise"]');
  if (rr) rr.value = v; if (rn && document.activeElement !== rn) rn.value = v;
  if (b) b.textContent = v >= max ? "All-in" : (T.curBet === 0 ? "Bet " : "Raise to ") + fmt(v);
}
function updateTimers() {
  const T = ctx.T; if (!T) return;
  const lv0 = document.querySelector("[data-lvl]");
  document.querySelectorAll("[data-lvl]").forEach((el, n) => { if (n && T.tourney) { const ms = Math.max(0, (T.tourney.levelMs || SPIN_LEVEL_MS) - (Math.max(0, Date.now() - T.tourney.start) % (T.tourney.levelMs || SPIN_LEVEL_MS))); el.textContent = Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0"); } });
  if (lv0 && T.tourney) { const ms = Math.max(0, (T.tourney.levelMs || SPIN_LEVEL_MS) - (Math.max(0, Date.now() - T.tourney.start) % (T.tourney.levelMs || SPIN_LEVEL_MS))); lv0.textContent = Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0"); }
  if (T.toAct < 0) return;
  const left = Math.max(0, turnMs(T) - (Date.now() - T.turnStart));
  const s = T.seats[T.toAct];
  document.querySelectorAll("[data-timer]").forEach(el => { el.style.setProperty("--p", s && s.bot ? 1 : Math.min(1, left / turnMs(T)).toFixed(3)); });
  const c = document.querySelector("[data-count]"); if (c) c.textContent = Math.ceil(left / 1000) + "s left";
  // a second, sharper buzz when your clock is nearly out (once per turn)
  const me = mySeat(), tk = T.handNo + ":" + T.phase + ":" + T.turnStart;
  if (T.toAct === me && me >= 0 && left > 0 && left <= 5000 && ctx.hurryKey !== tk && turnMs(T) > 6000) {
    ctx.hurryKey = tk; if (loadOpts().buzz && navigator.vibrate) { try { navigator.vibrate([60, 50, 60, 50, 160]); } catch (e) {} }
    sfx.tick();
  }
}
setInterval(updateTimers, 200);
// keeps the lucky bonus countdown fresh
setInterval(() => { if (ctx.view === "lobby") renderLobby(); }, 20000);

function doAct(kind) {
  const T = ctx.T; if (!T || ctx.pending) return;
  const me = mySeat(); if (me < 0 || T.toAct !== me) return;
  send({type: "act", hand: T.handNo, kind, to: kind === "raise" ? ctx.raiseTo : 0});
}
// seat buttons act on touch-down: the table redraws during animations and a slow tap could otherwise land on a replaced button
function seatButton(b) {
  if (b.dataset.sit) { ctx.buySeat = Number(b.dataset.sit); ctx.buyAmt = 0; render(); $("dock").scrollIntoView({behavior: "smooth", block: "nearest"}); }
  else if (b.dataset.bot) send({type: "bot", seat: Number(b.dataset.bot)});
  else if (b.dataset.kick) send({type: "kick", seat: Number(b.dataset.kick)});
}
document.addEventListener("pointerdown", e => {
  if (e.button > 0) return;
  const b = e.target.closest("#seats button"); if (!b) return;
  e.preventDefault(); seatButton(b);
});
document.addEventListener("click", async e => {
  if (e.target.closest("[data-tour-next]")) { ctx.tour.i++; return showTourStep(); }
  { const lk = e.target.closest("[data-look]"); if (lk) return pickLook(lk.dataset.look); }
  { const rb = e.target.closest("[data-replay]"); if (rb) return openReplay(rb.dataset.replay); }
  { const rc = e.target.closest("[data-rp]"); if (rc) return replayCmd(rc.dataset.rp); }
  if (e.target.closest("[data-looks]")) return openLooks();
  if (e.target.closest("[data-tour-skip]")) return endTour();
  if (ctx.tour && e.target.closest("#tour")) return;   // taps on the dimmed table do nothing while the guide is open
  if (e.target.closest(".av.mine")) return $("avfile").click();
  const pf = e.target.closest("[data-prof]"); if (pf && !e.target.closest("button")) return openProfile(pf.dataset.prof);
  const b = e.target.closest("button"); if (!b || b.id === "snd") return;
  if (b.closest("#buysheet .tmenu") && !b.hasAttribute("data-lucky-close")) closeBuy();   // a menu choice closes the menu
  if (b.closest("#seats")) { if (e.detail === 0) seatButton(b); return; }
  if (b.classList.contains("tab")) return goPage(b.dataset.page);
  if (b.dataset.pageGo) { closeBuy(); return goPage(b.dataset.pageGo); }
  if (b.dataset.view) { if (b.dataset.view === "lobby") return goPage(b.id === "bankBtn" ? "rewards" : "home"); return setView(b.dataset.view); }
  if ((b.hasAttribute("data-playnow") || b.dataset.play || b.dataset.open || b.dataset.spin || b.dataset.sng || b.dataset.pcreate || b.hasAttribute("data-pjoin") || b.dataset.wbTable) && liveTourney()) {
    const T = liveTourney(); ctx.afterForfeit = b.cloneNode(true);
    $("buysheet").innerHTML = '<div class="bs"><div class="olab">Tournament in progress</div><h3 id="bsTitle">Leave your tournament?</h3><div class="sub">You still have chips in this ' + (T.tourney.kind === "sng" ? "Sit &amp; Go" : "Spin &amp; Win") +
      ". Leaving now forfeits your " + fmt(T.tourney.buyIn) + ' buy-in.</div><div class="bs-row"><button class="big raise" data-keep-tourney>Keep playing</button><button class="mini danger" data-forfeit-go>Leave and forfeit</button></div></div>';
    ctx.buyFor = null; showSheet(); return;
  }
  if (b.hasAttribute("data-keep-tourney")) { ctx.afterForfeit = null; closeBuy(); return setView("table"); }
  if (b.hasAttribute("data-forfeit-go")) { closeBuy(); detach(); $("navTable").hidden = true; const c = ctx.afterForfeit; ctx.afterForfeit = null;
    if (c) { c.hidden = true; document.body.appendChild(c); setTimeout(() => { c.click(); c.remove(); }, 0); } return; }
  if (b.hasAttribute("data-playnow")) { const pk = playNowPick(); return pk ? quickSeat(pk.id, pk.amt) : openShop(); }
  if (b.dataset.play) { const id = b.dataset.play, here = playingAt();
    if (here && here !== id) { ctx.switchTo = id; ctx.lobbyKey = ""; return renderLobby(); }
    return here === id ? attach(id) : openBuy(id); }
  if (b.dataset.bsQ) { ctx.buyAmt = Number(b.dataset.bsQ); return renderBuy(); }
  if (b.hasAttribute("data-bs-cancel")) return closeBuy();
  if (b.hasAttribute("data-bs-go")) return quickSeat(ctx.buyFor, ctx.buyAmt);
  if (b.dataset.open) { const id = b.dataset.open; const here = playingAt();
    if (here && here !== id) { ctx.switchTo = id; ctx.lobbyKey = ""; return renderLobby(); } return attach(id); }
  if (b.dataset.switch) { const v = b.dataset.switch; if (v.startsWith("spin:") || v.startsWith("sng:")) { ctx.switchTo = null; if (!ctx.local) await send({type: "leave"}); else { detach(); } return startTourney(v.split(":")[0], Number(v.split(":")[1]), Number(v.split(":")[2]) || 5); }
    ctx.switchTo = null; if (ctx.local) { detach(); $("navTable").hidden = true; } else await send({type: "leave"});
    ctx.lobbyKey = ""; renderLobby(); return openBuy(v); }
  if (b.hasAttribute("data-cancel-switch")) { ctx.switchTo = null; ctx.lobbyKey = ""; return renderLobby(); }
  if (b.hasAttribute("data-shop")) return openShop();
  if (b.dataset.comeback) return takeComeback(Number(b.dataset.comeback));
  if (b.dataset.wbTable) { const id = b.dataset.wbTable; closeBuy(); return attach(id); }
  if (b.dataset.buypack) return buyPack(b.dataset.buypack);
  if (b.hasAttribute("data-refill")) return takeRefill();
  if (b.dataset.say) { send({type: "say", k: Number(b.dataset.say)}); ctx.chatOpen = false; return renderDock(true); }
  if (b.dataset.spin) { const buy = Number(b.dataset.spin), here = !ctx.private && (playingAt());
    if (here) { ctx.switchTo = "spin:" + buy; ctx.lobbyKey = ""; setView("lobby"); return; } return startSpin(buy); }
  if (b.dataset.sng) { const buy = Number(b.dataset.sng), size = Number(b.dataset.size) || 5, here = !ctx.private && (playingAt());
    if (here) { ctx.switchTo = "sng:" + buy + ":" + size; ctx.lobbyKey = ""; ctx.page = "spin"; setView("lobby"); return; } return startTourney("sng", buy, size); }
  if (b.dataset.pcreate) { const code = newCode(Number(b.dataset.pcreate)); privCfg(code); rememberPriv(code); flash("Your private table code is " + code + ". Share it with friends."); return openPriv(code); }
  if (b.hasAttribute("data-pjoin")) return openPriv(($("pcode") || {}).value);
  if (b.dataset.popen) return openPriv(b.dataset.popen);
  if (b.dataset.invite) return copyInvite(b.dataset.invite);
  if (b.dataset.copyinv) return copyInviteText(b.dataset.copyinv);
  if (b.dataset.throw) { closeBuy(); return send({type: "throw", to: Number(b.dataset.to), k: Number(b.dataset.throw)}); }
  if (b.hasAttribute("data-settings")) return openSettings();
  if (b.dataset.pickpic) { const k = Number(b.dataset.pickpic); await savePicture(DEFAULT_PICS[k]); document.querySelectorAll("[data-pickpic]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); sfx.chip(); return; }
  if (b.dataset.setupDone) { const first = b.dataset.setupDone === "1", nk = $("nick") ? cleanNick($("nick").value) : null;
    if (nk !== null && ctx.bank && nk !== (ctx.bank.nick || "")) bankOp(x => { x.nick = nk; });
    closeBuy(); if (first) openGift(); return; }
  if (b.hasAttribute("data-setup")) return openSetup(false);
  if (b.dataset.lb) { ctx.lbMode = b.dataset.lb; ctx.lobbyKey = ""; return renderLobby(); }
  if (b.dataset.wprize) { const rk = Number(b.dataset.wprize), amt = WEEK_PRIZES[rk];
    return bankOp(x => { if (!x.prevWeek || x.prevWeek.claimed) return false; x.prevWeek.claimed = true; x.balance += amt; x.received += amt; })
      .then(ok => { if (ok) { sfx.win(); flash("Weekly prize: " + fmt(amt) + " free chips added to your bank."); } }); }
  if (b.hasAttribute("data-lucky")) return spinLucky();
  if (b.hasAttribute("data-lucky-close")) return closeBuy();
  if (b.hasAttribute("data-endspin")) return endSpin();
  if (b.hasAttribute("data-watch")) { ctx.watchT = ctx.T && ctx.T.tourney && ctx.T.tourney.start; render(); return; }
  if (b.dataset.claim) return claimMission(b.dataset.claim);
  if (b.hasAttribute("data-daily")) return openDaily();
  if (b.hasAttribute("data-buy")) { ctx.autoBuy = {id: ctx.tableId, amt: ctx.buyAmt}; return buyIn(ctx.buySeat, ctx.buyAmt); }
  if (b.hasAttribute("data-cancel-buy")) { ctx.buySeat = -1; return render(); }
  if (b.hasAttribute("data-addon")) return addChips(ctx.buyAmt);
  if (b.hasAttribute("data-cancel-addon")) { ctx.addOn = false; return renderDock(true); }
  if (b.dataset.act) return doAct(b.dataset.act);
  if (b.dataset.pre) return setRaise(b.dataset.pre);
  if (b.dataset.preAct) { const v = b.dataset.preAct; ctx.pre = ctx.pre === v ? null : v; ctx.preHand = ctx.T.handNo; ctx.preBet = ctx.T.curBet; return renderDock(true); }
  if (b.dataset.sit) { ctx.buySeat = Number(b.dataset.sit); ctx.buyAmt = 0; render(); return $("dock").scrollIntoView({behavior: "smooth", block: "nearest"}); }
  if (b.dataset.bot) return send({type: "bot", seat: Number(b.dataset.bot)});
  if (b.dataset.kick) return send({type: "kick", seat: Number(b.dataset.kick)});
  const cmd = b.dataset.cmd; if (!cmd) return;
  const s = ctx.T && ctx.T.seats[mySeat()];
  if (cmd === "addchips") { ctx.addOn = true; ctx.buyAmt = 0; renderDock(true); }
  else if (cmd === "sitout") send({type: "sitout", on: !(s && s.sitOut)});
  else if (cmd === "standup") send({type: "leave"});
  else if (cmd === "lasthand") openLastHand();
  else if (cmd === "menu") openMenu();
  else if (cmd === "history") openHistory();
  else if (cmd === "tour") setTimeout(startTour, 250);
  else if (cmd === "replays") setTimeout(openReplays, 50);
  else if (cmd === "looks") setTimeout(openLooks, 50);
  else if (cmd === "rankings") openRankings();
  else if (cmd === "blinds") openBlinds();
  else if (cmd === "leave") { send({type: "leave"}).then(() => setTimeout(() => goPage("home"), 500)); }
  else if (cmd === "timebank") send({type: "timebank"});
  else if (cmd === "showcards") send({type: "show"});
  else if (cmd === "postnow") send({type: "postnow"});
  else if (cmd === "chat") { ctx.chatOpen = !ctx.chatOpen; renderDock(true); }
  else if (cmd === "askforfeit") { ctx.forfeit = true; renderDock(true); }
  else if (cmd === "noforfeit") { ctx.forfeit = false; renderDock(true); }
  else if (cmd === "forfeit") endSpin();
  else if (cmd === "autobots") send({type: "autobots", on: !(ctx.T && ctx.T.autoBots !== false) });
  else if (cmd === "pic") $("avfile").click();
  else if (cmd === "nopic") savePicture(null);
});
document.addEventListener("change", e => {
  const k = e.target.dataset && e.target.dataset.opt; if (!k) return;
  if (k === "sfx") { SND.on = e.target.checked; try { localStorage.setItem("rb-sound", SND.on ? "on" : "off"); } catch (e2) {} renderSnd(); if (SND.on) unlockAudio(); syncMusic(); return; }
  const o = loadOpts(); o[k] = e.target.checked; saveOpts(o);
  if (k === "music") { SND.unlocked = true; setMusic(o.music); }
  if (k === "max" && o.max && ctx.buyFor) { const cfg = CFG[ctx.buyFor]; ctx.buyAmt = clampBuy(cfg, cfg.maxBuy, ctx.bank ? ctx.bank.balance : 0); renderBuy(); }
  if (ctx.view === "table") renderDock(true);
});
document.addEventListener("input", e => {
  if (e.target.id === "rr" || e.target.id === "rn") setRaise(e.target.value);
  if (e.target.id === "bsr") { ctx.buyAmt = Number(e.target.value); $("bsAmt").textContent = fmt(ctx.buyAmt); $("bsLeft").textContent = "Your bank keeps " + fmt((ctx.bank ? ctx.bank.balance : 0) - ctx.buyAmt) + " chips."; }
  if (e.target.id === "ba") { ctx.buyAmt = Number(e.target.value); $("bao").textContent = fmt(ctx.buyAmt); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id === "pcode") return openPriv(e.target.value);
  if (e.key === "Escape" && !$("buysheet").hidden) {
    if ($("buysheet").querySelector("[data-lucky-close]:disabled")) return;   // a wheel is spinning
    const done = $("buysheet").querySelector("[data-setup-done]"); if (done) return done.click();   // keep the name and still show the gift
    return closeBuy();
  }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-prof]")) { e.preventDefault(); return openProfile(e.target.dataset.prof); }
  if (e.key === "Enter" && !$("buysheet").hidden && e.target.id === "bsr") return quickSeat(ctx.buyFor, ctx.buyAmt);
  if (e.target.matches(".av.mine") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); return $("avfile").click(); }
  if (e.target.matches("input,textarea") || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (!$("buysheet").hidden || ctx.view !== "table") return;
  const T = ctx.T, me = mySeat(); if (!T || me < 0 || T.toAct !== me) return;
  const k = e.key.toLowerCase(), s = T.seats[me];
  if (k === "f") doAct("fold");
  else if (k === "c") doAct(T.curBet > s.bet ? "call" : "check");
  else if (k === "r" && document.querySelector('[data-act="raise"]')) doAct("raise");
});

/* ---------- lobby, cashier, leaderboard ---------- */
function renderBank() {
  $("bankAmt").textContent = ctx.bank ? fmt(ctx.bankHold != null ? ctx.bankHold : ctx.bank.balance) : "…";
  if (ctx.view === "lobby") { ctx.lobbyKey = ""; renderLobby(); }
  ctx.dockKey = ""; if (ctx.view === "table" && ctx.T) renderDock(true);
}
function avHTML(pid, cls) {
  const nm = nameOf(pid);
  ensureChar(pid);
  return '<div class="av pic' + (cls ? " " + cls : "") + '" data-av="' + avKey(pid) + '" style="--h:' + hueOf(pid) + '">' + esc((nm[0] || "?").toUpperCase()) + "</div>";
}
function renderLobby() {
  const at = ctx.tableId, seatedId = playingAt();
  const key = JSON.stringify([dayKey(), ctx.lbMode, Math.ceil(luckyLeft(ctx.bank) / 60000), Math.ceil(refillLeft(ctx.bank) / 60000), !!(ctx.private && ctx.T), at, seatedId, ctx.switchTo, ctx.bank, Object.keys(ctx.names).length, Object.keys(ctx.avatars).length,
    TABLES.map(t => { const T = ctx.tables[t.id]; return T ? [T.handNo, T.phase, T.seats.map(s => s && [s.pid, s.stack])] : 0; }), Object.keys(ctx.banks).length, ctx.banks]);
  if (key === ctx.lobbyKey) return; ctx.lobbyKey = key;
  if (ctx.pendingJoin) setTimeout(tryPendingJoin, 0);
  // the daily wheel greets you once per visit (an invite link goes first)
  if (!ctx.pendingJoin && !ctx.autoWheel && dailyReady(ctx.bank) && ctx.view === "lobby" && $("buysheet").hidden && $("loader").hidden && ($("intro").hidden || getComputedStyle($("intro")).display === "none")) {
    ctx.autoWheel = true; setTimeout(() => { if ($("buysheet").hidden && ctx.view === "lobby" && dailyReady(ctx.bank)) openDaily(); else ctx.autoWheel = false; }, 700);
  }
  // table cards
  queueMicrotask(() => { if (charDirty) applyAvatars(); });
  $("tables").innerHTML = TABLES.map(cfg => {
    const T = ctx.tables[cfg.id];
    const seats = T && T.seats ? T.seats : [];
    const humans = seats.filter(s => s && !s.bot).length, bots = seats.filter(s => s && s.bot).length;
    const dots = Array.from({length: N}, (_, i) => {
      const a = (90 + i * 360 / N) * Math.PI / 180, s = seats[i];
      return '<i class="' + (s ? (s.bot ? "bot" : "on") : "") + '" style="left:' + (50 + 44 * Math.cos(a)) + "%;top:" + (50 + 40 * Math.sin(a)) + '%"></i>';
    }).join("");
    let status = ctx.local ? (cfg.id === at ? "You're at this practice table" : "Practice table with bots") :
      !T ? "Empty" : humans + bots === 0 ? "Empty" : (humans ? humans + (humans === 1 ? " player" : " players") : "") + (humans && bots ? " · " : "") + (bots ? bots + (bots === 1 ? " bot" : " bots") : "");
    if (!ctx.local && T && BETTING.includes(T.phase)) status += " · hand #" + T.handNo + " in play";
    let btn;
    if (cfg.id === at && seatedId === at) btn = '<button class="mini gold play" data-open="' + cfg.id + '">Return to table</button>';
    else if (ctx.switchTo === cfg.id) {
      const curT = ctx.tables[seatedId || at], s = curT && curT.seats && curT.seats.find(x => x && x.pid === ctx.me);
      btn = '<div class="confirm"><span>Leave ' + esc((CFG[seatedId || at] || {}).name || "your table") + (s ? " and take your " + fmt(s.stack) + " chips back to your bank" : "") + '?</span>' +
        '<span style="display:flex;gap:8px"><button class="mini gold" data-switch="' + cfg.id + '">Leave and open</button><button class="mini" data-cancel-switch>Stay</button></span></div>';
    } else btn = '<button class="mini gold play" data-play="' + cfg.id + '">Play</button>';
    return '<article class="tcard' + (cfg.id === at ? " here" : "") + '">' +
      '<div class="tart" style="background-image:var(--la-' + cfg.id + ')"><span class="seatrow">' + seats.concat(Array(N).fill(null)).slice(0, N).filter((z, j) => !cfg.max || cfg.max >= N || SEAT5.includes(j)).map(z => '<i class="' + (z ? (z.bot ? "bot" : "on") : "") + '"></i>').join("") + "</span></div>" +
      '<div><div class="tname">' + esc(cfg.name) + (cfg.beginner ? ' <span class="begtag">Beginner</span>' : "") + '</div><div class="tstakes">Blinds ' + fmt(cfg.sb) + "/" + fmt(cfg.bb) + "</div></div>" +
      '<div class="tinfo"><span>Buy-in ' + fmt(cfg.minBuy) + "–" + fmt(cfg.maxBuy) + " · " + esc(cfg.note) + "</span><span>" + status + "</span></div>" + btn + "</article>";
  }).join("");
  // private tables
  { const mine = privList(), pin = $("pcode"), pv = pin ? pin.value : "", pf = document.activeElement === pin;
    const sw = ctx.switchTo && CFG[ctx.switchTo] && CFG[ctx.switchTo].priv ? '<div class="confirm"><span>Leave ' + esc((CFG[seatedId] || {}).name || "your table") + " and take your chips back to your bank?</span>" +
      '<span style="display:flex;gap:8px"><button class="mini gold" data-switch="' + ctx.switchTo + '">Leave and open</button><button class="mini" data-cancel-switch>Stay</button></span></div>' : "";
    $("privcard").innerHTML = "<h2>" + ico("chest") + "Private tables</h2>" +
      '<p class="lsub" style="margin:0">Open your own table and send friends the code. Only people with the code can find it.</p>' +
      '<div class="privrow"><b style="font-family:var(--f-ui)">Create:</b>' + PRIV_STAKES.map((id, k) => '<button class="mini gold" data-pcreate="' + k + '">' + fmt(CFG[id].sb) + "/" + fmt(CFG[id].bb) + "</button>").join("") + "</div>" +
      '<div class="privrow"><input id="pcode" maxlength="5" placeholder="CODE" aria-label="Table code" autocomplete="off"><button class="mini gold" data-pjoin>Join with code</button></div>' +
      (mine.length ? '<div class="privlist">' + mine.map(c => { const cf = privCfg(c), T = ctx.tables[cf.id], n = T ? T.seats.filter(Boolean).length : 0;
        return '<button class="mini" data-popen="' + c + '"><span class="codechip">' + c + "</span> · " + fmt(cf.sb) + "/" + fmt(cf.bb) + (n ? " · " + n + " seated" : "") + "</button>"; }).join("") + "</div>" : "") + sw;
    if (pv) $("pcode").value = pv; if (pf) $("pcode").focus();
  }
  // the spin tournament
  const inSpin = ctx.private && ctx.T && ctx.T.tourney;
  const tConfirm = kind => ctx.switchTo && ctx.switchTo.startsWith(kind + ":") ? (() => {
    const cur = seatedId && CFG[seatedId];
    return '<div class="confirm"><span>Leave ' + esc(cur ? cur.name : "your table") + ' and take your chips back to your bank?</span><span style="display:flex;gap:8px"><button class="mini gold" data-switch="' + ctx.switchTo + '">Leave and play</button><button class="mini" data-cancel-switch>Stay</button></span></div>';
  })() : "";
  const spinConfirm = tConfirm("spin");
  $("spincard").innerHTML = '<div class="spin-pic" role="img" aria-label="Riverboat Hold\'em tournament poster"></div>' +
    '<div class="spin-copy"><div class="tname">Riverboat Spin</div><div class="tstakes">Spin &amp; Win · 3 players · winner takes all</div>' +
    '<div class="tinfo"><span>A wheel sets the prize before the first hand: 2× the buy-in half the time, 3× about a third of the time, and sometimes 4×, 6× or 8×. Everyone starts with ' + fmt(SPIN_STACK) + ' chips and blinds rise every ' + SPIN_LEVEL_MS / 60000 + ' minutes.</span></div>' +
    (inSpin && inSpin.kind !== "sng" ? '<button class="mini gold" data-view="table">Return to your spin</button>' : spinConfirm || '<div class="row">' + SPIN_BUYINS.map(v => '<button class="pack" data-spin="' + v + '"' + (ctx.bank && ctx.bank.balance >= v ? "" : " disabled") + ">Spin for " + fmt(v) + "</button>").join("") + "</div>") + "</div>";
  $("sngcard").innerHTML = '<div class="spin-pic" role="img" aria-label="Sit and Go table"></div>' +
    '<div class="spin-copy"><div class="tname">Sit &amp; Go</div><div class="tstakes">5 players · top 2 paid, or 9 players · top 3 paid</div>' +
    '<div class="tinfo"><span>Everyone starts with ' + fmt(SNG_STACK) + ' chips and there are no rebuys. Blinds rise every ' + SNG_LEVEL_MS / 60000 + ' minutes. 5 players: 1st wins 70% of the pool, 2nd 30%. 9 players: 50%, 30% and 20%.</span></div>' +
    (inSpin && inSpin.kind === "sng" ? '<button class="mini gold" data-view="table">Return to your Sit &amp; Go</button>' : tConfirm("sng") ||
      [[5, SNG_PAYS], [9, SNG9_PAYS]].map(([n, pp]) => '<div class="sub" style="margin:6px 0 2px">' + n + ' players</div><div class="row">' + SNG_BUYINS.map(v => '<button class="pack" data-sng="' + v + '" data-size="' + n + '"' + (ctx.bank && ctx.bank.balance >= v ? "" : " disabled") + ">" + fmt(v) + " · win " + fmt(Math.round(v * n * pp[0])) + "</button>").join("") + "</div>").join("")) + "</div>";
  // home: one-tap play and the game modes
  {
    const bk0 = ctx.bank, inSpin0 = ctx.private && ctx.T && ctx.T.tourney;
    let pn;
    if (inSpin0) pn = '<div><div class="pn-k">In progress</div><div class="pn-t">Your ' + esc(CFG[ctx.tableId].name) + '</div><div class="pn-s">The tournament is waiting for you.</div></div><button class="pn-go" data-view="table">Return</button>';
    else if (seatedId) { const sT = ctx.tables[seatedId], me0 = sT && sT.seats.find(z => z && z.pid === ctx.me);
      pn = '<div><div class="pn-k">You\'re seated</div><div class="pn-t">' + esc(CFG[seatedId].name) + '</div><div class="pn-s">' + (me0 ? "<b>" + fmt(me0.stack) + "</b> chips on the table · " : "") + "Blinds " + fmt(CFG[seatedId].sb) + "/" + fmt(CFG[seatedId].bb) + '</div></div><button class="pn-go" data-open="' + seatedId + '">Return</button>'; }
    else { const pk = bk0 && playNowPick();
      pn = !bk0 ? '<div><div class="pn-k">Quick seat</div><div class="pn-t">Opening your bank…</div></div>' : !pk ?
        '<div><div class="pn-k">Out of chips</div><div class="pn-t">Top up to keep playing</div><div class="pn-s">Free chips are waiting in Rewards.</div></div><button class="pn-go" data-shop>Get chips</button>' :
        '<div><div class="pn-k">Quick seat</div><div class="pn-t">' + esc(CFG[pk.id].name) + " · Blinds " + fmt(CFG[pk.id].sb) + "/" + fmt(CFG[pk.id].bb) + '</div><div class="pn-s">Sit down with <b>' + fmt(pk.amt) + "</b> of your " + fmt(bk0.balance) + ' chips. You\'re seated automatically.</div>' +
        '<button class="pn-alt" data-page-go="cash">Choose a different table</button></div><button class="pn-go" data-playnow>Play now</button>'; }
    $("playnow").innerHTML = pn;
    { const lv = levelOf(bk0 && bk0.xp), base = 20 * (lv - 1) ** 2, next = 20 * lv ** 2, xp = (bk0 && bk0.xp) || 0;
      $("pbar").innerHTML = '<button class="av pic pb-av" data-setup data-av="' + avKey(ctx.me || "you") + '" style="--h:' + hueOf(ctx.me || "you") + '" title="Change your character" aria-label="Change your character">' + "</button>" +
        '<div class="pb-who"><div class="pb-nm">' + esc(bk0 && bk0.nick || (ctx.local ? "Captain" : "You")) + '</div><div class="pb-lv"><span class="lvl">' + lv + '</span><div class="bar"><i style="width:' + Math.round((xp - base) / (next - base) * 100) + '%"></i></div><span>' + fmt(xp - base) + "/" + fmt(next - base) + " XP</span></div></div>" +
        '<div class="pb-chips"><span class="chipi" style="--img:var(--ct-1000)"></span>' + (bk0 ? fmt(ctx.bankHold != null ? ctx.bankHold : bk0.balance) : "…") + "</div>";
      if (ctx.me) ensureChar(ctx.me); }
    const d0 = bk0 && bk0.daily || {}, m0 = bk0 && bk0.missions && bk0.missions.day === dayKey() ? bk0.missions : {p: {}, claimed: {}};
    const ready = bk0 ? (d0.last !== dayKey() ? 1 : 0) + (luckyLeft(bk0) ? 0 : 1) + todaysMissions().filter(x => !m0.claimed[x.id] && (m0.p[x.id] || 0) >= x.n).length : 0;
    const people = Object.values(ctx.tables).reduce((n, T) => n + (T.seats || []).filter(z => z && !z.bot).length, 0);
    const tile = (pg, bg, title, sub, badge) => '<button class="mode" data-page-go="' + pg + '" style="background-image:' + bg + '">' + (badge ? '<span class="badge">' + badge + "</span>" : "") + "<b>" + title + "</b><span>" + sub + "</span></button>";
    $("modes").innerHTML = tile("cash", "var(--la-main)", "Cash games", ctx.local ? TABLES.length + " tables · practice with bots" : people ? people + " playing now" : TABLES.length + " tables · 5/10 to 100/200") +
      tile("spin", "var(--la-spin)", "Tournaments", "Spin &amp; Win up to 8× · Sit &amp; Go") +
      tile("rewards", "radial-gradient(circle at 50% 40%, #3a2a1a, #120e0b)", "Rewards", "Daily bonus · missions · bank", ready ? ready + " ready" : "") +
      tile("ranks", "var(--la-win)", "Leaderboard", "Top net winnings");
    $("modes").querySelectorAll(".mode")[2].insertAdjacentHTML("afterbegin", '<span aria-hidden="true" style="position:absolute;inset:8px 8px 58px;background:var(--tex-waitart) center top/contain no-repeat;opacity:.9"></span>');
  }
  // the welcome banner
  {
    const bk0 = ctx.bank, d = bk0 && bk0.daily || {}, got = d.last === dayKey();
    const day = got ? d.streak : d.last === dayKey(-1) ? (d.streak || 0) + 1 : 1;
    $("heroText").innerHTML = "<h2>Welcome aboard</h2>" + (!bk0 ? "<p>" + (ctx.me ? "Opening your bank…" : "Sign in to get your free chips") + "</p>" :
      "<p>Your bank <b>" + fmt(bk0.balance) + "</b> chips · Level <b>" + levelOf(bk0.xp) + "</b></p>" +
      (got ? '<p class="hero-note">Day ' + day + " bonus collected. See you tomorrow.</p>" : '<button class="pack" data-daily>' + ico("gift") + "Spin the daily wheel · day " + day + "</button>"));
  }
  // daily rewards
  const bk = ctx.bank;
  if (!bk) $("rewards").innerHTML = "<h2>" + ico("daily") + "Daily rewards</h2><p class=\"empty-note\">" + (ctx.me ? "Opening your bank…" : "Sign in to collect daily rewards.") + "</p>";
  else {
    const d = bk.daily || {}, today = dayKey(), got = d.last === today;
    const streak = got ? d.streak : d.last === dayKey(-1) ? (d.streak || 0) + 1 : 1;
    const amt = DAILY[Math.min(streak, DAILY.length) - 1];
    const dots = DAILY.map((v, k) => '<span class="dday' + (k < (got ? streak : streak - 1) ? " done" : k === streak - 1 && !got ? " next" : "") + '"><b>' + (k + 1) + "</b>" + fmt(v / 1000) + "k</span>").join("");
    const m = bk.missions && bk.missions.day === today ? bk.missions : {p: {}, claimed: {}};
    const ms = todaysMissions().map(x => {
      const p = Math.min(x.n, m.p[x.id] || 0), done = p >= x.n, claimed = m.claimed[x.id];
      return '<li><div class="mt"><span>' + esc(x.t) + '</span><span class="mr">+' + fmt(x.r) + '</span></div><div class="bar"><i style="width:' + (p / x.n * 100) + '%"></i></div>' +
        '<div class="mf"><span>' + p + " / " + x.n + "</span>" + (claimed ? '<span class="ok">Collected</span>' : done ? '<button class="mini gold" data-claim="' + x.id + '">Collect</button>' : "") + "</div></li>";
    }).join("");
    const lv = levelOf(bk.xp), base = 20 * (lv - 1) ** 2, next = 20 * lv ** 2;
    const ll = luckyLeft(bk), lucky = '<div class="lucky"><span class="lk-ico" aria-hidden="true"></span><div><b>Lucky bonus</b><span class="lsub">' +
      (ll ? "Next free spin in " + Math.floor(Math.ceil(ll / 60000) / 60) + "h " + String(Math.ceil(ll / 60000) % 60).padStart(2, "0") + "m" : "Free spin every 2 hours · up to 25,000 chips") + "</span></div>" +
      (ll ? "" : '<button class="pack" data-lucky>' + ico("gift") + "Spin</button>") + "</div>";
    $("rewards").innerHTML = lucky + "<h2>" + ico("daily") + "Daily rewards</h2>" +
      '<div class="lvlrow"><span class="lvl big">' + lv + '</span><div><b>Level ' + lv + '</b><div class="bar"><i style="width:' + Math.round(((bk.xp || 0) - base) / (next - base) * 100) + '%"></i></div><span class="lsub xpline">' + ico("xp") + fmt((bk.xp || 0) - base) + " / " + fmt(next - base) + " XP to level " + (lv + 1) + "</span></div></div>" +
      '<button class="pack looksbtn" data-looks>🎨 Table looks · felts, card backs, seat frames</button>' +
      '<div class="daily"><div class="days">' + dots + '</div>' + (got ? '<p class="fine">Day ' + streak + ' bonus collected. Come back tomorrow to keep your streak.</p>' :
        '<button class="pack" data-daily>' + ico("gift") + "Spin the daily wheel · day " + streak + " bonus +" + fmt(amt) + "</button>") + "</div>" +
      '<h2 style="margin-top:12px">' + ico("missions") + 'Today\'s missions</h2><ul class="missions">' + ms + "</ul>" +
      '<h2 style="margin-top:12px">' + ico("trophy") + 'Achievements <span class="lsub">' + ACH.filter(a => (bk.ach || {})[a.id]).length + "/" + ACH.length + '</span></h2><ul class="achs">' +
      ACH.map(a => '<li class="' + ((bk.ach || {})[a.id] ? "got" : "") + '"><span class="am">' + ((bk.ach || {})[a.id] ? "🏅" : "🔒") + "</span><div><b>" + esc(a.t) + "</b><span>" + esc(a.d) + '</span></div><span class="mr">+' + fmt(a.r) + "</span></li>").join("") + "</ul>";
  }
  // cashier
  const b = ctx.bank;
  const onTables = b ? chipsOnTables(ctx.me) : 0;
  const net = b ? netOf(ctx.me, b) : 0;
  $("cashier").innerHTML = "<h2>" + ico("chest") + "Cashier</h2>" + (!b ? '<p class="empty-note">' + (ctx.me ? "Opening your bank…" : "Sign in to get a bank of free chips.") + "</p>" :
    '<div class="balance">' + fmt(b.balance) + '</div><div class="lsub">chips in your bank</div>' +
    '<div class="stat"><div><b>' + fmt(onTables) + '</b><span>On tables</span></div><div><b>' + fmt(b.received) + '</b><span>Free chips received</span></div>' +
    '<div><b class="net ' + (net > 0 ? "up" : net < 0 ? "down" : "") + '">' + (net > 0 ? "+" : "") + fmt(net) + '</b><span>Net winnings</span></div></div>' +
    '<div class="row"><button class="pack" data-shop>' + ico("chest") + "Chip shop</button></div>" + freeRows() +
    '<p class="fine">Chips have no cash value and can\'t be cashed out or traded. Bonus and free chips don\'t count toward the leaderboard, which ranks net winnings.</p>');
  // leaderboard: this week (with prizes) or all time
  if (b && !ctx.rolling && (!b.week || b.week.k !== weekKey())) { ctx.rolling = true; bankOp(() => {}).then(() => { ctx.rolling = false; }); }
  const wk = ctx.lbMode !== "all", thisW = weekKey(), lastW = weekKey(-1);
  const pool = ctx.local ? (b ? {[ctx.me]: b} : {}) : Object.assign({}, ctx.banks, b ? {[ctx.me]: b} : {});
  const rows = [];
  for (const [pid, d] of Object.entries(pool)) {
    if (!d || typeof d.balance !== "number" || typeof d.received !== "number") continue;
    const v = wk ? weekScore(pid, d, thisW) : netOf(pid, d);
    if (v != null) rows.push({pid, net: v});
  }
  rows.sort((x, y) => y.net - x.net);
  // last week's top three can collect their prize once
  let claim = "";
  if (b && b.prevWeek && b.prevWeek.k === lastW && !b.prevWeek.claimed && !ctx.local) {
    const last = Object.entries(pool).map(([pid, d]) => ({pid, v: weekScore(pid, d, lastW)})).filter(r => r.v != null && r.v > 0).sort((x, y) => y.v - x.v);
    const rk = last.findIndex(r => r.pid === ctx.me);
    if (rk >= 0 && rk < 3 && last.length >= 3) claim = '<div class="claim"><span>You finished <b>' + ORD[rk + 1] + "</b> last week!</span>" + '<button class="mini gold" data-wprize="' + rk + '">Collect ' + fmt(WEEK_PRIZES[rk]) + "</button></div>";
  }
  $("lbhead").innerHTML = '<div class="lbtabs"><button data-lb="week" aria-pressed="' + wk + '">This week</button><button data-lb="all" aria-pressed="' + !wk + '">All time</button></div>' +
    (wk ? '<div class="prizes"><span class="pz-h">Weekly prizes:</span><span class="pz">1st <b>' + fmt(WEEK_PRIZES[0]) + '</b></span><span class="pz">2nd <b>' + fmt(WEEK_PRIZES[1]) + '</b></span><span class="pz">3rd <b>' + fmt(WEEK_PRIZES[2]) + '</b></span><span class="pz-n">Resets every Monday' +
      (ctx.local ? " · prizes are for online play" : "") + "</span></div>" : "") + claim;
  const top = rows.slice(0, 10), mine = rows.findIndex(r => r.pid === ctx.me);
  const li = (r, rank) => '<li data-prof="' + esc(r.pid) + '" role="button" tabindex="0" class="' + (r.pid === ctx.me ? "me" : "") + '"' + (rank ? ' style="counter-set:r ' + rank + '"' : "") + ">" + avHTML(r.pid) +
    '<span class="nm">' + esc(nameOf(r.pid)) + ' <span class="lvl sm">' + levelOf(r.pid === ctx.me ? ctx.bank && ctx.bank.xp : (ctx.banks[r.pid] || {}).xp) + '</span></span><span class="net ' + (r.net > 0 ? "up" : r.net < 0 ? "down" : "") + '">' + (r.net > 0 ? "+" : "") + fmt(r.net) + "</span></li>";
  $("leaders").innerHTML = !rows.length ? '<li class="empty-note" style="display:block">No one has played yet. Win a hand to get on the board.</li>' :
    top.map(r => li(r)).join("") + (mine >= 10 ? li(rows[mine], mine + 1) : "");
}

/* ---------- table emblem: a paddlewheel ---------- */
(function drawEmblem() {
  let g = '<g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" stroke-width="2"/><circle cx="50" cy="50" r="41" stroke-width=".8"/><circle cx="50" cy="50" r="27" stroke-width="2"/><circle cx="50" cy="50" r="7" stroke-width="2"/>';
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
    g += '<path stroke-width="1.6" d="M' + (50 + 7 * c).toFixed(1) + " " + (50 + 7 * s).toFixed(1) + "L" + (50 + 41 * c).toFixed(1) + " " + (50 + 41 * s).toFixed(1) + '"/>';
    const px = 50 + 34 * c, py = 50 + 34 * s;
    g += '<rect stroke-width="1.2" x="' + (px - 2.5).toFixed(1) + '" y="' + (py - 6).toFixed(1) + '" width="5" height="12" transform="rotate(' + (k * 30 + 90) + " " + px.toFixed(1) + " " + py.toFixed(1) + ')"/>';
  }
  $("emblem").innerHTML = g + "</g>";
})();

/* ---------- boot ---------- */
// the game open in two tabs: keep the bank in step and say so once
try {
  const bc = new BroadcastChannel("riverboat-holdem"); let warned = false;
  bc.onmessage = e => { if (!e.data || e.data.tab === ctx.tab) return; if (e.data.hi) bc.postMessage({tab: ctx.tab, here: 1});
    if (!warned) { warned = true; flash("Riverboat is also open in another tab. Play in one tab at a time so your chips stay in step."); } };
  setTimeout(() => bc.postMessage({tab: ctx.tab, hi: 1}), 1500);
} catch (e) {}
addEventListener("storage", e => {
  if (e.key !== "rb-bank" || !ctx.local || !e.newValue) return;
  try { const b = JSON.parse(e.newValue); if (b && typeof b.balance === "number" && (b.at || 0) > ((ctx.bank && ctx.bank.at) || 0)) { ctx.bank = b; renderBank(); } } catch (e2) {}
});
// practice tables live only in this page, so closing it takes your stack back to the bank (undone if the page is restored)
addEventListener("pagehide", () => {
  if (!ctx.local || !ctx.T || !ctx.bank || ctx.private) return; const s = ctx.T.seats[mySeat()]; if (!s || !s.stack) return;
  // move the chips now (not through the queued bank writes, which may not run before the page goes away)
  ctx.bank = Object.assign({}, ctx.bank, {balance: ctx.bank.balance + s.stack}); s.stack = 0; s.leaving = true;
  try { localStorage.setItem("rb-bank", JSON.stringify(ctx.bank)); } catch (e) {}
});
function startLocal() {
  ctx.local = true; ctx.canWrite = true; ctx.me = "you"; ctx.db = null;
  try { const b = JSON.parse(localStorage.getItem("rb-bank") || "null"); if (b && typeof b.balance === "number") ctx.bank = b; } catch (e) {}
  if (!ctx.bank) { ctx.bank = {balance: WELCOME, received: WELCOME, applied: {}, at: Date.now()}; try { localStorage.setItem("rb-bank", JSON.stringify(ctx.bank)); } catch (e) {} }
  try { const img = localStorage.getItem("rb-avatar"); if (img && PIC_RE.test(img)) ctx.avatars.you = img; } catch (e) {}
  applyAvatars(); renderBank(); markSeen();
  flash("Practice mode: shared play isn't available in this view, so every table is you against bots. Your chips are saved in this browser.");
  setView("lobby");
}
// first visit: the welcome splash
/* ---------- launch: loading screen, then welcome flow ---------- */
const TIPS = ["Tap any player to see their profile, or toss them a tomato.", "Pocket aces win about 85% of the time against one random hand.",
  "Spin the daily wheel every day: your streak bonus grows to 5,000.", "Create a private table and share the code with your friends.",
  "Turn on the win-chance helper in Settings while you learn.", "Acting last is an edge: you see what everyone else does first.",
  "A free Lucky Bonus spin comes around every 2 hours.", "Sit & Go pays the top two. Spin & Win pays winner takes all."];
const LOAD = {t0: Date.now(), pct: 4, done: false, tip: Math.floor(Math.random() * TIPS.length)};
function loadStep(pct, text) {
  if (LOAD.done) return; LOAD.pct = Math.max(LOAD.pct, pct);
  $("ldbar").style.width = LOAD.pct + "%"; if (text) $("ldtxt").textContent = text;
  if (LOAD.pct >= 100) finishLoad();
}
function finishLoad() {
  if (LOAD.done) return; LOAD.done = true; clearInterval(LOAD.timer);
  const wait = Math.max(0, 1900 - (Date.now() - LOAD.t0));
  setTimeout(() => { const l = $("loader"); l.classList.add("out"); setTimeout(() => { l.hidden = true; maybeWelcomeBack(); ctx.lobbyKey = ""; render(); }, 450); }, wait);
}
$("ldtip").textContent = "Tip: " + TIPS[LOAD.tip];
LOAD.timer = setInterval(() => {
  if (LOAD.pct < 88) { LOAD.pct += 3; $("ldbar").style.width = LOAD.pct + "%"; }
  if ((Date.now() - LOAD.t0) % 2600 < 400) { LOAD.tip = (LOAD.tip + 1) % TIPS.length; const t = $("ldtip"); t.textContent = "Tip: " + TIPS[LOAD.tip]; t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; }
}, 400);
setTimeout(() => loadStep(100, "All aboard!"), 9000);
$("ldbar").style.width = "4%";

/* ---------- coming back: welcome back, comeback bonus, what's waiting ---------- */
const COMEBACK = [[7 * 864e5, 25000], [3 * 864e5, 10000], [864e5, 2000]];
const awayText = ms => { const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5); return d >= 1 ? d + (d === 1 ? " day" : " days") : h >= 1 ? h + (h === 1 ? " hour" : " hours") : Math.max(1, Math.round(ms / 6e4)) + " minutes"; };
function markSeen() { if (!ctx.bank) return; if (ctx.seenPrev === undefined) ctx.seenPrev = ctx.bank.seen || 0; bankOp(x => { x.seen = Date.now(); });
  if (ctx.wbPending && $("loader").hidden && $("buysheet").hidden) maybeWelcomeBack(); }
setInterval(() => { if (ctx.bank && !document.hidden) bankOp(x => { x.seen = Date.now(); }); }, 10 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && ctx.bank) bankOp(x => { x.seen = Date.now(); }); });
function maybeWelcomeBack() {
  const b = ctx.bank, prev = ctx.seenPrev; if (!b) { ctx.wbPending = true; return; } ctx.wbPending = false; if (!prev || !$("intro").hidden) return;
  const away = Date.now() - prev; if (away < 30 * 6e4) return;
  const tier = COMEBACK.find(t => away >= t[0]), bonus = tier && b.comeback !== prev ? tier[1] : 0;
  const m = b.missions && b.missions.day === dayKey() ? b.missions : {p: {}, claimed: {}}, newM = todaysMissions().filter(x => !m.claimed[x.id]).length;
  const seated = !ctx.local && seatedAt(), achN = ACH.filter(a => (b.ach || {})[a.id]).length;
  const item = (ic, t, d) => '<div class="fr"><b>' + ic + " " + t + "</b><span>" + d + "</span></div>";
  const waiting = [dailyReady(b) ? item("🎡", "Daily wheel", "Day " + dailyDay(b) + " streak bonus is waiting") : "",
    !luckyLeft(b) ? item("🍀", "Lucky bonus", "A free spin is ready") : "",
    newM ? item("🎯", "Missions", newM + " to finish today") : "",
    refillOk(b) ? item("💰", "Free refill", fmt(REFILL.amt) + " chips are ready") : "",
    item("🏅", "Achievements", achN + " of " + ACH.length + " unlocked")].join("");
  ensureChar(ctx.me);
  $("buysheet").innerHTML = '<div class="bs gift wback"><div class="olab">Welcome back</div>' + avHTML(ctx.me, "pf-av") +
    '<h3 id="bsTitle">Good to see you, ' + esc(b.nick || (ctx.local ? "Captain" : "partner")) + "!</h3>" +
    '<div class="sub">You were away ' + awayText(away) + ".</div>" +
    (bonus ? '<div class="cb"><div class="olab">We missed you</div><div class="gamt">+' + fmt(bonus) + '</div><div class="sub">Comeback bonus</div></div>' : "") +
    '<div class="freebar" style="width:100%">' + waiting + "</div>" +
    '<div class="bs-row" style="width:100%">' + (seated && ctx.view === "lobby" ? '<button class="big" data-wb-table="' + seated + '">Back to ' + esc(CFG[seated].name) + "</button>" : "") +
    (bonus ? '<button class="big raise" data-comeback="' + bonus + '">Collect &amp; play</button>' : '<button class="big raise" data-lucky-close>Let\'s play</button>') + "</div></div>";
  ctx.buyFor = null; ctx.pendingComeback = bonus; showSheet(); sfx.chips();
}
function collectComeback(amt) {
  const prev = ctx.seenPrev;
  bankOp(x => { if (x.comeback === prev) return false; x.comeback = prev; x.balance += amt; x.received += amt; })
    .then(ok => { if (ok) { sfx.win(); flash("Comeback bonus: " + fmt(amt) + " free chips added to your bank."); } });
}
function takeComeback() { closeBuy(); }

// first visit: choose a character (and a table name online), then a welcome gift
function openSetup(first) {
  const cur = ctx.avatars[ctx.me], nick = ctx.bank && ctx.bank.nick || "";
  $("buysheet").innerHTML = '<div class="bs setup"><div class="olab">' + (first ? "Welcome aboard" : "Your look") + '</div><h3 id="bsTitle">Choose your character</h3>' +
    '<div class="pick">' + DEFAULT_PICS.map((src, k) => '<button data-pickpic="' + k + '" aria-pressed="' + (cur === src) + '" aria-label="Character ' + (k + 1) + '" style="background-image:url(' + src + ')"></button>').join("") + "</div>" +
    '<button class="mini" data-cmd="pic">Or upload your own photo</button>' +
    (ctx.local ? "" : '<label class="nk">Your name at the table<input id="nick" maxlength="16" value="' + esc(nick) + '" placeholder="Pick a name" autocomplete="off"></label>') +
    '<div class="bs-row"><button class="big raise" data-setup-done="' + (first ? 1 : 0) + '">' + (first ? "Continue" : "Done") + "</button></div></div>";
  ctx.buyFor = null; showSheet();
}
function openGift() {
  $("buysheet").innerHTML = '<div class="bs gift"><div class="olab">Welcome gift</div><div class="gico" aria-hidden="true"></div><h3 id="bsTitle">Free chips to get you started</h3>' +
    '<div class="gamt" id="gamt">0</div><div class="sub">Chips are free and just for fun. Come back every day to spin the wheel for more.</div>' +
    '<div class="bs-row"><button class="big raise" data-lucky-close>Collect</button></div></div>';
  ctx.buyFor = null; showSheet(); sfx.chips();
  const t0 = performance.now(), step = now => { const el = $("gamt"); if (!el) return; const t = Math.min(1, (now - t0) / 1200); el.textContent = fmt(Math.round(WELCOME * (1 - Math.pow(1 - t, 3)))); if (t < 1) requestAnimationFrame(step); else sfx.win(); };
  requestAnimationFrame(step);
}
function cleanNick(v) { return String(v || "").replace(/[<>"'`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 16); }

(function intro() {
  let seen = false; try { seen = localStorage.getItem("rb-intro") === "1"; } catch (e) {}
  if (seen) return;
  const el = $("intro"); el.hidden = false;
  $("introGo").addEventListener("click", () => { el.hidden = true; try { localStorage.setItem("rb-intro", "1"); } catch (e) {} openSetup(true); ctx.lobbyKey = ""; render(); });
})();
async function boot() {
  setView("lobby"); loadStep(15, "Shuffling the deck…");
  const privBoot = () => privList();
  const db = window.claude && window.claude.use ? await window.claude.use("db").catch(() => null) : null;
  if (!db) { privBoot(); loadStep(60, "Counting your chips…"); startLocal(); return loadStep(100, "All aboard!"); }
  ctx.db = db; privBoot(); loadStep(30, "Signing you in…");
  ctx.user = await window.claude.use("user").catch(() => null);
  ctx.me = ctx.user ? await ctx.user.id().catch(() => null) : null;
  if (!ctx.me) { ctx.canWrite = false; flash("Sign in to take a seat. You can watch the tables meanwhile."); }
  else { const c = await ctx.user.can("data.write").catch(() => null); ctx.canWrite = c !== false; }
  db.collection("avatars").onSnapshot(qs => {
    const next = {};
    for (const d of qs.docs) { const v = d.data(); if (v && typeof v.img === "string" && v.img.length < 200000 && PIC_RE.test(v.img)) next[d.id] = v.img; }
    ctx.avatars = next; applyAvatars(); ctx.dockKey = ""; ctx.lobbyKey = ""; render();
  }, () => {});
  db.collection("bank").onSnapshot(qs => {
    const next = {}; for (const d of qs.docs) next[d.id] = d.data();
    ctx.banks = next; ctx.lobbyKey = ""; if (ctx.view === "lobby") render();
  }, () => {});
  let firstSeen = 0; const firstDone = new Promise(ok => { setTimeout(ok, 3500); boot.ok = ok; });
  for (const cfg of TABLES) {
    let first = true;
    db_table(cfg.id).onSnapshot(snap => {
      const T = snap.exists ? sanT(snap.data()) : null;
      if (T) ctx.tables[cfg.id] = Object.assign({}, T, {id: cfg.id, sb: cfg.sb, bb: cfg.bb, minBuy: cfg.minBuy, maxBuy: cfg.maxBuy});
      else delete ctx.tables[cfg.id];
      if (first) { first = false; if (++firstSeen === TABLES.length) boot.ok(); }
      if (T) applyCredits(cfg.id, ctx.tables[cfg.id]);
      if (cfg.id === ctx.tableId && !ctx.isHost) { ctx.T = ctx.tables[cfg.id] || null; ctx.pending = false; if (ctx.T) decryptMine(); }
      render();
    }, () => {});
  }
  if (ctx.canWrite) {
    try {
      const kref = db.doc("data/users/" + ctx.me + "/keys"); const ks = await kref.get();
      if (ks.exists && ks.data().priv) ctx.keys = ks.data();
      else { const k = await genKeys(); await kref.set(k); ctx.keys = k; }
    } catch (e) { ctx.canWrite = false; }
  }
  if (ctx.canWrite) {
    const bref = db.doc("bank/" + ctx.me);
    try {
      const bs = await bref.get();
      if (bs.exists && typeof bs.data().balance === "number") ctx.bank = clone(bs.data());
      else { ctx.bank = {balance: WELCOME, received: WELCOME, applied: {}, at: Date.now()}; await bref.set(ctx.bank); flash("Welcome! You have " + fmt(WELCOME) + " free chips to start."); }
    } catch (e) { ctx.bank = null; }
    bref.onSnapshot(snap => { if (snap.exists && !snap.metadata.hasPendingWrites) { ctx.bank = clone(snap.data()); renderBank(); } }, () => {});
    renderBank(); markSeen();
  }
  loadStep(75, "Finding open tables…");
  await firstDone;
  loadStep(100, "All aboard!");
  for (const [id, T] of Object.entries(ctx.tables)) applyCredits(id, T);
  const here = ctx.me && seatedAt();
  readInviteHash();
  if (here && !ctx.pendingJoin) attach(here); else render();
}
addEventListener("resize", () => render());
boot();
})();
</script>
