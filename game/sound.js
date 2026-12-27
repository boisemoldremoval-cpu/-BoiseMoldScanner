// Recorded voices, effects and music. Everything is stored as text inside small script files, so
// it also works when the game is opened straight from a folder. Simple synth sounds fill any gap.
"use strict";
let ac = null, master = null, voiceBus = null, fxBus = null, musicBus = null, meter = null, muted = false;
const bufs = {}, chunkWait = {}, vdata = {}, vidx = new Map(typeof VOICES === "string" ? VOICES.split(",").map(q => [q.slice(0, 8), q.slice(8)]) : []), lineHash = s => { let v = 2166136261; for (const c of s) v = Math.imul(v ^ c.codePointAt(0), 16777619) >>> 0; return v.toString(16).padStart(8, "0"); };
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, load = f => new Promise(done => { const s = document.createElement("script"); s.src = "audio/" + f; s.onload = () => done(true); s.onerror = () => done(false); document.head.append(s); });
function VOICE(o) { Object.assign(vdata, o); }
const tracks = {}; function MUSIC(k, b) { tracks[k] = b; }
const chunk = n => chunkWait[n] ||= load(`voice-${n}.js`);
function audio() {
  if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
  const bus = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.connect(ac.destination); master = bus(muted ? 0 : 1, lim); voiceBus = bus(1.15, master); fxBus = bus(.5, master); musicBus = bus(.24, master); meter = ac.createAnalyser(); meter.fftSize = 1024; voiceBus.connect(meter);
  if (typeof SOUNDS === "object") for (const k in SOUNDS) ac.decodeAudioData(bytes(SOUNDS[k])).then(b => bufs[k] = b, () => {}); for (const k of ["today", "1885", "2285"]) load(`music-${k}.js`).then(ok => ok && ac.decodeAudioData(bytes(tracks[k])).then(b => { bufs["m" + k] = b; tracks[k] = 1; tune(); }, () => {})); }
function sound(k, v = 1, rate = 1, x = 0) { if (!ac || muted || fast || !bufs[k]) return false; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner?.(); s.buffer = bufs[k]; s.playbackRate.value = rate; g.gain.value = v; if (p) { p.pan.value = clamp(x, -.8, .8); s.connect(g).connect(p).connect(fxBus); } else s.connect(g).connect(fxBus); s.start(); return true; }
function tone(f, t, d, type = "square", v = .05, to) { if (!ac || muted || fast) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(.0005, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0005, s + d); o.connect(g).connect(master); o.start(s); o.stop(s + d + .02); }
function sfx(k) { // also gives people a reaction to the big ones
  if (k === "ouch") anim(S.hero, "jump"); else if (k === "zap" && busy) anim(S.hero, "jolt"); else if (k === "fanfare" && can()) allActors().forEach((A, i) => setTimeout(() => A.move("hop"), i * 90)); else if (k === "thud") shake();
  if (k === "fanfare") { [523, 523, 659, 784, 659, 1047].forEach((f, i) => { tone(f, i * .12, .22, "triangle", .11); tone(f * .75, i * .12, .22, "triangle", .07); tone(f * 2, i * .12, .16, "sine", .03); }); return; }
  if (!sound(k, { thud: 1.2, step1: .4 }[k] || .9, 1 + (Math.random() - .5) * .06)) ({ pick: () => [523, 659, 880].forEach((f, i) => tone(f, i * .07, .12, "triangle")), bell: () => tone(1760, 0, 1.1, "sine", .14), zap: () => tone(180, 0, .45, "sawtooth", .05, 1900), thud: () => tone(130, 0, .35, "triangle", .2, 40), coin: () => tone(988, 0, .2), ouch: () => tone(900, 0, .3, "triangle", .08, 220), door: () => tone(220, 0, .16, "triangle", .1, 140) })[k]?.(); }
const HARD = { lobby: 1, parlor: 1, cellar: 1, rink: 1, kitchen: 1, museum: 1, bistro: 1, pantry: 1 }; function footfall(h, run) { const w = HARD[S.at[h][0]]; sound(w ? "step" + (1 + Math.floor(Math.random() * 3)) : "soft" + (1 + Math.floor(Math.random() * 2)), run ? .5 : .32, { mags: .82, gus: 1.18, dewey: .95 }[h] * (1 + Math.random() * .1)); }

// ---------- music follows the century, room sounds follow the room
let playingTune = null, amb = null; function fade(n, v, t = 1.2) { if (!n) return; const g = n.g.gain, c = ac.currentTime; g.cancelScheduledValues(c); g.setValueAtTime(g.value, c); g.linearRampToValueAtTime(v, c + t); if (!v) n.s.stop(c + t + .1); }
function loopOf(k, bus, v) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[k]; s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(); const n = { s, g, k }; fade(n, v); return n; }
function tune() { if (!ac) return; const k = "m" + (ROOM[room()].era === "Today" ? "today" : ROOM[room()].era); if (playingTune?.k === k || !bufs[k]) return; fade(playingTune, 0); playingTune = loopOf(k, musicBus, 1); }
function place_(r) { if (!ac || fast) return; tune(); const k = { kitchen: "boil", cellar: "hum" }[r]; if (amb?.k === k) return; fade(amb, 0, .6); amb = k && bufs[k] ? loopOf(k, fxBus, .3) : null; }
const duck = on => { if (ac) musicBus.gain.setTargetAtTime(on ? .1 : .24, ac.currentTime, .18); };
function setMute(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .03); }
document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend?.() : ac.resume?.(); });

// ---------- voices
const LIKE = [[/^What would I do with .*\? Wear it\?$/, "What would I do with that? Wear it?"], [/^I don't think .* wants my .*\.$/, "I don't think they want that."], [/^.* has the .*, but .* needs it\. Drop it on .*'s picture\.$/, "Somebody else is holding the thing you need. Drop it on their picture."]];
const LOUD = { moldred: 2, baron: 2.1, docent: 1.3 }; // the echoey voices were recorded quieter
let speaking = null; async function speak(who, text) { // resolves to the clip's length in milliseconds, or 0
  if (!ac || fast) return 0; const tok = speaking = { stop() {} }; let k = lineHash(who + "|" + text); if (!vidx.has(k)) { const q = LIKE.find(([r]) => r.test(text)); if (q) k = lineHash(who + "|" + q[1]); } const n = vidx.get(k); if (n === undefined) return 0;
  await Promise.race([chunk(n), new Promise(r => setTimeout(r, 2500))]); const nx = String(+n + 1).padStart(2, "0"); if (vdata[k] && !chunkWait[nx] && [...vidx.values()].includes(nx)) chunk(nx); if (!vdata[k] || speaking !== tok) return 0; let b; try { b = await ac.decodeAudioData(bytes(vdata[k])); } catch (e) { return 0; } if (speaking !== tok) return 0;
  const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = LOUD[who] || 1; s.connect(g).connect(voiceBus); duck(true); s.start(); tok.on = 1; tok.stop = () => { tok.on = 0; try { s.stop(); } catch (e) { /* already over */ } }; s.onended = () => tok.on = 0; return b.duration * 1000; }
function hush() { speaking?.stop(); speaking = null; duck(false); }
const wave = new Uint8Array(1024), spec = new Uint8Array(512); let lastV = 0; function mouthNow() { // pick a mouth shape from what the voice is doing right now
  if (!speaking?.on || !meter) return -1; meter.getByteTimeDomainData(wave); let e = 0; for (const v of wave) e += (v - 128) ** 2; e = Math.sqrt(e / 1024) / 128; if (e < .012) return lastV = 4; meter.getByteFrequencyData(spec); let lo = 0, mid = 0, hi = 0; for (let i = 4; i < 18; i++) lo += spec[i]; for (let i = 18; i < 50; i++) mid += spec[i]; for (let i = 80; i < 200; i++) hi += spec[i]; lo /= 14; mid /= 32; hi /= 120; const v = hi > mid * .82 ? 3 : e > .13 ? 1 : lo > mid * 1.5 ? 2 : e > .05 ? 5 : 3; return lastV = v; }
const babble = (p, n) => { for (let i = 0; i < Math.min(16, n / 4); i++) tone(p * (1 + ((i * 7) % 5) / 11), i * .085, .07, "triangle", .05, p * (1 + ((i * 3) % 4) / 14)); };
