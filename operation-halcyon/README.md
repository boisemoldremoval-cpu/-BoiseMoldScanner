# Operation Halcyon

An original N64-style spy first-person shooter that runs in a web browser.
It is a single HTML file using three.js r128, loaded from a CDN, plus the art in `assets/`.

## Play locally

Serve this folder with any static web server, then open it in a browser:

```
cd operation-halcyon
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly from disk also works, but some browsers block the art from loading that way.

### Install as an app

When the folder is served over https (or from `localhost`), the game can be installed like an app: on a phone, open it in the browser and choose "Add to Home Screen"; on a computer, use the install button in the address bar. It then opens full screen with its own icon, and after the first visit it runs with no internet connection.

`OperationHalcyon.html` is the same game packed into one file (engine, art, lighting and models inside). It runs offline by double-clicking it, on a computer or an Android phone.

## Contents

- `index.html`: the whole game (engine, levels, characters, AI, menus, sound).
- `assets/`: webp images (character skins, weapons, effects, textures, portraits, mission art), scanned `pbr_*` materials, `env_*.hdr` lighting `model_*.gltf` props and `model_guns.json` first-person guns, `model_human.json` and `human_*.webp` realistic soldiers.
- `OperationHalcyon.html`: single-file offline build.
- `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png`: installable app (home-screen icon, full screen, offline cache).
- `media/OperationHalcyon-trailer.mp4`: 36-second trailer recorded from the game itself in Enhanced mode, one firefight per mission. `media/OperationHalcyon-preview.gif`: short looping clip for sharing. `media/keyart/`: 1920×1080 stills of each mission and firefight.

Missions: Vostrava Dam, Bioplant, Control. Graphics modes: Retro (240p, N64 look) and Enhanced (lighting and post-processing).

## Credits

The enemy walk and run motion is retargeted from Mixamo motion-capture clips (via the three.js example models). Only sampled joint angles are embedded; no Mixamo model files are included.

Level materials (`pbr_*`: colour, normal and roughness/metal maps), the HDRI lighting (`env_*.hdr`) and the explosive barrel model (`model_barrel.gltf`) come from [Poly Haven](https://polyhaven.com) and are CC0 (public domain). They were resized for the game. Sets used: asphalt_02, concrete_block_wall, concrete_wall_006, factory_brick, green_metal_rust, long_white_tiles, metal_plate, painted_concrete, painted_concrete_02, painted_metal_shutter, rusty_metal_sheet, rusty_painted_metal, square_tiles; HDRIs fouriesburg_mountain_cloudy, abandoned_tiled_room, missile_launch_facility_01; model Barrel_01.

The first-person weapon models (`model_guns.json`) are converted from Quaternius's "Ultimate Gun Pack" ([OpenGameArt](https://opengameart.org/content/low-poly-guns-pack)), CC0 (public domain): Pistol_2 with Silencer_Short, Pistol_5, SubmachineGun_2 and AssaultRifle_2. They were rescaled, split into moving parts (slide, magazine, bolt) and recoloured. The first-person arms and hands are modelled in code. Options › "Weapons in view" switches back to the painted weapon art.

The Rattler is a Micro Uzi ("Micro Uzi - Untextured" by Tim, [OpenGameArt](https://opengameart.org/content/micro-uzi-untextured), CC0), converted from its Blender file with Blender's Python module (`tools/guns/uzi2game.py`). Its finish is built from the model's own baked shading (`tools/guns/uzi_atlas.py`, `gun_uzi_*.webp`). It is held two-handed like a machine pistol and aimed over its iron sights.

Guards carry their rifles instead of dangling them. Each rifle rides against the chest in one of three stances: shouldered when aiming, low ready when on patrol or standing, and port arms (across the chest, muzzle up) when running. Pistol guards aim two-handed, with the support hand wrapped over the firing hand, and hold a compressed ready on patrol; they go one-handed only at a run. Both arms are solved by two-bone IK to the grip and the handguard. The solve then runs again on the scanned soldier's own arm bones, using their real lengths, so the hands visibly close on the gun rather than hovering near it. On death the gun drops back into the hand it falls with.

The KS-7 rifle is a detailed M4A1-pattern model with its own colour, normal, roughness and metal maps ("M4A1 Assault Rifle", [OpenGameArt](https://opengameart.org/content/m4a1-assault-rifle), from 3dmodelscc0.com, CC0 / public domain), fitted with the game's holographic sight and weapon light (`gun_m4_*.webp`).

The enemy soldiers are from the [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatar library (MIT licence, notice in `assets/LICENSE-Rocketbox.md`): eight military men and women with scanned-quality faces, uniforms, plate carriers and helmets. For the game they're posed for its animations, real-world insignia and name tapes are removed, and their camouflage is recoloured per mission (`model_soldiers.json`, `rb_*.webp`; converter in `tools/soldiers`). They move with Rocketbox's motion-captured walks, jogs, runs and idles (`model_motion.json`) on a full 23-bone body skeleton: hips, spine, neck, clavicles, wrists, ankles and toes. Strides are phase-locked to ground speed so feet don't slide, hips turn into the direction of travel while the chest stays on target, and the game's aim, recoil, flinch and death animations are layered on top.

Your own first-person arms are cut from the same Rocketbox soldiers (`model_fparms.json`): real sleeves and gloves with every finger joint. Two-bone IK reaches them to each weapon's grip, and the fingers curl joint by joint into grip, trigger and support-hand poses. The PK-9 is Rocketbox's scanned pistol, with the suppressor on its muzzle and its slide cycling. The guards carry the same pistol. The view model is drawn at real proportions about 45 cm out through a narrower lens, so arms and guns are in true scale without shrinking on screen. Recoil is per weapon: the slide/gun punches back fast and the rotation settles slower, and a camera kick springs back after each shot. Sway has weight and lags behind your look, strafing cants the gun, and aiming down the sights eases in over each weapon's own time.

The rooms are dressed with real props from [Poly Haven](https://polyhaven.com/models) (CC0): concrete road barriers, military and wooden crates, a portable generator, utility cabinets and wall-mounted power boxes, steel shelving stocked with cardboard boxes, plastic crates, a tool chest, metal desks, jerry cans and ammo boxes, plus fluorescent tubes under each ceiling batten (`model_*.gltf`). Each is simplified with [gltfpack](https://github.com/zeux/meshoptimizer) and its textures cut to 512 px (`tools/props/pack.py`). They line the walls per mission, the same layout every run, block movement and stop bullets, and doorways and corridors are kept clear. Identical parts are drawn instanced in 18 m blocks, and blocks out of view are skipped. Dropped weapons lie on the floor as the real gun models.

Gunfire is real recordings (`sfx_guns.json`) from [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) (CC0): a 9 mm pistol for the guards' sidearms, a 9 mm submachine gun for the Rattler, an AR-15 for your KS-7, an AK for the guards' rifles and a .45 for the Krait. Each is trimmed to one shot with its natural tail, and every gun has a close and a distant recording: far shots switch to the distant one and are filtered by range, so you can hear where a fight is. The suppressed PK-9 is bart's "Hollywood-style pistol silencer" (CC0), reloads are SpringySpringo's "Gun reload sounds" (CC0) timed to each weapon's reload, and the dry-fire click is LFA's "equipment clicks III" (CC0), all from OpenGameArt. Shots ring in a short room reverb, drier outdoors. The trimming script is `tools/sound/prep.py`.

Guards' pain grunts and death cries are real recordings from [Male dead voice](https://opengameart.org/content/male-dead-voice) (CC0), packed into the same `sfx_guns.json` as `v_pain_*` and `v_die_*`. Spoken callouts ("Contact!", "Reloading!", "Frag out!") use the browser's own speech voices, quieter with distance; turn them off with *Guard callouts* in Options.

The earlier MakeHuman soldiers (still used as a fallback) are built from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base body, skeleton, skin weights and shape targets, which are CC0 (public domain). Each soldier's body and face shape, pose, clothing layers, skin, eye, balaclava and fabric-fold textures and ambient occlusion were generated from them for the game (`model_human.json`, `human_*.webp`). Options › "People" switches back to the classic figures.

The fonts in the app icon and trailer title cards are Oswald (SIL Open Font License) and Special Elite (Apache 2.0), from Google Fonts.
