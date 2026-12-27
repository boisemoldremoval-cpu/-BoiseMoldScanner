// Chapters 4 and 5: being stranded in time, and the sandwich that has been waiting since the first scene.
// Adds to the tables in story.js and scenes.js.
"use strict";
Object.assign(NAMES, { brenda: "Brenda Bruiser", bertha: "Bertha Bruiser", baron: "Baron von Brrr", critic: "Madame Beige", upper: "The Upper Crust", ham: "Hamlet", heel: "The Heel" });
Object.assign(CH, {
  brenda: { h: 250, color: "#ffb0a0", pitch: 140, draw: s => legs(22, -76, 76, "#e8a884", (q, l) => s ? P(`M-9 ${l - 14}H9L20 ${l}H-9Z`, "#ff9fd0", 3.5) : P(`M-14 ${l - 30}H11V${l - 12}H20V${l - 9}H-14Z`, INK, 3) + E(-8, l - 5, 6, 6, "#ffd23e", 3) + E(14, l - 5, 6, 6, "#ffd23e", 3), 19)
    + (s ? P("M-74 -70Q-40 -104 0 -100Q40 -104 76 -70Q52 -74 40 -58Q20 -72 0 -56Q-20 -72 -40 -58Q-54 -74 -74 -70Z", "#ff9fd0") : "") + arm(-44, -150, "M0 0Q-34 14 -26 50", "#e8a884", 21, -26, 56, "armL", "#e8a884") + P("M-48 -158Q0 -174 48 -160L42 -72Q0 -60 -42 -72Z", s ? "#ff7ac0" : "#2b2340") + T(0, -112, 28, s ? "♥" : "13", "#fff") + (s ? "" : P("M-44 -88L44 -90L46 -72L-46 -70Z", "#ffd23e") + E(0, -80, 17, 13, "#ffe98a", 3))
    + `<g class="head">` + P("M-36 -214Q-42 -164 0 -158Q42 -164 38 -214Z", "#e8a884") + eye(-13, -196, 10, 2, 1) + eye(16, -197, 10, 2, 1) + P(s ? "M-24 -212Q-14 -220 -4 -212M8 -213Q18 -221 28 -213" : "M-28 -214L-2 -206M6 -207L32 -217", "none", 6) + P("M2 -188Q14 -182 6 -177", "none", 3) + mouth(2, -175, 15, "#b8143c") + (s ? E(0, -232, 24, 20, "#8a3a1a") + P("M-36 -212Q0 -232 38 -212Q30 -226 0 -228Q-30 -226 -36 -212Z", "#8a3a1a") : P("M-42 -208Q-46 -252 2 -254Q48 -250 44 -208Q0 -222 -42 -208Z", "#d8274a") + F("M-6 -252l8 18 -10 4 14 12 -6 -16 10 -4Z", "#ffd23e")) + `</g>` + arm(46, -150, "M0 0Q34 16 20 50", "#e8a884", 21, 19, 56, "armR", "#e8a884") },
  bertha: { h: 246, color: "#ffd0a0", pitch: 130, draw: s => legs(22, -64, 64, "#f0c09a", (q, l) => P(`M-12 ${l - 18}H11V${l - 9}H22V${l}H-12Z`, s ? "#ff9fd0" : "#5a2c10", 3.5), 20) + (s ? P("M-86 -62Q-46 -100 0 -96Q46 -100 88 -62Q62 -70 46 -48Q24 -66 0 -46Q-24 -66 -46 -48Q-62 -70 -86 -62Z", "#ff9fd0") : "") + arm(-50, -146, "M0 0Q-44 -8 -30 -50", "#f0c09a", 24, -29, -56, "armL", "#f0c09a")
    + P("M-54 -156Q0 -172 54 -156Q62 -110 40 -62H-40Q-62 -110 -54 -156Z", "#c92f3c") + [-140, -116, -92].map(y => L(`M-50 ${y}Q0 ${y - 9} 50 ${y}`, "#fff6e0", 8)).join("") + `<g class="head">` + P("M-32 -210Q-38 -160 0 -156Q38 -160 34 -210Z", "#f0c09a") + eye(-12, -194, 9, 2, 1) + eye(14, -195, 9, 2, 1) + P("M-24 -209L-3 -205M5 -205L28 -210", "none", 6) + mouth(1, -166, 11) + P("M0 -178Q-18 -186 -34 -172Q-16 -168 0 -173Q16 -168 36 -172Q18 -186 0 -178Z", "#6a2c14", 3) + P("M-34 -206Q-36 -240 0 -238Q38 -240 36 -206Q0 -224 -34 -206Z", "#6a2c14") + J(E(0, -242, 18, 14, "#6a2c14")) + `</g>` + arm(50, -146, "M0 0Q44 -8 30 -50", "#f0c09a", 24, 30, -56, "armR", "#f0c09a") },
  baron: { h: 254, color: "#bfe9ff", pitch: 90, draw: s => P("M-52 -160Q0 -184 54 -160L70 -4Q0 12 -68 -4Z", "#5a7ac0") + P("M-14 -166L-18 0H18L16 -166Z", "#f4f8ff") + P("M-58 -164Q0 -140 60 -164Q56 -186 0 -180Q-56 -186 -58 -164Z", "#f4f8ff") + `<g class="head">` + P("M-28 -222Q-32 -174 2 -168Q36 -174 32 -222Z", "#cfe4f8") + eye(-10, -204, 9, 2, 1) + eye(16, -205, 9, 2, 1) + P("M-22 -219L-2 -214M6 -214L28 -221", "none", 5) + P("M2 -200L14 -186L2 -186", "#9fc0e8", 3) + mouth(3, -178, 10) + P("M2 -184Q-24 -196 -46 -180L-38 -158L-32 -174L-24 -156L-18 -174L2 -178L22 -174L28 -156L36 -174L42 -158L50 -180Q28 -196 2 -184Z", "#d8f4ff", 3) + J(P("M-36 -218Q0 -236 40 -218L36 -262Q0 -276 -30 -262Z", "#f4f8ff") + E(2, -240, 11, 11, "#49b8f0", 3)) + `</g>` + arm(-46, -148, "M0 0Q-28 30 10 48", "#5a7ac0", 17, 18, 48, "armL", "#f4f8ff") + arm(50, -148, "M0 0Q30 24 18 54", "#5a7ac0", 17, 18, 60, "armR", "#f4f8ff") },
  critic: { h: 250, color: "#ffe6c0", pitch: 360, draw: () => P("M-10 -170Q-30 -80 -48 0H48Q28 -80 14 -170Z", "#d8c0a0") + L("M-8 -150Q-20 -80 -28 -8M6 -150Q14 -80 20 -8", "#a98a6a", 3) + arm(-14, -156, "M0 0Q-36 20 -22 56", "#d8c0a0", 10, -21, 62, "armL", "#ecd4bc") + `<g class="head">` + P("M-6 -164V-190H8V-164Z", "#ecd4bc") + P("M-20 -238Q-28 -190 2 -182Q30 -190 24 -240Z", "#ecd4bc") + P("M-19 -214Q-9 -206 -1 -214M6 -214Q15 -206 23 -215", "none", 5) + L("M-20 -220l20 -2M6 -222l20 2", "#8a6ab0", 5) + P("M2 -216L22 -198L4 -199", "#ecd4bc", 3) + mouth(3, -192, 8) + J(P("M-26 -232Q-40 -262 2 -264Q44 -262 30 -232Q2 -248 -26 -232Z", "#b8a080") + P("M-34 -240Q0 -262 40 -244L32 -256Q0 -276 -30 -254Z", "#8a6a4a", 3)) + `</g>` + arm(14, -156, "M0 0Q38 6 32 -30", "#d8c0a0", 10, 32, -36, "armR", "#ecd4bc") + P("M34 -198L52 -206L58 -186L40 -180Z", "#fffdf0", 2.5) },
  upper: { h: 190, color: "#ffe0a0", pitch: 300, draw: () => legs(26, -36, 36, "#c98544", (q, l) => P(`M-8 ${l - 9}H9Q20 ${l - 6} 20 ${l}H-8Z`, INK, 3), 9) + P("M-92 -44Q-104 -110 -96 -132Q-116 -178 -56 -184Q-20 -196 0 -182Q26 -196 62 -184Q116 -176 96 -130Q104 -100 92 -44Q0 -30 -92 -44Z", "#c07a34") + P("M-80 -54Q-88 -110 -80 -130Q-92 -166 -50 -170Q-20 -180 0 -168Q24 -180 56 -170Q92 -164 80 -128Q88 -100 80 -54Q0 -42 -80 -54Z", "#f7dba0", 2.5) + `<g class="head">` + eye(-24, -122, 14, 2, 2) + eye(22, -123, 14, 2, 2) + F("M-40 -142H-8V-124Q-24 -118 -40 -124ZM6 -143H38V-125Q22 -119 6 -125Z", "#e8bf80") + P("M-40 -124Q-24 -118 -8 -124M6 -125Q22 -119 38 -125", "none", 3) + E(22, -123, 21, 21, "none", 4) + P("M42 -112Q56 -80 44 -56", "none", 2.5) + mouth(0, -88, 18) + P("M-30 -94Q-14 -106 0 -96Q14 -106 30 -94L0 -92Z", "#8a5420", 2.5) + `</g>` },
  ham: { h: 178, color: "#ffc0c8", pitch: 200, draw: () => legs(22, -34, 34, "#ff9aa8", (q, l) => P(`M-8 ${l - 9}H9Q20 ${l - 6} 20 ${l}H-8Z`, "#7a2fb5", 3), 9) + P("M-104 -44Q-112 -66 -84 -66Q-60 -82 -30 -66Q0 -82 30 -66Q62 -82 86 -66Q112 -64 102 -44Q60 -24 30 -42Q0 -22 -30 -42Q-62 -22 -104 -44Z", "#5fc04a") + P("M-88 -62Q-104 -150 -40 -166Q10 -182 60 -164Q106 -144 88 -62Q0 -44 -88 -62Z", "#ff9aa8") + P("M-80 -150L84 -158L98 -128L66 -120L58 -134L-60 -126Z", "#ffd23e") + `<g class="head">` + eye(-24, -108, 15, 3, -2) + eye(24, -109, 15, 3, -2) + P("M-46 -134Q-28 -132 -10 -122M10 -122Q28 -132 46 -136", "none", 6) + mouth(0, -84, 20) + `</g>` + arm(-84, -96, "M0 0Q-30 -10 -26 -44", "#ff9aa8", 11, -26, -50, "armL", "#ff9aa8") + arm(84, -96, "M0 0Q26 20 -14 30", "#ff9aa8", 11, -22, 30, "armR", "#ff9aa8") },
  heel: { h: 176, color: "#e8b070", pitch: 62, draw: () => legs(34, -40, 40, "#8a5420", (q, l) => P(`M-12 ${l - 16}H12V${l - 9}H24V${l}H-12Z`, INK, 3), 15) + arm(-92, -110, "M0 0Q-34 26 -14 54", "#9a5c22", 21, -13, 60, "armL", "#c07a34") + P("M-98 -46Q-112 -112 -98 -140Q-96 -172 -40 -172Q0 -180 44 -172Q98 -172 98 -138Q112 -106 98 -46Q0 -30 -98 -46Z", "#9a5c22") + L("M-80 -150l20 -8M-20 -164h26M50 -160l22 8M-88 -80l4 20M84 -90l2 24", "#d99a4e", 5) + `<g class="head">` + eye(-26, -118, 12, 2, 2) + eye(24, -119, 12, 2, 2) + P("M-50 -140L-8 -124M8 -125L48 -142", "none", 10) + mouth(0, -84, 24) + P("M-36 -68l5 -8M-20 -62l4 -8M20 -62l-4 -8M36 -68l-5 -8", "none", 3) + L("M40 -104l18 14M56 -108l-14 20", "#5a2c10", 4) + `</g>` + arm(92, -110, "M0 0Q34 26 14 54", "#9a5c22", 21, 13, 60, "armR", "#c07a34") }
});
for (const k of ["brenda", "bertha", "baron", "critic", "upper", "ham", "heel"]) CH[k].draw = withMode("c", CH[k].draw);

Object.assign(ITEM, {
  key: ["tiny key", "It opens my drawer of worries. I wear it near my heart, where the worries live."],
  journal: ["Gus's Worry Journal", "Volume 9. Chapter one is called “What If the Floor.”"],
  cube: ["world's coldest ice cube", "So cold it froze the word “cold” while I was saying it."],
  wrap: ["heap of cling wrap", "What's left of a chancellor. It still tries to hold my hand."],
  jello: ["pink Jell-O", "Dyes anything it touches. There's a hot dog in it, for mystery."],
  tutu: ["pink tutu", "Handmade, see-through, and smells like a potluck. Perfect."],
  belt: ["championship belt", "Gold-plated and stretchy. The Professor says a belt's a belt."],
  helmet: ["derby helmet", "Dishwasher safe. It has basically been a bowl this whole time."],
  helmsoup: ["helmet of soup", "Tuesday's soup, served in safety gear."],
  pickle: ["OOPS pickle", "It's glowing. It's humming. It's a pickle in name only."],
  bulb: ["everlasting bulb", "It never goes out. Not even when the door's closed. I checked. It checked back."],
  crown: ["Moldred's crown", "Also opens pickles."],
  review: ["rave review", "“I felt a feeling. Five stars.” Signed, Madame Beige."],
  toothpick: ["giant toothpick", "The guard's old pitchfork, retired with full honors."],
  top: ["top slice", "He keeps asking if this pocket is first class."],
  ham: ["ham, with drama", "He's rehearsing. Constantly."],
  heel: ["bottom slice", "Tough on the outside. On the inside, also bread."],
  half: ["half a sandwich", "Bread, ham. No floor. It's a sandwich with a basement problem."],
  stack: ["wobbly sandwich", "All the layers! It'll fall apart unless something holds it together."],
  sandwich: ["Dewey's lunch", "Whole again. It smells like the first scene of this whole mess. Dewey should USE it on himself."]
});
Object.assign(ICON, {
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
  top: G(32, 62, .27, CH.upper.draw()), ham: G(32, 58, .27, CH.ham.draw()), heel: G(32, 58, .27, CH.heel.draw()),
  half: P("M6 34Q4 8 32 10Q60 8 58 34Z", "#c98544") + P("M4 36Q18 30 32 38Q46 30 60 36L56 48Q32 42 8 48Z", "#ff9aa8", 3),
  stack: P("M10 28Q6 6 34 8Q60 8 56 28Z", "#c98544") + P("M4 30Q18 24 32 32Q46 24 60 30L58 40Q32 34 6 40Z", "#ff9aa8", 3) + P("M8 42H58L54 56H12Z", "#9a5c22") + L("M2 20l-2 6M62 44l2 6", "#fff", 3),
  sandwich: L("M33 2V20", "#c98544", 5) + E(33, 6, 5, 5, "#5fc04a", 2.5) + P("M8 30Q6 12 32 12Q60 12 56 30Z", "#c98544") + P("M4 32Q12 26 22 34Q32 26 42 34Q52 26 60 32L58 40H6Z", "#5fc04a", 3) + P("M6 39H58V45H6Z", "#ff9aa8", 3) + P("M8 45H56L54 57H10Z", "#c98544")
});
// Moldred trades his crown for a chef's hat once he runs a bistro.
const moldredDraw = CH.moldred.draw;
CH.moldred.draw = withMode("c", a => { const s = moldredDraw(a); return a === "chef" ? s + P("M-36 -190Q-66 -236 -30 -244Q-22 -276 4 -260Q32 -278 42 -244Q76 -236 44 -190Z", "#ffffff") + P("M-38 -204H46V-186H-38Z", "#f0ecff", 3) : s; });

ART.trophy = withMode("s", s => SH(640, 374, 70) + P("M576 372L582 306H698L704 372Z", "#7a2fb5") + (s.f.helmet ? "" : G(596, 246, 1.35, ICON.helmet)) + T(640, 346, 13, "LOST+FOUND", "#ffd23e"));
ART.booth = withMode("s", () => SH(940, 374, 130) + P("M820 372V240H1060V372Z", "#d8f0ff") + N(6, i => P(`M${820 + i * 40} 240V150H${860 + i * 40}V240Q${840 + i * 40} 262 ${820 + i * 40} 240Z`, i % 2 ? "#fff" : "#49a8e8", 3)) + P("M806 300H1074V318H806Z", "#a9652e") + T(940, 206, 23, "ICE! ICE! BARON", "#d8274a") + L("M826 252v22M866 254v14M906 252v26M986 252v18M1030 252v26", "#e9fbff", 7));
ART.strong = withMode("s", () => SH(500, 374, 60) + P("M476 372V120H520V372Z", "#c92f3c") + N(6, i => L(`M480 ${340 - i * 38}H516`, "#fff6e0", 4)) + E(498, 108, 25, 22, "#ffd23e") + T(498, 115, 15, "DING") + P("M462 372H536V352H462Z", "#7a4a26"));
ART.lampB = withMode("s", s => L("M640 0V128", INK, 6) + P("M600 158Q604 126 640 124Q676 126 680 158Z", "#d8274a") + (s.f.bulb ? "" : E(640, 166, 15, 15, "#fff2a0", 3, 'class="glow"')));
ART.heap = withMode("s", () => SH(1030, 424, 80) + G(960, 340, 2.2, ICON.wrap));

const signDoor = (x, c, t) => doorArt(x, c, t);
ROOM.kitchen.spots.push({ id: "rink", name: "Skate-O-Rama door", o: 1080, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => signDoor(88, "#7a2fb5", "RINK") });
ROOM.cellar.spots.push({ id: "fair", name: "tunnel to the fair", o: 1080, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => signDoor(88, "#3f8f5a", "FAIR") });
ROOM.museum.spots.push({ id: "bistro", name: "bistro door", o: 1112, x: 80, y: 392, box: [30, 66, 116, 300], v: "use", art: () => signDoor(88, "#d8274a", "BISTRO") });
const once = (r, id, f) => { const p = ROOM[r].spots.find(q => q.id === id), old = p.if; p.if = s => f(s) && (!old || old(s)); };
once("throne", "moldred", s => !s.f.free); once("throne", "cling", s => !s.f.free); once("pantry", "guard", s => !s.f.free);
ROOM.throne.spots.push(
  { id: "wrap", name: "heap of cling wrap", x: 930, y: 440, z: 420, box: [960, 336, 150, 88], if: s => s.f.free && !s.f.wrap, v: "take", art: () => ART.heap() },
  { id: "upper", name: NAMES.upper, x: 740, y: 440, if: s => s.f.fixed && !s.f.top, v: "talk", actor: ["upper", 890, 420, 1.25] });
ROOM.lobby.spots.push({ id: "ham", name: "Hamlet, the filling", x: 760, y: 448, if: s => s.f.fixed && !s.f.ham, v: "talk", actor: ["ham", 930, 446, 1.1] });
ROOM.parlor.spots.push({ id: "heel", name: NAMES.heel, x: 620, y: 446, if: s => s.f.fixed && !s.f.heel, v: "talk", actor: ["heel", 450, 442, 1.15] });
Object.assign(ROOM, {
  rink: { era: "Today", name: "Skate-O-Rama", spots: [
    { id: "back", name: "kitchen door", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => signDoor(88, "#7a2fb5", "EATS") },
    { id: "ball", name: "disco ball", x: 420, y: 400, box: [370, 40, 100, 110], v: "look" },
    { id: "helmet", name: "lost and found", x: 640, y: 410, box: [576, 246, 128, 126], v: "take", art: s => ART.trophy(s) },
    { id: "brenda", name: NAMES.brenda, x: 800, y: 436, v: "talk", actor: s => ["brenda", 930, 420, 1.1, s.f.ballet] }] },
  fair: { era: "1885", name: "Territorial Fair", spots: [
    { id: "back", name: "tunnel home", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => signDoor(88, "#3f8f5a", "HOME") },
    { id: "strong", name: "strength tester", x: 440, y: 410, box: [462, 84, 74, 288], v: "use", art: () => ART.strong() },
    { id: "bertha", name: NAMES.bertha, x: 500, y: 440, v: "talk", actor: s => ["bertha", 640, 416, 1.08, s.f.ballet] },
    { id: "booth", name: "ice booth", x: 860, y: 424, box: [806, 150, 268, 222], v: "look", art: () => ART.booth() },
    { id: "baron", name: NAMES.baron, x: 860, y: 440, v: "talk", actor: s => ["baron", 1000, 420, 1.08, s.f.cube] }] },
  bistro: { era: "2285", name: "Chez Moldred", spots: [
    { id: "back", name: "museum door", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => signDoor(88, "#d8274a", "OUT") },
    { id: "bulb", name: "everlasting bulb", x: 560, y: 400, box: [596, 110, 90, 76], v: "look", art: s => ART.lampB(s) },
    { id: "guard", name: "crouton waiter", x: 400, y: 430, v: "talk", actor: ["guard", 300, 408, 1] },
    { id: "critic", name: NAMES.critic, x: 640, y: 440, v: "talk", actor: ["critic", 776, 412, 1.02] },
    { id: "moldred", name: "Chef Moldred", x: 800, y: 446, z: 392, v: "talk", actor: s => ["moldred", 1010, 402, .95, s.f.crown ? "chef" : "dry"] }] }
});

const newBG = {
  rink: () => ["", interior("rnk", "#5a2a9a", "#e08a5a", "#19a5a0", `<path d="M10 10L30 24L12 40ZM52 50L70 60L54 76Z" fill="#ff4f9a"/><circle cx="54" cy="20" r="8" fill="none" stroke="#ffe45e" stroke-width="4"/><path d="M6 66q8 -12 16 0t16 0" fill="none" stroke="#7dffea" stroke-width="4"/>`)
    + E(640, 424, 560, 48, "#ffcf9a", 5) + E(640, 424, 380, 26, "#e08a5a", 4) + L("M420 0V44", INK, 4) + E(420, 92, 48, 48, "#cfd8f5", 4) + N(5, i => L(`M${375 + 4 * Math.abs(i - 2)} ${64 + i * 14}Q420 ${76 + i * 14} ${465 - 4 * Math.abs(i - 2)} ${64 + i * 14}`, "#5a6a9a", 2.5)) + N(5, i => L(`M${392 + i * 14} 50Q${376 + i * 22} 92 ${392 + i * 14} 134`, "#5a6a9a", 2.5))
    + N(16, i => pool(rnd(i) * W, 60 + rnd(i + 30) * 400, 22, 13, ["#ff7ac0", "#7dffea", "#ffe45e"][i % 3], .75)) + P("M760 70L1160 58L1164 136L758 142Z", INK) + T(960, 112, 34, "SKATE-O-RAMA", "#ff7ac0") + pool(960, 100, 260, 70, "#ff4f9a", .35) + frame(580, 110, 110, 74, "#ffd23e", T(46, 26, 13, "CHAMP:") + T(46, 48, 13, "BRENDA", "#d8274a")), F("M0 480V420Q300 446 640 446Q980 446 1280 420V480Z", "#19105a")],
  fair: () => [`<rect width="${W}" height="480" fill="${grad("skf", [[0, "#2a1a6a"], [.5, "#b04a9a"], [1, "#ffb05a"]])}"/>` + N(40, i => `<circle cx="${rnd(i) * W}" cy="${rnd(i + 60) * 200}" r="${1 + rnd(i + 9) * 1.6}" fill="#fff"/>`) + G(300, 200, 1, E(0, 0, 118, 118, "none", 8) + `<g class="ferris">` + N(12, i => { const a = i * Math.PI / 6, x = 118 * Math.cos(a), y = 118 * Math.sin(a); return L(`M0 0L${x} ${y}`, "#3a1a5a", 4) + E(x, y + 9, 12, 11, ["#d8274a", "#ffd23e", "#19a5a0"][i % 3], 3) + pool(x, y, 20, 20, "#ffe98a", .7); }) + "</g>" + P("M0 0L-60 190M0 0L60 190", "none", 9)) + F("M0 350Q400 290 760 336Q1050 300 1280 346V480H0Z", "#5a2a5a"),
    [[330, "#d8274a", 1], [760, "#19a5a0", .85], [1190, "#ffb52e", 1.1]].map(([x, c, k]) => G(x, 366, k, SH(0, 2, 120) + P("M-100 0V-84Q-50 -70 0 -186Q50 -70 100 -84V0Z", c) + F("M-60 0V-86Q-20 -96 0 -186Q-6 -80 -20 0ZM60 0V-86Q20 -96 0 -186Q6 -80 20 0Z", "#fff6e0") + P("M-26 0Q-14 -40 0 -70Q14 -40 26 0Z", INK, 3) + P("M0 -186V-214L26 -204L0 -196", "#ffd23e", 3))).join("") + ground("f", "#a8703a") + L("M0 70Q220 150 420 90T860 90T1280 60", INK, 3) + N(26, i => { const x = 24 + i * 48, y = 100 + Math.sin(i * .72 + 5.4) * 22; return pool(x, y, 24, 24, "#ffe98a", .85) + E(x, y, 6, 7, "#fff2a0", 2); }), N(20, i => tuft(i * 105 - 320, 496, 1.6, "#2a1030"))],
  bistro: s => ["", interior("bis", "#b84a5a", "#e8d0a8", "#5a2a4a", `<path d="M37 14q14 0 14 14t-14 24q-14 -10 -14 -24t14 -14M37 8v8M30 28h14" fill="none" stroke="#ffc0a0" stroke-width="3"/>`, false)
    + windowArt(220, "#7ad0ff", "#6ac04a") + windowArt(780, "#7ad0ff", "#6ac04a") + beam(240, 90, "#fff6c8", .36) + beam(800, 90, "#fff6c8", .36) + P("M420 60L590 54L594 122L418 128Z", INK) + T(505, 88, 20, "CHEZ", "#ffd23e") + T(505, 112, 20, "MOLDRED", "#ffd23e") + pool(640, 180, 220, 160, "#fff0a0", s.f.bulb ? .1 : .7)
    + SH(480, 380, 60) + P("M474 320H488V378H474Z", "#5a2a4a") + E(481, 318, 60, 15, "#fff") + P("M422 320Q430 356 440 330Q460 362 480 334Q504 362 520 330Q534 354 541 320Z", "#fff", 3) + E(480, 308, 16, 6, "#ffd23e", 2.5) + P("M480 304V276", "none", 8) + F("M480 276q-7 -9 0 -20q7 11 0 20Z", "#ff9a3c", 'class="flame2"'), ""]
};
for (const k in newBG) BG[k] = withMode("s", newBG[k]);
Object.assign(MOOD, { rink: ["#ff7ac0", "#14063a"], fair: ["#ffd070", "#1a0830"], bistro: ["#fff0b0", "#2a0a1c"] });
Object.assign(AIR, { rink: ["dust", "#ffb0f0", 30], fair: ["fly", "#ffe98a", 30], bistro: ["dust", "#fff0c0", 20] });

const swap = (key, test, fn) => { const old = DO[key]; DO[key] = (h, s) => test(h, s) ? fn(h, s) : old(h, s); };
Object.assign(DO, {
  "use rink": async (h, s) => s.f.free ? go("rink", 180) : say(h, "The rink's closed till I'm done saving the future. I made the sign myself."),
  "use fair": async (h, s) => s.f.free ? go("fair", 190) : say(h, "The tunnel says “Fair opens after the big moment.” I don't know what that means. I trust it."),
  "use bistro": async (h, s) => s.f.free ? go("bistro", 190) : say(h, "It says “Coming soon, if somebody has a change of heart.” Weirdly specific."),
  "look kitchen": async h => say(h, "My kitchen. The door swings both ways, and so does the soup."),
  "look cellar": async h => say(h, "The cellar. I hear buzzing, snoring and honking. Sounds like my kind of party."),
  "look museum": async h => say(h, "The Museum of Squishy Humans. I'm worried I'll be asked to join."),
  "look jar": async h => say(h, "A good solid jar. You could keep a sandwich in it. Or weather."),
  "look rink": async h => say(h, "The Skate-O-Rama. My sweat is in those floorboards."),
  "look fair": async h => say(h, "A tunnel to the fair. Who digs a tunnel to a fair? Somebody fun."),
  "look bistro": async h => say(h, "“Chez Moldred.” It smells like butter and personal growth."),
  // ---------- rink
  "look ball": async (h, s) => say(h, "The disco ball. It's seen every wedgie since 1978."),
  "look helmet": async (h, s) => say(h, s.f.helmet ? "Just mittens left. All lefts." : "The lost and found. My old derby helmet's in there! It's deep. Like, soup deep."),
  "take helmet": async (h, s) => { if (s.f.helmet) return say(h, "I don't need eleven left mittens."); set("helmet"); give(h, "helmet"); await say(h, "My old helmet! Watertight. Don't ask how I know."); },
  "look brenda": async (h, s) => say(h, s.f.ballet ? "Brenda Bruiser, prima ballerina. She just did a twirl and I got a little emotional." : "Brenda Bruiser. Undefeated since kindergarten. She bit the trophy to make sure it was scared."),
  "talk brenda": (h, s) => s.f.belt ? say("brenda", "Farewell, Margaret! I must go be a swan!") : s.f.ballet ? choose([
      ["Brenda? What happened to you?", async () => { await say("brenda", "Whatever do you mean? The Bruisers have been ballerinas since great-great-grandmama Bertha."); await say(h, "Right. Of course. Since always."); }],
      ["Can I have that belt?", async () => { await say("brenda", "That gaudy thing? Someone gave it to me for “pirouetting too hard.” Take it. It clashes with my tutu."); set("belt"); give(h, "belt"); await say(h, "I've wanted this for nine years. This feels weird. I'll take it."); }],
      ["Nice moves.", async () => say("brenda", "Merci. My plié can crack a walnut.")]])
    : choose([
      ["I need your championship belt.", async () => { await say("brenda", "Ha! You want the belt, Thunderbun? You gotta outskate me. Nobody ever has."); }],
      ["Race me!", async () => { gag("race"); await say("brenda", "Three, two, done. I won."); await say(h, "I didn't even see you move!"); await say("brenda", "Nobody does."); }],
      ["What makes you so tough?", async () => { await say("brenda", "Family tradition! My great-great-grandma Bertha was the strong lady at the 1885 fair."); await say("brenda", "She actually wanted to be a ballerina. But nobody ever gave her a tutu. Lucky for me!"); await say(h, "Huh. Lucky for you."); }],
      ["Later, Bruiser.", async () => say("brenda", "Watch your ankles, Thunderbun.")]]),
  // ---------- fair
  "look strong": async (h, s) => say(h, "Hit the thing, ring the bell. I once hit a bell and rang the thing."),
  "use strong": async (h, s) => { sfx("thud"); await say(h, "Hyah! It went up to “DAMP NOODLE.” New record!"); },
  "look bertha": async (h, s) => say(h, s.f.ballet ? "She's floating. On those calves! It's like watching a very graceful barn." : "She's bending an iron bar into a little swan. She looks sad about it."),
  "talk bertha": async (h, s) => { if (s.f.ballet) { await say("bertha", "I'm a swan! A SWAN! Out of the way, I'm about to leap!"); return say(h, "Everybody duck!"); }
    await say("bertha", "Step up, step up. See the strong lady lift a cow. Again. Sigh."); await say(h, "You sound bummed."); await say("bertha", "I dream of the BALLET. But there's not a tutu in the territory. Something pink. Something floaty."); await say(h, "I'll ask the future."); },
  "use tutu bertha": async (h, s) => { lose("tutu"); await say("bertha", "Is that... a TUTU? It's see-through! It's squeaky! It's PERFECT!"); sfx("fanfare"); set("ballet"); anim("bertha", "spin"); shake(); await say("bertha", "Tell my great-great-grandchildren: the Bruisers DANCE!"); await cut("rink", "140 years later", async () => { anim("brenda", "spin"); await say("brenda", "And five, six, seven, twirl! Why am I holding this ugly belt?"); }); },
  "use wrap bertha": async () => say("bertha", "Floaty! But it isn't pink. A tutu's got to be pink."), "use jello bertha": async () => say("bertha", "Pink! But it's lunch."),
  "look booth": async (h, s) => say(h, "“Ice! Ice! Baron.” His prices are frozen."),
  "look baron": async (h, s) => say(h, "Baron von Brrr. His mustache has icicles. Or his icicles have a mustache."),
  "talk baron": (h, s) => s.f.cube ? say("baron", "The floor... what IF the floor... brrrr!") : choose([
    ["I need your coldest ice.", async () => { await say("baron", "The Zero Cube is not for sale! I'm the coldest man alive. I have never once shivered."); await say("baron", "Make me shiver, wizard, and it's yours."); }],
    ["Boo!", async () => { await say("baron", "No."); await say(h, "Rats."); }],
    ["Are you ever scared of anything?", async () => { await say("baron", "Ghosts? Wolves? Bah! It would take page after page of pure, dreadful WORRY."); await say(h, "I know a guy who writes that stuff down. In a drawer."); }],
    ["Stay cool.", async () => say("baron", "I have no choice!")]]),
  "use journal baron": async (h, s) => { lose("journal"); await say(h, "Ahem. “Dear journal. What if the floor is only pretending?”"); await say("baron", "Pretending to WHAT?"); await say(h, "“What if I left the stove on? What if I AM the stove?”"); anim("baron", "shiver"); await say("baron", "Brr. Brrrr! BRRRRR! Take the cube! Take it! Just stop READING!"); set("cube"); give(h, "cube"); },
  // ---------- bistro
  "look bulb": async (h, s) => say(h, s.f.bulb ? "It's candlelight now. Very romantic. I'm uncomfortable." : "The Everlasting Bulb. It's exactly what the fridge needs. It's also the only light in the place."),
  "take bulb": async (h, s) => { if (s.f.bulb) return say(h, "Already got it."); await say("moldred", "Hands off my mood lighting! Get me five stars from Madame Beige and I'll give you the bulb, the lamp and a hug."); await say(h, "Just the bulb is fine."); },
  "look critic": async (h, s) => say(h, "Madame Beige, food critic. She once gave water two stars."),
  "talk critic": (h, s) => choose([
    ["What would you like to eat?", async () => { await say("critic", s.f.soupOk ? "The soup was adequate. Now a pickle. One that has made MISTAKES." : "Surprise me. Something hot, in a vessel I have never seen. I'm so tired of bowls."); }],
    ...(s.f.fixed && !s.f.review ? [["Would you write a rave review for a ham?", async () => { await say("critic", "A ham? With feelings? At last, a dish as dramatic as I am."); set("review"); give(h, "review"); await say("critic", "“I felt a feeling. Five stars.” Don't let it go to his head. He may not have one."); }]] : []),
    ["Are you enjoying yourself?", async () => { await say("critic", "I don't do that at work. Or at home."); }],
    ["Enjoy your evening.", async () => say("critic", "We shall see.")]]),
  "use helmsoup critic": async (h, s) => { lose("helmsoup"); set("soupOk"); await say(h, "Soup of the day, madame. The day was a Tuesday."); await say("critic", "Served in a HELMET? Dinner that protects itself! Slurp. Hm. Four stars."); await say("critic", "It lacks a pickle. Not a good pickle. I want one with a troubled past."); await say(h, "Dewey mentioned a barrel labeled “OOPS.”"); },
  "use pickle critic": async (h, s) => { if (!s.f.soupOk) return say("critic", "A pickle before the soup? What am I, a raccoon?"); lose("pickle"); await say("critic", "Crunch. It's sour. It's... singing? I can see my grandmother. FIVE STARS!"); sfx("fanfare"); set("stars"); await say("moldred", "FIVE STARS! I'm going to cry. It's mostly brine. Here, tall blur, the bulb is yours!"); set("bulb"); give(h, "bulb"); await say(h, "It's warm. It feels like it knows things."); },
  "use soup critic": async () => say("critic", "Not in my LAP, thank you."),
  "look wrap": async (h, s) => say(h, "The chancellor, unrolled. It's kind of peaceful. And kind of a hazard."),
  "take wrap": async (h, s) => { set("wrap"); give(h, "wrap"); await say(h, "It clung to me. I've never been hugged this long."); },
  "use helmet soup": async (h, s) => { lose("helmet"); sfx("splash"); set("helmsoup"); give(h, "helmsoup"); await say(h, "One helmet of Tuesday's soup. Safety first, flavor eventually."); },
  "use bucket soup": async (h, s) => say(h, "That's a floor bucket. Even I have limits."),
  "use key desk": async (h, s) => { lose("key"); set("journal"); give(h, "journal"); sfx("pick"); await say(h, "Drawer of worries, unlocked! Here's his Worry Journal. Oh, honey. There are nine volumes."); },
  "take barrels": async (h, s) => { if (!s.f.soupOk) return say(h, "The OOPS barrel is growling. I'd need a real good reason."); if (s.f.pickle) return say(h, "One oops is enough."); set("pickle"); give(h, "pickle"); await say(h, "Got one! It's humming a song. I know this song."); },
  // ---------- fixing the fridge
  "use belt fridge": (h, s) => part(h, "belt", "One belt, snapped on. The fridge just flexed."),
  "use cube fridge": (h, s) => part(h, "cube", "In you go, frosty. I can see my breath. In May."),
  "use bulb fridge": (h, s) => part(h, "bulb", "Screwed in. It lit up and winked at me."),
  // ---------- chapter 5: the sandwich
  "look upper": async (h, s) => say(h, "A slice of bread with a monocle. He's looking down at me, and he's shorter than me."),
  "talk upper": async (h, s) => { await say("upper", "I am the Upper Crust. I do not mingle with... fillings."); await say(h, "But you're part of a sandwich."); await say("upper", "I answer only to ROYALTY. Bring me a crown, and perhaps I shall consider lunch."); },
  "use crown upper": async (h, s) => { lose("crown"); await say("upper", "At LAST. Proper headwear. Very well, peasant, you may carry me."); set("top"); give(h, "top"); await say(h, "I'm carrying royalty. It's getting crumbs on me."); },
  "look ham": async (h, s) => say(h, "Dewey's ham. He's holding a lettuce leaf like it's a skull."),
  "talk ham": async (h, s) => { await say("ham", "To be, or not to be... EATEN! Eleven months I waited in that drawer! Did anyone clap? NO!"); await say(h, "You want applause?"); await say("ham", "I want a REVIEW! A rave! In WRITING! Then, and only then, shall I join the cast!"); },
  "use review ham": async (h, s) => { lose("review"); await say("ham", "“I felt a feeling. Five stars.” They LOVE me! They really love me! To the stage!"); set("ham"); give(h, "ham"); await say(h, "He's in my apron. He's taking bows in there."); },
  "look heel": async (h, s) => say(h, "The bottom slice. He's crusty all the way through. Somebody was mean to him once."),
  "talk heel": h => butterUp(h),
  "take heel": async (h, s) => { await say("heel", "Try it, bathrobe."); await say(h, "He's stuck down hard. I'd have to butter him up."); },
  "take ham": async () => say("ham", "Unhand me! I have not had my moment!"), "take upper": async () => say("upper", "One does not simply GRAB the Upper Crust.")
});
// Older actions that change once the story moves on.
swap("take table", (h, s) => s.f.free, async (h, s) => { if (s.f.jello) return say(h, "I'm leaving the cheese ball. It has Uncle Ray's eyes."); set("jello"); give(h, "jello"); await say(h, "Pink Jell-O. It dyed my hand already. This stuff's permanent."); });
swap("use desk", (h, s) => s.f.free && !s.f.journal, async (h, s) => say(h, "Gus's worry drawer. It's locked. Gus carries the key, because of course he does."));
swap("look barrels", (h, s) => s.f.soupOk && !s.f.pickle, async (h, s) => say(h, "The OOPS barrel is glowing. If you want a pickle with a past, that's where it lives."));
swap("talk moldred", () => room() === "bistro", (h, s) => choose([
  ["How's the restaurant business?", async () => { await say("moldred", s.f.stars ? "FIVE STARS! I cater weddings now. I AM the catering!" : "One customer. She's beige. She hates everything. I've never been so happy."); }],
  ...(s.f.fixed && !s.f.crown ? [["Can I borrow your crown?", async () => { await say("moldred", "My crown? Take it! A chef wears a HAT. It's a much more serious job."); set("crown"); give(h, "crown"); await say(h, "Thanks. I'll try not to conquer anything."); }]] : []),
  ["I need that light bulb.", async () => { await say("moldred", s.f.bulb ? "You already have it! I'm cooking by candle. It's very French." : "And I need five stars from Madame Beige. Feed her something unforgettable and we'll talk."); }],
  ["Smells great in here.", async () => say("moldred", "That's me! Thank you!")]]));
swap("look moldred", () => room() === "bistro", async (h, s) => say(h, "He seems happy. He's wearing an apron over his dish. I think that's a hat on a hat."));
swap("talk guard", (h, s) => s.f.free, (h, s) => choose([
  ["You look rested.", async () => { await say("guard", "I slept through the end of an empire. Ten out of ten. Would nap again."); }],
  ...(s.f.fixed && !s.f.toothpick ? [["Do you have a really big toothpick?", async () => { await say("guard", "My old pitchfork! I only use it for olives now. Take it, friend."); set("toothpick"); give(h, "toothpick"); await say(h, "He called me friend. I'm okay. I just need a minute."); }]] : []),
  ["What's good here?", async () => say("guard", "Not the crouton salad. I know those guys.")]]));
swap("look guard", (h, s) => s.f.free, async (h, s) => say(h, "The guard's a waiter now. He's got a tiny bow tie and a real sense of purpose."));
swap("look exit", (h, s) => s.f.free, async (h, s) => say(h, "The throne room door. No guard. No guards anywhere. I kind of miss being told no."));
swap("look table", (h, s) => s.f.free, async (h, s) => say(h, s.f.jello ? "There's a pink stain where the Jell-O was. There always will be." : "The Jell-O with the hot dog in it. It's the pinkest thing I've ever seen. It'd dye a brick."));
swap("talk prof", (h, s) => s.f.free, (h, s) => choose([
  ["What do we need?", async () => { if (s.f.fixed) { await say("prof", "Dewey's sandwich has come apart across time! One layer in each century, all eating history!"); await say("prof", "Get all three layers to Dewey, pin them together, and for heaven's sake have him EAT HIS LUNCH."); return; }
    await say("prof", "Three parts! A BELT, something impossibly COLD, and a light BULB that never goes out."); await say("prof", "Brenda at the rink has a belt. The 1885 fair has an ice baron. And Moldred's bistro has quite a lamp."); }],
  ["Give me a hint, Professor.", () => hint()],
  ["Is this your fault?", async () => { await say("prof", "Science is nobody's fault. That's what makes it science."); }],
  ["Never mind.", async () => say("prof", "Mind! Mind a LOT!")]]));

async function part(h, i, text) {
  if (h !== "mags") return false; // the engine offers to send it instead
  lose(i); sfx("coin"); set(i + "In"); await say(h, text);
  if (S.f.beltIn && S.f.cubeIn && S.f.bulbIn) { sfx("zap"); shake(); await say("prof", "It's humming! It's ALIVE! Well, it was already alive. It's in a better MOOD!"); set("fixed"); }
}
async function butterUp(h) {
  await say("heel", "Beat it, bathrobe. I'm the Heel. Nobody ever picks the heel."); if (!S.f.top || !S.f.ham) await say(h, "He's tough. Maybe I can butter him up.");
  const rounds = [
    ["They throw me to the DUCKS. What good's a heel?", [["“Ducks have great taste.”", "Ducks eat GRAVEL, pal."], ["“You're the foundation of every loaf.”", 1], ["“You're only a little bit stale.”", "Oh, a LITTLE bit. Great. Thanks."]]],
    ["Hmph. My crust is too thick. Everybody says so.", [["“I've seen thicker.”", "Where? On a ROOF?"], ["“Have you tried moisturizer?”", "I'm BREAD."], ["“That's not thick. That's firm and dependable.”", 1]]],
    ["...Go on. But I'm the last one in the bag. Always.", [["“They save the best for last.”", 1], ["“Somebody has to be.”", "Wow. You're bad at this."], ["“At least you've got the bag to yourself.”", "It's a lonely bag."]]]];
  for (const [q, opts] of rounds) { await say("heel", q); let ok = false; await choose(opts.map(([t, a]) => [t, async () => { if (a === 1) { ok = true; sfx("pick"); } else { sfx("ouch"); await say("heel", a); } }])); if (!ok) return say(h, "I'll work on my compliments and come back."); }
  await say("heel", "Sniff. You mean that? Aw, nuts. I've got something in my eye. It's a poppy seed."); await say("heel", "All right, kid. Let's make lunch."); set("heel"); give(h, "heel");
}
Object.assign(COMBO, {
  "jello+wrap": async (h, s) => { lose("jello"); lose("wrap"); sfx("splash"); set("tutu"); give(h, "tutu"); await say(h, "Crinkle, squish, voilà. One pink tutu. I should open a shop."); },
  "ham+top": async (h, s) => { lose("ham"); lose("top"); set("half"); give(h, "half"); await say(h, "They're arguing about billing, but they're together."); },
  "half+heel": async (h, s) => { lose("half"); lose("heel"); set("stack"); give(h, "stack"); await say(h, "All three layers! It's wobbling. It needs a toothpick. A REALLY big one."); },
  "stack+toothpick": async (h, s) => { lose("stack"); lose("toothpick"); sfx("fanfare"); set("sandwich"); give(h, "sandwich"); await say(h, "The sandwich is whole again. It's humming. It's hungry. Or I am."); },
  "ham+heel": async (h, s) => say(h, "Top first, then ham, then the heel. There's an order to these things. It's called lunch."),
  "heel+top": async (h, s) => say(h, "That's just bread with more bread. It needs the ham in the middle.")
});
// Using an item on the hero who holds it.
const SELF = {
  sandwich: async h => { if (h !== "dewey") return say(h, "It's got Dewey's name on it. Literally. In mustard. He has to be the one.");
    await say(h, "I packed you eleven months ago. I forgot you. That's on me, buddy."); await say(h, "But I'm here now. And I'm HUNGRY."); await pull("CHOMP!", 16); lose("sandwich"); await epilogue(h); },
  coffee: async h => say(h, "Sip. My hair just stood up. My OTHER hair, too."), pickle: async h => say(h, "No. It's looking at me."), helmsoup: async h => say(h, "I'm hungry, but I'm not Tuesday hungry."), flake: async h => say(h, "I'm not eating a head of state."), johns: async h => say(h, "They don't fit. I'm not saying how I know.")
};
async function epilogue(h) {
  sfx("fanfare"); shake(); await say(h, "Burp. 'Scuse me. That was the best sandwich in the history of history.");
  await cut("throne", "2285, a lovely afternoon", async () => { await say("gus", "Time's not wobbling! The fridge says “everyone fits.” I'm going HOME!"); }, ["gus"]);
  await cut("parlor", "1885, tea time", async () => { await say("colonel", "Farewell, wizard! I shall name a rule after you!"); await say("dewey", "Make it about lunch."); }, ["dewey"]);
  await cut("lobby", "Today, at last", async () => { await say("prof", "You did it! The past is tidy, the present is present, and the future has a bistro!"); await say("mags", "And we all learned to label our food."); await say("gus", "I wasn't scared once. I was scared a hundred and forty times. But not once."); await say("dewey", "Hey Professor, can I put my leftover pickle in here?"); await say("prof", "NO!"); await say("mags", "NO!"); await say("gus", "NO!"); }, ["mags", "dewey", "gus"]);
  set("won"); ending();
}

// ---------- chapters
const chapterNow = s => s.f.fixed ? 5 : s.f.free ? 4 : s.f.cling ? 3 : s.f.cactus && s.f.asleep ? 2 : 1;
const CHAPTER = { 1: "A Cold Day in the Fridge", 2: "Entry Number Fourteen", 3: "The Big Cling", 4: "Stranded in Time", 5: "The Last Lunch" };
const SCENE = {
  2: async () => { await cut("throne", "Meanwhile, on the throne", async () => { await say("moldred", "My fog, gone. My guard, snoring. Clingwrap, do I look... stale?"); await say("cling", "Never, sire. You look preserved."); await say("moldred", "I wasn't always a tyrant, you know. Once I was a casserole with a DREAM."); await say("moldred", "The Snoring Moose Potluck. Entry 14. She walked right past me, Clingwrap. RIGHT PAST ME."); await say("cling", "How sad. Do go on ruling, sire. I'd hate to have to... take over."); }); },
  4: async () => { await cut("lobby", "Everyone, come home!", async () => { await say("prof", "Triumph! Moldred is a chef, Clingwrap is a rug! Everybody into the fridge, and we'll have you home by supper!"); sfx("zap"); shake(); await say("gus", "It worked! I can see the lobby! I can smell the carpet!"); sfx("thud"); shake(); await say("prof", "Oh dear. Something INSIDE the fridge just growled."); await say("mags", "Fridges don't growl."); await say("dewey", "Mine used to. I'd forget a lunch in there and it'd get kind of... opinionated."); sfx("thud"); shake(); }, ["mags", "dewey", "gus"]);
    if (!S.f.key) { S.f.key = true; S.inv.gus.push("key"); } S.hero = "mags"; draw(); await say("prof", "It threw you all back! And it has blown three parts: the belt, the cold, and the light bulb!"); await say("prof", "Without them, Dewey stays in 1885, Gus stays in 2285, and whatever is in there gets OUT."); await say("mags", "Then we find three parts. How hard can it be? Don't answer that."); },
  5: async () => { await cut("lobby", "The fridge door opens", async () => { await say("mags", "All right! Bring 'em home, Professor!"); sfx("thud"); shake(); await say("ham", "WHO dares wake the lunch that TIME FORGOT?"); await say("dewey", "Oh hey! My sandwich!"); await say("prof", "It has been marinating in raw TIME for eleven months! It's going to eat HISTORY!"); await say("ham", "We are the Club Sandwich! One layer for every century! And we are HUNGRY!"); }, ["mags", "dewey", "gus"]);
    await cut("throne", "The top slice lands in 2285", async () => { await say("upper", "Ugh. The future. It's so... whole wheat."); }); await cut("parlor", "The bottom slice lands in 1885", async () => { await say("heel", "Nobody move. I'm crusty and I've got nothing to lose."); });
    S.hero = "mags"; draw(); await say("prof", "Only one thing can stop a forgotten lunch. Someone has to put it back together... and EAT it."); await say("mags", "Dewey! It's time to finish your lunch!"); }
};
STEP.pop();
STEP.push(
  { ok: s => s.f.free, by: "gus", room: "throne", act: "use cling", hint: "Clingwrap has a red tab on his back. Gus, PULL IT!" },
  { ok: s => s.f.wrap, by: "gus", room: "throne", act: "take wrap", hint: "The belt: Brenda would be nicer if her great-great-grandma had become a ballerina. A tutu starts with something floaty, like the cling wrap in the throne room." },
  { ok: s => s.f.jello, by: "mags", room: "yardNow", act: "take table", hint: "A tutu has to be pink. The Jell-O on the potluck table will dye anything." },
  { ok: s => s.f.tutu, by: "dewey", room: "cellar", item: "wrap", with: "jello", hint: "Use the pink Jell-O on the cling wrap to make a tutu." },
  { ok: s => s.f.ballet, by: "dewey", room: "fair", item: "tutu", act: "use bertha", hint: "Give the tutu to Bertha, the strong lady at the 1885 fair. Go through the cellar." },
  { ok: s => s.f.belt, by: "mags", room: "rink", act: "talk brenda", pick: /belt/, hint: "Brenda's family dances now. Ask her for the belt at the rink, through the kitchen." },
  { ok: s => s.f.beltIn, by: "mags", room: "lobby", item: "belt", act: "use fridge", hint: "Mags should fit the belt to the Chrono-Fridge in the lobby." },
  { ok: s => s.f.journal, by: "mags", room: "lobby", item: "key", act: "use desk", hint: "The cold: the ice baron needs a good scare. Gus's locked worry drawer is in the front desk, and Gus has the key." },
  { ok: s => s.f.cube, by: "dewey", room: "fair", item: "journal", act: "use baron", hint: "Read Gus's Worry Journal to the ice baron at the 1885 fair." },
  { ok: s => s.f.cubeIn, by: "mags", room: "lobby", item: "cube", act: "use fridge", hint: "Put the coldest ice cube into the Chrono-Fridge in the lobby." },
  { ok: s => s.f.helmet, by: "mags", room: "rink", act: "take helmet", hint: "The bulb: the bistro critic is tired of bowls. There's a helmet in the rink's lost and found." },
  { ok: s => s.f.helmsoup, by: "mags", room: "kitchen", item: "helmet", act: "use soup", hint: "Fill the helmet with soup in the kitchen." },
  { ok: s => s.f.soupOk, by: "gus", room: "bistro", item: "helmsoup", act: "use critic", hint: "Serve the helmet of soup to the critic in the bistro. Go through the museum." },
  { ok: s => s.f.pickle, by: "dewey", room: "cellar", act: "take barrels", hint: "The critic wants a pickle with a past. Try the OOPS barrel in the 1885 cellar." },
  { ok: s => s.f.bulb, by: "gus", room: "bistro", item: "pickle", act: "use critic", hint: "Give the OOPS pickle to the critic." },
  { ok: s => s.f.fixed, by: "mags", room: "lobby", item: "bulb", act: "use fridge", hint: "Screw the everlasting bulb into the Chrono-Fridge in the lobby." },
  { ok: s => s.f.crown, by: "gus", room: "bistro", act: "talk moldred", pick: /crown/, hint: "The Upper Crust only respects royalty. Moldred might lend you his crown." },
  { ok: s => s.f.top, by: "gus", room: "throne", item: "crown", act: "use upper", hint: "Give the crown to the Upper Crust in the throne room." },
  { ok: s => s.f.review, by: "gus", room: "bistro", act: "talk critic", pick: /rave/, hint: "Hamlet wants a rave review. You know a critic." },
  { ok: s => s.f.ham, by: "mags", room: "lobby", item: "review", act: "use ham", hint: "Hand the review to Hamlet in the lobby." },
  { ok: s => s.f.heel, by: "dewey", room: "parlor", act: "talk heel", pick: /foundation|dependable|best for last/, hint: "Butter up the Heel in the parlor. He wants real compliments: he's a foundation, he's dependable, he's the best for last." },
  { ok: s => s.f.toothpick, by: "gus", room: "bistro", act: "talk guard", pick: /toothpick/, hint: "The sandwich needs a giant toothpick. The crouton waiter used to carry a pitchfork." },
  { ok: s => s.f.half, by: "dewey", room: "parlor", item: "top", with: "ham", hint: "Dewey needs all the layers. Start by using the top slice on the ham." },
  { ok: s => s.f.stack, by: "dewey", room: "parlor", item: "half", with: "heel", hint: "Add the bottom slice to the half sandwich." },
  { ok: s => s.f.sandwich, by: "dewey", room: "parlor", item: "stack", with: "toothpick", hint: "Pin the wobbly sandwich together with the giant toothpick." },
  { ok: s => s.f.won, by: "dewey", room: "parlor", item: "sandwich", self: 1, hint: "Dewey, eat your lunch! Drop the sandwich on Dewey's own picture." }
);
Object.assign(GAGS, { race: "Lost the shortest race ever" });
const GOAL = {
  1: [["Dry out Moldred's fog", s => s.f.cactus], ["Get past the Crouton Guard", s => s.f.asleep]],
  2: [["Win Moldred his ribbon", s => s.f.ribbon], ["Settle his grudge", s => s.f.cling]],
  3: [["Mark the end of the roll", s => s.f.tab], ["Unroll Chancellor Clingwrap", s => s.f.free]],
  4: [["Fit a belt to the fridge", s => s.f.beltIn], ["Find the coldest thing in history", s => s.f.cubeIn], ["Get the everlasting bulb", s => s.f.bulbIn]],
  5: [["Win over the Upper Crust", s => s.f.top], ["Get Hamlet a rave review", s => s.f.ham], ["Butter up the Heel", s => s.f.heel], ["Finish your lunch", s => s.f.won]]
};
