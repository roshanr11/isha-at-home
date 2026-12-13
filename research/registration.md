# An optical check on the entrance hall

14 December 2026 IST. The original reference is the [night view of the approach](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg), recorded as dh-night-axial. It is 1,000 × 600. There is no usable lens record. The model and all attached frames are reconstructions.

The earlier [approach](../renders/realism/approach.png) reproduced the nearest column separation. Its central stone was partly lost behind the gate, the aisle widths and roof silhouette diverged progressively, and regular light and stone patterns made it read as a model. I started with the sightline. The ratio of the apparent height of the shafts to the separation between their centres increases towards the temple, from about 0.48 to 0.68. That is a clue to the plan. A single headline measurement of the closest pair would miss it.

I tested two interpretations of the same camera. Both have level floor, level necks, four evenly spaced pairs, straight beams and a centred pinhole lens with zero roll. One has parallel sides. The second permits one more parameter, the change in half-span with depth. I used a robust loss, finite priors and approximate hand-read junctions, the beam edges, dome tangent, finial and central objects. The last four junctions are omitted from both final optimizations. They were visible during earlier exploratory work. They are a within-image diagnostic, not independent validation. A change in the elevation of the aisle or differences in post height could also affect this measurement.

| Projection in pixels, radial RMS | Original as built | New fit, parallel | New fit, taper |
| --- | ---: | ---: | ---: |
| Twelve fitted shaft junctions | 10.71 | 7.26 | 2.72 |
| Four other junctions | 19.69 | 15.13 | 2.83 |
| Six anchor points including the finial | 23.57 | 8.48 | 6.00 |

The [complete fit](registration/gallery.json) gives errors before rounding. The implied half-span changes by 6.25 cm per metre, bringing the rows closer together near the doorway. This is an inferred layout. The tangent of the dome in the new camera lands about 4.9 px too high. The final pair of posts still intersects the old gate backing in the [first image after the change](../renders/registration/taper-pass.png). A good projected coordinate alone cannot establish visibility. At the same new lens, the [untouched previous geometry](../renders/registration/fitted-before.png) shows how much of the change is architectural. Compare the [lateral baseline](../renders/registration/lateral-before.png) and [first lateral change](../renders/registration/taper-lateral.png) from exactly 1.90 m to the right, with the lens unchanged.

The new camera and aisle have one [parameter record](../data/gallery-fit.json). Column bases, crossbeams, roof, kerb, floor probes and navigation read this profile. The [first aperture check](registration/gate-before.json) projects the exported triangles in the old and new approaches and the fixed threshold. In the fitted approach the opening top lands at y 299.40 against approximately 290. The near lens must keep the interior arch around y 43 and the width near 635 px. These two constraints guide the next cut of the entrance.

## Reproduce

```sh
.venv/bin/python scripts/fit-gallery.py > .cache/fit-gallery.json
diff -u research/registration/gallery.json .cache/fit-gallery.json
node scripts/cycles/export.mjs
node scripts/cycles/measure.mjs
OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/transport.py
.venv/bin/python scripts/bake.py
node scripts/check-lighting.mjs
node scripts/test-navigation.mjs
```

The original application can be re-run at revision a26948a. For that version, the two new approach poses use the following query strings. In the revised version use the default camera and its lateral neighbour with hour=20.

```
?v=0&hour=20&mode=fly&cam=56.5566472589,1.7125570000,-25.3855680740,0.0234851359,1.4128906114,44.8762170000
?v=0&hour=20&mode=fly&cam=56.7960963354,1.7125570000,-27.2704192988,0.0234891979,1.4699118023,44.8762170000
```

### Two openings and a fourth column pair

The analytic holdout in the fit did not detect an occlusion. In the first render the final pair landed inside the shoulder of the dome and the rectangular backing of the portal. For the built model the last station moves out to local z = 11.74 m, shortening that span by 1.12 m. This is an inference from clearance. Equal spacing is a fitting prior. The original 2.83 px score describes the fitted line before the clearance correction. The narrower uninterrupted fan and the splayed, nine-course stone passage are new geometry. Its end sections are circular segments through a crown and two spring points. The 1.763 m interior half-width at z = 10.015 m and 1.45 m outer half-width at z = 13.617 m are provisional.

The archived [front](../renders/registration/arch-front.png), [lateral](../renders/registration/arch-side.png) and [near](../renders/registration/arch-near.png) trials caught new errors. The exposed ends of the dome came through behind the side rows. The broad tiles picked up excessive indirect light. The arch cleared the black triangles seen overhead in the previous threshold render. The cap ribs, gap between the hood and arch, and pier lighting still needed work. In the 1000 × 600 approach the aperture apex moved from y = 299.4 to 290.18 for an approximate target of 290. From the 1344 × 756 threshold it was y = 43.47 against 43. Widths on the fixed scanlines were 105.30 and 632.27 px against about 100 and 635. These are model-space edge projections, independent of whether the viewer can distinguish an edge in shadow.

### Rear sightlines

A further [axial render](../renders/registration/closure-front.png) and [second view](../renders/registration/closure-side.png) include filled side returns in front of the dome, a narrower jamb and a less luminous clay soffit. The [near view](../renders/registration/closure-near.png) exposes discontinuities near the foreground spring and sparse joints on the paving. The outer opening is now 101.80 px wide and the top remains at 290.18. These checks explain why fitting only the outline, including a near-perfect aperture, is insufficient.

## Measuring the inner chamber

Use `OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-basin.py > data/chamber-fit.json` to project the section of the central stone, seven circumferential bands and cloth through three cameras. Local positive Z points toward the threshold. The high, side and reverse frames are prem-inner, sojourn-side and dh-reverse09 in data/dating-sources.json. Inspect the originals at their linked publishers. Only reconstructed images are distributed. Distinguish the undated arrangements from the dark reverse photograph with an EXIF date of 4 September 2009. A digital camera clock cannot establish the construction date or rule out subsequent changes.

The high camera looks down inside the shell and the second faces across the spout. The reverse position uses a weak focal-length prior from the camera metadata. Cropping and the actual optical center are unknown. The numerical comparison covers the visible bands and drape only. It uses hand-marked pixel heights on the front generator of a cylinder. A low residual here says little about the rest of the room. The initial side prediction for the near coping even leaves the frame. Preserve the initial captures under renders/registration with prefixes above-before, side-before and copper. The broad changes here are real coil sections with a projecting spout, a separate pool and raised rim, recessed bays and triangular reveals. A rear inset represents the observed dark throat of each vent. The measured count of 27 cells is from prem-2013. Individual widths, exact depths and materials are approximations.

In the application the core, basin and drape are shown from the September 2009 record. The gallery enters on the 2013 visitor record. A display boundary gives the date of evidence. It makes no claim about when construction began or how the chamber was arranged on every intervening day. Additional flowers and the undated large arrangement are separate.

## One section across three viewpoints

The intermediate high view reproduced the pool, yet its near corner missed by 275 horizontal pixels on the 735-pixel side photograph. The column alone allows a very different camera distance and focal length. The [joint solution](../scripts/fit-basin.py) now solves 18 camera parameters and nine shared section parameters with soft priors and a robust loss. It uses the same cap datum in all three poses and constrains the overhead camera to stay under the roof. The 24 mm caption is a weak prior on the reverse lens, on the assumption of an uncropped full frame. The 13 ft 9 in central stone does not establish the exact floor datum or burial depth.

| Raster | Old / joint four-corner radial RMS, px | Joint band and cloth vertical RMS, px |
| --- | ---: | ---: |
| prem-inner, 1000 × 600 | 1.65 / 1.39 | 2.40 |
| sojourn-side, 735 × 488 | 155.53 / 1.85 | 1.56 |
| dh-reverse09, 1920 × 1080 | 73.35 / 6.92 | 2.06 |

The [old pose set](../data/chamber-initial.json) is preserved from d984045. These are in-sample errors on hand-read coordinates. They show the impact of sharing a shape and revising two lenses. They cannot determine absolute dimensions to centimetres. In particular, the band fit on the high and reverse cameras is marginally worse. The reverse bowl is still roughly 30 px adrift in both directions. The [new pose set](../data/chamber-fit.json) supplies the central diameter of about 1.02 m, seven turns rising to about 1.71 m and a nearly square coping about 5.67 × 5.53 m. Garlands and loose petals follow the overhead reference. They are omitted or changed in different lighting studies. Stone cells and the dark vents are also visible in the 2009 frame, so the model shows their inferred shape with the basin. The documented count comes from the 2013 account.

### Separate oblique exposure

The fourth source is [dh-seated](https://github.com/Ajay-004/TOURISM/blob/6c99b633f6070001ffe0f53b75917a84e47acbc6/frontend/public/districts/Coimbature/dhyanalinga-temple.jpg). Its date, author and lens are unconfirmed. The photograph is linked only. Generate the [frozen check](../data/seated-check.json) with `OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/test-seated.py > data/seated-check.json`. The new pose is estimated on the shaft and spout. It does not re-fit the chamber. A known weakness is the dependence on a soft prior for camera radius. The left coping vertex projects at (236,315) versus (234,321). The springing course is around 3 px high. The bowl by the tray misses by about 8 px. The projected posts overlap on the right and fail by up to 174 px horizontally, a useful warning that the two-post reconstruction is inadequate. The nearest corner and central sill are partly hidden in the source and have low confidence. Keep this report as the initial check if the cord barrier is subsequently revised.

### Post-and-chain correction

The 2009 side profile at 1920 × 1080 shows four verticals near columns 87, 187, 258 and 339. The frontal and wide photographs overlap the pairs. Compare the actual oblique [first projection](../renders/registration/seated-first.png) and [corrected projection](../renders/registration/trace-seat.png). The fourth image identified the problem. Only the reverse, threshold and wide images enter [this second fit](../scripts/fit-barrier.py). This qualifies the independence of the second comparison.

`OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-barrier.py > data/barrier-fit.json` fits an approximately square 1.31 × 1.32 m span between posts and a shallow 0.78 m diameter vessel. RMS over single coordinates and apparent widths is 6.38 px for the reverse raster, 4.83 px for the 1344 × 756 threshold and 3.32 px for the 1000 × 600 wide image. The near and far rows at the left ends of the cables now project to x ≈ 758 and 627 versus roughly 746 and 624. Fasteners, link shape, exact cord connections and floor datum remain approximate. The fourth view is evidence of the visitors’ relationship to the space. Individual people have not been reconstructed.

### Rear silhouette, independent of the three-camera fit

A [480 × 480 photograph](https://github.com/rjrahul007/isha-landing-page/blob/ff00e9c4587f850708da1af2a602c516a476d6b6/images/powerfullySpaces.avif) shows no projecting lip on the visible side of the coils. The archive containing it dates to 29 May 2022 IST. Its actual date and the physical cause of the diffuse light are unknown. See [provenance and alternatives](approach-evidence.md). I held the chamber section and coping dimensions fixed. Only the centerline, top, width, cloth, upper and lower turns and base informed the new camera. A weak distance prior tests sensitivity to the crop. Reproduce with `OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-rear.py > data/rear-check.json`.

The [rear pose](../data/rear-check.json) is 9.88 m from the center at a height of 1.39 m above the scene datum. The vertical field is 42.57°. Measured from the two visible inner corners of the near waterline, the error is 4.28 and 2.99 pixels. At the far outer corners it grows to 16.23 and 10.99 pixels. The cloth misses by 5.93 px. With shorter and longer camera priors the fitted field ranges from about 40° to 46°. The holdout points do not justify changing the shared dimensions.

Compare [neutral lighting](../renders/registration/rear-first.png) with [daytime backlight](../renders/registration/rear-haze.png) at the same pose. The haze is an integral along each finite 3D sightline. It illustrates a plausible light distribution. No pixels from the photograph are used. The initial view reveals the ends of the gallery beams intruding into the inner brick shell. It also lacks the narrow strands silhouetted at both shoulders of the stone. This explains why checking only the historical front and the three calibration views can conceal errors.

The lamp and haze settings are independent of the viewpoint. They become available on their first verified archive dates, 8 July 2014 and 29 May 2022 respectively. The original special arrangement is optional at night. The broad backlight is optional in the daytime. The dated dark exposure of 4 September 2009 has its own selectable single-lamp setting. The archive establishes neither when the lighting first appeared nor when it was used again. The later garland and offering trays remain absent from earlier states.

### Splayed gallery and lighting

[Panel fit and alternative plans](gallery-reliefs.md) records the symmetric solution. The new [front](../renders/registration/taper-front.png), [laterally displaced eye](../renders/registration/taper-side.png) and [stone threshold](../renders/registration/taper-near.png) use the same gallery. The revised framing shows all six reliefs with warm clay extending behind each far frame. The stone threshold is pixel-identical to the preceding geometry. The corners of that view therefore provide no evidence for a particular side wall. The shadows on the approach still extend too far inward, daylight is too uniform at the right slit and the central stone remains overly bright relative to the gallery.

### Closing the roof joint and checking the corridor again

Looking out from the newly registered rear camera revealed protruding tiles and beam tails. The original end cut put part of the inner bearing 0.744 m through the inner shell. The revised end positions in [masonry.ts](../src/masonry.ts) taper the last course of roof tiles, shorten the bearings and preserve the exterior post axes. The [geometry test](../scripts/check-lighting.mjs) checks 5,971 vertices of the exported ceiling against the inside of the model shell at the corresponding height. The smallest clearance in that sample is 0.343 m. This is an internal consistency test of the mesh, not a measured bearing depth at the site.

Compare the [earlier rear study](../renders/registration/rear-haze.png) with the [new one](../renders/registration/ashlar-rear.png). The narrow hanging strands now read separately. The light behind the central stone still has too little falloff and does not fully reproduce the cooler grey of the water. No people have been added. The [high camera](../renders/registration/ashlar-high.png) shows the five courses of split stone wrapping into the cells. A separate pair of face coordinates keeps the mortar on the edges of each individual stone. The 27 spaces, lintels and small walk-in returns share the same bake. The [side camera](../renders/registration/ashlar-return.png) is still weak around the broad amber rays and the illumination of the small offering stand. See the [through view](../renders/registration/ashlar-through.png) for the remaining dark inside jamb, over-large paving slabs and excessive light at the portal's outer face.

[Camera registry](../data/photo-views.json) gives the original raster, source and evidence date for each in-app comparison. The viewer retains the calibrated rays even when a portrait screen needs more vertical angle to include the entire photograph. An external source link opens the reference at the publisher. An earlier copy of the lamp arrangement is shown separately. Chronology, lens, optical study and the chosen calendar day for the sun persist in the share URL. The study can be changed from other perspectives. The special settings obey the same evidence gates after free movement.

The [wide lamp render](../renders/registration/ashlar-wide.png) uses the 8 July 2014 archive state. It excludes the later loose offerings. The six bright sweeps agree in number and general placement, but the reference has a brighter red strand, a much softer reflection and more texture in each fan of light. The [2009 reverse study](../renders/registration/ashlar-low.png) shows the correct side of the spout. Relative to the ten-second camera exposure, it loses detail in the base and leaves too little of the band and cloth catching a glancing light. Both are studies of photographic conditions.
