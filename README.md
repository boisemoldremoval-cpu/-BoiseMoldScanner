# Ashfall Duel

An original third-person, build-and-shoot 1v1 for the browser. Pick one of two steampunk fighters: Cole Harrow, a boiler captain with a top hat and a steam pack, or Nadia Voss, a clockwork engineer with a corset and a brass arm. Then glide onto the island of Cinder Key, open supply crates, harvest materials, build cover and beat an AI rival before the ash closes in.

## Play

The game loads its files over HTTP, so serve this folder and open it:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. There is no build step. It needs a browser with WebGL 2.

- **Full match**: drop in unarmed, loot, harvest and fight. First to 2 rounds.
- **Quick duel**: both fighters start armed on a small ring. First to 3 rounds.

| Key | Action |
| --- | --- |
| W A S D, mouse | Move, look (left fires, right aims) |
| Shift / Space / C | Sprint / jump, open canopy / crouch, slide |
| Y or middle mouse | Look over the other shoulder |
| 1 to 6 or scroll | Hatchet and items |
| Q F V X | Wall, ramp, floor, roof |
| T / G | Change material / edit a wall you built |
| R / E / Z | Reload / open or pick up / drop |
| M / B / Esc | Map / dance / pause |

Phones and tablets get on-screen controls: left thumb moves, right thumb looks, and the gun fires when the crosshair is on the rival. Aim help, automatic firing and automatic pickup can each be turned off in Settings. Every graphics preset uses the same scanned materials, lighting and shadows; the presets change resolution, shading passes and grass density.

## Code

`src/main.js` runs the match and rendering. `actor.js` holds the rules shared by the player and the rival, `bot.js` the rival's decisions, `easy.js` the help given to touch players, `building.js` and `physics.js` the building system and collisions, `world.js` and `terrain.js` the island. `tools/` keeps the scripts that prepared the models; they are not needed to play and expect the original downloads.

See [CREDITS.md](CREDITS.md) for the art, sound and libraries.
