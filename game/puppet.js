// The puppet layer: turns each drawn character into a jointed body with hips, eyebrows, eyelids
// and bouncy bits, then acts out feelings, speech and gestures. Also the moving details in rooms.
"use strict";
const SKIN = { gus: "#f0bd8e", mags: "#b97a50", dewey: "#e09a70", prof: "#774831", colonel: "#dc9a78", judge: "#dcb294", guard: "#dcae62", moldred: "#4c9a34", kevin: "#7a4828", linda: "#d58a3c", otto: "#eec298", goose: "#ddd6f0", insp: "#efbda0", docent: "#b9c1e0", cling: "#8ecfe2", brenda: "#d29070", bertha: "#dcaa84", baron: "#b4cee6", critic: "#dcc0a6", upper: "#e8bf80", ham: "#f0808f", heel: "#86501c" };
const IRIS = { gus: "#3f8f5a", mags: "#1f9a8a", dewey: "#4a7ad8", prof: "#c97a1a", colonel: "#4a7ad8", judge: "#7a5af0", guard: "#a8501a", moldred: "#d8a01a", kevin: "#8a5a2a", otto: "#8a5fc0", insp: "#7a8a3a", cling: "#1f7ab0", brenda: "#c93a5a", bertha: "#7a4a2a", baron: "#3a8ae0", upper: "#a8701a", ham: "#b02a5a", heel: "#c9501a" };
// Brows that the drawing doesn't already have: left x1 y1 x2 y2, right x1 y1 x2 y2, thickness, colour
const BROW = { gus: [-25, -239, -3, -242, 13, -243, 34, -241, 5, "#7a4a2a"], prof: [-20, -224, -3, -221, 5, -229, 27, -228, 5, "#d8ccf0"], dewey: [-27, -183, -3, -182, 7, -183, 32, -185, 6, "#d8540f"], colonel: [-24, -190, -4, -190, 7, -190, 27, -191, 6, "#ffffff"], otto: [-22, -192, -4, -193, 7, -194, 27, -194, 5, "#2a9a8a"], upper: [-42, -150, -10, -148, 8, -149, 42, -152, 8, "#8a5420"], kevin: [62, -199, 80, -197, 88, -197, 104, -200, 5, "#4a2814"] };
const BC = { mags: "#4a1a2a", judge: "#7a4a2a", guard: "#6a3410", insp: "#6a4a22", brenda: "#5a2412", bertha: "#5a2412", baron: "#8fb8e0", ham: "#8a1a3a", heel: "#3a1808", cling: "#1f2a5a", goose: "#5a4a7a" };
const CHIN = { mags: [0, -139, 34, 11], dewey: [2, -126, 36, 12], prof: [3, -158, 20, 9], colonel: [2, -139, 34, 12], otto: [1, -130, 25, 9], insp: [1, -149, 20, 8], brenda: [2, -153, 34, 11], bertha: [2, -150, 34, 11], judge: [1, -95, 15, 6], docent: [0, -148, 28, 7], gus: [2, -178, 8, 7] };
const browShape = (x1, y1, x2, y2, w, c, n) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return `<g class="brow${n}"><path d="M${x1} ${y1}Q${mx} ${my - w * 1.15} ${x2} ${y2}Q${mx} ${my + w * .5} ${x1} ${y1}Z" fill="${c}" stroke="${edge(c)}" stroke-width="2" stroke-linejoin="round"/></g>`; };
const num = "(-?[\\d.]+)", BRE = new RegExp(`<path d="M${num} ${num}L${num} ${num}M${num} ${num}L${num} ${num}" fill="none" stroke="#1d1030" stroke-width="(4|5|6|10)"[^>]*/>`);
function rig(who, html) {
  let h = html, i = h.indexOf('<g class="head">');
  if (i >= 0) { let a = h.slice(0, i), b = h.slice(i + 16);
    const m = b.match(BRE); if (m) { const n = m.slice(1).map(Number); b = b.replace(m[0], browShape(...n.slice(0, 4), n[8], BC[who] || INK, "L") + browShape(...n.slice(4, 8), n[8], BC[who] || INK, "R")); }
    b = b.replace(/<path d="(M[^M]+)(M[^M"]+)"([^>]*data-brow[^>]*)\/>/, (_, p, q, r) => `<g class="browL"><path d="${p}"${r}/></g><g class="browR"><path d="${q}"${r}/></g>`);
    const w = BROW[who], s = w ? browShape(...w.slice(0, 4), w[8], w[9], "L") + browShape(...w.slice(4, 8), w[8], w[9], "R") : "", c = CHIN[who];
    if (s) { const k = b.lastIndexOf('<g class="mth"'); b = b.slice(0, k) + s + b.slice(k); }
    h = a + (c ? SH(...c, .26) : "") + '<g class="head">' + b; }
  const p = h.match(/<!--hip (-?[\d.]+)-->/); if (p) { const e = h.indexOf("<!--/hip-->"), s = p.index; h = h.slice(s + p[0].length, e) + `<g class="bod" style="transform-origin:0 ${p[1]}px">` + h.slice(0, s) + h.slice(e + 11) + "</g>"; }
  return `<g style="--skin:${SKIN[who]};--iris:${IRIS[who] || "#5a3a1a"};--bd:${-(who.charCodeAt(0) * 7 + who.length * 13) % 47 / 10}s">${h}</g>`;
}
for (const k in CH) { const d = CH[k].draw; CH[k].draw = (...a) => rig(k, d(...a)); }

// ---------- feelings, read from the words being said
const VILLAIN = { moldred: 1, cling: 1, heel: 1, ham: 1, guard: 1, baron: 1 };
function feel(who, t) {
  if (/\b(sorry|alas|sigh|sad|lonely|miss (you|him|her|it|them)|poor|cry|tears?|forgot|forgotten|afraid not|unfortunately)\b/i.test(t)) return "sad";
  if (/[?]!|![?]|\b(aa+h*|eek|yikes|gasp|help|oh no|what\?|run|careful|emergency|disaster|panic|terrible|worried|nervous|scared)\b/i.test(t)) return "shock";
  if (/\b(halt|silence|never|fools?|how dare|out!|stop|nobody shall|traitor|rule \d+|hate|ruined|crush|doom)\b/i.test(t) || (VILLAIN[who] && /!/.test(t))) return "angry";
  if (/\b(ha|haha|hooray|yes|great|love|perfect|beautiful|won|win|wonderful|delicious|thank|thanks|nice|good|best|magnificent|glorious)\b/i.test(t) || /!$/.test(t)) return "happy";
  return /[?]$|\b(hm+|apparently|technically|suppose|weird|weirdly|somehow|sure|probably|maybe)\b/i.test(t) ? "sly" : "";
}
const mood = (el, f, ms) => { if (!el || el.dataset.f === (f || "")) return; el.dataset.f = f || ""; clearTimeout(el._mt); if (f && ms) el._mt = setTimeout(() => { if (el.dataset.f === f) el.dataset.f = ""; }, ms); };

// ---------- gestures: arms swing between poses, with elbows
const POSE = { // right arm, right forearm, left arm, left forearm, body lean
  rest: [0, 0, 0, 0, 0], point: [-78, -22, 8, -18, 3], open: [-34, -62, 34, 62, 0], hips: [-36, 82, 36, -82, 0], think: [-22, 146, 30, -84, -3], raise: [-138, -24, 138, 24, 0], count: [-52, -84, 6, -12, 2],
  present: [-66, -46, 26, -60, -4], both: [-58, -76, 58, 76, 3], plead: [-26, -98, 26, 98, 5], heart: [-14, 118, 14, -20, -2], shake: [-40, -128, 34, -78, 6], dismiss: [-60, 24, 4, -10, -5], cower: [-30, 128, 30, -128, -7], cheer: [-150, 22, 118, 40, 0]
};
const SAYS = { "": ["open", "count", "point", "present", "hips"], happy: ["cheer", "open", "raise", "present", "heart"], sad: ["plead", "heart", "think", "rest"], angry: ["shake", "point", "hips", "both"], shock: ["raise", "cower", "both", "plead"], sly: ["think", "hips", "dismiss", "open"] };
function pose(el, name) { if (!el) return; const p = POSE[name]; ["--aR", "--fR", "--aL", "--fL", "--bl"].forEach((k, i) => el.style.setProperty(k, p[i] + "deg")); el._pose = name; kick(el, name === "rest" ? .02 : .06); }

// Follow-through: when the body jumps or squashes, the arms fly up a beat later and settle after it lands
const FLING = { hop: "cheer", jump: "raise", take: "cower", jolt: "raise", drop: "raise", spin: "raise", bounce: "open", stomp: "hips", proud: "hips", crouch: "plead", shiver: "cower" };
function fling(el, name) { const p = FLING[name]; if (!el || !p) return; setTimeout(() => pose(el, p), 90); setTimeout(() => { if (el._pose === p && !el.dataset.m) pose(el, "rest"); }, 640); }

// ---------- speech: mouth shapes follow the letters
const SHAPE = c => "a".includes(c) ? 1 : "ei".includes(c) ? 3 : "ouwq".includes(c) ? 2 : "mbp".includes(c) ? 4 : "lnrhy".includes(c) ? 5 : "sztdckgxjfv".includes(c) ? (c.charCodeAt(0) % 2 ? 3 : 5) : 0;
function lipsync(el, text, f) {
  const seq = []; for (const w of text.toLowerCase().split(/(\s+|[.,!?…:;—-]+)/)) { if (!w) continue; if (/^\s/.test(w)) { continue; } if (/^[.,!?…:;—-]/.test(w)) { seq.push([4, 0], [0, 1], [0, 0]); continue; } let last = -1; for (const c of w.replace(/[^a-z]/g, "")) { const s = SHAPE(c); if (s && s !== last) seq.push([s, 0]); last = s; } }
  let i = 0, beat = 0, words = SAYS[f], turnN = Math.floor(Math.random() * words.length); const next = () => { let n = words[turnN++ % words.length]; pose(el, n); }; next();
  return setInterval(() => { const s = seq[i++]; if (!s) { el.dataset.m = 4; return; } if (s[0]) { if (s[0] === 1 && el.dataset.m !== "1") kick(el, .035); el.dataset.m = s[0]; } else el.dataset.m = 4; if (s[1] || ++beat % 24 === 0) next(); }, 78);
}

// ---------- springs: heads lag, hair wobbles, hats bounce
const SPR = new WeakMap(), spr = el => { let s = SPR.get(el); if (!s) { SPR.set(el, s = { a: 0, v: 0, x: null, sp: 0, last: 0 }); } return s; };
function kick(el, v) { if (el) spr(el).v += (Math.random() < .5 ? -1 : 1) * v; }
function springs(dt) {
  for (const h in heroEl) { const el = heroEl[h].querySelector(".actor"), s = spr(el), x = wx(h), sp = s.x === null || Math.abs(x - s.x) > 200 ? 0 : Math.abs(x - s.x) / dt; s.v -= clamp(sp - s.sp, -.5, .5) * .5; s.sp = sp; s.x = x; }
  for (const r in tiles) if (tiles[r].on) for (const el of tiles[r].actors ||= [...tiles[r].play.querySelectorAll(".actor")]) { const s = SPR.get(el); if (!s) continue;
    for (let t = dt; t > 0; t -= 8) { const q = Math.min(8, t); s.v += (-.00026 * s.a - .0042 * s.v) * q; s.a = clamp(s.a + s.v * q, -20, 20); }
    if (Math.abs(s.a - s.last) > .12) { s.last = s.a; el.style.setProperty("--lag", s.a.toFixed(2) + "deg"); } }
}

// ---------- rooms that move
const RIM = { lobby: "#ffb0f0", kitchen: "#7dfff0", rink: "#ff5ac0", yardNow: "#8fe0ff", yardOld: "#ff8a5a", parlor: "#ff8a3a", cellar: "#5ab8ff", fair: "#ffa04a", throne: "#a8ff4a", pantry: "#5affc0", museum: "#8aa8ff", bistro: "#ffb07a" };
const bird = (y, d, s, c) => `<g class="bird" style="animation-duration:${d}s;animation-delay:${-d * s}s"><g transform="translate(0 ${y}) scale(${.6 + s * .6})">${L("M-8 0Q0 5 12 -2", c, 5)}<g class="wing">${L("M0 0Q-8 -16 -22 -13", c, 4)}</g><g class="wing w2">${L("M2 0Q10 -17 24 -14", c, 4)}</g></g></g>`;
const drip = (x, y, c, d) => `<g class="drip" style="animation-delay:${-d}s"><path d="M${x} ${y}q-7 13 0 18q7 -5 0 -18Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/></g>`;
const LIFE = {
  yardNow: () => [bird(70, 34, .2, "#2a4a7a") + bird(120, 46, .7, "#2a4a7a") + bird(96, 40, .5, "#2a4a7a"), ""],
  yardOld: () => [bird(110, 40, .1, "#5a2a4a") + bird(150, 52, .6, "#5a2a4a") + bird(80, 60, .9, "#5a2a4a"), ""],
  lobby: () => ["", `<g class="flick slow">${pool(300, 420, 190, 34, "#fff0b0", .4)}</g>`], kitchen: () => ["", `<g class="flick">${pool(296, 330, 170, 90, "#ff8a2e", .4)}</g>` + [430, 470].map((x, i) => `<g class="puff" style="animation-delay:${-i * 1.4}s">${pool(x - 150, 120, 34, 26, "#ffffff", .5)}</g>`).join("")],
  parlor: () => ["", `<g class="flick">${pool(500, 340, 300, 170, "#ff8a2e", .5)}${pool(480, 430, 330, 50, "#ffd27a", .5)}</g>`], cellar: () => ["", `<g class="zapl">${pool(638, 150, 330, 230, "#aee4ff", .7)}${pool(638, 420, 300, 46, "#8fd8ff", .6)}</g>`],
  rink: () => ["", `<g class="disco">${["#ff7ac0", "#7dffea", "#ffe45e", "#a98aff", "#ff9a5a", "#7dff9a"].map((c, i) => `<path transform="rotate(${i * 60} 420 92)" d="M420 92L320 760L520 760Z" fill="${grad("dsc" + i, [[0, c, .42], [1, c, 0]])}"/>`).join("")}</g>`],
  fair: () => ["", ""], throne: s => ["", s.f.cactus ? "" : [[150, 60], [420, 44], [980, 52], [1180, 48]].map(([x, y], i) => drip(x, y, "#7fce3e", i * .9)).join("")], pantry: () => ["", drip(420, 92, "#7dffea", .4) + drip(1010, 104, "#e08ad8", 1.7)],
  museum: () => ["", [300, 560, 823].map((x, i) => `<g class="flick slow" style="animation-delay:${-i * 1.1}s">${pool(x, 396, 100, 20, "#fff6c8", .55)}</g>`).join("")], bistro: () => ["", `<g class="flick">${pool(480, 270, 130, 100, "#ffc25a", .5)}</g><g class="flick slow">${pool(640, 430, 300, 40, "#fff0b0", .4)}</g>`]
};
for (const r in LIFE) { const b = BG[r]; BG[r] = s => { const [a, m, f] = b(s), [x, y] = LIFE[r](s); return [a + x, m + y, f]; }; }
let nextBang = 0;
function sky(t) { if (room() !== "fair" || t < nextBang || busy) return; nextBang = t + 1500 + Math.random() * 2600; const x = cam.x + Math.random() * size.vw, y = 50 + Math.random() * 110, c = ["#ff7ac0", "#7dffea", "#ffe45e", "#ff9a5a", "#a98aff"]; const k = c[Math.floor(Math.random() * 5)]; burst(x, y, k, 34); burst(x, y, "#fff6e0", 12); }
