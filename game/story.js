// The story as data: rooms, items, rules (what happens when) and the hint steps.
// The engine (engine.js) provides say, give, lose, set, cut, choose, sfx and send.
"use strict";

const HERO = {
  mags: { name: "Mags", full: "Mags Thunderbun", era: "Today", home: "lobby", col: "#ff4f9a" },
  dewey: { name: "Dewey", full: "Dewey Dibble", era: "1885", home: "parlor", col: "#ffb52e" },
  gus: { name: "Gus", full: "Gus Pickler", era: "2285", home: "pantry", col: "#6fdc7a" }
};
const NAMES = { prof: "Professor Flapjack", colonel: "Colonel Snoremoose", judge: "Judge Crumbsworth", guard: "Crouton Guard", moldred: "Moldred", kevin: "Kevin", linda: "Linda" };

const ITEM = {
  spork: ["laser spork", "Half spoon, half fork, half laser. The future is bad at fractions."],
  nickel: ["1885 nickel", "It smells like couch and freedom."],
  seeds: ["cactus seeds", "“Extremely Thirsty Cactus. Drinks fog. Drinks soup. Do NOT leave alone with a bathtub.”"],
  linda: ["plywood moose", "Linda. Two-dimensional, but a wonderful listener."],
  pen: ["ballpoint pen", "It clicks. In 1885 this would count as sorcery."],
  bell: ["desk bell", "Ding! For service, or for making Gus flinch."],
  johns: ["red long johns", "Thick, woolly and founder-scented. Basically a full-body oven mitt."],
  bucket: ["empty bucket", "A bucket of nothing. Somebody already ate the something."],
  water: ["bucket of water", "Wet on the inside. Exactly how you want a bucket."],
  flake: ["flake of Moldred", "A crispy bit of tyrant. Smells like tuna and ambition."],
  flower: ["cactus flower", "Pink, peppery, and the only garnish that ever fought back."],
  ribbon: ["blue ribbon", "First place! Snoring Moose Annual Potluck."]
};

const ROOM = {
  lobby: { era: "Today", name: "Lodge lobby", spots: [
    { id: "yard", name: "yard door", x: 90, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#19a5a0", "YARD") },
    { id: "rules", name: "House Rules", x: 440, box: [398, 80, 98, 136], v: "look", art: s => ART.rules(s.rule) },
    { id: "portrait", name: "founder's portrait", x: 560, box: [524, 84, 96, 124], v: "look", art: s => ART.portrait(s) },
    { id: "desk", name: "front desk", x: 280, box: [176, 256, 214, 116], v: "look", art: () => ART.desk() },
    { id: "pen", name: "pen", x: 230, box: [196, 188, 50, 62], v: "take", if: s => !s.f.pen, art: () => G(196, 188, .95, ICON.pen) },
    { id: "bell", name: "desk bell", x: 330, box: [312, 196, 60, 54], v: "take", if: s => !s.f.bell, art: () => G(312, 194, .95, ICON.bell) },
    { id: "vending", name: "antique vending machine", x: 700, box: [660, 128, 108, 244], v: "look", art: () => ART.vending() },
    { id: "prof", name: NAMES.prof, x: 480, v: "talk", actor: ["prof", 580, 404, .95] },
    { id: "fridge", name: "Chrono-Fridge", x: 780, box: [784, 66, 140, 306], v: "use", art: () => fridgeArt("now") }] },
  yardNow: { era: "Today", name: "Lodge yard, potluck day", spots: [
    { id: "door", name: "lodge door", x: 85, box: [30, 186, 84, 184], v: "use" },
    { id: "linda", name: "plywood lawn moose", x: 215, if: s => !s.f.linda, v: "look", actor: ["linda", 300, 400, .95] },
    { id: "patch", name: s => s.f.cactus ? "extremely thirsty cactus" : "patch of dirt", x: 400, box: s => s.f.cactus ? [420, 160, 176, 250] : [440, 366, 140, 52], v: "look", art: s => ART.patchNow(s) },
    { id: "judge", name: NAMES.judge, x: 590, v: "talk", actor: ["judge", 690, 396, 1] },
    { id: "table", name: "potluck table", x: 790, box: [700, 186, 254, 194], v: "look", art: s => ART.table(s) }] },
  parlor: { era: "1885", name: "Lodge parlor", spots: [
    { id: "yard", name: "yard door", x: 90, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#c98544", "YARD") },
    { id: "sofa", name: "lumpy sofa", x: 250, box: [148, 204, 214, 164], v: "look", art: s => ART.sofa(s) },
    { id: "fire", name: "fireplace", x: 466, box: [388, 146, 156, 220], v: "look", art: () => ART.fire() },
    { id: "colonel", name: NAMES.colonel, x: 540, v: "talk", actor: ["colonel", 652, 372, .95] },
    { id: "writing", name: "unfinished House Rules", x: 560, box: [548, 274, 214, 102], v: "look", art: () => ART.writing() },
    { id: "fridge", name: "Chrono-Icebox", x: 780, box: [784, 84, 140, 288], v: "use", art: () => fridgeArt("old") }] },
  yardOld: { era: "1885", name: "Lodge yard, brand new", spots: [
    { id: "door", name: "lodge door", x: 85, box: [30, 186, 84, 184], v: "use" },
    { id: "johns", name: "red long johns", x: 325, box: [276, 172, 104, 98], if: s => !s.f.johns, v: "take" },
    { id: "line", name: "clothesline", x: 300, box: [214, 150, 186, 70], v: "look", art: s => ART.line(s), under: 1 },
    { id: "patch", name: s => s.f.planted ? "thirsty little sprout" : "patch of soft dirt", x: 420, box: [430, 372, 160, 62], v: "look", art: s => ART.patch(s) },
    { id: "well", name: "wishing well", x: 780, box: [800, 140, 152, 238], v: "look", art: s => ART.well(s) },
    { id: "bucket", name: "bucket", x: 800, box: [848, 226, 60, 58], if: s => !s.f.bucket, v: "take" },
    { id: "linda", name: "Linda", x: 640, if: s => s.f.lindaPlaced, v: "look", actor: ["linda", 616, 366, .7] },
    { id: "kevin", name: "Kevin the moose", x: s => s.f.lindaPlaced ? 640 : 390, v: "talk", actor: s => ["kevin", s.f.lindaPlaced ? 716 : 510, s.f.lindaPlaced ? 384 : 412, s.f.lindaPlaced ? .8 : 1] }] },
  pantry: { era: "2285", name: "Dungeon pantry", spots: [
    { id: "exit", name: "throne room door", x: 140, box: [52, 88, 160, 278], v: "use", art: s => ART.exitF(s) },
    { id: "relics", name: "pile of ancient relics", x: 430, box: [330, 290, 180, 84], v: "look", art: s => ART.relics(s) },
    { id: "spork", name: "laser spork", x: 430, box: [396, 262, 62, 58], if: s => !s.f.spork, v: "take" },
    { id: "window", name: "window", x: 620, box: [556, 86, 154, 124], v: "look" },
    { id: "cans", name: "shelf of goo", x: 645, box: [560, 218, 170, 122], v: "look" },
    { id: "guard", name: NAMES.guard, x: 330, v: "talk", actor: s => ["guard", s.f.asleep ? 262 : 196, 404, 1, s.f.asleep] },
    { id: "fridge", name: "Chrono-Pod", x: 770, box: [794, 68, 122, 304], v: "use", art: () => fridgeArt("new") }] },
  throne: { era: "2285", name: "Throne room of Moldred", spots: [
    { id: "exit", name: "pantry door", x: 90, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#7a5a9a", "PANTRY") },
    { id: "humid", name: "Moist-O-Matic 9000", x: 330, box: [186, 160, 128, 212], v: "look", art: s => ART.humid(s) },
    { id: "cactus", name: "colossal cactus", x: 370, box: [380, 60, 130, 306], if: s => s.f.cactus, v: "look", art: s => G(432, 372, 1.35, cactus(1, 0)) },
    { id: "moldred", name: "Moldred the Magnificent", x: 480, v: "talk", actor: s => ["moldred", 690, 376, s.f.cactus ? .82 : 1.05, s.f.cactus] },
    { id: "flakeF", name: "crispy flake", x: 500, box: [518, 408, 56, 52], if: s => s.f.cactus && !s.f.flake, v: "take", art: () => ART.flakeF() }] }
};

const RULES = { wander: "Nobody shall wander about. Sit down.", honk: "All staff shall honk politely every few words.", soup: "Soup is a beverage. This is not up for debate.", nap: "When the bell rings, everybody naps. Immediately." };

// "verb target" and "use item target". `h` is the acting hero.
const DO = {
  // ---------- TODAY
  "use yard": h => go(h === "mags" ? "yardNow" : "yardOld", 150),
  "use door": h => go(h === "mags" ? "lobby" : "parlor", 160),
  "look yard": async h => say(h, "It leads to the great outdoors. Which is outdoors, but great."),
  "look door": async h => say(h, "The door to the Snoring Moose Lodge. Slightly crooked, like everything here."),
  "look fridge": async h => say(h, { mags: "A two-door fridge with a time machine inside. It also makes ice. Tuesday's ice.", dewey: "An icebox full of time. I put my sandwich in and it became a memory.", gus: "The way home, and it's stuck on “leftovers only.” Items fit. Guses don't." }[h]),
  "talk fridge": async h => { await say(h, "Hello? Anyone in there?"); const o = Object.keys(HERO).filter(k => k !== h); await say(h, `I can hear ${HERO[o[0]].name} and ${HERO[o[1]].name} breathing on the other end. It's oddly soothing.`); },
  "use fridge": async h => say(h, "I can send things to the others through this. I just need to use an item on it."),
  "look desk": async h => say(h, "Gus's desk. He labeled the drawers “Worries,” “More worries” and “Mints.”"),
  "use desk": async h => say(h, "I opened a drawer. It was full of worries. I closed it again."),
  "look pen": async h => say(h, "A regular ballpoint pen. Bet somebody in 1885 would lose their mind over it."),
  "take pen": async h => { set("pen"); give(h, "pen"); await say(h, "Mine now. That's how pens work."); },
  "look bell": async h => say(h, "The front desk bell. One ding and the whole lodge used to come running."),
  "use bell": async h => { sfx("bell"); await say(h, "DING!"); await say("prof", "I'm awake! I'm a doctor! What year is it?"); },
  "take bell": async h => { set("bell"); give(h, "bell"); sfx("bell"); await say(h, "It dinged in my pocket. This is going to be annoying, and I'm thrilled."); },
  "look rules": async (h, s) => { await say(h, "The original House Rules, handwritten by the founder in 1885. Rule 7 says:"); await say(h, `“${RULES[s.rule]}”`); if (s.rule !== "nap") await say(h, "People have followed these for centuries. Whatever he wrote back then really sticks."); },
  "take rules": async h => say(h, "They're glued to the wall. If I want a different rule, somebody has to change it in 1885."),
  "look portrait": async (h, s) => say(h, s.f.johns ? "Colonel Snoremoose, founder. He's wearing a barrel. Was he always wearing a barrel?" : "Colonel Thaddeus P. Snoremoose, our founder. The mustache had its own mailbox."),
  "look vending": async h => say(h, "“Accepts nickels from 1885 ONLY.” Terrible business model. It still has one packet of cactus seeds."),
  "use vending": async h => { sfx("thud"); await say(h, "I gave it the ol' hip check. It gave me one back. It wants a real 1885 nickel."); },
  "use nickel vending": async h => { lose("nickel"); sfx("coin"); set("seeds"); give(h, "seeds"); await say(h, "Extremely Thirsty Cactus seeds! It even gave me change. In buttons."); },
  "look prof": async h => say(h, "Professor Philomena Flapjack. Forty patents, zero of them for anything safe."),
  "talk prof": (h, s) => choose([
    ["What do we have to do again?", async () => { await say("prof", "Moldred the casserole rules the year 2285! Three things keep him in power."); await say("prof", "One: his FOG. Mold adores damp. Dry that place out!"); await say("prof", "Two: his CROUTON GUARD. They obey the House Rules to the letter."); await say("prof", "Three: his GRUDGE. He never won a ribbon at the potluck. He's been stewing for centuries."); }],
    ["Give me a hint, Professor.", () => hint()],
    ["How did a casserole get so powerful?", async () => { await say("prof", "Someone left tuna surprise in my Chrono-Fridge. For eleven months. Next to the plutonium."); await say(h, "Who does that?"); await say("prof", "There was a sticky note. It said “Dewey's. Do not throw out.”"); }],
    ["What's with the hair?", async () => { await say("prof", "Science happened to it."); await say("prof", "Twice."); }],
    ["Never mind.", async () => say("prof", "Hurry! Time is running out. And in. And slightly sideways.")]]),
  "look patch": async (h, s) => { if (h === "mags") return s.f.cactus ? say(h, s.f.flower ? "140 years old and still thirsty. Somebody hide the sprinklers." : "A 140-year-old cactus! With a gorgeous flower on top. And about nine thousand needles.") : say(h, "A dirt patch with a sign that says “DIRT.” If only somebody had planted something here a long, long time ago.");
    if (s.f.cactus) return say(h, "I planted a baby! It already drank the bucket. And my tea."); if (s.f.planted) return say(h, "The seeds are in. They're making tiny slurping noises. They want water."); return say(h, s.f.lindaPlaced ? "Soft, warm, moose-shaped dirt. Perfect for planting something." : "The softest dirt in the territory. There's a moose on it."); },
  "take patch": async (h, s) => { if (h === "mags" && s.f.cactus && !s.f.flower) { sfx("ouch"); return say(h, "YOW! OW! It bit me! I need something thick to grab that flower with."); } return say(h, "I'm not putting that in my pocket. I have standards. Two of them."); },
  "use johns patch": async (h, s) => { if (h !== "mags") return say(h, "It's dirt. It doesn't need pants."); if (!s.f.cactus) return say(h, "The dirt is fine without underwear."); if (s.f.flower) return say(h, "I already got the flower. We parted as equals."); lose("johns"); set("flower"); give(h, "flower"); await say(h, "Come to mama! One cactus flower, zero stab wounds."); await say(h, "The long johns are mostly holes now. A hero's death."); },
  "look linda": async (h, s) => { if (h === "mags") { await say(h, "A plywood lawn moose. Name tag says “Linda.” She's got it going on, for lumber."); return say(h, "She's screwed to the lawn. I'd need some kind of tool. A weird one, those are weird screws."); } return say(h, "They're so happy. He hasn't noticed she's a plank. Love is blind and also nearsighted."); },
  "take linda": async h => say(h, h === "mags" ? "She won't budge! Those screws have a star, a triangle and a frowny face on them." : "I can't break up Kevin and Linda. I'm the ring bearer."),
  "talk linda": async h => { await say(h, "Hey, girl."); await say("linda", "..."); await say(h, "Strong, silent type. Respect."); },
  "use spork linda": async h => { lose("spork"); sfx("zap"); set("linda"); give(h, "linda"); await say(h, "The laser spork fits! Righty-tighty, lefty-LASERY."); await say(h, "She folded right into my apron. The spork melted. Worth it."); },
  "look judge": async h => say(h, "Judge Blanche Crumbsworth. She once made a wedding cake cry."),
  "talk judge": (h, s) => s.f.ribbon ? say("judge", "I have given my ribbon. I shall never feel joy again. Good day!") : choose([
    ["How do I win that blue ribbon?", async () => { await say("judge", "Bring me a dish with HISTORY. Something aged. Something with a personality!"); await say("judge", "And it must have a GARNISH. A dish without a garnish is just a pile."); }],
    ["Remember a tuna surprise casserole?", async () => { await say("judge", "Entry 14! I skipped it. It was beige, and it blinked at me."); await say(h, "You skipped it? You have no idea what you started."); await say("judge", "Bring me a fresh sample, properly garnished, and I may reconsider."); }],
    ["Nice hat. Is that a salad?", async () => { await say("judge", "It is a hat, a salad AND a retirement plan."); }],
    ["Bye, Your Honor.", async () => say("judge", "Chew with purpose, child.")]]),
  "use flake judge": async (h, s) => { lose("flake"); set("jflake"); await say("judge", "Crunch. Hmm! Aged. Vengeful. Notes of tuna and world domination!"); if (s.f.jflower) return win(h); await say("judge", "But it's NAKED! Where is the garnish? Something floral! Something dangerous!"); },
  "use flower judge": async (h, s) => { lose("flower"); set("jflower"); await say("judge", "A blossom that stings the tongue! THAT is a garnish!"); if (s.f.jflake) return win(h); await say("judge", "But a garnish needs a dish, dear. Bring me something with a grudge."); },
  "look table": async h => say(h, "Jell-O with a hot dog in it. A cheese ball that looks like my uncle. It's a strong year."),
  "take table": async h => say(h, "I made half of this. I know better."),
  // ---------- 1885
  "look sofa": async (h, s) => say(h, s.f.nickel ? "The couch has given all it can give." : "Something shiny is stuck between the cushions. It's winking at me."),
  "take sofa": async (h, s) => { if (s.f.nickel) return say(h, "All that's left is a cracker. It's still good. I ate it."); set("nickel"); give(h, "nickel"); sfx("coin"); await say(h, "A nickel! In 1885 money that's a horse and a hat."); },
  "use sofa": (h, s) => DO["take sofa"](h, s),
  "look fire": async h => say(h, "I told it a scary story. Now it's flickering."),
  "use fire": async h => say(h, "I cast FIREBALL. It was already on fire. Still counts."),
  "talk fire": async h => say(h, "Crackle, crackle. Hee hee. It gets me."),
  "look writing": async (h, s) => { await say(h, "“House Rules of the Snoring Moose Lodge.” Rule 6 is “No horses in the bathtub. Again.” Rule 7 says:"); await say(h, `“${RULES[s.rule]}”`); },
  "take writing": async h => say("colonel", "Unhand my rules, sir! Those are binding FOREVER!"),
  "look colonel": async (h, s) => say(h, s.f.johns ? "The Colonel. He seems a bit drafty today." : "A real live founder. The mustache is doing most of the work."),
  "talk colonel": (h, s) => {
    if (s.rule === "nap") return say("colonel", "“When the bell rings, everybody naps.” It's perfect. I'm having it carved into the staff.");
    if (s.f.penGiven) return ruleMenu(h);
    return choose([
      ["What are you writing?", async () => { await say("colonel", "The House Rules! They shall be obeyed for four hundred years, or until lunch."); await say("colonel", "But I despise Rule 7. I'd change it, only my quill is dry and my goose is no longer speaking to me."); await say(h, "So you need something new to write with."); }],
      ["I'm a wizard.", async () => { await say("colonel", "Splendid! We have a wizard discount. It's nothing."); await say(h, "I'll take it."); }],
      ["Is that moose outside yours?", async () => { await say("colonel", "Kevin belongs to no man. He stands on that one spot because he is LONELY."); await say("colonel", "Find him a lady moose and he'd follow her anywhere. Sadly, they're all in Canada."); }],
      ["Farewell, tiny general.", async () => say("colonel", "I'm a full-sized colonel!")]]); },
  "use pen colonel": async (h) => { lose("pen"); set("penGiven"); await say("colonel", "A quill with no feather? It CLICKS? By my mustache!"); await say(h, "It's from the future. Or the office supply store. Same thing."); await say("colonel", "Now I can rewrite Rule 7! Wizard, what should it say?"); return ruleMenu(h); },
  "use johns colonel": async h => { await say("colonel", "Are those my...?"); await say(h, "Nope. These are wizard pants."); },
  "use bell colonel": async (h, s) => { sfx("bell"); await say("colonel", s.rule === "nap" ? "ZZZzzz... huh? Excellent rule. Works on me, too." : "What a delightful ding! Somebody ought to make a rule about it."); },
  "look johns": async h => say(h, "The Colonel's long johns. Fireproof, bearproof, and I bet needle-proof."),
  "take johns": async h => { set("johns"); give(h, "johns"); await say(h, "Still warm! From the sun. I hope from the sun."); },
  "look line": async h => say(h, "Laundry day. In 1885 that's once a year, so it's kind of a festival."),
  "look well": async h => say(h, "I wished for a sandwich. Nothing yet. I'll check back."),
  "use well": async (h, s) => say(h, s.f.bucket ? "I yelled “echo!” and it said “who's asking?”" : "There's a bucket right there. I should grab it."),
  "look bucket": async h => say(h, "That's a good bucket. You can tell by the bucket."),
  "take bucket": async h => { set("bucket"); give(h, "bucket"); await say(h, "I have a bucket. My powers grow."); },
  "use bucket well": async h => { lose("bucket"); give(h, "water"); sfx("splash"); await say(h, "Sploosh! I summoned water. From the water place."); },
  "look kevin": async (h, s) => say(h, s.f.lindaPlaced ? "Look at him. He's writing her poetry. It's all about bark." : "A big, sad moose. He's standing on the best dirt in the whole yard."),
  "talk kevin": async (h, s) => { await say(h, "Hey, big guy. What's up?"); if (s.f.lindaPlaced) { await say("kevin", "She GETS me."); return say(h, "She really does, buddy."); } await say("kevin", "I'm lonely. I shall stand here until I am not lonely."); await say(h, "Fair."); },
  "use kevin": async h => { sfx("thud"); await say(h, "Hnnngh! He weighs as much as two mooses."); await say("kevin", "I am one moose. That was hurtful."); },
  "use linda kevin": async h => { lose("linda"); await say(h, "Kevin, this is Linda. She's quiet, she's outdoorsy, she's half an inch thick."); await say("kevin", "Those eyes. Well, that eye. HELLO, LINDA."); sfx("fanfare"); set("lindaPlaced"); await say(h, "He moved! And under him: the softest dirt I ever saw."); },
  "use linda patch": (h, s) => s.f.lindaPlaced ? say(h, "She's taken.") : DO["use linda kevin"](h, s),
  "use seeds patch": async (h, s) => { if (h !== "dewey") return say(h, "I could plant it now, but it'd take over a century to get big. Better if somebody got a head start."); if (!s.f.lindaPlaced) { await say(h, "I can't plant anything there. There's a moose on it."); return say("kevin", "A LONELY moose."); } lose("seeds"); set("planted"); await say(h, "Goodnight, tiny cactus. Grow big and drink everything."); await say(h, "It's making slurpy noises. I think it's thirsty."); },
  "use water patch": async (h, s) => {
    if (h !== "dewey") return say(h, "It's dirt. Now it's mud. Now it's dirt again."); if (!s.f.planted) return say(h, "If I water it now I just get mud. Which I love, but we're on a mission.");
    lose("water"); sfx("splash"); set("cactus"); await say(h, "Drink up, little guy. You've got four hundred years to go.");
    await cut("throne", "Meanwhile, 400 years later", async () => { sfx("thud"); await say("moldred", "Bwa ha ha! Damp! Deliciously damp! Nothing can... what is that SLURPING?"); await say("moldred", "My FOG! It's drinking my beautiful FOG! I'm getting CRISPY!"); });
    await say(h, "I feel like I helped."); },
  // ---------- 2285
  "look exit": async (h, s) => say(h, room() === "throne" ? "Back to the pantry. I never thought I'd miss it." : s.f.asleep ? "The throne room. It's right there. I could go in. I could also not. Those are both options." : "The throne room is behind that door. The door is behind that crouton."),
  "use exit": async (h, s) => { if (room() === "throne") return go("pantry", 330); if (s.f.asleep) return go("throne", 160); await say("guard", `HALT! House Rule 7: “${RULES[s.rule]}”`); if (s.rule === "honk") await say("guard", "HONK. You may not HONK pass. HONK."); return say(h, "Sorry! Sorry. I'll just be over here, being imprisoned."); },
  "look guard": async (h, s) => say(h, s.f.asleep ? "Out cold. He's snoring crumbs." : "Eight feet of stale bread with a pitchfork. I'm allergic to both."),
  "talk guard": async (h, s) => {
    if (s.f.asleep) return say("guard", "Zzz... five more minutes, mama baguette...");
    if (s.rule === "honk") { await say("guard", "HONK! What do HONK you want? HONK!"); await say(h, "This is so much worse. Dewey, please pick a different rule."); return; }
    if (s.rule === "soup") { await say("guard", "Soup is a beverage. I fear beverages. It's a crouton thing."); return say(h, "That's sad, but he's still blocking the door."); }
    if (s.rule === "nap") { await say("guard", "Rule 7 says we nap when the bell rings. Beautiful rule. But we haven't got a bell."); return say(h, "A bell, you say. Like the one on my old desk?"); }
    await say("guard", "We Croutons obey the ancient House Rules. Written in 1885! PERFECT and UNCHANGING!"); await say(h, "What if one of them changed?"); await say("guard", "Then we would obey THAT. Oh, how I wish there were one about naps. I've been awake since I was toasted."); },
  "use bell guard": async (h, s) => { sfx("bell"); await say(h, "Ding?"); if (s.rule !== "nap") return say("guard", "Nice bell. If there were a House Rule about bells, I'd be doing it right now."); lose("bell"); await say("guard", "THE BELL! Rule 7! Everybody n... na... zzzzzz."); set("asleep"); sfx("thud"); await say(h, "It worked. Something I did worked! Quick, nobody look at me."); },
  "use spork guard": async h => { await say("guard", "Is that a WEAPON?"); await say(h, "It's a utensil! It's a utensil! Please don't fork me!"); },
  "look relics": async h => say(h, "Relics of the ancient world: a toaster, a VCR, and somebody's gym sock. It has a museum label."),
  "take relics": async h => say(h, "The sock moved. I'm leaving the sock alone."),
  "look spork": async h => say(h, "A laser spork. Screwdriver settings include star, triangle and frowny face."),
  "take spork": async h => { set("spork"); give(h, "spork"); sfx("zap"); await say(h, "I got it! I only burned one eyebrow."); },
  "look window": async (h, s) => say(h, s.f.cactus ? "Blue sky! And a cactus the size of a bank. I feel weirdly proud." : "Fog, mold, more fog. The forecast says “moist, forever.”"),
  "look cans": async h => say(h, "“PEAS?”, “GOO” and “PEAS!” I don't trust how excited that last one is."),
  "take cans": async h => say(h, "The goo waved at me. I waved back. That's as far as this goes."),
  "look humid": async (h, s) => say(h, s.f.cactus ? "The dial says “DRY AS TOAST.” It's making a sad little wheeze." : "The Moist-O-Matic 9000. It's bolted down and stuck on “SWAMP.” Something would have to drink all this fog."),
  "use humid": async (h, s) => { if (s.f.cactus) return say(h, "It's empty. The cactus even drank the instruction manual."); sfx("zap"); await say(h, "I pressed “off.” It pressed me back. This needs something bigger. And thirstier."); },
  "look cactus": async h => say(h, "Four hundred years old and through the ceiling. It winked at me. I'm going to be thinking about that."),
  "take cactus": async h => { sfx("ouch"); await say(h, "Ow! Why did I do that? Why do I do anything?"); },
  "talk cactus": async h => { await say(h, "Thank you for your service."); await say(h, "It's slurping. I think that means “you're welcome.”"); },
  "look moldred": async (h, s) => say(h, s.f.cactus ? "He's gone all crispy. He looks smaller. And kind of hurt, honestly." : "A tuna casserole the size of a van, wearing a crown. I shouldn't have skipped lunch. I should never have lunch again."),
  "take moldred": async h => { await say("moldred", "DO NOT TOUCH THE CRUST."); await say(h, "Sorry, Your Tunaness!"); },
  "talk moldred": (h, s) => !s.f.cactus ? choose([
      ["Please stop ruling the world?", async () => { await say("moldred", "NEVER! While my fog is thick, I am INVINCIBLE! And MOIST!"); await say(h, "Nobody likes that word."); await say("moldred", "MOIST!"); }],
      ["Is that a crown or a jar lid?", async () => { await say("moldred", "It is a crown! It ALSO opens pickles."); }],
      ["I'm just looking for the bathroom.", async () => { await say("moldred", "In MY empire, everything is damp. Use your imagination."); await say(h, "I will be leaving now."); }]])
    : choose([
      ["You're out of fog. Give up!", async () => { await say("moldred", "So I'm a bit crispy! I still have my RAGE! My bitter, bubbling, golden-brown RAGE!"); }],
      ["Why are you so angry?", async () => { set("knows"); await say("moldred", "The potluck. All those years ago. I was Entry 14."); await say("moldred", "The judge walked right past me. She gave the blue ribbon to a FRUIT SALAD."); await say("moldred", "I'd trade this whole empire for that ribbon. Sniff. It's the onions. I have onions."); }],
      ["I'll come back later.", async () => say("moldred", "Everybody says that to leftovers.")]]),
  "look flakeF": async h => say(h, "A flake of Moldred fell off. It's crispy, it's cheesy, it's evidence."),
  "take flakeF": async h => { set("flake"); give(h, "flake"); await say(h, "I'm holding a piece of a dictator. Mom would be so confused."); },
  "use flake moldred": async h => { await say(h, "You dropped this."); await say("moldred", "Keep it. I'm shedding. It's a whole thing."); },
  "use flower moldred": async h => say("moldred", "Garnish? NOW you garnish me? You're four hundred years late!"),
  "use ribbon moldred": async (h, s) => { if (!s.f.cactus) { await say("moldred", "WHAT? I can't see through my glorious fog! Go away, tall blur!"); return; } lose("ribbon"); return finale(h); }
};

async function ruleMenu(h) {
  await choose([
    ["“Everyone must honk politely.”", async () => { S.rule = "honk"; await say("colonel", "Whimsical! Done. Nobody could ever regret this."); await say(h, "I hear faint honking from the future."); }],
    ["“Soup is a beverage.”", async () => { S.rule = "soup"; await say("colonel", "Finally, someone brave enough to say it. Done!"); }],
    ["“When the bell rings, everybody naps.”", async () => { S.rule = "nap"; await say("colonel", "A mandatory nap? Wizard, you are a statesman. DONE! In permanent ink!"); await say(h, "I've always wanted to be a states."); }],
    ["Let me think about it.", async () => say("colonel", "Take your time. I'll be clicking this. Click. Click. Ha!")]]);
}
async function win(h) {
  await say("judge", "The crunch! The sting! The simmering resentment! It's a MASTERPIECE!"); sfx("fanfare"); set("ribbon"); give(h, "ribbon");
  await say("judge", "First place to Entry 14, the tuna surprise!"); await say(h, "Ha! Now to get this ribbon to the big cheese himself.");
}
async function finale(h) {
  await say(h, "Um. Your Moldiness? This is for you. From the potluck.");
  await say("moldred", "Is that... “First Place. Entry 14.”"); await say("moldred", "They LIKED me? They really tasted me?");
  await say(h, "She said you had notes of world domination."); await say("moldred", "That's the nicest thing anyone's ever said about my notes."); sfx("fanfare");
  await say("moldred", "I hereby cancel the Empire! Croutons, you're free! Go be in salads! Or DON'T!");
  await say("moldred", "I'm going to open a little bistro. Outdoor seating. Very dry.");
  set("won");
  await cut("lobby", "Back in the present", async () => { await say("prof", "You did it! The future is saved, and it has a bistro!"); await say("mags", "And we all learned something about leftovers."); await say("dewey", "I learned my sandwich is still in there."); await say("prof", "Your WHAT is still in my WHAT?"); sfx("thud"); await say("prof", "...Nobody open the fridge."); }, ["mags", "dewey", "gus"]);
  ending();
}

const INTRO = async () => {
  await cut("lobby", "The Snoring Moose Lodge, today", async () => {
    await say("prof", "Friends! Something terrible has happened! It involves TUNA!");
    await say("gus", "I knew it. I've been saying it for years. Tuna.");
    await say("prof", "A forgotten casserole has mutated in my Chrono-Fridge, escaped to 2285 and conquered the future!");
    await say("dewey", "Oh hey, was it in a blue dish? That's my lunch.");
    await say("mags", "So we hop in, whup a casserole, and we're home for derby practice?");
    await say("prof", "Precisely! The Chrono-Fridge is totally safe. In you go!"); sfx("zap");
    await say("prof", "...Ah. It has flung one of you to 1885 and one of you to 2285. That's on me.");
  }, ["mags", "dewey", "gus"]);
  await cut("throne", "The year 2285", async () => { await say("moldred", "Bwa ha ha! Kneel before MOLDRED! I am moist! I am mighty! I am best served at 350 degrees!"); });
  S.hero = "mags"; draw();
  await say("prof", "The fridge can still pass ITEMS between you three. Dry his fog, beat his guards, and fix his grudge!");
  await say("mags", "Boys, stay by your fridges. We're saving the future.");
};

// Ordered hint steps. Each one: done when `ok`, performed by `by`, optionally needing `item`.
const STEP = [
  { ok: s => s.f.spork, by: "gus", room: "pantry", act: "take spork", hint: "Gus should pick up the laser spork from the relic pile in 2285." },
  { ok: s => s.f.linda, by: "mags", room: "yardNow", item: "spork", act: "use linda", hint: "The laser spork fits the screws on the plywood lawn moose in today's yard." },
  { ok: s => s.f.nickel, by: "dewey", room: "parlor", act: "take sofa", hint: "Something shiny is stuck in the 1885 sofa. Dewey should pick it up." },
  { ok: s => s.f.seeds, by: "mags", room: "lobby", item: "nickel", act: "use vending", hint: "The lobby vending machine only takes an 1885 nickel." },
  { ok: s => s.f.lindaPlaced, by: "dewey", room: "yardOld", item: "linda", act: "use kevin", hint: "Kevin the moose is lonely. Introduce him to a certain plywood lady." },
  { ok: s => s.f.planted, by: "dewey", room: "yardOld", item: "seeds", act: "use patch", hint: "Plant the thirsty cactus in 1885, so it has 400 years to grow." },
  { ok: s => s.f.bucket, by: "dewey", room: "yardOld", act: "take bucket", hint: "That little cactus needs water. Dewey should grab the bucket at the well." },
  { ok: s => s.f.cactus || has("water"), by: "dewey", room: "yardOld", item: "bucket", act: "use well", hint: "Fill the bucket at the well in 1885." },
  { ok: s => s.f.cactus, by: "dewey", room: "yardOld", item: "water", act: "use patch", hint: "Pour the water on the planted seeds." },
  { ok: s => s.f.pen, by: "mags", room: "lobby", act: "take pen", hint: "The Colonel's quill is dry. There's a modern pen on today's front desk." },
  { ok: s => s.f.penGiven, by: "dewey", room: "parlor", item: "pen", act: "use colonel", hint: "Give the pen to the Colonel in 1885 so he can rewrite Rule 7." },
  { ok: s => s.rule === "nap", by: "dewey", room: "parlor", act: "talk colonel", hint: "The crouton guard wants a nap. Have the Colonel write a rule about naps." },
  { ok: s => s.f.bell, by: "mags", room: "lobby", act: "take bell", hint: "Everybody naps when the bell rings, so you need the bell from today's front desk." },
  { ok: s => s.f.asleep, by: "gus", room: "pantry", item: "bell", act: "use guard", hint: "Ring the desk bell at the crouton guard in 2285." },
  { ok: s => s.f.flake, by: "gus", room: "throne", act: "take flakeF", hint: "Moldred is flaking. Gus should pick up the piece on the throne room floor." },
  { ok: s => s.f.jflake, by: "mags", room: "yardNow", item: "flake", act: "use judge", hint: "Let the potluck judge taste the flake of Moldred." },
  { ok: s => s.f.johns, by: "dewey", room: "yardOld", act: "take johns", hint: "You need something thick to handle a cactus. Check the 1885 clothesline." },
  { ok: s => s.f.flower, by: "mags", room: "yardNow", item: "johns", act: "use patch", hint: "Use the long johns as an oven mitt to grab the flower off today's cactus." },
  { ok: s => s.f.jflower, by: "mags", room: "yardNow", item: "flower", act: "use judge", hint: "The judge wants a garnish. Give her the cactus flower." },
  { ok: s => s.f.won, by: "gus", room: "throne", item: "ribbon", act: "use moldred", hint: "Give Moldred the one thing he always wanted: the blue ribbon." }
];
const GOALS = [["Dry out the fog", s => s.f.cactus], ["Get past the guard", s => s.f.asleep], ["Settle the grudge", s => s.f.won]];
