# Hang Your Shingle

A 3D browser game that teaches people how to start a company. Pick one of six careers, set the company up, advertise, quote jobs, do the work in quick mini-games, and handle a year of problems.

**Run it:** `python3 -m http.server 8000` in this folder, then open http://localhost:8000. No build step. It needs WebGL.

| File | What it holds |
|---|---|
| `data.js` | Careers, jobs, prices, story events, goals, and the playbook lessons with their sources |
| `sim.js` | The rules: calls, quotes, bills, taxes, reputation, events. No drawing |
| `town.js` | The 3D town, characters, driving and camera |
| `ui.js`, `style.css` | Screens and game flow |
| `mini.js` | The four mini-games |
| `sound.js` | Sound effects and the generated tune |
| `assets/`, `assets.json`, `assets.js` | The art and sounds, the one-file bundle the game loads, and its loader. Rebuild with `node tools/pack.mjs` |
| `tools/test.mjs` | Plays 5,400 full years with bots to check balance: `node tools/test.mjs` |

Lessons use Idaho as the example state and were looked up in December 2026. Recheck them before relying on them: the source pages were read through search results, not opened directly.

**Credits:** models, food pictures and sound effects by [Kenney](https://kenney.nl) (CC0). [three.js](https://threejs.org) (MIT, see `vendor/THREE-LICENSE`). Fonts: Lilita One and Nunito, from Google Fonts.
