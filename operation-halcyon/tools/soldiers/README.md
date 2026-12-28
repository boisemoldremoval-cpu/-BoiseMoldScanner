# Scanned-quality soldiers (Microsoft Rocketbox, MIT)

Builds `assets/model_soldiers.json` and `assets/rb_*.webp` from the [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatar library (MIT licence, see `assets/LICENSE-Rocketbox.md`).

Per avatar (`all.sh <Folder> <id>`, e.g. `all.sh Military_Male_01 m01`):

1. `convert.js`: loads the FBX, lowers the arms from the T-pose and curls the fingers into a grip, skins the mesh in that pose, welds duplicate corners, and folds the 81 Biped bones onto the game's 11 joints. It keeps each person's real height and records their joint positions.
2. `tex.py`: colour, normal and specular maps to compact webp. Specular becomes a roughness map.
3. `clean.py`: removes real-world insignia (flag, rank, unit tabs, name tapes) by cloning plain uniform cloth over them, in both the colour and normal maps.
4. `pack.py <out> <ids...>`: one JSON for all soldiers.

In the game the uniform's grey-green digital pattern is recoloured per mission in the shader, so one texture set serves every side.

## Motion capture

- `convert.js` also exports the 23-bone body skeleton (`skel`, `bodyIndex`, `bodyWeight`); fingers fold into the hands and face bones into the head.
- `clips.js out.json name=clip.fbx[:cycle] ...` samples Rocketbox clips from `Assets/Animations` at 30 fps into int16 quaternions per bone. `:cycle` clips (the `_xy` walk/run variants) get their forward drift removed and are rotated so frame 0 is a left heel strike, and their stride length is measured.
- `animview.js soldier.json motion.json clip out.png` renders a clip on a soldier as a film strip.
- `motion-test.js game.html out.png walk|run|aimwalk|idle|death` steps soldiers by hand in the game and photographs them.

## First-person arms and pistol

- `fparms.js soldier.fbx out.json [propMaterial]` cuts both arms (upper arm to fingertips, `body` material only) out of a soldier at its bind pose, with all finger bones, rest transforms, the hand frame and arm lengths. With `pistol` it also extracts that prop mesh (Military_Male_03 carries the pistol). The pistol was then oriented from its slide's straight top edge, aligned to the PK-9's grip and sight line, and split into frame and slide (see `assets/model_fparms.json`).
- `fpview.js` renders the extracted arms or prop with their textures; `fp-debug.js game.html out.png weapon fp,side,top` shows the in-game view model from outside.
