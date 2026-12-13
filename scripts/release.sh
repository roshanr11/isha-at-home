#!/bin/sh
# Package one committed revision with a restorable branch and no local caches.
set -eu
test -z "$(git status --porcelain)" || { echo 'Commit the intended source and reviewed renders first.' >&2; exit 1; }
branch=$(git branch --show-current)
test -n "$branch"
npm run verify
npm run portable
node scripts/before-after.mjs
mkdir -p release
tmp=$(mktemp -d "$PWD/release/build.XXXXXXXX")
git archive --format=zip --prefix=isha-at-home/ -o "$tmp/isha-source.zip" HEAD
git bundle create "$tmp/checkpoints.bundle" "$branch"
git bundle verify "$tmp/checkpoints.bundle"
(cd dist && zip -q -r "$tmp/isha-production.zip" .)
unzip -tq "$tmp/isha-source.zip"
unzip -tq "$tmp/isha-production.zip"
git rev-parse HEAD > "$tmp/revision.txt"
mv "$tmp"/* release/
rmdir "$tmp"
(cd release && sha256sum Compare.html Isha-through-time.html isha-source.zip isha-production.zip checkpoints.bundle revision.txt > SHA256SUMS && sha256sum -c SHA256SUMS)
