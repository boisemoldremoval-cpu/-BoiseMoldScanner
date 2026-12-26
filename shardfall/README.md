# Shardfall

A 3D real-time strategy game in the browser: three asymmetric factions, three maps, four difficulty levels, mouse and touch controls. No build step; open `index.html` (three.js r128 loads from cdnjs).

| File | What it holds |
| --- | --- |
| `data.js` | Factions, units, buildings, maps. Tune balance here |
| `sim.js` | Rules: economy, pathing, combat, fog, commands, save/load. No DOM |
| `ai.js` | Computer opponent, plays through the same commands as a person |
| `view.js` | three.js rendering, procedural models, effects, camera |
| `gfx.js` | PBR shaders, reflections, ambient occlusion, bloom, filmic grade |
| `ui.js` | Input, HUD, sound, menus, autosave |

`node sim.test.js 1 hard v` plays every matchup, checks invariants and prints balance.
