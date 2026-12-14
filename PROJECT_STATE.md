# Checkpoint · 14 December 2026 IST

## Latest integrated checkpoint

The [threshold lighting review](research/threshold-light.md) records the revision after `f37e566`. See the [approach](renders/registration/rake-aisle.png), [lateral](renders/registration/rake-lateral.png) and [threshold](renders/registration/rake-through.png) images. The first three pairs in Compare.html use these updated renders. The other five pairs document earlier work. The repository was pushed to `main` after the original empty-repository setup.

Open the standalone viewer in a WebGL 2 browser. In the hosted version try `?v=0&hour=20`, `?v=2&hour=20`, `?v=23&date=2009-09-04`, `?v=30&date=2022-05-29` and `?v=32&hour=11`. For a fixed-camera historical comparison use `?v=0&hour=20&compare=0.5&past=1995-01-01`. The [18 photo links](data/photo-views.json) lead to source records. All 3D pictures are rendered reconstructions.

The [entrance study](research/registration.md), [dated archive](research/early-audit.md), [south approach](research/promenade.md), [Devi light transport](research/devi-detail.md), [Adiyogi control points](research/adiyogi-detail.md) and [streaming tests](research/startup.md) supersede earlier evaluations below. The manuscript and earlier captures are preserved. The viewer has 33 cameras and 34 timeline events. The campus, especially the early years, is still incomplete. See the [audit](ACCURACY_AUDIT.md) before using a view as evidence.

Local branch `work`. The new work starts from the verified `a26948a` checkout. Use the tip of the bundled branch for the integrated viewer. The complete archive revision is in `release/revision.txt`. The Git bundle contains every local checkpoint. The ZIP and bundle are local release products.

## Restore and start

For a new task, confirm that `SPEC.md`, `src/lighting.json`, the source registers, the textures and `renders/realism` are present. If needed, restore from the source zip or clone the complete bundle below. A bundle checkout uses the local bundle as its Git remote. It has no GitHub credentials.

```sh
git clone --branch work checkpoints.bundle isha-at-home
cd isha-at-home
git status -sb
npm ci --cache=/tmp/npm-cache --no-audit --no-fund
npm run verify
npm run portable
npm test
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

Skip cloning when the repository is present. With the extracted source zip omit both Git commands. See [SETUP.md](SETUP.md) for browser selection and the other tests. With local hosting, open `/?v=0`, `/?v=2` and `/?v=19` for the fitted cameras. The standalone viewer embeds all runtime data. The second document, `release/Compare.html`, puts eight pairs of real browser captures behind draggable dividers.

## Evidence and current implementation

- [Dhyanalinga](research/realism.md) has split masonry, tile soffits, six displaced reliefs, raised aisles, an articulated hood, an elliptical shell, an adjusted arch rim, three treads, a copper base, barrier and chamber. Embree supplies baked direct light, visibility and one bounce. A second camera provides the paving reflection. The [third camera](research/oblique-search.md) informed the spacing of the rear openings and the separate night lamp arrangement. Cycles plates preserve the earlier geometry. The current fitted [browser captures](renders/registration) supersede the older realism series.
- [Adiyogi](research/adiyogi.md) has a refitted Yogeshwar pavilion and paving. [Devi](research/devi.md) has a revised roof and separate date-gated planting. The [Nandi court](research/forecourt.md), twin [pond decks](research/geo.md), water polygons and paths use recent archive and map checks. The [vegetation audit](research/terrain.md) separates the forest margin from later plantations. The pond outlines are mapped OSM features with unknown survey accuracy.
- [Chronology](research/chronology-check.md) distinguishes the 1999 central form, provisional dome at public opening and 2018 archive of the entrance hall. The 2026 endpoint uses a present composite with routes, later planting, undated details and optional matched lighting. Labels and collisions change with the site version. Dates of publication, first available copy and photographic exposure are distinct.
- The index has 66 entries including 14 leads and one indirect account. There are 27 places, 20 cameras, eight paths, 14 chronological events plus present, nine version rules and ten daily stops. The [audit](ACCURACY_AUDIT.md) records image errors and caveats. The WebGL app supports walking, orbit, flight, touch, a map fallback, time travel, split comparison, camera links, a bookmark, light, weather, daily stops, festival notes and optional spatial sound.

## Verification

The primary production replay exercised 30 chronological selections and compared the full canvas on return. Tests cover place visibility, 15 dates for each camera, 72 collision transition probes, 20,624 route samples, shoreline clearance, joined bridge decks, mobile layouts, date-specific labels, the independent chamber camera, map fallback and offline controls. Use [setup commands](SETUP.md) to reproduce. Hardware GPU and physical phone results remain unknown. The software benchmark is [separately recorded](research/benchmark.json).

## Remaining limits and next action

The unsolved challenge is reliable historical and spatial evidence. A calibrated, dated oblique showing the approach, its right-hand roof return and the ground connection is the highest priority. Keep it independent until the first projected residuals have been saved. Then use the following commands from the checkout after the optional Python install.

```sh
node scripts/cycles/export.mjs
node scripts/check-lighting.mjs
node scripts/cycles/measure.mjs
.venv/bin/python scripts/fit-clearance.py
```

Compare any new angle with [the current registration](research/clearance.json) before altering `src/dhyanalinga.ts` and `src/masonry.ts`. Rebuild the bake after edits. [NEXT_STEPS.md](NEXT_STEPS.md) prioritizes missing records, ground measurements, independent Devi angles and early layouts. No dated same-lens photograph of 1995 was available. The campus floor is level, seven records lack defensible geographic points and later architecture still stands in for earlier periods in several entries. Wood, metal, stone, lamps and foliage remain visible approximations.

The remote repository was initially empty. Keep this archive or bundle when changing environments. Cloud setup is saved as a draft. The live instance had a restricted web proxy and only an SSH portal. Primary Isha pages, Commons and search still returned 403 after an escalated retry. Public GitHub archives supplied photographs and data. The environment lacked the Modal onboarding prerequisites. No paid jobs ran. To rebuild the distribution, run `npm run manifest`, commit reviewed changes and use `sh scripts/release.sh` on a clean branch. Compare the revision and hashes under `release/`.

### New gallery checkpoint

Baseline a26948a was clean and gave an identical browser frame before editing. The new [pose and tapered hall study](research/registration.md) revises the two exterior cameras, the gallery, walking surface, beam profile, collision posts and both irradiance bakes. Navigation and all 20,624 path samples passed. The comparison shows improved spacing but the original entrance backing cuts off the rear pair. The next task is refitting the aperture without losing the fixed inner lens. The release and overview above still describe the benchmark version until final verification.
