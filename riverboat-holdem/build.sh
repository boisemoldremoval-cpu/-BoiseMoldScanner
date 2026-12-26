#!/bin/sh
# Builds the single-file game page from its parts.
cd "$(dirname "$0")" && cat src/page-start.html src/part1.html src/data.js src/sounds.js src/music.js src/engine.js src/part3.js src/page-end.html > index.html && echo "built index.html"
