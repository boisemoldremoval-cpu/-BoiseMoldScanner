// Chapters 4 and 5: being stranded in time, and the sandwich that has been waiting since the first scene.
// Adds to the tables in story.js.
"use strict";
Object.assign(NAMES, { brenda: "Brenda Bruiser", bertha: "Bertha Bruiser", baron: "Baron von Brrr", critic: "Madame Beige", upper: "The Upper Crust", ham: "Hamlet", heel: "The Heel" });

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
// Moldred trades his crown for a chef's hat once he runs a bistro.


ROOM.kitchen.spots.push({ id: "rink", name: "Skate-O-Rama door", o: 1080, x: 90, y: 392, box: [30, 66, 116, 300], v: "use" });
ROOM.cellar.spots.push({ id: "fair", name: "tunnel to the fair", o: 1080, x: 90, y: 392, box: [30, 66, 116, 300], v: "use" });
ROOM.museum.spots.push({ id: "bistro", name: "bistro door", o: 1112, x: 80, y: 392, box: [30, 66, 116, 300], v: "use" });
const once = (r, id, f) => { const p = ROOM[r].spots.find(q => q.id === id), old = p.if; p.if = s => f(s) && (!old || old(s)); };
once("throne", "moldred", s => !s.f.free); once("throne", "cling", s => !s.f.free); once("pantry", "guard", s => !s.f.free);
ROOM.throne.spots.push(
  { id: "wrap", name: "heap of cling wrap", x: 930, y: 440, z: 420, box: [960, 336, 150, 88], if: s => s.f.free && !s.f.wrap, v: "take" },
  { id: "upper", name: NAMES.upper, x: 740, y: 440, if: s => s.f.fixed && !s.f.top, v: "talk", actor: ["upper", 890, 420, 1.25] });
ROOM.lobby.spots.push({ id: "ham", name: "Hamlet, the filling", x: 760, y: 448, if: s => s.f.fixed && !s.f.ham, v: "talk", actor: ["ham", 930, 446, 1.1] });
ROOM.parlor.spots.push({ id: "heel", name: NAMES.heel, x: 620, y: 446, if: s => s.f.fixed && !s.f.heel, v: "talk", actor: ["heel", 450, 442, 1.15] });
Object.assign(ROOM, {
  rink: { era: "Today", name: "Skate-O-Rama", spots: [
    { id: "back", name: "kitchen door", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use" },
    { id: "ball", name: "disco ball", x: 420, y: 400, box: [370, 40, 100, 110], v: "look" },
    { id: "helmet", name: "lost and found", x: 640, y: 410, box: [576, 246, 128, 126], v: "take" },
    { id: "brenda", name: NAMES.brenda, x: 800, y: 436, v: "talk", actor: s => ["brenda", 930, 420, 1.1, s.f.ballet] }] },
  fair: { era: "1885", name: "Territorial Fair", spots: [
    { id: "back", name: "tunnel home", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use" },
    { id: "strong", name: "strength tester", x: 440, y: 410, box: [462, 84, 74, 288], v: "use" },
    { id: "bertha", name: NAMES.bertha, x: 500, y: 440, v: "talk", actor: s => ["bertha", 640, 416, 1.08, s.f.ballet] },
    { id: "booth", name: "ice booth", x: 860, y: 424, box: [806, 150, 268, 222], v: "look" },
    { id: "baron", name: NAMES.baron, x: 860, y: 440, v: "talk", actor: s => ["baron", 1000, 420, 1.08, s.f.cube] }] },
  bistro: { era: "2285", name: "Chez Moldred", spots: [
    { id: "back", name: "museum door", o: 10, x: 90, y: 392, box: [30, 66, 116, 300], v: "use" },
    { id: "bulb", name: "everlasting bulb", x: 560, y: 400, box: [596, 110, 90, 76], v: "look" },
    { id: "guard", name: "crouton waiter", x: 400, y: 430, v: "talk", actor: ["guard", 300, 408, 1] },
    { id: "critic", name: NAMES.critic, x: 640, y: 440, v: "talk", actor: ["critic", 776, 412, 1.02] },
    { id: "moldred", name: "Chef Moldred", x: 800, y: 446, z: 392, v: "talk", actor: s => ["moldred", 1010, 402, .95, s.f.crown ? "chef" : "dry"] }] }
});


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
