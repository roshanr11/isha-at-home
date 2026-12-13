# Devi forehall and Nandi reconstruction review

14 December 2026 IST. Starting revision `a26948a`. The two sites have very different evidence. **Nandi has a registered three-quarter photographic control. The Devi entrance remains illustrative.** [Measured image points and assumptions](devicourt-controls.json) are shared by the camera fit, capture and silhouette checks. All comparison renders are synthetic. External photographs remain with their publishers.

## What informed the work

- [Premkumar Masilamani’s account](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/english/blog/_posts/2013/2013-09-04-my-experience-with-dhyanalinga.md) links the [Nandi photograph](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-nandi.jpg) and [Devi close-up](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-linga-bhairavi-temple.jpg). The writer credits internet images. The photographer remains unidentified. See `prem-2013`, `prem-nandi` and `prem-devi` for hashes, dates, provenance and rights in [the source records](../data/dating-sources.json).
- The [Devonaboy Mosque project](https://github.com/bilol-makhmudov/monuments/blob/e4b45342b98bd8473498d4e51ea8f9f1840367d5/uzbekistan/andijan/devonaboy-mosque/drawings/dimensions.json) associates dimensions with units, evidence and confidence. Its practical lesson for this study was to store the numerical observations separately from model geometry. This makes it possible to change an assumed shape and measure the consequence without moving the camera or changing the targets.
- [Humna Attique’s Shalimar Gardens study](https://github.com/humnaattique4-sys/shalimar-gardens-3d-reconstruction/blob/0ba070e9a9aca303bed7344bb8721cec471a5d84/README.md#results) reports much better registration after selecting photographs of one pavilion that share features. [COLMAP’s capture guidance](https://github.com/colmap/colmap/blob/main/doc/tutorial.rst#L128-L145) calls for multiple camera positions and each detail visible in at least three views. The duplicate Nandi photographs are the same exposure. An oblique view across the ponds supplies context at a very different scale. The evidence supports a single-view model with constrained reprojection. A multiview or surveyed reconstruction would require independent, overlapping photographs.
- [Google Filament’s discussion of materials and occlusion](https://github.com/google/filament/blob/main/docs/main/filament.html), sections 4.2 and 5.6, informed the brass colour, variation in roughness and separation of blocked indirect light from direct solar shadow. The [Khronos textile sheen model](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_sheen) informed the use of a grazing sheen layer on cloth. These are general rendering references. None gives measured properties of these particular materials.

## Nandi in the August 2012 photograph

![Synthetic Nandi comparison at the registered camera](../renders/devicourt/nandi-archive.jpg)

**Registration.** The 1600 × 1200 photograph reports a Panasonic DMC-TZ10 at 9.7 mm, 59 mm full-frame equivalent, on 2 August 2012 at 11:21:56. The clock, time zone, field crop and lens correction are unknown. For a centred pinhole approximation, equating image diagonals gives `f = 2000 × 59 / hypot(36, 24) = 2727.28` pixels. The corresponding vertical field is 24.81481°. Keep the 4:3 frame for direct comparison. The renderer uses the representative August sun at decimal hour 11.36556. Its sky, shadows and exposure are estimates.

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

### Historical extent

The camera timestamp gives an observation boundary, with no claim about installation day. Compare the [previous day](../renders/devicourt/nandi-prior.jpg), [2 August 2012](../renders/devicourt/nandi-archive.jpg) and [modern comparison](../renders/devicourt/nandi-today.jpg) at exactly the same pose. An earlier date lacking geometry signifies missing evidence. The historical paving patch, four low posts, two visible spans of rope, narrow red, green and pale garland and local grove use the 2012 layer. Their continuation up to the contemporary switch is an interpolation. The pale patch ends outside the central photographic subject and its actual boundary remains unknown. The off-frame continuation of the rope, green shade cloth, electrical equipment and secondary structures in the distance were left unresolved.

The [frame without palms](../renders/devicourt/nandi-no-grove.jpg) revealed a sightline through open ground. The photograph shows narrow trunks crossing the skyline, a few broader crowns and saplings on the near side. Back-projecting all of the bases at an assumed level would have put many trunks inside the mapped southern pond. The [local grove](../src/nandi-grove.ts) instead groups them on land near and beyond the shore. [Initial rows](../renders/devicourt/nandi-grove-study.jpg) left an artificial gap near the back. The [revised rows](../renders/devicourt/nandi-archive.jpg) fill the gap with staggered stems beyond the Sarpa approach. A [wide check](../renders/devicourt/nandi-overview.jpg) shows exactly where historical context stops. The real background is denser, with less open sky between stems.

All 151 modeled trunks clear the sampled OSM shores by at least 4.34 m, the modeled Suryakund footprint by 3.40 m and modeled path edges by 1.95 m. The numerical test covers stem centres, building blockers and movement before and after visibility changes. It does not establish whether the 2012 shore matched modern mapping. Heights, spacing, species and individual locations are visual estimates. Only this sightline uses the stand. It vanishes with the historical rail at the contemporary switch.

## Devi forehall

![Revised synthetic forehall and approach](../renders/devicourt/front.jpg)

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
```

The optional `base` comparison reads the original Nandi module from Git revision `a26948a`. The two capture passes store current frames and a camera log in `.cache/devicourt/`. Each pass replaces the camera log. The Nandi images here use a `nandi-` prefix on the capture key. The isolated Devi check passed all 1,273 route samples with no collision, a maximum 0.18 m change of walking height, finite geometry and reduced distant detail. In both integrated studies, the repeated view after a date change matched the first JPEG byte for byte. The Nandi camera test additionally checks the saved viewer pose. All historic grove and rail probes cleared their hidden states.

**Next evidence needed.** An independently located oblique photograph from the opposite side of Nandi would test the inferred flank and uncover hidden attachments. For Devi, the highest priority remains a dated, full-width image of the actual Coimbatore forehall including a known length, stairs, column feet and both roof edges. A second and third overlapping view would support a more defensible solution for depth and column spacing.
