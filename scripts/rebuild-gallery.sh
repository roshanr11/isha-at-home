#!/bin/sh
# Build all static transport from a single, verified browser geometry export.
# Must run at the repository root, after changes to the chamber or gallery.
set -eu
export OPENBLAS_NUM_THREADS=1
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
.venv/bin/python scripts/transport.py
.venv/bin/python scripts/bake.py
.venv/bin/python scripts/bake-chamber.py
node scripts/check-lighting.mjs
