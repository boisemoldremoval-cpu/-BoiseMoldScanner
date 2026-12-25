#!/bin/sh
# Builds the single-file game page from its parts.
cd "$(dirname "$0")" && cat src/part1.html src/data.js src/engine.js src/part3.js > index.html && echo "built index.html"
