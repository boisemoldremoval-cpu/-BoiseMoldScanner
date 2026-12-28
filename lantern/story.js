// The Story Lantern: who everybody is, the places, the things you can pick up, and the first two stories.
// Rule for writers: Jesus and the angels only speak through quote(), which reads from verses.js. Jokes belong to
// the children, the animals and the grown-ups who are muddled, never to him, and never in the scene on the hill.
"use strict";
const HERO = {
  poppy: { name: "Poppy", full: "Poppy Pepper", era: "Bethlehem", home: "town", col: "#ff8fb0", from: 1 },
  theo: { name: "Theo", full: "Theo Pepper", era: "Galilee", home: "lake", col: "#ffd27a", from: 2 },
  nia: { name: "Nia", full: "Nia Brooks", era: "Jerusalem", home: "gate", col: "#a8e6b0", from: 5 }
};
const NAMES = { gran: "Gran June", keeper: "Innkeeper Asa", mary: "Mary", joseph: "Joseph", eli: "Eli", eli2: "Old Eli", angel: "Angel", jesus: "Jesus", peter: "Peter", boy: "Micah", bart: "Bartimaeus", zac: "Zacchaeus", magda: "Mary Magdalene", thomas: "Thomas", roman: "Roman soldier", woolly: "Woolly", biscuit: "Biscuit", goose: "Crumbs", narr: "Storyteller", dan: "Dan" };
const CH = {
  narr: { h: 0, color: "#ffe9b8", pitch: 120 }, poppy: { h: 178, color: "#ffb0c8", pitch: 330 }, theo: { h: 170, color: "#ffd98a", pitch: 260 }, nia: { h: 188, color: "#b6f2be", pitch: 300 }, gran: { h: 226, color: "#d8c8ff", pitch: 200 },
  keeper: { h: 226, color: "#ffc09a", pitch: 130 }, mary: { h: 226, color: "#bfe0ff", pitch: 260 }, joseph: { h: 246, color: "#e8d0a8", pitch: 120 }, eli: { h: 182, color: "#ffe45e", pitch: 280 }, eli2: { h: 240, color: "#ffe45e", pitch: 110 },
  angel: { h: 268, color: "#fff6c0", pitch: 220 }, jesus: { h: 250, color: "#ffffff", pitch: 130 }, peter: { h: 250, color: "#9fe8ff", pitch: 105 }, boy: { h: 160, color: "#ffd0f0", pitch: 320 }, bart: { h: 240, color: "#e6c0ff", pitch: 125 }, zac: { h: 176, color: "#8fffe0", pitch: 230 },
  dan: { h: 240, color: "#ffd0a0", pitch: 140 }, magda: { h: 230, color: "#ffc0c8", pitch: 250 }, thomas: { h: 246, color: "#c8f29a", pitch: 125 }, roman: { h: 252, color: "#ffb0a0", pitch: 100 }, woolly: { h: 116, color: "#ffffff", pitch: 260 }, biscuit: { h: 196, color: "#e8d0b0", pitch: 90 }, goose: { h: 116, color: "#ffffff", pitch: 520 }
};
const ITEM = {
  scroll: ["old scroll", "An old, old promise from God, written on a scroll. The words have come loose!"],
  carrot: ["carrot", "It's a carrot. It's a bit bendy. Aren't we all?"],
  hay: ["armful of hay", "Soft, dry hay. It smells like summer and a little like sheep."],
  cloth: ["clean cloths", "Clean, soft strips of cloth. Just right for wrapping up a baby."],
  pillow: ["lumpy pillow", "The very last pillow in Bethlehem. It's lumpy, but it's soft."],
  crust: ["sandwich crust", "The crust of my sandwich. I was saving it. That's how you know I'm kind."],
  rope: ["strong rope", "A good strong rope. It's only a little bit goosey."],
  basket: ["fish basket", "A big fishing basket. It smells like Tuesday."],
  lunch: ["boy's lunch", "Five little loaves and two little fish. It's one boy's whole lunch."],
  crate: ["fig crate", "A sturdy crate for standing on. It says FIGS. It has no figs. I checked."],
  clover: ["sweet clover", "Fresh sweet clover. Donkeys would write poems about it."],
  palm: ["palm branch", "A big green palm branch, for waving at a king."],
  basin: ["empty basin", "A wide, empty basin. Item one on my list."],
  jug: ["jug of water", "A heavy jug, full of clean water. Item two on my list."],
  bath: ["basin of water", "A basin of clean water. Just right for tired, dusty feet."],
  towel: ["towel", "A long, clean towel. Item three on my list."]
};
const ICON = {}; for (const i in ITEM) ICON[i] = `<circle cx="32" cy="32" r="20" fill="#ffc53e"/>`; // replaced by photographs of the 3D models
const E_ = (id, right, name, more) => ({ id, name, x: right ? 1200 : 80, y: 426, z: 1, box: right ? [1190, 60, 90, 330] : [0, 60, 90, 330], edge: 1, v: "use", ...more });
const lantern = (x, more) => ({ id: "lantern", name: "Story Lantern", x: x + 70, box: [x, 200, 80, 174], v: "look", ...more });
const on = k => s => !!s.f[k], not = k => s => !s.f[k];
const ROOM = {
  // ---- Bethlehem, the night Jesus is born
  hills: { era: "Bethlehem", name: "Shepherds' hill", spots: [
    { id: "sheepfold", name: "sheep pen", x: 200, box: [90, 250, 190, 124], v: "look" },
    { id: "eli", name: "Eli the shepherd boy", x: 330, actor: ["eli", 420, 404, 1], box: [370, 190, 100, 200], v: "talk" },
    { id: "fire", name: "campfire", x: 560, box: [520, 290, 110, 84], v: "look" },
    { id: "hay", name: "pile of hay", x: 700, box: [730, 270, 190, 104], v: "take", if: not("hay") },
    { id: "woolly", name: "Woolly the sheep", x: s => s.f.fed ? 900 : 720, actor: s => ["woolly", s.f.fed ? 1010 : 825, 408, 1], box: [760, 260, 130, 120], v: "talk" },
    { id: "star", name: "very bright star", x: 1010, box: [960, 62, 110, 100], v: "look" },
    E_("right", 1, "path to Bethlehem")] },
  town: { era: "Bethlehem", name: "Bethlehem", spots: [
    E_("left", 0, "path to the hill"),
    { id: "cart", name: "vegetable cart", x: 220, box: [130, 230, 200, 144], v: "take" },
    { id: "scroll", name: "clay jar with a scroll in it", x: 400, box: [365, 270, 70, 104], v: "take", if: not("scroll") },
    { id: "keeper", name: "Asa the innkeeper", x: 500, actor: ["keeper", 590, 400, 1], box: [540, 150, 100, 230], v: "talk" },
    { id: "inn", name: "inn door", x: 690, box: [650, 130, 120, 244], v: "open" },
    { id: "pillow", name: "pillow on the windowsill", x: 810, box: [800, 200, 90, 60], v: "take", if: s => s.chap > 1 && !s.f.pillow },
    { id: "cloth", name: "cloths on the line", x: 990, box: [920, 150, 150, 130], v: "take", if: not("cloth") },
    lantern(1090),
    E_("right", 1, "stable door")] },
  stable: { era: "Bethlehem", name: "The stable", spots: [
    E_("left", 0, "door to the town"),
    { id: "lamp", name: "little oil lamp", x: 250, box: [215, 150, 80, 90], v: "look" },
    { id: "ox", name: "sleepy donkey", x: 330, actor: ["biscuit", 400, 392, 1], box: [320, 200, 170, 170], v: "talk" },
    { id: "manger", name: s => s.f.wrapped ? "baby Jesus, in the manger" : "manger", x: 580, box: [610, 268, 160, 106], v: "look" },
    { id: "mary", name: "Mary", x: 760, actor: ["mary", 850, 404, 1], box: [800, 170, 100, 210], v: "talk" },
    { id: "joseph", name: "Joseph", x: 930, actor: ["joseph", 1010, 402, 1], box: [960, 150, 100, 230], v: "talk" },
    { id: "roof", name: "hole in the roof", x: 1090, box: [1060, 60, 150, 110], v: "look" }] },
  // ---- Galilee, when Jesus is grown up
  lake: { era: "Galilee", name: "The lake shore", spots: [
    { id: "net", name: "fishing net", x: 220, box: [120, 190, 170, 184], v: "look" },
    { id: "peter", name: "Peter the fisherman", x: 300, actor: ["peter", 390, 404, 1], box: [340, 150, 100, 230], v: "talk", if: s => s.chap < 3 },
    { id: "boat", name: "fishing boat", x: 620, box: [470, 200, 330, 174], v: "use" },
    { id: "basket", name: "big fishing basket", x: 860, box: [840, 280, 90, 94], v: "take", if: not("basket") },
    { id: "jesus", name: "Jesus", x: 900, actor: ["jesus", 985, 400, 1], box: [935, 140, 100, 240], v: "talk", if: s => s.chap < 3 },
    { id: "rope", name: "coil of rope", x: 1080, box: [1075, 300, 90, 74], v: "take", if: s => s.f.goose && !s.f.rope },
    { id: "goose", name: "Crumbs the goose", x: 1050, actor: s => s.f.goose ? ["goose", 840, 432, 1] : ["goose", 1120, 404, 1], box: [1075, 270, 90, 110], v: "talk" },
    lantern(20),
    E_("right", 1, "path to the meadow")] },
  meadow: { era: "Galilee", name: "The green hillside", spots: [
    E_("left", 0, "path to the lake"),
    { id: "clover", name: "patch of clover", x: 210, box: [140, 310, 140, 64], v: "take" },
    { id: "peter", name: "Peter", x: 330, actor: ["peter", 420, 402, 1], box: [370, 150, 100, 230], v: "talk", if: s => s.chap === 3 },
    { id: "jesus", name: "Jesus", x: 540, actor: ["jesus", 640, 398, 1], box: [590, 140, 100, 240], v: "talk", if: s => s.chap === 3 },
    { id: "boy", name: "boy with a lunch", x: 780, actor: ["boy", 870, 406, 1], box: [820, 210, 100, 170], v: "talk" },
    { id: "woolly", name: "the lost sheep", x: 700, actor: ["woolly", 780, 424, .92], box: [720, 260, 130, 120], v: "talk", if: on("sheep") },
    { id: "bushes", name: "thorny bushes", x: 1050, box: [980, 230, 200, 144], v: "look" },
    E_("right", 1, "road to Jericho")] },
  road: { era: "Galilee", name: "The Jericho road", spots: [
    E_("left", 0, "path to the meadow"),
    { id: "cloak", name: "patched cloak", x: 210, box: [130, 320, 130, 54], v: "look" },
    { id: "bart", name: "Bartimaeus", x: 270, actor: s => ["bart", s.f.sees ? 420 : 350, 404, 1, s.f.sees ? "sees" : ""], box: [300, 160, 100, 220], v: "talk" },
    { id: "jesus", name: "Jesus", x: 510, actor: ["jesus", 600, 400, 1], box: [550, 140, 100, 240], v: "talk", if: s => s.chap === 4 },
    { id: "zac", name: s => s.f.up ? "Zacchaeus, up a tree" : "Zacchaeus", x: s => s.f.up ? 800 : 690, actor: s => ["zac", s.f.up ? 905 : 770, 404, 1], box: [720, 200, 100, 180], v: "talk" },
    { id: "tree", name: "sycamore-fig tree", x: 860, box: [860, 60, 190, 314], v: "use" },
    { id: "crate", name: "empty fig crate", x: 1080, box: [1075, 290, 100, 84], v: "take", if: s => !s.f.crate },
    { id: "coins", name: "tax table", x: 1090, box: [1110, 250, 120, 124], v: "look", if: on("crate") }] },
  // ---- Jerusalem
  gate: { era: "Jerusalem", name: "The city gate", spots: [
    lantern(30),
    { id: "peter", name: "Peter", x: 190, actor: ["peter", 270, 402, 1], box: [220, 150, 100, 230], v: "talk", if: s => s.chap === 5 && !s.f.king },
    { id: "biscuit", name: "Biscuit the donkey", x: 420, actor: ["biscuit", 540, 400, .92], box: [440, 200, 190, 180], v: "use", if: not("king") },
    { id: "eli2", name: "Old Eli", x: 660, actor: ["eli2", 740, 402, 1], box: [690, 150, 100, 230], v: "talk" },
    { id: "palm", name: "palm tree", x: 880, box: [840, 60, 160, 314], v: "take" },
    { id: "jesus", name: "Jesus", x: 330, actor: s => ["jesus", s.f.sc_ride ? 540 : 430, s.f.sc_ride ? 400 : 398, 1, s.f.sc_ride ? "ride" : ""], box: [380, 140, 100, 240], v: "use", if: s => s.f.colt && !s.f.king },
    { id: "wall", name: "city wall", x: 1080, box: [1020, 120, 160, 254], v: "look" },
    E_("right", 1, "stairs to the upstairs room")] },
  upper: { era: "Jerusalem", name: "The upstairs room", spots: [
    E_("left", 0, "stairs to the gate"),
    { id: "jug", name: "water jug", x: 200, box: [150, 250, 80, 124], v: "take", if: not("jug") },
    { id: "basin", name: "wash basin", x: 320, box: [280, 290, 110, 84], v: "take", if: not("basin") },
    { id: "table", name: "supper table", x: 590, box: [430, 270, 290, 104], v: "look" },
    { id: "window", name: "window", x: 580, box: [520, 100, 120, 130], v: "look" },
    { id: "jesus", name: "Jesus", x: 740, actor: s => ["jesus", 820, 398, 1, s.f.sc_kneel ? "kneel" : ""], box: [770, 140, 100, 240], v: "talk", if: s => s.chap === 5 && !s.f.washed },
    { id: "peter", name: "Peter", x: 860, actor: ["peter", 950, 404, 1], box: [900, 150, 100, 230], v: "talk" },
    { id: "thomas", name: "Thomas", x: 730, actor: ["thomas", 800, 402, 1], box: [750, 150, 100, 230], v: "talk", if: s => s.chap === 6 },
    { id: "towel", name: "clean towel", x: 1070, box: [1050, 180, 90, 130], v: "take", if: not("towel") },
    E_("right", 1, "path to the garden")] },
  garden: { era: "Jerusalem", name: "The garden", spots: [
    E_("left", 0, "path to the city"),
    { id: "flowers", name: "spring flowers", x: 230, box: [150, 300, 150, 74], v: "look" },
    { id: "magda", name: "Mary Magdalene", x: 350, actor: ["magda", 440, 404, 1], box: [390, 170, 100, 210], v: "talk", if: s => !s.f.told },
    { id: "tomb", name: "open tomb", x: 700, box: [600, 120, 260, 254], v: "look" },
    { id: "stone", name: "huge round stone", x: 930, box: [890, 150, 190, 224], v: "look" },
    { id: "bird", name: "singing bird", x: 1110, box: [1100, 90, 90, 90], v: "look" }] },
  // ---- places we only visit in scenes
  attic: { era: "Attic", name: "Gran's attic", spots: [{ id: "gran", name: "Gran June", x: 700, actor: ["gran", 880, 400, 1], box: [830, 150, 100, 230], v: "talk" }] },
  sea: { era: "Sea", name: "Out on the lake", spots: [
    { id: "peter", name: "Peter", x: 700, actor: ["peter", 760, 398, 1], box: [710, 150, 100, 230], v: "talk" },
    { id: "jesus", name: "Jesus", x: 900, actor: s => ["jesus", 930, 398, 1, s.f.sc_sleep ? "sleep" : ""], box: [880, 140, 100, 240], v: "talk" }] },
  hill: { era: "Hill", name: "A hill outside the city", spots: [
    { id: "roman", name: "Roman soldier", x: 800, actor: ["roman", 1010, 398, 1], box: [960, 150, 100, 230], v: "talk" }] }
};
// people and things that only turn up in the middle of a scene
const extra = (r, id, actor) => ROOM[r].spots.push({ id, name: NAMES[actor[0]], x: actor[1], actor, box: [actor[1] - 50, 150, 100, 230], v: "look", if: on("sc_" + id + r) });
extra("hills", "angel", ["angel", 800, 392, 1.05]); extra("garden", "angel", ["angel", 730, 392, 1]); extra("garden", "jesus", ["jesus", 850, 402, 1]);
extra("upper", "jesus", ["jesus", 610, 420, 1]); extra("stable", "eli", ["eli", 520, 424, 1]); extra("gate", "crowd", ["magda", 900, 412, 1]);
async function withIn(ids, r, fn) { for (const i of ids) S.f["sc_" + i + r] = true; draw(); try { await fn(); } finally { for (const i of ids) delete S.f["sc_" + i + r]; draw(); } }

const VW = 1280;
const STRIP = { Bethlehem: ["hills", "town", "stable"], Galilee: ["lake", "meadow", "road"], Jerusalem: ["gate", "upper", "garden"], Attic: ["attic"], Sea: ["sea"], Hill: ["hill"] };
const SHORT = { hills: "Hill", town: "Bethlehem", stable: "Stable", lake: "Lake", meadow: "Meadow", road: "Road", gate: "Gate", upper: "Upstairs", garden: "Garden", attic: "Attic", sea: "Lake", hill: "Hill" };
const stripOf = r => STRIP[ROOM[r].era], base = r => stripOf(r).indexOf(r) * VW;
const openTo = (era, i, s) => era === "Galilee" ? s.chap >= i + 2 : era === "Jerusalem" ? (i === 1 ? !!s.f.king : s.chap >= 6) : true;
const doorId = (era, i, right) => right ? "right" : "left";

const quote = (who, k) => say(who, V(k)); // the only way Jesus and the angels ever speak
const pick = (h, m) => m[h];
async function take_(h, i, line, flag = i) { set(flag); give(h, i); if (line) await say(h, line); }

const DO = {
  "use left": () => { const st = stripOf(room()); return go(st[st.indexOf(room()) - 1], 1190); },
  "use right": async (h, s) => { const r = room(), st = stripOf(r), i = st.indexOf(r) + 1; if (openTo(ROOM[r].era, i, s)) return go(st[i], 90); await say(h, { lake: "Not yet! I want to see where Jesus is going first.", meadow: "I'm staying where Jesus is. That's the whole plan.", gate: "The stairs can wait. My list says: help Jesus get ready first.", upper: "It's still dark out there. I'll go when it's morning." }[r]); },
  "look left": h => say(h, pick(h, { poppy: "That's the way I came!", theo: "That's back where we were.", nia: "Exit one. I've drawn it on my map." })),
  "look right": h => say(h, pick(h, { poppy: "Ooh, what's THAT way?", theo: "I wonder if there are snacks that way.", nia: "Exit two. I've drawn that on my map as well." })),
  "look lantern": h => say(h, pick(h, { poppy: "The Story Lantern! It's how I got here. It's warm, like a hug with a handle.", theo: "The Story Lantern. It can carry things to Poppy and Nia. I asked if it could carry pancakes. It blinked.", nia: "The Story Lantern. It can send things from one story to another. I have made a chart about it." })),
  "use lantern": async h => { await say("gran", "Hello, dear! If somebody else needs a thing you've got, just hold it up to the lantern."); },
  "talk lantern": h => DO["use lantern"](h),

  // ---------------- 1. Bethlehem
  "look sheepfold": h => say(h, "Ninety-seven, ninety-eight, ninety-nine... zzz. Oh! Counting sheep really works."),
  "talk sheepfold": async h => { gag("choir"); await say("woolly", "Baa."); await say(h, "Again, but with FEELING!"); await say("woolly", "BAAAA!"); await say(h, "That's my choir!"); },
  "take sheepfold": h => say(h, "I'd need much bigger pockets. And a much bigger vacuum."),
  "look eli": h => say(h, "That's Eli. He's a shepherd. He stays up all night and nobody tells him off!"),
  "talk eli": async (h, s) => {
    if (s.f.born) return say("eli", "I'm going to tell EVERYBODY. I'm going to tell the sheep twice!");
    if (s.f.wrapped) return angels(h);
    if (!s.f.metEli) { set("metEli"); await say("eli", "Shh! I just got the sheep to sleep. Do you know how many lullabies that is?"); await say(h, "Is it a hundred?"); await say("eli", "It's one. But a hundred TIMES."); }
    return choose([
      ["Can I have some hay?", async () => { if (s.f.hay) return say("eli", "You've got it already! Mind the thistles."); await say("eli", "Sure! But Woolly's sitting on it. He won't move for anything. Except carrots."); await say("eli", "Don't say the word out loud, though."); await say(h, "What word? Carrots?"); await say("woolly", "BAA?"); }],
      ["Isn't it scary out here at night?", async () => { await say("eli", "A bit. But my dad says God is a shepherd too. He never, ever goes to sleep."); await say(h, "I like that."); }],
      ["What's a savior?", async () => { await say("eli", "Somebody who comes to rescue you! God promised to send one."); await say("eli", "We've been waiting for hundreds and hundreds of years. I've been waiting for nine."); }],
      ["Bye, Eli!", async () => say("eli", "Shh!")]]); },
  "look fire": h => say(h, "It's crackly and cozy. If I had a marshmallow, this would be the best night ever."),
  "use fire": async h => { gag("marsh"); await say(h, "I'll toast my mitten. ...It's not as good as a marshmallow."); },
  "look hay": h => say(h, "Soft, dry hay! It would make a lovely bed for somebody small. But there's a sheep on it."),
  "take hay": async (h, s) => { if (!s.f.fed) { shove_("woolly", "pull"); await say("woolly", "Baa."); return say(h, "He won't budge! He's like a pillow with opinions."); } await take_(h, "hay", "Got it! Come on, hay. You've got a very important job."); },
  "look woolly": h => say(h, h === "poppy" ? "That's Woolly. He's about ninety percent fluff and ten percent grumpy." : "It's the lost sheep! He's got thorns in his wool and the biggest smile."),
  "talk woolly": async h => { await say("woolly", "Baa."); await say(h, h === "poppy" ? "Good point." : "I'm glad we found you too."); },
  "use woolly": async h => { gag("fluff"); await say(h, "So... FLUFFY. I've lost my whole arm in there."); },
  "use carrot woolly": async h => { lose("carrot"); set("fed"); sfx("pick"); anim("woolly", "hop"); await say("woolly", "BAAA!"); await say(h, "He moved! The hay is free!"); },
  "look star": async h => { await say(h, "That star is SO bright. It's shining right over Bethlehem. Like it's pointing at something."); },
  "take star": async h => { gag("star"); await say(h, "Come here, star! ...Nope. My arms are too short, or the sky's too tall."); },

  "look cart": h => say(h, "Turnips, onions and carrots. There's a sign. “Help yourself, but not to the turnips.”"),
  "take cart": async (h, s) => { if (s.f.carrot) return say(h, "One carrot is plenty. The turnips are giving me a look."); await take_(h, "carrot", "One carrot, please! Thank you, cart!"); },
  "push cart": h => say(h, "Vroom! ...It went one inch. It was a GREAT inch."),
  "look scroll": h => say(h, "There's an old scroll sticking out of that jar. It looks important. And dusty."),
  "take scroll": async h => { await take_(h, "scroll", "Oh no. The words have come loose! I'd better put them back in order."); },
  "look keeper": h => say(h, "He's holding eleven keys and he looks like he's lost a twelfth."),
  "talk keeper": async (h, s) => {
    if (!s.f.metAsa) { set("metAsa"); await say("keeper", "Full! Full, full, FULL! There's a man asleep in my soup pot!"); await say(h, "Why is it so busy?"); await say("keeper", "Everybody had to come home to be counted. I've been counted twice. I'm still only one of me."); await say("keeper", "There's a young couple in the stable. She's about to have a baby, poor thing. It was the only space I had."); await say(h, "A baby? In a STABLE? I have to help!"); return; }
    return choose([
      ["What does a new baby need?", async () => { await say("keeper", "Something soft to lie on, and clean cloths to be wrapped in."); await say("keeper", "There are cloths on my line. Take them! There's hay up on the hill."); }],
      ["Any rooms yet?", async () => { await say("keeper", "The last room has a goat in it. The goat paid."); }],
      s.chap > 1 && !s.f.pillow ? ["Could I borrow a pillow?", async () => say("keeper", "There's one left, on the windowsill. It's yours. A baby was born in my stable and I feel like giving things away!")] : ["What are you going to call the stable?", async () => say("keeper", "The stable. I'm very tired.")],
      ["Good luck!", async () => say("keeper", "FULL! Oh. Sorry. Habit.")]]); },
  "look inn": h => say(h, "There's a sign. It says FULL. Under that it says REALLY FULL. Under that it's just a sad face."),
  "open inn": async h => { sfx("door"); gag("inn"); await say(h, "Seven people, two goats and a trumpet. It's full, all right!"); },
  "use inn": h => DO["open inn"](h),
  "look pillow": h => say(h, "The last pillow in Bethlehem. It's lumpy, but it's trying its best."),
  "take pillow": async h => { await take_(h, "pillow", "One pillow! I bet I know somebody who's tired."); },
  "look cloth": h => say(h, "Clean, soft strips of cloth. That's what you wrap a new baby in, nice and snug."),
  "take cloth": async (h, s) => { if (!s.f.metAsa) return say(h, "I'd better ask first. Gran says borrowing without asking is just stealing with a smile."); await take_(h, "cloth", "Snuggly! Baby-ready!"); },

  "look lamp": h => say(h, "One little lamp. It's not very big, but it lights up the whole stable."),
  "use lamp": h => say(h, "I'd better leave it on. Babies like a night-light. So do I."),
  "look ox": h => say(h, "A sleepy donkey. He carried Mary a very long way. Well done, donkey."),
  "talk ox": async h => { await say("biscuit", "Hee. Haw."); await say(h, "Shhh. Inside voice."); await say("biscuit", "hee."); },
  "use ox": async h => { gag("earsies"); await say(h, "Your ears are like warm slippers!"); },
  "look manger": async (h, s) => { if (s.f.wrapped) return say(h, "He's so small. He's got hold of my finger. Hello, Jesus."); await say(h, s.f.bed ? "It's a manger. That's a box for animal food. Now it's a bed!" : "It's a manger. That's a box animals eat out of. It's hard and splintery. It needs something soft."); },
  "use manger": (h, s) => DO["look manger"](h, s),
  "use hay manger": async h => { lose("hay"); set("bed"); await say(h, "Fluff, fluff, fluff. There! It's the best bed I've ever made. It's the ONLY bed I've ever made."); await say("mary", "Thank you. It's perfect."); return ready(h); },
  "look mary": h => say(h, "That's Mary. She looks tired, and brave, and happy, all at once."),
  "talk mary": async (h, s) => {
    if (s.f.wrapped) return choose([["Can I look at him?", async () => { await say("mary", "Of course you can. He came for you, too."); }], ["What's his name?", async () => { await say("mary", "Jesus. The angel told us. It means “God saves.”"); }], ["Night night, Mary.", async () => say("mary", "Good night, little one.")]]);
    set("metMary");
    return choose([
      ["Are you okay?", async () => { await say("mary", "I'm all right. My baby is coming tonight, and we haven't got a bed for him, or anything to wrap him in."); await say(h, "I'm on it! I'm REALLY fast!"); }],
      ["Who is your baby?", async () => { await say("mary", "An angel told me he is God's own Son. I've been thinking about that every single day."); await say(h, "God's SON? Being born in a barn?"); await say("mary", "I know. I'm surprised too."); }],
      ["I'll be back!", async () => say("mary", "Thank you, dear.")]]); },
  "use cloth mary": async h => { lose("cloth"); set("wrapping"); await say("mary", "Oh, they're lovely and clean. Thank you."); return ready(h); },
  "look joseph": h => say(h, "Joseph's a carpenter. He has fixed the door, the roof AND the donkey's saddle since I came in."),
  "talk joseph": async (h, s) => { if (s.f.wrapped) { await say("joseph", "God trusted us with his Son. I can hardly believe it."); return; } await say("joseph", "We walked all the way from Nazareth. My sandals have holes in their holes."); await say(h, "Were you scared?"); await say("joseph", "Yes. But an angel told me not to be. So I'm practicing."); },
  "look roof": h => say(h, "I can see the star through that hole! The stable's got its own night-light."),

  // ---------------- 2. The lake
  "look net": h => say(h, S.f.net ? "Good as new! It's holding hands with itself again." : "It's got a hole in it so big a whale could say excuse me."),
  "use net": h => say(h, S.f.net ? "It's all mended. I'd hate to un-mend it." : "I can't mend it with just my fingers. I need some rope."),
  "use rope net": async (h, s) => { if (!s.f.metPeter) return say(h, "I should ask that fisherman first. It's his net."); await say(h, "Over, under, round the... thumb. That's my thumb."); if (!await knots()) return say(...Q.netBack); lose("rope"); set("net"); await say("peter", "Look at that! You've got a fisherman's fingers!"); await say(h, "Are they wrinkly?"); await say("peter", "Very."); },
  "look peter": h => say(h, h === "theo" ? "That's Peter. He's big and loud, and he smells like fish. I like him." : "That's Peter. He says what he thinks. Sometimes he says it before he thinks it."),
  "talk peter": (h, s) => talkPeter(h, s),
  "look boat": h => say(h, "A real fishing boat! It's got room for thirteen people and about a million fish."),
  "use boat": async (h, s) => {
    if (s.f.storm) return say(h, "I've had enough boats for one day. My tummy's still going up and down.");
    if (!s.f.net) return say("peter", "Whoa there, sailor! We can't push off till that net's mended.");
    if (!s.f.soft) return say("peter", "Almost ready! But the teacher's worn out. I'd like something soft for him to lie down on.");
    return storm(h); },
  "use pillow boat": async (h, s) => { lose("pillow"); set("soft"); await say(h, "I'll put it at the back, where it's quiet."); await say("peter", "That's kind of you. He's been helping people since sunrise. He never says he's too busy."); if (s.f.net) await say("peter", "Right! All aboard! Hop in the boat, Theo!"); },
  "use pillow peter": (h, s) => DO["use pillow boat"](h, s), "use pillow jesus": (h, s) => DO["use pillow boat"](h, s),
  "look basket": h => say(h, "A big fishing basket. It's empty. I looked inside with my whole head."),
  "take basket": async h => { await take_(h, "basket", "This'll come in handy. For something. I've just got a feeling."); },
  "look rope": h => say(h, "Good strong rope. It's still warm from the goose."),
  "take rope": async h => { await take_(h, "rope", "Thanks for keeping it warm, Crumbs!"); },
  "look goose": h => say(h, S.f.goose ? "That's Crumbs. He's following me now. I think I'm his mom." : "There's a goose sitting on that rope like it's an egg."),
  "talk goose": async h => { await say("goose", "Honk!"); await say(h, "Hello! Is that your rope?"); await say("goose", "HONK."); await say(h, "He says yes. He says it's a VERY good rope."); },
  "use goose": async h => { gag("nest"); await say("goose", "Honk honk!"); await say(h, "He tucked me under his wing! I'm an egg now. I live here."); },
  "take goose": h => say(h, "I tried to lift him. He lifted ME a bit."),
  "use crust goose": async h => { lose("crust"); set("goose"); await say("goose", "HONK!"); await say(h, "I gave him my last bite of sandwich. That's love, that is."); },

  // ---------------- meeting Jesus
  "look jesus": h => say(h, pick(h, { poppy: "It's Jesus!", theo: "That's Jesus. When he looks at you, it feels like he already knows you. And likes you anyway.", nia: "It's Jesus. I had a whole page of questions. Now I just want to be near him." })),
  "talk jesus": (h, s) => talkJesus(h, s),
  "use jesus": (h, s) => talkJesus(h, s), "take jesus": h => DO["push jesus"](h),
  "push jesus": h => say(h, "No. I'd just like to stand next to him for a minute."),
  "pull jesus": h => DO["push jesus"](h), "open jesus": h => DO["push jesus"](h), "close jesus": h => DO["push jesus"](h)
};

// ---------- scenes of the first two stories
async function ready(h) { if (!S.f.bed || !S.f.wrapping) return; set("wrapped"); await wait(300);
  await cut("stable", "That night", async () => { await say("narr", "And that night, in a little stable, Mary's baby was born."); await say("narr", V("manger")); await say("mary", "His name is Jesus."); await say("poppy", "Hello, Jesus. I'm Poppy. I did your bed."); await say("joseph", "Long ago, God promised this. A prophet wrote it down."); await say("joseph", V("immanuel")); }, ["poppy"]);
  await found("immanuel"); await say(h, "I've got to tell somebody! I'll tell Eli! He's still up on the hill!"); }
async function angels(h) {
  await cut("hills", "Out on the hill", async () => { await say("poppy", "Eli! Eli! There's a baby, and he's..."); sfx("zap"); await withIn(["angel"], "hills", async () => { anim("eli", "take"); anim("woolly", "jump"); await say("eli", "AAAH! Who turned the night OFF?"); await quote("angel", "joy"); await quote("angel", "savior"); await quote("angel", "sign"); sfx("fanfare"); await quote("angel", "glory"); anim("eli", "leap"); }); await say("eli", "Did you SEE that? The Savior's here! We've got to go and find him!"); await say("poppy", "I know! I KNOW! But where did the angel say to look?"); }, ["poppy"]);
  await found("savior");
  let there = false; while (!there) await choose([ // no wrong turn is ever a dead end
    ["In a big golden palace!", async () => { gag("palace"); await say("eli", "Ooh! With a trumpet guy! ...No, wait. The angel never said palace."); }],
    ["In the best room at the inn!", async () => { await say("eli", "There's a goat in the best room at the inn."); }],
    ["Wrapped in cloths, lying in a manger!", async () => { there = true; await say("eli", "A MANGER? Like, what my sheep eat out of? A king who isn't too fancy for sheep!"); }]]);
  await cut("stable", "The very first visitors", async () => { await withIn(["eli"], "stable", async () => { await say("eli", "It's true! It's all true! Just like the angel said!"); await say("eli", "Can I... is it all right if I come in? I smell like a sheep."); await say("mary", "He came for shepherds. Come and see."); kneel("eli"); await say("eli", "Hello, little king."); await say("poppy", "The biggest news in the whole world. And they told the shepherds FIRST."); }); }, ["poppy"]);
  set("born"); }
async function scrollRead(h) { if (!await wordy("ruler")) return say(...Q.scrollBack); set("read"); lose("scroll"); await say(h, "This was written hundreds of years ago. And it says BETHLEHEM! That's here! That's NOW! I'll put it back safely."); await found("promised"); }
DO["use scroll keeper"] = h => scrollRead(h); DO["use scroll mary"] = h => scrollRead(h); DO["use scroll joseph"] = h => scrollRead(h); DO["use scroll eli"] = h => scrollRead(h);

async function storm(h) {
  await cut("lake", "Evening", async () => { await say("peter", "All aboard! Where to, Teacher?"); await quote("jesus", "across"); await say("theo", "Bye, Crumbs! Guard the beach!"); await say("goose", "Honk!"); }, ["theo"]);
  S.f.sc_sleep = true; S.f.sc_storm = true;
  await cut("sea", "Out on the lake", async () => { await say("theo", "He fell asleep already. On our pillow!"); sfx("thud"); shake(); await say("peter", "I don't like the look of that cloud."); sfx("thunder"); shake(); await say("peter", "STORM! Everybody grab a bucket! BAIL!"); await say("theo", "I haven't got a bucket! I'll use my HAT!");
    if (!zip) await pull("BAIL!", 16); sfx("splash"); shake(); await say("theo", "It's coming in faster than I can throw it out!"); await say("peter", "I've fished this lake my whole life! I can't fix this one!"); await say("theo", "And Jesus is still ASLEEP!"); await quote("peter", "drown");
    delete S.f.sc_sleep; draw(); await wait(900); await quote("jesus", "still"); delete S.f.sc_storm; draw(); calmDown(); await wait(1800); await say("theo", "It stopped."); await say("theo", "It just... stopped. He TALKED to it, and it stopped."); await quote("jesus", "afraid"); await quote("peter", "obey"); }, ["theo"]);
  delete S.f.sc_sleep; delete S.f.sc_storm; set("storm"); await found("waves"); }

let INTRO = async () => {
  await cut("attic", "A rainy day at Gran's", async () => {
    await say("gran", "Mind the boxes, my loves. This attic hasn't been tidied since I had knees."); await say("poppy", "What's THIS? Is it treasure? I bet it's treasure!"); await say("theo", "Is it a snack?"); await say("nia", "It's a lantern. Item forty-one."); await say("gran", "Ah. That's the Story Lantern. My gran gave it to me."); await say("gran", "When you open this old Bible beside it, it lets you step into the stories."); await say("nia", "All right, then. I've got a question. Who IS Jesus?");
    await say("gran", "Oh, Nia. That's the best question in the whole attic."); await say("gran", "I could tell you. But I think you'd rather find out."); await say("poppy", "Me first! I'm seven and three QUARTERS!"); sfx("zap"); shake(); await say("theo", "She's gone. She left her sock."); await say("gran", "She's in Bethlehem, dear. On a very special night."); }, ["poppy", "theo", "nia"]);
  S.at.poppy = ["town", 470, 430]; draw(); await say("poppy", "Whoa. It's dark. It smells like donkeys. This is the BEST DAY!"); await say("gran", "I can hear you through the lantern, Poppy. Look around, and be kind to whoever you meet. And don't lick anything."); };
