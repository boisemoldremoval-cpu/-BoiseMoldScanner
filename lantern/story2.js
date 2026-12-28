// The rest of the story: the hillside, the Jericho road, Jerusalem, the hill, and the garden. Then the list of
// steps that the hints follow, the quest map, and what the children found out.
"use strict";
async function talkPeter(h, s) {
  if (h === "theo" && s.chap === 2) {
    if (!s.f.metPeter) { set("metPeter"); await say("peter", "Ahoy, small person! Mind the fish guts."); await say(h, "Are you Jesus' friend?"); await say("peter", "I am! I was fishing right here, and he said, come with me. So I did. I left my LUNCH."); await say(h, "You left your lunch? He must be REALLY important."); await say("peter", "He wants to cross the lake tonight. But my net's got a hole in it, and I'm one rope short."); await say("peter", "And he's been helping people since sunrise. I wish we had something soft for him to lie down on."); await say(h, "I'll ask Poppy! She was just at an inn!"); return; }
    return choose([
      ["What's it like being his friend?", async () => { await say("peter", "Surprising. Yesterday he made my wife's mother better, just by taking her hand."); await say("peter", "I keep thinking I know who he is. Then he does something bigger."); }],
      ["What do we still need?", async () => say("peter", !s.f.net ? "Rope for the net! There's a coil over there, under that enormous goose." : !s.f.soft ? "Something soft for the teacher. A pillow would do it." : "Nothing at all! Climb into the boat!")],
      ["What's the biggest fish you ever caught?", async () => { gag("fish"); await say("peter", "THIS big! No. THIS big! Hang on, I need longer arms."); }],
      ["Aye aye, captain!", async () => say("peter", "Aye aye, small person!")]]); }
  if (h === "theo") { if (s.f.fedAll) return say("peter", "Twelve baskets left over! TWELVE! I counted them on my fingers and ran out of fingers.");
    await say("peter", "There are more than five thousand hungry people here, and not one single shop."); await say(h, "I'm hungry too. So, five thousand and one."); await say("peter", "Does anybody have ANY food? Try that boy over there. I think I can smell fish. It might be me."); return; }
  if (s.chap === 5 && room() === "gate") { set("metPeterG"); await say("peter", "You're good with animals, aren't you? Jesus needs that young donkey."); await say(h, "Why a donkey? Kings ride big war horses."); await say("peter", "That's what I said. But a prophet wrote that our king would come gently, on a donkey."); await say("peter", "Only, he won't move. I pulled. I pushed. I sang."); return; }
  if (s.chap === 5) { if (s.f.washed) return theHill(h); await say("peter", "Look at the state of our feet. Somebody ought to wash them. But that's the servant's job, and we haven't got a servant."); await say(h, "So nobody's going to do it?"); await say("peter", "Everybody's waiting for somebody else to."); return; }
  if (s.f.told) return say("peter", "I ran all the way to the tomb! It's empty! I've never been so happy to find nothing!");
  await say("peter", "I said I didn't even know him. Three times. He was my best friend, and I was scared."); await say(h, "He knew, Peter. And he loved you anyway."); }

const KIDS = ["Are kids allowed to talk to you?", async () => { await quote("jesus", "children"); await say(S.hero, pick(S.hero, { theo: "He said kids! That's ME! I'm a such as these!", nia: "He made time for children. Everyone else said they were too busy.", poppy: "That's me!" })); }];
async function talkJesus(h, s) {
  const r = room();
  if (r === "lake") return choose([KIDS, ["Are you tired?", async () => { await say("narr", "Jesus smiled, and rubbed his eyes. He really was tired. He was God's Son, and he got sleepy, just like us."); }], ["I'll go and help Peter.", async () => { await say("narr", "Jesus smiled at Theo."); }]]);
  if (r === "meadow") return choose([
    !s.f.fedAll ? ["Everybody's hungry. What should we do?", async () => { await quote("jesus", "buy"); set("asked"); await say(h, "He asked ME? I think he already knows. I think he wants to see if I'll help."); }] : ["How did you DO that?", async () => { await quote("jesus", "bread"); await say(h, "So he doesn't just fill up tummies. He fills up... the inside part."); }],
    ...(s.f.fedAll && !s.f.sheep ? [["Do you ever lose anybody?", async () => { await quote("jesus", "hundred"); set("hunt"); await say(h, "He'd leave ninety-nine sheep to look for just ONE?"); await say("woolly", "Baa..."); await say(h, "Hang on. That came from the thorny bushes!"); }]] : []),
    KIDS, ["Thank you, Jesus.", async () => { await say("narr", "Jesus put his hand on Theo's shoulder. It felt like being home."); }]]);
  if (r === "road") {
    const L = []; if (s.f.metBart && !s.f.sees) L.push(["There's a man shouting for you!", () => bartSees(h)]); if (s.f.up && !s.f.zacDone) L.push(["Um. There's a man up that tree.", () => zacDown(h)]);
    return choose([...L, ["Is it far to Jericho?", async () => { await say("narr", "Jesus pointed down the road. He wasn't in a hurry. He always had time to stop."); }], KIDS]); }
  if (r === "gate") return ride(h);
  if (r === "upper") { if (!s.f.metSupper) { set("metSupper"); await say("narr", "Jesus knew this was his last supper with his friends. He loved them all the way to the end."); await say(h, "He's looking at everyone's feet. They're really dusty. I think he needs a basin of water, and a towel."); return; }
    if (has("bath") && has("towel")) return say(h, "I've got the water and the towel. I should give them to him."); return say(h, `He needs ${has("bath") || s.f.gotBath ? "a towel" : "a basin of water, and a towel"}. I'll find them.`); }
}

Object.assign(DO, {
  // ---------------- 3. The hillside
  "look clover": h => say(h, "Sweet clover. I tasted it. It's more of a donkey snack."),
  "take clover": async (h, s) => { if (s.f.clover) return say(h, "I've got enough clover. I don't want to be greedy with the grass."); if (s.chap < 5) return say(h, "It's pretty, but nobody needs clover yet. I'll remember it's here."); await take_(h, "clover", "One bunch of clover, extra sweet!"); },
  "look boy": h => say(h, "That boy's got a lunch bag. I can smell it from here. I've got a gift."),
  "talk boy": async (h, s) => {
    if (s.f.fedAll) return say("boy", "That was MY lunch! I'm going to tell my mom. She'll never believe me!");
    if (s.f.lunch) return say("boy", "Go on! Give it to Jesus!");
    return choose([
      ["Would you share your lunch?", async () => { await say("boy", "It's only five little loaves and two little fish. It's really small. I'm really small."); await say(h, "So am I. But I think Jesus likes small."); set("askedBoy"); await say("boy", "Okay. He can have all of it. But I've got nothing to carry it in. My bag's got a hole."); if (has("basket")) await say(h, "I've got a big basket!"); else await say(h, "I need something to put it in."); }],
      ["What's your name?", async () => { await say("boy", "Micah. My mom packed my lunch. She always says, eat your crusts."); await say(h, "Moms are the same in EVERY story."); }],
      ["See you!", async () => say("boy", "See you!")]]); },
  "use basket boy": async (h, s) => { if (!s.f.askedBoy) return say(h, "I should ask him nicely first. It's his lunch."); lose("basket"); await say("boy", "Here. Five loaves, two fish. That's everything I've got."); set("lunch"); give(h, "lunch"); await say(h, "He gave ALL of it. I'd have kept a fish."); },
  "use lunch boy": h => say(h, "No, it's for Jesus now. Micah was very clear about that."),
  "use lunch peter": async h => { await quote("peter", "loaves"); await say(h, "I don't know. Let's give it to Jesus and see."); },
  "use lunch jesus": async h => { await quote("peter", "loaves"); await say(h, "It's not much. But it's all we've got, and it's for you."); await quote("jesus", "sit"); lose("lunch"); await say("narr", "Jesus took the bread, and thanked God for it. Then he started to share it out."); if (!await picnic()) { give(h, "lunch"); return say(...Q.picnicBack); } await fed(h); },
  "look bushes": h => say(h, S.f.sheep ? "No sheep in there now. Just thorns, and one surprised beetle." : "Prickly, thorny bushes. A sheep could get properly stuck in there."),
  "talk bushes": async (h, s) => { if (s.f.hunt && !s.f.sheep) { await say(h, "Hello? Sheep?"); return say("woolly", "Baa..."); } gag("bush"); return say(h, "Knock knock, bush. ...It didn't say who's there. It's shy."); },
  "use bushes": async (h, s) => { if (s.f.sheep) return say(h, "There's nobody left to find. That's the best kind of empty."); if (!s.f.hunt) return say(h, "Ouch! I'd need a really good reason to go in there."); if (!await seek()) return say(...Q.seekBack); return foundSheep(h); },
  "take bushes": h => DO["use bushes"](h, S),

  // ---------------- 4. The Jericho road
  "look cloak": h => say(h, "An old patched cloak, spread out on the ground. That's where Bartimaeus sits, every single day."),
  "look bart": h => say(h, S.f.sees ? "He can see! He won't stop looking at things. He told me I've got a very good nose." : "He's blind. He can't see anything at all. He's got a cloak, and a cup, and a really loud voice."),
  "talk bart": async (h, s) => {
    if (s.f.sees) return choose([["What's your favorite thing you've seen?", async () => { await say("bart", "His face. It was the very first thing I saw."); await say("bart", "The goose was second. I wasn't ready for the goose."); }], ["What color is my shirt?", async () => { await say("bart", "It's... YELLOW! I know what yellow IS!"); }], ["Bye, Bartimaeus!", async () => say("bart", "I'll SEE you later! Ha! I've always wanted to say that!")]]);
    if (!s.f.metBart) { set("metBart"); await say("bart", "Who's that? Small feet. Smells of crumbs."); await say(h, "Wow. That's me."); await say("bart", "Is it true? Is Jesus coming down this road?"); await say(h, "He's right over there!"); await quote("bart", "mercy"); await say("narr", "People told him to hush. But Bartimaeus only shouted louder."); await quote("bart", "mercy"); await say(h, "I don't think you should have to hush. I'll go and tell him!"); return; }
    await quote("bart", "mercy"); await say(h, "I'm telling him right now!"); },
  "use bart": h => DO["talk bart"](h, S),
  "look zac": h => say(h, S.f.up ? "He's up there like a very fancy pigeon." : "That's Zacchaeus. He's got the best clothes, and nobody to talk to."),
  "talk zac": async (h, s) => {
    if (s.f.zacDone) return say("zac", "I gave it all back! I've got less money, and I feel ten feet tall!");
    if (s.f.up) return say("zac", "I can see him! I can see the TOP of him! Go and tell him I'm not here!");
    if (!s.f.metZac) { set("metZac"); await say("zac", "I can't see! All I ever see is elbows! Tall people are the WORST!"); await say(h, "I know! I've got the same problem!"); await say("zac", "I'm Zacchaeus. I collect the taxes. I collect... rather a lot of taxes."); await say(h, "Is that why nobody will let you through?"); await say("zac", "They call me a cheat. They're not wrong."); await say("zac", "But I just want to see who Jesus is. I'd climb a tree if I could reach the first branch!"); return; }
    return choose([["Maybe you need something to stand on.", async () => say("zac", "A crate! A fig crate would do! There's one over by my table.")], ["Why don't you give the money back?", async () => { await say("zac", "I've had it so long. What if it's all I've got?"); await say(h, "That sounds lonely."); await say("zac", "...It is, a bit."); }], ["Hang on, Zacchaeus.", async () => say("zac", "I'm hanging! On to nothing! Because I can't REACH!")]]); },
  "look tree": h => say(h, "A sycamore-fig tree. It's a really good climbing tree. But the first branch is higher than a Zacchaeus."),
  "use tree": h => say(h, S.f.up ? "It's full. There's a tax collector in it." : "I jumped. I'm two Theos too short."),
  "use crate tree": async (h, s) => { if (!s.f.metZac) return say(h, "It'd be a good step for climbing. But who wants to climb a tree?"); lose("crate"); sfx("thud"); await say(h, "There you go! One step for Zacchaeus!"); await say("zac", "Up we go! Mind the robe! Mind the HAT!"); set("up"); anim("zac", "bounce"); await say("zac", "I'm TALL! I'm tall! Is this what it's like? You can see EVERYTHING!"); },
  "use crate zac": (h, s) => DO["use crate tree"](h, s),
  "look crate": h => say(h, "An empty crate. It says FIGS on the side. That's just mean."),
  "take crate": async h => { await take_(h, "crate", "Oof. It's heavier than it looks. Like my homework."); },
  "look coins": h => say(h, S.f.zacDone ? "The table's empty! He gave it all back, and more." : "Piles and piles of coins. It's a lot of money for one small man."),
  "take coins": h => say(h, "That's not mine. That's the whole problem with that table."),
  "use coins": h => say(h, "I'd better not. That money belongs to other people."),

  // ---------------- 5. Jerusalem
  "look wall": h => say(h, "The city wall. It's enormous. I counted forty rows of stones, and then a pigeon sat on my place."),
  "talk wall": async h => { gag("echo"); await say(h, "Hello! ...Hello! It's an echo. It has very good manners."); },
  "look biscuit": h => say(h, "This is Biscuit. He's a young donkey. Nobody has ever ridden him. He has decided nobody ever will."),
  "talk biscuit": async h => { await say("biscuit", "Haw."); await say(h, "Is that a no?"); await say("biscuit", "HEE HAW."); await say(h, "That's a very big no. I've written it down."); },
  "use biscuit": async (h, s) => { if (s.f.colt) return say("biscuit", "Hee."); await say(h, "Come along, Biscuit. Please? Pretty please?"); await say("biscuit", "Haw."); await say(h, "He won't budge. He needs a treat. Something sweet and green. I bet Theo saw some."); },
  "pull biscuit": async h => { shove_("biscuit", "pull"); gag("tug"); await say(h, "I pulled him. He pulled me. We both ended up exactly where he wanted."); }, "push biscuit": h => DO["pull biscuit"](h),
  "use clover biscuit": async (h, s) => { if (!s.f.metPeterG) return say(h, "I should find out what everyone's waiting for first."); lose("clover"); anim("biscuit", "hop"); await say("biscuit", "HEE HAW!"); await say(h, "He likes it! Good boy, Biscuit! This way!"); await say("eli2", "Hold on there! What are you doing, untying that colt?");
    let ok = false; while (!ok) await choose([["I'm stealing him, but politely.", async () => { await say("eli2", "Well, I admire the honesty."); }], ["He's coming to my house for pancakes.", async () => { await say("eli2", "I don't believe a word of it."); }], [V("needs"), async () => { ok = true; }]]);
    await say("eli2", "The Lord? You mean Jesus? The one who was born in Bethlehem?"); await say(h, "Yes! How did you know?"); await say("eli2", "I was nine. I was minding my sheep on the hill. I smelled like one, too."); await say(h, "Wait. ELI?"); await say("eli2", "I've waited more than thirty years to see what that baby would do. Take the donkey. Take ALL my donkeys."); set("colt"); },
  "look eli2": h => say(h, "He's got a shepherd's staff and the happiest wrinkles I've ever seen."),
  "talk eli2": async (h, s) => { if (s.f.colt) return say("eli2", "I was there on his very first night. Now I get to see him ride in as king. Imagine that!"); await say("eli2", "Morning! That's my donkey. He's never done one thing he was told."); await say(h, "Have you lived here long?"); await say("eli2", "I used to be a shepherd, near Bethlehem. I saw something once that I never forgot."); },
  "look palm": h => say(h, "A palm tree with great big leaves. People wave them when a king comes to town."),
  "take palm": async (h, s) => { if (has("palm") || s.f.king) return say(h, "One branch per person. That's only fair."); await take_(h, "palm", "One palm branch. It's taller than me. It tickles."); },
  "use palm jesus": h => ride(h), "use palm biscuit": h => S.f.colt ? ride(h) : say(h, "He tried to eat it. It's not THAT kind of branch."),
  "look jug": h => say(h, "A big jug of clean water. Item two."), "take jug": async h => { await take_(h, "jug", "Heavy! I'm holding it with both arms and my chin."); },
  "look basin": h => say(h, "A wide, empty basin. Item one."), "take basin": async h => { await take_(h, "basin", "Got it. It makes a good hat, but that's not on the list."); },
  "use basin jug": h => { S.f.jug = true; return COMBO["basin+jug"](h); }, "use jug basin": h => { S.f.basin = true; return COMBO["basin+jug"](h); },
  "look towel": h => say(h, "A clean towel. Whoever wears that is the servant."), "take towel": async h => { await take_(h, "towel", "Folded in half, and in half again. Perfect."); },
  "look table": h => say(h, S.chap === 5 ? "Bread, and a cup, and thirteen places. Something important is going to happen here." : "Nobody's cleared the table. Nobody's felt like it. Until today!"),
  "use table": h => say(h, "I'm not hungry. That's Theo's department."),
  "look window": h => say(h, S.chap === 5 ? "It's getting dark over the city." : "The sun's up. The whole city looks brand new."),
  "open window": h => say(h, "It's already open. I can hear the whole city."),
  "use bath jesus": async (h, s) => { lose("bath"); set("gotBath"); await say(h, "Here's the water."); if (s.f.gotTowel) return wash(h); await say(h, "Now he just needs a towel."); },
  "use towel jesus": async (h, s) => { lose("towel"); set("gotTowel"); await say(h, "Here's a clean towel."); if (s.f.gotBath) return wash(h); await say(h, "Now he just needs a basin of water."); },
  "use bath peter": h => say(h, "I think Jesus should have this. I want to see what he does."),

  // ---------------- 6. The garden
  "look flowers": h => say(h, "Little white flowers. They've all opened up this morning. It's like they know something."),
  "look magda": h => say(h, "That's Mary, from Magdala. She came before the sun was even up. She's been crying."),
  "talk magda": async (h, s) => { await quote("magda", "taken"); set("metMagda"); await say(h, "I'm so sorry. Can I help? I'm quite good at finding things out."); await say("magda", "I came to look after him one last time. And the stone was rolled away, and he's gone."); await say(h, "Clue number one: the stone. I'll take a look inside."); },
  "look tomb": async (h, s) => { if (s.f.angelSeen) return say(h, "It's still empty. It's the best empty I've ever seen."); if (!s.f.metMagda) return say(h, "It's a tomb, cut into the rock. The stone's been rolled away. I should talk to that lady first."); return tombLook(h); },
  "use tomb": (h, s) => DO["look tomb"](h, s), "open tomb": h => say(h, "Somebody already did. Somebody very strong."),
  "look stone": h => say(h, "It's as big as a car! It would take lots of people to roll that. But it was already open when Mary came."),
  "push stone": async h => { shove_("stone"); await say(h, "Hnnngh. Nope. Not even a wiggle. So it wasn't me."); },
  "look bird": h => say(h, "It's singing its heart out."), "talk bird": async h => { gag("bird"); await say(h, "Tweet tweet? ...It looked at me like I'd said something rude."); },
  "look thomas": h => say(h, "That's Thomas. He likes proof. We'd get along."),
  "talk thomas": (h, s) => thomas(h, s),
  "look gran": h => say(h, "That's Gran."), "look angel": h => say(h, "An angel. It's so bright I forgot what I was going to write."), "look crowd": h => say(h, "Everyone's cheering!"), "look roman": h => say(h, "He's very quiet.")
});
const COMBO = {
  "basin+jug": async h => { lose("basin"); lose("jug"); sfx("splash"); set("filled"); give(h, "bath"); await say(h, "Glug, glug, glug. One basin of water, and I only spilled a bit. On my shoe."); },
  "bath+towel": h => say(h, "If I put the towel in now, it'll be a very wet towel."),
  "basket+crust": h => say(h, "One crust in a big basket. It looks lonely."),
  "carrot+scroll": h => say(h, "Snack. Or read. Not both. Gran's rule.")
};
const SELF = {
  scroll: h => scrollRead(h), carrot: h => say(h, "I'd eat it, but somebody woolly needs it more."), crust: h => say(h, "I'm saving it. Well. I'm TRYING to save it."),
  pillow: async h => { gag("nap"); await say(h, "Just for a second... zzz. Oh! It really works."); }, basket: async h => { gag("hat"); await say(h, "It's a hat! It's a very fishy hat."); }, lunch: h => say(h, "It's not mine. It's for Jesus. Be strong, tummy."),
  basin: h => say(h, "It does make a good hat. But that's not on the list."), palm: h => say(h, "Swish, swish. I'm a very small tree."), towel: h => say(h, "I'm already dry. It's for somebody else."), clover: h => say(h, "I'm not a donkey. Ask anybody.")
};

// ---------- scenes
async function fed(h) { set("fedAll"); await quote("jesus", "gather"); await say("peter", "Twelve baskets left over! From ONE lunch!"); await say("boy", "I only gave him a little bit. He made it ENOUGH."); await quote("jesus", "bread"); await found("bread"); }
async function foundSheep(h) { set("sheep"); anim("woolly", "hop"); await say("woolly", "BAAA!"); await say(h, "Gotcha! You're safe now. You're all right."); await quote("jesus", "rejoice"); await quote("jesus", "shepherd"); await say(h, "So if I got lost, he'd come and look for ME."); await found("shepherd"); }
async function bartSees(h) {
  await quote("jesus", "call"); await quote(h, "cheer"); anim("bart", "jump"); kneel("bart"); await quote("jesus", "want"); await quote("bart", "see"); await quote("jesus", "healed"); kneel("bart", 0); set("sees"); sfx("sparkle"); anim("bart", "awe");
  await say("bart", "Oh. OH! There's so MUCH of it!"); await say(h, "Of what?"); await say("bart", "EVERYTHING! Is that a tree? It's so TALL! Is that a goose? It's so... goose!"); anim("bart", "leap"); await quote("jesus", "light"); await say(h, "He turned the lights on for Bartimaeus. Outside and inside."); await found("light"); }
async function zacDown(h) {
  await quote("jesus", "comedown"); S.f.up = false; set("down"); await wait(1500); await say("zac", "He knows my NAME. He wants to come to MY house!"); await say("zac", "NOBODY comes to my house. I've got forty chairs, and nobody's ever sat on one!");
  await say("narr", "People grumbled. They said, why would Jesus eat with a man like that?"); await payUp(h); }
async function payUp(h) { await quote("zac", "four"); if (!await payback()) return say(...Q.payBack); set("zacDone"); await say("zac", "All gone! And I'm not even sad! I feel... light. Is that how it works?"); anim("zac", "dance"); await quote("jesus", "lost"); await say(h, "He came to find people. Even the ones nobody saves a seat for."); await found("seeker"); }
{ const was = DO["talk zac"]; DO["talk zac"] = (h, s) => s.f.down && !s.f.zacDone ? payUp(h) : was(h, s); DO["use zac"] = DO["talk zac"]; }

async function ride(h) {
  if (!has("palm")) return say(h, "He's ready to ride! But I want something to wave. Everybody waves a palm branch for a king.");
  await say(h, "Here he comes! Everybody shout together!"); if (!await hosanna()) return say(...Q.hosannaBack); lose("palm"); S.f.sc_ride = true;
  await cut("gate", "The King comes in", async () => { await withIn(["crowd"], "gate", async () => { sfx("fanfare"); rideIn(); await quote("eli2", "hosanna"); anim("magda", "dance"); anim("eli2", "dance"); await say("biscuit", "HEE HAW!"); await say("nia", "Even Biscuit's cheering!"); await say("nia", "No army. No big horse. He came so gently that a donkey wasn't scared."); }); }, ["nia"]);
  delete S.f.sc_ride; set("king"); await found("king"); await say(h, "He's gone up to a room above the street, to have supper with his friends. I'll follow them."); }

async function wash(h) {
  await cut("upper", "The last supper", async () => {
    await say("narr", "Then Jesus got up from the table, tied the towel around his waist, and knelt down on the floor."); S.f.sc_kneel = true; draw(); sfx("splash"); await say("narr", "One by one, he washed his friends' dirty feet."); await say("peter", "No! Not MY feet! You're the Teacher! That's a servant's job!"); await say("narr", "But Jesus washed them anyway. Because he loved them."); await quote("jesus", "feet");
    await say("nia", "The king of everything is on the floor, washing toes."); delete S.f.sc_kneel; draw(); await say("narr", "Then he took bread. He thanked God, and he broke it, and gave it to them."); await quote("jesus", "body"); await say("nia", "What does he mean, given?"); await say("peter", "I don't know. But he looks sad. And he won't stop loving us."); await quote("jesus", "love"); }, ["nia"]);
  delete S.f.sc_kneel; set("washed"); await found("servant"); await say(h, "It's late. Jesus has gone out to a garden to pray. I'll ask Peter what happens next."); }

async function theHill(h) { // no puzzles, no jokes, nothing to click: just the story
  await say("peter", "They came in the night, with torches. They took him away. He hadn't done anything wrong."); await say(h, "Gran? I don't like this part."); await say("gran", "I know, my love. It's the saddest part. I'll be right here with you the whole time.");
  await cut("hill", "Friday", async () => {
    await say("narr", "Some powerful people were angry with Jesus. He had never done one wrong thing. But they had him put on a cross to die."); await quote("jesus", "forgive"); await say("nia", "He's forgiving them. Even now."); await say("narr", "In the middle of the day, the whole sky went dark."); await wait(600); await quote("jesus", "finished"); await wait(1100); await quote("roman", "surely"); await wait(500);
    await say("nia", "Gran, he stopped a whole storm. Why didn't he stop this?"); await say("gran", "He could have. He chose to stay."); await say("gran", "Everything wrong that anybody ever did, he carried it for us. So that we can be forgiven, and come home to God."); await say("narr", V("world")); }, ["nia"]);
  await found("gave"); await say(h, "Is that the end?"); await say("gran", "No, sweetheart. Wait until Sunday."); set("cross"); }

async function tombLook(h) {
  await say(h, "Clue number two. The cloths he was wrapped in are still lying here. But he isn't."); sfx("sparkle");
  await withIn(["angel"], "garden", async () => { await quote("angel", "looking"); await quote("angel", "risen"); }); set("angelSeen"); await say(h, "Risen? As in... ALIVE?");
  await cut("garden", "Somebody in the garden", async () => { await withIn(["jesus"], "garden", async () => { await say("narr", "Mary turned around, and saw somebody standing there. She thought he was the gardener."); await quote("jesus", "crying"); await say("magda", "Sir, if you moved him, please tell me where he is."); await wait(700); await quote("jesus", "mary"); anim("magda", "awe"); kneel("magda"); await say("magda", "Teacher!"); await say("narr", "She knew his voice the moment he said her name."); }); kneel("magda", 0); anim("magda", "leap"); await quote("magda", "seen"); }, ["nia"]);
  await found("alive"); set("told"); await say(h, "Clue number three! He's ALIVE! I have to tell Peter and Thomas!"); }

async function thomas(h, s) {
  if (!s.f.told) return say("thomas", "I'm not talking today. I'm just sitting with my friends, being sad.");
  if (!s.f.metThomas) { set("metThomas"); await say(h, "Thomas! He's alive! Mary saw him!"); await quote("thomas", "unless"); await say(h, "You want proof. I respect that. I've brought my notebook."); }
  if (!await clues()) return say(...Q.cluesBack); await say("thomas", "That's a very good list. But I still wish I could see him for myself.");
  await cut("upper", "One week later", async () => { await say("narr", "All the doors were locked. And then, there was Jesus, standing right there in the room."); await withIn(["jesus"], "upper", async () => { anim("thomas", "take"); await quote("jesus", "peace"); await wait(300); await quote("jesus", "stop"); await wait(500); kneel("thomas"); await quote("thomas", "mylord"); await quote("jesus", "notseen"); kneel("thomas", 0); await say("nia", "Not seen, and still believed. That's people like me. He was thinking about ME."); }); }, ["nia"]);
  await found("god"); set("believes"); await finale(); }

async function finale() {
  await cut("attic", "Back in the attic", async () => { await say("poppy", "We're back! My sock's still here!"); await say("theo", "I brought you some bread, Gran. It's two thousand years old. It's still good."); await say("gran", "Welcome home, my loves. Now, Nia. You asked the best question in the attic."); await say("gran", "Who is Jesus?"); await say("nia", "I've got a whole notebook. Can everybody help?"); }, ["poppy", "theo", "nia"]);
  while (!await who()) await say("gran", "Take your time, dear. It's worth getting right.");
  await cut("attic", "The best question", async () => { await say("gran", "Beautiful. Now, here's a thing. One day, Jesus asked his friends that very same question."); await say("narr", V("whoami")); await say("nia", "What did they say?"); await say("gran", "Peter answered first. Of course he did."); await say("narr", V("messiah")); await say("gran", "And he still asks everybody. So, what about you?");
    if (!zip) await choose([["He's God's Son. And he's my friend.", async () => say("gran", "Oh, that makes my old heart sing.")], ["He's the Savior. He came to find me.", async () => say("gran", "He did, sweetheart. He really did.")], ["I'm still finding out.", async () => say("gran", "That's a very good answer. Keep looking. He loves being found.")]]);
    await say("theo", "Is he still around? I miss him already."); await say("gran", "The last thing he told his friends in Matthew's book is my favorite of all."); await say("narr", V("always")); await say("poppy", "Always? Even at the dentist?"); await say("gran", "ESPECIALLY at the dentist."); }, ["poppy", "theo", "nia"]);
  await goodNews(); await say("gran", "And here's the best bit. This story isn't only for you. It's for giving away."); await quote("narr", "nations"); await think("sendout"); await talkAbout(6); set("won"); ending(); }

// ---------- chapters
let chapterNow = s => s.f.cross ? 6 : s.f.zacDone && s.f.sees ? 5 : s.f.sheep ? 4 : s.f.storm ? 3 : s.f.born && s.f.read ? 2 : 1;
let CHAPTER = { 1: "A Promise and a Baby", 2: "The Storm That Listened", 3: "Bread, Fish and One Lost Sheep", 4: "The Road to Jericho", 5: "The King on the Donkey", 6: "The Empty Tomb" };
const moveTo = (h, r, x) => { S.hero = h; S.at[h] = [r, x, 430]; snap = true; draw(); save(); };
let SCENE = {
  2: async () => { await cut("attic", "Meanwhile, in the attic", async () => { await say("poppy", "I MET HIM! I met Jesus! He held my FINGER!"); await say("gran", "And that baby grew up, Poppy. He learned to walk, and to talk, and to build things with Joseph."); await say("gran", "When he was about thirty, he started telling everyone about God. And people followed him everywhere."); await say("theo", "Is it my turn? I've packed a sandwich."); sfx("zap"); await say("nia", "He's gone. He left a trail of crumbs."); }, ["poppy", "theo", "nia"]); if (!has("crust") && !S.f.goose) S.inv.theo.push("crust"); moveTo("theo", "lake", 560); await say("theo", "Ooh, a beach! And I've eaten nearly all my sandwich already."); await say("gran", "Look for Jesus, Theo. And say hello to Peter. If you need something from Poppy's story, tap her picture."); },
  3: async () => { moveTo("theo", "lake", 1000); await say("gran", "Everybody heard what Jesus could do. The next time he sat down on a hillside, thousands of people came to listen."); await say("theo", "It's up that path! I can hear them! I can hear their TUMMIES!"); },
  4: async () => { moveTo("theo", "meadow", 1080); await say("gran", "He's on the move again, dear. He's walking down the road to Jericho."); await say("theo", "Wait for me! I've got short legs and a full tummy!"); },
  5: async () => { await cut("attic", "Nia's turn", async () => { await say("theo", "He fed EVERYBODY, Gran! And there were leftovers!"); await say("nia", "I've made a list of who he might be. A teacher. A doctor. A king. I'd like to check."); await say("gran", "Then you'd better go to Jerusalem. Take your notebook."); await say("poppy", "Say hi to him from me!"); sfx("zap"); }, ["poppy", "theo", "nia"]); moveTo("nia", "gate", 170); await say("nia", "Jerusalem. Population: extremely busy. I'll start by talking to Peter."); },
  6: async () => { await cut("garden", "Sunday morning", async () => { await say("narr", "On the third day, very early, while it was still dark, somebody came to the garden."); }, []); moveTo("nia", "garden", 180); await say("nia", "The birds are up. And there's somebody crying. I'll go and see if she's all right."); }
};
let SKIT = [
  ["goat", s => s.f.pillow, () => cut("town", "Back at the inn", async () => { await say("keeper", "Good news! The man got out of my soup pot!"); await say("keeper", "Bad news. The goat got in."); })],
  ["turns", s => s.f.sees && !s.f.zacDone, () => cut("attic", "Back in the attic", async () => { await say("poppy", "Is Theo STILL there? Has he got a goose? I heard a goose."); await say("nia", "He's helping people. He's got crumbs on his chin and he's helping people."); await say("gran", "That's how it usually goes, dear. You spend time with Jesus, and it rubs off."); }, ["poppy", "nia"])]
];

// ---------- what to do next, in order. The hints read this list.
let STEP = [
  { ok: s => s.f.metAsa, by: "poppy", room: "town", act: "talk keeper", hint: "That busy innkeeper looks like he needs to tell somebody something. Talk to Asa." },
  { ok: s => s.f.scroll, by: "poppy", room: "town", act: "take scroll", hint: "There's an old scroll sticking out of the clay jar in Bethlehem. Pick it up." },
  { ok: s => s.f.read, by: "poppy", room: "town", item: "scroll", self: 1, hint: "Read the scroll! Tap it in your pockets, then tap Poppy's own picture." },
  { ok: s => s.f.carrot || s.f.fed, by: "poppy", room: "town", act: "take cart", hint: "Woolly the sheep is sitting on the hay. He loves carrots. There's a vegetable cart in Bethlehem." },
  { ok: s => s.f.fed, by: "poppy", room: "hills", item: "carrot", act: "use woolly", hint: "Give the carrot to Woolly, up on the shepherds' hill." },
  { ok: s => s.f.hay, by: "poppy", room: "hills", act: "take hay", hint: "Woolly has moved! Pick up the hay." },
  { ok: s => s.f.cloth, by: "poppy", room: "town", act: "take cloth", hint: "A new baby needs clean cloths. There are some on the line by the inn." },
  { ok: s => s.f.bed, by: "poppy", room: "stable", item: "hay", act: "use manger", hint: "Put the hay in the manger, in the stable." },
  { ok: s => s.f.wrapping, by: "poppy", room: "stable", item: "cloth", act: "use mary", hint: "Give the clean cloths to Mary, in the stable." },
  { ok: s => s.f.born, by: "poppy", room: "hills", act: "talk eli", pick: /manger/, hint: "The baby is here! Go and tell Eli, up on the hill." },
  { ok: s => s.f.metPeter, by: "theo", room: "lake", act: "talk peter", hint: "Talk to Peter, the fisherman on the lake shore." },
  { ok: s => s.f.goose, by: "theo", room: "lake", item: "crust", act: "use goose", hint: "Crumbs the goose is sitting on the rope. Theo has a sandwich crust. Geese love crusts." },
  { ok: s => s.f.rope, by: "theo", room: "lake", act: "take rope", hint: "The goose has moved. Pick up the rope!" },
  { ok: s => s.f.net, by: "theo", room: "lake", item: "rope", act: "use net", hint: "Use the rope to mend the fishing net." },
  { ok: s => s.f.pillow, by: "poppy", room: "town", act: "take pillow", hint: "Jesus is tired, and needs something soft. Tap Poppy's picture. There's a pillow on the windowsill of the inn." },
  { ok: s => s.f.soft, by: "theo", room: "lake", item: "pillow", act: "use boat", hint: "Put the pillow in Peter's boat." },
  { ok: s => s.f.storm, by: "theo", room: "lake", act: "use boat", hint: "Everything's ready. Climb into the boat!" },
  { ok: s => s.f.askedBoy || s.f.lunch, by: "theo", room: "meadow", act: "talk boy", pick: /share/, hint: "Everybody's hungry. There's a boy with a lunch on the hillside. Ask him if he'd like to share it." },
  { ok: s => s.f.basket, by: "theo", room: "lake", act: "take basket", hint: "The boy needs something to carry his lunch in. There's a big basket on the lake shore." },
  { ok: s => s.f.lunch, by: "theo", room: "meadow", item: "basket", act: "use boy", hint: "Give the basket to the boy, so he can put his lunch in it." },
  { ok: s => s.f.fedAll, by: "theo", room: "meadow", item: "lunch", act: "use jesus", hint: "Give the little lunch to Jesus, and see what he does." },
  { ok: s => s.f.hunt, by: "theo", room: "meadow", act: "talk jesus", pick: /lose/, hint: "Talk to Jesus again. Ask him if he ever loses anybody." },
  { ok: s => s.f.sheep, by: "theo", room: "meadow", act: "use bushes", hint: "The lost sheep is somewhere in the thorny bushes. Use them to go and look." },
  { ok: s => s.f.metBart, by: "theo", room: "road", act: "talk bart", hint: "Somebody's shouting by the side of the Jericho road. Talk to Bartimaeus." },
  { ok: s => s.f.sees, by: "theo", room: "road", act: "talk jesus", pick: /shouting/, hint: "Tell Jesus that Bartimaeus is shouting for him." },
  { ok: s => s.f.metZac, by: "theo", room: "road", act: "talk zac", hint: "That small man in the fancy robe can't see a thing. Talk to Zacchaeus." },
  { ok: s => s.f.crate, by: "theo", room: "road", act: "take crate", hint: "Zacchaeus needs a step. There's an empty fig crate at the end of the road." },
  { ok: s => s.f.up || s.f.down, by: "theo", room: "road", item: "crate", act: "use tree", hint: "Put the crate by the tree, so Zacchaeus can climb up." },
  { ok: s => s.f.down, by: "theo", room: "road", act: "talk jesus", pick: /up that tree/, hint: "Tell Jesus about the man in the tree." },
  { ok: s => s.f.zacDone, by: "theo", room: "road", act: "talk zac", hint: "Zacchaeus wants to pay everybody back. Talk to him, and help him count." },
  { ok: s => s.f.metPeterG, by: "nia", room: "gate", act: "talk peter", hint: "Talk to Peter by the city gate." },
  { ok: s => s.f.clover, by: "theo", room: "meadow", act: "take clover", hint: "Biscuit the donkey needs a sweet treat. Tap Theo's picture. There's clover on the green hillside." },
  { ok: s => s.f.colt, by: "nia", room: "gate", item: "clover", act: "use biscuit", pick: /Lord/, hint: "Give the clover to Biscuit. If anybody asks why, tell them the Lord needs him." },
  { ok: s => s.f.palm || s.f.king, by: "nia", room: "gate", act: "take palm", hint: "Everybody waves a palm branch for a king. Take one from the palm tree." },
  { ok: s => s.f.king, by: "nia", room: "gate", item: "palm", act: "use jesus", hint: "Wave the palm branch for Jesus." },
  { ok: s => s.f.metSupper, by: "nia", room: "upper", act: "talk jesus", hint: "Go up to the upstairs room, and talk to Jesus." },
  { ok: s => s.f.basin, by: "nia", room: "upper", act: "take basin", hint: "Jesus needs a basin of water. There's an empty basin in the upstairs room." },
  { ok: s => s.f.jug, by: "nia", room: "upper", act: "take jug", hint: "Now some water. Pick up the water jug." },
  { ok: s => s.f.filled, by: "nia", room: "upper", item: "jug", with: "basin", hint: "Use the jug on the basin to fill it with water." },
  { ok: s => s.f.towel, by: "nia", room: "upper", act: "take towel", hint: "He needs a towel as well. There's one hanging up in the upstairs room." },
  { ok: s => s.f.gotBath, by: "nia", room: "upper", item: "bath", act: "use jesus", hint: "Give the basin of water to Jesus." },
  { ok: s => s.f.gotTowel, by: "nia", room: "upper", item: "towel", act: "use jesus", hint: "Give the towel to Jesus." },
  { ok: s => s.f.cross, by: "nia", room: "upper", act: "talk peter", hint: "Talk to Peter, in the upstairs room." },
  { ok: s => s.f.metMagda, by: "nia", room: "garden", act: "talk magda", hint: "Somebody's crying in the garden. Talk to Mary Magdalene." },
  { ok: s => s.f.told, by: "nia", room: "garden", act: "look tomb", hint: "Look inside the open tomb." },
  { ok: s => s.f.won, by: "nia", room: "upper", act: "talk thomas", hint: "Go back to the upstairs room, and tell Thomas the good news." }
];
let GOAL = {
  1: [["Read God's old promise", s => s.f.read], ["Get the stable ready for a baby", s => s.f.wrapped], ["Tell somebody the good news", s => s.f.born]],
  2: [["Help Peter get the boat ready", s => s.f.net && s.f.soft], ["Cross the lake with Jesus", s => s.f.storm]],
  3: [["Find some food for the crowd", s => s.f.fedAll], ["Find the one lost sheep", s => s.f.sheep]],
  4: [["Help Bartimaeus meet Jesus", s => s.f.sees], ["Help Zacchaeus see Jesus", s => s.f.zacDone]],
  5: [["Fetch the donkey for the King", s => s.f.colt], ["Welcome the King", s => s.f.king], ["Bring water and a towel", s => s.f.washed], ["Stay close to Peter", s => s.f.cross]],
  6: [["Find out why Mary is crying", s => s.f.metMagda], ["Look inside the tomb", s => s.f.told], ["Tell Thomas", s => s.f.believes]]
};
let LEADS = {
  1: [["Shift a sheep off the hay", s => s.f.hay], ["Find something to wrap a baby in", s => s.f.cloth]], 2: [["Move a goose", s => s.f.goose], ["Team up: pick the right pillow", s => s.f.pillow]],
  3: [["Ask a boy about his lunch", s => s.f.askedBoy || s.f.lunch], ["Find a basket", s => s.f.basket]], 4: [["Find a step for a short man", s => s.f.up || s.f.down]], 5: [["Borrow a donkey's favorite snack from Theo", s => s.f.clover], ["Team up: play for a donkey", s => s.f.colt]], 6: [["Collect three clues", s => s.f.told]]
};
const nudgeOf = q => `${HERO[q.by].name} could help somebody ${{ hills: "up on the hill", town: "in Bethlehem", stable: "in the stable", lake: "by the lake", meadow: "on the green hillside", road: "on the Jericho road", gate: "by the city gate", upper: "in the upstairs room", garden: "in the garden", camp: "by the fire", trees: "by the olive trees", shore: "on the beach, long before", loft: "in the attic" }[q.room]}.`;

// ---------- what the children find out about Jesus: [title, in a child's words, verse]
let DISCO = {
  promised: ["The Promised One", "God promised to send Jesus, hundreds of years before he was born.", "ruler"], immanuel: ["God With Us", "Jesus is God, come to be with us. He started out as small as we did.", "immanuel"], savior: ["The Savior", "Jesus came to rescue us, and the good news is for everybody.", "savior"],
  waves: ["Lord of Wind and Waves", "Jesus is in charge of everything, even storms. When we're scared, we can trust him.", "still"], bread: ["The Bread of Life", "Jesus gives us what we need most of all. With him, a little is enough.", "bread"], shepherd: ["The Good Shepherd", "Jesus knows every one of us, and he looks for us when we're lost.", "shepherd"],
  light: ["The Light of the World", "Jesus helps us see. With him, we're not in the dark.", "light"], seeker: ["The Friend Who Finds You", "Jesus loves people that nobody else likes. He came to find them, and to change them.", "lost"], king: ["The Gentle King", "Jesus is the King. He didn't come to fight. He came in peace.", "hosanna"],
  servant: ["The King Who Serves", "Jesus showed his love by helping. He asks us to love each other the same way.", "love"], gave: ["The One Who Gave Himself", "Jesus died for us, so we can be forgiven. That's how much God loves us.", "world"], alive: ["Alive!", "Jesus didn't stay dead. He's alive, today and forever!", "risen"], god: ["My Lord and My God", "We can't see Jesus the way Thomas did, but we can still believe in him.", "notseen"]
};
let GAGS = { choir: "Conducted a sheep choir", marsh: "Toasted a mitten", fluff: "Lost an arm in a sheep", star: "Tried to pick up a star", inn: "Counted the goats", earsies: "Wore a donkey's ears", palace: "Looked for a trumpet guy", nest: "Became an egg", fish: "Ran out of arms", bush: "Knocked on a bush", echo: "Met a polite echo", tug: "Lost a tug-of-war to a donkey", bird: "Offended a bird", nap: "Tested a pillow", hat: "Wore a fishy hat" };

// ---------- small talk
const SHRUG = {
  take: { poppy: ["I can't lift that. I tried with my eyebrows and everything!", "It's stuck to the world."], theo: ["That won't fit in my pockets. My pockets are mostly crumbs.", "I'll leave it here. It looks happy."], nia: ["That's not on my list.", "I don't take things unless I need them."] },
  talk: { poppy: ["HELLO! ...It's not a big talker.", "I told it a secret. It's good at secrets."], theo: ["I said hi. It's thinking about it.", "It's shy. That's okay."], nia: ["No comment. I've written that down.", "I asked it three questions. It's hiding something."] },
  use: { poppy: ["I poked it! Nothing happened. I'll poke it again later.", "Hmm. Nope!"], theo: ["I don't think it does anything. Same as me on Saturdays.", "I gave it a little pat."], nia: ["That didn't work. I'll cross it off.", "I need a better plan."] },
  look: { poppy: ["Ooh! Look at that!"], theo: ["That's nice."], nia: ["Noted."] }, give: { poppy: ["I've got nothing for it but a high five."], theo: ["I gave it a smile."], nia: ["I have nothing to give it. Yet."] }
};
const WONT = {
  open: { poppy: ["It doesn't open. I said open sesame AND please."], theo: ["I can't find the opening bit."], nia: ["No lid, no latch, no hinge."] }, close: { poppy: ["It's closed! Or it's just really quiet."], theo: ["It's as closed as it gets."], nia: ["Already closed. I checked."] },
  push: { poppy: ["HNNNG! It didn't move. I think I did."], theo: ["I pushed it a bit. It pushed me a bit."], nia: ["Pushing had no effect."] }, pull: { poppy: ["I pulled and pulled and fell on my bottom."], theo: ["I pulled it. My arm got longer."], nia: ["Pulling had no effect either."] }
};
const ODD = {
  hands: { poppy: "It hasn't got any hands, silly!", theo: "I held it out. It didn't take it.", nia: "It has no hands. I've checked." }, mine: { poppy: "I've got it already!", theo: "It's already in my pocket. With the crumbs.", nia: "I've already got that. It's ticked off." },
  isopen: { poppy: "It's open!", theo: "It's already open.", nia: "It's open already." }, isshut: { poppy: "It's shut!", theo: "It's already shut.", nia: "It's shut already." },
  doorshut: { poppy: "No way! There's more to see!", theo: "I'd rather leave it open. For friends.", nia: "I'll leave it open. We'll need to come back." }, doorpush: { poppy: "WHEEE! It swings!", theo: "It's a gate. It's good at its job.", nia: "It opens by itself when you walk up to it." }
};
const HANDY = { "talk scroll": "I think it wants me to read it.", "open scroll": "The words have come loose. I'll have to put them in order.", "push pillow": "Boof. Very soft.", "open basket": "It's a good, empty basket.", "push jug": "It went slosh.", "pull rope": "It's nice and strong.", "talk palm": "It whispered swish." };
const verbLines = () => { const L = []; for (const T of [SHRUG, WONT]) for (const v in T) for (const h in T[v]) for (const t of T[v][h]) L.push(`${h}: ${t}`); for (const k in ODD) for (const h in ODD[k]) L.push(`${h}: ${ODD[k][h]}`); for (const h in HERO) for (const k in HANDY) L.push(`${h}: ${HANDY[k]}`); return L; };

// ---------- animals and passers-by that live in each place
const LIVES = { hills: [["lamb", 5]], town: [["chicken", 3], ["folk", 2]], stable: [["mouse", 2], ["chicken", 1]], lake: [["chicken", 1]], meadow: [["folk", 5]], road: [["folk", 3], ["chicken", 2]], gate: [["folk", 5]], upper: [["mouse", 1]], garden: [["squirrel", 2]] };
const CHAT = { chicken: ["Bawk!", "Buh-GAWK?", "Bok."], mouse: ["Squeak!", "Eep!"], squirrel: ["Chitter!", "MY nut!"], folk: ["Hello, little one!", "Have you seen Jesus?", "What a day!"], lamb: ["Meh!", "Baa!"] };
const VILLAIN = {};
function feel(who, t) { // how a line is felt, read from its words
  if (who === "jesus") return /children|friend|peace|rejoice|must stay|good shepherd/i.test(t) ? "happy" : "";
  if (REFS.has(t) && /not be afraid|n't be afraid|good news|risen|glory|hosanna|my lord|seen the lord|cheer up/i.test(t)) return "happy";
  if (/\b(sorry|sad|saddest|crying|miss|poor|cry|tears?|lonely|scared|took him away|taken|died?|dark|didn't even know)\b/i.test(t)) return "sad";
  if (/[?]!|![?]|\b(aa+h*|whoa|storm|bail|oh no|what\?|hold on|drown|asleep!)\b/i.test(t)) return "shock";
  if (/\b(full!|worst)\b/i.test(t)) return "angry";
  if (/\b(ha|hooray|yes|great|love|loved|perfect|beautiful|wonderful|thank|thanks|nice|good|best|lovely|happy|alive)\b/i.test(t) || /!$/.test(t)) return "happy";
  return /[?]$|\b(hm+|suppose|weird|probably|maybe)\b/i.test(t) ? "sly" : ""; }
