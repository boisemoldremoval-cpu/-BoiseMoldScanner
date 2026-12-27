// A small point-and-click engine: rooms, walking, verbs, inventory, speech, saves, sound.
"use strict";
const $ = id => document.getElementById(id);
const KEY = "leftovers-of-tomorrow-1";
const VERBS = [["look", "Look at"], ["talk", "Talk to"], ["take", "Pick up"], ["use", "Use"], ["give", "Give"]];
const fresh = () => ({ hero: "mags", at: { mags: ["lobby", 420], dewey: ["parlor", 760], gus: ["pantry", 760] }, inv: { mags: [], dewey: [], gus: [] }, f: {}, rule: "wander", started: false });

let S = fresh(), verb = null, held = null, busy = false, playing = false, hover = null, fast = false, muted = false;
let view = null, cast = [], skip = null, camX = 0, walkers = {}, talking = null;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

const has = i => Object.values(S.inv).some(v => v.includes(i));
const holder = i => Object.keys(S.inv).find(h => S.inv[h].includes(i));
const room = () => view || S.at[S.hero][0];
const val = v => typeof v === "function" ? v(S) : v;
const spots = () => ROOM[room()].spots.filter(p => !p.if || p.if(S));
const wait = ms => new Promise(r => setTimeout(r, fast ? 0 : ms));

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
function set(f) { S.f[f] = true; draw(); save(); }
function give(h, i) { S.inv[h].push(i); sfx("pick"); draw(); save(); }
function lose(i) { for (const h in S.inv) S.inv[h] = S.inv[h].filter(x => x !== i); held = null; draw(); save(); }

// ---------- drawing
function shape(who, extra) { return CH[who].draw(extra); }
function draw() {
  const r = room(), R = ROOM[r];
  $("bg").innerHTML = BG[r](S);
  const order = spots().slice().sort((a, b) => (a.under ? 0 : 1) - (b.under ? 0 : 1));
  $("spots").innerHTML = order.map(p => {
    const a = val(p.actor), b = val(p.box);
    let s = p.art ? p.art(S) : "";
    if (a) { const h = CH[a[0]].h, wd = a[0] === "moldred" ? 150 : a[0] === "kevin" ? 110 : 60; s += `<g transform="translate(${a[1]} ${a[2]}) scale(${a[3]})"><rect x="${-wd}" y="${-h}" width="${wd * 2}" height="${h}" fill="transparent"/><g class="actor idle" data-who="${a[0]}">${shape(a[0], a[4])}</g></g>`; }
    if (b) s += `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="transparent"/>`;
    return `<g class="spot" data-id="${p.id}" tabindex="0" role="button" aria-label="${val(p.name)}">${s}</g>`;
  }).join("");
  const here = cast.length ? cast.map((h, i) => [h, 210 + i * 105]) : view ? [] : [[S.hero, S.at[S.hero][1]]];
  $("actors").innerHTML = here.map(([h, x]) => `<g class="hero" data-h="${h}" transform="translate(${x} 446)"><g class="flip"><g class="actor" data-who="${h}">${shape(h)}</g></g></g>`).join("");
  $("fog").innerHTML = R.era === "2285" && !S.f.cactus ? fog(r === "throne" ? 1 : .6) : "";
  $("place").textContent = `${R.era}: ${R.name}`;
  if (cast.length || view) camX = 480;
  ui(); camera(true);
}
function ui() {
  $("verbs").innerHTML = VERBS.map(([v, n]) => `<button data-v="${v}" class="${verb === v ? "on" : ""}">${n}</button>`).join("");
  $("inv").innerHTML = S.inv[S.hero].map(i => `<button class="item ${held === i ? "on" : ""}" data-i="${i}" aria-label="${ITEM[i][0]}" title="${ITEM[i][0]}"><svg viewBox="0 0 64 64">${ICON[i]}</svg></button>`).join("") || `<p class="empty">${HERO[S.hero].name}'s pockets are empty.</p>`;
  $("heroes").innerHTML = Object.keys(HERO).map(h => { const H = CH[h], y = -H.h; return `<button data-h="${h}" class="${S.hero === h ? "on" : ""}" style="--c:${HERO[h].col}"><svg viewBox="-52 ${y - 4} 104 104">${shape(h)}</svg><b>${HERO[h].name}</b><span>${HERO[h].era}</span></button>`; }).join("");
  $("goals").innerHTML = GOALS.map(([t, ok]) => `<li class="${ok(S) ? "done" : ""}">${t}</li>`).join("");
  line();
}
function line() {
  const name = hover ? val(hover.name) : "";
  const v = verb || (hover ? val(hover.v) : null);
  let t = "";
  if (held) t = `${verb === "give" ? "Give" : "Use"} ${ITEM[held][0]} ${verb === "give" ? "to" : "on"} ${name || "..."}`;
  else if (v) t = `${VERBS.find(x => x[0] === v)[1]} ${name || "..."}`;
  else t = "Tap anything, or pick a verb first";
  $("line").textContent = t;
}

// ---------- camera, stage size, talk bubble
const st = () => $("stage").getBoundingClientRect();
function camera(snap) {
  const b = $("stagewrap").getBoundingClientRect(), a = Math.min(2, b.width / b.height), vw = 480 * a;
  $("stage").style.width = Math.round(b.height * a) + "px";
  let want = talking && (cast.length || view || vw < 700) ? spotX(talking) : view || cast.length ? 480 : S.at[S.hero][1];
  want = Math.max(vw / 2, Math.min(960 - vw / 2, want));
  camX = snap && !talking && !view ? want : camX + (want - camX) * (fast ? 1 : .09);
  camX = Math.max(vw / 2, Math.min(960 - vw / 2, camX));
  $("svg").setAttribute("viewBox", `${camX - vw / 2} 0 ${vw} 480`);
  if (talking) { const s = $("say"), k = b.height / 480, sx = (spotX(talking) - camX + vw / 2) * k, w = s.offsetWidth, top = headY(talking) * k; s.style.left = Math.max(8, Math.min(vw * k - w - 8, sx - w / 2)) + "px"; s.style.top = Math.max(6, top - s.offsetHeight - 6) + "px"; }
}
function place(who) {
  const i = cast.indexOf(who); if (i >= 0) return [210 + i * 105, 446, 1];
  const p = spots().find(q => q.actor && val(q.actor)[0] === who); if (p) { const a = val(p.actor); return a.slice(1, 4); }
  return who === S.hero && !view ? [S.at[who][1], 446, 1] : [480, 240, .3];
}
const spotX = who => place(who)[0];
const headY = who => { const [, y, k] = place(who); return y - CH[who].h * k; };

async function say(who, text) {
  if (fast) { log.push(`${who}: ${text}`); return; }
  talking = who; const s = $("say");
  s.textContent = text; s.style.color = CH[who].color; s.hidden = false;
  $("live").textContent = `${HERO[who]?.name || NAMES[who]}: ${text}`;
  document.querySelectorAll(`.actor[data-who="${who}"]`).forEach(e => e.classList.add("talk"));
  camera(); babble(CH[who].pitch, text.length);
  await new Promise(r => { const t = setTimeout(r, 1300 + text.length * 58); skip = () => { clearTimeout(t); r(); }; });
  skip = null; talking = null; s.hidden = true;
  document.querySelectorAll(".talk").forEach(e => e.classList.remove("talk"));
  await wait(110);
}
const log = [];

function choose(opts) {
  return new Promise(done => {
    if (fast && choose.pick) { const o = choose.pick(opts); return done(o[1]()); }
    const c = $("choices"); c.innerHTML = opts.map((o, i) => `<button data-c="${i}"></button>`).join("");
    [...c.children].forEach((b, i) => { b.textContent = opts[i][0]; b.onclick = async () => { c.hidden = true; if (!opts[i].quiet) await say(S.hero, opts[i][0]); done(await opts[i][1]()); }; });
    c.hidden = false; c.firstChild.focus({ preventScroll: true });
  });
}
async function cut(r, title, fn, people = []) {
  const card = async t => { if (fast) return; $("card").textContent = t; $("card").classList.add("show"); sfx("whoosh"); await wait(1500); $("card").classList.remove("show"); };
  if (title) { const p = card(title); await wait(400); view = r; cast = people; draw(); await p; }
  await fn(); view = null; cast = []; draw();
}

// ---------- walking and acting
async function walk(x) {
  const h = S.hero, at = S.at[h]; if (Math.abs(at[1] - x) < 4) return;
  if (fast || still) { at[1] = x; draw(); return; }
  const el = $("actors").querySelector(".hero"), flip = el.querySelector(".flip"), L = el.querySelector(".legL"), R = el.querySelector(".legR"), A = el.querySelector(".actor");
  const dir = x > at[1] ? 1 : -1; flip.setAttribute("transform", `scale(${dir} 1)`);
  const from = at[1], t0 = performance.now(), dur = Math.abs(x - from) / .42, id = walkers[h] = {};
  await new Promise(done => { const f = t => {
    const k = Math.min(1, (t - t0) / dur); at[1] = from + (x - from) * k;
    const w = h === "mags" ? .5 : 1, a = Math.sin((t - t0) / 75) * 26 * w;
    el.setAttribute("transform", `translate(${at[1]} ${446 - Math.abs(Math.sin((t - t0) / 75)) * 7 * w})`);
    L.style.transform = `rotate(${a}deg)`; R.style.transform = `rotate(${-a}deg)`; A.style.transform = `rotate(${h === "mags" ? 5 : Math.sin((t - t0) / 150) * 3}deg)`;
    if (k < 1 && walkers[h] === id && el.isConnected) requestAnimationFrame(f); else { L.style.transform = R.style.transform = A.style.transform = ""; el.setAttribute("transform", `translate(${at[1]} 446)`); done(); } }; requestAnimationFrame(f); });
}
async function go(r, x) { sfx("door"); S.at[S.hero] = [r, x]; draw(); save(); }

const SHRUG = {
  take: { mags: ["That's not going in my apron.", "I lift. I don't lift that."], dewey: ["I tried. It stayed.", "Too heavy, or I'm too sleepy."], gus: ["What if it belongs to someone?", "I'd rather not touch that. Or anything."] },
  talk: { mags: ["It's giving me the silent treatment.", "Tough crowd."], dewey: ["We had a nice chat. I did most of it.", "It says hi."], gus: ["I got nervous and forgot what to say.", "It's ignoring me. I'm used to it."] },
  use: { mags: ["Nope. Not even with elbow grease.", "I've got a better idea. I just don't know it yet."], dewey: ["I waved my hands at it. No magic.", "Hmm. Nope. Pretty, though."], gus: ["That seems like how accidents start.", "I'd need a permit for that."] },
  look: { mags: ["Yep. That's a thing."], dewey: ["I see it. It sees me."], gus: ["I don't like how it's just sitting there."] },
  give: { mags: ["I've got nothing for it but attitude."], dewey: ["It already has my friendship."], gus: ["I don't think it wants anything from me."] }
};
const shrug = v => { const a = SHRUG[v][S.hero]; return a[Math.floor(Math.random() * a.length)]; };

async function act(v, id, item) {
  if (busy) return; busy = true; document.body.classList.add("busy");
  try {
    const p = spots().find(q => q.id === id), h = S.hero; if (!p) return;
    await walk(val(p.x));
    if (item && id === "fridge") { await sendMenu(item); return; }
    if (item) { const f = DO[`use ${item} ${id}`]; if (f) await f(h, S); else await say(h, p.actor && id !== "linda" ? `I don't think ${val(p.name)} wants my ${ITEM[item][0]}.` : shrug("use")); return; }
    const f = DO[`${v} ${id}`]; if (f) await f(h, S); else await say(h, shrug(v));
  } finally { verb = held = null; hover = null; busy = false; document.body.classList.remove("busy"); ui(); save(); }
}
async function sendMenu(item) {
  const others = Object.keys(HERO).filter(k => k !== S.hero);
  const o = others.map(k => Object.assign([`Send the ${ITEM[item][0]} to ${HERO[k].name} (${HERO[k].era})`, async () => sendTo(item, k)], { quiet: 1 }));
  await choose([...o, Object.assign(["Keep it", async () => {}], { quiet: 1 })]);
}
async function sendTo(item, k) { lose(item); sfx("zap"); S.inv[k].push(item); draw(); save(); if (!still && !fast) { $("flash").classList.add("go"); await wait(450); $("flash").classList.remove("go"); } await say(S.hero, `Special delivery for ${HERO[k].name}!`); }

function nextStep() { return STEP.find(q => !q.ok(S)); }
async function hint() {
  const q = nextStep(); if (!q) return say("prof", "You've done everything! Go take a bow.");
  if (q.item && holder(q.item) !== q.by) return say("prof", `${HERO[holder(q.item)].name} has the ${ITEM[q.item][0]}, but ${HERO[q.by].name} is the one who needs it. Send it through the fridge!`);
  return say("prof", q.hint);
}
function hintBox() {
  const q = nextStep(); if (!q) return "You've done everything!";
  return q.item && holder(q.item) !== q.by ? `${HERO[holder(q.item)].name} has the ${ITEM[q.item][0]}. ${HERO[q.by].name} needs it, so send it through the fridge.` : q.hint;
}

// ---------- sound: everything is synthesized
let ac = null, musicTimer = 0, beat = 0;
function tone(f, t, d, type = "square", v = .05, to) { if (!ac || muted || fast) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0005, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); }
function babble(p, n) { for (let i = 0; i < Math.min(14, n / 4); i++) tone(p * (1 + ((i * 7) % 5) / 12), i * .085, .06, "triangle", .06); }
function sfx(k) { ({ pick: () => [523, 659, 880].forEach((f, i) => tone(f, i * .07, .12)), bell: () => { tone(1760, 0, 1.1, "sine", .14); tone(2640, 0, .7, "sine", .06); }, zap: () => tone(180, 0, .45, "sawtooth", .06, 1900), thud: () => tone(130, 0, .35, "triangle", .25, 40), coin: () => { tone(988, 0, .08); tone(1319, .08, .3); }, ouch: () => tone(900, 0, .3, "square", .06, 220), splash: () => [700, 500, 900, 400].forEach((f, i) => tone(f, i * .05, .16, "sine", .1, f / 2)), door: () => tone(220, 0, .16, "triangle", .12, 140), whoosh: () => tone(120, 0, .8, "sine", .12, 900), fanfare: () => [523, 523, 659, 784, 659, 1047].forEach((f, i) => tone(f, i * .12, .22, "square", .06)) })[k]?.(); }
const TUNES = { "Today": [[0, 7, 4, 7], [0, 4, 7, 9, 7, 4, 2, -1], 196, .24, "triangle"], "1885": [[0, 7, 0, 7], [7, -99, 9, 7, 4, -99, 2, 0], 174, .28, "square"], "2285": [[0, 0, 6, 5], [12, 11, -99, 6, 8, -99, 3, 2], 130, .31, "sawtooth"] };
function music() {
  if (ac && !muted && playing && !document.hidden) { const [b, m, root, step, type] = TUNES[ROOM[room()].era], bar = Math.floor(beat / 8) % 4, sh = [0, 5, 7, 0][bar], n = m[(beat + bar * 3) % 8];
    if (beat % 2 === 0) tone(root / 2 * 2 ** ((b[(beat / 2) % 4] + sh) / 12), 0, .2, "triangle", .07);
    if (n > -50 && (beat + bar) % 5) tone(root * 2 * 2 ** ((n + sh) / 12), 0, .14, type, type === "triangle" ? .03 : .012);
    beat++; musicTimer = setTimeout(music, step * 1000); } else musicTimer = setTimeout(music, 400);
}
function audio() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); music(); } catch (e) { ac = null; } }

// ---------- input
$("spots").addEventListener("click", e => { const g = e.target.closest(".spot"); if (!g || busy) return; e.stopPropagation(); hit(g.dataset.id); });
$("spots").addEventListener("keydown", e => { const g = e.target.closest(".spot"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); if (skip) skip(); else hit(g.dataset.id); } });
function hit(id) { if (!playing || busy) return; const p = spots().find(q => q.id === id); hover = p; if (verb === "give" && !held) verb = null; line(); act(verb || val(p.v), id, held); }
const over = e => { const g = e.target.closest?.(".spot"); hover = g ? spots().find(q => q.id === g.dataset.id) : null; if (!busy) line(); };
$("svg").addEventListener("pointermove", over); $("spots").addEventListener("focusin", over);
$("stage").addEventListener("click", async e => {
  if (skip) { skip(); return; } if (busy || !playing) return;
  const b = $("svg").getBoundingClientRect(), v = $("svg").viewBox.baseVal; await walk(Math.max(60, Math.min(900, v.x + (e.clientX - b.left) / b.width * v.width))); save();
});
$("spots").addEventListener("pointerdown", e => { if (skip) { e.stopPropagation(); } });
$("panel").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b || busy || !playing) return;
  if (b.dataset.v) { verb = verb === b.dataset.v ? null : b.dataset.v; if (!["use", "give"].includes(verb)) held = null; ui(); }
  else if (b.dataset.i) { const i = b.dataset.i; if (verb === "look") { verb = null; ui(); busy = true; await say(S.hero, ITEM[i][1]); busy = false; } else { held = held === i ? null : i; if (verb !== "give") verb = held ? "use" : null; ui(); } }
  else if (b.dataset.h) { if (S.hero !== b.dataset.h) { S.hero = b.dataset.h; verb = held = hover = null; sfx("whoosh"); draw(); save(); } }
});
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (skip) skip(); else if (!$("menu").hidden) $("menu").hidden = true; else if (!busy) { verb = held = null; ui(); } }
  if (e.key === " " && skip) { e.preventDefault(); skip(); }
  if (/^[1-3]$/.test(e.key) && playing && !busy) document.querySelectorAll("#heroes button")[e.key - 1].click();
});
$("sound").onclick = () => { muted = !muted; $("sound").textContent = muted ? "Sound off" : "Sound on"; audio(); };
$("menuBtn").onclick = () => { $("hintText").textContent = ""; $("restart").textContent = "Start over"; $("menu").hidden = false; $("menuClose").focus(); };
$("menuClose").onclick = () => $("menu").hidden = true;
$("hintBtn").onclick = () => $("hintText").textContent = hintBox();
$("restart").onclick = () => { if ($("restart").textContent !== "Really start over?") { $("restart").textContent = "Really start over?"; return; } if (busy) { $("restart").textContent = "Finish the scene first"; return; } $("menu").hidden = true; S = fresh(); save(); begin(true); };
$("play").onclick = () => begin(true); $("cont").onclick = () => begin(false);
$("again").onclick = () => { $("end").hidden = true; S = fresh(); save(); begin(true); };

async function begin(isNew) {
  audio(); $("title").hidden = true; $("end").hidden = true; playing = true; verb = held = null;
  if (!isNew) { draw(); return; }
  S = fresh(); S.started = true; draw(); save(); busy = true; document.body.classList.add("busy");
  try { await INTRO(); } finally { busy = false; document.body.classList.remove("busy"); draw(); save(); }
}
function ending() { S = fresh(); save(); playing = false; $("end").hidden = false; $("again").focus(); }

function start(d) {
  let saved = d && d.S; if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saved = null; }
  if (saved && saved.started && saved.at && saved.inv) { S = Object.assign(fresh(), saved); $("cont").hidden = false; $("play").textContent = "New game"; }
  $("poster").innerHTML = `<rect width="960" height="480" fill="#5fae3a"/>` + [...Array(16)].map((_, i) => `<path d="M480 250L${480 + 1100 * Math.cos(i * Math.PI / 8)} ${250 + 1100 * Math.sin(i * Math.PI / 8)}L${480 + 1100 * Math.cos((i + .5) * Math.PI / 8)} ${250 + 1100 * Math.sin((i + .5) * Math.PI / 8)}Z" fill="#8fdc4a"/>`).join("") + F("M0 400Q480 340 960 400V480H0Z", "#7a2fb5") + G(480, 425, 1.02, CH.moldred.draw()) + G(150, 474, 1.15, CH.gus.draw()) + G(800, 470, 1.15, CH.mags.draw()) + G(280, 478, .95, CH.dewey.draw()) + G(690, 478, .8, CH.colonel.draw());
  draw(); if (d && d.playing) { $("title").hidden = true; playing = true; }
  (function loop() { camera(); requestAnimationFrame(loop); })();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, playing }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
