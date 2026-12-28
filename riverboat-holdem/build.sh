#!/bin/sh
# Builds the single-file game page from its parts. The music comes last, in its own script, so the game starts without waiting for it.
cd "$(dirname "$0")" && { cat src/page-start.html src/part1.html src/data.js src/sounds.js src/engine.js src/part3.js; printf '<script>\n'; cat src/music.js; printf '</script>\n'; cat src/page-end.html; } > index.html && echo "built index.html"
