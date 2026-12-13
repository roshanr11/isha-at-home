#!/bin/sh
# Recreate the photographic comparison and release views. Serve dist first.
set -eu
export SITE="${SITE:-http://localhost:4173/}"
dir=2026-12-14
mkdir -p "renders/$dir"
node scripts/capture.mjs interface 'showUI=1' 1440 900
node scripts/capture.mjs "$dir/threshold" 'v=2' 1344 756
node scripts/capture.mjs "$dir/axial" 'v=0' 1000 600
node scripts/capture.mjs "$dir/lateral" 'v=1&hour=20' 1000 600
node scripts/capture.mjs "$dir/early" 'date=1995-01-01&hour=9' 1000 600
node scripts/capture.mjs "$dir/working" 'date=1996-01-01&hour=9' 1000 600
node scripts/capture.mjs "$dir/core" 'date=1999-06-24&hour=9' 1000 600
node scripts/capture.mjs "$dir/present" 'hour=9' 1000 600
node scripts/capture.mjs comparison 'hour=9&compare=.5' 1000 600
node scripts/capture.mjs "$dir/compare-ui" 'hour=9&compare=.5&showUI=1' 1440 900
node scripts/capture.mjs "$dir/devi" 'v=4&hour=9' 1100 660
node scripts/capture.mjs "$dir/adiyogi" 'v=6&hour=10' 1100 660
node scripts/capture.mjs "$dir/foothills" 'v=18&hour=8' 1100 660
node scripts/capture.mjs "$dir/ponds" 'v=10&hour=9' 1100 660
