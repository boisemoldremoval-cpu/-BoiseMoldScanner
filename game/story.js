// The story as data: rooms, items, rules (what happens when) and the hint steps.
// The engine (engine.js) provides say, give, lose, set, cut, choose, sfx, gag and pull.
"use strict";

const HERO = {
  mags: { name: "Mags", full: "Mags Thunderbun", era: "Today", home: "lobby", col: "#ff4f9a" },
  dewey: { name: "Dewey", full: "Dewey Dibble", era: "1885", home: "parlor", col: "#ffb52e" },
  gus: { name: "Gus", full: "Gus Pickler", era: "2285", home: "pantry", col: "#6fdc7a" }
};
const NAMES = { prof: "Professor Flapjack", colonel: "Colonel Snoremoose", judge: "Judge Crumbsworth", guard: "Crouton Guard", moldred: "Moldred", kevin: "Kevin", linda: "Linda", otto: "Ottoline Fuse", goose: "Gerald the goose", insp: "Inspector Sniffwick", docent: "DOCENT-5", cling: "Chancellor Clingwrap" };

const ITEM = {
  spork: ["dead laser spork", "Half spoon, half fork, half laser. The battery is flat. It takes lightning, any size."],
  spork2: ["charged laser spork", "It hums! Screwdriver settings include star, triangle and frowny face."],
  jar: ["empty jar", "Label says “Lightning goes here.” It's still warm from the goose."],
  zapjar: ["jar of lightning", "Fresh squeezed. Do not shake. I shook it. Do not shake."],
  coffee: ["mug of lodge coffee", "Black, bottomless, and technically classified as a solid."],
  autograph: ["Colonel's autograph", "“To Bob.” Nobody here is named Bob."],
  sock: ["holy sock", "One red gym sock. Bright, stretchy, and four hundred years unwashed."],
  syrup: ["pancake goop", "It isn't legally syrup. Sticks to everything, including the concept of time."],
  sticky: ["sticky red sock", "Bright red and horribly sticky. You could never lose the end of this."],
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

// Spot coordinates are local; `o` shifts a spot sideways into the 1280-wide room.
// x/y is where the hero stands to use it, z is its depth for drawing order.
const ROOM = {
  lobby: { era: "Today", name: "Lodge lobby", spots: [
    { id: "yard", name: "yard door", o: 20, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#19a5a0", "YARD") },
    { id: "rules", name: "House Rules", o: 130, x: 440, y: 392, box: [398, 80, 98, 136], v: "look", art: s => ART.rules(s.rule) },
    { id: "portrait", name: "founder's portrait", o: 90, x: 570, y: 392, box: [524, 84, 96, 124], v: "look", art: s => ART.portrait(s) },
    { id: "desk", name: "front desk", o: 130, x: 280, y: 396, box: [176, 256, 214, 116], v: "look", art: () => ART.desk() },
    { id: "pen", name: "pen", o: 130, x: 230, y: 392, box: [196, 188, 50, 62], v: "take", if: s => !s.f.pen, art: () => G(196, 188, .95, ICON.pen) },
    { id: "bell", name: "desk bell", o: 130, x: 330, y: 392, box: [312, 196, 60, 54], v: "take", if: s => !s.f.bell, art: () => G(312, 194, .95, ICON.bell) },
    { id: "vending", name: "antique vending machine", o: 172, x: 710, y: 396, box: [660, 128, 108, 244], v: "look", art: () => ART.vending() },
    { id: "kitchen", name: "kitchen door", o: 944, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#d8274a", "KITCHEN") },
    { id: "prof", name: NAMES.prof, x: 640, y: 424, v: "talk", actor: ["prof", 756, 404, .95] },
    { id: "fridge", name: "Chrono-Fridge", o: 326, x: 790, y: 398, box: [784, 66, 140, 306], v: "use", art: () => fridgeArt("now") }] },
  kitchen: { era: "Today", name: "Lodge kitchen", spots: [
    { id: "back", name: "lobby door", o: 0, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#d8274a", "LOBBY") },
    { id: "stove", name: "stove", x: 300, y: 398, box: [206, 236, 184, 136], v: "look", art: () => ART.stove() },
    { id: "soup", name: "suspicious soup", x: 300, y: 392, box: [232, 150, 124, 78], v: "look", art: () => ART.soup() },
    { id: "counter", name: "counter", x: 600, y: 396, box: [462, 256, 324, 116], v: "look", art: () => ART.counter() },
    { id: "coffee", name: "coffee maker", x: 540, y: 394, box: [496, 158, 72, 92], v: "take", art: s => ART.maker(s) },
    { id: "syrup", name: "shelf of sauces", x: 700, y: 394, box: [632, 140, 146, 68], v: "take", art: s => ART.shelf(s) },
    { id: "insp", name: NAMES.insp, x: 520, y: 430, if: s => !s.f.insp, v: "talk", actor: s => ["insp", 650, 414, 1, s.f.inspNap] },
    { id: "pans", name: "window", x: 930, y: 392, box: [840, 60, 176, 180], v: "look" }] },
  yardNow: { era: "Today", name: "Lodge yard, potluck day", spots: [
    { id: "door", name: "lodge door", x: 95, y: 396, box: [30, 170, 94, 200], v: "use" },
    { id: "linda", name: "plywood lawn moose", o: 60, x: 215, y: 424, if: s => !s.f.linda, v: "look", actor: ["linda", 300, 400, .95] },
    { id: "patch", name: s => s.f.cactus ? "extremely thirsty cactus" : "patch of dirt", o: 130, x: 400, y: 424, z: 408, box: s => s.f.cactus ? [420, 160, 176, 250] : [440, 366, 140, 52], v: "look", art: s => ART.patchNow(s) },
    { id: "judge", name: NAMES.judge, o: 240, x: 590, y: 424, v: "talk", actor: ["judge", 690, 402, 1.05] },
    { id: "table", name: "potluck table", o: 280, x: 830, y: 424, box: [700, 186, 254, 194], v: "look", art: s => ART.table(s) }] },
  parlor: { era: "1885", name: "Lodge parlor", spots: [
    { id: "yard", name: "yard door", o: 20, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#c98544", "YARD") },
    { id: "sofa", name: "lumpy sofa", o: 60, x: 250, y: 396, box: [148, 204, 214, 164], v: "look", art: s => ART.sofa(s) },
    { id: "fire", name: "fireplace", o: 110, x: 466, y: 396, box: [388, 146, 156, 220], v: "look", art: () => ART.fire() },
    { id: "goose", name: NAMES.goose, x: 940, y: 424, if: s => s.f.goose, v: "talk", actor: ["goose", 940, 400, .9] },
    { id: "colonel", name: NAMES.colonel, o: 140, x: 530, y: 408, z: 370, v: "talk", actor: ["colonel", 652, 372, .95] },
    { id: "writing", name: "unfinished House Rules", o: 140, x: 560, y: 408, z: 376, box: [548, 274, 214, 102], v: "look", art: () => ART.writing() },
    { id: "cellar", name: "cellar door", o: 944, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#7a5a3a", "CELLAR") },
    { id: "fridge", name: "Chrono-Icebox", o: 326, x: 790, y: 398, box: [784, 84, 140, 288], v: "use", art: () => fridgeArt("old") }] },
  cellar: { era: "1885", name: "Ottoline's laboratory", spots: [
    { id: "back", name: "parlor stairs", o: 20, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#7a5a3a", "UP") },
    { id: "barrels", name: "pickle barrels", x: 290, y: 398, box: [205, 270, 165, 102], v: "look" },
    { id: "machine", name: "lightning machine", x: 600, y: 398, box: [540, 130, 200, 242], v: "look", art: s => ART.machine(s) },
    { id: "otto", name: NAMES.otto, x: 690, y: 428, v: "talk", actor: s => ["otto", 810, 402, 1, s.f.awake] },
    { id: "crate", name: s => s.f.goose ? "goose-free crate" : "crate", x: 900, y: 430, z: 408, box: [896, 340, 122, 68], v: "look", art: s => ART.crate(s) },
    { id: "jar", name: "empty jar", x: 900, y: 430, z: 409, box: [930, 290, 62, 60], if: s => s.f.goose && !s.f.jar, v: "take" },
    { id: "goose", name: NAMES.goose, x: 890, y: 432, z: 410, if: s => !s.f.goose, v: "talk", actor: ["goose", 960, 350, 1.05] }] },
  yardOld: { era: "1885", name: "Lodge yard, brand new", spots: [
    { id: "door", name: "lodge door", x: 95, y: 396, box: [30, 170, 94, 200], v: "use" },
    { id: "johns", name: "red long johns", o: 80, x: 325, y: 392, z: 373, box: [276, 172, 104, 98], if: s => !s.f.johns, v: "take" },
    { id: "line", name: "clothesline", o: 80, x: 300, y: 392, z: 372, box: [214, 150, 186, 70], v: "look", art: s => ART.line(s) },
    { id: "patch", name: s => s.f.planted ? "thirsty little sprout" : "patch of soft dirt", o: 160, x: 410, y: 430, z: 384, box: [430, 372, 160, 62], v: "look", art: s => ART.patch(s) },
    { id: "well", name: "wishing well", o: 280, x: 790, y: 420, box: [800, 140, 152, 238], v: "look", art: s => ART.well(s) },
    { id: "bucket", name: "bucket", o: 280, x: 800, y: 420, z: 381, box: [848, 226, 60, 58], if: s => !s.f.bucket, v: "take" },
    { id: "linda", name: "Linda", o: 200, x: 600, y: 424, if: s => s.f.lindaPlaced, v: "look", actor: ["linda", 640, 380, .72] },
    { id: "kevin", name: "Kevin the moose", o: 160, x: s => s.f.lindaPlaced ? 700 : 390, y: 432, v: "talk", actor: s => ["kevin", s.f.lindaPlaced ? 780 : 510, s.f.lindaPlaced ? 392 : 412, s.f.lindaPlaced ? .85 : 1.05] }] },
  pantry: { era: "2285", name: "Dungeon pantry", spots: [
    { id: "exit", name: "throne room door", o: 20, x: 140, y: 392, box: [52, 88, 160, 278], v: "use", art: s => ART.exitF(s) },
    { id: "relics", name: "pile of ancient relics", o: 120, x: 430, y: 402, box: [330, 290, 180, 84], v: "look", art: s => ART.relics(s) },
    { id: "spork", name: "laser spork", o: 120, x: 430, y: 402, z: 377, box: [396, 262, 62, 58], if: s => !s.f.spork, v: "take" },
    { id: "window", name: "window", o: 120, x: 630, y: 392, box: [556, 86, 154, 124], v: "look" },
    { id: "cans", name: "shelf of goo", o: 120, x: 645, y: 392, box: [560, 218, 170, 122], v: "look" },
    { id: "museum", name: "museum door", o: 924, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#3a6ad0", "MUSEUM") },
    { id: "guard", name: NAMES.guard, o: 40, x: 340, y: 424, v: "talk", actor: s => ["guard", s.f.asleep ? 272 : 200, 404, 1.05, s.f.asleep] },
    { id: "fridge", name: "Chrono-Pod", o: 326, x: 790, y: 398, box: [794, 68, 122, 304], v: "use", art: () => fridgeArt("new") }] },
  museum: { era: "2285", name: "Museum of Squishy Humans", spots: [
    { id: "back", name: "pantry door", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#3a6ad0", "PANTRY") },
    { id: "statue", name: "statue", x: 300, y: 424, box: [222, 120, 158, 252], v: "look", art: () => ART.statue() },
    { id: "cart", name: "extinct predator", x: 560, y: 424, box: [466, 226, 190, 146], v: "look", art: () => ART.cart() },
    { id: "lovers", name: "famous painting", x: 740, y: 424, box: [744, 84, 172, 102], v: "look" },
    { id: "sock", name: "holy sock", x: 830, y: 428, box: [768, 210, 110, 162], v: "look", art: s => ART.sockcase(s) },
    { id: "docent", name: NAMES.docent, x: 960, y: 430, v: "talk", actor: ["docent", 1070, 408, 1] }] },
  throne: { era: "2285", name: "Throne room of Moldred", spots: [
    { id: "exit", name: "pantry door", o: 0, x: 90, y: 392, box: [30, 66, 116, 300], v: "use", art: () => doorArt(88, "#7a5a9a", "PANTRY") },
    { id: "humid", name: "Moist-O-Matic 9000", o: 70, x: 330, y: 402, box: [186, 160, 128, 212], v: "look", art: s => ART.humid(s) },
    { id: "cactus", name: "colossal cactus", o: 70, x: 420, y: 402, box: [380, 60, 130, 306], if: s => s.f.cactus, v: "look", art: s => G(432, 372, 1.45, cactus(1, 0)) },
    { id: "moldred", name: "Moldred the Magnificent", o: 210, x: 470, y: 440, z: 392, v: "talk", actor: s => ["moldred", 690, 382, s.f.cactus ? .86 : 1.05, s.f.cling ? "wrap" : s.f.cactus] },
    { id: "cling", name: NAMES.cling, x: s => s.f.cling ? 960 : 1000, y: 446, v: "talk", actor: s => ["cling", s.f.cling ? 1076 : 1120, s.f.cling ? 428 : 410, s.f.cling ? 1.12 : .95, s.f.tab && "tab"] },
    { id: "flakeF", name: "crispy flake", o: 40, x: 500, y: 440, z: 420, box: [518, 408, 56, 52], if: s => s.f.cactus && !s.f.flake, v: "take", art: () => ART.flakeF() }] }
};

const RULES = { wander: "Nobody shall wander about. Sit down.", honk: "All staff shall honk politely every few words.", soup: "Soup is a beverage. This is not up for debate.", nap: "When the bell rings, everybody naps. Immediately." };

// "verb target" and "use item target". `h` is the acting hero.
const DO = {
  // ---------- TODAY
  "use yard": h => go(h === "mags" ? "yardNow" : "yardOld", 170),
  "use kitchen": () => go("kitchen", 170), "use cellar": () => go("cellar", 190), "use museum": () => go("museum", 190),
  "use back": h => go({ mags: "lobby", dewey: "parlor", gus: "pantry" }[h], { mags: 990, dewey: 990, gus: 970 }[h]),
  "look back": async (h, s) => say(h, "That's where I came in. I recognize the hinges."),
  "use door": h => go(h === "mags" ? "lobby" : "parlor", 180),
  "look yard": async (h, s) => say(h, "It leads to the great outdoors. Which is outdoors, but great."),
  "look door": async (h, s) => say(h, "The door to the Snoring Moose Lodge. Slightly crooked, like everything here."),
  "look fridge": async (h, s) => say(h, { mags: "A two-door fridge with a time machine inside. It also makes ice. Tuesday's ice.", dewey: "An icebox full of time. I put my sandwich in and it became a memory.", gus: "The way home, and it's stuck on “leftovers only.” Items fit. Guses don't." }[h]),
  "talk fridge": async (h, s) => { await say(h, "Hello? Anyone in there?"); const o = Object.keys(HERO).filter(k => k !== h); await say(h, `I can hear ${HERO[o[0]].name} and ${HERO[o[1]].name} breathing on the other end. It's oddly soothing.`); },
  "use fridge": async (h, s) => say(h, "I can send things to the others through this. Or I just drop the item on their picture. Magnets!"),
  "look desk": async (h, s) => say(h, "Gus's desk. He labeled the drawers “Worries,” “More worries” and “Mints.”"),
  "use desk": async (h, s) => say(h, "I opened a drawer. It was full of worries. I closed it again."),
  "look pen": async (h, s) => say(h, "A regular ballpoint pen. Bet somebody in 1885 would lose their mind over it."),
  "take pen": async (h, s) => { set("pen"); give(h, "pen"); await say(h, "Mine now. That's how pens work."); },
  "look bell": async (h, s) => say(h, "The front desk bell. One ding and the whole lodge used to come running."),
  "use bell": async (h, s) => { sfx("bell"); gag("ding"); await say(h, "DING!"); await say("prof", "I'm awake! I'm a doctor! What year is it?"); },
  "take bell": async (h, s) => { set("bell"); give(h, "bell"); sfx("bell"); await say(h, "It dinged in my pocket. This is going to be annoying, and I'm thrilled."); },
  "look rules": async (h, s) => { await say(h, "The original House Rules, handwritten by the founder in 1885. Rule 7 says:"); await say(h, `“${RULES[s.rule]}”`); if (s.rule !== "nap") await say(h, "People have followed these for centuries. Whatever he wrote back then really sticks."); },
  "take rules": async (h, s) => say(h, "They're glued to the wall. If I want a different rule, somebody has to change it in 1885."),
  "look portrait": async (h, s) => { if (s.f.johns) gag("barrel"); return say(h, s.f.johns ? "Colonel Snoremoose, founder. He's wearing a barrel. Was he always wearing a barrel?" : "Colonel Thaddeus P. Snoremoose, our founder. The mustache had its own mailbox."); },
  "look vending": async (h, s) => say(h, "“Accepts nickels from 1885 ONLY.” Terrible business model. It still has one packet of cactus seeds."),
  "use vending": async (h, s) => { sfx("thud"); shake(); gag("hip"); await say(h, "I gave it the ol' hip check. It gave me one back. It wants a real 1885 nickel."); },
  "use nickel vending": async (h, s) => { lose("nickel"); sfx("coin"); set("seeds"); give(h, "seeds"); await say(h, "Extremely Thirsty Cactus seeds! It even gave me change. In buttons."); },
  "look prof": async (h, s) => say(h, "Professor Philomena Flapjack. Forty patents, zero of them for anything safe."),
  "talk prof": (h, s) => choose([
    ["What do we have to do again?", async () => { await say("prof", "Moldred the casserole rules the year 2285! Two things keep him on that throne, and one thing keeps him angry."); await say("prof", "One: his FOG. Mold adores damp. Dry that place out!"); await say("prof", "Two: his CROUTON GUARD. They obey the House Rules to the letter."); await say("prof", "Three: his GRUDGE. He never won a ribbon at the potluck. He's been stewing for centuries."); }],
    ["Give me a hint, Professor.", () => hint()],
    ["How did a casserole get so powerful?", async () => { await say("prof", "Someone left tuna surprise in my Chrono-Fridge. For eleven months. Next to the plutonium."); await say(h, "Who does that?"); await say("prof", "There was a sticky note. It said “Dewey's. Do not throw out.”"); }],
    ["What's with the hair?", async () => { await say("prof", "Science happened to it."); await say("prof", "Twice."); }],
    ["Never mind.", async () => say("prof", "Hurry! Time is running out. And in. And slightly sideways.")]]),
  "look patch": async (h, s) => { if (h === "mags") return s.f.cactus ? say(h, s.f.flower ? "140 years old and still thirsty. Somebody hide the sprinklers." : "A 140-year-old cactus! With a gorgeous flower on top. And about nine thousand needles.") : say(h, "A dirt patch with a sign that says “DIRT.” If only somebody had planted something here a long, long time ago.");
    if (s.f.cactus) return say(h, "I planted a baby! It already drank the bucket. And my tea."); if (s.f.planted) return say(h, "The seeds are in. They're making tiny slurping noises. They want water."); return say(h, s.f.lindaPlaced ? "Soft, warm, moose-shaped dirt. Perfect for planting something." : "The softest dirt in the territory. There's a moose on it."); },
  "take patch": async (h, s) => { if (h === "mags" && s.f.cactus && !s.f.flower) { sfx("ouch"); return say(h, "YOW! OW! It bit me! I need something thick to grab that flower with."); } return say(h, "I'm not putting that in my pocket. I have standards. Two of them."); },
  "use johns patch": async (h, s) => { if (h !== "mags") return say(h, "It's dirt. It doesn't need pants."); if (!s.f.cactus) return say(h, "The dirt is fine without underwear."); if (s.f.flower) return say(h, "I already got the flower. We parted as equals."); lose("johns"); set("flower"); give(h, "flower"); await say(h, "Come to mama! One cactus flower, zero stab wounds."); await say(h, "The long johns are mostly holes now. A hero's death."); },
  "look linda": async (h, s) => { if (h === "mags") { await say(h, "A plywood lawn moose. Name tag says “Linda.” She's got it going on, for lumber."); return say(h, "She's screwed to the lawn. I'd need some kind of tool. A weird one from the future, by the look of those screws."); } return say(h, "They're so happy. He hasn't noticed she's a plank. Love is blind and also nearsighted."); },
  "take linda": async (h, s) => say(h, h === "mags" ? "She won't budge! Those screws have a star, a triangle and a frowny face on them." : "I can't break up Kevin and Linda. I'm the ring bearer."),
  "talk linda": async (h, s) => { await say(h, "Hey, girl."); await say("linda", "..."); await say(h, "Strong, silent type. Respect."); },
  "use spork linda": async (h, s) => say(h, "The bit fits, but the battery's flat. This thing needs a jolt. Like, a sky-sized jolt."),
  "use spork2 linda": async (h, s) => { lose("spork2"); sfx("zap"); set("linda"); give(h, "linda"); await say(h, "The laser spork fits! Righty-tighty, lefty-LASERY."); await say(h, "She folded right into my apron. The spork melted. Worth it."); },
  "look judge": async (h, s) => say(h, "Judge Blanche Crumbsworth. She once made a wedding cake cry."),
  "talk judge": (h, s) => s.f.ribbon ? say("judge", "I have given my ribbon. I shall never feel joy again. Good day!") : choose([
    ["How do I win that blue ribbon?", async () => { await say("judge", "Bring me a dish with HISTORY. Something aged. Something with a personality!"); await say("judge", "And it must have a GARNISH. A dish without a garnish is just a pile."); }],
    ["Remember a tuna surprise casserole?", async () => { await say("judge", "Entry 14! I skipped it. It was beige, and it blinked at me."); await say(h, "You skipped it? You have no idea what you started."); await say("judge", "Bring me a fresh sample, properly garnished, and I may reconsider."); }],
    ["Nice hat. Is that a salad?", async () => { await say("judge", "It is a hat, a salad AND a retirement plan."); }],
    ["Bye, Your Honor.", async () => say("judge", "Chew with purpose, child.")]]),
  "use flake judge": async (h, s) => { lose("flake"); set("jflake"); await say("judge", "Crunch. Hmm! Aged. Vengeful. Notes of tuna and world domination!"); if (s.f.jflower) return win(h); await say("judge", "But it's NAKED! Where is the garnish? Something floral! Something dangerous!"); },
  "use flower judge": async (h, s) => { lose("flower"); set("jflower"); await say("judge", "A blossom that stings the tongue! THAT is a garnish!"); if (s.f.jflake) return win(h); await say("judge", "But a garnish needs a dish, dear. Bring me something with a grudge."); },
  "look table": async (h, s) => say(h, "Jell-O with a hot dog in it. A cheese ball that looks like my uncle. It's a strong year."),
  "take table": async (h, s) => say(h, "I made half of this. I know better."),
  // ---------- 1885
  "look sofa": async (h, s) => say(h, s.f.nickel ? "The couch has given all it can give." : "Something shiny is stuck between the cushions. It's winking at me."),
  "take sofa": async (h, s) => { if (s.f.nickel) return say(h, "All that's left is a cracker. It's still good. I ate it."); set("nickel"); give(h, "nickel"); sfx("coin"); await say(h, "A nickel! In 1885 money that's a horse and a hat."); },
  "use sofa": (h, s) => DO["take sofa"](h, s),
  "look fire": async (h, s) => say(h, "I told it a scary story. Now it's flickering."),
  "use fire": async (h, s) => { gag("fireball"); return say(h, "I cast FIREBALL. It was already on fire. Still counts."); },
  "talk fire": async (h, s) => say(h, "Crackle, crackle. Hee hee. It gets me."),
  "look writing": async (h, s) => { await say(h, "“House Rules of the Snoring Moose Lodge.” Rule 6 is “No horses in the bathtub. Again.” Rule 7 says:"); await say(h, `“${RULES[s.rule]}”`); },
  "take writing": async (h, s) => say("colonel", "Unhand my rules, sir! Those are binding FOREVER!"),
  "look colonel": async (h, s) => say(h, s.f.johns ? "The Colonel. He seems a bit drafty today." : "A real live founder. The mustache is doing most of the work."),
  "talk colonel": (h, s) => {
    if (s.f.penGiven) return choose([
      ["Let's change Rule 7.", () => ruleMenu(h)],
      ...(s.f.autograph ? [] : [["Can I have your autograph?", async () => { set("autograph"); give(h, "autograph"); await say("colonel", "At last, recognition! There. “To Bob.”"); await say(h, "I'm Dewey."); await say("colonel", "And now you're holding Bob's autograph. Funny old world."); }]]),
      ["What's wrong with your goose?", async () => { await say("colonel", s.f.goose ? "Gerald has forgiven me! One polite honk and he came right upstairs." : "Gerald? He sits in the cellar and won't forgive me. I never once honked back."); }],
      ["Carry on, Colonel.", async () => say("colonel", "I shall! I don't know how to stop!")]]);
    return choose([
      ["What are you writing?", async () => { await say("colonel", "The House Rules! They shall be obeyed for four hundred years, or until lunch."); await say("colonel", "But I despise Rule 7. I'd change it, only my quill is dry and my goose is no longer speaking to me."); await say(h, "So you need something new to write with."); }],
      ["I'm a wizard.", async () => { await say("colonel", "Splendid! We have a wizard discount. It's nothing."); await say(h, "I'll take it."); }],
      ["Is that moose outside yours?", async () => { await say("colonel", "Kevin belongs to no man. He stands on that one spot because he is LONELY."); await say("colonel", "Find him a lady moose and he'd follow her anywhere. Sadly, they're all in Canada."); }],
      ["Farewell, tiny general.", async () => say("colonel", "I'm a full-sized colonel!")]]); },
  "use pen colonel": async (h) => { lose("pen"); set("penGiven"); await say("colonel", "A quill with no feather? It CLICKS? By my mustache!"); await say(h, "It's from the future. Or the office supply store. Same thing."); await say("colonel", "Now I can rewrite Rule 7! Wizard, what should it say?"); return ruleMenu(h); },
  "use johns colonel": async (h, s) => { await say("colonel", "Are those my...?"); await say(h, "Nope. These are wizard pants."); },
  "use bell colonel": async (h, s) => { sfx("bell"); await say("colonel", s.rule === "nap" ? "ZZZzzz... huh? Excellent rule. Works on me, too." : "What a delightful ding! Somebody ought to make a rule about it."); },
  "look johns": async (h, s) => say(h, "The Colonel's long johns. Fireproof, bearproof, and I bet needle-proof."),
  "take johns": async (h, s) => { set("johns"); give(h, "johns"); await say(h, "Still warm! From the sun. I hope from the sun."); },
  "look line": async (h, s) => say(h, "Laundry day. In 1885 that's once a year, so it's kind of a festival."),
  "look well": async (h, s) => { gag("wish"); return say(h, "I wished for a sandwich. Nothing yet. I'll check back."); },
  "use well": async (h, s) => say(h, s.f.bucket ? "I yelled “echo!” and it said “who's asking?”" : "There's a bucket right there. I should grab it."),
  "look bucket": async (h, s) => say(h, "That's a good bucket. You can tell by the bucket."),
  "take bucket": async (h, s) => { set("bucket"); give(h, "bucket"); await say(h, "I have a bucket. My powers grow."); },
  "use bucket well": async (h, s) => { lose("bucket"); give(h, "water"); sfx("splash"); await say(h, "Sploosh! I summoned water. From the water place."); },
  "look kevin": async (h, s) => say(h, s.f.lindaPlaced ? "Look at him. He's writing her poetry. It's all about bark." : "A big, sad moose. He's standing on the best dirt in the whole yard."),
  "talk kevin": async (h, s) => { await say(h, "Hey, big guy. What's up?"); if (s.f.lindaPlaced) { await say("kevin", "She GETS me."); return say(h, "She really does, buddy."); } await say("kevin", "I'm lonely. I shall stand here until I am not lonely."); await say(h, "Fair."); },
  "use kevin": async (h, s) => { sfx("thud"); await say(h, "Hnnngh! He weighs as much as two mooses."); await say("kevin", "I am one moose. That was hurtful."); },
  "use linda kevin": async (h, s) => { lose("linda"); await say(h, "Kevin, this is Linda. She's quiet, she's outdoorsy, she's half an inch thick."); await say("kevin", "Those eyes. Well, that eye. HELLO, LINDA."); await stroll("kevin", 270); sfx("fanfare"); set("lindaPlaced"); await say(h, "He moved! And under him: the softest dirt I ever saw."); },
  "use linda patch": (h, s) => s.f.lindaPlaced ? say(h, "She's taken.") : DO["use linda kevin"](h, s),
  "use seeds patch": async (h, s) => { if (h !== "dewey") return say(h, "I could plant it now, but it'd take over a century to get big. Better if somebody got a head start."); if (!s.f.lindaPlaced) { await say(h, "I can't plant anything there. There's a moose on it."); return say("kevin", "A LONELY moose."); } lose("seeds"); set("planted"); await say(h, "Goodnight, tiny cactus. Grow big and drink everything."); await say(h, "It's making slurpy noises. I think it's thirsty."); },
  "use water patch": async (h, s) => {
    if (h !== "dewey") return say(h, "It's dirt. Now it's mud. Now it's dirt again."); if (!s.f.planted) return say(h, "If I water it now I just get mud. Which I love, but we're on a mission.");
    lose("water"); sfx("splash"); set("cactus"); await say(h, "Drink up, little guy. You've got four hundred years to go.");
    await cut("throne", "Meanwhile, 400 years later", async () => { sfx("thud"); await say("moldred", "Bwa ha ha! Damp! Deliciously damp! Nothing can... what is that SLURPING?"); await say("moldred", "My FOG! It's drinking my beautiful FOG! I'm getting CRISPY!"); });
    await say(h, "I feel like I helped."); },
  // ---------- 2285
  "look exit": async (h, s) => say(h, room() === "throne" ? "Back to the pantry. I never thought I'd miss it." : s.f.asleep ? "The throne room. It's right there. I could go in. I could also not. Those are both options." : "The throne room is behind that door. The door is behind that crouton."),
  "use exit": async (h, s) => { if (room() === "throne") return go("pantry", 390); if (s.f.asleep) return go("throne", 170); await say("guard", `HALT! House Rule 7: “${RULES[s.rule]}”`); if (s.rule === "honk") await say("guard", "HONK. You may not HONK pass. HONK."); return say(h, "Sorry! Sorry. I'll just be over here, being imprisoned."); },
  "look guard": async (h, s) => say(h, s.f.asleep ? "Out cold. He's snoring crumbs." : "Eight feet of stale bread with a pitchfork. I'm allergic to both."),
  "talk guard": async (h, s) => {
    if (s.f.asleep) return say("guard", "Zzz... five more minutes, mama baguette...");
    if (s.rule === "honk") { gag("honk"); await say("guard", "HONK! What do HONK you want? HONK!"); await say(h, "This is so much worse. Dewey, please pick a different rule."); return; }
    if (s.rule === "soup") { await say("guard", "Soup is a beverage. I fear beverages. It's a crouton thing."); return say(h, "That's sad, but he's still blocking the door."); }
    if (s.rule === "nap") { await say("guard", "Rule 7 says we nap when the bell rings. Beautiful rule. But we haven't got a bell."); return say(h, "A bell, you say. Like the one on my old desk?"); }
    await say("guard", "We Croutons obey the ancient House Rules. Written in 1885! PERFECT and UNCHANGING!"); await say(h, "What if one of them changed?"); await say("guard", "Then we would obey THAT. Oh, how I wish there were one about naps. I've been awake since I was toasted."); },
  "use bell guard": async (h, s) => { sfx("bell"); await say(h, "Ding?"); if (s.rule !== "nap") return say("guard", "Nice bell. If there were a House Rule about bells, I'd be doing it right now."); lose("bell"); await say("guard", "THE BELL! Rule 7! Everybody n... na... zzzzzz."); set("asleep"); anim("guard", "flop"); sfx("thud"); await say(h, "It worked. Something I did worked! Quick, nobody look at me."); },
  "use spork guard": async (h, s) => { await say("guard", "Is that a WEAPON?"); await say(h, "It's a utensil! It's a utensil! Please don't fork me!"); },
  "look relics": async (h, s) => say(h, "Relics of the ancient world: a toaster, a VCR, and somebody's gym shoe. The matching sock is in the museum."),
  "take relics": async (h, s) => say(h, "The toaster growled. I'm leaving the toaster alone."),
  "look spork": async (h, s) => say(h, "A laser spork. Screwdriver settings include star, triangle and frowny face. Battery light says “lol, no.”"),
  "take spork": async (h, s) => { set("spork"); give(h, "spork"); sfx("zap"); await say(h, "I got it! The battery is dead, which is honestly how I like my lasers."); },
  "look window": async (h, s) => say(h, s.f.cactus ? "Blue sky! And a cactus the size of a bank. I feel weirdly proud." : "Fog, mold, more fog. The forecast says “moist, forever.”"),
  "look cans": async (h, s) => say(h, "“PEAS?”, “GOO” and “PEAS!” I don't trust how excited that last one is."),
  "take cans": async (h, s) => { gag("goo"); return say(h, "The goo waved at me. I waved back. That's as far as this goes."); },
  "look humid": async (h, s) => say(h, s.f.cactus ? "The dial says “DRY AS TOAST.” It's making a sad little wheeze." : "The Moist-O-Matic 9000. It's bolted down and stuck on “SWAMP.” Something would have to drink all this fog."),
  "use humid": async (h, s) => { if (s.f.cactus) return say(h, "It's empty. The cactus even drank the instruction manual."); sfx("zap"); await say(h, "I pressed “off.” It pressed me back. This needs something bigger. And thirstier."); },
  "look cactus": async (h, s) => say(h, "Four hundred years old and through the ceiling. It winked at me. I'm going to be thinking about that."),
  "take cactus": async (h, s) => { sfx("ouch"); gag("hug"); await say(h, "Ow! Why did I do that? Why do I do anything?"); },
  "talk cactus": async (h, s) => { await say(h, "Thank you for your service."); await say(h, "It's slurping. I think that means “you're welcome.”"); },
  "look moldred": async (h, s) => say(h, s.f.cactus ? "He's gone all crispy. He looks smaller. And kind of hurt, honestly." : "A tuna casserole the size of a van, wearing a crown. I shouldn't have skipped lunch. I should never have lunch again."),
  "take moldred": async (h, s) => { await say("moldred", "DO NOT TOUCH THE CRUST."); await say(h, "Sorry, Your Tunaness!"); },
  "talk moldred": (h, s) => !s.f.cactus ? choose([
      ["Please stop ruling the world?", async () => { await say("moldred", "NEVER! While my fog is thick, I am INVINCIBLE! And MOIST!"); gag("moist"); await say(h, "Nobody likes that word."); await say("moldred", "MOIST!"); }],
      ["Is that a crown or a jar lid?", async () => { await say("moldred", "It is a crown! It ALSO opens pickles."); }],
      ["I'm just looking for the bathroom.", async () => { await say("moldred", "In MY empire, everything is damp. Use your imagination."); await say(h, "I will be leaving now."); }]])
    : choose([
      ["You're out of fog. Give up!", async () => { await say("moldred", "So I'm a bit crispy! I still have my RAGE! My bitter, bubbling, golden-brown RAGE!"); }],
      ["Why are you so angry?", async () => { set("knows"); await say("moldred", "The potluck. All those years ago. I was Entry 14."); await say("moldred", "The judge walked right past me. She gave the blue ribbon to a FRUIT SALAD."); await say("moldred", "I'd trade this whole empire for that ribbon. Sniff. It's the onions. I have onions."); }],
      ["I'll come back later.", async () => say("moldred", "Everybody says that to leftovers.")]]),
  "look flakeF": async (h, s) => say(h, "A flake of Moldred fell off. It's crispy, it's cheesy, it's evidence."),
  "take flakeF": async (h, s) => { set("flake"); give(h, "flake"); await say(h, "I'm holding a piece of a dictator. Mom would be so confused."); },
  "use flake moldred": async (h, s) => { await say(h, "You dropped this."); await say("moldred", "Keep it. I'm shedding. It's a whole thing."); },
  "use flower moldred": async (h, s) => say("moldred", "Garnish? NOW you garnish me? You're four hundred years late!"),
  "use ribbon moldred": async (h, s) => { if (!s.f.cactus) { await say("moldred", "WHAT? I can't see through my glorious fog! Go away, tall blur!"); return; } lose("ribbon"); return betrayal(h); },
  // ---------- kitchen (today)
  "look stove": async (h, s) => say(h, "My stove. She's got two settings: “off” and “folklore.”"),
  "look counter": async (h, s) => say(h, "Clean enough to eat off. If you're brave. And up to date on your shots."),
  "look soup": async (h, s) => say(h, "Tuesday's soup. It's Sunday. It looked at me first."),
  "use soup": async (h, s) => { gag("soup"); await say(h, "Slurp. Hm. Notes of carrot, regret, and somebody's bow tie."); },
  "talk soup": async (h, s) => { await say(h, "You doing okay in there?"); await say(h, "It bubbled. I think it wants to be a stew when it grows up."); },
  "look coffee": async (h, s) => say(h, s.f.coffee ? "Empty. The machine is resting. It has seen things." : "Lodge coffee. One cup could wake the dead, or at least make them jittery."),
  "take coffee": async (h, s) => { if (s.f.coffee) return say(h, "One mug is the legal limit."); if (!s.f.insp && !s.f.inspNap) { await say("insp", "STOP! Nothing leaves this kitchen while there is an unlabeled SOUP on the premises!"); return say(h, "Ugh. A man with a clipboard and nothing but time."); } set("coffee"); give(h, "coffee"); await say(h, "One mug of high-octane lodge coffee. My spoon dissolved."); },
  "look syrup": async (h, s) => say(h, s.f.syrup ? "Ketchup, mustard and “purple.” The pancake goop's gone." : "Ketchup, mustard, “purple,” and pancake goop. The goop is the sticky one."),
  "take syrup": async (h, s) => { if (s.f.syrup) return say(h, "I'm not taking “purple.” Nobody knows what it does."); if (!s.f.insp && !s.f.inspNap) return say("insp", "Hands off the condiments! This is an active soup scene!"); set("syrup"); give(h, "syrup"); await say(h, "Pancake goop. It took two hands and a prayer."); },
  "look pans": async (h, s) => say(h, "You can see the potluck from here. Somebody brought a cake shaped like a cake."),
  "look insp": async (h, s) => say(h, s.f.inspNap ? "Out like a light. His nose whistles in B flat." : "Inspector Wendell Sniffwick, Health Department. That nose has closed eleven restaurants."),
  "talk insp": (h, s) => s.f.inspNap ? say("insp", "Zzz... violation... zzz... unlabeled dream...") : choose([
    ["Can I get some coffee, please?", async () => { await say("insp", "Nothing leaves! Not while THAT is simmering without a food label!"); await say(h, "It's soup."); await say("insp", "Exactly! Soup is FOOD, and food is my jurisdiction. If it were a beverage it would be Doug's problem."); }],
    ["What's it take to make you leave?", async () => { await say("insp", "I follow the posted House Rules, madam. Whatever is on that wall is the LAW."); await say(h, "Those rules from 1885? Huh. Interesting."); }],
    ["That is one powerful nose.", async () => { await say("insp", "I can smell a lie, a lemon, and what you had for lunch in 2009."); await say(h, "And?"); await say("insp", "...I'm sorry about the breakup."); }],
    ["As you were.", async () => say("insp", "I am ALWAYS as I was.")]]),
  "use bell insp": async (h, s) => { sfx("bell"); if (s.rule !== "nap") return say("insp", "A bell. In a kitchen. That's a noise violation. I'm writing that down."); set("inspNap"); await say("insp", "The bell! House Rule 7! I must... comply... zzzz."); await say(h, "Lawful to the end. Sweet dreams, Nose."); },
  // ---------- cellar (1885)
  "look barrels": async (h, s) => say(h, "One barrel says PICKLES. The other one says OOPS. I like the honesty."),
  "use barrels": async (h, s) => say(h, "I knocked on OOPS. Something knocked back, in a different accent."),
  "look machine": async (h, s) => say(h, "It makes lightning. The switch says “ON” and “ON FIRE.”"),
  "use machine": async (h, s) => { sfx("zap"); shake(); gag("frizz"); await say(h, "BZZZT! Whoa. I can taste Thursday."); },
  "look otto": async (h, s) => say(h, s.f.awake ? "Ottoline Fuse, inventor. She's vibrating a little." : "She's asleep standing up. With her tools in her hands. A true professional."),
  "talk otto": async (h, s) => { if (!s.f.awake) { await say("otto", "Zzz... nine days... no sleep... need... bean water..."); return say(h, "She needs coffee. In 1885 coffee is just a warm rock."); }
    return choose([
      ["Got any lightning?", async () => { if (s.f.zap) return say("otto", "You have my last batch! It takes a week to grow more."); await say("otto", "Gallons! But I've nothing to put it in. My good jar is under that goose."); }],
      ["What else are you inventing?", async () => { await say("otto", "A clear, stretchy wrap! It clings to EVERYTHING. I call it Cling. It has a little hat."); await say("otto", s.f.tab ? "And now it has a pull tab. Genius! I'd shake your hand, but we'd stick." : "Only one flaw: once it's on the roll, nobody can ever find the end."); }],
      ["Are you a wizard too?", async () => { await say("otto", "I'm an engineer."); await say(h, "So, a wizard with receipts."); }],
      ["Back to work!", async () => say("otto", "WORK! Yes! I can see SOUNDS!")]]); },
  "use coffee otto": async (h, s) => { lose("coffee"); await say(h, "Here. It's from the future. It's stronger there."); sfx("zap"); set("awake"); anim("otto", "jolt"); await say("otto", "I'M AWAKE. I'M SO AWAKE. I CAN HEAR THE MOON."); await say("otto", "Stranger, I owe you one invention! Bring me a jar and I'll fill it with LIGHTNING!"); },
  "use jar otto": async (h, s) => { if (!s.f.awake) return say(h, "I held up the jar. She snored into it. Now it's a jar of snore."); lose("jar"); shake(); sfx("zap"); set("zap"); give(h, "zapjar"); await say("otto", "One pint of lightning, freshly squeezed! Do not open near metal, water, or mothers."); await say(h, "Mags is gonna love this."); },
  "use sticky otto": async (h, s) => { if (!s.f.awake) return say(h, "She's asleep. This deserves a conscious audience."); if (!s.f.cling) return say("otto", "Red! Sticky! Wonderful! But my Cling is perfect as it is. Unless you know something I don't?");
    lose("sticky"); await say(h, "What if the end of the roll had a big red PULL tab? So nobody ever loses it?"); await say("otto", "A TAB! On the END! Stranger, that's the best idea since the wheel, and I didn't care for the wheel!"); set("tab"); sfx("fanfare");
    await cut("throne", "Meanwhile, 400 years later", async () => { await say("cling", "Soon the whole future will be sealed! Airtight! FOREVER fr... what is on my back?"); await say("cling", "Is that a SOCK?"); }); await say(h, "Gus! Pull the sock!"); },
  "use sock otto": async (h, s) => { await say("otto", "It's bright! But it won't stay on. You'd need to make it sticky first."); },
  "use syrup otto": async (h, s) => { await say("otto", "Sticky! But it's invisible. You'd want something bright red to go with it."); },
  "look crate": async (h, s) => say(h, s.f.goose ? s.f.jar ? "An empty crate. Still warm. Still judging me." : "There's a good glass jar where the goose was." : "There's a jar in there. There's also a goose on there. The goose is winning."),
  "take jar": async (h, s) => { set("jar"); give(h, "jar"); await say(h, "A jar! It's pre-warmed."); },
  "look goose": async (h, s) => say(h, s.f.goose ? "Gerald looks happy. It's hard to tell. It's mostly in the neck." : "That goose has the eyes of someone who was never honked back at."),
  "talk goose": async (h, s) => { gag("goose"); await say(h, "Honk?"); await say("goose", s.f.goose ? "Honk." : "...Wasn't for you."); if (!s.f.goose) await say(h, "He wants to hear it from the Colonel."); },
  "take goose": async (h, s) => { sfx("ouch"); await say("goose", "HONK HONK HONK!"); await say(h, "Okay! Okay! Personal space! I respect that!"); },
  // ---------- museum (2285)
  "look statue": async (h, s) => say(h, "The Colonel, carved out of old bread. They remembered the mustache and guessed the rest."),
  "look cart": async (h, s) => say(h, "“Shopping cart. Hunted in parking lots. One wheel always wounded.” That's fair, actually."),
  "take cart": async (h, s) => { gag("cart"); await say("docent", "PLEASE DO NOT FEED THE PREDATOR."); await say(h, "It rolled toward me. By itself. I'd like to go home."); },
  "look lovers": async (h, s) => say(h, s.f.lindaPlaced ? "“The Lovers.” A moose and a plank. The plaque says it ended all wars. And I helped!" : "“The Lovers.” A moose and a plywood lady. The plaque says “It never happened, but imagine.”"),
  "look sock": async (h, s) => say(h, s.f.sock ? "The case now holds “To Bob.” There's already a line to see it." : "“The Holy Sock, circa 2020.” That's from the lost and found! That's my handwriting on the tag!"),
  "take sock": async (h, s) => { if (s.f.sock) return say(h, "I already have the sock. I can't believe I wanted the sock."); await say("docent", "HALT. EXHIBITS MAY ONLY BE SWAPPED FOR ITEMS OF GREATER HISTORICAL VALUE."); await say(h, "It's a gym sock."); await say("docent", "IT IS OUR SECOND-BEST PIECE."); },
  "look docent": async (h, s) => say(h, "A tour guide robot. Badge says DOCENT-5. I'm afraid to ask about one through four."),
  "talk docent": (h, s) => choose([
    ["Tell me about humans.", async () => { await say("docent", "HUMANS WERE SOFT AND FULL OF SOUP. THEY WORSHIPPED SMALL GLOWING RECTANGLES."); await say(h, "Okay, that's accurate."); }],
    ...(s.f.sock ? [] : [["Can I have that red sock?", async () => { await say("docent", "ONLY IN TRADE. OUR FOUNDER COLLECTION LACKS A GENUINE COLONEL SNOREMOOSE AUTOGRAPH."); await say(h, "I know a guy who knows a guy. In 1885."); }]]),
    ["What happened to DOCENT-4?", async () => { await say("docent", "DOCENT-4 ASKED TOO MANY QUESTIONS."); await say(h, "Oh."); await say("docent", "HE IS A GAME SHOW HOST NOW. HE IS VERY HAPPY."); }],
    ["Goodbye, robot.", async () => say("docent", "EXIT THROUGH THE GIFT SHOP. THE GIFT SHOP IS ALSO MOLD.")]]),
  "use autograph docent": async (h, s) => { lose("autograph"); set("sock"); await say("docent", "“TO BOB.” MY DESIGNATION IS B-0-B. IS THIS... FOR ME?"); await say(h, "...Yes. Yes, it is."); give(h, "sock"); await say("docent", "TAKE THE SOCK. I MUST GO LEAK COOLANT FROM MY EYES."); },
  "use autograph sock": (h, s) => DO["use autograph docent"](h, s),
  // ---------- Chancellor Clingwrap
  "look cling": async (h, s) => say(h, s.f.tab ? "There's a big red sock on his back that says PULL. It's calling to me." : s.f.cling ? "He's perfectly smooth. No seam, no flap, no end. It's like every roll in my kitchen, but evil." : "Moldred's chancellor. He's a roll of plastic wrap in a top hat. He's very attached to people."),
  "talk cling": (h, s) => !s.f.cling ? choose([
      ["So what do you do here?", async () => { await say("cling", "I keep His Moldiness... fresh. I'm terribly close to him. I'm close to everyone."); await say(h, "You're on my sleeve."); await say("cling", "Am I? How cozy."); }],
      ["Do you ever want to be in charge?", async () => { await say("cling", "Me? Ha! Ha ha. Ha. Who told you that? Was it the foil?"); }],
      ["Bye.", async () => say("cling", "I'll never let you go! Socially, I mean.")]])
    : s.f.tab ? say("cling", "What are you looking at? There's nothing on my back! Stop LOOKING at it!") : choose([
      ["Let Moldred go!", async () => { await say("cling", "Never! The whole future will be sealed in plastic. No crumbs! No mess! No PICNICS!"); await say(h, "You monster."); }],
      ["You must have a weakness.", async () => { await say("cling", "Only one, and it's useless to you. If someone found my END, they could unroll me like a rug!"); await say("cling", "But no one has EVER found the end of the roll! Not since that woman invented me in a cellar in 1885!"); await say(h, "A cellar in 1885. I should tell Dewey."); }],
      ["Have you tried being foil?", async () => { await say("cling", "How DARE you."); }]]),
  "take cling": (h, s) => DO["use cling"](h, s),
  "use cling": async (h, s) => { if (!s.f.cling) return say("cling", "Careful! I'm very clingy."); if (!s.f.tab) { await say(h, "I picked and picked. There's no end! It just makes my fingernails sad."); return say("cling", "Ha! That tickles, you giant pencil!"); }
    await say(h, "Excuse me. You've got a little something on your back."); await say("cling", "Don't you DARE!"); await pull(); return finale(h); },
  "use spork2 cling": async (h, s) => say("cling", "Forks can't pierce me! I'm MICROWAVE SAFE!")
};
// Items used on each other, names in alphabetical order.
const COMBO = {
  "spork+zapjar": async (h, s) => { lose("spork"); lose("zapjar"); sfx("zap"); shake(); set("charged"); give(h, "spork2"); await say(h, "BZZAP! The spork's alive! And my fillings are playing the radio."); },
  "sock+syrup": async (h, s) => { lose("sock"); lose("syrup"); sfx("splash"); set("sticky"); give(h, "sticky"); await say(h, "One sticky red sock. I've made something that should not be. I love it."); },
  "flake+flower": async (h, s) => say(h, "Plating is the judge's thing. I'd better hand them over one at a time."),
  "coffee+zapjar": async (h, s) => say(h, "Coffee AND lightning? No. That's how you get Tuesdays."),
  "jar+spork": async (h, s) => say(h, "The jar's empty. A spork can't run on jar.")
};
const GAGS = { ding: "Dinged a doctor", barrel: "Put a hero in a barrel", hip: "Lost to a vending machine", wish: "Wished for a sandwich", fireball: "Cast fireball", goo: "Waved at the goo", hug: "Hugged a cactus", honk: "Heard the future honk", moist: "Said the word", soup: "Tasted the soup", goose: "Honked at the wrong goose", frizz: "Tasted Thursday", cart: "Met the predator" };


async function ruleMenu(h) {
  await choose([
    ["“Everyone must honk politely.”", async () => { S.rule = "honk"; draw(); await say("colonel", "Whimsical! Done. I shall go first. Ahem. Honk?");
      if (!S.f.goose) await cut("cellar", "One floor down", async () => { await say("goose", "...Honk?"); await say("goose", "HONK! He finally said it back!"); sfx("fanfare"); await stroll("goose", -760); set("goose"); }); await say(h, "The goose is back upstairs. And I hear faint honking from the future."); }],
    ["“Soup is a beverage.”", async () => { S.rule = "soup"; draw(); await say("colonel", "Finally, someone brave enough to say it. Done!");
      if (!S.f.insp) await cut("kitchen", "140 years later", async () => { await say("insp", "Unlabeled soup! That is a FOOD violation and I shall stand here until... hold on. Rule 7."); await say("insp", "Soup is a BEVERAGE? Then this isn't a kitchen. It's a BAR. That's Doug's department!"); await stroll("insp", -560); set("insp"); sfx("door"); }); }],
    ["“When the bell rings, everybody naps.”", async () => { S.rule = "nap"; draw(); await say("colonel", "A mandatory nap? Wizard, you are a statesman. DONE!"); await say(h, "I've always wanted to be a states."); }],
    ["Let me think about it.", async () => say("colonel", "Take your time. I'll be clicking this. Click. Click. Ha!")]]);
}
async function win(h) {
  await say("judge", "The crunch! The sting! The simmering resentment! It's a MASTERPIECE!"); sfx("fanfare"); set("ribbon"); give(h, "ribbon");
  await say("judge", "First place to Entry 14, the tuna surprise!"); await say(h, "Ha! Now to get this ribbon to the big cheese himself.");
}
async function betrayal(h) {
  await say(h, "Um. Your Moldiness? This is for you. From the potluck.");
  await say("moldred", "Is that... “First Place. Entry 14.”"); await say("moldred", "They LIKED me? They really tasted me?");
  await say(h, "She said you had notes of world domination."); await say("moldred", "That's the nicest thing anyone's ever said about my notes."); sfx("fanfare");
  await say("moldred", "I hereby cancel the Empire! I'm going to open a little bistro. Outdoor seating. Very dry.");
  await say("cling", "NO, YOU WON'T."); shake(); sfx("thud"); await say("cling", "Four hundred years I've held this empire together. LITERALLY! And you want BRUNCH?");
  await stroll("cling", -60); set("cling"); sfx("whoosh"); await say("moldred", "Mmmph! Mmm mmMMph!"); await say("cling", "The future is MINE! I'll seal it in plastic, fresh and silent FOREVER!");
  await say(h, "Of course. Of course there's a second one."); await say(h, "Everything has a weakness. Maybe if I talk to him, he'll brag about it.");
}
async function finale(h) {
  sfx("fanfare"); shake(); await say(h, "I did it. I found the end of the roll. I'm a legend in every kitchen on Earth.");
  await say("moldred", "PWAH! Air! Sweet, dry air! Tall blur, you saved me!"); await say("moldred", "Croutons, you're free! Go be in salads! Or DON'T! I've got a bistro to open!");
  set("free");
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
  await cut("throne", "The year 2285", async () => { await say("moldred", "Bwa ha ha! Kneel before MOLDRED! I am moist! I am mighty! I am best served at 350 degrees!"); await say("cling", "Beautifully put, sire. I'm clinging to every word."); });
  S.hero = "mags"; draw();
  await say("prof", "I stuck a Chrono-Magnet on each of you. Drop any ITEM on a friend's picture and it flies through time to them!"); await say("prof", "Now dry his fog, beat his guard, and settle his grudge!");
  await say("mags", "All right, boys. Lace up. We're saving the future.");
};

// Ordered hint steps. Each one: done when `ok`, performed by `by`, optionally needing `item`
// (and `with`, a second item to combine). `pick` names the dialogue choice it takes.
const L1 = s => s.f.linda; // everything that led to freeing Linda
const STEP = [
  { ok: s => s.f.spork, by: "gus", room: "pantry", act: "take spork", hint: "Gus should pick up the laser spork from the relic pile in 2285." },
  { ok: s => s.f.pen, by: "mags", room: "lobby", act: "take pen", hint: "The Colonel's quill is dry in 1885. There's a modern pen on today's front desk." },
  { ok: s => s.f.penGiven, by: "dewey", room: "parlor", item: "pen", act: "use colonel", pick: /honk/, hint: "Give the pen to the Colonel in 1885 so he can rewrite Rule 7." },
  { ok: s => s.f.goose || L1(s), by: "dewey", room: "parlor", act: "talk colonel", pick: /Rule 7|honk pol/, hint: "The goose in the 1885 cellar wants to be honked at. What if honking were a House Rule?" },
  { ok: s => s.f.jar || L1(s), by: "dewey", room: "cellar", act: "take jar", hint: "The goose has moved. Dewey can grab the jar from the crate in the cellar." },
  { ok: s => s.f.insp || s.f.inspNap, by: "dewey", room: "parlor", act: "talk colonel", pick: /Rule 7|beverage/, hint: "The kitchen inspector only cares about food. What if a House Rule said soup isn't food?" },
  { ok: s => s.f.coffee || L1(s), by: "mags", room: "kitchen", act: "take coffee", hint: "The inspector's out of the way. Mags can take the coffee from the kitchen." },
  { ok: s => s.f.awake, by: "dewey", room: "cellar", item: "coffee", act: "use otto", hint: "The sleepy inventor in the 1885 cellar needs coffee." },
  { ok: s => s.f.zap || L1(s), by: "dewey", room: "cellar", item: "jar", act: "use otto", hint: "Hand the empty jar to Ottoline and she'll fill it with lightning." },
  { ok: s => s.f.charged || L1(s), by: "mags", room: "lobby", item: "spork", with: "zapjar", hint: "Use the jar of lightning on the dead laser spork." },
  { ok: s => s.f.linda, by: "mags", room: "yardNow", item: "spork2", act: "use linda", hint: "The charged spork fits the screws on the plywood lawn moose in today's yard." },
  { ok: s => s.f.nickel, by: "dewey", room: "parlor", act: "take sofa", hint: "Something shiny is stuck in the 1885 sofa. Dewey should pick it up." },
  { ok: s => s.f.seeds, by: "mags", room: "lobby", item: "nickel", act: "use vending", hint: "The lobby vending machine only takes an 1885 nickel." },
  { ok: s => s.f.lindaPlaced, by: "dewey", room: "yardOld", item: "linda", act: "use kevin", hint: "Kevin the moose is lonely. Introduce him to a certain plywood lady." },
  { ok: s => s.f.planted, by: "dewey", room: "yardOld", item: "seeds", act: "use patch", hint: "Plant the thirsty cactus in 1885, so it has 400 years to grow." },
  { ok: s => s.f.bucket, by: "dewey", room: "yardOld", act: "take bucket", hint: "That little cactus needs water. Dewey should grab the bucket at the well." },
  { ok: s => s.f.cactus || has("water"), by: "dewey", room: "yardOld", item: "bucket", act: "use well", hint: "Fill the bucket at the well in 1885." },
  { ok: s => s.f.cactus, by: "dewey", room: "yardOld", item: "water", act: "use patch", hint: "Pour the water on the planted seeds." },
  { ok: s => s.rule === "nap" || s.f.asleep, by: "dewey", room: "parlor", act: "talk colonel", pick: /Rule 7|naps/, hint: "The crouton guard wants a nap. Have the Colonel write a rule about naps." },
  { ok: s => s.f.bell, by: "mags", room: "lobby", act: "take bell", hint: "Everybody naps when the bell rings, so you need the bell from today's front desk." },
  { ok: s => s.f.asleep, by: "gus", room: "pantry", item: "bell", act: "use guard", hint: "Ring the desk bell at the crouton guard in 2285." },
  { ok: s => s.f.flake, by: "gus", room: "throne", act: "take flakeF", hint: "Moldred is flaking. Gus should pick up the piece on the throne room floor." },
  { ok: s => s.f.jflake, by: "mags", room: "yardNow", item: "flake", act: "use judge", hint: "Let the potluck judge taste the flake of Moldred." },
  { ok: s => s.f.johns, by: "dewey", room: "yardOld", act: "take johns", hint: "You need something thick to handle a cactus. Check the 1885 clothesline." },
  { ok: s => s.f.flower, by: "mags", room: "yardNow", item: "johns", act: "use patch", hint: "Use the long johns as an oven mitt to grab the flower off today's cactus." },
  { ok: s => s.f.jflower, by: "mags", room: "yardNow", item: "flower", act: "use judge", hint: "The judge wants a garnish. Give her the cactus flower." },
  { ok: s => s.f.cling, by: "gus", room: "throne", item: "ribbon", act: "use moldred", hint: "Give Moldred the one thing he always wanted: the blue ribbon." },
  { ok: s => s.f.autograph, by: "dewey", room: "parlor", act: "talk colonel", pick: /autograph/, hint: "Clingwrap's end needs marking with something bright. The museum robot will swap its red sock for the Colonel's autograph." },
  { ok: s => s.f.sock, by: "gus", room: "museum", item: "autograph", act: "use docent", hint: "Give the autograph to DOCENT-5 in the museum of 2285." },
  { ok: s => s.f.syrup, by: "mags", room: "kitchen", act: "take syrup", hint: "Now something sticky. There's pancake goop on the shelf in today's kitchen." },
  { ok: s => s.f.sticky, by: "dewey", room: "cellar", item: "sock", with: "syrup", hint: "Use the pancake goop on the red sock." },
  { ok: s => s.f.tab, by: "dewey", room: "cellar", item: "sticky", act: "use otto", hint: "Ottoline invented cling wrap. Give her the sticky red sock so the roll gets a pull tab." },
  { ok: s => s.f.won, by: "gus", room: "throne", act: "use cling", hint: "Clingwrap has a red tab on his back. Gus, PULL IT!" }
];
