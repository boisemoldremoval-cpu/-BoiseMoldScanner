# Leftovers of Tomorrow

A goofy point-and-click adventure in the style of the 1990s classics, told in five chapters. Mags (today), Dewey (1885) and Gus (2285) pass items through time to stop a tyrant casserole, a scheming roll of cling wrap, and the lunch Dewey forgot eleven months ago.

**Play:** open `game/index.html` in a browser. Nothing to install. Progress saves automatically. Each era is one continuous street: click anywhere to walk there, double-click to run, or click a place name to run straight to it.

| File | What it holds |
|---|---|
| `game/story.js` | Chapters 1 to 3: rooms, items, dialogue, puzzles and hints |
| `game/chapters.js` | Chapters 4 and 5, their characters and places, and the chapter scenes |
| `game/art.js` | The first characters, props and icons, plus the shading |
| `game/scenes.js` | Painted rooms, light, and more characters and props |
| `game/world.js` | The open streets: how places join, doors, critters, and the animations for characters and objects |
| `game/puppet.js` | How characters act: joints, eyebrows, eyelids, feelings, lip sync, gestures and bounce, plus moving details in rooms |
| `game/engine.js` | Camera, walking, verbs, inventory, speech, saves, sound |
| `game/test.js` | Plays the game automatically (needs Node and Playwright): `node game/test.js` |

## Useful open-source repositories

The game's code, art and sound are original; it includes nothing from these. They are the best starting points found for growing it. Check each licence before use.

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
