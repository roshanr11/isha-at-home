# Devi forehall and Nandi reconstruction review

14 December 2026 IST. Starting revision `a26948a`. The two sites have very different evidence. **Nandi has a registered three-quarter photographic control. The Devi entrance remains illustrative.** [Measured image points and assumptions](devicourt-controls.json) are shared by the camera fit, capture and silhouette checks. All comparison renders are synthetic. External photographs remain with their publishers.

## What informed the work

- [Premkumar Masilamani’s account](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/english/blog/_posts/2013/2013-09-04-my-experience-with-dhyanalinga.md) links the [Nandi photograph](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-nandi.jpg) and [Devi close-up](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-linga-bhairavi-temple.jpg). The writer credits internet images. The photographer remains unidentified. See `prem-2013`, `prem-nandi` and `prem-devi` for hashes, dates, provenance and rights in [the source records](../data/dating-sources.json).
- The [Devonaboy Mosque project](https://github.com/bilol-makhmudov/monuments/blob/e4b45342b98bd8473498d4e51ea8f9f1840367d5/uzbekistan/andijan/devonaboy-mosque/drawings/dimensions.json) associates dimensions with units, evidence and confidence. Its practical lesson for this study was to store the numerical observations separately from model geometry. This makes it possible to change an assumed shape and measure the consequence without moving the camera or changing the targets.
- [Humna Attique’s Shalimar Gardens study](https://github.com/humnaattique4-sys/shalimar-gardens-3d-reconstruction/blob/0ba070e9a9aca303bed7344bb8721cec471a5d84/README.md#results) reports much better registration after selecting photographs of one pavilion that share features. [COLMAP’s capture guidance](https://github.com/colmap/colmap/blob/main/doc/tutorial.rst#L128-L145) calls for multiple camera positions and each detail visible in at least three views. The duplicate Nandi photographs are the same exposure. An oblique view across the ponds supplies context at a very different scale. The evidence supports a single-view model with constrained reprojection. A multiview or surveyed reconstruction would require independent, overlapping photographs.
- [Google Filament’s discussion of materials and occlusion](https://github.com/google/filament/blob/main/docs/main/filament.html), sections 4.2 and 5.6, informed the brass colour, variation in roughness and separation of blocked indirect light from direct solar shadow. The [Khronos textile sheen model](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_sheen) informed the use of a grazing sheen layer on cloth. These are general rendering references. None gives measured properties of these particular materials.

## Nandi in the August 2012 photograph

![Synthetic Nandi at the registered camera with a fitted solar time](../renders/devicourt/nandi-sun-fit.jpg)

**Registration.** The 1600 × 1200 photograph reports a Panasonic DMC-TZ10 at 9.7 mm, 59 mm full-frame equivalent, on 2 August 2012 at 11:21:56. The clock, time zone, field crop and lens correction are unknown. For a centred pinhole approximation, equating image diagonals gives `f = 2000 × 59 / hypot(36, 24) = 2727.28` pixels. The corresponding vertical field is 24.81481°. Keep the 4:3 frame for direct comparison. The original test used the representative August sun at decimal hour 11.36556. The opening image uses the shadow hypothesis discussed below. Its sky, shadows and exposure are estimates.

The [fit script](../scripts/fit-nandi.py) solves position and two angles by varying the eye and the aim on local `z = 0`. It uses twelve hand-read landmarks and a 1.60 m eye-height prior weighted at 100 px/m, with a soft-L1 loss and 24 px scale. The initial anchor estimates used the earlier approximate body dimensions after allowing for removal of the raised plinth. The lifted hoof had to be estimated separately. The weak secondary `dh-tour-2026` description gives about 15 ft for overall height. The resulting eye in Nandi-local metres is `(−10.150, 1.554, 13.536)`, aimed at `(0.917, 2.326, 0)`. Global placement and bearing remain anchored to `osm-nandi` and the previously modeled approach axis. The near and far horn tips, solved under a bilateral assumption, give a half-span of 0.52 m and height of 4.71 m. The apparent precision of the pose provides repeatability. Real dimensions could change with the assumed height and focal length.

**Shape revision.** The [old form](../renders/devicourt/nandi-baseline.jpg) had both forelegs down on a rectangular stepped plinth. The photograph shows the figure resting directly on pale paving with one foreleg bent high. Rounded forms now share a continuous surface. The [body generator](../src/nandi-form.ts) blends signed fields, subtracts recesses, averages crossings on a 73 mm lattice, relaxes the resulting mesh and shapes the neck and sole. [Curved sections and small fittings](../src/nandi.ts) supply the returning horns, cupped ears, eyelids, mouth, hoof cleft, cords and bells. The eye and near-ear silhouette guide the visible contours. Much of the reverse flank is inferred by symmetry.

The [first pass](../renders/devicourt/nandi-first.jpg) improved the outline but the throat went black and the hoof looked disconnected. The [light study](../renders/devicourt/nandi-light-study.jpg) added a broad reflected source toward the eastern opening, roughness variation and differential normals. The highlight moves with viewpoint and follows the surface. Its intensity and angular width were tuned against the photograph. A second shaping pass joined the hoof to the leg, reduced the breadth of the throat, recessed the nostrils and adjusted the high knee and ear profile. The first two studies intentionally use the bright contemporary test ground while the 2012 context was being separated.

**Measurement.** [The projection check](../scripts/nandi-projection.mjs) projects all triangle edges of the figure into the frozen camera. It compares the outer edge on 33 hand-read scanlines through the back, withers, ear, horns, face, throat and knee. For vertical scans through the withers the body region starts at pixel row 450, below the overhanging ear and horns. The earlier plinth, current rope and trees are excluded. Errors below are absolute pixel distances along the chosen scanlines in the 1600 × 1200 frame.

| Revision | Matched samples | Mean | Median | Maximum |
| --- | ---: | ---: | ---: | ---: |
| `a26948a` | 33 | 75.2 | 67 | 188 |
| Light study | 33 | 12.0 | 11 | 30 |
| Refined figure | 33 | 4.6 | 3 | 18 |

These are **in-sample silhouette errors**. The same photograph informed the shape. They do not quantify the unseen side, detailed surface relief, absolute scale, geographic accuracy or historical certainty. The largest remaining discrepancy is the join between the hump and rising neck. [A second viewpoint](../renders/devicourt/nandi-edge.jpg) checks physical continuity. There is no corresponding close reference from that position. Compare the [earlier alternate](../renders/devicourt/nandi-angle-baseline.jpg), [first trial](../renders/devicourt/nandi-angle-first.jpg) and [contemporary alternate](../renders/devicourt/nandi-angle.jpg).

### Historical extent in the first study at `a152562`

The camera timestamp gives an observation boundary, with no claim about installation day. Compare the [previous day](../renders/devicourt/nandi-prior.jpg), [2 August 2012](../renders/devicourt/nandi-archive.jpg) and [modern comparison](../renders/devicourt/nandi-today.jpg) at exactly the same pose. An earlier date lacking geometry signifies missing evidence. The historical paving patch, four low posts, two visible spans of rope, narrow red, green and pale garland and local grove use the 2012 layer. Their continuation up to the contemporary switch is an interpolation. The pale patch ends outside the central photographic subject and its actual boundary remains unknown. The off-frame continuation of the rope, green shade cloth, electrical equipment and secondary structures in the distance were left unresolved.

The [frame without palms](../renders/devicourt/nandi-no-grove.jpg) revealed a sightline through open ground. The photograph shows narrow trunks crossing the skyline, a few broader crowns and saplings on the near side. Back-projecting all of the bases at an assumed level would have put many trunks inside the mapped southern pond. The [local grove](../src/nandi-grove.ts) instead groups them on land near and beyond the shore. [Initial rows](../renders/devicourt/nandi-grove-study.jpg) left an artificial gap near the back. The [revised rows](../renders/devicourt/nandi-archive.jpg) fill the gap with staggered stems beyond the Sarpa approach. A [wide check](../renders/devicourt/nandi-overview.jpg) shows exactly where historical context stops. The real background is denser, with less open sky between stems.

All 151 trunks in that first version clear the sampled OSM shores by at least 4.34 m, the modeled Suryakund footprint by 3.40 m and modeled path edges by 1.95 m. The numerical test covers stem centres, building blockers and movement before and after visibility changes. It does not establish whether the 2012 shore matched modern mapping. Heights, spacing, species and individual locations are visual estimates. Only this sightline uses the stand. It vanishes with the historical rail at the contemporary switch.

### Second Nandi pass against the same photograph

The first registered version above is preserved at `a152562`. The [initial low-sun test](../renders/devicourt/nandi-lower-initial.jpg) still showed a bright mountain between uniformly thin trunks, little shadow at the feet and no convincing long post shadows. I froze the camera and body mesh while testing the grove, material and sun angle separately. The figure still has a mean 4.58 px error on the same 33 silhouette controls.

**A daylight hypothesis.** The four shadows have distinct ends on the pavement. I marked approximate centres in `postShadows.tips`, in the same order as `groundPostPixels`. The [fit](../scripts/fit-nandi.py) back-projects bases to level ground and estimates the hour that minimizes the eight endpoint coordinate residuals using soft-L1 loss with a 14 px scale, bounded between 07:00 and 12:00 IST. It assumes posts 0.8265 m above the paving and the existing Nandi heading. The [viewer](../src/solar.ts) provides two sky options. A fixed solar date uses the historical calendar and a low-order apparent longitude and equation of time. The month control uses the middle of a representative month. All bearings below are clockwise from north.

| Solar calculation | Assumed IST | Elevation | Bearing | Mean terminal error on ideal base plane |
| --- | ---: | ---: | ---: | ---: |
| 2 August 2012, [camera clock](../renders/devicourt/nandi-clock.jpg) | 11:21:56 | 72.38° | 65.84° | 170.3 px |
| 2 August 2012, [shadow hypothesis](../renders/devicourt/nandi-sun-fit.jpg) | 08:41:33 | 34.61° | 76.00° | 11.7 px |
| Representative August, camera clock | 11:21:56 | 73.81° | 78.35° | 179.2 px |
| Representative August, [shadow hypothesis](../renders/devicourt/nandi-representative.jpg) | 08:36:13 | 33.65° | 80.66° | 15.7 px |

The fitted time is roughly 2 h 40 min earlier than the EXIF reading. The clock's offset and correctness remain unknown. Changing assumed height by ±10% moves the dated fit from 08:30 to 08:52. Ground tilt, bearing, lens and camera pose are further uncertainties. A separate browser check extracts the four actual cap centres and projects their rays using the application's solar vector, landing on paving 26.5 mm above the model datum. This gives **14.1 px** mean end error at the fitted hour and **170.8 px** at the camera clock. Both sets of results reuse the same shadow observations. Check `/?v=22&date=2012-08-02&solarDate=2012-08-02&hour=8.6925` at 4:3, then repeat at `hour=11.36556`. Changing the hour illuminates the whole site.

**Ground and material.** The [directional shadow trial](../renders/devicourt/nandi-shadow-trial.jpg) projects actual figure and post triangles along the scene's directional light. Their fine edges otherwise blur in the shared shadow map. An 832 × 832 one-channel texture on the local 18.5 × 21.25 m apron holds the projected mask. Only a changed light vector requires rasterization again. The mask follows the scene light at runtime. Contact occlusion under the body and feet has a separate, short range. The [material trial](../renders/devicourt/nandi-material-trial.jpg) showed excessively dark casts. The revision reduces that contrast and adds subtle grain to the pale paving. The figure's chipped, polished appearance uses variations of relief, colour and reflection width at multiple scales, with a broad, estimated view-dependent sky return. The source image supplies no texture pixels.

**Depth and shade.** The [earlier depth trial](../renders/devicourt/nandi-depth-trial.jpg) filled the open sky behind the stand. It also obscured too much of the green cloth and placed a support within the Sarpa approach. Moving the outermost end from local x = 31.28 to 28.96 m made the route clear. The localized cloth spans x = 17.20 to 28.96, z = −17.68 to −15.16 m. The adjacent pale walk is 13.4 × 6.73 m. The visible green band, thin uprights and nearby saplings motivate these features. Its depth, supports, fabric sag and actual extent beyond the subject remain unmeasured.

The revised strip has nine saplings and four thicker palms. A further 151 palms vary in diameter, tilt, bark and crown form. A distant layer uses the project's generated woodland atlas on intersecting lateral and overhead planes at 115 sites. This depth interpretation reaches about 130 m behind the model origin. The counts and distances are choices for an estimated stand. The 279 planting sites and ten canopy support centres clear the mapped pond edges by at least 2.89 m, modeled Suryakund by 3.40 m and modeled path edges by 1.31 m. Their blockers disappear before 2 August 2012 and from the present study onward. No independent historical survey establishes these clearances.

**Shared image probes.** [The measurement script](../scripts/measure-nandi.py) checks the 1600 × 1200 views in display space. Luma here is weighted sRGB on a 0–255 scale. Two windows at columns 322–657 and 1180–1519, rows 375–590, sample the distant stand. A colour threshold there detects pale or blue gaps. A separate teal threshold samples the strip at columns 1010–1499, rows 646–689. The shadow statistic takes the median contrast over the first three marked segments, each against nearby lighter paving. The fourth is close to the bull's shadow. Flank samples cover columns 461–593 and rows 714–835.

| View | Blue or pale | Mean grove luma | Teal strip | Post contrast | Median flank luma | Mean adjacent horizontal luma change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `prem-nandi` | 0.0% | 66.9 | 68.4% | 41.6% | 226 | 6.99 |
| `a152562` | 50.0% | 136.7 | 17.3% | 8.5% | 155 | 5.19 |
| New, clock | 1.1% | 65.2 | 57.1% | 3.1% | 205 | 7.15 |
| New, shadow fit | 1.2% | 60.4 | 57.3% | 44.3% | 216 | 6.57 |

These thresholds measure display colours in selected patches. They cannot validate species, exact tree count, cloth dimensions or material identity. The [reverse study](../renders/devicourt/nandi-sun-edge.jpg) and [modern comparison](../renders/devicourt/nandi-sun-modern.jpg) help check that the local changes behave in 3D and disappear in the present. Remaining differences include the broader and brighter leg reflection, frontal cord disappearing toward the right, finer surface chips, uneven tree density, distant utility details and sky exposure. The off-frame end of the right-hand cord is unresolved.

## Devi forehall

![Revised synthetic forehall and approach](../renders/devicourt/front.jpg)

The [separate framed-form study](devi-relief.md) fits three photographs and checks a fourth in local drawing coordinates. It remains outside the campus model.

**Evidence limit.** Public repository and code searches included variants of `Linga Bhairavi`, `lingabhairavi`, `லிங்க பைரவி`, `Dhyanalinga`, Coimbatore and references to lamps and pillars. Direct requests for the official, tourism and Commons pages in this search were unavailable through the environment. The [new photograph](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-linga-bhairavi-temple.jpg) adds evidence for red draping, a gold edge, warm pinpoints of flame and lit metal at the shrine. It does not establish the design or dimensions of an exterior doorway. The [Sojourn image](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/lingabhairavi.jpg) is an illustration and was excluded from measurement.

A separate public [Godot study](https://github.com/brixsoftworks/portfolio-projects/blob/41fa479f1e5b94678e29eb94bcea5bf5d65ad7d1/isha-yoga-center-game/README.md#L35-L45) describes a 36 m square plinth and voxel-based indirect illumination. Its [temple script](https://github.com/brixsoftworks/portfolio-projects/blob/41fa479f1e5b94678e29eb94bcea5bf5d65ad7d1/isha-yoga-center-game/tools/build_lingabhairavi_temple.py#L1-L29) proposes two steps, four stone supports and a 30 m deep sanctuary. I could not verify the source plates behind those claims. The plan and height assumptions from the [earlier Devi research](devi.md) remain in place, including the opaque screen at the unverified interior. The useful lesson was the importance of indirect illumination below an extended roof. All light transport and geometry in this pass were implemented independently.

**Material and geometry changes.** [The generator](../src/devi.ts) shades turned members continuously while preserving the sharp edge of a dish or a moulding. It uses a finer wick silhouette and radiused lamp rims, a recessed stone plinth relief, layered flowers and joints between individual stair surfaces. The column relief and arrangements of flowers and lamps remain illustrative. The timber grain follows the direction of each member. Stone uses separate scales of colour variation, softened slab edges, subtle darkening at the foot of the wall and a grazing reflection on the floor. The drape uses a sheen layer and a weave that fades as the projected threads become subpixel. The brass is warmer and less reflective in recesses. A local ray test dims reflections that encounter the roof. The sky and foliage reflected there are analytic approximations.

**Visibility bake.** [Geometry export](../scripts/devicourt.mjs) supplies untextured triangle positions from the fixed masonry, timber, brass and textile batches, along with the 144 modeled flame positions and walkable floor heights. [The offline sampler](../scripts/bake-devicourt.py) casts 48 cosine-weighted hemisphere rays per spatial sample and individual visibility rays toward facing wicks within 12 m. It records a 480 × 1096 lossless linear WebP at 20 texels per metre, with separate regions for paving and treads, wall and soffit. The red channel stores the fraction of rays clearing this structure, green stores square-root compressed lamp response, and blue stores distance-weighted visibility. Padding limits leakage between charts. Dynamic sunlight and shadows are computed at run time. No present-day planting or other site is part of this bake. Lamp energy, visibility distances and bounce colour are estimates. The map approximates access to diffuse light and the influence of nearby flames, without solving all scattering paths.

All source geometry, sampling code and `public/materials/devicourt.webp` were generated in this project. No photographs or third-party model meshes are inputs. In the review environment, the exported geometry hash was `91c6e66bdca604e7bc98ab3f7cde81d6ec4c6908a0ff5a4e6bcc6966a18a5ea2`. The 204,326-byte map had SHA-256 `58b2a9adc4390614ead7468509d0c54bef27c7bc421d6df7a461224f9958f6da`. Re-export and rebake after altering fixed surfaces, wick locations or walk heights.

### Paired renders

At 1100 × 660, the approach is viewed from `(3, 1.65, 30)` toward `(0, 2.6, 14)` with a 53° vertical field. The side study uses `(−9.2, 1.69, 21.3)` toward `(0.7, 2.5, 12.2)` at 57°. These are inspection views. No verified ground-level Coimbatore entrance photograph suitable for an external pose fit was recovered.

| View | Prior revision | Intermediate | Revised | Observation |
| --- | --- | --- | --- | --- |
| Front | [Before](../renders/devicourt/front-baseline.jpg) | | [After](../renders/devicourt/front.jpg) | More separation between exposed stone and the shaded porch. |
| Stairs | [Before](../renders/devicourt/side-baseline.jpg) | [Trial](../renders/devicourt/side-first.jpg) | [After](../renders/devicourt/side.jpg) | Revised plate edges and fittings can be inspected in profile. |
| Beneath roof | [Before](../renders/devicourt/portico-baseline.jpg) | [Trial](../renders/devicourt/portico-first.jpg) | [After](../renders/devicourt/portico.jpg) | The first pass lost grain in the dark upper beams. Reflected apron light was raised. |
| Lamp | [Before](../renders/devicourt/lamp-baseline.jpg) | [Trial](../renders/devicourt/lamp-first.jpg) | [After](../renders/devicourt/lamp.jpg) | The trial glare obscured small flames. The final pass reduced broad reflections and halo intensity. |
| Step | [Before](../renders/devicourt/step-baseline.jpg) | | [After](../renders/devicourt/step.jpg) | Close inspection of plinth, flowers and subsidiary stands. |
| Evening | [Before](../renders/devicourt/dusk-baseline.jpg) | | [After](../renders/devicourt/dusk.jpg) | Flame light reaches the apron without new point lights in every frame. |
| Above | [Before](../renders/devicourt/overhead-baseline.jpg) | | [After](../renders/devicourt/overhead.jpg) | Existing roof footprint retained. |

[29 January 2010](../renders/devicourt/before.jpg) and [30 January 2010](../renders/devicourt/opening.jpg) use an identical pose across the documented consecration boundary. Neither date includes present-day planting. The retained baseline frames use the original local models. The wider terrain, sky and other site models were being refined concurrently, so distant details may change independently.

## Reproducing the checks

Use the project Node dependencies, Chromium and the project Python environment. The bake used NumPy 2.5.5, SciPy 1.18.1, Pillow 13.0.0 and embreex 4.4.0.post1.

```sh
node scripts/devicourt.mjs geometry
.venv/bin/python scripts/bake-devicourt.py
node scripts/test-devi.mjs
node scripts/devicourt.mjs review
.venv/bin/python scripts/fit-nandi.py
node scripts/nandi-projection.mjs base
node scripts/nandi-projection.mjs
node scripts/devicourt.mjs nandi
.venv/bin/python scripts/measure-nandi.py
.venv/bin/python scripts/measure-nandi.py --saved
```

The optional `base` comparison reads the original Nandi module from Git revision `a26948a`. The two capture passes store current frames and a camera log in `.cache/devicourt/`. Each pass replaces the camera log. The first Nandi study uses a `nandi-` prefix on each capture key. In the follow-up, `archive` and `lower` are retained as `nandi-clock` and `nandi-sun-fit`, with `edge` and `today` retained as `nandi-sun-edge` and `nandi-sun-modern`. To reproduce the photographic probes, add `--reference /path/to/dhyanalinga-nandi.jpg` to the last command. The optional file must match the `prem-nandi` SHA-256. The isolated Devi check passed all 1,273 route samples with no collision, a maximum 0.18 m change of walking height, finite geometry and reduced distant detail. In both integrated studies, the repeated view after a date change matched the first JPEG byte for byte. The Nandi camera test additionally checks the saved viewer pose. All historic grove and rail probes cleared their hidden states.

**Next evidence needed.** An independently located oblique photograph from the opposite side of Nandi would test the inferred flank and uncover hidden attachments. For Devi, the highest priority remains a dated, full-width image of the actual Coimbatore forehall including a known length, stairs, column feet and both roof edges. A second and third overlapping view would support a more defensible solution for depth and column spacing.
