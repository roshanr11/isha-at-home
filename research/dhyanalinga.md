# Dhyanalinga approach · visual review

Review date 14 December 2026 IST. The full register, file hashes, links and provenance are in [the Dhyanalinga source records](../data/dhyanalinga-sources.json). The review uses public visual references and independent procedural modeling. No source photographs are packaged.

## Evidence and limits

| Source | Use in the review | What remains uncertain |
| --- | --- | --- |
| [dh-night-axial](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg) | Principal night view, 1000 × 600. The smaller copy accompanies [Patanjali and Vanashree](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/HTML/Sadhguru.html). It identifies the Dhyanalinga entrance, three granite steps and Patanjali on the left. | Undated. The file existed in a July 2025 repository snapshot. No camera metadata or ground survey. |
| [dh-portal-close](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) | Isha-branded inward view through a shallow stone arch, 1920 × 1080. Clear dark courses, threshold lip, pale floor, cloth and bands over dark stone, triangular openings above the darker wall. | In a January 2024 snapshot. This view helped tune the geometry and is unsuitable as a blind test. |
| [dh-campus-aerial](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/public/maps/campus.jpg) | Aerial check of the peach circular roof and parallel reddish roofs pointing toward the treed opening, pond crossing and large roofs to the east. | Original imagery vendor, dates and rights unresolved. No tracing or texture extraction. |
| [dh-garden](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_14_1651457816-monthly-events.jpg) | Separate daylight oblique view reserved from tuning. Faint ochre dome silhouette, pale feature in the garden and lawn. | Tentative location. Cropping and shallow focus preclude a defensible pose or scale. This cannot validate the side view quantitatively. |

Direct attempts to reach Isha's architecture articles, Auroville Earth Institute, Wikimedia Commons and general search met HTTP 403 at the cloud proxy. GitHub's public Coimbatore topic and repository searches for Isha Foundation, Isha Yoga Center, Dhyanalinga, Coimbatore tourism and Sadhguru yielded visual references. A GitHub copy of a photograph does not grant an image reuse license. Link to the sources for human comparison. The original photographers and capture dates remain unverified. In particular, the repository snapshot dates cannot establish a construction or alteration date.

The 76-foot span and 33-foot total height are leads from **dh-tour-2026**, an AI-assisted model. **dh-span-lead** repeats the span but has no primary engineering provenance. A span of 76 ft converts to 23.16 m. Model 04 uses a 23.24 m diameter and an approximately elliptical 7.98 m rise over a 1.84 m drum. No structural curve, wall thickness or exact exterior height has been surveyed. The finial adds height. An engineering section should supersede these estimates. Do not assign the present colonnade, Nandi or all planting to June 1999 based on the consecration date.

## Camera and corrections

All measurements below refer to the archived renders at 1000 × 600. The coordinates are in the local Dhyanalinga frame, before applying the campus translation and rotation. The approach extends along local +Z. The central camera is at (0, 1.85, 31.6) m and looks at (1.37, 1.71, 0) m. Vertical field of view 53°, horizontal 79.45°, focal length 601.7 px. The simulated horizon is y ≈ 297.3 px. The axis vanishes near x ≈ 474 px, consistent with the photographic colonnade converging slightly left of image center. The camera looks roughly west, near 280° true under the provisional campus orientation. The photo's physical horizon is obscured, so its pitch and actual height remain uncertain.

[02 arcade](../renders/02-arcade.png) had a conspicuously broad, high arch, an almost black doorway, black soffits and a barely visible finial. [03 corrected](../renders/03-corrected.png) narrowed the opening, introduced the sightline into the sanctuary and reduced the excessive height of the dark hood. [04 night](../renders/04-night.png) separated the hood from the arch profile, restored a lower arch, added dark lateral recesses and made the finial, rafters and wall panels easier to read.

| Feature | Night photo, approximate pixel | 02 render | 04 night render |
| --- | --- | --- | --- |
| Central crest of dark hood | (475, 211) | (474, 174) | (474, 213) |
| Outside apex of stone arch | (475, 269) | (474, 224) | (474, 262) |
| Finial tip | (475, 108) | (474, 126) | (474, 114) |
| Dome silhouette beside the finial | y ≈ 134 | y ≈ 129 | y ≈ 134 |
| Near column center separation at floor | ≈ 637 px | ≈ 628 px | ≈ 636 px |

These are human readings of silhouettes and junctions. Glow, bevels, occlusion and distortion can move the apparent boundary by several pixels. The dome silhouette is the near tangent of a curved surface. The mathematical crown projects lower, partly hidden. Alignment here does not imply equivalent accuracy at other viewpoints.

### Reproducible measurement

Run from the repository root after installing the Python dependencies.

```sh
.venv/bin/python scripts/fit-camera.py --self-test
.venv/bin/python scripts/fit-camera.py --input research/dhyanalinga-fit-02.json
.venv/bin/python scripts/fit-camera.py --input research/dhyanalinga-fit-04.json --fixed
```

The JSON records preserve hand-read pixel correspondences and **model** points for each generation. No image is downloaded or processed by this script. The pinhole assumption includes square pixels, centered principal point and zero lens distortion. Reference pixel coordinates start in the upper left. The shaft control points approximate centers of the lower and upper junctions. They are not all visible on the exterior faces. Their true locations could differ by more than the pixel-reading uncertainty.

The optional free fit minimizes a robust soft-L1 residual with a 3 px scale over 12 points on the three nearest column pairs. On 02 this suggests an eye near (0.075, 1.686, 31.859) m, vertical field 50.11° and a slight upward pitch. Fit-point radial RMS is 10.5 px. Eight points excluded from that solver, comprising the rear pair, finial, crown, arch and hood, have radial RMS 25.2 px. This is one solution in an uncertain model. It is not the recorded camera used to make the screenshots.

For **04 night**, `--fixed` evaluates the actual recorded camera without optimizing the pose. The same 12-point set has radial RMS **13.5 px**, and the remaining eight have **13.9 px**. The far pair's base estimates are about 22 px too high in the model and the nearest right column neck is about 17 px low. These two groups are diagnostic only. Some features were adjusted using the photograph between versions. The fixed and optimized residuals are not like-for-like scores or independent test errors. The actual axial view is a useful candidate for refinement with a second calibrated camera.

The solver also accepts another manually prepared JSON file. Use `--example` for a synthetic record. Each landmark needs a stable ID, a 3D point in one local frame and a 2D image pixel. Include at least six non-coplanar fit points and at least one held-out point. Guess values in order are eye XYZ, clockwise bearing from local −Z, pitch up, roll clockwise and horizontal field of view, all angles in degrees. The optional fixed camera uses an eye, target and vertical field of view with zero roll. A returned target is one unit ahead of the eye. The synthetic test adds a deliberate 5 px error to the withheld point and verifies recovery of the independent pose and residual.

## Side view, materials and next comparison

[04 side](../renders/04-side.png) moves the camera 1.90 m toward local +X, retaining the target and lens, with light set to 15:00. The near right column base moves from projected x ≈ 785 to 630 px. The second moves from x ≈ 634 to 571 px, the hood moves from x ≈ 474 to 448 px and the finial stays near x ≈ 474 px. The image shows the expected leftward shift, clear reveal of the right-hand wall and clipping of the leftmost column at the frame edge. The arch now partly masks the sanctuary, a significant depth cue. This exercises parallax. No matching external photograph of this exact lateral displacement was found.

The right-hand panels look like abstract stone marks. The photograph shows more legible figural relief. Night columns and far recesses remain darker than the photo, the central pavement redder, and soffit strips brighter. The daylight shell has vertically stretched grain. It needs a more uniform plaster finish and a checked joint between dome and finial. Additional oblique photographs of the capitals, end bays and roof returns would help distinguish projection errors from geometry errors. A dated early photograph from the same aisle is still missing. The 1995 view is illustrative, with no archival match implied.

## Nandi

The independent mesh in [src/nandi.ts](../src/nandi.ts) uses swept sections for the reclining zebu and separate curved horns, ears, forelegs, tail, chain and turned bells. The 4 × 7 × 0.35 m stone plinth is an approximation. Height above the plinth is about 4.56 m, following the secondary 15 ft lead in **dh-tour-2026**. Four isolated Chromium views exposed a stepped hump and protruding tail. Smoothing the back profile and sinking the tail root improved the silhouette. No independent Nandi close-up or installation date was verified. Bell count, forehead bands, head angle, plinth and surface colors remain illustrative.

## Follow-up on the scale and threshold

The [historical replay](history.md) subsequently located a stronger written basis for a 76 ft chamber diameter, the separate 13 ft 9 in central form and three reliefs on either side. These improve the earlier span lead. The model remains a visual approximation. The 33 ft overall height and detailed profile still lack an engineering section. The approach uses six explicitly modeled scene studies. Their particular poses and repeated vegetation motifs are illustrative.

The early [threshold fit](threshold-fit.json) used hand-read pixel positions at 1920 × 1080. A free pose solution had 25.1 px fit RMS and 134.0 px on three withheld landmarks. The large arch residual reflects a wrong 3D point and a narrow return wall. The application retains its fitted vertical lens of 38.1631° and horizontal position while adjusting eye height to 1.52 m and target height to 0.61 m. This is a manually corrected camera. Do not transfer the solver residual to the delivered version. The later [aperture measurements](cycles.md) test actual triangle intersections with both poses held fixed. Reproduce with the following.

```sh
.venv/bin/python scripts/fit-camera.py --input research/threshold-fit.json
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
```

[Eleventh pass](../renders/11-axial.png) used a new occlusion and light-visibility atlas. The wall lights were too neutral, the sky too bright. [Twelfth pass](../renders/12-axial.png) shifted the colours but left bright bases under the columns. [Thirteenth pass](../renders/13-axial.png) limited floor lighting to upward normals and improved contact shadows. The [final approach](../renders/2026-12-14/axial.png), [same-light lateral view](../renders/2026-12-14/lateral.png) and [inner threshold](../renders/2026-12-14/threshold.png) show the widened aperture and finer joints. The light map traces cosine-weighted occlusion and visibility to estimated sources on the static surfaces. The browser adds procedural bounce and bloom. The offline renders use Cycles instead.
