// Puts the story on the 3D stage: builds each place, keeps people and things in step with the
// game state, and handles the camera, critters, gestures, walking cycles and what is under the pointer.
"use strict";
const tiles = {}, heroA = {}, SHOWN = new THREE.Group(); let gone = null, hereNow = "", doors3 = [], doorsKey = "", quality = LITE ? -1 : 2; // 2 is best; it steps down by itself on slow computers, and -1 has no shadows
scene.add(SHOWN);
const U = 1 / 100, ELEV = s => ({ "road.zac": S.f.up ? [2.2, -.62] : null, "hills.woolly": S.f.fed ? null : [.5, -.55], "sea.peter": [.3, .2], "sea.jesus": S.f.sc_sleep ? [.62, .35] : [.3, .2], "lake.goose": S.f.goose ? null : [.3, .15], "gate.jesus": [0, .1], "hills.angel": [.45, -.5] })[s];
const WIDE = { biscuit: 1.9, woolly: 1.4, goose: 1.1 }, SIDE = { goose: 1, biscuit: 1, woolly: 1 };

function watch(s, seen) { return { ...s, rule: void 0, get rule() { seen.add("rule"); return s.rule; }, f: new Proxy(s.f, { get: (t, k) => { if (typeof k === "string") seen.add(k); return t[k]; } }) }; } // notes which facts a prop looked at, so it is rebuilt only when they change
const factKey = seen => [...seen].map(k => k === "rule" ? S.rule : !!S.f[k]).join();
function tile(r) { if (tiles[r]) return tiles[r]; const root = grp([base(r) * U, 0, 0]); root.visible = false; SHOWN.add(root); return tiles[r] = { r, root, set: null, nodes: new Map(), pets: null, on: false }; }
const zoneZ = b => { const y = b[1] + b[3]; return y > 384 ? zOf(y) * .55 : -.95; };
function pickBox(p) { // an invisible box you can click
  const a = val(p.actor), b = val(p.box), m = new THREE.Mesh(geo("pick", () => new THREE.BoxGeometry(1, 1, 1)), MAT.glow); m.visible = false; m.userData.keep = true; m.userData.spot = p.id;
  if (a) { const h = CH[a[0]].h * U * a[3]; m.scale.set((WIDE[a[0]] || 1.15) * a[3], h, .9); m.position.y = h / 2; }
  else if (p.edge) { const right = b[0] > 600; m.scale.set(.55, 3.15, 2.7); m.position.set(right ? 12.55 : .25, 1.58, 1.05); }
  else { const lo = Math.max(0, (374 - b[1] - b[3]) * U), hi = Math.max(lo + .36, (374 - b[1]) * U); m.scale.set(b[2] * U, hi - lo, b[2] * b[3] < 6200 ? 1.5 : .95); m.position.set(0, (lo + hi) / 2, .06); }
  return m; }
const backs = {}; function backdrop(r) { // sky, water and far hills are shared by every place along one road
  const e = ROOM[r].era, f = BACK[e], key = (S.chap > 5) + "", o = backs[e]; if (!f || o?.key === key) return; if (o) free(o.g); const g = grp(); f(g, S); bake(g, 1); SHOWN.add(g); backs[e] = { g, key }; }
function render(r) {
  backdrop(r);
  const t = tile(r), first = !t.set, sk = String(SETKEY[r]?.(S.f) || "");
  if (t.setKey !== sk) { if (t.set) free(t.set); t.setKey = sk; t.set = grp(); SET[r](t.set, S); bake(t.set, 1); t.root.add(t.set); }
  const seen = new Set();
  for (const p of spots(r)) { seen.add(p.id); let n = t.nodes.get(p.id); const a = val(p.actor), b = val(p.box);
    if (a) { const key = a[0] + "|" + a[4]; if (!n || n.key !== key) { const old = n?.A, A = castActor(a[0], a[4], a[3]); A.npc = 1; if (n) { t.root.remove(n.g); free(n.g); } const g = grp(null, A.root); if (a[4] === "sleep") { A.asleep = true; A.root.rotation.z = -1.42; A.root.position.set(-1.25, .66, .1); const q = grp(null, as(2, box(2.7, .34, .8, "#8a5a34", [-.1, .17, .05], null, "mat", .05)), box(.85, .3, .7, "#e8d8b0", [.85, .46, .1], [0, 0, .08], "mat", .12)); bake(q, 1); g.add(q); } if (a[4] === "ride") A.root.position.set(.02, .74, -.16); if (a[4] === "kneel") { A.root.position.y = -.52; A.pitch = 6; } n = { key, g, A, p, pick: pickBox(p) }; g.add(n.pick); t.root.add(g); t.nodes.set(p.id, n); if (old) { A.ry = old.ry; A.face_ = old.face_; if (!first && !GENTLE[a[0]]) A.move("hop"); } else if (!first) arrive(n, p); }
      const pk = a.slice(1, 4).join() + (ELEV(r + "." + p.id) || ""); if (n.pk !== pk) { n.pk = pk; n.off = 0; const [ey, ez] = ELEV(r + "." + p.id) || [0, zOf(a[2])]; n.x = (a[1] + (p.o || 0)) * U; n.g.position.set(n.x, ey, ez); n.A.k = a[3]; } }
    else { const f = PROP[`${r}.${p.id}`] || PROP[p.id], key = n && !p.edge ? factKey(n.facts) : ""; if (!n || n.key !== key || n.box !== String(b)) { const had = !!n; if (n) { t.root.remove(n.g); free(n.g); } const facts = new Set(), g = grp([p.edge ? 0 : (b[0] + b[2] / 2 + (p.o || 0)) * U, 0, p.edge ? 0 : zoneZ(b)]); if (f) { f(g, watch(S, facts)); TRIM[`${r}.${p.id}`]?.(g, S); bake(g, 1); } n = { g, p, facts, box: String(b), pick: pickBox(p) }; n.key = p.edge ? "" : factKey(facts); g.add(n.pick); t.root.add(g); t.nodes.set(p.id, n); if (had) wob3(g, .6); else if (!first) arrive(n, p); } } }
  for (const [id, n] of t.nodes) if (!seen.has(id)) { t.nodes.delete(id); const [x, y] = project(n.pick.getWorldPosition(V3())); gone = { x, y, t: performance.now() }; t.root.remove(n.g); free(n.g); }
  if (!t.pets) { t.pets = []; if (!still) pets(t); }
}
function arrive(n, p) { if (n.A) { if (GENTLE[n.A.who]) burst(headOf(n.A).add(V3(0, -.6, 0)), "#fff0c0", 26, .8); else n.A.move("hop"); return; } if (p.id === "cactus") { shake(); tw(k => n.g.position.y = -4 * (1 - Math.min(1, k * 1.2)) ** 3 + Math.sin(k * 18) * .05 * (1 - k), 1700); } else tw(k => n.g.scale.setScalar(k < 1 ? Math.max(.01, 1 - Math.cos(k * 11) * Math.exp(-k * 5)) : 1), 700); }
function stand(h) { // put a hero where the story says they are
  const i = cast.indexOf(h), [r, x, y] = i >= 0 ? [view, castX(i), 442] : S.at[h]; let A = heroA[h]; if (!A) { A = heroA[h] = castActor(h); A.face_ = A.ry = 28; SHOWN.add(A.root); }
  A.at = r; A.root.visible = ROOM[r].era === era() && (!view || r === view); const o = i < 0 && A.off || [0, 0]; A.root.position.set((base(r) + x) * U + o[0], 0, zOf(y) + o[1]); }
function draw() {
  if (!gl) { ui(); return; } const e = era(), names = STRIP[e], nd = names.map((_, i) => i).slice(1); for (const r in tiles) if (ROOM[r].era !== e) show(tiles[r], false);
  if (draw.r !== e + S.hero + view) { draw.r = e + S.hero + view; cam.x = aim(); cam.z = 1; snap = true; }
  for (const r of names) if (near(r)) { render(r); show(tiles[r], true); } else if (tiles[r]) { tiles[r].stale = true; }
  for (const h in HERO) stand(h);
  const key = e + nd.map(i => openTo(e, i, S)); if (key !== doorsKey) { doorsKey = key; for (const d of doors3) free(d.g); doors3 = nd.map(i => doorway3(e, i, S)); for (const d of doors3) SHOWN.add(d.g); }
  enter(); ui(); hotspots(); gl.shadowMap.needsUpdate = true;
}
let snap = true;
const near = r => base(r) < cam.x + size.vw + 420 && base(r) + VW > cam.x - 420;
function show(t, on) { t.on = on; t.root.visible = on; if (on) t.stale = false; }
function enter() { const r = room(), k = r + S.chap + !!S.f.king; if (hereNow === k) return; hereNow = k; $("map").innerHTML = STRIP[ROOM[r].era].map(n => `<button data-r="${n}" class="${n === r ? "on" : ""}" ${reach(r, n) ? "" : "disabled"}>${SHORT[n]}</button>`).join(""); if (snap) { moodNow = null; } place_(r); }
const reach = (a, b) => { const st = stripOf(a), i = st.indexOf(a), j = st.indexOf(b); for (let k = Math.min(i, j) + 1; k <= Math.max(i, j); k++) if (!openTo(ROOM[a].era, k, S)) return false; return true; };
const castX = i => (view === "gate" ? 290 : 400) + i * 116;

// ---------- finding people, and turning 3D points into places on screen
const actorOf = who => heroA[who]?.root.visible ? heroA[who] : nodeOf(who)?.A, nodeOf = who => { for (const r of [room(), ...stripOf(room())]) for (const n of tiles[r]?.nodes.values() || []) if (n.A?.who === who && tiles[r].on) return n; return null; };
const allActors = () => { const L = []; for (const h in heroA) if (heroA[h].root.visible) L.push(heroA[h]); for (const r in tiles) if (tiles[r].on) for (const n of tiles[r].nodes.values()) if (n.A) L.push(n.A); return L; };
const posOf = A => A.root.getWorldPosition(V3()), headOf = A => posOf(A).add(V3(0, A.h * U * A.k, 0));
const project = v => { const b = $("stage").getBoundingClientRect(), q = v.clone().project(lens); return [b.left + (q.x + 1) / 2 * b.width, b.top + (1 - q.y) / 2 * b.height]; };
const anim = (who, name) => { if (can()) { const A = actorOf(who); if (A) { A.move(name); sound(MOVE_SND[name], .35, .95 + Math.random() * .1); } } };
function place(who) { const A = actorOf(who); if (!A) return [cam.x + size.vw / 2, 260, 1]; const p = posOf(A); return [p.x / U, 400, A.k]; } // street position, for the camera and the picture wipe
const nodeAt = id => tiles[room()]?.nodes.get(id);
function touch(id, h) { const n = nodeAt(id); if (n) objSound(id, n); if (!n || !can()) return; if (n.A) { if (n.A.slap) { const A = heroA[h || S.hero]; n.A.slap(A ? Math.sign(posOf(n.A).x - posOf(A).x) * 2.6 : 0, 1.2); sound("pet_blob", .7, .7); } else n.A.move("hop"); return; } touch3(n, id, h); }
function fly(i, h) { // the item sails from where it was into the pockets
  if (!can() || view) return; const A = heroA[S.hero]; if (h === S.hero && A.grip) { gone = null; gain(i, A); return; } const to = $(h === S.hero ? "inv" : "heroes").getBoundingClientRect(), over = project(headOf(A).add(V3(0, .1, 0))), from = gone && performance.now() - gone.t < 900 ? [gone.x, gone.y] : project(posOf(A).add(V3(0, 1.1, .4))); gone = null; burst(headOf(A), "#ffe45e"); A.strike("cheer"); A.feel("happy", 1500); setTimeout(() => !A.vis && A.strike("rest"), 950);
  const e = document.createElement("div"); e.className = "fly"; e.innerHTML = `<svg viewBox="0 0 64 64">${ICON[i]}</svg>`; document.body.append(e); const at = ([a, b], z, o) => ({ transform: `translate(${a}px,${b}px) scale(${z}) rotate(${o}deg)` }); e.animate([at(from, .5, 0), { ...at(over, 1.7, -9), offset: .35 }, { ...at(over, 1.7, 8), offset: .66 }, at([to.left + 30, to.top + 30], .5, 0)], { duration: 1150, easing: "ease-in-out" }).onfinish = () => e.remove(); }
function turnTo(A, dir, deg = 62) { if (SIDE[A.who]) A.flip = dir; else A.face_ = dir * (A.big ? 16 : deg); }
async function stroll(who, dx, speed = .26) { // a character really walks somewhere
  const n = nodeOf(who), A = n?.A; if (!A || !can()) return; const d = Math.abs(dx), t0 = n.off || 0; turnTo(A, Math.sign(dx), 80); A.busy = 1; A.speed = speed; let u = 0; await new Promise(done => { A.step_ = dt => { u += speed * dt; const k = Math.min(1, u / d); A.walk = lerp(A.walk, k < 1 ? 1 : 0, .2); A.gait += speed * dt * U * stride(A); n.off = t0 + dx * k; n.g.position.x = n.x + n.off * U; if (k >= 1) { A.step_ = null; done(); } }; }); A.busy = 0; A.speed = 0; A.face_ = 0; }
const FOCUS = { attic: 680, sea: 720, hill: 640, garden: 640, upper: 720, hills: 640, stable: 700, gate: 540 };
let nextBit = 0; const PACE = { keeper: 40, peter: 44, eli: 40, zac: 30 };
function fidget(t) { // nobody ever just stands there
  if (t < nextBit || !can()) return; nextBit = t + 700 + Math.random() * 1300; const L = allActors().filter(A => !A.vis && !A.busy && !A.asleep && !GENTLE[A.who] && !S.f.cross_ && !(A === heroA[S.hero] && (walkTok || busy))); if (!L.length) return;
  const A = L[Math.floor(Math.random() * L.length)]; if (A.biz || WAYS[A.who] && Math.random() < .7 && A.habit()) return; const own = { poppy: "bounce", goose: "hop", biscuit: "proud", keeper: "jolt", woolly: "proud" }[A.who];
  const n_ = PACE[A.who] && !view && !talking && !busy && Math.random() < .3 && nodeOf(A.who); if (n_) { const to = Math.abs(n_.off || 0) > 8 ? -n_.off : (Math.random() < .5 ? -1 : 1) * PACE[A.who]; stroll(A.who, to, .11).then(() => { if (!A.vis) { A.strike(["think", "hips", "open"][Math.floor(Math.random() * 3)]); setTimeout(() => A.vis || A.strike("rest"), 1500); } }); return; }
  if (!A.arms.length || (own && Math.random() < .3)) A.move(own || "proud"); else if (Math.random() < .8) { const n = ["hips", "think", "heart", "open", "raise", "dismiss"][Math.floor(Math.random() * 6)]; A.strike(n); A.feel(["", "happy", "happy", ""][Math.floor(Math.random() * 4)], 1700); setTimeout(() => { if (A.poseName === n && !A.vis) A.strike("rest"); }, 1700); } else { A.tap = 1; setTimeout(() => A.tap = 0, 1800); }
}
function pets(t) { for (const [k, c] of LIVES[t.r] || []) for (let i = 0; i < c; i++) { const g = grp(), in_ = grp(), legs = CRIT[k](in_, i), pick = new THREE.Mesh(geo("ps", () => new THREE.SphereGeometry(1, 8, 6)), MAT.glow); bake(in_); const tall = k === "folk"; pick.visible = false; pick.scale.set(.34, tall ? .75 : .34, .34); pick.position.y = tall ? .75 : .25; g.add(in_, pick); t.root.add(g); const p = { g, in_, legs, k, r: t.r, x: 160 + Math.random() * 960, y: 392 + Math.random() * 55, wait: Math.random() * 3000, ph: 0, ry: 0, hop: 0, pick }; pick.userData.pet = p; petRig(p); if (k === "folk") p.y = 366 + i * 3; if (k === "skater") p.a = i * 1.57; p.tx = p.x; p.ty = p.y; t.pets.push(p); } }
function petStep(t, dt) {
  const me = t.r === S.at[S.hero][0] && !view ? S.at[S.hero] : null;
  for (const p of t.pets) { let v = p.k === "folk" ? .045 : p.k === "blob" ? .05 : .085; const ox = p.x, oy = p.y;
    if (p.k === "skater") { p.a += dt * .00042 * (1 + (t.pets.indexOf(p) % 3) * .22); p.x = 660 + Math.cos(p.a) * 500; p.y = 402 + Math.sin(p.a) * 30; }
    else { if (me && p.k !== "folk" && Math.abs(me[1] - p.x) < 74 && Math.abs(me[2] - p.y) < 30 && walkTok) { p.tx = clamp(p.x + (p.x > me[1] ? 260 : -260), 60, 1220); p.ty = p.y; p.wait = 0; p.run = 1; }
      if (p.wait > 0) p.wait -= dt; else { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); if (d < 4) { p.run = 0; p.wait = 500 + Math.random() * 4200; p.tx = clamp(p.x + (Math.random() - .5) * 520, 70, 1210); p.ty = p.k === "folk" ? p.y : 390 + Math.random() * 58; } else { v *= p.run ? 3.4 : 1; p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.ph += dt * v / 7; } } }
    const mx = p.x - ox, my = (p.y - oy) * 4, mv = Math.hypot(mx, my) > .05, a = mv ? Math.sin(p.k === "skater" ? p.a * 14 : p.ph) * .55 : 0; let want = mv ? Math.atan2(mx, my) : p.k === "folk" ? 0 : p.ry, dr = want - p.ry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); p.ry += dr * Math.min(1, dt / 110); p.hop = Math.max(0, p.hop - dt / 420);
    if (!mv && p.eyeing) { let q = p.eyeing() - p.ry; q = Math.atan2(Math.sin(q), Math.cos(q)); p.ry += q * Math.min(1, dt / 140); } p.g.position.set(p.x * U, Math.sin(p.hop * Math.PI) * .3 + (mv && !p.legs.length ? 0 : mv ? Math.abs(Math.sin(p.ph)) * .025 : 0), zOf(p.y)); p.in_.rotation.set(p.k === "skater" ? .1 : 0, p.ry, p.k === "skater" ? Math.sin(p.a * 14) * .07 : 0); if (p.legs.length) { p.legs[0].rotation.x = a; p.legs[1].rotation.x = p.k === "squirrel" ? a : -a; } petAct(p, dt, mv); if (!p.m && !p.legs.length) { const q = Math.abs(Math.sin(p.ph)) * (mv ? 1 : .15); p.in_.scale.set(1 + q * .16, 1 - q * .22, 1 + q * .16); } }
}
function pat(p) { const c = CHAT[p.k]; sfx("pet_" + p.k); p.hop = 1; p.chat = 700; p.wag = 1; if (p.tr?.dv) p.tr.dv[1] -= .8; const said = c[Math.floor(Math.random() * c.length)]; if (!busy) setTimeout(() => busy || tell("p_" + p.k, said), 260); burst(p.g.getWorldPosition(V3()).add(V3(0, .5, .2)), "#ff9fd0", 10); toast(said); }

// ---------- camera
const DIST = 2.42 / Math.tan(lens.fov / 2 * D);
function resize() { layout(); const [VW_, VH_] = VP(); if (!$("title").hidden && gl) { gl.setSize(VW_, VH_, false); lens.aspect = VW_ / VH_; lens.updateProjectionMatrix(); } const b = $("stagewrap").getBoundingClientRect(); size.h = b.height; size.w = Math.min(b.width, b.height * 2.6); size.fit = clamp(560 / (size.w / size.h * 480), 1, 1.42); size.k = size.h / 480 / size.fit; size.vw = size.w / size.k; $("stage").style.width = size.w + "px"; if (gl && $("title").hidden) { gl.setPixelRatio(Math.min(devicePixelRatio || 1, [.5, .75, 1, 1.75][quality + 1])); gl.setSize(size.w, size.h, false); lens.aspect = size.w / size.h; lens.updateProjectionMatrix(); } cam.x = aim(); }
function aim() {
  const b = view ? base(view) : 0, me = view ? b + (FOCUS[view] || (cast.length ? 640 : 760)) : wx(S.hero) + (pointer && !busy && !walkTok ? clamp((pointer[0] / size.w - .5) * 2.6, -1, 1) ** 3 * size.vw * .42 : 0);
  const x = talking ? place(talking)[0] * .6 + me * .4 : me; const at = clamp(x - size.vw / 2, b, Math.max(b, (view ? b + VW : VW * STRIP[era()].length) - size.vw)); if (view || talking || !cam.pan) return at; const to = clamp(at + cam.pan, 0, VW * STRIP[era()].length - size.vw); cam.pan = to - at; return to; }
function camera(dt = 16) {
  const e = snap ? 1 : 1 - Math.exp(-dt / 190); cam.x += (aim() - cam.x) * e; const want = talking && !still ? 1.2 : walkTok && walk.run && !still ? .96 : 1; cam.z += (want - cam.z) * e * .55; cam.shake *= Math.exp(-dt / 170); snap = false;
  const q = still ? 0 : cam.shake * .11, sh = () => (Math.random() - .5) * q, X = (cam.x + size.vw / 2) * U, sway = still ? 0 : Math.sin(clock_ * .00023) * .05, z = cam.z - 1;
  lens.position.set(X + sh() + sway, 2.42 - z * .9 + sh(), 1 + DIST * size.fit / cam.z); lens.lookAt(X + sway * .4, 1.98 - z * 1.1, 0); lens.updateMatrixWorld();
  for (const r of STRIP[era()]) { const n = near(r), t = tiles[r]; if (n && (!t || !t.on || t.stale)) { render(r); show(tile(r), true); hotspots(); } else if (!n && t?.on) show(t, false); }
  const hx = view ? -999 : wx(S.hero); for (const d of doors3) { const o = d.ok && Math.abs(hx - d.i * VW) < 190; if (o !== d.open) { d.open = o; d.want = o ? (hx < d.i * VW ? 1.45 : -1.45) : 0; if (playing) sfx(o ? "door" : "shut"); const A = heroA[S.hero]; if (o && walkTok && A?.arms[1] && can()) { A.reach(V3(d.i * VW * U, 1.15, posOf(A).z + .1), 1, before(A, -.2, 1, .3)); setTimeout(() => { if (walkTok) A.letGo(); }, 420); } } d.a += (d.want - d.a) * Math.min(1, dt / 130); d.leaf.rotation.y = d.a; }
  if (talking) { const A = actorOf(talking), s = $("say"), b = $("stage").getBoundingClientRect(), [px, py] = A ? project(headOf(A).add(V3(0, .16, 0))) : [b.left + b.width / 2, b.top + b.height / 3]; s.style.left = clamp(px - b.left - s.offsetWidth / 2, 8, size.w - s.offsetWidth - 8) + "px"; const tb = $("top").getBoundingClientRect(); s.style.top = clamp(py - b.top - s.offsetHeight, parseFloat(s.style.left) + s.offsetWidth > tb.left - b.left ? tb.height + 12 : 6, size.h - s.offsetHeight - 6) + "px"; if (view === "hill" || S.f.sc_ride || (view && talking === "narr")) { s.style.left = Math.max(8, (size.w - s.offsetWidth) / 2) + "px"; s.style.top = (view === "hill" || S.f.sc_ride ? size.h - s.offsetHeight - 64 : 62) + "px"; } }
}
function gaze(dt) { // people turn toward, and watch, whatever is going on
  const L = allActors(), sp = talking && actorOf(talking), me = heroA[S.hero], ptr = pointer && !busy ? lens.position.x + (pointer[0] / size.w - .5) * size.vw * U : null;
  for (const A of L) { const p = posOf(A), T_ = A === sp ? (view ? null : me === A ? null : me) : sp || (A === me ? null : me), tx = T_ ? posOf(T_).x : A === me && focus ? focus.x : A === me && ptr !== null ? ptr : p.x, dx = tx - p.x, want = Math.abs(dx) < .05 ? 0 : clamp(Math.atan2(dx, 2.6) / D, -52, 52);
    if (A.npc && !A.busy && !A.asleep) { if (SIDE[A.who]) A.flip = Math.abs(dx) > .4 ? Math.sign(dx) : A.flip || 1; else A.face_ = want * (A.big ? .3 : .72); } else if (A !== me && sp && sp !== A) A.face_ = want * .7;
    const rel = SIDE[A.who] ? 0 : clamp((want - A.ry) * D, -.5, .5); A.lookX = SIDE[A.who] ? .1 : rel; A.headY = SIDE[A.who] ? 0 : lerp(A.headY || 0, rel / D * .55, Math.min(1, dt / 200)); A.lookY = A === me && focus ? clamp((1.5 - focus.y) * .4, -.2, .4) : pointer && A === me && !busy ? clamp((pointer[1] / size.h - .5) * .5, -.2, .3) : 0;
    if (SIDE[A.who]) A.turn.scale.x = lerp(A.turn.scale.x, A.flip || 1, Math.min(1, dt / 90)) || .02; }
}

// ---------- one frame
let fps = 60, slow = 0; const HQ = location.hash.includes("hq"), PUFF = {}; const fogs = [...Array(7)].map((_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: "#b4ea78", transparent: true, opacity: .2, depthWrite: false })); m.scale.set(7, 2.4, 1); m.position.set(0, .5, .5 + (i % 3)); m.userData.x = i * 2.6; m.renderOrder = 4; scene.add(m); return m; });
const steamS = [...Array(12)].map((_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, opacity: 0, depthWrite: false })); m.userData.p = i / 12; m.renderOrder = 4; scene.add(m); return m; });
function frame3(dt, t) {
  clock_ = t; for (const o of [...tweens]) { o.t += dt; if (o.t < 0) continue; const k = Math.min(1, o.t / o.d); o.f(k); if (k >= 1) { tweens.delete(o); o.done(); } }
  gaze(dt); for (const A of allActors()) { A.step_?.(dt); A.update(dt, still ? 0 : t); } let puffs = [];
  for (const r in tiles) { const T_ = tiles[r]; if (!T_.on) continue; if (!still) { petStep(T_, dt); T_.set.userData.live?.(t); } for (const n of T_.nodes.values()) { const u = n.g.userData; hinges(r, n, dt); if (!still) { u.live?.(t); if (u.sway) u.sway.rotation.x = Math.sin(t * .0016) * .12; if (u.steam) puffs.push([n.g, u.steam]); } } }
  steamS.forEach((m, i) => { const P_ = puffs.length && puffs[i % puffs.length]; if (!P_) { m.material.opacity = 0; return; } const [g, [x, y, z, c]] = P_, k = (t * .00032 + m.userData.p) % 1; m.material.color.set(c); m.material.opacity = Math.sin(k * Math.PI) * .34; m.position.copy(g.localToWorld(V3(x + Math.sin(k * 5 + i) * .12, y + k * 1.1, z + .1))); m.scale.setScalar(.35 + k * .75); });
  const foggy = false; fogs.forEach((m, i) => { m.visible = foggy; const X = lens.position.x; m.position.x = X + (((m.userData.x + t * .00016 * (i % 2 ? 1 : -.7) - X) % 18.2) + 18.2) % 18.2 - 9.1; m.position.y = .35 + Math.sin(t * .0004 + i) * .15; });
  for (const e in backs) backs[e].g.visible = e === era(); lighting(room(), dt, lens.position.x); particles(dt, t); sky3(t); gl.render(scene, lens);
  fps = lerp(fps, 1000 / dt, dt < 50 ? .04 : .2); if (!HQ && playing && fps < 34 && quality > -1) { if ((slow += dt < 50 ? dt : 300) > 2200) { slow = 0; fps = 50; quality--; if (quality < 0) sun.castShadow = false; else if (!quality) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; gl.shadowMap.type = THREE.PCFShadowMap; } resize(); } } else slow = 0;
}
let nextBolt = 0; function sky3(t) { // out on the lake: rain, waves over the side, thunder
  if (room() !== "sea" || !S.f.sc_storm || still) return; const X = lens.position.x; for (let i = 0; i < 3; i++) burst(V3(X + rand(-6, 6), rand(3, 5), rand(-2, 2)), "#a8c8e8", 1, .4); if (Math.random() < .05) burst(V3(X + rand(-4, 4), .9, 1), "#cfeaff", 10, 1);
  if (t > nextBolt) { nextBolt = t + 3200 + Math.random() * 3000; $("flash").classList.add("bolt"); setTimeout(() => $("flash").classList.remove("bolt"), 160); if (!talking) sound("thunder", .8, .9 + Math.random() * .2); shake(); } }
const calmDown = () => { sfx("sparkle"); moodNow = "sea"; if (gl) burst(V3(base("sea") * U + 7, 2.4, 0), "#fff0c0", 40, 1.6); };

// ---------- what is under the pointer
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickAt(cx, cy) {
  const b = $("stage").getBoundingClientRect(); if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom || !gl) return null; ndc.set((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2); ray.setFromCamera(ndc, lens); const L = [];
  for (const r in tiles) if (tiles[r].on) { for (const n of tiles[r].nodes.values()) { n.pick.userData.r = r; L.push(n.pick); } for (const p of tiles[r].pets) L.push(p.pick); }
  const h = ray.intersectObjects(L, false)[0]; if (h) { const u = h.object.userData; return u.pet ? { pet: u.pet } : { id: u.spot, r: u.r }; }
  const o = ray.ray.origin, d = ray.ray.direction, k = d.y < -.02 ? -o.y / d.y : 1e9, z = o.z + d.z * k; if (k < 1e8 && z > -.3) return { x: (o.x + d.x * k) / U, y: clamp(395 + z / 2.4 * 60, 390, 455) }; const q = -o.z / d.z; return { x: (o.x + d.x * q) / U, y: 396 }; }
const spotScreen = (r, id) => { const n = tiles[r]?.nodes.get(id); if (!n) return null; n.pick.updateWorldMatrix(true, false); return project(n.pick.getWorldPosition(V3())); };
let hotKey = ""; function hotspots() { // the same things as real buttons, for keyboards and screen readers
  const L = []; for (const r of STRIP[era()]) if (tiles[r]?.on) for (const p of spots(r)) L.push([r, p.id, val(p.name)]); const k = JSON.stringify(L); if (k === hotKey) return; hotKey = k; const f = document.activeElement?.dataset?.spot; $("hot").innerHTML = L.map(([r, id, n]) => `<button data-spot="${r}/${id}" aria-label="${n}"></button>`).join(""); if (f) $("hot").querySelector(`[data-spot="${f}"]`)?.focus({ preventScroll: true }); }
function hotMove() { const e = document.activeElement; if (!e?.dataset?.spot) return; const [r, id] = e.dataset.spot.split("/"), q = spotScreen(r, id), b = $("stage").getBoundingClientRect(); if (q) { e.style.left = q[0] - b.left + "px"; e.style.top = q[1] - b.top + "px"; } }

// ---------- the title picture and the little portraits are the same models, posed
let poster = null; function posterOn() { if (!gl) return; $("title").prepend(gl.domElement); poster = grp([-60, 0, 0]); const put = (who, x, z, ry, pose, mood, v, k) => { const A = castActor(who, v, k || 1); A.root.position.set(x, 0, z); A.face_ = A.ry = ry; A.strike(pose); A.want = POSE[pose]; A.pose = POSE[pose].slice(); A.mood = mood; poster.add(A.root); return A; };
  poster.userData.L = [put("jesus", .1, -.9, 0, "open", "happy", null, 1.12), put("poppy", -1.75, 1.0, 14, "cheer", "happy"), put("theo", 1.75, 1.05, -14, "open", "happy"), put("nia", 3.0, .3, -20, "think", "happy"), put("goose", .75, 1.9, 0, "rest", ""), put("woolly", -3.2, .2, 0, "rest", ""), put("peter", -4.5, -1, 24, "rest", "happy")]; const fl = plane(new THREE.MeshStandardMaterial({ color: "#6fae4a", roughness: .9 }), 60, 16, [0, 0, 2], [-Math.PI / 2, 0, 0]); poster.add(fl);
  const t = art2(1024, 1024, (g, w, h) => { const r = g.createRadialGradient(512, 512, 30, 512, 512, 720); r.addColorStop(0, "#fff6d0"); r.addColorStop(.35, "#ffd27a"); r.addColorStop(1, "#e8884a"); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffe030"; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; g.beginPath(); g.moveTo(512, 512); g.arc(512, 512, 900, a, a + .224); g.fill(); } }); const bg = pic(t, 60, 60, [0, 4, -14], null, { m: { toneMapped: false } }); poster.add(bg); poster.userData.bg = bg; scene.add(poster); SHOWN.visible = false; resize(); }
function posterStep(dt, t) { if (!poster) return; if (!still) poster.userData.bg.rotation.z = t * .00003; for (const A of poster.userData.L) { A.lookX = Math.sin(t * .0007 + A.ph) * .22; A.update(dt, still ? 0 : t); } if (!still && t > nextBit) { nextBit = t + 1600; const A = poster.userData.L[Math.floor(Math.random() * 7)]; A.clips.push({ m: MOVES[["proud", "bounce", "nod"][Math.floor(Math.random() * 3)]], t: 0 }); } const a = lens.aspect, half = Math.tan(lens.fov / 2 * D), d = Math.max(8.6, 4.7 / Math.max(.75, a) / half * .62); lens.position.set(-60 + (still ? 0 : Math.sin(t * .0002) * .3), 2.1, d + 1.4); lens.lookAt(-60, a > 1.5 ? 1.75 : 2.5, 0); lighting("poster", dt, -60); fogs.forEach(m => m.visible = false); steamS.forEach(m => m.material.opacity = 0); for (const o of [...tweens]) { o.t += dt; const k = clamp(o.t / o.d, 0, 1); o.f(k); if (k >= 1) { tweens.delete(o); o.done(); } } gl.render(scene, lens); }
function posterOff() { if (!poster) return; free(poster); poster = null; SHOWN.visible = true; $("stage").prepend(gl.domElement); moodNow = null; }
function icons3d() { gl.setPixelRatio(1); const was = SHOWN.visible, a = lens.aspect; SHOWN.visible = false; fogs.forEach(m => m.visible = false); steamS.forEach(m => m.visible = false); gl.setSize(160, 160, false); gl.setClearColor(0, 0); lens.aspect = 1; lens.updateProjectionMatrix(); itemPictures(); steamS.forEach(m => m.visible = true); lens.aspect = a; lens.updateProjectionMatrix(); SHOWN.visible = was; moodNow = null; }
const FACE = {}; function portraits() { if (!gl) return; const was = SHOWN.visible; SHOWN.visible = false; gl.setPixelRatio(1); gl.setSize(200, 200, false); const a = lens.aspect, bg = scene.background; lens.aspect = 1; lens.updateProjectionMatrix(); fogs.forEach(m => m.visible = false); for (const [h, y, d] of [["poppy", 1.36, 2.5], ["theo", 1.29, 2.5], ["nia", 1.46, 2.5]]) { const A = castActor(h); A.root.position.set(-90, 0, 0); A.mood = "happy"; A.face_ = A.ry = -14; scene.add(A.root); for (let i = 0; i < 40; i++) { A.face.blink = 900; A.update(16, 0); } scene.background = new THREE.Color(HERO[h].col); lens.position.set(-90, y + .05, d); lens.lookAt(-90, y, 0); moodNow = null; lighting("poster", 16, -90); gl.render(scene, lens); const c = document.createElement("canvas"); c.width = c.height = 120; c.getContext("2d").drawImage(gl.domElement, 0, 0, 120, 120); FACE[h] = c.toDataURL("image/png"); free(A.root); } scene.background = bg; lens.aspect = a; lens.updateProjectionMatrix(); SHOWN.visible = was; moodNow = null; }
