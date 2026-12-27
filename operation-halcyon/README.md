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

`OperationHalcyon.html` is the same game packed into one file (engine, art, lighting and models inside). It runs offline by double-clicking it, on a computer or an Android phone.

## Contents

- `index.html`: the whole game (engine, levels, characters, AI, menus, sound).
- `assets/`: webp images (character skins, weapons, effects, textures, portraits, mission art), scanned `pbr_*` materials, `env_*.hdr` lighting `model_*.gltf` props and `model_guns.json` first-person guns.
- `OperationHalcyon.html`: single-file offline build.

Missions: Vostrava Dam, Bioplant, Control. Graphics modes: Retro (240p, N64 look) and Enhanced (lighting and post-processing).

## Credits

The enemy walk and run motion is retargeted from Mixamo motion-capture clips (via the three.js example models). Only sampled joint angles are embedded; no Mixamo model files are included.

Level materials (`pbr_*`: colour, normal and roughness/metal maps), the HDRI lighting (`env_*.hdr`) and the explosive barrel model (`model_barrel.gltf`) come from [Poly Haven](https://polyhaven.com) and are CC0 (public domain). They were resized for the game. Sets used: asphalt_02, concrete_block_wall, concrete_wall_006, factory_brick, green_metal_rust, long_white_tiles, metal_plate, painted_concrete, painted_concrete_02, painted_metal_shutter, rusty_metal_sheet, rusty_painted_metal, square_tiles; HDRIs fouriesburg_mountain_cloudy, abandoned_tiled_room, missile_launch_facility_01; model Barrel_01.

The first-person weapon models (`model_guns.json`) are converted from Quaternius's "Ultimate Gun Pack" ([OpenGameArt](https://opengameart.org/content/low-poly-guns-pack)), CC0 (public domain): Pistol_2 with Silencer_Short, Pistol_5, SubmachineGun_2 and AssaultRifle_2. They were rescaled, split into moving parts (slide, magazine, bolt) and recoloured. The first-person arms and hands are modelled in code. Options › "Weapons in view" switches back to the painted weapon art.
