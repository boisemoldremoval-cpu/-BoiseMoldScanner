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

## Contents

- `index.html`: the whole game (engine, levels, characters, AI, menus, sound).
- `assets/`: 129 webp images (character skins, weapons, effects, textures, portraits, mission art).

Missions: Vostrava Dam, Bioplant, Control. Graphics modes: Retro (240p, N64 look) and Enhanced (lighting and post-processing).

## Credits

The enemy walk and run motion is retargeted from Mixamo motion-capture clips (via the three.js example models). Only sampled joint angles are embedded; no Mixamo model files are included.
