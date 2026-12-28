# Shardfall

A 3D real-time strategy game in the browser: three asymmetric factions, three maps, four difficulty levels, mouse and touch controls. No build step; open `index.html` (three.js r128 loads from cdnjs).

| File | What it holds |
| --- | --- |
| `data.js` | Factions, units, buildings, maps. Tune balance here |
| `sim.js` | Rules: economy, pathing, combat, fog, commands, save/load. No DOM |
| `ai.js` | Computer opponent, plays through the same commands as a person |
| `view.js` | three.js rendering, building models, effects, camera |
| `gfx.js` | PBR shaders, reflections, ambient occlusion, bloom, filmic grade |
| `tex.js` | Photo-scanned surfaces, packed as data (colour, normal, roughness) |
| `units.js`, `units_hi.js` | Baked units and buildings with their moving parts: the light set, and the full set that larger screens add. Generated, do not edit |
| `art/` | Title and briefing pictures of each faction, portrait and landscape, taken in the game |
| `scans.js` | Photo-scanned rocks, crates, barrels and machines with one shared texture atlas. Generated |
| `audio.js` | Mixer: clips, unit replies, race adviser, music, distance and echo |
| `snd/` | The sound itself as data, loaded after the game appears. Generated |
| `tools/units.src.js`, `tools/buildings.src.js` | The sculpts: edit these, then run `tools/sculpt.js`. `mv(...)` marks a part that moves |
| `tools/hard.js` | Bevelled solids, wall plates, louvres and bolts for the two built factions |
| `tools/mycel.src.js` | Mycel units and buildings: living shapes that melt together |
| `tools/scans.js` | Cuts scanned models down to game size |
| `tools/voices.py`, `tools/speak.py`, `tools/sound.py` | Spoken lines, text to speech, and mastering into `snd/` |
| `ui.js` | Input, HUD, menus, autosave |

`node sim.test.js 1 hard v` plays every matchup, checks invariants and prints balance.
`node unit.test.js` checks how every unit behaves: moving, holding, attacking, patrolling, mining, repairing and abilities.

## How buildings move

Each building runs on its own clock, set in `live()` in `view.js`: slow at rest, faster while it works, faltering when badly hurt. The shader gets it through `iQ`: turret angle, recoil or door, clock, and mode (10 steel, 20 flesh, 30 gold, plus how hard it works; plus 9 when the lights are out). `fumes()` adds smoke, sparks and spores. Collapses are in `fx.R`.

## Battle effects

All particles go through `fx.p()` in `view.js` and are drawn by `puff` in `gfx.js`, which knows five kinds: spark, smoke, fireball that cools into soot, flame, and liquid drop. `fx.boom()` is an explosion and `fx.struck()` a hit, which depends on what was struck. Keep flashes short and smoke thin, so units stay visible.

To rebuild the units: `cd tools && npm i meshoptimizer@0.22.0 && node sculpt.js && node sculpt.js join`.

To rebuild the props: `node tools/scans.js <folder>`, where the folder holds one Poly Haven glTF model per subfolder, saved as `m.gltf`. It needs Python with Pillow.

To rebuild the sound: `python3 tools/speak.py <kokoro model> <say folder> 0 1`, then `python3 tools/sound.py <packs folder> <say folder>`. This needs `sherpa-onnx==1.12.26`, numpy and ffmpeg.

## How units move

`GAIT` in `view.js` gives each unit a way of walking, and `MV` in `gfx.js` carries it out on the graphics card: jointed legs, body weight, tank tracks. Steps follow the ground actually covered, so feet do not slide. `cyc` must match the step length and ground time (`L`, `D`) in `MV`. `TRACK` repeats the track sizes from `tools/units.src.js`.

## Rules worth knowing

- Every finished building can be built up once: 25% more life, and a bonus by role (`imp` in `data.js`).
- Auto graphics moves along a ladder (`LV` in `view.js`) of quality, resolution and corner shading. Phones start with the light models and swap in `units_hi.js` once it arrives.

- Mycel units hatch from larvae, one every `LARVA` seconds for each headquarters, up to three.
- Cloaked and burrowed units can be hit only near a detector or inside a headquarters scan.
- Casters and headquarters spend energy, which refills over time.
- Vanguard production buildings can lift off and land elsewhere. Below a third of their life they burn.
- Orders include attack-move, hold, stop and patrol. Dashed lines show where selected units are headed.
- Placing a building shows a blueprint on a green and red grid, with the reason when a spot is blocked. It snaps to a legal spot one cell away. Shift places several in a row, and ordered sites stay marked until work starts.
- A Vanguard worker stays and builds, a Mycel worker becomes the building, and an Auric worker starts a warp-in and leaves.
- Holding Shift while training queues five.

## Credits

Surface scans are from [Poly Haven](https://polyhaven.com), CC0: Dirt Aerial 03, Brown Mud Rocks 01, Rock Face 03, Metal Plate 02, Rusty Metal 04, Bark Willow, Green Metal Rust, Fabric Leather 02 and Mud Cracked Dry 03. The sky reflected in metal is Poly Haven's Quarry 02, CC0, shrunk into `sky.js`. Scanned props are also from Poly Haven, CC0: Namaqualand Boulders 02, 04 and 06, Rock 07 and 09, Dead Quiver Trunk, Dead Tree Trunk, Barrel 01 and 03, Old Military Compressor, Portable Generator, Utility Box 02, Propane Tank, Concrete Road Barrier 02, Old Military Crate and Wooden Military Crate.

Sound effects are from CC0 packs on [OpenGameArt](https://opengameart.org): 100 CC0 SFX, 50 and 60 CC0 Sci-Fi SFX, 80 CC0 Creature SFX 1 and 2, 150 Combat Sound Effects, 63 Digital Sound Effects, Monster Sound Pack, 16 Monster Growls, Impacts/Gun SFX and Space Sound Effects. Music, also CC0 there: Kohle und Stahl, Dark Horse, Deep Space Array, Another space background track and Claimed by the Void. Voices speak original lines, made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0).

All units, buildings, effects and interface art are original to this project. Nothing is taken from StarCraft; Shardfall only aims for a similar mood.
