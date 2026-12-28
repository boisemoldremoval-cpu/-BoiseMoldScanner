#!/bin/bash
# fetch, convert and compress one Rocketbox avatar, then drop the source files
set -e
S=${SCRATCH:-$PWD}; N=$1; ID=$2
cd $S/dl_rb/rb
timeout 600 git checkout HEAD -- Assets/Avatars/Professions/$N 2>&1 | grep -v "Auto pack\|git help" || true
cd $S
timeout 300 node rbconv/convert.js dl_rb/rb/Assets/Avatars/Professions/$N/Export/$N.fbx rbconv/rb_$ID.json | head -1
python3 -I rbconv/tex.py dl_rb/rb/Assets/Avatars/Professions/$N/Textures $ID rbconv/ | grep -v "^rb_" || true
cp dl_rb/rb/Assets/Avatars/Professions/$N/Textures/*body_color*.tga rbconv/src_${ID}_body.tga 2>/dev/null || true
rm -rf dl_rb/rb/Assets/Avatars/Professions/$N/Textures dl_rb/rb/Assets/Avatars/Professions/$N/Export/*_facial.fbx
