# Dhyanalinga material and light study

14 December 2026 IST. This revision uses the same camera heights, aims and lenses as the previous browser build. Two initial [source photographs](../data/dhyanalinga-sources.json) informed fitting. A side step checks for missing surfaces and real parallax. It has no independent photograph for validation.

## See the browser images

| Camera | Previous | Revised |
| --- | --- | --- |
| Approach, 20:00 | [1000 × 600](../renders/2026-12-14/axial.png) | [1000 × 600](../renders/realism/approach.png) and [1800 × 1080](../renders/realism/large.png) |
| 1.9 m to the side, 20:00 | [1000 × 600](../renders/2026-12-14/lateral.png) | [1000 × 600](../renders/realism/lateral.png) |
| Threshold, 19:00 | [1344 × 756](../renders/2026-12-14/threshold.png) | [1344 × 756](../renders/realism/threshold.png) |
| Approach, 09:00 | [1000 × 600](../renders/2026-12-14/present.png) | [1000 × 600](../renders/realism/daylight.png) |
| Historic comparison, 09:00 | [Previous](../renders/2026-12-14/compare-ui.png) | [Revised](../renders/realism/wipe.png) |

Run `node scripts/before-after.mjs` for a single-file draggable comparison of the first three pairs plus the wide chamber, public opening and Adiyogi. It embeds full browser PNGs. The [walkable scene](../src/world.ts) renders geometry at each pose. The [offline Cycles studies](cycles-detail.md) and [AI-generated appearance study](../renders/realism/ai-material-study.png) are separate. No photographic plate, generated scene image or path-traced frame is used as a background, reflection, projected image or stand-in for the walk.

## What the photographs changed

The [approach photograph](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg) shows square shafts with worn edges, a low fan, a shallow dressed-stone arch, raking light over the wall panels and long diagonal shadows. The original shafts had sharp uninterrupted corners with repeated UV placement. Their shadows crossed the paving. A dark carved support on the left and a metal bowl on the right were missing.

The [revised fabric](../src/masonry.ts) uses individually dressed edges, irregular wear, unshared texture offsets, stepped capitals, separate lintel stones, recessed joints, a sloped clay soffit and wood rafters. The positions of the support and bowl were inferred from a single cropped view. The hood has overlapping necks, cheeks and brows. The exact carving is unknown. Low relief is integrated from an original material atlas and displaced on six separate meshes. There is no borrowed photographic texture. Tap Dhyanalinga to see the limitations.

The [first light bake](../renders/realism/first-bake.png) washed out the center path, left little spill under the roof and placed the shadow tips too close together. Moving the key sources, lowering central exposure and allowing light to scatter under the clay tiles gave the [next pass](../renders/realism/tiles.png). The [first reflected pass](../renders/realism/first-reflection.png) exposed stretched mineral marks on the beam undersides. Those faces now sample the horizontal plane. A further pass closed the two gaps over the arch and narrowed the sill. The near-right shadow, the side aisle and the dome now have closer tonal relationships to the original. Brightness still differs between the two sides of the roof, and the rear wall openings lack the glimpse outside visible in the source.

The [threshold photograph](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) shows dark, uneven split blocks, brick courses and a warm lamp-lit central stone. The [first view](../renders/realism/first-threshold.png) had a uniform chamber, and the [next view](../renders/realism/second-threshold.png) made the upper masonry too bright. The revised model separates the inner brick and exterior plaster, shades the wall base and the split faces independently and gives the barrier actual hanging links. The front posts and bowl moved forward together. The posts were brought closer laterally to preserve their projected spacing. The crown top uses y = 4.191 m in model space. The Tamil text gives a 13 ft 9 in dimension. How the exposed stone relates to the pavement and base is still uncertain.

The [projection report](cycles-detail.md#threshold-comparison) documents the improvement and remaining errors. The 643 px clear opening remains about 8 px wider than the estimated 635 px reference. The outer arch was about 11 px high before the rim correction described below. The roof ends, side returns, regular bays, use wear, red earth colors and individual reliefs are interpretations. The calibrated Cycles approach was rendered one geometry revision before the last barrier spacing adjustment. The live browser captures and final close Cycles view use the narrower spacing.

## Light transport and optics

* [Embree transport](../scripts/transport.py) casts rays to finite disc sources and computes one diffuse bounce using cosine-weighted rays, triangle barycentrics and irradiance on the large floor and wall surfaces. The simulation uses approximate reflectance coefficients and relative source powers. No light survey was available. The floor and walls occupy an 832 × 768 grid. A lossless vertex stream addresses the remaining geometry. Direct light and bounce are square-root encoded. The blue channel estimates local visibility. The older low-resolution atlas remains a fallback for uncovered areas.
* [The material shader](../src/arcade.ts) combines these channels with direct sunlight, grazing highlights, localized wall wash, surface wear, stone joints and the chamber materials. It selects mineral texture resolution from a pixel footprint evaluated before branching. Sampling implicitly inside a branch had caused small pixel differences on replay.
* [A second camera](../src/floor.ts) mirrors the current eye in the plane of the paving and renders the active temple geometry at 384 × 240. The central walkway uses a rough, angle-dependent sample. Rain increases the response. The reflection is restricted to the approach, excludes the open campus and omits a separate dynamic shadow pass. Moving on the software renderer bypasses this extra draw.
* [The lens](../src/lens.ts) reconstructs 16 short occlusion probes from perspective depth and gathers scattered light from several levels of the linear half-float frame, then applies exposure, rolloff, falloff and a small repeatable grain. Daylight uses weaker diffusion and more contact shade. Each side of the comparison accumulates separately. An initial daylight test found white blocks on the steel sculpture. A finite-value check before generating the reflection mipmaps removes those invalid samples. Missing half-float support falls back to direct WebGL. The software renderer bypasses this pass during motion.

## Authored assets and reproduction

Two original AI-generated WebP masters are part of the source distribution. No external image was provided to generate either one. The [granite](../public/materials/gneiss.webp) is a neutral weathered gray-beige stone sample with small iron-colored inclusions. The [carving atlas](../public/materials/figures.webp) uses three columns and two rows of shallow granite tableaux with robed yogis and trees. The number and general subject follow the Tamil account. Poses, framing, precise stone type and marks are illustrative. Their hashes are in the [asset register](../data/assets.json). Reuse these masters for exact reproduction. Generating another image from a prompt would change the surface. The separate AI appearance study used the earlier detail Cycles frame as input, for a visual comparison of patina and reflections. It altered some carving details and shadows. It is excluded from the viewer and the comparison download and has no historical evidence status.

From the repository root, use the dependencies in [SETUP.md](../SETUP.md). ImageMagick 6 supplies the convert command for extracting height samples. The normal web build uses only the committed WebPs, vertex grids and source.

```sh
node scripts/relief.mjs
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/transport.py
.venv/bin/python scripts/bake.py
node scripts/check-lighting.mjs
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Use another shell for the captures and comparison.

```sh
sh scripts/realism.sh
node scripts/before-after.mjs
node scripts/first-view.mjs
npm run manifest
npm run portable
```

The optional [lighting check](axial-light.json) reports the mean 8-bit RGB codes of fixed patches in the reference and successive browser views. These are exposure diagnostics at one camera. The sampling boxes can include different geometry and the source white balance and processing are unknown. With a lawful local copy of the exact linked reference, run `.venv/bin/python scripts/measure-light.py /path/to/reference.jpg`. The script checks the reference digest before measuring. It produces numerical data only.

## Second camera check and new evidence

Three discrepancies set the priority for the latest pass.

1. The entrance profile cut too high above the crown. The [earlier view](../renders/realism/before-gate.png) used a two-piece step, a broad neck under the hood and an opening at y 279.1 px. A dressed inner rim, narrower neck, slightly taller fan and three separate stone risers place the opening at y 285.8 px from the [same approach](../renders/realism/approach.png). The reading from the photograph is about 290 px. The separate close view retains the top at y 42.5 px and the clear width at 643.2 px.
2. Through the arch, the split stone joints vanished, the posts looked cool grey and the lower floor was dim. Each stone now carries its own four edge distances. A rough directional response on chipped faces and deep shadow in recessed joints preserve their stagger. Compare the [previous lighting](../renders/realism/before-raking.png), [adjusted pass](../renders/realism/raking.png) and [current chamber threshold](../renders/realism/threshold.png). The [28 sample boxes](portal-light.json) include the near floor, which moved from 167, 92, 51 to 210, 118, 53 against 221, 127, 61 in the photograph. The upper arch and lower step remain imperfect. The inner ring of light is darker than the reference.
3. A newly recovered [wide photograph](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha2.jpg) revealed an error in the spacing of the triangular openings, a missing rounded fitting and a different arrangement of lamps. The original control points were taken before this photograph was available. See the [old geometry through the new lens](../renders/realism/wide-before.png) and the [two-camera pitch comparison](oblique-search.md). The old equivalent angular pitch was 360°/28. The revised model uses 360°/31 interrupted over the entrance, with 28 represented openings. This is a pitch estimate. The actual count is unresolved.

[First lighting](../renders/realism/lamp-pass-one.png) spread too many bright fans toward the centre. The [current lamp study](../renders/realism/chamber.png) uses a separate instanced row of wicks, additive light spread, floral detail and a broader beam over the curved brick courses. It follows visible clusters in one photograph. This arrangement appears only in the present study with camera 19 selected at night. No festival or historical date is inferred. The garland, cup count, finish and ceiling attachment are interpretive. A different lens, warm adaptation, unknown exposure, minor camera tilt and changing ritual objects can all affect a comparison. The new angle was used to correct the model and is no longer a blind test.

The revised sanctuary export has 36 mesh batches, 253,676 triangles and 761,028 vertex addresses. Its geometry and material digest is `2270fcf35ad8fcec0289b96034d97dfe8b77d92f7cd6a7c30c160088fbb7facd`. The optional lamp layer is separate from the base export. The earlier Cycles images remain intact as a record of that earlier geometry. The latest images under `renders/realism` are from the web app except for the explicitly named AI study.

Use `.venv/bin/python scripts/measure-portal.py /path/to/registered-portal.jpeg renders/realism/before-raking.png` to reproduce the threshold table. The `variant` column is the earlier browser capture. The script checks the photograph's registered hash. Neither program outputs any source pixels or writes the source image.
