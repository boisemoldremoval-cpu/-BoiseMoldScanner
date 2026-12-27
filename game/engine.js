// The point-and-click engine: layered scenes, camera, walking, verbs, inventory, speech, saves, sound.
"use strict";
const $ = id => document.getElementById(id), KEY = "leftovers-of-tomorrow-1", NS = "http://www.w3.org/2000/svg";
const VERBS = [["look", "Look at"], ["talk", "Talk to"], ["take", "Pick up"], ["use", "Use"], ["give", "Give"]];
const fresh = () => ({ v: 2, hero: "mags", at: { mags: ["lobby", 520, 432], dewey: ["parlor", 940, 430], gus: ["pantry", 940, 430] }, inv: { mags: [], dewey: [], gus: [] }, f: {}, gags: {}, chap: 1, rule: "wander", started: false });
let S = fresh(), verb = null, held = null, busy = false, playing = false, hover = null, fast = false, muted = false;
let view = null, cast = [], skip = null, talking = null, walkTok = null, pointer = null, dragged = false, playT = 0;
const cam = { x: 0, z: 1, ox: 480, oy: 240, shake: 0 }, size = { w: 960, h: 480, k: 1, vw: 960 };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, log = [], cache = {};

const has = i => Object.values(S.inv).some(v => v.includes(i)), holder = i => Object.keys(S.inv).find(h => S.inv[h].includes(i));
const room = () => view || S.at[S.hero][0], val = v => typeof v === "function" ? v(S) : v;
const spots = (r = room()) => ROOM[r].spots.filter(p => !p.if || p.if(S)), era = () => ROOM[room()].era, wx = h => base(S.at[h][0]) + S.at[h][1], wait = ms => fast ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), depth = y => .8 + (y - 380) / 75 * .3;
const spotZ = p => p.z ?? (p.actor ? val(p.actor)[2] : val(p.box)[1] + val(p.box)[3]);

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
function set(f) { S.f[f] = true; draw(); save(); }
function give(h, i) { S.inv[h].push(i); sfx("pick"); draw(); fly(i, h); save(); }
function lose(i) { for (const h in S.inv) S.inv[h] = S.inv[h].filter(x => x !== i); held = null; draw(); save(); }
function shake() { cam.shake = 1; }
function gag(id) { if (S.gags[id]) return; S.gags[id] = 1; save(); toast(`Silly thing ${Object.keys(S.gags).length} of ${Object.keys(GAGS).length}: ${GAGS[id]}`); }
function toast(t) { if (fast) return; const e = $("toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 2600); }

// ---------- drawing: twelve tiles, four to a street. Things are kept in place so they can animate.
const tiles = {}, heroEl = {}; let gone = null, doorsKey = "", hereNow = "";
function node(html) { const g = document.createElementNS(NS, "g"); g.innerHTML = html; return g.firstChild; }
function tile(r) {
  if (tiles[r]) return tiles[r]; const mk = (tag, cls, par) => { const e = tag === "div" ? document.createElement("div") : document.createElementNS(NS, "svg"); e.setAttribute("class", cls); if (tag !== "div") e.setAttribute("viewBox", "0 0 1280 480"); par.append(e); return e; };
  const m = mk("div", "tile", $("mains")), f = mk("div", "tile", $("fores")), t = tiles[r] = { r, m, f, far: mk("svg", "layer", m), main: mk("svg", "layer", m), play: mk("svg", "tile layer", $("plays")), fore: mk("svg", "layer", f), nodes: new Map(), pets: [], on: false, was: {} };
  t.play.dataset.room = r; for (const e of [m, f, t.play]) e.style.display = "none"; fit(t); return t;
}
function fit(t) { const w = VW * size.k; for (const e of [t.m, t.f, t.play]) { e.style.left = base(t.r) * size.k + "px"; e.style.width = w + "px"; } for (const e of [t.far, t.main, t.fore]) e.style.width = w + "px"; }
const wide = { moldred: 150, kevin: 110, upper: 96, ham: 100, heel: 104 };
function spotHTML(p) {
  const a = val(p.actor), b = val(p.box); let s = p.art ? `<g class="obj">${p.art(S)}</g>` : "";
  if (a) { const h = CH[a[0]].h, wd = wide[a[0]] || 62; s += `<g transform="translate(${a[1]} ${a[2]}) scale(${a[3]})">${SH(0, 0, wd * .82, 11, .34)}<rect x="${-wd}" y="${-h}" width="${wd * 2}" height="${h}" fill="transparent"/><g class="mover"><g class="flip"><g class="actor idle" data-who="${a[0]}">${CH[a[0]].draw(a[4])}</g></g></g></g>`; }
  if (b) s += `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="transparent"/>`;
  return `<g class="spot" data-id="${p.id}" data-z="${spotZ(p)}" transform="translate(${p.o || 0} 0)" tabindex="0" role="button" aria-label="${val(p.name)}">${s}</g>`;
}
function render(r) {
  const t = tile(r); t.actors = null; const [far, main, fore] = BG[r](S), first = !t.nodes.size; for (const [k, h] of [["far", far], ["main", main], ["fore", fore]]) if (t.was[k] !== h) { t.was[k] = h; t[k].innerHTML = h; }
  const seen = new Set(), list = [];
  for (const p of spots(r)) { const html = spotHTML(p), old = t.nodes.get(p.id); seen.add(p.id);
    if (!old || old.html !== html) { const el = node(html); if (old) { old.el.replaceWith(el); if (!p.actor && !p.edge) wobble(el); } else { t.play.append(el); if (!first) arrive(el, p); } t.nodes.set(p.id, { html, el }); }
    list.push([spotZ(p), t.nodes.get(p.id).el]); }
  for (const [id, n] of t.nodes) if (!seen.has(id)) { t.nodes.delete(id); const b = n.el.getBoundingClientRect(); gone = { x: b.x + b.width / 2, y: b.y + b.height / 2, t: performance.now() }; n.el.removeAttribute("data-id"); n.el.classList.remove("spot"); n.el.remove(); }
  list.sort((a, b) => a[0] - b[0]); let prev = null; for (const [, el] of list) { if (prev && !(prev.compareDocumentPosition(el) & 4)) prev.after(el); prev = el; }
  if (first && !still) pets(t); for (const p of t.pets) sink(p.el, p.y);
}
function sink(el, z) { const par = el.parentNode; if (!par) return; el.dataset.z = z; let sib = null; for (const n of par.children) if (n !== el && !n.classList.contains("hero") && !n.classList.contains("pet") && +n.dataset.z > z) { sib = n; break; } if (el.nextSibling !== sib) par.insertBefore(el, sib); }
function stand(h) { // put a hero into the tile where they are
  const i = cast.indexOf(h), [r, x, y] = i >= 0 ? [view, castX(i), 442] : S.at[h]; let el = heroEl[h];
  if (!el) el = heroEl[h] = node(`<g class="hero" data-h="${h}">${SH(4, 0, 50, 9, .34)}<g class="flip"><g class="actor idle" data-who="${h}">${CH[h].draw()}</g></g></g>`);
  if (el.parentNode !== tile(r).play) tile(r).play.append(el); el.setAttribute("transform", `translate(${x} ${y}) scale(${depth(y)})`); sink(el, y);
}
function draw() {
  const e = era(), names = STRIP[e]; for (const r in tiles) if (ROOM[r].era !== e) hide(tiles[r]);
  if (draw.r !== e + S.hero + view) { draw.r = e + S.hero + view; cam.x = aim(); cam.z = 1; }
  for (const r of names) if (near(r)) { render(r); show(tiles[r]); } else if (tiles[r]) tiles[r].stale = true;
  for (const h in HERO) stand(h);
  const key = e + [1, 2, 3].map(i => openTo(e, i, S)); if (key !== doorsKey) { doorsKey = key; $("doors").innerHTML = [1, 2, 3].map(i => doorway(e, i, S)).join(""); }
  $("rift").hidden = !(S.f.fixed && !S.f.sandwich); enter(); defs(); ui(); if (talking) mark(talking);
}
const near = r => base(r) < cam.x + size.vw + 260 && base(r) + VW > cam.x - 260;
function show(t) { if (!t.on) { t.on = true; for (const e of [t.m, t.f, t.play]) e.style.display = ""; } t.stale = false; }
function hide(t) { if (t.on) { t.on = false; for (const e of [t.m, t.f, t.play]) e.style.display = "none"; } t.stale = true; }
function enter() { // light, air and the street map follow you, without a cut
  const r = room(), k = r + S.f.cactus + S.f.free + (S.f.asleep || 0); if (hereNow === k) return; hereNow = k;
  if (RIM[r]) $("stage").style.setProperty("--rim", RIM[r]); const m = MOOD[r], [a, b] = enter.f ? ["mood", "mood2"] : ["mood2", "mood"]; enter.f = !enter.f; $(a).style.background = `radial-gradient(ellipse 75% 85% at 50% 42%, ${m[0]}1c 0%, transparent 45%, ${m[1]}b0 118%)`; $(a).style.opacity = 1; $(b).style.opacity = 0;
  const foggy = ROOM[r].era === "2285" && !S.f.cactus; if (foggy && !$("fog").firstChild) $("fog").innerHTML = N(9, i => `<ellipse cx="${i * 160}" cy="${300 + rnd(i) * 150}" rx="${190 + rnd(i + 4) * 90}" ry="${44 + rnd(i + 8) * 26}" fill="${glow("fogg", "#baf57a", .85)}"/>`); $("fog").style.opacity = foggy ? 1 : 0;
  $("map").innerHTML = STRIP[ROOM[r].era].map((n, i) => `<button data-r="${n}" class="${n === r ? "on" : ""}" ${reach(r, n) ? "" : "disabled"}>${SHORT[n]}</button>`).join(""); air(r);
}
function defs() { if ($("defs").dataset.n !== String(DEFS.size)) { $("defs").dataset.n = DEFS.size; $("defs").innerHTML = [...DEFS.values()].join(""); } }
const reach = (a, b) => { const st = stripOf(a), i = st.indexOf(a), j = st.indexOf(b); for (let k = Math.min(i, j) + 1; k <= Math.max(i, j); k++) if (!openTo(ROOM[a].era, k, S)) return false; return true; };
const castX = i => 400 + i * 116;
function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } }

// ---------- moving pictures
const can = () => !fast && !still && playing, play = (el, [k, d, n = 1], o = {}) => el && can() ? el.animate(k, { duration: d, iterations: n, easing: "ease-in-out", ...o }) : null;
const actor = who => document.querySelector(`#plays .hero .actor[data-who="${who}"]`) || tiles[room()]?.play.querySelector(`.actor[data-who="${who}"]`);
const bodyOf = el => el?.closest(".flip");
function anim(who, name) { if (can()) { play(bodyOf(actor(who)), MOVES[name]); kick(actor(who), .11); fling(actor(who), name); } }
function wobble(el) { play(el.querySelector(".obj"), [wob, 520]); }
function arrive(el, p) { const o = el.querySelector(".obj") || el.querySelector(".flip"); if (p.id === "cactus") { play(o, MOVES.rise); shake(); } else play(o, ["upper", "ham", "heel"].includes(p.id) ? MOVES.drop : [kf("scale(0)", "scale(1.2,1.25)", "scale(.94)", "none"), 520]); }
function touch(id, h) { // the object itself reacts
  const n = tiles[room()]?.nodes.get(id); if (!n || !can()) return; const o = n.el.querySelector(".obj"), off = base(room()) + (find(id)?.o || 0);
  if (!o) { play(n.el.querySelector(".flip"), MOVES.hop); return; }
  const a = { h, move: (k, d, org) => { if (org) o.style.transformOrigin = org; play(o, [k, d]); }, shake: (c = 5) => play(o, [kf("none", "translateX(-5px) rotate(-1.5deg)", "translateX(5px) rotate(1.5deg)", "none"), 110, c]), part: (q, k, d) => o.querySelectorAll(q).forEach(e => play(e, [k, d])), puff: (x, y, c, m) => burst(off + x, y, c, m),
    add: (html, k, d, org) => { const e = node(`<g class="tmp">${html}</g>`); if (org) { e.style.transformBox = "view-box"; e.style.transformOrigin = org; } o.append(e); defs(); const q = play(e, [k, d]); if (q) q.onfinish = () => e.remove(); else e.remove(); } };
  (TOUCH[id] || (x => x.move(wob, 520)))(a);
}
function hold(i) { const g = heroEl[S.hero]?.querySelector(".grip"); if (g) g.innerHTML = i ? `<g transform="translate(-16 -44) scale(.72)">${ICON[i]}</g>` : ""; defs(); }
async function gesture(v, p, item) { // reach, pull or throw, then the thing answers
  if (!can()) return; const el = heroEl[S.hero], arm = el.querySelector(".armR"), b = val(p.box), a = val(p.actor), low = !a && b[1] + b[3] / 2 > 300;
  if (item) { mood(actor(S.hero), "happy", 1500); hold(item); play(arm, [kf("none", "rotate(38deg)", "rotate(38deg)", "rotate(-125deg)", "none"), 700]); play(bodyOf(actor(S.hero)), [kf("none", "rotate(-7deg)", "rotate(-7deg)", "rotate(9deg)", "none"), 700]); await wait(430); hold(null);
    const [hx, hy, k] = place(S.hero), tx = base(room()) + (p.o || 0) + (a ? a[1] : b[0] + b[2] / 2), ty = a ? a[2] - 110 * a[3] : b[1] + b[3] / 2; await toss(item, [hx, hy - 150 * k], [tx, ty], 420); burst(tx, ty, "#ffe45e", 12); touch(p.id, S.hero); await wait(220); }
  else if (v === "take") { play(arm, [kf("none", low ? "rotate(-40deg)" : "rotate(-150deg)", low ? "rotate(-40deg)" : "rotate(-150deg)", "none"), 560]); if (low) play(bodyOf(actor(S.hero)), MOVES.crouch); await wait(250); touch(p.id, S.hero); await wait(180); }
  else if (v === "use") { play(arm, [kf("none", "rotate(-105deg)", "rotate(-80deg)", "rotate(-105deg)", "none"), 560]); play(bodyOf(actor(S.hero)), [kf("none", "rotate(6deg)", "none"), 560]); await wait(230); if (!p.edge) touch(p.id, S.hero); await wait(200); }
}
const screen = ([x, y]) => { const b = $("stage").getBoundingClientRect(); return [b.left + (x - cam.x) * size.k, b.top + y * size.k]; };
function toss(i, from, to, ms) { return new Promise(done => { const [x, y] = screen(from), [u, v] = screen(to), e = document.createElement("div"); e.className = "fly"; e.innerHTML = `<svg viewBox="0 0 64 64">${ICON[i]}</svg>`; document.body.append(e); e.animate([{ transform: `translate(${x}px,${y}px) scale(.8)` }, { transform: `translate(${(x + u) / 2}px,${Math.min(y, v) - 80}px) scale(1.15) rotate(170deg)` }, { transform: `translate(${u}px,${v}px) scale(.6) rotate(350deg)` }], { duration: ms, easing: "linear" }).onfinish = () => { e.remove(); done(); }; }); }
async function stroll(who, dx, speed = .26) { // a character really walks somewhere
  const el = actor(who), m = el?.closest(".mover"); if (!el || !can()) return; const f = el.closest(".flip"), d = Math.abs(dx) / speed, step = 380, n = Math.ceil(d / step), leg = a => [kf(`rotate(${a}deg)`, `rotate(${-a}deg)`, `rotate(${a}deg)`), step, n]; if (dx < 0) f.setAttribute("transform", "scale(-1 1)"); el.classList.remove("idle");
  el.querySelectorAll(".legL, .kl:not(.k2)").forEach(e => play(e, leg(24))); el.querySelectorAll(".legR, .k2").forEach(e => play(e, leg(-24))); el.querySelectorAll(".shinL").forEach(e => play(e, [kf("rotate(4deg)", "rotate(8deg)", "rotate(46deg)", "rotate(4deg)"), step, n])); el.querySelectorAll(".shinR").forEach(e => play(e, [kf("rotate(46deg)", "rotate(4deg)", "rotate(8deg)", "rotate(46deg)"), step, n])); el.querySelectorAll(".foreL, .foreR").forEach(e => play(e, leg(-14))); play(el.querySelector(".armL"), leg(-22)); play(el.querySelector(".armR"), leg(22)); play(el, [kf("none", "translateY(-9px) rotate(3deg)", "none", "translateY(-9px) rotate(-3deg)", "none"), step, n]);
  await m.animate([{ transform: "none" }, { transform: `translateX(${dx}px)` }], { duration: d, fill: "forwards" }).finished; el.classList.add("idle");
}
let nextBit = 0; const lastMove = { t: 0 };
function fidget(t) { // nobody ever just stands there
  if (t < nextBit || !can()) return; nextBit = t + 700 + Math.random() * 1300; const L = [...document.querySelectorAll("#plays .actor.idle:not(.talk)")].filter(e => e.closest(".layer").style.display !== "none" && (!e.closest(".hero") || !(walkTok || busy))); if (!L.length) return;
  const e = L[Math.floor(Math.random() * L.length)], who = e.dataset.who; if (["linda"].includes(who)) return; const legsOK = e.querySelector(".armR"), own = { gus: "shiver", mags: "proud", goose: "hop", moldred: "proud", kevin: "proud", bertha: S.f.ballet && "spin", brenda: S.f.ballet && "spin", docent: "jolt" }[who], k = Object.keys(PARTS);
  if (!legsOK || (own && Math.random() < .3)) play(bodyOf(e), MOVES[own || "proud"]); else if (Math.random() < .45) { const n = ["hips", "think", "heart", "open"][Math.floor(Math.random() * 4)]; pose(e, n); mood(e, ["", "sly", "happy", ""][Math.floor(Math.random() * 4)], 1700); setTimeout(() => { if (e._pose === n && talking !== who) pose(e, "rest"); }, 1800); } else for (const [q, f, d] of PARTS[k[Math.floor(Math.random() * k.length)]]) e.querySelectorAll(q).forEach(x => { if (!x.style.transform) play(x, [f, d]); });
}
function pets(t) { let n = 0; for (const [k, c] of LIVES[t.r] || []) for (let i = 0; i < c; i++, n++) { const el = node(`<g class="pet" data-k="${k}">${SH(0, 0, k === "folk" || k === "skater" ? 26 : 17, 5, .3)}<rect x="-26" y="-50" width="52" height="54" fill="transparent"/><g class="flip"><g class="pbody">${CRIT[k](i)}</g></g></g>`); t.play.append(el); const p = { el, k, r: t.r, x: 160 + Math.random() * 960, y: 385 + Math.random() * 62, tx: 0, ty: 0, wait: Math.random() * 3000, ph: 0, vx: 0 }; if (k === "folk") p.y = 380 + i * 3; if (k === "skater") p.a = i * 1.57; p.tx = p.x; p.ty = p.y; el._p = p; t.pets.push(p); } }
function petStep(t, dt) {
  const near = t.r === S.at[S.hero][0] && !view ? S.at[S.hero] : null;
  for (const p of t.pets) { let v = p.k === "folk" ? .045 : p.k === "blob" ? .05 : .085, ox = p.x;
    if (p.k === "skater") { p.a += dt * .00042 * (1 + (t.pets.indexOf(p) % 3) * .22); p.x = 640 + Math.cos(p.a) * 500; p.y = 402 + Math.sin(p.a) * 26; }
    else { if (near && p.k !== "folk" && Math.abs(near[1] - p.x) < 74 && Math.abs(near[2] - p.y) < 30 && walkTok) { p.tx = clamp(p.x + (p.x > near[1] ? 260 : -260), 60, 1220); p.ty = p.y; p.wait = 0; p.run = 1; }
      if (p.wait > 0) p.wait -= dt; else { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); if (d < 4) { p.run = 0; p.wait = 500 + Math.random() * 4200; p.tx = clamp(p.x + (Math.random() - .5) * 520, 70, 1210); p.ty = p.k === "folk" ? p.y : 384 + Math.random() * 64; } else { v *= p.run ? 3.4 : 1; p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.ph += dt * v / 9; } } }
    const mv = Math.abs(p.x - ox) > .05, sc = depth(p.y) * (p.k === "folk" ? 1 : p.k === "skater" ? .95 : 1.05), a = mv ? Math.sin(p.k === "skater" ? p.a * 14 : p.ph) * 26 : 0; if (mv) p.dir = p.x < ox ? -1 : 1;
    const key = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(sc * (p.dir || 1)).toFixed(3)} ${sc.toFixed(3)})`; if (key !== p.key) { p.key = key; p.el.setAttribute("transform", key); const [L, R] = p.legs ||= [...p.el.querySelectorAll(".kl")]; if (L) { L.style.transform = `rotate(${a}deg)`; R.style.transform = `rotate(${-a}deg)`; } else (p.body ||= p.el.querySelector(".pbody")).style.transform = `scale(${1 + Math.abs(Math.sin(p.ph)) * .14},${1 - Math.abs(Math.sin(p.ph)) * .2})`; if (Math.abs(+p.el.dataset.z - p.y) > 5) sink(p.el, p.y); } }
}
function pat(el) { const p = el._p, c = CHAT[p.k]; tone({ mouse: 1500, chicken: 620, folk: 200, skater: 330 }[p.k] || 800, 0, .12, "triangle", .08, 900); play(el.querySelector(".flip"), MOVES.hop); burst(base(p.r) + p.x, p.y - 30, "#ff9fd0", 8); toast(c[Math.floor(Math.random() * c.length)]); }

function ui() {
  put("verbs", VERBS.map(([v, n]) => `<button data-v="${v}" class="${verb === v ? "on" : ""}">${n}</button>`).join(""));
  put("inv", S.inv[S.hero].map(i => `<button class="item ${held === i ? "on" : ""}" data-i="${i}" aria-label="${ITEM[i][0]}" title="${ITEM[i][0]}"><svg viewBox="0 0 64 64">${ICON[i]}</svg></button>`).join("") || `<p class="empty">${HERO[S.hero].name}'s pockets are empty.</p>`);
  put("heroes", Object.keys(HERO).map(h => `<button data-h="${h}" class="${S.hero === h ? "on" : ""} ${held && S.hero !== h ? "drop" : ""}" style="--c:${HERO[h].col}"><svg viewBox="-52 ${-CH[h].h - 6} 104 104">${CH[h].draw()}</svg><b>${HERO[h].name}</b><span>${held && S.hero !== h ? "Send" : HERO[h].era}</span></button>`).join(""));
  defs(); line();
}
function line() {
  const name = hover ? val(hover.name) : "", v = verb || (hover ? val(hover.v) : null);
  $("line").textContent = held ? `${verb === "give" ? "Give" : "Use"} ${ITEM[held][0]} ${verb === "give" ? "to" : "on"} ${name || "..."}` : v ? `${VERBS.find(x => x[0] === v)[1]} ${name || "..."}` : "Tap anything, or pick a verb first";
}

// ---------- camera
function resize() { const b = $("stagewrap").getBoundingClientRect(); size.h = b.height; size.w = Math.min(b.width, b.height * 2.2); size.k = size.h / 480; size.vw = size.w / size.k; $("stage").style.width = size.w + "px"; for (const r in tiles) fit(tiles[r]); $("doors").style.width = VW * 4 * size.k + "px"; $("fog").style.width = VW * size.k + "px"; const c = $("fx"); c.width = size.w; c.height = size.h; cam.x = aim(); }
function place(who) { // where someone is, in street coordinates
  const i = cast.indexOf(who); if (i >= 0) return [base(view) + castX(i), 442, depth(442)];
  const p = spots().find(q => q.actor && val(q.actor)[0] === who); if (p) { const a = val(p.actor); return [base(room()) + a[1] + (p.o || 0), a[2], a[3]]; }
  if (HERO[who] && ROOM[S.at[who][0]].era === era() && (!view || S.at[who][0] === view)) return [wx(who), S.at[who][2], depth(S.at[who][2])];
  return [cam.x + size.vw / 2, 260, .3];
}
function aim() {
  const b = view ? base(view) : 0, me = view ? b + (cast.length ? 640 : ROOM[view].spots.some(p => p.id === "moldred") ? 740 : 760) : wx(S.hero) + (pointer && !busy && !walkTok ? clamp((pointer[0] / size.w - .5) * 2.6, -1, 1) ** 3 * size.vw * .42 : 0);
  const x = talking ? place(talking)[0] * .6 + me * .4 : me; return clamp(x - size.vw / 2, b, Math.max(b, (view ? b + VW : VW * 4) - size.vw));
}
function camera(dt = 16) {
  const e = 1 - Math.exp(-dt / 190); cam.x += (aim() - cam.x) * e;
  const [tx, ty, tk] = talking ? place(talking) : [cam.x + size.vw / 2, 240, 0], want = talking && !still ? 1.15 : 1;
  cam.z += (want - cam.z) * e * .7; if (talking) { cam.ox += ((tx - cam.x) - cam.ox) * e; cam.oy += (300 - cam.oy) * e; }
  cam.shake *= Math.exp(-dt / 170); const q = still ? 0 : cam.shake * 11, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q, k = size.k;
  $("world").style.transform = `translate(${sx}px,${sy}px) translate(${cam.ox * k * (1 - cam.z)}px,${cam.oy * k * (1 - cam.z)}px) scale(${cam.z})`;
  for (const id of ["mains", "doors", "plays", "fores"]) $(id).style.transform = `translate3d(${-cam.x * k}px,0,0)`;
  for (const r of STRIP[era()]) { const n = near(r), t = tiles[r]; if (n && (!t || !t.on || t.stale)) { render(r); show(tile(r)); defs(); for (const h in HERO) stand(h); } else if (!n && t?.on) hide(t); if (n) { const v = cam.x - base(r); if (tiles[r].was.far) tiles[r].far.style.transform = `translateX(${v * .65 * k}px)`; if (tiles[r].was.fore) tiles[r].fore.style.transform = `translateX(${-v * .3 * k}px)`; } }
  const X = view ? -999 : wx(S.hero); document.querySelectorAll("#doors .doorway").forEach(d => { const o = !d.classList.contains("shut") && Math.abs(X - d.dataset.b * VW) < 210; if (o !== d.classList.contains("open")) { d.classList.toggle("open", o); if (playing) sfx("door"); } });
  if (talking) { const s = $("say"), px = ((tx - cam.x - cam.ox) * cam.z + cam.ox) * k, py = ((ty - (CH[talking].h + 8) * tk - cam.oy) * cam.z + cam.oy) * k; s.style.left = clamp(px - s.offsetWidth / 2, 8, size.w - s.offsetWidth - 8) + "px"; s.style.top = clamp(py - s.offsetHeight, 6, size.h - s.offsetHeight - 6) + "px"; }
}
function look() { // everyone's eyes follow the action
  const f = talking ? place(talking) : pointer && !busy ? [cam.x + pointer[0] / size.k, pointer[1] / size.k + 150] : view ? [base(view) + 640, 400] : place(S.hero);
  document.querySelectorAll("#plays .actor").forEach(a => { if (a.closest(".layer").style.display === "none") return; const w = a.dataset.who, p = place(w), t = w === talking && !view ? place(S.hero) : f, fl = a.parentNode.dataset.d === "-1" ? -1 : 1; a.style.setProperty("--lx", clamp((t[0] - p[0]) / 60, -3.6, 3.6) * fl + "px"); a.style.setProperty("--ly", clamp((t[1] - p[1]) / 70, -2.5, 2.5) + "px"); });
}

// ---------- particles
let bits = [];
function air(r) { const [k, c, n] = AIR[r]; bits = still ? [] : [...bits.filter(b => b.k === "pop"), ...Array.from({ length: n }, () => ({ k, c, x: cam.x + Math.random() * size.vw, y: Math.random() * 480, p: Math.random() * 7, s: .5 + Math.random() }))]; }
function burst(x, y, c, n = 16) { if (still || fast) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = .05 + Math.random() * .2; bits.push({ k: "pop", c, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .1, s: 1 + Math.random() * 1.6, l: 1 }); } }
function particles(t, dt) {
  const g = $("fx").getContext("2d"); g.clearRect(0, 0, size.w, size.h);
  bits = bits.filter(b => { let a = .5 + Math.sin(t / 700 + b.p) * .4, r = 2 * b.s;
    if (b.k === "pop") { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += .0005 * dt; b.l -= dt / 750; a = b.l; r = 4 * b.s * b.l; if (b.l <= 0) return false; }
    else if (b.k === "ember") { b.y -= .035 * b.s * dt; b.x += Math.sin(t / 500 + b.p) * .4; } else if (b.k === "leaf") { b.y += .025 * b.s * dt; b.x -= .035 * dt; r = 3.4 * b.s; } else if (b.k === "steam") { b.y -= .02 * dt; r = 12 * b.s; a = .07; } else if (b.k === "fly") { b.x += Math.sin(t / 900 + b.p) * .5; b.y += Math.cos(t / 700 + b.p * 2) * .4; } else { b.x += .008 * dt * b.s; b.y += Math.sin(t / 1300 + b.p) * .16; if (b.k === "spore") r = 3 * b.s; }
    if (b.k !== "pop") { b.y = (b.y + 490) % 490; const w = size.vw + 80; b.x = cam.x - 40 + (((b.x - cam.x + 40) % w) + w) % w; }
    g.globalAlpha = clamp(a, 0, 1); g.fillStyle = b.c; g.beginPath(); g.ellipse((b.x - cam.x) * size.k, b.y * size.k, r * size.k, r * size.k * (b.k === "leaf" ? .45 : 1), b.p + t / 900, 0, 7); g.fill(); return true; });
}
function fly(i, h) { // the item sails from where it was into the pockets
  if (!can() || view) return; const [x, y, k] = place(S.hero), to = $(h === S.hero ? "inv" : "heroes").getBoundingClientRect(), over = screen([x, y - 210 * k]), from = gone && performance.now() - gone.t < 900 ? [gone.x, gone.y] : screen([x, y - 110 * k]); gone = null;
  burst(x, y - 190 * k, "#ffe45e"); const e = document.createElement("div"); e.className = "fly"; e.innerHTML = `<svg viewBox="0 0 64 64">${ICON[i]}</svg>`; document.body.append(e); play(heroEl[S.hero].querySelector(".armR"), [kf("none", "rotate(-165deg)", "rotate(-165deg)", "none"), 1000]);
  const at = ([a, b], z, o) => ({ transform: `translate(${a}px,${b}px) scale(${z}) rotate(${o}deg)` }); e.animate([at(from, .5, 0), { ...at(over, 1.7, -9), offset: .35 }, { ...at(over, 1.7, 8), offset: .66 }, at([to.left + 30, to.top + 30], .5, 0)], { duration: 1150, easing: "ease-in-out" }).onfinish = () => e.remove();
}

// ---------- talking
function mark(who) { document.querySelectorAll("#plays .talk").forEach(e => e.classList.remove("talk")); if (who) actor(who)?.classList.add("talk"); }
async function say(who, text) {
  if (fast) { log.push(`${who}: ${text}`); return; }
  talking = who; const s = $("say"); s.textContent = text; s.style.color = CH[who].color; s.hidden = false; $("live").textContent = `${HERO[who]?.name || NAMES[who]}: ${text}`;
  mark(who); camera(); babble(CH[who].pitch, text.length); const act = perform(who, text);
  await new Promise(r => { const t = setTimeout(r, 1300 + text.length * 58); skip = () => { clearTimeout(t); r(); }; });
  skip = null; talking = null; s.hidden = true; mark(); act(); await wait(90);
}
function perform(who, text) { // act the line, and let the others in the room react to it
  const el = actor(who); if (!el || still) return () => {}; const f = feel(who, text), t = lipsync(el, text, f); mood(el, f); if (f === "shock") anim(who, "take"); else if (f === "angry") anim(who, "stomp"); else if (f === "happy" && /!/.test(text)) anim(who, "bounce");
  const near = [...(tiles[view || room()]?.play.querySelectorAll(".actor") || [])].filter(e => e !== el); setTimeout(() => { if (talking === who) near.forEach((e, i) => { const k = f === "angry" ? (VILLAIN[e.dataset.who] ? "happy" : "shock") : f === "shock" ? "shock" : f; mood(e, k, 1900 + i * 200); if (k === "shock") kick(e, .12); else if (Math.random() < .6) { const [q, a, d] = PARTS.nod[0]; play(e.querySelector(q), [a, d]); } }); }, 320);
  return () => { clearInterval(t); delete el.dataset.m; pose(el, "rest"); mood(el, f, 0); clearTimeout(el._mt); el._mt = setTimeout(() => { if (talking !== who) mood(el, ""); }, 900); };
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
    b.onclick = () => { c++; $("mashBar").style.width = c / n * 100 + "%"; shake(); tone(220 + c * 45, 0, .1, "square", .06); const who = word === "PULL!" ? "cling" : S.hero, [x, y, k] = place(who); burst(x, y - 110 * k, word === "PULL!" ? "#d8f6ff" : "#ffd98a", 12); const e = actor(who); if (who !== "cling") anim(who, "crouch"); if (e && who === "cling") e.style.transform = `scale(${1 - c / n * .75},1) skewX(${c % 2 ? 9 : -9}deg)`; if (c >= n) { m.hidden = true; b.onclick = null; done(); } }; });
}

// ---------- walking: streets are continuous, so any click anywhere is one walk
function setAt(h, X, y) { const st = STRIP[ROOM[S.at[h][0]].era], i = clamp(Math.floor(X / VW), 0, 3), r = st[i], moved = r !== S.at[h][0]; S.at[h] = [r, X - i * VW, y]; if (moved && !fast) { tile(r).play.append(heroEl[h]); enter(); save(); } }
async function walk(x, y, run, r = S.at[S.hero][0]) {
  const h = S.hero, tok = walkTok = {}, e = ROOM[S.at[h][0]].era, x0 = wx(h), y0 = S.at[h][2]; let x1 = base(r) + x, stop = null; const right = x1 > x0;
  for (let i = 1; i < 4; i++) { const b = i * VW; if (!openTo(e, i, S) && (right ? x0 < b && x1 > b : x0 > b && x1 < b)) { stop = doorId(e, i, right); x1 = b + (right ? -80 : 80); break; } }
  const refuse = () => { if (!stop) return true; setTimeout(() => DO[`use ${stop}`] && run_(() => DO[`use ${stop}`](h, S)), 0); return false; }, d = Math.hypot(x1 - x0, (y - y0) * 1.8); if (d < 5) { walkTok = null; return refuse(); }
  if (fast) { setAt(h, x1, y); walkTok = null; return !stop; } if (still) { setAt(h, x1, y); walkTok = null; draw(); return refuse(); }
  const el = heroEl[h], q = c => el.querySelector(c), flip = q(".flip"), P1 = [".legL", ".legR", ".shinL", ".shinR", ".armL", ".armR", ".actor"].map(q), bod = q(".bod"), feet = [q(".footL"), q(".footR")], all = c => [...el.querySelectorAll(c)], S2 = [".shinL", ".shinR", ".foreL", ".foreR"].map(all), dir = right ? 1 : -1, turned = +(flip.dataset.d || 1) !== dir; pose(P1[6], "rest"); mood(P1[6], run || walk.run ? "shock" : "");
  flip.setAttribute("transform", `scale(${dir} 1)`); flip.dataset.d = dir; P1[6].classList.remove("idle"); if (turned) play(flip.firstChild, [kf("scale(-.9,1.03)", "scale(.08,1.06)", "scale(1.06,.96)", "none"), 260]); else play(bod, [kf("none", "rotate(-8deg)", "none"), 240]); let gone = 0, last = performance.now(), ph = 0, step = 0;
  return new Promise(done => { const f = t => {
    const dt = clamp(t - last, 0, 60); last = t; const far = d - gone > 900, v = run || walk.run ? .86 : far ? .56 : .38; gone += v * dt; ph += dt * v / (v > .5 ? { mags: 64, dewey: 36 }[h] || 48 : { mags: 60, dewey: 27 }[h] || 37); const k = Math.min(1, gone / d), on = walkTok === tok && S.hero === h;
    if (on) { const X = x0 + (x1 - x0) * k, Y = y0 + (y - y0) * k; setAt(h, X, Y); const w = h === "mags" ? .62 : 1, fast_ = v > .5, a = Math.sin(ph) * (fast_ ? 44 : 32) * w, bob = Math.abs(Math.cos(ph)) * (v > .5 ? 13 : 8) * w;
      el.setAttribute("transform", `translate(${S.at[h][1]} ${Y}) scale(${depth(Y)})`); const kn = p => 5 + Math.max(0, -Math.cos(p - .3)) * (fast_ ? 88 : 58) * w, kL = kn(ph), kR = kn(ph + Math.PI), rot = (e, r) => { if (e) e.style.transform = `rotate(${r.toFixed(1)}deg)`; }, sw = fast_ ? 1.05 : .95, eb = fast_ ? 78 : 16;
      rot(P1[0], a); rot(P1[1], -a); S2[0].forEach(e => rot(e, kL)); S2[1].forEach(e => rot(e, kR)); rot(feet[0], Math.cos(ph) > 0 ? -(a + kL) : 14 - (a + kL) * .55); rot(feet[1], Math.cos(ph) < 0 ? -(kR - a) : 14 - (kR - a) * .55);
      rot(P1[4], -a * sw); rot(P1[5], a * sw); S2[2].forEach(e => rot(e, -eb - Math.max(0, a) * .8)); S2[3].forEach(e => rot(e, -eb - Math.max(0, -a) * .8)); const lean = (fast_ ? 13 : 4) * Math.min(1, gone / 60); if (bod) bod.style.transform = `rotate(${(lean + (h === "mags" ? Math.sin(ph) * 5 : h === "dewey" ? Math.sin(ph) * 3.5 : Math.sin(ph * 2) * 1.6)).toFixed(1)}deg)`;
      P1[6].style.transform = `translateY(${-bob}px) rotate(${(h === "dewey" ? Math.sin(ph) * 3 : 0).toFixed(1)}deg) scale(${1 + bob * .002},${1 - (8 - bob) * .003})`;
      if (Math.floor(ph / Math.PI) !== step) { step = Math.floor(ph / Math.PI); tone(h === "mags" ? 300 : 90, 0, .04, "triangle", .03); if (v > .5) burst(X - dir * 14, Y, "#fff6e0", 3); } sink(el, Y); }
    if (on && k < 1) return requestAnimationFrame(f);
    if (walkTok === tok || !walkTok) { [...P1, ...feet, bod, ...S2.flat()].forEach(p => { if (p) p.style.transform = ""; }); mood(P1[6], ""); P1[6].classList.add("idle"); walk.run = false; walkTok = null; if (on && d > 60) { play(bod, [kf("rotate(9deg)", "rotate(-9deg)", "rotate(4deg)", "none"), 460]); play(flip.firstChild, [kf("scale(1.05,.92)", "scale(.98,1.03)", "none"), 320]); if (d > 700) burst(S.at[h][1] + base(S.at[h][0]) + dir * 26, y, "#fff6e0", 12); } } done(on && refuse()); }; requestAnimationFrame(f); });
}
function face(x) { const f = heroEl[S.hero]?.querySelector(".flip"); if (f) { const d = x < S.at[S.hero][1] - 4 ? -1 : 1; if (+(f.dataset.d || 1) !== d) play(f.firstChild, [kf("scale(-.9,1.03)", "scale(.08,1.06)", "scale(1.06,.96)", "none"), 260]); f.setAttribute("transform", `scale(${d} 1)`); f.dataset.d = d; } }
async function go(r, x) { await walk(x, 428, false, r); draw(); save(); }
async function iris(fn) { if (fast || still) return fn(); const i = $("iris"), pos = () => { const [a, b] = place(S.hero); i.style.left = (a - cam.x) * size.k + "px"; i.style.top = (b - 90) * size.k + "px"; }; pos(); i.className = "on"; i.offsetWidth; i.className = "on shut"; await wait(330); await fn(); pos(); await wait(60); i.className = "on"; await wait(330); i.className = ""; }

const SHRUG = {
  take: { mags: ["That's not going in my apron.", "I lift. I don't lift that.", "It'd ruin the line of my apron."], dewey: ["I tried. It stayed.", "Too heavy, or I'm too sleepy.", "It's happy where it is."], gus: ["What if it belongs to someone?", "I'd rather not touch that. Or anything.", "I'd have to fill out a form."] },
  talk: { mags: ["It's giving me the silent treatment.", "Tough crowd.", "I've had worse dates."], dewey: ["We had a nice chat. I did most of it.", "It says hi.", "It's shy."], gus: ["I got nervous and forgot what to say.", "It's ignoring me. I'm used to it.", "What if it answers?"] },
  use: { mags: ["Nope. Not even with elbow grease.", "I've got a better idea. I just don't know it yet.", "That's a big ol' no."], dewey: ["I waved my hands at it. No magic.", "Hmm. Nope. Pretty, though.", "My wizard sense says no."], gus: ["That seems like how accidents start.", "I'd need a permit for that.", "I pictured doing it and got a cramp."] },
  look: { mags: ["Yep. That's a thing."], dewey: ["I see it. It sees me."], gus: ["I don't like how it's just sitting there."] },
  give: { mags: ["I've got nothing for it but attitude."], dewey: ["It already has my friendship."], gus: ["I don't think it wants anything from me."] }
};
const shrug = v => { const a = SHRUG[v][S.hero]; return a[Math.floor(Math.random() * a.length)]; };

async function run_(fn) { return run(fn); }
async function run(fn) { // one uninterruptible action, then the next chapter if this finished one
  if (busy) return; busy = true; walkTok = null; document.body.classList.add("busy");
  try { await fn(); const n = chapterNow(S); if (n > S.chap && playing) { S.chap = n; save(); await card(CHAPTER[n], `Chapter ${n}`); await wait(350); await SCENE[n]?.(); } }
  finally { verb = held = hover = null; busy = false; document.body.classList.remove("busy"); draw(); save(); }
}
async function act(v, id, item, fastFeet, r = S.at[S.hero][0]) {
  if (busy) return; const p = spots(r).find(q => q.id === id); if (!p) return; const o = p.o || 0;
  if (!await walk(clamp(val(p.x) + o, 40, 1240), p.y || 424, fastFeet, r) || busy) return;
  await run(async () => {
    const h = S.hero, b = val(p.box), a = val(p.actor); face(o + (a ? a[1] : b[0] + b[2] / 2)); await gesture(v, p, item);
    if (item) { const f = DO[`use ${item} ${id}`]; if (f && await f(h, S) !== false) return; if (!f || id === "fridge") { if (id === "fridge") return sendMenu(item); await say(h, p.actor && id !== "linda" ? `I don't think ${val(p.name)} wants my ${ITEM[item][0]}.` : shrug("use")); } return; }
    const f = DO[`${v} ${id}`]; if (f) await f(h, S); else { play(heroEl[h]?.querySelector(".head"), [kf("none", "rotate(-9deg)", "rotate(9deg)", "rotate(-6deg)", "none"), 600]); await say(h, shrug(v)); }
  });
}
const quiet = (t, f) => Object.assign([t, f], { quiet: 1 });
const sendMenu = item => choose([...Object.keys(HERO).filter(k => k !== S.hero).map(k => quiet(`Send the ${ITEM[item][0]} to ${HERO[k].name} (${HERO[k].era})`, () => sendTo(item, k))), quiet("Keep it", async () => {})]);
async function sendTo(item, k) { const from = S.hero; lose(item); sfx("zap"); S.inv[k].push(item); draw(); save(); if (!still && !fast) { const [x, y] = place(from); burst(x, y - 120, "#7dffea", 30); anim(from, "proud"); $("flash").classList.add("go"); await wait(420); $("flash").classList.remove("go"); toast(`${HERO[k].name} has the ${ITEM[item][0]}`); } }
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
function sfx(k) { if (k === "ouch") anim(S.hero, "jump"); else if (k === "zap" && busy) anim(S.hero, "jolt"); else if (k === "fanfare" && can()) document.querySelectorAll("#plays .actor").forEach((e, i) => { if (e.closest(".layer").style.display !== "none") play(bodyOf(e), MOVES.hop, { delay: i * 90 }); }); ({ pick: () => [523, 659, 880].forEach((f, i) => tone(f, i * .07, .12)), bell: () => { tone(1760, 0, 1.1, "sine", .14); tone(2640, 0, .7, "sine", .06); }, zap: () => { tone(180, 0, .45, "sawtooth", .06, 1900); tone(90, .1, .3, "square", .04, 700); }, thud: () => { tone(130, 0, .35, "triangle", .25, 40); shake(); }, coin: () => { tone(988, 0, .08); tone(1319, .08, .3); }, ouch: () => tone(900, 0, .3, "square", .06, 220), splash: () => [700, 500, 900, 400].forEach((f, i) => tone(f, i * .05, .16, "sine", .1, f / 2)), door: () => { tone(220, 0, .16, "triangle", .12, 140); tone(90, .16, .12, "triangle", .14, 60); }, whoosh: () => tone(120, 0, .6, "sine", .12, 900), fanfare: () => [523, 523, 659, 784, 659, 1047].forEach((f, i) => { tone(f, i * .12, .22, "square", .05); tone(f * .75, i * .12, .22, "triangle", .06); }) })[k]?.(); }
const TUNES = { "Today": { r: 196, s: .2, l: "triangle", c: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], m: [0, 4, 7, 9, 7, 4, 2, 99, 0, 4, 9, 7, 99, 4, 2, 99] }, "1885": { r: 174, s: .23, l: "square", c: [[0, 4, 7], [0, 4, 7], [5, 9, 12], [7, 11, 14]], m: [7, 99, 9, 7, 4, 99, 2, 0, 7, 99, 12, 9, 7, 4, 99, 99] }, "2285": { r: 130, s: .26, l: "sawtooth", c: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [6, 10, 13]], m: [12, 11, 99, 6, 8, 99, 3, 2, 99, 3, 6, 99, 11, 12, 99, 99] } };
function music() {
  let d = 400; if (ac && !muted && playing && !document.hidden) { const u = TUNES[ROOM[room()].era], bar = Math.floor(beat / 8) % 4, ch = u.c[bar], q = beat % 8, n = u.m[(beat + (Math.floor(beat / 32) % 2) * 3) % 16], hz = s => u.r * 2 ** (s / 12), sw = q % 2 ? u.s * .22 : 0; d = u.s * 1000;
    if (q % 4 === 0) tone(hz(ch[q ? 2 : 0]) / 2, 0, .26, "triangle", .12, 0, out); if (q % 4 === 2) { ch.forEach(c => tone(hz(c), 0, .11, "triangle", .035, 0, out)); hiss(0, .07, .05); } hiss(sw, .025, .02); if (n < 90 && Math.floor(beat / 32) % 4 !== 3) tone(hz(n + ch[0]) * 2, sw, .17, u.l, u.l === "triangle" ? .045 : .016, 0, out); beat++; }
  setTimeout(music, d);
}
function audio() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createBiquadFilter(); out.type = "lowpass"; out.frequency.value = 3400; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; music(); } catch (e) { ac = null; } }

// ---------- input
const find = (id, r) => spots(r).find(q => q.id === id), roomOf = g => g.closest("svg").dataset.room;
function hit(id, fastFeet, r = room()) { if (!playing || busy) return; hover = find(id, r); if (!hover) return; if (verb === "give" && !held) verb = null; line(); act(verb || val(hover.v), id, held, fastFeet, r); }
$("plays").addEventListener("click", e => { if (skip) return; const c = e.target.closest(".pet"); if (c && !busy && playing && !held) { e.stopPropagation(); pat(c); return; } const g = e.target.closest(".spot"); if (!g) return; e.stopPropagation(); if (e.detail > 1) walk.run = true; hit(g.dataset.id, e.detail > 1, roomOf(g)); });
$("plays").addEventListener("keydown", e => { const g = e.target.closest(".spot"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); if (skip) skip(); else hit(g.dataset.id, false, roomOf(g)); } });
const over = e => { const g = e.target.closest?.(".spot"); hover = g ? find(g.dataset.id, roomOf(g)) : null; if (!busy) line(); };
$("stage").addEventListener("pointerleave", () => pointer = null);
$("stage").addEventListener("pointermove", e => { if (e.pointerType === "touch") return; const b = $("stage").getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top]; over(e); }); $("plays").addEventListener("focusin", over);
$("stage").addEventListener("click", async e => {
  if (e.target.closest("#top, #mash")) return; if (skip) { skip(); return; } const m = e.target.closest("#map button"); if (busy || !playing) return;
  if (m) { if (m.dataset.r !== room()) { if (await walk(640, 432, true, m.dataset.r)) save(); } return; }
  const b = $("stage").getBoundingClientRect(), x = cam.x + (e.clientX - b.left) / size.k, y = (e.clientY - b.top) / size.k; if (e.detail > 1) walk.run = true;
  if (await walk(clamp(x, 60, VW * 4 - 60) - base(room()), clamp(y, 390, 455), e.detail > 1)) save();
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
addEventListener("pointermove", e => { if (!drag) return; if (!drag.el && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) { drag.el = document.createElement("div"); drag.el.className = "fly"; drag.el.innerHTML = `<svg viewBox="0 0 64 64">${ICON[drag.i]}</svg>`; document.body.append(drag.el); held = drag.i; verb = "use"; ui(); } if (drag.el) { drag.el.style.transform = `translate(${e.clientX}px,${e.clientY}px) scale(1.25)`; const g = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".spot"); hover = g ? find(g.dataset.id, roomOf(g)) : null; line(); } });
const dropped = e => { const d = drag; drag = null; if (!d?.el) return; d.el.remove(); dragged = true; setTimeout(() => dragged = false, 30); const t = e.type === "pointerup" ? document.elementFromPoint(e.clientX, e.clientY) : null, s = t?.closest(".spot"), h = t?.closest("#heroes button"), i = t?.closest(".item"); held = d.i; if (s) hit(s.dataset.id, false, roomOf(s)); else if (h) dropOn(h.dataset.h); else if (i && i.dataset.i !== d.i) combine(d.i, i.dataset.i); else { held = verb = null; ui(); } };
addEventListener("pointerup", dropped); addEventListener("pointercancel", dropped);
function reveal() { if (!playing || busy) return; const t = $("tags"); t.innerHTML = ""; for (const r of STRIP[era()]) for (const p of spots(r)) { const a = val(p.actor), b = val(p.box), x = base(r) + (p.o || 0) + (a ? a[1] : b[0] + b[2] / 2) - cam.x, y = a ? a[2] - CH[a[0]].h * a[3] * .55 : b[1] + b[3] / 2; if (x < 0 || x > size.vw) continue; const e = document.createElement("span"); e.textContent = val(p.name); e.style.left = x * size.k + "px"; e.style.top = y * size.k + "px"; t.append(e); } t.classList.add("show"); clearTimeout(reveal.t); reveal.t = setTimeout(() => t.classList.remove("show"), 2800); }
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
  drop = false; $("poster").innerHTML = `<rect x="-400" y="-400" width="2080" height="1300" fill="${glow("pst", "#d8ff6a", 1)}"/>` + F(N(18, i => ray(i)), "#7ed03a", 'class="rays"') + pool(640, 280, 520, 320, "#fff9b0", .85) + mold(80, 60, 1.6) + mold(1190, 90, 1.9) + F("M-400 560Q640 440 1680 560V1000H-400Z", grad("pf", [[0, "#8a3ac8"], [1, "#3a1070"]])) + G(925, 575, 1, CH.cling.draw()) + G(640, 600, 1.35, CH.moldred.draw()) + G(290, 640, 1.42, CH.gus.draw()) + G(1060, 634, 1.4, CH.mags.draw()) + G(440, 652, 1.18, CH.dewey.draw()) + G(815, 654, 1, CH.colonel.draw()) + G(560, 660, .85, CH.goose.draw());
  resize(); draw(); if (d && d.playing) { $("title").hidden = true; playing = true; }
  let last = performance.now(); (function loop(t) { const dt = Math.min(50, Math.max(1, (t || last) - last)); last = t || last; if (!fast && playing) { camera(dt); particles(last, dt); sky(last); if (!still) springs(dt); fidget(last); if (!still) for (const r in tiles) if (tiles[r].on) petStep(tiles[r], dt); if ((playT += dt) > 90) { playT = 0; look(); } } requestAnimationFrame(loop); })();
}
addEventListener("resize", resize);
{ const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 17; } g.putImageData(d, 0, 0); $("grain").style.backgroundImage = `url(${c.toDataURL()})`; }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, playing })); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
