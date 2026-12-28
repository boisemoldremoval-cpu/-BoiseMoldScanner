// The hands-on puzzles, the founder's safe and its clues, the little comedy scenes, and the quest map.
// Adds to the tables in story.js and chapters.js. Every puzzle can be left, comes with help, and cannot be lost.
"use strict";
ITEM.form = ["entry form", "Official Entry 14. Under “serves,” somebody wrote “them right.”"];
ICON.form = `<path d="M14 6h36v52H14z" fill="#fffdf0" stroke="#1d1030" stroke-width="3"/><path d="M21 18h22M21 27h22M21 36h15" stroke="#7a5af0" stroke-width="3"/><circle cx="42" cy="47" r="6" fill="#d8274a"/>`;
const GOOSE_PIC = `<path d="M18 52c-9-9 0-22 13-19 3-6 1-13 2-18 1-9 15-9 15 1l9 4-10 3c-2 7 3 21-3 28-6 6-20 6-26 1z" fill="#fff" stroke="#1d1030" stroke-width="3" stroke-linejoin="round"/><path d="M48 16l10 4-11 3z" fill="#ff9a2e" stroke="#1d1030" stroke-width="2"/><circle cx="41" cy="16" r="2.4" fill="#1d1030"/><path d="M20 42c6 5 14 4 17-3" fill="none" stroke="#b9b2d8" stroke-width="3"/>`;
const TACHE_PIC = `<path d="M32 30c-5-9-16-8-19-1-2 5-6 6-10 4 3 11 22 13 29 3 7 10 26 8 29-3-4 2-8 1-10-4-3-7-14-8-19 1z" fill="#f4f0ff" stroke="#1d1030" stroke-width="3" stroke-linejoin="round"/>`;
const DIALS = [["goose", GOOSE_PIC], ["pickle", 0], ["mustache", TACHE_PIC], ["bell", 0], ["pants", 0, "johns"], ["moose", 0, "linda"]], dialPic = d => d[1] || ICON[d[2] || d[0]];

// ---------- the puzzle sheet
function puzzle(o) { // resolves true when solved, false if the player steps back
  if (fast) { for (const l of o.lines || []) log.push(l); return Promise.resolve(true); }
  return new Promise(done => {
    const s = $("puz"); s.innerHTML = `<div class="pbox" role="dialog" aria-label="${o.title}"><h2>${o.title}</h2><p class="ptext" aria-live="polite">${o.text}</p><div class="pbody"></div><div class="pfoot"><button class="big alt" data-p="help">Help me</button><button class="big alt" data-p="back">Step back</button></div></div>`;
    s.hidden = false; const body = s.querySelector(".pbody"), text = s.querySelector(".ptext"); let over = false, off = () => {};
    const end = ok => { if (over) return; over = true; off(); if (ok) { s.firstChild.classList.add("won"); sfx("combine"); burst(headOf(heroA[S.hero]), "#ffe45e", 40, 1.5); } setTimeout(() => { s.hidden = true; s.innerHTML = ""; done(ok); }, ok ? 900 : 0); };
    const api = { win: () => end(true), over: () => over, note: (t, who) => { text.textContent = t; if (who) tell(who, t); } }, made = o.make(body, api); off = made.off || off;
    s.querySelector('[data-p="help"]').onclick = () => { if (!over) made.help(); }; s.querySelector('[data-p="back"]').onclick = () => { hush(); end(false); };
    if (o.who) tell(o.who, o.text); s.querySelector(".pbody button")?.focus({ preventScroll: true });
  });
}
const Q = { // everything said while a puzzle is open, so it can all be recorded
  wires: ["otto", "Turn the wires until the lightning reaches the jar. And try not to sneeze!"],
  safe: ["mags", "A picture lock. All right, Colonel. What did you love?"], safeNo: ["mags", "Nope. It blew a raspberry at me."],
  beeps: ["docent", "SECURITY CHECK. REPEAT AFTER ME."], beepNo: ["docent", "INCORRECT. THAT WAS THE CODE FOR SOUP. LISTEN AGAIN."], beepOk: ["docent", "ACCEPTABLE. NOW A LONGER ONE."],
  dunk: ["dewey", "They're slippery. I'll grab when one swims under my hand."], dunkNo: ["dewey", "Got a handful of nope."], dunkOk: ["dewey", "Gotcha! ...It wriggled out. Again!"],
  seats: ["ham", "We refuse to be stacked until EVERYONE likes their seat!"],
  wiresBack: ["otto", "Take your time! The lightning isn't going anywhere. Probably."], beepBack: ["docent", "RETURN WHEN YOUR EARS ARE CHARGED."], dunkBack: ["dewey", "I'll let them settle down. They looked at me funny."], safeBack: ["mags", "I'll be back, tin can."], seatBack: ["dewey", "I'll come back when they've had a snack. Wait. They ARE a snack."]
};
const quips = (...k) => k.map(q => Q[q].join(": "));

const wires = () => puzzle({ title: "Lightning plumbing", who: Q.wires[0], text: Q.wires[1], lines: quips("wires"), make(body, api) {
  const COLS = 4, KIND = "SCCSCCSCSCSC", GOOD = { 0: 1, 1: 2, 5: 0, 6: 1, 7: 2, 11: 0 }, rot = [...KIND].map((k, i) => { let r; do r = Math.floor(Math.random() * 4); while (i in GOOD && (k === "S" ? r % 2 === GOOD[i] % 2 : r === GOOD[i])); return r; }), turn = rot.slice();
  body.innerHTML = `<div class="wires"><i class="spark">⚡</i><div class="grid">${[...KIND].map((k, i) => `<button aria-label="wire ${i + 1}"><svg viewBox="0 0 60 60"><path d="${k === "S" ? "M30 0V60" : "M30 0V30H60"}"/></svg></button>`).join("")}</div><i class="jar"><svg viewBox="0 0 64 64">${ICON.jar}</svg></i></div>`;
  const b = [...body.querySelectorAll(".grid button")], ends = i => (KIND[i] === "S" ? [0, 2] : [0, 1]).map(e => (e + rot[i]) % 4);
  const flow = () => { const lit = new Set(); let i = 0, from = 3, won = false; while (true) { const e = ends(i); if (!e.includes(from) || lit.has(i)) break; lit.add(i); const to = e[0] === from ? e[1] : e[0]; if (i === 11 && to === 1) { won = true; break; } const c = i % COLS, r = Math.floor(i / COLS); if ((to === 0 && !r) || (to === 1 && c === 3) || (to === 2 && r === 2) || (to === 3 && !c)) break; i += [-COLS, 1, COLS, -1][to]; from = (to + 2) % 4; }
    b.forEach((e, n) => { e.classList.toggle("lit", lit.has(n)); e.firstChild.style.transform = `rotate(${turn[n] * 90}deg)`; }); if (won) { body.firstChild.classList.add("done"); sound("zap", 1); api.win(); } };
  const spin = n => { if (api.over()) return; rot[n] = (rot[n] + 1) % 4; turn[n]++; sound("switch", .8, .9 + Math.random() * .3); flow(); }; b.forEach((e, n) => e.onclick = () => spin(n)); flow();
  return { help() { const n = Object.keys(GOOD).map(Number).find(n => KIND[n] === "S" ? rot[n] % 2 !== GOOD[n] % 2 : rot[n] !== GOOD[n]); if (n === undefined) return; const g = GOOD[n]; while (KIND[n] === "S" ? rot[n] % 2 !== g % 2 : rot[n] !== g) { rot[n] = (rot[n] + 1) % 4; turn[n]++; } flow(); } }; } });

const safeClues = s => [s.f.clue1 ? "goose" : "?", s.f.clue1 ? "mustache" : "?", s.f.clue3 ? "pants" : "?"];
const safe = () => puzzle({ title: "The founder's safe", who: Q.safe[0], text: Q.safe[1], lines: quips("safe", "safeNo"), make(body, api) {
  const at = [1, 3, 5], want = [0, 2, 4]; body.innerHTML = `<div class="dials">${at.map((_, i) => `<div><button data-d="${i}" data-m="1" aria-label="dial ${i + 1} up">▲</button><svg viewBox="0 0 64 64"></svg><b></b><button data-d="${i}" data-m="5" aria-label="dial ${i + 1} down">▼</button></div>`).join("")}</div><p class="clues">Clues so far: ${safeClues(S).join(", ")}</p><button class="big" data-try>Pull the handle</button>`;
  const D_ = [...body.querySelectorAll(".dials > div")], show_ = () => D_.forEach((d, i) => { d.children[1].innerHTML = dialPic(DIALS[at[i]]); d.children[2].textContent = DIALS[at[i]][0]; }); show_(); let fixed = 0;
  body.onclick = e => { const b = e.target.closest("button"); if (!b || api.over()) return; if (b.dataset.d) { at[b.dataset.d] = (at[b.dataset.d] + +b.dataset.m) % 6; sound("switch", .8); show_(); return; } if (at.every((v, i) => v === want[i])) { sound("chain", 1); api.win(); } else { sfx("no"); api.note(Q.safeNo[1], Q.safeNo[0]); body.firstChild.animate([{ transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "none" }], 220); } };
  return { help() { const c = safeClues(S), n = c.findIndex((q, i) => q !== "?" && at[i] !== want[i]); if (n >= 0) { at[n] = want[n]; show_(); sound("switch", 1); } else api.note(c.includes("?") ? (S.f.clue1 ? "Two loves down. Somebody in 2285 may know the Colonel's last words." : "Dewey could ask the Colonel himself, in 1885.") : "Those are the three. Pull the handle!"); } }; } });

const beeps = () => puzzle({ title: "Robot security", who: Q.beeps[0], text: Q.beeps[1], lines: quips("beeps", "beepNo", "beepOk"), make(body, api) {
  const NOTE = [330, 440, 554, 659], NAME = ["BOOP", "BEEP", "BLIP", "BING"], seq = []; let i = 0, playing_ = true, off = false, ease_ = 0; body.innerHTML = `<div class="pads">${NAME.map((n, k) => `<button class="pad p${k}">${n}</button>`).join("")}</div><p class="clues"></p>`; const p = [...body.querySelectorAll(".pad")], info = body.querySelector(".clues");
  const lit = async (k, ms) => { p[k].classList.add("lit"); tone(NOTE[k], 0, .28, "triangle", .16); await new Promise(r => setTimeout(r, ms)); p[k].classList.remove("lit"); };
  const play = async wait_ => { playing_ = true; info.textContent = "Listen..."; await new Promise(r => setTimeout(r, wait_)); for (const k of seq) { if (off || api.over()) return; await lit(k, 420); await new Promise(r => setTimeout(r, 150)); } i = 0; playing_ = false; info.textContent = `Your turn: ${seq.length} beeps`; };
  const more = n => { while (seq.length < n) { const k = Math.floor(Math.random() * 4); if (k !== seq.at(-1)) seq.push(k); } }; more(3); play(2300);
  p.forEach((b, k) => b.onclick = () => { if (playing_ || api.over()) return; lit(k, 200); if (k !== seq[i]) { sfx("no"); api.note(Q.beepNo[1], Q.beepNo[0]); play(2600); return; } if (++i < seq.length) return; if (seq.length >= 5 - ease_) return api.win(); more(seq.length + 1); api.note(Q.beepOk[1], Q.beepOk[0]); play(1900); });
  body.dataset.seq = ""; beeps.seq = seq; beeps.ready = () => !playing_; return { off: () => { off = true; }, help() { ease_ = 1; if (!playing_) play(200); api.note("Slower this time, and fewer beeps."); } }; } });

const dunk = () => puzzle({ title: "Bobbing for oops", who: Q.dunk[0], text: Q.dunk[1], lines: quips("dunk", "dunkNo", "dunkOk"), make(body, api) {
  body.innerHTML = `<div class="barrel"><svg class="swim" viewBox="0 0 64 64">${ICON.pickle}</svg><i class="ring"></i></div><div class="tally">○ ○ ○</div><button class="big" data-grab>GRAB!</button>`; const f = body.querySelector(".swim"), tally = body.querySelector(".tally"); let n = 0, slow = 1, u = 0, last = performance.now(), off = false, x = 0;
  (function swim(t) { if (off) return; const dt = clamp((t || last) - last, 0, 60); last = t || last; u += dt * .0021 * slow * (1 + n * .22); x = Math.sin(u) * .8 + Math.sin(u * 2.3) * .2; f.style.transform = `translate(${x * 105}px, ${Math.sin(u * 3) * 7}px) rotate(${Math.cos(u) * 24}deg)`; body.firstChild.classList.toggle("near", Math.abs(x) < .3); requestAnimationFrame(swim); })();
  body.querySelector("[data-grab]").onclick = () => { if (api.over()) return; if (Math.abs(x) < .33) { n++; sound("splash", 1, 1.1); tally.textContent = [0, 1, 2].map(k => k < n ? "●" : "○").join(" "); if (n > 2) return api.win(); api.note(Q.dunkOk[1], n === 1 ? Q.dunkOk[0] : 0); u += 1.3; } else { sound("splash", .6, .8); slow = Math.max(.5, slow * .85); api.note(Q.dunkNo[1], Q.dunkNo[0]); } }; dunk.near = () => Math.abs(x) < .24;
  return { off: () => { off = true; }, help() { slow = .4; api.note("The pickles have calmed down. Grab when the ring turns green."); } }; } });

const LAYER = { lettuce: ["Lettuce", "#6fd04a", "I'm basically a hat. I go right at the top.", a => a[0] === "lettuce"], ham: ["Ham", "#ff8fa8", "Mustard is my understudy. Right BELOW me.", a => a.indexOf("mustard") === a.indexOf("ham") + 1], tomato: ["Tomato", "#e8402e", "I can't be next to Ham. He narrates.", a => Math.abs(a.indexOf("tomato") - a.indexOf("ham")) > 1], cheese: ["Cheese", "#ffc93e", "I'm melting. Put me on top of Ham, quick.", a => a.indexOf("cheese") === a.indexOf("ham") - 1], mustard: ["Mustard", "#d9a21a", "The Heel and I go way back. Seat me next to him.", a => a[4] === "mustard"] };
const seats = () => puzzle({ title: "Seating chart for a sandwich", who: Q.seats[0], text: Q.seats[1], lines: quips("seats"), make(body, api) {
  let a = ["mustard", "ham", "lettuce", "cheese", "tomato"], pick = null; const right = ["lettuce", "tomato", "cheese", "ham", "mustard"]; body.innerHTML = `<div class="stackp"></div><p class="clues">Tap two layers to swap them.</p>`; const box = body.firstChild;
  const show_ = () => { box.innerHTML = `<div class="crust top">The Upper Crust</div>${a.map(k => `<button data-l="${k}" class="${pick === k ? "on" : ""} ${LAYER[k][3](a) ? "ok" : ""}" style="--l:${LAYER[k][1]}"><b>${LAYER[k][3](a) ? "✓ " : ""}${LAYER[k][0]}</b><span>${LAYER[k][2]}</span></button>`).join("")}<div class="crust">The Heel</div>`; };
  const swap_ = (p, q) => { const i = a.indexOf(p), j = a.indexOf(q); [a[i], a[j]] = [a[j], a[i]]; sound("jelly", .8, 1.1); }, check = () => { if (a.every(k => LAYER[k][3](a))) api.win(); }; show_();
  box.onclick = e => { const k = e.target.closest("button")?.dataset.l; if (!k || api.over()) return; if (!pick) { pick = k; sound("pop", .6); } else { if (pick !== k) swap_(pick, k); pick = null; } show_(); if (!pick) check(); };
  return { help() { const i = right.findIndex((k, n) => a[n] !== k); if (i >= 0) { swap_(a[i], right[i]); pick = null; show_(); check(); } } }; } });

// ---------- where the puzzles sit in the story
const guarded = (key, when, play, stay) => { const old = DO[key]; DO[key] = async (h, s) => when(s) && !await play() ? stay(h) : old(h, s); };
guarded("use jar otto", s => s.f.awake, async () => { await say("otto", "One jar! Now, my wiring is a teensy bit tangled. I was asleep for most of it."); return wires(); }, () => say(...Q.wiresBack));
guarded("use autograph docent", () => true, async () => { await say("docent", "HISTORICAL TRADES REQUIRE A SECURITY CHECK."); return beeps(); }, () => say(...Q.beepBack));
guarded("take barrels", s => s.f.soupOk && !s.f.pickle, dunk, () => say(...Q.dunkBack));
{ const old = COMBO["stack+toothpick"]; COMBO["stack+toothpick"] = async (h, s) => { await say(h, "Hold still, everybody. They're arguing about who sits where."); return await seats() ? old(h, s) : say(...Q.seatBack); }; }

// The founder's safe: one clue in each century
Object.assign(DO, {
  "use portrait": async (h, s) => {
    if (s.f.entry) return say(h, "Nothing left in the safe but a spare mustache.");
    if (!s.f.safeSeen) { sound("creak", 1); await say(h, "Hey, he's on a hinge! There's a safe back here. It's got pictures instead of numbers."); set("safeSeen"); await say("prof", "The founder's safe! The code is the three things he loved most, in order. Somebody ought to ask him."); return; }
    if (!await safe()) return say(...Q.safeBack); set("entry"); give(h, "form"); await say(h, "Open sesame! It's the potluck paperwork. Entry 14: “Tuna surprise. Allergies: everyone.”"); },
  "use form judge": async (h, s) => { lose("form"); set("jform"); await say("judge", "Entry 14. “Contains tuna, spite and one button.” Everything is in order!"); if (s.f.jflake && s.f.jflower) return win(h); await say("judge", "Now bring me the dish itself."); }
});
async function plated(h, s) { if (s.f.jform) return win(h); await say("judge", "Magnificent! But I can't hand out ribbons without an ENTRY FORM. I'm not a monster."); if (!s.f.form && !has("form")) { await say(h, "Where do I get a form that old?"); await say("judge", "The founder locked them in a safe. Behind that dreadful portrait, I believe."); } }
const askSafe = s => s.f.safeSeen && !s.f.clue1 ? [["What's the code to your safe?", async () => { await say("colonel", "My three great loves, in order! First, naturally, my GOOSE."); await say("colonel", "The second is right under my nose."); await say("dewey", "Your mouth?"); await say("colonel", "My MUSTACHE, wizard! And the third I shall take to my grave!"); set("clue1"); await say("dewey", "Gus lives after the grave part. I'll ask him."); }]] : [];
const askLast = s => s.f.safeSeen && !s.f.clue3 ? [["What were the Colonel's last words?", async () => { await say("docent", "HIS FINAL WORDS WERE: “HAS ANYONE SEEN MY PANTS?”"); set("clue3"); await say("gus", "That's... actually really moving."); }]] : [];
{ const n = STEP.findIndex(q => q.act === "use moldred" && q.item === "ribbon"), past = f => s => s.f[f] || s.f.entry || s.f.ribbon;
  STEP.splice(n, 0,
    { ok: past("safeSeen"), by: "mags", room: "lobby", act: "use portrait", hint: "The judge needs an entry form. Mags should OPEN the founder's portrait in the lobby. There's something behind it." },
    { ok: past("clue1"), by: "dewey", room: "parlor", act: "talk colonel", pick: /safe/, hint: "The safe opens with three things the Colonel loved. Dewey can ask him." },
    { ok: past("clue3"), by: "gus", room: "museum", act: "talk docent", pick: /last words/, hint: "The Colonel took his third love to the grave. The museum robot knows his last words." },
    { ok: s => s.f.entry || s.f.ribbon, by: "mags", room: "lobby", act: "use portrait", hint: "Goose, mustache, pants. Set the safe behind the portrait to those three pictures." },
    { ok: s => s.f.jform || s.f.ribbon, by: "mags", room: "yardNow", item: "form", act: "use judge", hint: "Give the entry form to the potluck judge." }); }

// ---------- little scenes that play once, right after the thing that causes them
const SKIT = [
  ["mail", s => s.f.zap && !s.f.cling, () => cut("throne", "Moldred's fan mail", async () => { await say("moldred", "Clingwrap! Read me my fan mail!"); await say("cling", "There is one letter, sire."); await say("moldred", "ONE? What does it say?"); await say("cling", "“Your free trial of evil has ended.”"); anim("moldred", "stomp"); await say("moldred", "Renew it! RENEW IT!"); })],
  ["nose", s => s.f.insp && !s.f.ribbon, () => cut("yardNow", "Out on the lawn", async () => { await say("judge", "You there, with the nose. What do you smell?"); await say("insp", "Egg salad. Regret. And a moose made of plywood."); await say("judge", "You're hired."); })],
  ["date", s => s.f.lindaPlaced, () => cut("yardOld", "A romantic evening", async () => { await say("kevin", "I brought you a leaf, Linda."); await say("linda", "..."); await say("kevin", "I ate half. To make sure it was safe."); await say("linda", "..."); anim("kevin", "hop"); await say("kevin", "She's playing it SO cool."); })],
  ["pants", s => s.f.johns && s.f.goose, () => cut("parlor", "A breeze in the parlor", async () => { await say("colonel", "Gerald, have you seen my long johns?"); anim("goose", "hop"); await say("goose", "Honk. Honk honk."); await say("colonel", "What do you mean, a WIZARD?"); await say("goose", "HONK!"); await say("colonel", "Slower, Gerald. And with fewer consonants."); })],
  ["bob", s => s.f.sock, () => cut("museum", "Later, on the tour", async () => { await say("docent", "AND HERE IS THE SIGNATURE OF BOB. THE MOST IMPORTANT HUMAN WHO EVER LIVED."); anim("docent", "spin"); await say("docent", "HE INVENTED BEING BOB."); await say("docent", "PLEASE HOLD YOUR APPLAUSE. YOU ARE CROUTONS. YOU HAVE NO HANDS."); })],
  ["chill", s => s.f.journal && !s.f.cube, () => cut("pantry", "Meanwhile, a chill", async () => { anim("gus", "shiver"); await say("gus", "Somebody's reading my journal. I can feel it in my socks."); await say("gus", "Please don't let it be volume nine."); }, ["gus"])],
  ["floor", s => s.f.cube, () => cut("fair", "Under the fireworks", async () => { anim("baron", "shiver"); await say("baron", "I can't go on. What if the floor is only PRETENDING?"); await say("bertha", "Then don't stand on it. JUMP!"); anim("baron", "hop"); await say("baron", "...That actually helps."); })],
  ["rush", s => s.f.stars, () => cut("bistro", "The dinner rush", async () => { await say("guard", "Chef! The customer says there's a crouton in her soup."); await say("moldred", "And?"); await say("guard", "It's my brother. He says hi."); })],
  ["hat", s => s.f.crown, () => cut("bistro", "A hat of one's own", async () => { await say("moldred", "Be honest. Does this hat make me look less evil?"); await say("guard", "It makes you look like a mushroom, chef."); anim("moldred", "hop"); await say("moldred", "PERFECT."); })]
];
async function skits() { for (const [k, on, fn] of SKIT) if (!S.f["skit_" + k] && on(S)) { S.f["skit_" + k] = true; save(); if (playing) await fn(); return; } }

// ---------- the quest map: open mysteries in each chapter, and a gentle nudge before a full hint
const LEADS = {
  1: [["Wake the inventor in the 1885 cellar", s => s.f.awake], ["Shift the inspector out of today's kitchen", s => s.f.insp || s.f.inspNap], ["Untangle the lightning", s => s.f.zap], ["Find a date for a lonely moose", s => s.f.lindaPlaced], ["Give the crouton guard his nap", s => s.f.asleep]],
  2: [["A crunchy dish for the judge", s => s.f.jflake || s.f.ribbon], ["A dangerous garnish", s => s.f.jflower || s.f.ribbon], [s => `Crack the founder's safe: ${safeClues(s).join(", ")}`, s => s.f.entry || s.f.ribbon]],
  3: [["Trade with the museum robot", s => s.f.sock], ["Something bright, something sticky", s => s.f.sticky], ["Show it to the inventor of cling wrap", s => s.f.tab]],
  4: [["A tutu for the strong lady", s => s.f.ballet], ["Make the coldest man shiver", s => s.f.cube], ["Five stars from Madame Beige", s => s.f.stars]],
  5: [["Bring all three layers to Dewey", s => s.f.stack], ["Seat every layer happily", s => s.f.sandwich]]
};
const nudgeOf = q => `${HERO[q.by].name} could do some good ${{ fair: "at the fair", rink: "at the rink", throne: "in the throne room" }[q.room] || `in the ${SHORT[q.room].toLowerCase()}`}.`;
function questMap() {
  const n = S.chap, road = Object.keys(CHAPTER).map(c => `<li class="${c < n ? "done" : c == n ? "now" : ""}"><i>${c < n ? "✓" : c}</i><span>${c <= n ? CHAPTER[c] : "?"}</span></li>`).join(""), row = ([t, ok], k) => `<li class="${ok(S) ? "done" : ""} ${k}">${val(t)}</li>`;
  $("road").innerHTML = road; $("goals").innerHTML = GOAL[n].map(g => row(g, "goal")).join("") + LEADS[n].map(g => row(g, "lead")).join("");
}
const goalNow = () => { const g = GOAL[S.chap]?.find(([, ok]) => !ok(S)); return g ? `Quest: ${g[0]}` : "Tap anything to get going"; };
