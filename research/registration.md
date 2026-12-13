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
