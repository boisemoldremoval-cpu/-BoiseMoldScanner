// The point-and-click engine: walking, verbs, inventory, speech, cutscenes, saves and input.
// The 3D side of things (rooms, people, camera, picking) lives in world3d.js, and sound in sound.js.
"use strict";
const $ = id => document.getElementById(id), KEY = "story-lantern-1";
const VERBS = [["give", "Give"], ["take", "Pick up"], ["use", "Use"], ["open", "Open"], ["look", "Look at"], ["push", "Push"], ["close", "Close"], ["talk", "Talk to"], ["pull", "Pull"], ["walk", "Walk to"]], VKEY = { g: "give", p: "take", u: "use", o: "open", l: "look", s: "push", c: "close", t: "talk", y: "pull", w: "walk" };
const fresh = () => ({ v: 2, camp: CAMP, hero: "poppy", at: CAMP ? { poppy: ["camp", 640, 440], theo: ["shore", 560, 440], nia: ["loft", 690, 440] } : { poppy: ["town", 470, 430], theo: ["lake", 560, 430], nia: ["gate", 170, 430] }, inv: { poppy: [], theo: [], nia: [] }, f: {}, gags: {}, seen: {}, open: {}, chap: CAMP ? 7 : 1, started: false }), SLOT = () => CAMP ? KEY + "-fire" : KEY;
let S = fresh(), verb = null, held = null, busy = false, playing = false, hover = null, fast = false, zip = false;
let view = null, cast = [], skip = null, talking = null, walkTok = null, pointer = null, dragged = false, playT = 0;
const cam = { x: 0, z: 1, shake: 0 }, size = { w: 960, h: 480, k: 1, vw: 960 };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, log = [], cache = {};

const has = i => Object.values(S.inv).some(v => v.includes(i)), holder = i => Object.keys(S.inv).find(h => S.inv[h].includes(i));
const room = () => view || S.at[S.hero][0], val = v => typeof v === "function" ? v(S) : v;
const spots = (r = room()) => PLAYERS && r === view ? [...ROOM[r].spots.filter(p => !p.actor && !p.edge && p.v !== "take" && p.id !== "lantern" && !PLAYERS.some(q => q.id === p.id) && (!p.if || p.if(S))), ...PLAYERS] : ROOM[r].spots.filter(p => !p.if || p.if(S)), era = () => ROOM[room()].era, wx = h => base(S.at[h][0]) + S.at[h][1], wait = ms => fast || zip ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), can = () => !fast && !still && playing && !zip;

function save() { try { localStorage.setItem(SLOT(), JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
function set(f) { S.f[f] = true; draw(); save(); }
function give(h, i) { S.inv[h].push(i); save(); const go = () => { sfx("pick"); draw(); fly(i, h); }; if (showing) showing.p.then(go); else go(); }
function lose(i) { lost(i); for (const h in S.inv) S.inv[h] = S.inv[h].filter(x => x !== i); held = null; draw(); save(); }
function shake() { cam.shake = 1; }
function gag(id) { if (S.gags[id]) return; S.gags[id] = 1; save(); if (!fast) crowdDoes("laugh"); toast(`Silly thing ${Object.keys(S.gags).length} of ${Object.keys(GAGS).length}: ${GAGS[id]}`); }
function toast(t) { if (fast) return; if (/^Silly/.test(t)) sfx("silly"); const e = $("toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 2600); }

function put(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } }

function ui() {
  put("verbs", VERBS.map(([v, n]) => `<button data-v="${v}" class="${verb === v ? "on" : ""}">${n}</button>`).join(""));
  put("inv", S.inv[S.hero].map(i => `<button class="item ${held === i ? "on" : ""}" data-i="${i}" aria-label="${ITEM[i][0]}" title="${ITEM[i][0]}"><svg viewBox="0 0 64 64">${ICON[i]}</svg></button>`).join("") || `<p class="empty">${HERO[S.hero].name}'s pockets are empty.</p>`);
  put("heroes", Object.keys(HERO).map(h => S.chap < HERO[h].from ? `<button data-h="${h}" class="locked" disabled aria-label="${HERO[h].name} is waiting for a turn" style="--c:${HERO[h].col}"><img alt="" src="${FACE[h] || ""}"><b>${HERO[h].name}</b><span>Soon</span></button>` : `<button data-h="${h}" class="${S.hero === h ? "on" : ""} ${held && S.hero !== h ? "drop" : ""}" style="--c:${HERO[h].col}"><img alt="" src="${FACE[h] || ""}"><b>${HERO[h].name}</b><span>${held && S.hero !== h ? "Send" : HERO[h].era}</span></button>`).join(""));
  line();
}
function line() {
  bagFace();
  const s = sentence(hover), lit = hover && !verb && !held ? smart(hover) : ""; for (const b of $("verbs").children) b.classList.toggle("lit", b.dataset.v === lit); $("line").classList.toggle("idle", !verb && !held);
  $("line").textContent = s || goalNow();
}

// ---------- talking
async function say(who, text) {
  if (fast) { if (!CH[who]) throw Error("nobody is called " + who); log.push(`${who}: ${text}`); return; } if (zip) return; if (showing) await showing.p;
  talking = who; const s = $("say"); s.textContent = text; if (REFS.has(text)) { const c = document.createElement("cite"); c.textContent = REFS.get(text); s.append(c); } s.classList.toggle("word", REFS.has(text)); s.style.color = CH[who].color; s.hidden = false; $("live").textContent = `${HERO[who]?.name || NAMES[who]}: ${text}`; camera();
  const act = perform(who, text), t0 = performance.now(); let over = false, finish; const done = new Promise(r => finish = () => { over = true; r(); }), read = (1200 + text.length * 52) * (EASY ? 1.6 : 1); let timer = 0; skip = finish;
  speak(who, text).then(ms => { if (over) return; const left = () => Math.max(300, read - (performance.now() - t0)), tok = speaking;
    if (ms && tok?.device) { const last = performance.now() + ms * 1.8; const peek = () => { timer = !tok.on || performance.now() > last ? setTimeout(finish, left()) : setTimeout(peek, 150); }; peek(); } // the phone's own voice says when it has finished
    else timer = setTimeout(finish, ms ? ms + (EASY ? 1300 : 260) : left()); });
  await done; clearTimeout(timer); hush(); skip = null; talking = null; s.hidden = true; act(); await wait(90);
}
const GENTLE = { jesus: 1, angel: 1, mary: 1, roman: 1 }; // no clowning from these
const SHAPE = c => "a".includes(c) ? 1 : "ei".includes(c) ? 3 : "ouwq".includes(c) ? 2 : "mbpfv".includes(c) ? 4 : 5;
function perform(who, text) { // act the line, and let the others in the room react to it
  const A = actorOf(who); if (!A) return () => {}; if (A === heroA[S.hero] && (!deal?.item || deal.gone) && !A.pocketing) release(A); const f = feel(who, text), seq = [], P_ = gestures(who, text, f); A.feel(f); A.asleep_ = A.asleep; A.asleep = false; for (const w of text.toLowerCase().split(/\s+/)) { for (const c of w.replace(/[^a-z]/g, "").replace(/(.)\1/g, "$1")) seq.push(SHAPE(c)); seq.push(4); }
  if (still) { A.vis = 5; return () => { A.vis = 0; A.feel(""); }; }
  if (GENTLE[who]) { if (f === "happy") A.move("nod"); } else if (f === "shock") A.move("take"); else if (f === "angry") A.move("stomp"); else if (f === "happy" && /!/.test(text)) A.move("bounce"); else A.move("nod");
  let i = 0, g = 0, first = 1; const t0 = performance.now(), beat = () => { const n = P_[g++ % P_.length]; if (tempo(text) < 1000) A.strike(n); else if (first) { first = 0; A.strike(n); } else A.cue = n; }; g = KEYOF.has(text) ? 0 : Math.floor(Math.random() * P_.length); beat(); const t = setInterval(() => { const v = mouthNow(); A.vis = v > 0 ? v : seq[i++ % seq.length]; A.loud = v > 0 ? loudNow : .1 + Math.random() * .1; }, 50), b = setInterval(beat, tempo(text));
  const ears = hears(who, f), near = allActors().filter(e => e !== A); setTimeout(() => { if (talking === who) near.forEach((e, k) => { if (e.asleep) return; if (GENTLE[e.who]) { e.feel(f === "happy" ? "happy" : "", 1900); return; } const m = f === "angry" ? (VILLAIN[e.who] ? "happy" : "shock") : f; e.feel(m, 1900 + k * 200); if (m === "shock") { e.lv += .1; e.pv -= .12; if (k < 2) e.move("nod"); } else if (Math.random() < .6) e.move("nod"); }); }, 320);
  return () => { clearInterval(t); clearInterval(b); ears(); A.vis = 0; A.asleep = A.asleep_; A.strike("rest"); setTimeout(() => { if (talking !== who) A.feel(""); }, 900); };
}
function choose(opts) {
  return new Promise(done => {
    if (fast) { for (const o of opts) if (!o.quiet) log.push(`${S.hero}: ${o[0]}`); return done(choose.pick(opts)[1]()); }
    const c = $("choices"); c.innerHTML = opts.map((o, i) => `<button data-c="${i}"></button>`).join("");
    [...c.children].forEach((b, i) => { b.textContent = opts[i][0]; b.onclick = async () => { c.hidden = true; if (!opts[i].quiet) await say(S.hero, opts[i][0]); done(await opts[i][1]()); }; });
    c.hidden = false; c.firstChild.focus({ preventScroll: true });
  });
}
async function card(t, big) { if (fast || zip) return; const c = $("card"); c.innerHTML = big ? "<small></small><b></b>" : "<b></b>"; if (big) c.firstChild.textContent = big; c.lastChild.textContent = t; c.classList.add("show"); sfx("whoosh"); if (big) sfx("gong"); let over = false; const said = wait(big ? 450 : 250).then(() => over ? 0 : narrate(big && big !== t ? `${big}. ${t}` : t)); await Promise.race([Promise.all([wait(big ? 2600 : 1400), said.then(ms => wait(ms + 200))]), new Promise(r => skip = r)]); over = true; skip = null; hush(); c.classList.remove("show"); }
async function cut(r, title, fn, people = []) { const p = card(title); await wait(380); view = r; cast = people; $("skipBtn").hidden = fast; document.body.classList.add("scene"); bagOpen(false); draw(); await p; await wait(300); await fn(); $("skipBtn").hidden = true; document.body.classList.remove("scene"); zip = false; view = null; cast = []; draw(); }
function pull(word = "PULL!", n = 14) { // tap it as fast as you like; there is no way to fail
  if (fast) return Promise.resolve();
  return new Promise(done => { let c = 0; const m = $("mash"), b = $("mashBtn"); b.textContent = word; $("mashBar").style.width = "0"; m.hidden = false; b.focus();
    b.onclick = () => { c++; $("mashBar").style.width = c / n * 100 + "%"; shake(); sound("pop", .8, .7 + c * .05); const who = S.hero, A = actorOf(who); sound("splash", .5, 1.1); if (A) { burst(posOf(A).add(V3(0, 1.2, .5)), "#bfeaff", 14); A.move("crouch"); } if (c >= n) { m.hidden = true; b.onclick = null; done(); } }; });
}

// ---------- walking: streets are continuous, so any click anywhere is one walk
function setAt(h, X, y) { const st = STRIP[ROOM[S.at[h][0]].era], i = clamp(Math.floor(X / VW), 0, st.length - 1), r = st[i], moved = r !== S.at[h][0]; S.at[h] = [r, X - i * VW, y]; if (moved && !fast) { enter(); save(); } }
async function walk(x, y, run, r = S.at[S.hero][0]) {
  cam.pan = 0; const h = S.hero, tok = walkTok = {}, e = ROOM[S.at[h][0]].era, x0 = wx(h), y0 = S.at[h][2]; let x1 = base(r) + x, stop = null; const right = x1 > x0;
  for (let i = 1; i < STRIP[e].length; i++) { const b = i * VW; if (!openTo(e, i, S) && (right ? x0 < b && x1 > b : x0 > b && x1 < b)) { stop = doorId(e, i, right); x1 = b + (right ? -80 : 80); break; } }
  const refuse = () => { if (!stop) return true; setTimeout(() => DO[`use ${stop}`] && run_(() => DO[`use ${stop}`](h, S)), 0); return false; }, d = Math.hypot(x1 - x0, (y - y0) * 1.8); if (d < 5) { walkTok = null; return refuse(); }
  if (fast) { setAt(h, x1, y); walkTok = null; return !stop; } if (still) { setAt(h, x1, y); walkTok = null; draw(); return refuse(); }
  const A = heroA[h], dir = right ? 1 : -1; if (!A) { setAt(h, x1, y); return refuse(); } if (A.face_ * dir < 0) A.lv += dir * .12; A.step_ = null; A.stepDone?.(); A.letGo(); A.duckTo = 0; focus = null; if (A.card && !A.pocketing) holdItem(A, null); const head_ = clamp(Math.atan2((x1 - x0) * U, zOf(y) - zOf(y0)) / D, -128, 128); A.face_ = head_; A.strike("rest"); A.busy = 1; if (run || walk.run) A.feel("shock"); let gone = 0, last = performance.now(), foot = Math.floor(A.gait / Math.PI), turned = 0;
  const t00 = performance.now(); return new Promise(done => { const f = t => {
    const dt = clamp(t - last, 0, 60); last = t; const far = d - gone > 900, v = run || walk.run ? .86 : far ? .52 : .31, on = walkTok === tok && S.hero === h, left = d - gone, go_ = (turned ||= Math.abs(A.ry - head_) < 52 || t - t00 > 420) ? Math.min(1, .25 + gone / 45, .3 + left / 60) : 0; A.speed = v; const adv = Math.min(left, v * go_ * dt); gone += adv; A.gait += adv * U * stride(A); if (A.off) { const q = Math.exp(-dt / 160); A.off = Math.hypot(A.off[0] *= q, A.off[1] *= q) < .01 ? null : A.off; } if (turned) A.walk = lerp(A.walk, 1, Math.min(1, dt / 80)); const k = Math.min(1, gone / d);
    if (on) { const Y = y0 + (y - y0) * k; setAt(h, x0 + (x1 - x0) * k, Y); stand(h); const n = Math.floor(A.gait / Math.PI); if (n !== foot) { foot = n; footfall(h, v > .5); if (v > .5) burst(posOf(A).add(V3(-dir * .15, .05, 0)), "#fff6e0", 3, .4); } }
    if (on && k < 1) return requestAnimationFrame(f);
    if (walkTok === tok || !walkTok || S.hero !== h) { A.speed = A.busy = 0; A.feel(""); walk.run = false; if (walkTok === tok) walkTok = null; A.walk = 0; A.face_ = dir * 34; if (on && d > 60) { A.pv += .16; A.lv -= dir * .1; if (d > 700) { A.pv += .14; burst(posOf(A).add(V3(dir * .3, .05, 0)), "#fff6e0", 12, .7); } } }
    done(on && refuse()); }; requestAnimationFrame(f); });
}
function face(x) { const A = heroA[S.hero]; if (A) { const d = x < S.at[S.hero][1] - 4 ? -1 : 1; if (A.face_ * d < 0) A.lv += d * .1; A.face_ = d * 48; } }
async function go(r, x) { await walk(x, 428, false, r); draw(); save(); }
async function iris(fn) { if (fast || still) return fn(); const i = $("iris"), pos = () => { const A = heroA[S.hero]; if (!A) return; const b = $("stage").getBoundingClientRect(), [x, y] = project(posOf(A).add(V3(0, 1.3, 0))); i.style.left = x - b.left + "px"; i.style.top = y - b.top + "px"; }; pos(); i.className = "on"; i.offsetWidth; i.className = "on shut"; await wait(330); await fn(); camera(); stand(S.hero); pos(); await wait(60); i.className = "on"; await wait(330); i.className = ""; }

const ODD_J = { poppy: "He smiled at me. I think he liked that I offered.", theo: "He smiled. He told me, with his eyes, to keep it.", nia: "He smiled. I think he's just glad that I asked." };
const shrug = v => { const a = (SHRUG[v] || WONT[v])[S.hero]; return a[Math.floor(Math.random() * a.length)]; };

async function run_(fn) { return run(fn); }
async function run(fn) { // one uninterruptible action, then the next chapter if this finished one
  if (busy) return; busy = true; walkTok = null; document.body.classList.add("busy");
  const was = GOAL[S.chap]?.map(([, ok]) => ok(S)) || [], ch = S.chap;
  try { await fn(); if (showing) await showing.p; if (!fast) GOAL[ch]?.forEach(([t, ok], i) => { if (!was[i] && ok(S)) { toast(`Quest done: ${t}`); sfx("silly"); } }); if (playing) await skits(); const n = chapterNow(S); if (n > S.chap && playing) { const was_ = S.chap; S.chap = n; save(); await talkAbout(was_); await card(CHAPTER[n], `Chapter ${n}`); await wait(350); await SCENE[n]?.(); } }
  finally { if (can()) release(heroA[S.hero]); verb = held = hover = null; busy = false; document.body.classList.remove("busy"); draw(); save(); }
}
async function act(v, id, item, fastFeet, r = S.at[S.hero][0]) {
  if (busy) return; const p = spots(r).find(q => q.id === id); if (!p) return; const o = p.o || 0;
  if (!await walk(clamp(val(p.x) + o, 40, 1240), p.y || 424, fastFeet, r) || busy) return;
  if (v === "walk") { verb = null; ui(); return; } const asked = v; if (!item) v = means(v, id);
  await run(async () => {
    const h = S.hero, b = val(p.box), a = val(p.actor); face(o + (a ? a[1] : b[0] + b[2] / 2)); if (v === "look") S.seen[id] = 1; if (p.edge && (v === "close" || v === "push" || v === "pull")) { sfx("shut"); return say(h, ODD[v === "close" ? "doorshut" : "doorpush"][h]); } await gesture(v, p, item);
    if (item) { const f = DO[`use ${item} ${id}`]; if (f && await f(h, S) !== false) return; if (!f) { if (id === "lantern") return sendMenu(item); if (id === "jesus") return say(h, ODD_J[h]); if (asked === "give" && !p.actor) return say(h, ODD.hands[h]); await say(h, p.actor ? `I don't think ${val(p.name)} needs my ${ITEM[item][0]}.` : shrug("use")); } return; }
    const f = DO[`${v} ${id}`]; if (f) await f(h, S); else await say(h, shrug(v));
  });
}
const quiet = (t, f) => Object.assign([t, f], { quiet: 1 });
const sendMenu = item => choose([...Object.keys(HERO).filter(k => k !== S.hero && S.chap >= HERO[k].from).map(k => quiet(`Send the ${ITEM[item][0]} to ${HERO[k].name} (${HERO[k].era})`, () => sendTo(item, k))), quiet("Keep it", async () => {})]);
async function sendTo(item, k) { const from = S.hero; await warp(from, item); lose(item); sfx("zap"); S.inv[k].push(item); draw(); save(); if (!still && !fast) { const A = actorOf(from); if (A) burst(posOf(A).add(V3(0, 1.4, .3)), "#7dffea", 36, 1.4); anim(from, "proud"); $("flash").classList.add("go"); await wait(420); $("flash").classList.remove("go"); toast(`${HERO[k].name} has the ${ITEM[item][0]}`); } }
async function combine(a, b) { const f = COMBO[[a, b].sort().join("+")]; sfx(f ? "combine" : "no"); await run(async () => { await meld(a, b); return f ? f(S.hero) : say(S.hero, "Those two don't go together. I tried."); }); }
async function onSelf(i) { await run(async () => SELF[i] ? SELF[i](S.hero) : say(S.hero, `I don't need the ${ITEM[i][0]}. Somebody else might.`)); }

function nextStep() { return STEP.find(q => !q.ok(S)); }
function hintBox(gentle) {
  const q = nextStep(); if (!q) return "You've done everything, dear!";
  for (const i of [q.item, q.with]) if (i && holder(i) && holder(i) !== q.by) return `${HERO[holder(i)].name} has the ${ITEM[i][0]}, but ${HERO[q.by].name} needs it. Drop it on ${HERO[q.by].name}'s picture.`;
  return gentle ? nudgeOf(q) : q.hint;
}
const hint = () => say("gran", hintBox());

// ---------- input
const find = (id, r) => spots(r).find(q => q.id === id), spotOf = e => { const q = e ? pickAt(e.clientX, e.clientY) : null; return q?.id ? q : null; };
function hit(id, fastFeet, r = room()) { if (!playing || busy) return; hover = find(id, r); if (!hover) return; if (verb === "give" && !held) { hover = null; bagOpen(true); $("inv").animate?.([{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], 260); sound("no", .5); line(); return; } line(); act(verb || smart(hover), id, held, fastFeet, r); }
const over = e => { const t = e.target.closest?.("#hot button"), q = t ? (([r, id]) => ({ r, id }))(t.dataset.spot.split("/")) : e.type === "pointermove" && !e.target.closest("#top, #map, #mash") ? pickAt(e.clientX, e.clientY) : null; hover = q?.id ? find(q.id, q.r) : null; $("stage").style.cursor = !busy && (q?.id || q?.pet) ? "pointer" : ""; if (!busy) line(); };
$("hot").addEventListener("click", e => { const t = e.target.closest("button"); if (!t) return; e.stopPropagation(); if (skip) return skip(); const [r, id] = t.dataset.spot.split("/"); hit(id, false, r); }); $("hot").addEventListener("focusin", over);
$("stage").addEventListener("pointerleave", () => { pointer = null; });
$("stage").addEventListener("pointermove", e => { if (e.pointerType === "touch" || !playing) return; const b = $("stage").getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top]; over(e); });
$("stage").addEventListener("click", async e => {
  if (e.target.closest("#top, #mash, #hot, #skipBtn, #coin") || tapUsed) return; if (skip) { skip(); return; } const m = e.target.closest("#map button"); if (busy || !playing) return;
  if (m) { if (m.dataset.r !== room()) { if (await walk(640, 432, true, m.dataset.r)) save(); } return; }
  const q = pickNear(e.clientX, e.clientY); if (!q) return; if (q.pet) { if (!held) pat(q.pet); return; } if (e.detail > 1) walk.run = true; if (q.id) { hit(q.id, e.detail > 1, q.r); return; }
  ripple(e); if (verb === "walk") { verb = null; ui(); } if (await walk(clamp(q.x, 60, VW * STRIP[era()].length - 60) - base(room()), q.y, e.detail > 1)) save();
});
// Fingers are wider than arrows: a tap that just misses something still counts
function pickNear(x, y) { const q = pickAt(x, y); if (q?.id || q?.pet || !document.body.classList.contains("touch")) return q; for (const d of [16, 30]) for (let a = 0; a < 8; a++) { const n = pickAt(x + Math.cos(a * .785) * d, y + Math.sin(a * .785) * d); if (n?.id && !find(n.id, n.r)?.edge) return n; } return q; }
// Press and hold (or right-click) for every choice, big and close to the finger. Swipe to look along the street.
let finger = null, tapUsed = false; const spent = () => { tapUsed = true; setTimeout(() => tapUsed = false, 60); };
addEventListener("pointerdown", e => { if (!$("coin").hidden && !e.target.closest("#coin")) { shutCoin(); if (e.target.closest("#stage")) tapUsed = true; } }, true);
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { if (tapUsed) spent(); clearTimeout(finger?.t); finger = null; });
$("stage").addEventListener("pointerdown", e => { if (tapUsed || e.button || e.target.closest("button")) return; const x = e.clientX, y = e.clientY; finger = { x, y, at: x, t: setTimeout(() => { if (finger && !finger.pan && wheel(x, y)) { tapUsed = true; coin.held = true; } }, 380) }; if (e.pointerType !== "mouse") nameAt(x, y); });
$("stage").addEventListener("pointermove", e => { if (!finger || e.pointerType === "mouse") return; if (!finger.pan && Math.abs(e.clientX - finger.x) > 14) { finger.pan = 1; clearTimeout(finger.t); } if (finger.pan && playing && !view && !walkTok) { tapUsed = true; const d = (finger.at - e.clientX) / size.k; cam.pan = (cam.pan || 0) + d; cam.x = aim(); } finger.at = e.clientX; });
$("stage").addEventListener("contextmenu", e => { e.preventDefault(); if (!verbsOn) { wheel(e.clientX, e.clientY); return; } const q = pickNear(e.clientX, e.clientY); if (!q?.id || skip || busy || !playing) return; held = verb = null; hit(q.id, false, q.r); }); // right button: do the lit verb
$("inv").addEventListener("contextmenu", e => { e.preventDefault(); const i = e.target.closest(".item")?.dataset.i; if (i && verbsOn && !busy && playing && e.pointerType !== "touch") { held = null; onItem("look", i); } });
$("skipBtn").onclick = () => { zip = true; if (skip) skip(); };
function ripple(e) { if (still) return; const b = $("stage").getBoundingClientRect(), d = document.createElement("i"); d.className = "ripple"; d.style.left = e.clientX - b.left + "px"; d.style.top = e.clientY - b.top + "px"; $("stage").append(d); setTimeout(() => d.remove(), 500); }
$("panel").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (dragged || !b || b.dataset.c || busy || !playing) return;
  if (b.dataset.v) { verb = verb === b.dataset.v ? null : b.dataset.v; if (!["use", "give"].includes(verb)) held = null; hover = null; ui(); }
  else if (b.id === "bag") { if (held) { held = verb = null; ui(); } else bagOpen(!document.body.classList.contains("bagopen")); }
  else if (b.dataset.i) { const i = b.dataset.i; bagOpen(false); if (verb && !["use", "give", "walk"].includes(verb)) onItem(verb, i); else if (held && held !== i) combine(held, i); else { held = held === i ? null : i; if (verb !== "give") verb = held ? "use" : null; ui(); } }
  else if (b.dataset.h && S.chap >= HERO[b.dataset.h].from) dropOn(b.dataset.h);
});
function dropOn(h) { if (held) { const i = held; if (h === S.hero) onSelf(i); else run(() => sendTo(i, h)); } else if (S.hero !== h) { walkTok = null; verb = hover = null; sfx("whoosh"); iris(async () => { S.hero = h; draw(); save(); }); } }
let drag = null; // drag an item onto the scene, another item, or a friend
$("inv").addEventListener("pointerdown", e => { const b = e.target.closest(".item"); if (b && !busy && playing) { const i = b.dataset.i, x = e.clientX, y = e.clientY; drag = { i, x, y }; drag.t = setTimeout(() => { if (!drag || drag.el) return; drag = null; dragged = true; setTimeout(() => dragged = false, 700); held = null; coin.held = true; bagOpen(false); coin(x, y, ITEM[i][0], [["look", "Look", () => run(() => say(S.hero, ITEM[i][1]))], ["self", "Use on me", () => onSelf(i)]]); }, 430); } });
addEventListener("pointermove", e => { if (!drag) return; if (!drag.el && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) { clearTimeout(drag.t); drag.el = document.createElement("div"); drag.el.className = "fly"; drag.el.innerHTML = `<svg viewBox="0 0 64 64">${ICON[drag.i]}</svg>`; document.body.append(drag.el); held = drag.i; verb = "use"; ui(); } if (drag.el && document.body.classList.contains("bagopen") && e.clientY < $("inv").getBoundingClientRect().top - 8) bagOpen(false); if (drag.el) { drag.el.style.transform = `translate(${e.clientX}px,${e.clientY}px) scale(1.25)`; const g = spotOf(e); hover = g ? find(g.id, g.r) : null; line(); } });
const dropped = e => { const d = drag; drag = null; clearTimeout(d?.t); if (!d?.el) return; d.el.remove(); dragged = true; setTimeout(() => dragged = false, 30); const t = e.type === "pointerup" ? document.elementFromPoint(e.clientX, e.clientY) : null, s = t?.closest("#stage") && !t.closest("#top, #map") ? spotOf(e) : null, h = t?.closest("#heroes button"), i = t?.closest(".item"); held = d.i; if (s) hit(s.id, false, s.r); else if (h && S.chap >= HERO[h.dataset.h].from) dropOn(h.dataset.h); else if (i && i.dataset.i !== d.i) combine(d.i, i.dataset.i); else { held = verb = null; ui(); } };
addEventListener("pointerup", dropped); addEventListener("pointercancel", dropped);
function reveal() { if (!playing || busy) return; const t = $("tags"), b = $("stage").getBoundingClientRect(), put = []; t.innerHTML = ""; for (const r of STRIP[era()]) if (tiles[r]?.on) for (const p of spots(r)) { const [X, Y] = spotScreen(r, p.id), x = X - b.left; let y = Y - b.top; if (x < 0 || x > size.w) continue; const e = document.createElement("span"); e.textContent = val(p.name); t.append(e); const w = e.offsetWidth / 2; for (let k = 0; k < 12 && put.some(([a, c, d]) => Math.abs(a - x) < w + d && Math.abs(c - y) < 25); k++) y += 13; put.push([x, y, w]); e.style.left = clamp(x, w + 4, size.w - w - 4) + "px"; e.style.top = y + "px"; } t.classList.add("show"); clearTimeout(reveal.t); reveal.t = setTimeout(() => t.classList.remove("show"), 2800); }
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("coin").hidden) shutCoin(); else if (skip) skip(); else if (!$("menu").hidden) $("menu").hidden = true; else if (!busy) { verb = held = null; ui(); } }
  const vk = VKEY[e.key.toLowerCase()]; if (vk && verbsOn && playing && !busy && !e.metaKey && !e.ctrlKey && !e.altKey && $("menu").hidden && $("puz").hidden) document.querySelector(`#verbs [data-v="${vk}"]`)?.click();
  if (e.key === " " && skip) { e.preventDefault(); skip(); } if (e.key === "h" && !e.metaKey && !e.ctrlKey) reveal();
  if (/^[1-3]$/.test(e.key) && playing && !busy && $("menu").hidden) document.querySelectorAll("#heroes button")[e.key - 1].click();
});
$("spotBtn").onclick = reveal; $("sound").onclick = () => { if (!muted && ac?.state !== "running") audio(); else setMute(!muted); soundLabel(); };
let hintAt = "", hintN = 0; $("menuBtn").onclick = () => { $("chap").textContent = `Chapter ${S.chap}: ${CHAPTER[S.chap]}`; questMap(); const d = STEP.filter(q => q.ok(S)).length; $("prog").style.width = d / STEP.length * 100 + "%"; $("gagline").textContent = `Silly things found: ${Object.keys(S.gags).length} of ${Object.keys(GAGS).length}`; $("hintText").textContent = ""; $("hintBtn").textContent = "Give me a hint"; $("restart").textContent = "Start over"; $("goto").innerHTML = $("map").innerHTML; $("menu").hidden = false; $("menu").scrollTop = 0; $("menuClose").focus({ preventScroll: true }); };
$("goto").onclick = async e => { const n = e.target.closest("button")?.dataset.r; if (!n) return; $("menuClose").click(); if (!busy && n !== room() && await walk(640, 432, true, n)) save(); };
$("newsBtn").onclick = () => { if (busy) return; $("menu").hidden = true; run(async () => { await tried(beads()); await tried(facts()); await think("invite"); }); }; $("viewBtn").onclick = () => { setView(turned ? "up" : "side"); $("menu").hidden = true; }; $("classicBtn").onclick = () => { verbsOn = !verbsOn; keep("lantern-words", verbsOn ? "1" : "0"); $("menu").hidden = true; resize(); draw(); };
$("turn").onclick = e => { const v = e.target.closest("button")?.dataset.view; if (v) setView(v); };
$("menuClose").onclick = () => { $("menu").hidden = true; if (!skip) hush(); }; $("hintBtn").onclick = () => { const k = nextStep()?.hint || ""; if (k !== hintAt) { hintAt = k; hintN = 0; } const t = hintBox(!hintN++); $("hintText").textContent = t; $("hintBtn").textContent = "Tell me more"; tell("gran", t); };
$("restart").onclick = () => { if ($("restart").textContent !== "Really start over?") { $("restart").textContent = "Really start over?"; return; } if (busy) { $("restart").textContent = "Finish the scene first"; return; } $("menu").hidden = true; begin(true); };
const kept = () => { try { const s = JSON.parse(localStorage.getItem(SLOT())); return s && s.started && s.at && s.inv ? s : null; } catch (e) { return null; } };
const load_ = s => { S = Object.assign(fresh(), s); for (const k in S.f) if (k.startsWith("sc_") || k === "cross_") delete S.f[k]; };
const enterWorld = (c, isNew) => { world(c); const s = isNew ? null : kept(); if (s) load_(s); return begin(!s); };
$("playBtn").onclick = () => enterWorld(false, true); $("cont").onclick = () => enterWorld(false); $("again").onclick = () => begin(true); $("fireBtn").onclick = () => enterWorld(true); $("fire2").onclick = () => enterWorld(true);
$("homeBtn").onclick = () => { if (busy) { $("homeBtn").textContent = "Finish the scene first"; return; } save(); hush(); $("menu").hidden = true; playing = false; walkTok = null; front(); posterOn(); resize(); };
function front() { const was = CAMP; world(false); const s = kept(); $("cont").hidden = !s; $("playBtn").textContent = s ? "New game" : "Play"; world(true); $("fireBtn").textContent = kept() ? "Back to the campfire" : "Campfire stories"; world(was); $("homeBtn").textContent = "Title page"; $("title").hidden = false; }

async function begin(isNew) {
  audio(); hush(); $("title").hidden = $("end").hidden = true; posterOff(); playing = true; snap = true; verb = held = null; resize();
  if (!isNew) { draw(); return; }
  S = fresh(); S.started = true; draw(); save(); await run(async () => { await card("The Story Lantern"); await card(CHAPTER[S.chap], `Chapter ${S.chap}`); await wait(300); await INTRO(); }); if (S.chap === 1 || S.chap === 7) toast(document.body.classList.contains("touch") ? verbsOn ? "Pick a verb, then tap something. Or just tap, and the lit verb happens." : "Tap to do things. Hold for the icon ring. Your pockets are in the corner." : "Pick a verb, then click something. The right button does the lit verb.");
}
$("notice2").textContent = NOTICE[BIBLE];
function ending() { const n = Object.keys(S.gags).length; $("endGags").textContent = `You found ${n} of ${Object.keys(GAGS).length} silly things, and all ${Object.keys(DISCO).length} things about Jesus.`; $("notice").textContent = NOTICE[BIBLE]; document.querySelectorAll("#end [data-w]").forEach(e => e.hidden = (e.dataset.w === "fire") !== CAMP); $("again").textContent = CAMP ? "Hear them again" : $("again").dataset.t ||= $("again").textContent; S = fresh(); save(); playing = false; $("end").hidden = false; endSound(); $("again").focus({ preventScroll: true }); }

function start(d) {
  let saved = d && d.S; if (saved?.camp) world(true); if (!saved) saved = kept();
  if (saved && saved.started && saved.at && saved.inv) { load_(saved); $("cont").hidden = false; $("playBtn").textContent = "New game"; }
  if (gl) { portraits(); icons3d(); } if (d && d.playing) { $("title").hidden = true; playing = true; } else { front(); posterOn(); } resize(); draw();
  let last = performance.now(), nap = 0, even = 16.7, now = last; (function loop(t) { const real = t || last, gap = Math.min(50, Math.max(1, real - last)); last = real; even = gap > 34 ? gap : lerp(even, gap, .12); const dt = clamp(even + clamp((real - now - even) * .12, -6, 6), 1, 50); now += dt; if (Math.abs(real - now) > 120) now = real; // phones deliver frames unevenly: the clock is smoothed so that movement is not
    if (gl && !fast) { if (poster && !$("title").hidden) posterStep(dt, now); else if (playing || !$("end").hidden) { camera(dt); fidget(now); frame3(dt, now); if ((nap += dt) > 100) { nap = 0; hotMove(); } } } requestAnimationFrame(loop); })(); window.READY = true;
  for (const m of INTRO.toString().matchAll(/say\("(\w+)", "([^"]+)"/g)) { const n = vidx.get(lineHash(m[1] + "|" + m[2])); if (n !== undefined) chunk(n); } // the opening's voices, ready before Play is pressed
}
addEventListener("resize", resize);
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, playing })); const opened = d => Promise.race([Promise.all(["20px Chango", "700 16px Grandstander"].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => start(d)); // signs are painted with these fonts
hot?.ready ? hot.ready(opened) : opened(hot?.data ?? {});
