# Environment and reproduction

## Verified host

The working directory is `/workspace/isha-at-home`. On 14 December 2026 IST this Linux x86-64 container exposed five logical CPUs with a four-core quota, 32 GiB memory and about 57 GiB free on a 63 GiB filesystem during review. Versions were Git 2.56.1, Node 24.22.3, npm 11.19.1, Python 3.12.14, Chromium 156.0.8078.79, Playwright 1.66.0 and Blender 4.3.2. The lockfile pins Vite, TypeScript, Three.js, icons and fonts.

The browser smoke check obtained WebGL 2 via ANGLE Vulkan 1.3 SwiftShader (Subzero) and no WebGPU adapter. This measures CPU software rendering. No compute GPU was verified. The Modal onboarding skill requires a working Modal CLI or the bundled Python and workspace-dependency tool of a local Codex Desktop host. None were available here. No Modal account was authenticated and no paid job was submitted. The optional $50 budget remains unused.

The live cloud instance allows package-manager hosts including GitHub. Direct HTTPS attempts to Isha, X and the OpenStreetMap API were denied by its proxy, including the final retry. The [log](RESEARCH_LOG.md) distinguishes the denied sites from actual downloaded reference material. No web search connector was available. The desktop browser can render the local product. Cloud preview access is separate from this server. Only an SSH portal was available here. To expose a personal preview in this environment, configure an HTTP preview for 4173 in environment settings and apply it to the chat.

## Install and serve

Run from the checkout with Node 24. A normal npm cache works on a personal computer. The temporary cache below accommodates a read-only home directory.

```sh
npm ci --cache=/tmp/npm-cache --no-audit --no-fund
npm run build
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

Keep the preview process running. In another terminal check `curl -fsS http://localhost:4173/` and open that address on the same machine. Development uses `npm run dev -- --host 0.0.0.0 --port 5173`. No keys or remote content are required to render the site. The app's quiet default is the night approach. The production JS is a single bundle, including a packed terrain surface for offline use. This triggers Vite's large chunk warning.

For the prebuilt production zip extract its contents and run `python3 -m http.server 4173 --bind 127.0.0.1` in the directory containing index.html. Serving at the domain root preserves absolute asset paths. Another option is `npm run portable`, which writes `release/Isha-through-time.html` with embedded code, fonts, materials, arrival preview, evidence and notices. The one-file test uses isolated HTTP and turns off the network after the first response. The managed Chromium policy blocks direct file URLs, so direct double-click opening was unverified. In that case serve the containing folder locally and open `/Isha-through-time.html`. Shareable URLs work best on HTTP. External source links require connectivity.

## Verification and captures

Tests use `/usr/bin/chromium` if installed. Otherwise set `CHROMIUM` to a browser executable or run `npx playwright install chromium`. The harness requests SwiftShader for repeatability. A user's browser chooses its own available renderer. Run browser suites sequentially on CPU.

```sh
npm run smoke
npm run portable
npm run verify
npm run check
npm test
node scripts/test-chronology.mjs
node scripts/test-vegetation.mjs
node scripts/test-experience.mjs
node scripts/test-lamp-era.mjs
node scripts/test-portable.mjs
node scripts/test-mobile.mjs
node scripts/bench.mjs
node scripts/test-campus.mjs
node scripts/test-devi.mjs
node scripts/test-adiyogi.mjs --materials
```

Only the mobile script above requires the separate preview server on 4173. Set `SITE` including the trailing slash to change that destination. The tests exercise real Chromium rendering. The smoke pair is in `.cache/smoke0.png` and `.cache/smoke2.png`. Performance measurements use `.cache/bench.json`. Review the [audit](ACCURACY_AUDIT.md) before comparing machines. The portable test also writes a review screenshot. Regenerate the manifest after intentionally updating archived captures.

```sh
SITE=http://localhost:4173/ node scripts/capture.mjs study 'v=2&hour=19' 1344 756
SITE=http://localhost:4173/ node scripts/capture.mjs study-ui 'hour=9&compare=.5&showUI=1' 1440 900
sh scripts/realism.sh
node scripts/before-after.mjs
node scripts/test-comparison.mjs
```

The first two commands write `renders/study.png` and `renders/study-ui.png`. The last three commands regenerate the walk captures, build the offline comparison and test it at four display sizes. The older plates.sh command targets the previous archive paths. Preserve them when comparing versions. With no SITE variable, capture.mjs uses development port 5173, while plates.sh uses 4173.

## Optional authoring tools

Python, raw terrain, Blender and the denoiser are unnecessary for the web build. The [lighting workflow](research/realism.md) retains two AI-generated WebP masters under public/materials. ImageMagick 6 provides convert for optional relief sampling. See the [calibrated Cycles commands](research/cycles-detail.md#reproduction) for the high-detail renderer. All runtime meshes are procedural or included. The following commands rebuild derivative assets in the working tree. Keep a Git checkpoint before regenerating comparison data.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
.venv/bin/python scripts/fit-camera.py --self-test
.venv/bin/python scripts/fit-camera.py --input research/dhyanalinga-fit-04.json --fixed
.venv/bin/python scripts/fit-camera.py --input research/threshold-fit.json
.venv/bin/python scripts/materials.py
.venv/bin/python scripts/generate-canopy.py
node scripts/relief.mjs
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
.venv/bin/python scripts/bake.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/transport.py
node scripts/check-lighting.mjs
node scripts/generate-geo.mjs
.venv/bin/python -m pip install -r scripts/terrain-requirements.txt
.venv/bin/python scripts/generate-terrain.py
.venv/bin/python scripts/fit-skyline.py
npm run build
node scripts/first-view.mjs
npm run manifest
npm run portable
```

The material pipeline uses seeded NumPy noise, SciPy sampling and Pillow WebP. The export serves only a local helper page, checks actual browser geometry and writes temporary triangle buffers. Embree traces area and sky visibility into a lossless atlas. Export again before baking any changed geometry. The [terrain script](research/terrain.md) needs the checksum-verified district TIFF, automatically retrieved if absent. Rasterio, pyproj and Delatin are used only for this conversion. The [history replay](research/history.md) optionally accepts five external files with `python3 scripts/check-history.py --archives PATH`. No downloaded code from the historical source archives is executed.

Use `sh scripts/cycles/build.sh` on Linux x86-64 with Blender 4.3.2 to rebuild high-quality offline plates. It fetches a pinned Intel Open Image Denoise binary and verifies its published hash. [Cycles notes](research/cycles.md) give a smaller, denoiser-free render command. The file hashes identify observed outputs. Different CPUs, browser versions and image codecs can change exact bytes. Keep caches, raw imagery, source archives and EXR buffers out of Git.


### Latest archive and camera tests

The [camera clearance notes](research/oblique-search.md) describe the fixed landmarks and the withheld openings. The [pond checks](research/geo.md) use a compact OSM extract from pinned files. Their map records are available offline. Fetching the original files is optional. The [Yogeshwar registration](research/adiyogi.md) applies a separate test from the right.

```sh
.venv/bin/python scripts/fit-interior.py
.venv/bin/python scripts/fit-clearance.py
node scripts/test-adiyogi.mjs .cache/adiyogi-registered --registration
.venv/bin/python scripts/measure-adiyogi.py
node scripts/capture-ponds.mjs review court
```

The test harness for the standalone comparison parses the exact document offline. Managed Chromium forbids direct file URLs here. After intentional changes, rebuild the two manifests, review the diff and commit before running `sh scripts/release.sh`. It archives one committed revision, including a Git bundle and both HTML files, and checks the SHA-256 list. The source zip can be built outside Git. The release script itself needs a checkout.

The [Spanda post study](research/spanda-study.md) can be checked with `node scripts/spanda-study.mjs --check` and regenerated with `node scripts/spanda-study.mjs`. It uses a freestanding scene and is outside the ordinary web build.
