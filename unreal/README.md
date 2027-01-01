# Hang Your Shingle for Unreal Engine 5.0

The same game as `../shingle`, drawn by Unreal. The browser game is untouched and still works on its own.

**Status: this project has not been compiled or opened in Unreal yet.** It was written on a machine without Unreal. What was checked is listed at the bottom.

## Open it (Windows)

1. Install the Epic Games Launcher, sign in, and install **Unreal Engine 5.0** from Unreal Engine > Library.
2. Install **Visual Studio** with the "Game development with C++" workload. Unreal 5.0 is old enough that the newest compiler may refuse it. If it does, open the Visual Studio Installer > Individual components and add "MSVC v142 - VS 2019 C++ x64/x86 build tools (v14.29)".
3. Copy the `HangYourShingle` folder to a short path such as `C:\Hys`.
4. Double-click `HangYourShingle.uproject`. When it asks to rebuild missing modules, choose **Yes**. The first build and the first shader pass are slow.
5. The first time the editor opens, it says the Town map is missing. That is expected: it then imports the art and makes the map. When it says the town is ready, open `Content/Hys/Town` if it isn't already open, and press **Play** (Alt+P).

If the import doesn't start: Tools > Execute Python Script > `Content/Python/hys_import.py`.
If the build fails: the errors are in `Saved/Logs` and in the message box. Those are what's needed to fix it.

## Or build it on GitHub, without a PC

`.github/workflows/unreal.yml` compiles the project and imports the art inside Epic's official Unreal 5.0 image. It proves the project builds; playing still needs a computer with a graphics card. Epic only gives the engine to linked accounts, so first:

1. On epicgames.com, sign in, open Account > Apps and accounts, and connect GitHub.
2. Accept the invitation to the EpicGames organization that GitHub emails you.
3. On GitHub, make a classic personal access token with only `read:packages` ticked.
4. In this repository: Settings > Secrets and variables > Actions. Add `EPIC_GITHUB_USER` (your GitHub name) and `EPIC_GITHUB_TOKEN` (the token). Never put the token in a file or a chat.
5. Actions > Unreal build > the latest run > Re-run all jobs.

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Move or drive | WASD or arrows | Left stick |
| Run | Shift | Left stick click |
| Look | Mouse | Right stick |
| Talk, go in, drive, stop the needle | E or left click | A |
| Phone: calls, jobs, books, skills | Tab | Menu |
| Close a panel | Backspace | B |
| Handbrake | Space | Right shoulder |

The game saves by itself to `Saved/HangYourShingle.json`.

## How it's put together

- `HangYourShingle/Content/Brain/brain.js`: the browser game's real rules, money, traffic, police and driving (`shingle/sim.js`, `roam.js`, `data.js` and friends), packed with `brain/flow.js`, which decides what's on screen.
- `HangYourShingle/Source`: C++ that runs the brain (with Duktape) and puts people, cars, lights, camera and screens where it says.
- `HangYourShingle/Art`: meshes, people, movements, pictures and sounds. `Content/Python` imports them.
- `tools`: rebuilds all of it from the browser game. Run in order: `export.cjs`, `brain.mjs`, `people.mjs`, `fbx.py`, `sounds.cjs`, then copy the pictures (`T_*.png` to `Art`, `F_*.png` to `Content/Brain/Faces`). `check.js` is a robot that plays whole years.

After changing the rules in `shingle/`, run `export.cjs` and `brain.mjs` again. No C++ changes needed.

## Different from the browser game

- Hands-on work is one shared game for now: walk to three spots, and stop the needle in the green at each. The browser's many job-specific mini-games are not rebuilt.
- People switch between movements without blending.
- No music, falling snow or lip movement.

## Checked, and not checked

Checked without Unreal: full game years in all six trades and random button pressing, run in the same script engine; the C bridge with memory checks; FBX sizes, poses and movements by opening them again; one mid-game frame drawn in Blender from the brain's own numbers; the import script against a stand-in for Unreal; the C++ against hand-written stand-ins for Unreal's headers, which catches typos but not every mistake.

Not checked: compiling, importing, lighting, speed, sound or playing in Unreal itself.

## Credits

Same sources as the browser game; see `../shingle/README.md`. Duktape 2.7.0 is MIT licensed (`Source/HangYourShingle/Duktape/LICENSE.txt`). The brain includes core-js, MIT licensed, copyright Denis Pushkarev.
