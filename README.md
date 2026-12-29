# Two point-and-click adventures

| Game | Open this file | What it is |
|---|---|---|
| **The Story Lantern** | `lantern/index.html` | A gentle, funny adventure for children about who Jesus is |
| **Leftovers of Tomorrow** | `game/index.html` | A goofy time-travel comedy in the style of the 1990s classics |

Both are made for phones, need nothing installed, and share the same 3D engine. Each folder stands on its own.

# The Story Lantern

Gran June has an old lantern in her attic. When it lights up, Poppy, Theo and Nia step into the story and help out: a bed of hay in Bethlehem, a boat in a storm, one boy's lunch, one lost sheep, a man up a tree, a king on a donkey, a basin and a towel, a quiet hill, and an empty tomb. Each quest ends with something the children found out about Jesus, and the verse it comes from.

**The Storytellers' Fire** is a second storyline, started with "Campfire stories" on the title page and kept in its own saved game. Mary, Peter, Bartimaeus, Zacchaeus, Mary Magdalene and Thomas sit round a campfire, and each has a story about Jesus to tell. But each one is stuck with a silly problem, and the way out always takes items from three times: Poppy at the campfire, Theo on the same beach long before, and Nia in Gran's attic today. Every solved problem opens a story, a small story game and a verse to learn by heart.

**Things a child has to look up and think about** run through both storylines:

- **Forgetful friends.** Eleven times, somebody loses a bit of their own story (the name of an angel, the place where Jesus died, how many fish were in the net) and will not part with an item until the player has found it. The game says where to look in a real Bible, not what it says there. "Help me" explains how to find the place, then gives the answer a letter at a time.
- **My journal.** After a discovery, one question with no wrong answer, something to look for in the Bible and something to try. A tree grows with every one. It is saved on that phone only.
- **The children's journals** and **Things to talk about**: what Poppy, Theo and Nia wrote down, and a question to talk over after every chapter.
- **The good news.** Each storyline ends with the gospel in five beads, each with its verse, a page that sorts what is true from what is mixed up, a gentle question that nobody has to answer, and passing it on to somebody else.
- **Bigger words**: a switch on the title page and in the menu for bigger text and more time to read.

- **Jesus and the angel only speak words from the Bible.** Every verse is in `lantern/verses.js` and nowhere else, and the test fails if either of them says anything that is not in that file.
- The children, their animals and the jokes are made up. The scene at the cross has no jokes and no puzzles.
- Nothing can be lost or spoiled, every puzzle has a "Help me" button, and there is always a hint.

## Bible words

The game shows the New International Version. The same table also holds the World English Bible, which is in the public domain. To switch, change `BIBLE` at the top of `lantern/verses.js` from `"NIV"` to `"WEB"`.

Please have a person check the NIV wording against a printed Bible before sharing the game widely. The NIV is copyrighted by Biblica. Its publisher does not allow new audio recordings of the text without permission, so the verses have no recordings: the phone's own reading voice reads them out. All other lines are recorded. Permission requests: https://www.biblica.com/permission-request-form/

Scripture taken from the Holy Bible, NEW INTERNATIONAL VERSION®, NIV® Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.® Used by permission. All rights reserved worldwide. "NIV" and "New International Version" are trademarks registered in the United States Patent and Trademark Office by Biblica, Inc.

| File | What it holds |
|---|---|
| `lantern/verses.js` | Every line of Scripture, with its reference, in both versions |
| `lantern/story.js`, `story2.js` | The six chapters: places, things, dialogue, scenes, quests and hints |
| `lantern/fire.js`, `fire3d.js` | The campfire storyline: its places, item puzzles, six stories and story games, and how they look |
| `lantern/bible.js` | The look-it-up puzzles and the journal |
| `lantern/gospel.js` | The good news, passing it on, the children's journals, talking points and bigger words |
| `lantern/shade.js` | Soft contact shadows, worked out from the finished picture |
| `lantern/show.js` | The little scenes that play when one thing is used on another |
| `lantern/team.js` | Team missions: each child sees a different piece in their own time, and it only works when they share it |
| `lantern/gestures.js` | How people act: gestures for each person and each verse, waiting poses, and the big scenes |
| `lantern/puzzles.js` | The hands-on puzzles, the "I found out" pages and the quest map |
| `lantern/cast3d.js`, `rooms3d.js`, `items3d.js` | People and animals, the 12 places, and the things in your pockets, all modelled in code |
| `lantern/mould.js` | The design sheet: the build, silhouette and face shape of every person and animal |
| `lantern/test.js` | Plays the game automatically: `ONLY=solve` checks the rules, `ONLY=play` taps through the whole story on phone screens (`WORLD=fire` for the campfire storyline), `ONLY=look` checks every screen size, `ONLY=talk` checks the talking |

The other files do the same jobs as in `game/`, below.

Sounds and music (all CC0, from OpenGameArt.org): [Happy Lullaby](https://opengameart.org/content/happy-lullaby-song17) by cynicmusic, [Snowfall](https://opengameart.org/content/snowfall), [Bluebonnet](https://opengameart.org/content/bluebonnet), [Catmint](https://opengameart.org/content/catmint) and [Forget Me Not](https://opengameart.org/content/forget-me-not) by Kistol, [Emotional piano loop](https://opengameart.org/content/emotional-piano-loop) by extenz, [Meadow Thoughts](https://opengameart.org/content/meadow-thoughts) by Écrivain, [sheep](https://opengameart.org/content/sheep-baa) by AntumDeluge, [donkey](https://opengameart.org/content/donkey-bray) by StarNinjas, [thunder](https://opengameart.org/content/rain-long-thunder) by WuxiaScrub, [rain](https://opengameart.org/content/rain-on-window-loop) by alxl, [chimes](https://opengameart.org/content/bell-dingschimes) by PWL, [waves](https://opengameart.org/content/beach-ocean-waves) by jasinski, posted by qubodup. The rest are listed under Credits.

# Leftovers of Tomorrow

A goofy point-and-click adventure in the style of the 1990s classics, told in five chapters. Mags (today), Dewey (1885) and Gus (2285) pass items through time to stop a tyrant casserole, a scheming roll of cling wrap, and the lunch Dewey forgot eleven months ago.

**Play:** open `game/index.html` in a browser. Nothing to install. It needs a browser with 3D graphics (WebGL). Progress saves automatically. Each era is one continuous street: click anywhere to walk there, double-click to run, or click a place name to run straight to it.

**Verbs:** Give, Pick up, Use, Open, Look at, Push, Close, Talk to, Pull. Pick one, then a thing; the sentence line shows what is about to happen. Without a verb, the one that lights up happens. On phones the menu can swap the panel for a ring of icons.

| File | What it holds |
|---|---|
| `game/story.js` | Chapters 1 to 3: rooms, items, dialogue, puzzles and hints |
| `game/chapters.js` | Chapters 4 and 5, their characters and places, and the chapter scenes |
| `game/world.js` | How places join into streets, which critters live where, and how a line's mood is read from its words |
| `game/icons.js` | Inventory pictures |
| `game/stage.js` | The 3D stage: light, materials, faces, poses, movements and particles |
| `game/cast3d.js` | All 22 characters and the critters, modelled in code |
| `game/rooms3d.js` | The 12 places, their objects, doors, and what objects do when touched |
| `game/world3d.js` | Keeps the 3D world in step with the story: camera, clicking, critters, title scene |
| `game/sound.js` | Voices, lip sync, effects and music |
| `game/verbs.js` | What each verb does to each thing, doors and drawers that stay open, and the lit verb |
| `game/acting.js` | Mouths, eyes, how each person stands and walks, and their little habits |
| `game/engine.js` | Walking, verbs, inventory, speech, cutscenes, saves, input |
| `game/audio/` | Recorded voices (one file per stretch of story), effects and music |
| `game/lib/` | three.js and the two fonts |
| `game/test.js` | Plays the game automatically (needs Node and Playwright): `node game/test.js` |

New or changed dialogue has no recording until one is made; the game falls back to a babble sound, and the test lists the lines.

## Credits

| What | From | Licence |
|---|---|---|
| 3D engine | [three.js](https://github.com/mrdoob/three.js) | MIT |
| Voices | Computer-generated with the [Kokoro](https://github.com/hexgrad/kokoro) voice model | Apache-2.0 |
| Sound effects | [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx), [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2), [25 CC0 bang/firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx), and the RPG, creature, sci-fi and loop packs by rubberduck; [mouse](https://opengameart.org/content/mouse-imitation) and [quail](https://opengameart.org/content/quail-imitation) by AntumDeluge; [51 UI sounds](https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks) | CC0 |
| Room sounds | [Birds](https://opengameart.org/content/ambient-bird-sounds) by isaiah658, [crickets](https://opengameart.org/content/crickets-ambient-noise-loopable) by Wolfgang_, [fireplace](https://opengameart.org/content/fireplace-sound-loop) by PagDev, [clock](https://opengameart.org/content/ticking-clock) by bart, [crowd](https://opengameart.org/content/crowd-shoutingspeaking-ambience) by StarNinjas, [wind](https://opengameart.org/content/wind1) by Luke.RUSTLTD | CC0 |
| Music, ending | [A respectable amount of Bounce](https://opengameart.org/content/a-respectable-amount-of-bounce) by Some Weirdo | CC0 |
| Music, today | [Wacky Workings](https://opengameart.org/content/wacky-workings) by Fupi | CC0 |
| Music, 1885 | [Miniature Saloon](https://opengameart.org/content/miniature-saloon) by Zane Little Music | CC0 |
| Music, 2285 | [Slime Hero](https://opengameart.org/content/slime-hero) by Louswan | CC0 |
| Fonts | Chango and Grandstander | SIL OFL 1.1 |

## Useful open-source repositories

The game includes nothing from these. They are the best starting points found for growing it. Check each licence before use.

| Repository | Use it for | Licence |
|---|---|---|
| [Quest-n-Click/quest-n-click](https://github.com/Quest-n-Click/quest-n-click) | Browser engine with verbs, several heroes, a visual editor and a puzzle solver | MIT |
| [carenalgas/popochiu](https://github.com/carenalgas/popochiu) | Adventure-game toolkit for the Godot editor | MIT |
| [godot-escoria/escoria-demo-game](https://github.com/godot-escoria/escoria-demo-game) | Another Godot adventure framework, with a demo | MIT |
| [adventuregamestudio/ags](https://github.com/adventuregamestudio/ags) | Long-running Windows editor made for this genre | See repo |
| [bladecoder/bladecoder-adventure-engine](https://github.com/bladecoder/bladecoder-adventure-engine) | Java engine and editor, desktop and mobile | Apache-2.0 |
| [kreezii/jsgam](https://github.com/kreezii/jsgam) | JavaScript point-and-click engine | MIT |
| [Liquidream/scumm-8](https://github.com/Liquidream/scumm-8) | Tiny pixel-art SCUMM-style engine for PICO-8 | MIT |
| [scummvm/scummvm](https://github.com/scummvm/scummvm) | Runs the original classics; good for studying how they work | GPL-3.0 |
| [inkle/ink](https://github.com/inkle/ink), [y-lohse/inkjs](https://github.com/y-lohse/inkjs) | Writing larger branching dialogue (inkjs runs it in a browser) | MIT |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | General browser game framework | MIT |
| [Orama-Interactive/Pixelorama](https://github.com/Orama-Interactive/Pixelorama) | Drawing and animating pixel art | MIT |
| [KilledByAPixel/ZzFX](https://github.com/KilledByAPixel/ZzFX) | Tiny sound-effect generator | MIT |
