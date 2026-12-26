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
| `units.js` | Baked unit sculpts, full and light detail. Generated, do not edit |
| `tools/units.src.js` | The unit sculpts themselves: edit these, then run `tools/sculpt.js` |
| `ui.js` | Input, HUD, sound, menus, autosave |

`node sim.test.js 1 hard v` plays every matchup, checks invariants and prints balance.

To rebuild the units: `cd tools && npm i meshoptimizer@0.22.0 && node sculpt.js && node sculpt.js join`.

## Credits

Surface scans are from [Poly Haven](https://polyhaven.com), CC0: Dirt Aerial 03, Brown Mud Rocks 01, Rock Face 03, Metal Plate 02, Rusty Metal 04 and Bark Willow. All models, effects and interface art are original to this project. Nothing is taken from StarCraft; Shardfall only aims for a similar mood.
