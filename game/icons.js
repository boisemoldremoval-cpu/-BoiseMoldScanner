// Inventory pictures (small SVG drawings), and each character's height, text colour and fallback pitch.
"use strict";
const INK = "#1d1030";
const hex = c => { if (c.length === 4) c = "#" + [...c.slice(1)].map(x => x + x).join(""); return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); };
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const DEFS = new Map(); // shared gradients
function paint(c) { // every solid colour becomes a soft gradient
  if (!c || c[0] !== "#" || c === INK) return c; const id = "c" + c.slice(1);
  if (!DEFS.has(id)) DEFS.set(id, `<radialGradient id="${id}" cx=".34" cy=".2" r="1"><stop offset="0" stop-color="${mix(c, "#fffdf0", .55)}"/><stop offset=".3" stop-color="${mix(c, "#fff0c8", .14)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, "#3a0f63", .42)}"/></radialGradient>`);
  return `url(#${id})`; }
const edge = f => f && f[0] === "#" ? (f === INK ? INK : mix(f, "#240a3c", .52)) : INK, thin = (f, w) => f && f[0] === "#" ? +(w * .42).toFixed(2) : w;
const P = (d, f = "none", w = 4, x = "") => `<path d="${d}" fill="${paint(f)}" stroke="${edge(f)}" stroke-width="${thin(f, w)}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const E = (x, y, rx, ry, f, w = 4, a = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(f)}" ${w ? `stroke="${edge(f)}" stroke-width="${thin(f, w)}"` : ""} ${a}/>`;
const F = (d, f, x = "") => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d, c, w = 3, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const T = (x, y, s, t, f = INK, a = "") => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" font-family="Chango, Impact, sans-serif" ${a}>${t}</text>`;
const G = (x, y, s, inner, cls = "") => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${inner}</g></g>`;
const flowerArt = () => [0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})">${E(0, -14, 9, 13, "#ff4f9a", 3)}</g>`).join("") + E(0, 0, 8, 8, "#ffd23e", 3);
const jar = z => P("M18 20H46Q54 26 52 36V54Q32 62 12 54V36Q10 26 18 20Z", z ? "#3a6ad8" : "#cfeef5", 3.5) + P("M16 10H48V21H16Z", "#c98544", 3) + (z ? P("M34 24L22 42H31L26 55L43 36H33L39 24Z", "#ffe45e", 2) : "") + L("M18 30V48", "#fff", 3.5, .8);
const ICON = {
  spork: P("M12 54L36 26", "none", 9) + P("M30 30Q26 14 42 8L42 18L48 9L48 20L56 14Q58 32 36 34Z", "#ff5d7a") + E(16, 50, 3, 3, "#7dffea", 2),
  nickel: E(32, 32, 22, 22, "#b9c1d6") + E(32, 32, 16, 16, "#dfe5f2", 2) + T(32, 40, 22, "5"),
  seeds: P("M14 8L50 6L52 56L12 58Z", "#ffd23e") + P("M26 46V26Q32 18 38 26V46Z", "#3fa35a", 3) + P("M26 36Q18 36 20 28M38 38Q46 38 44 28", "none", 4),
  linda: P("M8 24L38 22L38 10L46 6L58 16L54 24L42 26V38H36V28H14V38H8Z", "#e59a4b"),
  pen: P("M12 52L16 40L46 8L56 18L24 48Z", "#2f7de0") + P("M12 52L16 40L24 48Z", "#fff", 3),
  bell: P("M10 46Q12 18 32 18Q52 18 54 46Z", "#ffd23e") + P("M6 46H58V54H6Z", "#7a2fb5") + E(32, 14, 5, 5, "#ffd23e", 3),
  johns: P("M16 6H48L54 54H38L33 28L28 54H10Z", "#e8413c") + E(32, 14, 2, 2, "#fff", 1) + E(32, 21, 2, 2, "#fff", 1),
  bucket: P("M14 22Q32 -8 50 22", "none", 3) + P("M10 22H54L48 56H16Z", "#a9703c") + P("M12 34H52M14 46H50", "none", 3),
  water: P("M14 22Q32 -8 50 22", "none", 3) + P("M10 22H54L48 56H16Z", "#a9703c") + E(32, 23, 21, 6, "#49b8f0", 3) + P("M13 40H51", "none", 3),
  flake: P("M8 40L20 18L36 22L54 14L56 36L40 50L22 46Z", "#d8cfa6") + E(28, 32, 5, 4, "#8d8462", 0) + E(44, 28, 4, 3, "#8d8462", 0),
  flower: G(32, 34, 1.05, flowerArt()),
  ribbon: P("M22 34L14 60L25 53L32 60L39 53L50 60L42 34Z", "#1f57d8") + E(32, 24, 19, 19, "#2f7de0") + E(32, 24, 12, 12, "#fff", 2) + T(32, 31, 17, "1"),
  jar: jar(0),
  zapjar: jar(1),
  spork2: P("M12 54L36 26", "none", 9) + P("M30 30Q26 14 42 8L42 18L48 9L48 20L56 14Q58 32 36 34Z", "#ff5d7a") + E(16, 50, 3, 3, "#7dffea", 2) + L("M10 26l8 -4 -3 8 9 -3M46 36l8 2 -5 5 9 5", "#ffe45e", 3.5),
  coffee: P("M12 20H46L42 56H16Z", "#d8274a") + E(29, 20, 17, 5, "#4a2410", 3) + P("M45 28Q60 26 56 40Q52 48 43 46", "none", 5) + L("M22 12q-4 -5 0 -9M32 12q-4 -5 0 -9", "#fff", 3, .8),
  autograph: P("M10 8L52 6L56 54L14 58Z", "#fff6e0") + L("M18 40q6 -20 9 -4t9 -6 10 2", "#2f7de0", 3.5) + T(34, 22, 9, "To Bob"),
  sock: P("M20 6H42L43 34Q58 42 54 52Q46 60 28 52Q18 48 20 34Z", "#e8413c") + L("M21 14H42M21 21H42", "#fff", 4),
  syrup: P("M24 6H40V16Q50 22 50 34V56H14V34Q14 22 24 16Z", "#9a4a12") + P("M16 32H48V48H16Z", "#fff6e0", 2.5) + T(32, 44, 10, "GOOP") + P("M23 4H41V12H23Z", "#d8274a", 3),
  sticky: P("M20 6H42L43 34Q58 42 54 52Q46 60 28 52Q18 48 20 34Z", "#e8413c") + P("M16 18Q30 8 46 18Q48 34 42 36Q38 28 36 40Q32 50 30 36Q24 28 22 38Q16 34 16 18Z", "#c2741a", 2.5) + L("M22 20Q28 15 34 17", "#ffe0a0", 3),
  key: E(20, 22, 12, 12, "#ffd23e") + E(20, 22, 4, 4, INK, 0) + P("M28 30L52 54M44 46l7 -6M50 52l6 -5", "none", 8) + L("M28 30L52 54M44 46l7 -6M50 52l6 -5", "#ffd23e", 3.5),
  journal: P("M12 8H50V56H12Z", "#22594a") + P("M18 14H44V28H18Z", "#fff6e0", 2.5) + T(31, 25, 9, "EEK") + P("M50 28H57V38H50", "#ffd23e", 2.5),
  cube: P("M10 22L32 10L54 20L52 46L32 56L12 46Z", "#a9e8ff") + L("M10 22L32 32L54 20M32 32V56", "#fff", 3) + L("M18 28v10M40 40l6 -8", "#fff", 3),
  wrap: P("M8 50Q4 30 20 28Q18 10 36 16Q52 10 50 30Q62 40 54 54Q30 60 8 50Z", "#c8f0ff") + L("M16 46Q20 34 32 38M28 24Q38 20 44 28M36 48Q46 48 48 38", "#fff", 3),
  jello: P("M12 48Q14 18 32 18Q50 18 52 48Z", "#ff6fb0") + P("M26 40l12 -10", "none", 9) + L("M26 40l12 -10", "#d86a3a", 5) + P("M6 48H58V54H6Z", "#fff", 3) + L("M20 30Q24 22 30 22", "#fff", 3),
  tutu: P("M22 22H42V32H22Z", "#ff4f9a", 3) + P("M4 46Q14 30 32 30Q50 30 60 46Q52 44 46 54Q38 46 32 56Q24 46 18 54Q12 44 4 46Z", "#ff9fd0"),
  belt: P("M4 24H60V42H4Z", "#2b2340") + E(32, 33, 17, 15, "#ffd23e") + T(32, 38, 13, "#1") + E(9, 33, 4, 5, "#ffd23e", 2) + E(55, 33, 4, 5, "#ffd23e", 2),
  helmet: P("M8 42Q6 12 34 12Q58 14 56 42Q32 32 8 42Z", "#19a5a0") + L("M16 30Q20 18 32 18", "#fff", 4) + P("M14 42Q30 60 50 42", "none", 3),
  helmsoup: P("M8 26Q8 56 32 56Q56 56 56 26Z", "#19a5a0") + E(32, 26, 24, 8, "#ffb52e") + E(26, 25, 4, 3, "#d8274a", 2) + E(40, 27, 4, 3, "#3fa35a", 2) + L("M24 14q-4 -5 0 -9M38 14q-4 -5 0 -9", "#fff", 3),
  pickle: P("M16 50Q4 36 18 22Q32 4 48 12Q60 22 46 38Q32 58 16 50Z", "#7ae04a") + E(26, 34, 3, 3, "#2f7a3c", 0) + E(38, 22, 3, 3, "#2f7a3c", 0) + E(24, 46, 2, 2, "#2f7a3c", 0) + L("M8 14l5 4M54 52l-5 -4M10 60l4 -5", "#eaff9a", 3),
  bulb: E(32, 24, 19, 19, "#ffe98a") + P("M24 40H40L38 56H26Z", "#8d95b5", 3) + L("M26 30l3 -8 3 6 3 -6 3 8", "#d87a1a", 3) + L("M25 46h14M26 51h12", INK, 2),
  crown: P("M10 50L6 18L20 32L32 10L44 32L58 18L54 50Z", "#ffd23e") + E(32, 40, 5, 5, "#d8274a", 2.5),
  review: P("M12 6H52V58H12Z", "#fffdf0") + T(32, 24, 12, "★★★") + T(32, 38, 12, "★★") + L("M18 46h28M18 52h18", "#8d95b5", 2.5),
  toothpick: L("M12 56L46 18", INK, 9) + L("M12 56L46 18", "#c98544", 4) + P("M36 14L46 26M36 14l8 -9M46 26l11 -7M41 20l12 -12", "none", 5),
  top: P("M10 22Q8 8 32 10Q56 8 54 22L52 54H12Z", "#f6d79a"),
  ham: P("M8 40Q8 14 32 14Q56 14 56 40L52 52H12Z", "#ff9aa8"),
  heel: P("M10 26Q8 12 32 14Q56 12 54 26L52 54H12Z", "#8a4e1c"),
  half: P("M6 34Q4 8 32 10Q60 8 58 34Z", "#c98544") + P("M4 36Q18 30 32 38Q46 30 60 36L56 48Q32 42 8 48Z", "#ff9aa8", 3),
  stack: P("M10 28Q6 6 34 8Q60 8 56 28Z", "#c98544") + P("M4 30Q18 24 32 32Q46 24 60 30L58 40Q32 34 6 40Z", "#ff9aa8", 3) + P("M8 42H58L54 56H12Z", "#9a5c22") + L("M2 20l-2 6M62 44l2 6", "#fff", 3),
  sandwich: L("M33 2V20", "#c98544", 5) + E(33, 6, 5, 5, "#5fc04a", 2.5) + P("M8 30Q6 12 32 12Q60 12 56 30Z", "#c98544") + P("M4 32Q12 26 22 34Q32 26 42 34Q52 26 60 32L58 40H6Z", "#5fc04a", 3) + P("M6 39H58V45H6Z", "#ff9aa8", 3) + P("M8 45H56L54 57H10Z", "#c98544")
};
const CH = {
  gus: { h: 274, color: "#b6f29a", pitch: 330 },
  mags: { h: 236, color: "#ff9fd0", pitch: 210 },
  dewey: { h: 226, color: "#ffd27a", pitch: 150 },
  prof: { h: 272, color: "#9fe8ff", pitch: 420 },
  colonel: { h: 238, color: "#ffc09a", pitch: 110 },
  judge: { h: 206, color: "#ffe45e", pitch: 480 },
  guard: { h: 200, color: "#ffcf8a", pitch: 95 },
  moldred: { h: 262, color: "#d6ff5c", pitch: 70 },
  kevin: { h: 236, color: "#e8b98a", pitch: 60 },
  linda: { h: 200, color: "#fff", pitch: 80 },
  otto: { h: 232, color: "#ffc4f0", pitch: 290 },
  goose: { h: 116, color: "#ffffff", pitch: 520 },
  insp: { h: 246, color: "#ffe9a0", pitch: 175 },
  docent: { h: 226, color: "#8fffe0", pitch: 620 },
  cling: { h: 252, color: "#c8f4ff", pitch: 250 },
  brenda: { h: 250, color: "#ffb0a0", pitch: 140 },
  bertha: { h: 246, color: "#ffd0a0", pitch: 130 },
  baron: { h: 254, color: "#bfe9ff", pitch: 90 },
  critic: { h: 250, color: "#ffe6c0", pitch: 360 },
  upper: { h: 190, color: "#ffe0a0", pitch: 300 },
  ham: { h: 178, color: "#ffc0c8", pitch: 200 },
  heel: { h: 176, color: "#e8b070", pitch: 62 }
};
