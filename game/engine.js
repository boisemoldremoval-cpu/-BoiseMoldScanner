// The point-and-click engine: layered scenes, camera, walking, verbs, inventory, speech, saves, sound.
"use strict";
const $ = id => document.getElementById(id), KEY = "leftovers-of-tomorrow-1", VW = 1280;
const VERBS = [["look", "Look at"], ["talk", "Talk to"], ["take", "Pick up"], ["use", "Use"], ["give", "Give"]];
const fresh = () => ({ v: 2, hero: "mags", at: { mags: ["lobby", 520, 432], dewey: ["parlor", 1010, 430], gus: ["pantry", 1000, 430] }, inv: { mags: [], dewey: [], gus: [] }, f: {}, gags: {}, chap: 1, rule: "wander", started: false });
let S = fresh(), verb = null, held = null, busy = false, playing = false, hover = null, fast = false, muted = false;
let view = null, cast = [], skip = null, talking = null, walkTok = null, pointer = null, dragged = false, playT = 0;
const cam = { x: 0, z: 1, ox: 480, oy: 240, shake: 0 }, size = { w: 960, h: 480, k: 1, vw: 960 };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, log = [], cache = {};

const has = i => Object.values(S.inv).some(v => v.includes(i)), holder = i => Object.keys(S.inv).find(h => S.inv[h].includes(i));
const room = () => view || S.at[S.hero][0], val = v => typeof v === "function" ? v(S) : v;
const spots = () => ROOM[room()].spots.filter(p => !p.if || p.if(S)), wait = ms => fast ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), depth = y => .8 + (y - 380) / 75 * .3;
const spotZ = p => p.z ?? (p.actor ? val(p.actor)[2] : val(p.box)[1] + val(p.box)[3]);

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
function set(f) { S.f[f] = true; draw(); save(); }
function give(h, i) { S.inv[h].push(i); sfx("pick"); draw(); fly(i, h); save(); }
function lose(i) { for (const h in S.inv) S.inv[h] = S.inv[h].filter(x => x !== i); held = null; draw(); save(); }
function shake() { cam.shake = 1; }
function gag(id) { if (S.gags[id]) return; S.gags[id] = 1; save(); toast(`Silly thing ${Object.keys(S.gags).length} of ${Object.keys(GAGS).length}: ${GAGS[id]}`); }
function toast(t) { if (fast) return; const e = $("toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 2600); }

// ---------- drawing
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } }
const heroG = (h, x, y) => `<g class="hero" data-h="${h}" data-z="${y}" transform="translate(${x} ${y}) scale(${depth(y)})">${SH(4, 0, 50, 9, .34)}<g class="flip"><g class="actor idle" data-who="${h}">${CH[h].draw()}</g></g></g>`;
function draw() {
  const r = room(), [far, main, fore] = BG[r](S);
  const list = spots().map(p => {
    const a = val(p.actor), b = val(p.box); let s = p.art ? p.art(S) : "";
    if (a) { const h = CH[a[0]].h, wd = { moldred: 150, kevin: 110, upper: 96, ham: 100, heel: 104 }[a[0]] || 62; s += `<g transform="translate(${a[1]} ${a[2]}) scale(${a[3]})">${SH(0, 0, wd * .82, 11, .34)}<rect x="${-wd}" y="${-h}" width="${wd * 2}" height="${h}" fill="transparent"/><g class="actor idle" data-who="${a[0]}">${CH[a[0]].draw(a[4])}</g></g>`; }
    if (b) s += `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="transparent"/>`;
    return [spotZ(p), `<g class="spot" data-id="${p.id}" data-z="${spotZ(p)}" transform="translate(${p.o || 0} 0)" tabindex="0" role="button" aria-label="${val(p.name)}">${s}</g>`];
  });
  if (cast.length) cast.forEach((h, i) => list.push([440 + i, heroG(h, castX(i), 442)]));
  else if (!view) { const [, x, y] = S.at[S.hero]; list.push([y, heroG(S.hero, x, y)]); }
  list.sort((a, b) => a[0] - b[0]);
  put("far", far); put("main", main); put("fore", fore); put("play", list.map(l => l[1]).join(""));
  put("fog", ROOM[r].era === "2285" && !S.f.cactus ? N(9, i => `<ellipse cx="${i * 160}" cy="${300 + rnd(i) * 150}" rx="${190 + rnd(i + 4) * 90}" ry="${44 + rnd(i + 8) * 26}" fill="${glow("fogg", "#baf57a", .85)}"/>`) : "");
  const m = MOOD[r]; $("mood").style.background = `radial-gradient(ellipse 75% 85% at 50% 42%, ${m[0]}1c 0%, transparent 45%, ${m[1]}b0 118%)`;
  $("rift").hidden = !(S.f.fixed && !S.f.sandwich); $("place").textContent = `${ROOM[r].era}: ${ROOM[r].name}`;
  if (draw.r !== r + S.hero) { draw.r = r + S.hero; air(r); cam.x = aim(); cam.z = 1; }
  ui(); if (talking) mark(talking);
}
const castX = i => 400 + i * 116;
function ui() {
  put("verbs", VERBS.map(([v, n]) => `<button data-v="${v}" class="${verb === v ? "on" : ""}">${n}</button>`).join(""));
  put("inv", S.inv[S.hero].map(i => `<button class="item ${held === i ? "on" : ""}" data-i="${i}" aria-label="${ITEM[i][0]}" title="${ITEM[i][0]}"><svg viewBox="0 0 64 64">${ICON[i]}</svg></button>`).join("") || `<p class="empty">${HERO[S.hero].name}'s pockets are empty.</p>`);
  put("heroes", Object.keys(HERO).map(h => `<button data-h="${h}" class="${S.hero === h ? "on" : ""} ${held && S.hero !== h ? "drop" : ""}" style="--c:${HERO[h].col}"><svg viewBox="-52 ${-CH[h].h - 6} 104 104">${CH[h].draw()}</svg><b>${HERO[h].name}</b><span>${held && S.hero !== h ? "Send" : HERO[h].era}</span></button>`).join(""));
  if ($("defs").dataset.n !== String(DEFS.size)) { $("defs").dataset.n = DEFS.size; $("defs").innerHTML = [...DEFS.values()].join(""); }
  line();
}
function line() {
  const name = hover ? val(hover.name) : "", v = verb || (hover ? val(hover.v) : null);
  $("line").textContent = held ? `${verb === "give" ? "Give" : "Use"} ${ITEM[held][0]} ${verb === "give" ? "to" : "on"} ${name || "..."}` : v ? `${VERBS.find(x => x[0] === v)[1]} ${name || "..."}` : "Tap anything, or pick a verb first";
}

// ---------- camera
function resize() { const b = $("stagewrap").getBoundingClientRect(); size.h = b.height; size.w = Math.min(b.width, b.height * 2.2); size.k = size.h / 480; size.vw = size.w / size.k; $("stage").style.width = size.w + "px"; document.querySelectorAll(".layer").forEach(l => l.style.width = VW * size.k + "px"); const c = $("fx"); c.width = size.w; c.height = size.h; cam.x = aim(); }
function place(who) {
  const i = cast.indexOf(who); if (i >= 0) return [castX(i), 442, depth(442)];
  const p = spots().find(q => q.actor && val(q.actor)[0] === who); if (p) { const a = val(p.actor); return [a[1] + (p.o || 0), a[2], a[3]]; }
  if (who === S.hero && !view) { const [, x, y] = S.at[who]; return [x, y, depth(y)]; }
  return [cam.x + size.vw / 2, 260, .3];
}
function aim() { const x = talking ? place(talking)[0] * .6 + (view ? 640 : S.at[S.hero][1]) * .4 : view ? (cast.length ? 640 : ROOM[view].spots.some(p => p.id === "moldred") ? 900 : 760) : S.at[S.hero][1] + (pointer && !busy ? clamp((pointer[0] / size.w - .5) * 2.6, -1, 1) ** 3 * size.vw * .42 : 0); return clamp(x - size.vw / 2, 0, Math.max(0, VW - size.vw)); }
function camera(dt = 16) {
  const e = 1 - Math.exp(-dt / 190); cam.x += (aim() - cam.x) * e;
  const [tx, ty, tk] = talking ? place(talking) : [cam.x + size.vw / 2, 240, 0], want = talking && !still ? 1.09 : 1;
  cam.z += (want - cam.z) * e * .7; if (talking) { cam.ox += ((tx - cam.x) - cam.ox) * e; cam.oy += (300 - cam.oy) * e; }
  cam.shake *= Math.exp(-dt / 170); const q = still ? 0 : cam.shake * 11, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q, k = size.k;
  $("world").style.transform = `translate(${sx}px,${sy}px) translate(${cam.ox * k * (1 - cam.z)}px,${cam.oy * k * (1 - cam.z)}px) scale(${cam.z})`;
  for (const [id, p] of [["far", .35], ["main", 1], ["play", 1], ["fog", 1.12], ["fore", 1.3]]) $(id).style.transform = `translate3d(${-cam.x * p * k}px,0,0)`;
  if (talking) { const s = $("say"), px = ((tx - cam.x - cam.ox) * cam.z + cam.ox) * k, py = ((ty - (CH[talking].h + 8) * tk - cam.oy) * cam.z + cam.oy) * k; s.style.left = clamp(px - s.offsetWidth / 2, 8, size.w - s.offsetWidth - 8) + "px"; s.style.top = clamp(py - s.offsetHeight, 6, size.h - s.offsetHeight - 6) + "px"; }
}
function look() { // everyone's eyes follow the action
  const f = talking ? place(talking) : pointer && !busy ? [cam.x + pointer[0] / size.k, pointer[1] / size.k + 150] : view ? [640, 400] : S.at[S.hero].slice(1);
  document.querySelectorAll("#play .actor").forEach(a => { const w = a.dataset.who, p = place(w), t = w === talking && !view ? place(S.hero) : f, fl = a.parentNode.dataset.d === "-1" ? -1 : 1; a.style.setProperty("--lx", clamp((t[0] - p[0]) / 60, -3.6, 3.6) * fl + "px"); a.style.setProperty("--ly", clamp((t[1] - p[1]) / 70, -2.5, 2.5) + "px"); });
}

// ---------- particles
let bits = [];
function air(r) { const [k, c, n] = AIR[r]; bits = still ? [] : Array.from({ length: n }, () => ({ k, c, x: Math.random() * VW, y: Math.random() * 480, p: Math.random() * 7, s: .5 + Math.random() })); }
function burst(x, y, c, n = 16) { if (still || fast) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = .05 + Math.random() * .2; bits.push({ k: "pop", c, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .1, s: 1 + Math.random() * 1.6, l: 1 }); } }
function particles(t, dt) {
  const g = $("fx").getContext("2d"); g.clearRect(0, 0, size.w, size.h);
  bits = bits.filter(b => { let a = .5 + Math.sin(t / 700 + b.p) * .4, r = 2 * b.s;
    if (b.k === "pop") { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += .0005 * dt; b.l -= dt / 750; a = b.l; r = 4 * b.s * b.l; if (b.l <= 0) return false; }
    else if (b.k === "ember") { b.y -= .035 * b.s * dt; b.x += Math.sin(t / 500 + b.p) * .4; } else if (b.k === "leaf") { b.y += .025 * b.s * dt; b.x -= .035 * dt; r = 3.4 * b.s; } else if (b.k === "steam") { b.y -= .02 * dt; r = 12 * b.s; a = .07; } else if (b.k === "fly") { b.x += Math.sin(t / 900 + b.p) * .5; b.y += Math.cos(t / 700 + b.p * 2) * .4; } else { b.x += .008 * dt * b.s; b.y += Math.sin(t / 1300 + b.p) * .16; if (b.k === "spore") r = 3 * b.s; }
    if (b.k !== "pop") { b.y = (b.y + 490) % 490; b.x = (b.x + VW) % VW; }
    g.globalAlpha = clamp(a, 0, 1); g.fillStyle = b.c; g.beginPath(); g.ellipse((b.x - cam.x) * size.k, b.y * size.k, r * size.k, r * size.k * (b.k === "leaf" ? .45 : 1), b.p + t / 900, 0, 7); g.fill(); return true; });
}
function fly(i, h) { // the item sails into the pockets
  if (fast || still || view || !playing) return; const [x, y, k] = place(S.hero), from = $("stage").getBoundingClientRect(), to = $(h === S.hero ? "inv" : "heroes").getBoundingClientRect(), sx = from.left + (x - cam.x) * size.k, sy = from.top + (y - 120 * k) * size.k;
  burst(x, y - 130 * k, "#ffe45e"); const e = document.createElement("div"); e.className = "fly"; e.innerHTML = `<svg viewBox="0 0 64 64">${ICON[i]}</svg>`; document.body.append(e);
  e.animate([{ transform: `translate(${sx}px,${sy}px) scale(.4)` }, { transform: `translate(${sx}px,${sy - 90}px) scale(1.7) rotate(-9deg)`, offset: .4 }, { transform: `translate(${sx}px,${sy - 90}px) scale(1.7) rotate(7deg)`, offset: .62 }, { transform: `translate(${to.left + 30}px,${to.top + 30}px) scale(.5)` }], { duration: 1050, easing: "ease-in-out" }).onfinish = () => e.remove();
}

// ---------- talking
function mark(who) { document.querySelectorAll("#play .talk").forEach(e => e.classList.remove("talk")); if (who) document.querySelectorAll(`#play .actor[data-who="${who}"]`).forEach(e => e.classList.add("talk")); }
async function say(who, text) {
  if (fast) { log.push(`${who}: ${text}`); return; }
  talking = who; const s = $("say"); s.textContent = text; s.style.color = CH[who].color; s.hidden = false; $("live").textContent = `${HERO[who]?.name || NAMES[who]}: ${text}`;
  mark(who); camera(); babble(CH[who].pitch, text.length);
  await new Promise(r => { const t = setTimeout(r, 1300 + text.length * 58); skip = () => { clearTimeout(t); r(); }; });
  skip = null; talking = null; s.hidden = true; mark(); await wait(90);
}
function choose(opts) {
  return new Promise(done => {
    if (fast) return done(choose.pick(opts)[1]());
    const c = $("choices"); c.innerHTML = opts.map((o, i) => `<button data-c="${i}"></button>`).join("");
    [...c.children].forEach((b, i) => { b.textContent = opts[i][0]; b.onclick = async () => { c.hidden = true; if (!opts[i].quiet) await say(S.hero, opts[i][0]); done(await opts[i][1]()); }; });
    c.hidden = false; c.firstChild.focus({ preventScroll: true });
  });
}
async function card(t, big) { if (fast) return; const c = $("card"); c.innerHTML = big ? "<small></small><b></b>" : "<b></b>"; if (big) c.firstChild.textContent = big; c.lastChild.textContent = t; c.classList.add("show"); sfx("whoosh"); await Promise.race([wait(big ? 2600 : 1400), new Promise(r => skip = r)]); skip = null; c.classList.remove("show"); }
async function cut(r, title, fn, people = []) { const p = card(title); await wait(380); view = r; cast = people; draw(); await p; await wait(300); await fn(); view = null; cast = []; draw(); }
function pull(word = "PULL!", n = 14) { // tap it as fast as you like; there is no way to fail
  if (fast) return Promise.resolve();
  return new Promise(done => { let c = 0; const m = $("mash"), b = $("mashBtn"); b.textContent = word; $("mashBar").style.width = "0"; m.hidden = false; b.focus();
    b.onclick = () => { c++; $("mashBar").style.width = c / n * 100 + "%"; shake(); tone(220 + c * 45, 0, .1, "square", .06); const who = word === "PULL!" ? "cling" : S.hero, [x, y, k] = place(who); burst(x, y - 110 * k, word === "PULL!" ? "#d8f6ff" : "#ffd98a", 12); const e = document.querySelector(`#play .actor[data-who="${who}"]`); if (e && who === "cling") e.style.transform = `scale(${1 - c / n * .75},1) skewX(${c % 2 ? 9 : -9}deg)`; if (c >= n) { m.hidden = true; b.onclick = null; done(); } }; });
}

// ---------- walking and acting
async function walk(x, y, run) {
  const h = S.hero, at = S.at[h], tok = walkTok = {}, x0 = at[1], y0 = at[2], d = Math.hypot(x - x0, (y - y0) * 1.8); if (d < 5) return true;
  if (fast || still) { at[1] = x; at[2] = y; draw(); return true; }
  const el = $("play").querySelector(".hero"), q = c => el.querySelector(c), flip = q(".flip"), P1 = [".legL", ".legR", ".shinL", ".shinR", ".armL", ".armR", ".actor"].map(q), dir = x > x0 ? 1 : -1;
  flip.setAttribute("transform", `scale(${dir} 1)`); flip.dataset.d = dir; P1[6].classList.remove("idle"); let t0 = performance.now(), gone = 0, last = t0, ph = 0, step = 0;
  return new Promise(done => { const f = t => {
    const dt = Math.min(60, t - last); last = t; const v = run || walk.run ? .78 : .36; gone += v * dt; ph += dt * v / 46; const k = Math.min(1, gone / d), go = walkTok === tok && el.isConnected && S.hero === h;
    if (go) { at[1] = x0 + (x - x0) * k; at[2] = y0 + (y - y0) * k; const w = h === "mags" ? .55 : 1, a = Math.sin(ph) * 30 * w, bob = Math.abs(Math.cos(ph)) * 8 * w, z = depth(at[2]);
      el.setAttribute("transform", `translate(${at[1]} ${at[2]}) scale(${z})`); [a, -a, Math.max(0, -Math.cos(ph)) * 52 * w, Math.max(0, Math.cos(ph)) * 52 * w, -a * .9, a * .9].forEach((r, i) => P1[i].style.transform = `rotate(${r}deg)`);
      P1[6].style.transform = `translateY(${-bob}px) rotate(${h === "mags" ? 6 : 2 + Math.sin(ph) * 2.5}deg) scale(${1 + bob * .002},${1 - (8 - bob) * .003})`;
      if (Math.floor(ph / Math.PI) !== step) { step = Math.floor(ph / Math.PI); tone(h === "mags" ? 300 : 90, 0, .04, "triangle", .03); if (v > .5) burst(at[1] - dir * 14, at[2], "#fff6e0", 3); }
      const sib = [...$("play").children].find(n => n !== el && +n.dataset.z > at[2]) || null; if (el.nextSibling !== sib) $("play").insertBefore(el, sib); }
    if (go && k < 1) return requestAnimationFrame(f);
    P1.forEach(p => p.style.transform = ""); P1[6].classList.add("idle"); walk.run = false; done(go); }; requestAnimationFrame(f); });
}
function face(x) { const f = $("play").querySelector(".hero .flip"); if (f) { const d = x < S.at[S.hero][1] - 4 ? -1 : 1; f.setAttribute("transform", `scale(${d} 1)`); f.dataset.d = d; } }
async function reach() { const a = $("play").querySelector(".hero .armR"); if (fast || still || !a) return; a.style.transition = "transform .16s"; a.style.transform = "rotate(-100deg)"; await wait(230); a.style.transform = ""; }
async function go(r, x) { sfx("door"); await iris(async () => { S.at[S.hero] = [r, x, 420]; draw(); save(); }); }
async function iris(fn) { if (fast || still) return fn(); const i = $("iris"), [x, y] = view ? [cam.x + size.vw / 2, 300] : S.at[S.hero].slice(1), pos = (a, b) => { i.style.left = (a - cam.x) * size.k + "px"; i.style.top = (b - 90) * size.k + "px"; }; pos(x, y); i.className = "on"; i.offsetWidth; i.className = "on shut"; await wait(330); await fn(); const p = view ? [cam.x + size.vw / 2, 300] : S.at[S.hero].slice(1); pos(...p); await wait(60); i.className = "on"; await wait(330); i.className = ""; }

const SHRUG = {
  take: { mags: ["That's not going in my apron.", "I lift. I don't lift that.", "It'd ruin the line of my apron."], dewey: ["I tried. It stayed.", "Too heavy, or I'm too sleepy.", "It's happy where it is."], gus: ["What if it belongs to someone?", "I'd rather not touch that. Or anything.", "I'd have to fill out a form."] },
  talk: { mags: ["It's giving me the silent treatment.", "Tough crowd.", "I've had worse dates."], dewey: ["We had a nice chat. I did most of it.", "It says hi.", "It's shy."], gus: ["I got nervous and forgot what to say.", "It's ignoring me. I'm used to it.", "What if it answers?"] },
  use: { mags: ["Nope. Not even with elbow grease.", "I've got a better idea. I just don't know it yet.", "That's a big ol' no."], dewey: ["I waved my hands at it. No magic.", "Hmm. Nope. Pretty, though.", "My wizard sense says no."], gus: ["That seems like how accidents start.", "I'd need a permit for that.", "I pictured doing it and got a cramp."] },
  look: { mags: ["Yep. That's a thing."], dewey: ["I see it. It sees me."], gus: ["I don't like how it's just sitting there."] },
  give: { mags: ["I've got nothing for it but attitude."], dewey: ["It already has my friendship."], gus: ["I don't think it wants anything from me."] }
};
const shrug = v => { const a = SHRUG[v][S.hero]; return a[Math.floor(Math.random() * a.length)]; };

async function run(fn) { // one uninterruptible action, then the next chapter if this finished one
  if (busy) return; busy = true; walkTok = null; document.body.classList.add("busy");
  try { await fn(); const n = chapterNow(S); if (n > S.chap && playing) { S.chap = n; save(); await card(CHAPTER[n], `Chapter ${n}`); await wait(350); await SCENE[n]?.(); } }
  finally { verb = held = hover = null; busy = false; document.body.classList.remove("busy"); draw(); save(); }
}
async function act(v, id, item, fastFeet) {
  if (busy) return; const p = spots().find(q => q.id === id); if (!p) return; const o = p.o || 0;
  if (!await walk(clamp(val(p.x) + o, 40, 1240), p.y || 424, fastFeet) || busy) return;
  await run(async () => {
    const h = S.hero, b = val(p.box), a = val(p.actor); face(o + (a ? a[1] : b[0] + b[2] / 2)); if (v !== "look" && v !== "talk") await reach();
    if (item) { const f = DO[`use ${item} ${id}`]; if (f && await f(h, S) !== false) return; if (!f || id === "fridge") { if (id === "fridge") return sendMenu(item); await say(h, p.actor && id !== "linda" ? `I don't think ${val(p.name)} wants my ${ITEM[item][0]}.` : shrug("use")); } return; }
    const f = DO[`${v} ${id}`]; if (f) await f(h, S); else await say(h, shrug(v));
  });
}
const quiet = (t, f) => Object.assign([t, f], { quiet: 1 });
const sendMenu = item => choose([...Object.keys(HERO).filter(k => k !== S.hero).map(k => quiet(`Send the ${ITEM[item][0]} to ${HERO[k].name} (${HERO[k].era})`, () => sendTo(item, k))), quiet("Keep it", async () => {})]);
async function sendTo(item, k) { const from = S.hero; lose(item); sfx("zap"); S.inv[k].push(item); draw(); save(); if (!still && !fast) { const [x, y] = place(from); burst(x, y - 120, "#7dffea", 30); $("flash").classList.add("go"); await wait(420); $("flash").classList.remove("go"); toast(`${HERO[k].name} has the ${ITEM[item][0]}`); } }
async function combine(a, b) { const f = COMBO[[a, b].sort().join("+")]; await run(async () => f ? f(S.hero) : say(S.hero, "Those two don't go together. I tried. They argued.")); }
async function onSelf(i) { await run(async () => SELF[i] ? SELF[i](S.hero) : say(S.hero, `What would I do with ${ITEM[i][0]}? Wear it?`)); }

function nextStep() { return STEP.find(q => !q.ok(S)); }
function hintBox() {
  const q = nextStep(); if (!q) return "You've done everything! Go take a bow.";
  for (const i of [q.item, q.with]) if (i && holder(i) && holder(i) !== q.by) return `${HERO[holder(i)].name} has the ${ITEM[i][0]}, but ${HERO[q.by].name} needs it. Drop it on ${HERO[q.by].name}'s picture.`;
  return q.hint;
}
const hint = () => say("prof", hintBox());

// ---------- sound: everything is synthesized
let ac = null, out = null, noise = null, beat = 0;
function tone(f, t, d, type = "square", v = .05, to, dest) { if (!ac || muted || fast) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(.0005, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0005, s + d); o.connect(g).connect(dest || ac.destination); o.start(s); o.stop(s + d + .02); }
function hiss(t, d, v) { if (!ac || muted) return; const n = ac.createBufferSource(), g = ac.createGain(), s = ac.currentTime + t; n.buffer = noise; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0005, s + d); n.connect(g).connect(out); n.start(s, Math.random()); n.stop(s + d); }
function babble(p, n) { for (let i = 0; i < Math.min(16, n / 4); i++) tone(p * (1 + ((i * 7) % 5) / 11), i * .085, .07, "triangle", .06, p * (1 + ((i * 3) % 4) / 14)); }
function sfx(k) { ({ pick: () => [523, 659, 880].forEach((f, i) => tone(f, i * .07, .12)), bell: () => { tone(1760, 0, 1.1, "sine", .14); tone(2640, 0, .7, "sine", .06); }, zap: () => { tone(180, 0, .45, "sawtooth", .06, 1900); tone(90, .1, .3, "square", .04, 700); }, thud: () => { tone(130, 0, .35, "triangle", .25, 40); shake(); }, coin: () => { tone(988, 0, .08); tone(1319, .08, .3); }, ouch: () => tone(900, 0, .3, "square", .06, 220), splash: () => [700, 500, 900, 400].forEach((f, i) => tone(f, i * .05, .16, "sine", .1, f / 2)), door: () => { tone(220, 0, .16, "triangle", .12, 140); tone(90, .16, .12, "triangle", .14, 60); }, whoosh: () => tone(120, 0, .6, "sine", .12, 900), fanfare: () => [523, 523, 659, 784, 659, 1047].forEach((f, i) => { tone(f, i * .12, .22, "square", .05); tone(f * .75, i * .12, .22, "triangle", .06); }) })[k]?.(); }
const TUNES = { "Today": { r: 196, s: .2, l: "triangle", c: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], m: [0, 4, 7, 9, 7, 4, 2, 99, 0, 4, 9, 7, 99, 4, 2, 99] }, "1885": { r: 174, s: .23, l: "square", c: [[0, 4, 7], [0, 4, 7], [5, 9, 12], [7, 11, 14]], m: [7, 99, 9, 7, 4, 99, 2, 0, 7, 99, 12, 9, 7, 4, 99, 99] }, "2285": { r: 130, s: .26, l: "sawtooth", c: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [6, 10, 13]], m: [12, 11, 99, 6, 8, 99, 3, 2, 99, 3, 6, 99, 11, 12, 99, 99] } };
function music() {
  let d = 400; if (ac && !muted && playing && !document.hidden) { const u = TUNES[ROOM[room()].era], bar = Math.floor(beat / 8) % 4, ch = u.c[bar], q = beat % 8, n = u.m[(beat + (Math.floor(beat / 32) % 2) * 3) % 16], hz = s => u.r * 2 ** (s / 12), sw = q % 2 ? u.s * .22 : 0; d = u.s * 1000;
    if (q % 4 === 0) tone(hz(ch[q ? 2 : 0]) / 2, 0, .26, "triangle", .12, 0, out); if (q % 4 === 2) { ch.forEach(c => tone(hz(c), 0, .11, "triangle", .035, 0, out)); hiss(0, .07, .05); } hiss(sw, .025, .02); if (n < 90 && Math.floor(beat / 32) % 4 !== 3) tone(hz(n + ch[0]) * 2, sw, .17, u.l, u.l === "triangle" ? .045 : .016, 0, out); beat++; }
  setTimeout(music, d);
}
function audio() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createBiquadFilter(); out.type = "lowpass"; out.frequency.value = 3400; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; music(); } catch (e) { ac = null; } }

// ---------- input
const find = id => spots().find(q => q.id === id);
function hit(id, fastFeet) { if (!playing || busy) return; hover = find(id); if (verb === "give" && !held) verb = null; line(); act(verb || val(hover.v), id, held, fastFeet); }
$("play").addEventListener("click", e => { const g = e.target.closest(".spot"); if (!g || skip) return; e.stopPropagation(); if (e.detail > 1) walk.run = true; hit(g.dataset.id, e.detail > 1); });
$("play").addEventListener("keydown", e => { const g = e.target.closest(".spot"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); if (skip) skip(); else hit(g.dataset.id); } });
const over = e => { const g = e.target.closest?.(".spot"); hover = g ? find(g.dataset.id) : null; if (!busy) line(); };
$("stage").addEventListener("pointerleave", () => pointer = null);
$("stage").addEventListener("pointermove", e => { if (e.pointerType === "touch") return; const b = $("stage").getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top]; over(e); }); $("play").addEventListener("focusin", over);
$("stage").addEventListener("click", async e => {
  if (e.target.closest("#top, #mash")) return; if (skip) { skip(); return; } if (busy || !playing) return;
  const b = $("stage").getBoundingClientRect(), x = cam.x + (e.clientX - b.left) / size.k, y = (e.clientY - b.top) / size.k; if (e.detail > 1) walk.run = true;
  if (await walk(clamp(x, 60, 1220), clamp(y, 390, 455), e.detail > 1)) save();
});
$("panel").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (dragged || !b || b.dataset.c || busy || !playing) return;
  if (b.dataset.v) { verb = verb === b.dataset.v ? null : b.dataset.v; if (!["use", "give"].includes(verb)) held = null; ui(); }
  else if (b.dataset.i) { const i = b.dataset.i; if (verb === "look") run(() => say(S.hero, ITEM[i][1])); else if (held && held !== i) combine(held, i); else { held = held === i ? null : i; if (verb !== "give") verb = held ? "use" : null; ui(); } }
  else if (b.dataset.h) dropOn(b.dataset.h);
});
function dropOn(h) { if (held) { const i = held; if (h === S.hero) onSelf(i); else run(() => sendTo(i, h)); } else if (S.hero !== h) { walkTok = null; verb = hover = null; sfx("whoosh"); iris(async () => { S.hero = h; draw(); save(); }); } }
let drag = null; // drag an item onto the scene, another item, or a friend
$("inv").addEventListener("pointerdown", e => { const b = e.target.closest(".item"); if (b && !busy && playing) drag = { i: b.dataset.i, x: e.clientX, y: e.clientY }; });
addEventListener("pointermove", e => { if (!drag) return; if (!drag.el && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) { drag.el = document.createElement("div"); drag.el.className = "fly"; drag.el.innerHTML = `<svg viewBox="0 0 64 64">${ICON[drag.i]}</svg>`; document.body.append(drag.el); held = drag.i; verb = "use"; ui(); } if (drag.el) { drag.el.style.transform = `translate(${e.clientX}px,${e.clientY}px) scale(1.25)`; const g = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".spot"); hover = g ? find(g.dataset.id) : null; line(); } });
const dropped = e => { const d = drag; drag = null; if (!d?.el) return; d.el.remove(); dragged = true; setTimeout(() => dragged = false, 30); const t = e.type === "pointerup" ? document.elementFromPoint(e.clientX, e.clientY) : null, s = t?.closest(".spot"), h = t?.closest("#heroes button"), i = t?.closest(".item"); held = d.i; if (s) hit(s.dataset.id); else if (h) dropOn(h.dataset.h); else if (i && i.dataset.i !== d.i) combine(d.i, i.dataset.i); else { held = verb = null; ui(); } };
addEventListener("pointerup", dropped); addEventListener("pointercancel", dropped);
function reveal() { if (!playing || busy) return; const t = $("tags"); t.innerHTML = ""; for (const p of spots()) { const a = val(p.actor), b = val(p.box), x = (p.o || 0) + (a ? a[1] : b[0] + b[2] / 2) - cam.x, y = a ? a[2] - CH[a[0]].h * a[3] * .55 : b[1] + b[3] / 2; if (x < 0 || x > size.vw) continue; const e = document.createElement("span"); e.textContent = val(p.name); e.style.left = x * size.k + "px"; e.style.top = y * size.k + "px"; t.append(e); } t.classList.add("show"); clearTimeout(reveal.t); reveal.t = setTimeout(() => t.classList.remove("show"), 2800); }
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (skip) skip(); else if (!$("menu").hidden) $("menu").hidden = true; else if (!busy) { verb = held = null; ui(); } }
  if (e.key === " " && skip) { e.preventDefault(); skip(); } if (e.key === "h" && !e.metaKey && !e.ctrlKey) reveal();
  if (/^[1-3]$/.test(e.key) && playing && !busy && $("menu").hidden) document.querySelectorAll("#heroes button")[e.key - 1].click();
});
$("spotBtn").onclick = reveal; $("sound").onclick = () => { muted = !muted; $("sound").textContent = muted ? "Sound off" : "Sound on"; audio(); };
$("menuBtn").onclick = () => { $("chap").textContent = `Chapter ${S.chap}: ${CHAPTER[S.chap]}`; $("goals").innerHTML = GOAL[S.chap].map(([t, ok]) => `<li class="${ok(S) ? "done" : ""}">${t}</li>`).join(""); const d = STEP.filter(q => q.ok(S)).length; $("prog").style.width = d / STEP.length * 100 + "%"; $("gagline").textContent = `Silly things found: ${Object.keys(S.gags).length} of ${Object.keys(GAGS).length}`; $("hintText").textContent = ""; $("restart").textContent = "Start over"; $("menu").hidden = false; $("menuClose").focus(); };
$("menuClose").onclick = () => $("menu").hidden = true; $("hintBtn").onclick = () => $("hintText").textContent = hintBox();
$("restart").onclick = () => { if ($("restart").textContent !== "Really start over?") { $("restart").textContent = "Really start over?"; return; } if (busy) { $("restart").textContent = "Finish the scene first"; return; } $("menu").hidden = true; begin(true); };
$("playBtn").onclick = () => begin(true); $("cont").onclick = () => begin(false); $("again").onclick = () => begin(true);

async function begin(isNew) {
  audio(); $("title").hidden = $("end").hidden = true; playing = true; verb = held = null; resize();
  if (!isNew) { draw(); return; }
  S = fresh(); S.started = true; draw(); save(); await run(async () => { await card(CHAPTER[1], "Chapter 1"); await wait(300); await INTRO(); });
}
function ending() { const n = Object.keys(S.gags).length; $("endGags").textContent = `You found ${n} of ${Object.keys(GAGS).length} silly things.`; S = fresh(); save(); playing = false; $("end").hidden = false; $("again").focus(); }

function start(d) {
  let saved = d && d.S; if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saved = null; }
  if (saved && saved.started && saved.at && saved.inv) { S = Object.assign(fresh(), saved); if (!saved.v) { S.v = 2; for (const h in S.at) S.at[h] = [S.at[h][0], clamp(S.at[h][1] * 1.33, 80, 1200), 430]; } $("cont").hidden = false; $("playBtn").textContent = "New game"; }
  const ray = i => `M640 270L${640 + 1400 * Math.cos(i * Math.PI / 9)} ${270 + 1400 * Math.sin(i * Math.PI / 9)}L${640 + 1400 * Math.cos((i + .5) * Math.PI / 9)} ${270 + 1400 * Math.sin((i + .5) * Math.PI / 9)}Z`;
  $("poster").innerHTML = `<rect x="-400" y="-400" width="2080" height="1300" fill="${glow("pst", "#d8ff6a", 1)}"/>` + F(N(18, i => ray(i)), "#7ed03a", 'class="rays"') + pool(640, 280, 520, 320, "#fff9b0", .85) + mold(80, 60, 1.6) + mold(1190, 90, 1.9) + F("M-400 560Q640 440 1680 560V1000H-400Z", grad("pf", [[0, "#8a3ac8"], [1, "#3a1070"]])) + G(925, 575, 1, CH.cling.draw()) + G(640, 600, 1.35, CH.moldred.draw()) + G(290, 640, 1.42, CH.gus.draw()) + G(1060, 634, 1.4, CH.mags.draw()) + G(440, 652, 1.18, CH.dewey.draw()) + G(815, 654, 1, CH.colonel.draw()) + G(560, 660, .85, CH.goose.draw());
  draw(); resize(); if (d && d.playing) { $("title").hidden = true; playing = true; }
  let last = performance.now(); (function loop(t) { const dt = Math.min(50, Math.max(1, (t || last) - last)); last = t || last; if (!fast && playing) { camera(dt); particles(last, dt); if ((playT += dt) > 90) { playT = 0; look(); } } requestAnimationFrame(loop); })();
}
addEventListener("resize", resize);
{ const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 17; } g.putImageData(d, 0, 0); $("grain").style.backgroundImage = `url(${c.toDataURL()})`; }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, playing })); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
