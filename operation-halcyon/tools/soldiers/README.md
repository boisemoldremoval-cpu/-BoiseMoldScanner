# Scanned-quality soldiers (Microsoft Rocketbox, MIT)

Builds `assets/model_soldiers.json` and `assets/rb_*.webp` from the [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatar library (MIT licence, see `assets/LICENSE-Rocketbox.md`).

Per avatar (`all.sh <Folder> <id>`, e.g. `all.sh Military_Male_01 m01`):

1. `convert.js`: loads the FBX, lowers the arms from the T-pose and curls the fingers into a grip, skins the mesh in that pose, welds duplicate corners, and folds the 81 Biped bones onto the game's 11 joints. It keeps each person's real height and records their joint positions.
2. `tex.py`: colour, normal and specular maps to compact webp. Specular becomes a roughness map.
3. `clean.py`: removes real-world insignia (flag, rank, unit tabs, name tapes) by cloning plain uniform cloth over them, in both the colour and normal maps.
4. `pack.py <out> <ids...>`: one JSON for all soldiers.

In the game the uniform's grey-green digital pattern is recoloured per mission in the shader, so one texture set serves every side.
