// The open world: each era is one long street of joined places, with doors, critters,
// and the animations that characters and objects play when something happens.
"use strict";
const VW = 1280;
const STRIP = { "Today": ["yardNow", "lobby", "kitchen", "rink"], "1885": ["yardOld", "parlor", "cellar", "fair"], "2285": ["throne", "pantry", "museum", "bistro"] };
const SHORT = { yardNow: "Yard", lobby: "Lobby", kitchen: "Kitchen", rink: "Rink", yardOld: "Yard", parlor: "Parlor", cellar: "Cellar", fair: "Fair", throne: "Throne", pantry: "Pantry", museum: "Museum", bistro: "Bistro" };
const stripOf = r => STRIP[ROOM[r].era], base = r => stripOf(r).indexOf(r) * VW;
// Passage i joins place i-1 to place i. Closed ones stay shut until the story opens them.
const openTo = (era, i, s) => era === "2285" && i === 1 ? !!(s.f.asleep || s.f.free) : i === 3 ? !!s.f.free : true;
const doorId = (era, i, right) => right ? { "Today": ["", "door", "kitchen", "rink"], "1885": ["", "door", "cellar", "fair"], "2285": ["", "exit", "museum", "bistro"] }[era][i] : { "Today": ["", "yard", "back", "back"], "1885": ["", "yard", "back", "back"], "2285": ["", "exit", "back", "back"] }[era][i];
const DOORC = { "Today": ["", "#19a5a0", "#d8274a", "#7a2fb5"], "1885": ["", "#c98544", "#7a5a3a", "#3f8f5a"], "2285": ["", "#c92f6a", "#3a6ad0", "#d8274a"] };
const doorway = withMode("s", (era, i, s) => { const x = i * VW, c = DOORC[era][i], ok = openTo(era, i, s), wood = era === "2285" ? "#6a7a9a" : "#7a4a2e", sign = (tx, r, a) => P(`M${tx - 48} 74L${tx + 46} 68L${tx + 50} 98L${tx - 46} 104Z`, "#ffd23e", 3) + T(tx, 93, 15, a < 0 ? "‹ " + SHORT[r].toUpperCase() : SHORT[r].toUpperCase() + " ›"), st = STRIP[era];
  return `<g class="doorway ${ok ? "" : "shut"}" data-b="${i}">` + P(`M${x - 24} -10H${x + 24}V368H${x - 24}Z`, wood, 4) + L(`M${x - 12} 0V360M${x + 12} 0V360`, mix(wood, "#fff0c8", .35), 3, .6) + P(`M${x - 34} 372V350H${x + 34}V372ZM${x - 34} 128V108H${x + 34}V128Z`, wood, 3.5) + P(`M${x - 40} 372H${x + 40}L${x + 58} 480H${x - 58}Z`, mix(wood, "#1a0638", .25), 3)
    + `<g class="leaf" style="transform-origin:${x}px 300px">` + P(`M${x - 13} 128L${x + 15} 96V474L${x - 13} 370Z`, c, 4) + L(`M${x - 6} 150L${x + 8} 134V424L${x - 6} 356Z`, INK, 2.5, .5) + E(x + 6, 270, 4, 7, "#ffd23e", 2.5) + (ok ? "" : P(`M${x - 16} 262H${x + 18}V294H${x - 16}Z`, "#ffd23e", 3) + L(`M${x - 8} 260V248Q${x + 1} 236 ${x + 10} 248V260`, INK, 5)) + `</g>` + sign(x - 78, st[i], 1) + sign(x + 80, st[i - 1], -1) + `</g>`; });

// ---------- places rearranged so they join up left to right
{
  const S1 = (r, id) => ROOM[r].spots.find(p => p.id === id), edge = (r, id, right, name) => Object.assign(S1(r, id), { o: 0, x: right ? 1200 : 80, y: 426, z: 1, box: right ? [1190, 60, 90, 330] : [0, 60, 90, 330], art: null, name, edge: 1 });
  const shift = (r, m) => { for (const id in m) for (const p of ROOM[r].spots) if (p.id === id) p.o = m[id]; };
  edge("yardNow", "door", 1, "lodge door"); edge("lobby", "yard", 0, "yard door"); edge("lobby", "kitchen", 1, "kitchen door"); edge("kitchen", "back", 0, "lobby door"); edge("kitchen", "rink", 1, "Skate-O-Rama door"); edge("rink", "back", 0, "kitchen door");
  edge("yardOld", "door", 1, "lodge door"); edge("parlor", "yard", 0, "yard door"); edge("parlor", "cellar", 1, "cellar door"); edge("cellar", "back", 0, "parlor door"); edge("cellar", "fair", 1, "tunnel to the fair"); edge("fair", "back", 0, "tunnel home");
  edge("throne", "exit", 1, "pantry door"); edge("pantry", "exit", 0, "throne room door"); edge("pantry", "museum", 1, "museum door"); edge("museum", "back", 0, "pantry door"); edge("museum", "bistro", 1, "bistro door"); edge("bistro", "back", 0, "museum door");
  shift("yardNow", { linda: -60, patch: -10, judge: 60, table: 60 }); shift("yardOld", { johns: -60, line: -60, patch: 0, well: 60, bucket: 60, linda: 60, kevin: 0 });
  shift("lobby", { fridge: 196, vending: 190 }); shift("parlor", { fridge: 230 }); shift("pantry", { fridge: 230 });
  shift("throne", { humid: -90, cactus: -90, moldred: 50, cling: -160, flakeF: -120, wrap: -160, upper: -160 });
  const clock = r => ROOM[r].spots.push({ id: "clock", name: "grandfather clock", x: 130, y: 396, box: [92, 96, 76, 276], v: "look", art: () => ART.clock() }); clock("lobby"); clock("parlor");
}
ART.clock = withMode("s", () => SH(130, 374, 48) + P("M96 372V356H104V170Q104 104 130 98Q156 104 156 170V356H164V372Z", "#8a4a2a") + P("M112 340V214H148V340Z", "#3a1a2a", 3) + `<g class="pend" style="transform-origin:130px 216px">${L("M130 216V304", "#ffd23e", 4)}${E(130, 308, 12, 12, "#ffd23e", 3)}</g>` + E(130, 160, 23, 23, "#fff6e0") + N(12, i => L(`M${130 + 18 * Math.sin(i * .5236)} ${160 - 18 * Math.cos(i * .5236)}l0 .1`, INK, 3)) + `<g class="hands" style="transform-origin:130px 160px">${L("M130 160V146M130 160L140 166", INK, 3.5)}</g>`);
Object.assign(DO, {
  "use yard": h => go(h === "mags" ? "yardNow" : "yardOld", 1190), "use door": h => go(h === "mags" ? "lobby" : "parlor", 90),
  "use kitchen": () => go("kitchen", 90), "use cellar": () => go("cellar", 90), "use museum": () => go("museum", 90),
  "use back": () => { const st = stripOf(room()); return go(st[st.indexOf(room()) - 1], 1190); },
  "look clock": async h => say(h, { mags: "It's always running late. Same, clock. Same.", dewey: "Tick, tock. It's a very short song, but it's catchy.", gus: "I don't like how sure of itself it is." }[h]),
  "use clock": async h => { sfx("bell"); gag("clock"); await say(h, "I wound it up. For a second, everything was Tuesday."); }
});
GAGS.clock = "Made it Tuesday";
const exitWas = DO["use exit"];
DO["use exit"] = (h, s) => room() === "throne" ? go("pantry", 90) : s.f.asleep || s.f.free ? go("throne", 1190) : exitWas(h, s);
for (const [k, r] of [["rink", "rink"], ["fair", "fair"], ["bistro", "bistro"]]) { const was = DO["use " + k]; DO["use " + k] = (h, s) => s.f.free ? go(r, 90) : was(h, s); }

// ---------- critters that live in each place
const mini = c => `<g class="kl">${L("M-5 -9V0", INK, 4)}</g><g class="kl k2">${L("M6 -9V0", INK, 4)}</g>`;
const CRIT = {
  chicken: withMode("c", () => `<g class="kl">${L("M-4 -14V0h6", "#ff9a2e", 3)}</g><g class="kl k2">${L("M5 -14V0h6", "#ff9a2e", 3)}</g>` + P("M-22 -26Q-30 -44 -18 -40Q-6 -34 4 -40Q8 -56 18 -54Q28 -50 24 -34Q22 -12 2 -11Q-18 -12 -22 -26Z", "#fff6e8", 3) + P("M12 -54q2 -8 6 -2q4 -6 6 2Z", "#d8274a", 2) + P("M26 -46L36 -42L26 -39Z", "#ffb52e", 2) + E(20, -46, 2.2, 2.6, INK, 0) + P("M-12 -30Q-2 -34 4 -26Q-4 -18 -12 -30Z", "#e8d8c0", 2)),
  mouse: withMode("c", () => mini() + P("M-20 -12Q-16 -26 2 -24Q14 -24 22 -10Q10 -4 -16 -6Z", "#a99ac0", 3) + E(6, -24, 6, 6, "#ffb0c8", 2.5) + E(15, -15, 2, 2.4, INK, 0) + E(23, -10, 2.5, 2.5, "#ff6f8f", 0) + L("M-19 -9Q-32 -4 -34 -18", "#ffb0c8", 3)),
  crumb: withMode("c", () => mini() + P("M-15 -34L12 -36L15 -9L-14 -8Z", "#f0b860", 3) + E(-3, -25, 4, 4.6, "#ffffff", 2) + E(7, -26, 4, 4.6, "#ffffff", 2) + E(-2, -24, 1.6, 2, INK, 0) + E(8, -25, 1.6, 2, INK, 0) + L("M-2 -16q5 3 9 -1", INK, 2.5)),
  blob: withMode("c", () => P("M-20 0Q-26 -22 -8 -26Q4 -34 14 -22Q26 -16 20 0Z", "#7fce3e", 3) + E(-3, -16, 5, 5.6, "#ffffff", 2) + E(9, -16, 5, 5.6, "#ffffff", 2) + E(-1, -15, 2, 2.4, INK, 0) + E(11, -15, 2, 2.4, INK, 0) + L("M-2 -6q6 4 11 0", INK, 2.5)),
  squirrel: withMode("c", () => mini() + P("M-12 -8Q-40 -16 -30 -44Q-14 -50 -14 -30Q-14 -22 -6 -20Z", "#c06a2a", 3) + P("M-12 -8Q-10 -28 6 -26Q4 -42 18 -42Q30 -38 24 -26Q18 -22 16 -8Z", "#d8803a", 3) + E(18, -34, 2.2, 2.6, INK, 0) + P("M12 -42L12 -50L18 -43Z", "#d8803a", 2.5)),
  folk: withMode("c", i => `<g class="kl">${L("M-7 -36V0h8", INK, 8)}</g><g class="kl k2">${L("M8 -36V0h8", INK, 8)}</g>` + P("M-18 -92Q0 -102 20 -92L24 -32H-22Z", ["#4a7ac0", "#c9603a", "#3f8f5a", "#8a5fc0"][i % 4], 3.5) + E(1, -110, 17, 18, ["#f3c49a", "#a9704a", "#7a4a2e", "#f0b088"][i % 4], 3.5) + E(8, -112, 2.2, 3, INK, 0) + E(-3, -112, 2.2, 3, INK, 0) + L("M-2 -102q5 4 9 0", INK, 2.5) + P("M-26 -120Q0 -128 30 -120L20 -124L18 -146H-14L-16 -124Z", ["#5a3a2a", "#2b2340", "#d8b06a", "#7a2f3a"][i % 4], 3.5)),
  skater: withMode("c", i => `<g class="kl">${L("M-8 -36V-8", INK, 9)}${P("M-16 -14H2V-6H-16Z", "#ffffff", 3)}${E(-12, -3, 3, 3, "#ffd23e", 2)}${E(-2, -3, 3, 3, "#ffd23e", 2)}</g><g class="kl k2">${L("M9 -36V-8", INK, 9)}${P("M2 -14H20V-6H2Z", "#ffffff", 3)}${E(6, -3, 3, 3, "#ffd23e", 2)}${E(16, -3, 3, 3, "#ffd23e", 2)}</g>` + P("M-18 -92Q0 -102 20 -92L20 -34H-18Z", ["#ff4f9a", "#19a5a0", "#ffb52e", "#7a5af0"][i % 4], 3.5) + L("M-16 -82L-36 -66M18 -82L38 -92", INK, 9) + E(2, -108, 16, 17, ["#a9704a", "#f3c49a", "#7a4a2e", "#f0b088"][i % 4], 3.5) + E(9, -108, 2.2, 3, INK, 0) + P("M-16 -112Q-14 -132 4 -130Q22 -130 20 -112Z", ["#ffe45e", "#d8274a", "#7dffea", "#ff7ac0"][i % 4], 3.5))
};
const LIVES = { yardNow: [["squirrel", 2]], lobby: [["mouse", 1]], kitchen: [["mouse", 2]], rink: [["skater", 4]], yardOld: [["chicken", 4]], parlor: [["mouse", 1]], cellar: [["mouse", 2]], fair: [["folk", 4], ["chicken", 2]], throne: [["blob", 3]], pantry: [["crumb", 2]], museum: [["crumb", 3]], bistro: [["crumb", 3]] };
const CHAT = { chicken: ["Bawk!", "Buh-GAWK?", "Bok."], mouse: ["Squeak!", "Eep!"], crumb: ["Toasty!", "Crunch!", "Hi, human!"], blob: ["Blorp.", "Moist!"], squirrel: ["Chitter!", "MY nut!"], folk: ["Howdy!", "Fine evenin'!", "Seen the ice man?"], skater: ["Wheee!", "On your left!", "Coming through!"] };

// ---------- named movements for characters
const kf = (...t) => t.map(x => ({ transform: x }));
const MOVES = {
  hop: [kf("none", "scale(1.12,.84)", "translateY(-46px) scale(.93,1.1)", "translateY(-46px) scale(.95,1.07)", "scale(1.14,.82)", "none"), 620],
  jump: [kf("none", "translate(-10px,-58px) rotate(-14deg)", "translate(-22px,0) scale(1.15,.8)", "translate(-6px,-10px)", "none"), 560],
  jolt: [kf("none", "translate(-9px,-12px) rotate(5deg)", "translate(9px,-16px) rotate(-6deg)", "translate(-8px,-8px) rotate(6deg)", "translate(8px,-12px) rotate(-5deg)", "translate(-4px,0)", "none"), 520],
  shiver: [kf("none", "translateX(-4px)", "translateX(4px)", "translateX(-4px)", "translateX(4px)", "none"), 180, 9],
  spin: [kf("none", "translateY(-20px) scaleX(.1)", "translateY(-34px) scaleX(-1)", "translateY(-34px) scaleX(.1)", "none"), 420, 4],
  flop: [kf("none", "rotate(-7deg)", "rotate(11deg)", "scale(1.12,.86)", "scale(.97,1.03)", "none"), 1000],
  drop: [kf("translateY(-520px) scale(.9,1.15)", "scale(1.3,.66)", "translateY(-50px) scale(.94,1.08)", "scale(1.12,.88)", "none"), 1000],
  rise: [kf("translateY(430px)", "translateY(300px) rotate(-3deg)", "translateY(-24px) rotate(2deg) scale(.95,1.08)", "scale(1.08,.93)", "none"), 1500],
  take: [kf("none", "scale(1.12,.8)", "translateY(-26px) scale(.9,1.16)", "translateY(-20px) scale(.93,1.12)", "scale(1.05,.95)", "none"), 560],
  stomp: [kf("none", "translateY(-12px) rotate(-3deg)", "scale(1.05,.93)", "translateY(-9px) rotate(3deg)", "scale(1.05,.94)", "none"), 620],
  bounce: [kf("none", "scale(1.05,.93)", "translateY(-13px) scale(.98,1.04)", "scale(1.04,.95)", "none"), 460],
  proud: [kf("none", "scale(1.05,1.05)", "scale(1.05,1.05) rotate(-3deg)", "none"), 800],
  crouch: [kf("none", "scale(1.1,.78) rotate(9deg)", "scale(1.1,.78) rotate(9deg)", "none"), 520]
};
const PARTS = { // small idle gestures: part, movement, length
  wave: [[".armR", kf("none", "rotate(-118deg)", "rotate(-118deg)", "rotate(-118deg)", "rotate(-118deg)", "none"), 1500], [".foreR", kf("none", "rotate(-58deg)", "rotate(4deg)", "rotate(-58deg)", "rotate(4deg)", "none"), 1500]],
  shrug: [[".armR", kf("none", "rotate(-58deg)", "rotate(-58deg)", "none"), 1100], [".armL", kf("none", "rotate(58deg)", "rotate(58deg)", "none"), 1100], [".head", kf("none", "translateY(-5px) rotate(5deg)", "translateY(-5px) rotate(5deg)", "none"), 1100]],
  scratch: [[".armL", kf("none", "rotate(128deg)", "rotate(128deg)", "rotate(128deg)", "rotate(128deg)", "none"), 1400], [".foreL", kf("none", "rotate(62deg)", "rotate(84deg)", "rotate(60deg)", "rotate(84deg)", "none"), 1400], [".head", kf("none", "rotate(-7deg)", "rotate(-4deg)", "rotate(-7deg)", "none"), 1400]],
  nod: [[".head", kf("none", "translateY(5px) rotate(5deg)", "none", "translateY(5px) rotate(5deg)", "none"), 900]],
  peek: [[".head", kf("none", "rotate(-10deg) translateX(-5px)", "rotate(-10deg) translateX(-5px)", "rotate(9deg) translateX(5px)", "none"), 1700]],
  tap: [[".footR", kf("none", "rotate(-26deg)", "none", "rotate(-26deg)", "none", "rotate(-26deg)", "none"), 1200]],
  stretch: [[".armR", kf("none", "rotate(-165deg)", "rotate(-165deg)", "none"), 1800], [".armL", kf("none", "rotate(165deg)", "rotate(165deg)", "none"), 1800], [".head", kf("none", "translateY(-7px) scale(1.04)", "translateY(-7px) scale(1.04)", "none"), 1800]]
};

// ---------- what objects do when you touch them. `add` drops temporary art into the object.
const wob = kf("none", "rotate(-5deg) scale(1.05,.96)", "rotate(4deg) scale(.97,1.05)", "rotate(-2deg)", "none");
const TOUCH = {
  fridge: a => { a.add(P("M796 124H916V366H796Z", INK) + pool(856, 240, 70, 130, "#7dffea", 1) + `<g class="glow">${N(5, i => E(822 + i * 17, 330 - (i * 57) % 180, 6, 6, ["#ff4f9a", "#ffe45e", "#fff"][i % 3], 0))}</g>`, kf("none", "none"), 1100); a.add(P("M790 120L922 114V372L792 372Z", { mags: "#ff7a8a", dewey: "#a9652e", gus: "#49c9c0" }[a.h]) + P("M800 210V270", "none", 8), kf("none", "scaleX(-.35) skewY(9deg)", "scaleX(-.35) skewY(9deg)", "none"), 1100, "922px 240px"); a.puff(856, 240, "#7dffea", 22); },
  vending: a => { a.shake(); a.add(P("M702 162H720V188H702Z", "#ffd23e", 2.5), kf("none", "translateY(-6px)", "translate(0,122px) rotate(200deg)", "translate(0,112px) rotate(180deg)", "translate(0,122px) rotate(180deg)"), 900); },
  desk: a => a.add(P("M202 292L272 290V326L202 328Z", "#d86a3a") + E(238, 310, 6, 5, "#ffd23e", 2.5) + F("M208 292l12 -14 8 10 10 -16 10 14 12 -10 6 14Z", "#fff"), kf("scale(.95)", "translate(-8px,14px) scale(1.12)", "translate(-8px,14px) scale(1.12)", "scale(.95)"), 1000, "238px 310px"),
  sofa: a => { a.move(kf("none", "scale(1.06,.86)", "scale(.96,1.08)", "scale(1.03,.96)", "none"), 700); a.puff(250, 300, "#d8f0c0", 12); },
  fire: a => { a.part(".flame", kf("none", "scale(1.7,2)", "scale(1.3,1.5)", "scale(1.6,1.9)", "none"), 1000); a.puff(466, 300, "#ffae4a", 28); },
  soup: a => { a.part(".bob", kf("none", "translateY(-42px) rotate(12deg)", "translateY(4px)", "translateY(-16px)", "none"), 900); a.puff(294, 160, "#ffb52e", 18); },
  stove: a => { a.add(P("M228 356L225 276L370 272L368 354Z", "#5a5078"), kf("none", "scaleY(.15) translateY(20px)", "scaleY(.15) translateY(20px)", "none"), 1000, "298px 356px"); a.puff(298, 300, "#ff9a3c", 14); },
  coffee: a => { a.add(L("M531 188V208", "#4a2410", 6), kf("scaleY(0)", "scaleY(1)", "scaleY(1)", "scaleY(0)"), 1000, "531px 188px"); a.shake(3); a.puff(531, 190, "#ffffff", 8); },
  syrup: a => a.shake(4), counter: a => a.add(P("M582 282L666 280V356L582 357Z", "#35cfc4", 3), kf("none", "scaleX(-.4)", "scaleX(-.4)", "none"), 900, "582px 320px"),
  well: a => { a.add(L("M876 200V262", INK, 4) + G(848, 250, .9, ICON.bucket), kf("translateY(-20px)", "translateY(60px)", "translateY(60px)", "translateY(-20px)"), 1400); setTimeout(() => a.puff(876, 262, "#7fd8ff", 16), 600); },
  machine: a => { a.part(".bolt", kf("none", "scaleY(3)", "scaleY(-2.4)", "scaleY(3.4)", "none"), 700); a.puff(638, 154, "#8fe4ff", 34); a.shake(4); },
  barrels: a => a.puff(290, 280, "#9ae05a", 14), crate: a => a.shake(4), relics: a => { a.shake(4); a.puff(420, 330, "#d0c0f0", 14); },
  humid: a => { a.add(E(250, 276, 27, 27, "#fff", 0) + L("M250 276V252", "#d8274a", 5), kf("none", "rotate(1080deg)"), 1000, "250px 276px"); a.puff(250, 170, "#d8ff9a", 20); },
  cans: a => { a.shake(4); a.puff(628, 222, "#ffb52e", 10); }, table: a => a.move(kf("none", "skewX(3deg)", "skewX(-3deg)", "skewX(2deg)", "none"), 700),
  patch: a => a.puff(508, 400, S.f.cactus && a.h === "mags" ? "#ff4f9a" : "#b98a5a", 14), line: a => a.move(kf("none", "skewX(7deg)", "skewX(-7deg)", "skewX(4deg)", "none"), 1100),
  rules: a => a.move(kf("none", "rotate(9deg)", "rotate(-7deg)", "rotate(4deg)", "none"), 900, "50% 0"), portrait: a => a.move(kf("none", "rotate(-13deg)", "rotate(9deg)", "rotate(-4deg)", "none"), 1100, "50% 0"), lovers: a => a.puff(826, 130, "#ff7ac0", 14),
  strong: a => { a.add(E(498, 334, 15, 8, "#ffd23e"), kf("none", "translateY(-196px)", "translateY(-204px)", "none"), 1100); setTimeout(() => sfx("bell"), 480); },
  ball: a => a.puff(420, 92, "#ffe0ff", 30), helmet: a => a.shake(4), booth: a => a.puff(940, 262, "#d8f6ff", 18), bulb: a => a.move(kf("none", "rotate(9deg)", "rotate(-8deg)", "rotate(5deg)", "none"), 1300, "50% 0"),
  statue: a => { a.move(kf("none", "rotate(-4deg)", "rotate(4deg)", "rotate(-2deg)", "none"), 900, "50% 100%"); a.puff(300, 300, "#e0c890", 12); }, cart: a => a.move(kf("none", "translateX(-26px) rotate(-2deg)", "translateX(44px) rotate(2deg)", "none"), 1200),
  sock: a => a.move(kf("none", "scale(1.03)", "none"), 500), clock: a => { a.part(".hands", kf("none", "rotate(1440deg)"), 1300); a.shake(3); }, cactus: a => a.move(kf("none", "rotate(-4deg)", "rotate(4deg)", "none"), 800, "50% 100%"), wrap: a => a.move(kf("none", "scale(1.1,.85)", "scale(.92,1.14)", "none"), 700),
  linda: a => a.move(kf("none", "rotate(-5deg)", "rotate(5deg)", "rotate(-2deg)", "none"), 700, "50% 100%")
};
