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

// ---------- places rearranged so they join up left to right
{
  const S1 = (r, id) => ROOM[r].spots.find(p => p.id === id), edge = (r, id, right, name) => Object.assign(S1(r, id), { o: 0, x: right ? 1200 : 80, y: 426, z: 1, box: right ? [1190, 60, 90, 330] : [0, 60, 90, 330], name, edge: 1 });
  const shift = (r, m) => { for (const id in m) for (const p of ROOM[r].spots) if (p.id === id) p.o = m[id]; };
  edge("yardNow", "door", 1, "lodge door"); edge("lobby", "yard", 0, "yard door"); edge("lobby", "kitchen", 1, "kitchen door"); edge("kitchen", "back", 0, "lobby door"); edge("kitchen", "rink", 1, "Skate-O-Rama door"); edge("rink", "back", 0, "kitchen door");
  edge("yardOld", "door", 1, "lodge door"); edge("parlor", "yard", 0, "yard door"); edge("parlor", "cellar", 1, "cellar door"); edge("cellar", "back", 0, "parlor door"); edge("cellar", "fair", 1, "tunnel to the fair"); edge("fair", "back", 0, "tunnel home");
  edge("throne", "exit", 1, "pantry door"); edge("pantry", "exit", 0, "throne room door"); edge("pantry", "museum", 1, "museum door"); edge("museum", "back", 0, "pantry door"); edge("museum", "bistro", 1, "bistro door"); edge("bistro", "back", 0, "museum door");
  shift("yardNow", { linda: -60, patch: -10, judge: 60, table: 60 }); shift("yardOld", { johns: -60, line: -60, patch: 0, well: 60, bucket: 60, linda: 60, kevin: 0 });
  shift("lobby", { fridge: 196, vending: 190 }); shift("parlor", { fridge: 230 }); shift("pantry", { fridge: 230 });
  shift("throne", { humid: -90, cactus: -90, moldred: 50, cling: -160, flakeF: -120, wrap: -160, upper: -160 });
  const clock = r => ROOM[r].spots.push({ id: "clock", name: "grandfather clock", x: 130, y: 396, box: [92, 96, 76, 276], v: "look" }); clock("lobby"); clock("parlor");
}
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
const LIVES = { yardNow: [["squirrel", 2]], lobby: [["mouse", 1]], kitchen: [["mouse", 2]], rink: [["skater", 4]], yardOld: [["chicken", 4]], parlor: [["mouse", 1]], cellar: [["mouse", 2]], fair: [["folk", 4], ["chicken", 2]], throne: [["blob", 3]], pantry: [["crumb", 2]], museum: [["crumb", 3]], bistro: [["crumb", 3]] };
const CHAT = { chicken: ["Bawk!", "Buh-GAWK?", "Bok."], mouse: ["Squeak!", "Eep!"], crumb: ["Toasty!", "Crunch!", "Hi, human!"], blob: ["Blorp.", "Moist!"], squirrel: ["Chitter!", "MY nut!"], folk: ["Howdy!", "Fine evenin'!", "Seen the ice man?"], skater: ["Wheee!", "On your left!", "Coming through!"] };

// ---------- named movements for characters

// ---------- what objects do when you touch them. `add` drops temporary art into the object.

// ---------- how a line is felt, read from its words
const VILLAIN = { moldred: 1, cling: 1, heel: 1, ham: 1, guard: 1, baron: 1 };
function feel(who, t) {
  if (/\b(sorry|alas|sigh|sad|lonely|miss (you|him|her|it|them)|poor|cry|tears?|forgot|forgotten|afraid not|unfortunately)\b/i.test(t)) return "sad";
  if (/[?]!|![?]|\b(aa+h*|eek|yikes|gasp|help|oh no|what\?|run|careful|emergency|disaster|panic|terrible|worried|nervous|scared)\b/i.test(t)) return "shock";
  if (/\b(halt|silence|never|fools?|how dare|out!|stop|nobody shall|traitor|rule \d+|hate|ruined|crush|doom)\b/i.test(t) || (VILLAIN[who] && /!/.test(t))) return "angry";
  if (/\b(ha|haha|hooray|yes|great|love|perfect|beautiful|won|win|wonderful|delicious|thank|thanks|nice|good|best|magnificent|glorious)\b/i.test(t) || /!$/.test(t)) return "happy";
  return /[?]$|\b(hm+|apparently|technically|suppose|weird|weirdly|somehow|sure|probably|maybe)\b/i.test(t) ? "sly" : "";
}
