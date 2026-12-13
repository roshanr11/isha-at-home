#!/bin/sh
# Capture the same camera presets as the first release. Start a production
# preview first with npm run preview -- --port 4173.
set -eu
export SITE="${SITE:-http://localhost:4173/}"
mkdir -p renders/realism
node scripts/capture.mjs realism/approach 'v=0&hour=20' 1000 600
node scripts/capture.mjs realism/threshold 'v=2&hour=19' 1344 756
node scripts/capture.mjs realism/lateral 'v=1&hour=20' 1000 600
node scripts/capture.mjs realism/daylight 'v=0&hour=9' 1000 600
node scripts/capture.mjs realism/early 'v=0&hour=9&date=1995-01-01' 1000 600
node scripts/capture.mjs realism/wipe 'v=0&hour=9&compare=.5&showUI=1' 1440 900
node scripts/capture.mjs realism/interface 'v=0&hour=20&showUI=1' 1440 900
node scripts/capture.mjs realism/large 'v=0&hour=20' 1800 1080
node scripts/capture.mjs realism/devi 'v=4&hour=9' 1100 660
node scripts/capture.mjs realism/adiyogi 'v=6&hour=10' 1100 660
node scripts/capture.mjs realism/bridge 'v=10&hour=9' 1100 660
node scripts/capture.mjs realism/chamber 'v=19&hour=20' 1000 600
node scripts/capture.mjs realism/opening-after 'v=0&hour=9&date=1999-11-23' 1000 600
node scripts/capture.mjs realism/working 'v=0&hour=9&date=1996-01-01' 1000 600
node scripts/capture.mjs realism/core 'v=0&hour=9&date=1999-06-24' 1000 600
node scripts/capture.mjs realism/nandi-court 'v=10&cam=158,10,-12,-0.133,1.446,49&mode=fly&hour=10' 1000 570
