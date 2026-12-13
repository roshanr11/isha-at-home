#!/bin/sh
# Run at project root after npm ci. Uses only two CPU render threads.
set -eu
export BLENDER_USER_RESOURCES="$PWD/.cache/cycles/blender"
mkdir -p "$BLENDER_USER_RESOURCES"
node scripts/cycles/export.mjs
sh scripts/cycles/get-oidn.sh
blender -b -t 2 --factory-startup --python-exit-code 1 \
    --python scripts/cycles/render.py -- --name axial-night --width 1400 --samples 28 --denoise
blender -b -t 2 --factory-startup --python-exit-code 1 \
    --python scripts/cycles/render.py -- --name portal-night --width 1344 --samples 22 --denoise --portal
for name in axial-night portal-night; do
    blender -b -t 2 --factory-startup --python-exit-code 1 \
        --python scripts/cycles/lens.py -- "$name"
done
sha256sum .cache/cycles/sanctuary.json renders/cycles/*-night.png renders/cycles/*-film.png
