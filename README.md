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
