// Nine verbs, and something to say for (nearly) everything you might try them on.
"use strict";
// The same deed under another name: "pull" the red tab is the "use" the story already knows, and so on.
const SAME = { "open portrait": "use", "pull portrait": "use", "push bell": "use", "push vending": "use", "pull cling": "use", "push kevin": "use", "push strong": "use", "push machine": "use", "pull machine": "use", "push humid": "use", "push sofa": "take", "pull sofa": "take", "open barrels": "take", "push cart": "take", "pull cart": "take", "push cactus": "take", "pull cactus": "take", "pull johns": "take", "pull wrap": "take", "pull flakeF": "take", "pull bucket": "take", "pull jar": "take", "pull bulb": "take", "pull spork": "take", "pull pen": "take", "pull helmet": "take", "pull syrup": "take", "pull patch": "take", "pull linda": "take" };
for (const r in ROOM) for (const p of ROOM[r].spots) if (p.edge) SAME["open " + p.id] = SAME["walk " + p.id] = "use";
const means = (v, id) => DO[`${v} ${id}`] ? v : SAME[`${v} ${id}`] || v;

// "@name words" is said by somebody else
const TRY = {
  mags: {
    "push rules": "Rules were made to be pushed. These ones don't move.", "pull rules": "If that glue gives up, so does the wall.",
    "push portrait": "There. He's straight for the first time in his life.", "close portrait": "Back you go, Colonel. Keep guarding the good stuff.",
    "open pen": "Click. It's open. Click. It's closed. I could do this all day.", "pull bell": "It's a push bell. Pulling it just hurts its feelings.",
    "open desk": "Mints! Oh. The mints are also labeled “worries.”", "close desk": "Sleep tight, little worries.", "push desk": "If I move this desk, all of Gus's worries get shuffled.", "pull desk": "It came forward an inch. So did a very old sandwich smell.",
    "open vending": "It only opens for nickels. And once for a crowbar.", "pull vending": "I pulled the knob. It gave me a look.",
    "push prof": "@prof Careful! I'm full of chemicals!", "pull prof": "@prof Not the lab coat! It's holding me together!", "open prof": "She's already an open book. A weird one.",
    "open fridge": "Leftovers from every century. None of them are labeled.", "close fridge": "Did the light go off? I'll never know. It haunts me.", "push fridge": "It weighs a ton. Turns out time is heavy.", "pull fridge": "I pulled it out an inch. There's four hundred years of dust back there.",
    "push ham": "@ham Do not shove the talent!", "pull ham": "@ham You're stretching my best side!",
    "open clock": "There's a pendulum in here, and a very comfortable mouse.", "pull clock": "It's staying put. It's got nowhere to be, and it knows exactly when.",
    "open stove": "My emergency pans live in there. And one shoe. Don't ask.", "close stove": "There. Now the shoe can finish.", "push stove": "She's a big gal. She stays where she wants.", "pull stove": "Not without a forklift and an apology.",
    "open soup": "It's already open. That's the whole problem.", "close soup": "I put a lid on it. It ate the lid.", "push soup": "It pushed back.", "pull soup": "It made a noise like a boot in a swamp.",
    "open counter": "Forty lids. Not one matching pot.", "close counter": "It closes. It just doesn't stay closed. Like my uncle.", "push counter": "It's bolted down. So was the last one.",
    "open coffee": "There's a filter in there from before I was born.", "push coffee": "I pushed its button. It pushed mine.", "open syrup": "The caps are glued on with whatever's inside.",
    "push insp": "@insp Shoving an inspector! That's a form. That's TWO forms!", "pull insp": "@insp Unhand the necktie, madam!", "open pans": "It's painted shut. It's mostly there to judge me.", "close pans": "I closed the curtains. The curtains disagreed.",
    "push linda": "She rocked a little. What a flirt.", "open patch": "It's dirt. It's all one piece.", "push patch": "I pushed it. It's now slightly over there.",
    "push judge": "@judge One does not jostle a palate, dear.", "pull judge": "@judge That sleeve has won ribbons!", "open table": "It's a folding table. If I open it any more, it's a floor.", "push table": "The cheese ball rolled. I rolled it back. Nobody saw.", "pull table": "The tablecloth trick? With MY luck?",
    "push ball": "It's spinning! So is my lunch.", "pull ball": "One good tug and we're all wearing mirrors.", "open helmet": "It's a box of sad mittens, wide open.", "push brenda": "@brenda You want to go, Mags? Let's go.", "pull brenda": "@brenda Hands off the jersey!" },
  dewey: {
    "open sofa": "It's not a fold-out. I folded it anyway. It folded back.", "open fire": "It hasn't got a door. It's very trusting.", "close fire": "Shh. Bedtime, fire. No? Okay.", "push fire": "I pushed it. Now my sleeve is a candle.", "pull fire": "Ow. The fire is hot today.",
    "push colonel": "@colonel Steady on, sir! This belly is historic!", "pull colonel": "@colonel Release the mustache at once!", "open colonel": "He's all buttoned up. In every way.",
    "push goose": "@goose HONK!", "pull goose": "@goose HONK HONK!", "open goose": "I looked inside the goose. It was all honk.",
    "open writing": "@colonel No peeking, wizard! The ink is still thinking!", "push writing": "@colonel You'll smudge the law!", "pull writing": "@colonel That is a TABLE of rules, sir, not a tug of war!",
    "open fridge": "So cold! It smells like Wednesday in here.", "close fridge": "Goodnight, vegetables.", "push fridge": "I leaned on it. We're both just resting now.", "pull fridge": "It moved a bit. A small time fell out.",
    "push heel": "@heel Push me again. See what crumbles.", "pull heel": "@heel I'm the bottom slice. I don't budge.",
    "open clock": "Hello, little tick. Hello, little tock.",
    "push barrels": "They wobbled. Something inside giggled.", "pull barrels": "If I pull the bottom one, I'll be swimming in pickles.", "close barrels": "I pressed the lid down. Somebody said thank you.",
    "open machine": "It's full of tiny sparks holding hands.", "close machine": "You can't close lightning. It's more of a lifestyle.",
    "push otto": "I gave her a little nudge. Sparks came out. Good sparks.", "pull otto": "Her goggles stretched, then they un-stretched. Boing.",
    "open crate": "Just straw in there. And a strong opinion.", "push crate": "It says “this way up.” I couldn't agree more.", "pull crate": "It slid toward me. We're friends now.", "open jar": "It's already open. That's why it's empty.", "push jar": "It went clink. That's jar for hello.",
    "push johns": "They kicked. I think that was the wind.", "push line": "Boing. It's a guitar for giants.", "pull line": "Twang! That was a G. For “gee, that's a big guitar.”", "push patch": "Squish. The ground is so generous.",
    "open well": "It's as open as a hole can be.", "close well": "You can't close a well. The wishes would pile up.", "push well": "You can't push a hole. I've tried with several.", "pull well": "I pulled the rope. The rope pulled back, very politely.",
    "push bucket": "I kicked the bucket. I feel fine.", "push linda": "@kevin Please don't rock the lady.", "pull kevin": "@kevin That's attached, you know.", "open kevin": "He opened up to me. It took hours. He's had a hard year.",
    "pull strong": "I pulled the hammer. It fell asleep on my shoulder.", "push bertha": "@bertha Was that a push? That was adorable!", "pull bertha": "@bertha Oh, are we dancing?", "open booth": "@baron It is a window. It is always open. Like my heart. Which is ice.", "push booth": "It's frozen to the ground. So am I, a little.", "push baron": "@baron Careful! You will leave a warm spot!", "pull baron": "@baron Not the icicles! I grew those myself!" },
  gus: {
    "open relics": "I opened the toaster. It has teeth.", "push relics": "If I push one thing, everything falls. That's also my life.", "pull relics": "I pulled a cord. Somewhere, something ancient beeped.", "push spork": "It rolled over. It wants its battery scratched.",
    "open window": "It doesn't open. I checked. I always check.", "push window": "What if it breaks? What if it DOESN'T break?", "close window": "It's closed. It's been closed since the war with the gravy.",
    "open cans": "I opened “PEAS.” It was goo. I opened “GOO.” Also goo.", "push cans": "They wobbled in unison. I hate that.", "close cans": "I put the lid back. The lid was not happy.",
    "push guard": "@guard You can't push me. I'm twice baked!", "pull guard": "@guard Hands off! I crumble under pressure!",
    "open fridge": "I'm looking at time itself. It's mostly mustard.", "close fridge": "Closed. Checked. Checked again. Okay, once more.", "push fridge": "I pushed it. It hummed louder. I'm so sorry, fridge.", "pull fridge": "If this falls on me, I'll be flat in every century.",
    "push statue": "It wobbled! Oh no. Oh no. It stopped. Okay.", "open statue": "It's bread all the way through. I don't know what I expected.", "push lovers": "Now it's crooked. Now it's MORE crooked. I'm walking away.", "pull lovers": "There's no secret safe behind this one. Just more wall. And a spider.", "open lovers": "It's a painting. It's emotionally open.",
    "open sock": "@docent PLEASE DO NOT RELEASE THE SMELL.", "push sock": "@docent THE SOCK HAS BEEN STILL FOR CENTURIES. LET IT BE STILL.", "push docent": "@docent WHEEE. I MEAN: PLEASE DO NOT PUSH THE STAFF.", "pull docent": "@docent THAT ANTENNA IS FOR EMERGENCIES.", "open docent": "@docent I DO NOT OPEN. I AM NOT THAT KIND OF ROBOT.",
    "open humid": "There's a swamp in there. A tiny, angry swamp.", "close humid": "I closed the vent. It opened a different vent.", "pull humid": "A hose came off. I put it back. We will never speak of it.", "open cactus": "No. No, no. You don't open a cactus. It opens you.",
    "push moldred": "@moldred You dare JIGGLE me?", "pull moldred": "@moldred Unhand my crown, you beanpole!", "open moldred": "@moldred I am NOT a snack!", "close moldred": "I looked for a lid. There's never a lid.",
    "push cling": "@cling Congratulations. Now you're stuck to me.", "open cling": "@cling I do not OPEN. I UNROLL. When I feel like it!", "push wrap": "It crinkled at me. In a sad way.", "push flakeF": "It crunched. Now there are two flakes. I'll take the big one.",
    "push upper": "@upper I shall be reporting that to the toaster.", "pull upper": "@upper Mind the crust, you brute!", "push bulb": "Too hot! And too bright! And I'm fine. I'm fine.", "push critic": "@critic I give that shove one star.", "pull critic": "@critic That is vintage beige!" }
};
const WONT = { // when nobody has thought of anything better
  open: { mags: ["That doesn't open. Not without a crowbar and a bad mood.", "No handle, no hinge, no luck."], dewey: ["I said “open sesame.” It wasn't hungry.", "Maybe it's open on the inside."], gus: ["What if something comes OUT?", "It doesn't open. Honestly, I'm relieved."] },
  close: { mags: ["It's as closed as it's going to get.", "I can't close what never opened up to me."], dewey: ["It's closed. Or it's open and very shy.", "I closed my eyes instead. Same thing."], gus: ["I'd close it if I knew which part was the lid.", "It's already closed. I checked it twice."] },
  push: { mags: ["I pushed. It won. Best of three?", "I've got the arms for it. It's got the stubbornness."], dewey: ["I pushed it with my mind. Any second now.", "It pushed my hand. Very sneaky."], gus: ["I pushed. My back made a noise.", "I don't want to be pushy."] },
  pull: { mags: ["I gave it a yank. It gave me nothing.", "It's stuck. Like gum on a skate."], dewey: ["I pulled. Now my arm is longer.", "It didn't come. Maybe it's waiting for a friend."], gus: ["I pulled something. It was a muscle.", "What if it's holding up the roof?"] }
};
const ODD = { // small answers that fit many things
  hands: { mags: "It hasn't got hands, hon.", dewey: "I offered. It didn't take it. Maybe it's full.", gus: "I don't think furniture accepts gifts." }, mine: { mags: "I've already got it. That's what aprons are for.", dewey: "It's already in my robe. Unless that's a different one.", gus: "I'm already holding it. I'm holding it very carefully." },
  isopen: { mags: "It's as open as it gets.", dewey: "It's already open. I'm ahead of myself again.", gus: "It's open. I can feel the draft and the danger." }, isshut: { mags: "It's shut already. Look at me, finishing early.", dewey: "Already closed. Past me is so helpful.", gus: "It's already closed. Good. Good." },
  doorshut: { mags: "I was raised in a barn. It stays open.", dewey: "If I close it, how will the breeze find me?", gus: "I closed it. It opened again. I'm choosing not to think about that." }, doorpush: { mags: "It says push. I pulled. We're both embarrassed.", dewey: "I pushed it. It pushed me. That's a door for you.", gus: "What if it's holding something back?" }
};
const HANDY = { // trying a verb on something in your pockets; whoever carries it says it
  "open jar": "It's open. Nothing fell out, because nothing's in it.", "open zapjar": "Open a jar of lightning? In my own pocket?", "open journal": "Page one. “What if I run out of pages?”", "open seeds": "They rattled. I think they're asking for water.", "open bucket": "It's a bucket. It's the most open thing I own.", "open sandwich": "If I open it now, I'll never get it closed again.", "push bell": "Ding. It never gets old.", "open pen": "Click. Click. Click. Okay, I'm done. Click.",
  "talk linda": "She's folded up. She'll talk when she's ready.", "talk pickle": "It hummed back. We're harmonizing.", "talk ham": "He's between speeches. It's lovely.", "pull wrap": "I pulled some off. It stuck to me. I pulled that off. It stuck again.", "pull johns": "Stretchy. Too stretchy. Never pull somebody else's long johns.", "close helmsoup": "Helmets don't have lids. Heads are the lid."
};
const verbLines = () => { const L = []; for (const h in TRY) for (const k in TRY[h]) { const [w, t] = whose(h, TRY[h][k]); L.push(`${w}: ${t}`); } for (const v in WONT) for (const h in WONT[v]) for (const t of WONT[v][h]) L.push(`${h}: ${t}`); for (const k in ODD) for (const h in ODD[k]) L.push(`${h}: ${ODD[k][h]}`); for (const h in HERO) for (const k in HANDY) L.push(`${h}: ${HANDY[k]}`); return L; };
const whose = (h, t) => { const m = /^@(\w+) (.*)$/.exec(t); return m ? [m[1], m[2]] : [h, t]; };

// ---------- things with a door, a drawer or a hinge stay the way you leave them
const HINGE = { fridge: (u, k) => u.door.rotation.y = -1.9 * k, desk: (u, k) => u.drawer.position.z = .38 + .34 * k, stove: (u, k) => { u.oven[0].rotation.x = 1.45 * k; u.oven[1].visible = k > .04; }, portrait: (u, k) => { const b = u.hang[0], a = 1.75 * k; b.rotation.y = -a; b.position.x = -.49 * (1 - Math.cos(a)); b.position.z = .49 * Math.sin(a) + .02 * k; } };
const HSND = { fridge: ["fridge", "fridgeShut"], desk: ["drawer", "knock"], stove: ["oven", "knock"], portrait: ["frame", "frame"] };
const spotKey = id => S.at[S.hero][0] + "." + id, isOpen = id => !!S.open[spotKey(id)], setOpen = (id, on) => { if (isOpen(id) === on) return false; if (on) S.open[spotKey(id)] = 1; else delete S.open[spotKey(id)]; sound(HSND[id][on ? 0 : 1], 1); save(); return true; };
function hinges(r, n, dt) { // every frame: ease each lid towards open or shut
  const id = n.p.id; if (HINGE[id] && !n.A) { const to = S.open[r + "." + id] ? 1 : 0, k = n.ajar || 0; if (k !== to || to) { n.ajar = Math.abs(to - k) < .004 ? to : k + (to - k) * (dt ? 1 - Math.exp(-dt / 130) : 1); HINGE[id](n.g.userData, n.ajar); } }
  else if (id === "clock") { const to = S.f.tilt ? .13 : 0, k = n.lean_ || 0; if (k !== to || to) { n.lean_ = Math.abs(to - k) < .002 ? to : k + (to - k) * (1 - Math.exp(-dt / 160)); n.g.rotation.z = -n.lean_; } } }
const ajarOf = (h, id) => async () => { if (!setOpen(id, true)) return say(h, ODD.isopen[h]); await say(h, TRY[h]["open " + id]);
  if (id === "fridge" && h !== "dewey" && S.open["parlor.fridge"]) { gag("draft"); await say(h, { mags: "Brrr! And there's a draft. Somebody left this open in 1885!", gus: "There's frost on everything. Somebody left the door open for four hundred years." }[h]); } };
const answer = key => async h => { const t = TRY[h][key]; if (!t) return say(h, shrug(key.split(" ")[0])); const [w, x] = whose(h, t); await say(w, x); };
for (const key of new Set(Object.values(TRY).flatMap(Object.keys))) { const [v, id] = key.split(" "); if (!DO[key]) DO[key] = v === "open" && HINGE[id] ? h => ajarOf(h, id)() : v === "close" && HINGE[id] ? async h => setOpen(id, false) ? answer(key)(h) : say(h, ODD.isshut[h]) : answer(key); }
Object.assign(DO, {
  "push clock": async h => { if (h === "dewey") { if (S.f.tilt) return say(h, "It's leaning just right. Like me."); shove_("clock"); set("tilt"); gag("tilt"); await say(h, "Oops. It leans now. I hope nobody needs that in the future."); return; } if (h === "mags" && S.f.tilt) return say(h, "It's been leaning since 1885. By now it's holding up the ceiling."); return say(h, "It didn't move. Time waits for no one, but this clock does."); },
  "pull clock": async h => { if (h !== "dewey" || !S.f.tilt) return h === "dewey" ? say(h, "It's standing up very straight already. Show-off.") : answer("pull clock")(h); delete S.f.tilt; draw(); save(); await say(h, "There. Straight again. History, fixed."); },
  "pull statue": async h => { if (S.gags.rye) return say(h, "I'm not eating any more founders today."); gag("rye"); await say(h, "The mustache came off in my hand! It's rye. I panicked and ate it."); }
});
{ const was = DO["look clock"]; DO["look clock"] = (h, s) => h === "mags" && S.f.tilt ? say(h, "It leans. There's a little plaque: “Pushed by a wizard, 1885.”") : was(h, s); const open = DO["use portrait"]; DO["use portrait"] = async (h, s) => { setOpen("portrait", true); return open(h, s); }; }
Object.assign(GAGS, { tilt: "Made history lean", draft: "Let the cold out for centuries", rye: "Ate a founder's mustache" });

// ---------- which verb fits, and what the sentence says
const PREFER = { portrait: "open", desk: "open", cling: "pull" };
function smart(p) { // the lit verb: look at something new, then the obvious thing to do with it
  const v = val(p.v), id = p.id; if (p.edge) return "open"; if (v !== "look" || !S.seen[id]) return v; if (HINGE[id] && id !== "portrait" && isOpen(id)) return "close"; const u = DO[`use ${id}`] ? "use" : DO[`take ${id}`] ? "take" : HINGE[id] ? "open" : v; return u === "use" && PREFER[id] || u; }
const verbName = v => VERBS.find(q => q[0] === v)[1];
const sentence = p => { const n = p ? val(p.name) : "..."; return held ? `${verb === "give" ? "Give" : "Use"} ${ITEM[held][0]} ${verb === "give" ? "to" : "with"} ${n}` : verb === "give" ? "Give what?" : verb || p ? `${verbName(verb || smart(p))} ${n}` : ""; };
const suits = (v, id) => !!DO[`${v} ${id}`] && (!TRY[S.hero][`${v} ${id}`] ? !Object.values(TRY).some(t => t[`${v} ${id}`]) : true); // worth offering on the icon ring
async function onItem(v, i) { // a verb used on something in your pockets
  const h = S.hero; verb = null; if (v === "look") return run(() => say(h, ITEM[i][1])); await run(async () => { const t = HANDY[`${v} ${i}`]; if (v === "push" && i === "bell") sfx("bell"); await say(h, t || (v === "take" ? ODD.mine[h] : shrug(v))); }); }

// ---------- putting your back into it
function shove_(id, v = "push") { const n = nodeAt(id); if (!n || !can()) return; const A = heroA[S.hero], side = Math.sign(n.g.getWorldPosition(V3()).x - posOf(A).x) || 1, dir = v === "push" ? side : -side; objSound(id, n);
  if (n.A) { n.A.lv += dir * .3; n.A.slap?.(dir * 2.4, .6); n.A.move(v === "push" ? "hop" : "bounce"); return; } if (n.shoved) return; n.shoved = 1; sound("scrape", .8); setTimeout(() => sound("heave", .5), 160); const g = n.g, x = g.position.x; burst(spotXY(n, 0, .15, .5), "#e8d8c0", 12, .8); tw(k => { g.position.x = k === 1 ? x : x + dir * .11 * Math.sin(Math.min(1, k * 2.4) * Math.PI / 2) * (k < .5 ? 1 : 1 - (k - .5) * 2) + Math.sin(k * 60) * .008 * (1 - k); if (k === 1) n.shoved = 0; }, 620); }
const BODY = { open: 1, close: 1, push: 1, pull: 1 };
async function heave(v, id) { // used by gesture(): lean in, or lean back, twice for the heavy stuff
  const A = heroA[S.hero]; if (v === "open" || v === "close") { if (!HINGE[id]) { const n = nodeAt(id); if (n?.A) n.A.move("nod"); else if (n) wob3(n.g, .3); objSound(id, n); setTimeout(() => sound(v === "open" ? "openS" : "closeS", .7), 90); } return; } A.feel("angry", 900); for (let k = 0; k < 2; k++) { A.pv += v === "push" ? .3 : -.34; A.lv += v === "pull" ? .1 : 0; shove_(id, v); await wait(330); } }
