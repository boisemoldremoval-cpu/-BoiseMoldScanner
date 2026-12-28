# Realistic soldier builder

Generates `assets/model_human.json` and the `assets/human_*.webp` textures from the CC0 MakeHuman base mesh.

```
git clone --depth 1 https://github.com/makehumancommunity/makehuman mh
export MHDATA=$PWD/mh/makehuman/data
python3 export.py ../../assets/model_human.json params6.json   # bodies, clothing layers, skin weights, occlusion
python3 bake.py ../../assets params6.json                       # face, balaclava and eye textures
python3 cloth.py ../../assets params6.json                      # uniform folds, seams and pockets
```

- `params6.json`: one entry per soldier: build (muscle, weight, height), ethnic mix, skin tone and face-shape targets.
- `build.py`: shapes the body, poses it on MakeHuman's full skeleton (arms down, fingers gripping), measures the joints, and folds MakeHuman's 139 bone weights onto the game's 11 joints.
- `export.py`: splits the body into skin, shirt, trousers, gloves and boots, smooths anatomy out of the clothing and thickens it, bakes ambient occlusion, and writes the compact asset.
- `bake.py` / `cloth.py`: paint textures on the 3D surface and rasterise them into the mesh's UV layout.

Needs Python 3 with numpy, scipy and Pillow.
