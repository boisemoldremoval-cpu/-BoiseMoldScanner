# Hollow Orbit

A sci-fi action RPG for the browser. See `DESIGN.md` for the design and `CREDITS.md` for the art.

```bash
npm install
npm run dev      # play at the address it prints
npm test         # rules, plus a bot that plays the whole campaign
npm run build    # finished game in dist/, ready for any web host
```

| Control | Action |
|---|---|
| Left click | Move, attack, pick up, talk (hold to continue; Shift to attack on the spot) |
| WASD or arrows | Move; left click then attacks toward the pointer |
| Right click | Selected skill (click a skill to select it) |
| 1 to 6 | Skills |
| Space / Q / E | Dodge / repair / interact |
| I / K / Esc / wheel | Gear / skills / menu / zoom |

Phones and tablets get an on-screen stick and buttons.

- `src/systems/`: rules with no graphics. `sim.ts` is the real-time game itself.
- `src/data/`: items, enemies, bosses, skills, areas, story. Add content here.
- `src/scenes/`: three.js view, effects, sound and interface.
- `VITE_RUNS=20 npm test -- --silent=false` prints difficulty per floor and weapon.
