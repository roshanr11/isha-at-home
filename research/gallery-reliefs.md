# Dhyanalinga gallery reliefs

## What is visible

The 1000 × 600 night photograph [dh-night-axial](https://github.com/Siddhiamup/IshaFoundation/blob/41f34a0169b8fdea427037a64b4f35780424992d/Images/imgi_75_1631021612-mysticvelliangiri00000000xxx1880-ee2.jpg) shows three lit panels along each side of the approach. The middle two disappear mostly behind the nearest posts. At the far end each framed panel is visible across about 35 to 36 px before the dark openings. The [near photograph](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-239.jpeg) looks into the chamber from between the walls. It constrains the arch opening but cannot establish the gallery width. See [the register](../data/dhyanalinga-sources.json) for rights, provenance and unknown capture dates. The fit uses hand readings. Neither image is packaged.

[The fit](../scripts/fit-reliefs.py) freezes the [registered camera, roof and post lines](registration.md). Near to far, these are the image x coordinates I could read along the top of each frame. The full inputs include the upper and lower corners' vertical positions and three visible support feet. Unseen corners are omitted.

| Panel | Observed near, far | Before | Revised |
| --- | --- | --- | --- |
| Left 1 | —, 64 | −82, 23 | −77, 54 |
| Left 2 | —, 186 | 78, 134 | 109, 180 |
| Left 3 | 218, 254 | 168, 203 | 209, 254 |
| Right 1 | 995, 885 | 1000, 906 | 995, 877 |
| Right 2 | 830, — | 855, 803 | 826, 761 |
| Right 3 | 734, 699 | 772, 740 | 733, 691 |

## Testing the plan

At revision `f521bc0`, the model placed the frames on straight walls 8.68 m from the axis. The error was 27.64 px RMS per observed coordinate across 21 points. With a freely extended wall and equal frames a 5.37 px fit appears possible. However, the rear panel centre then moves to z 7.94 m, reaching a radius of 10.34 m inside the model's 11.62 m dome. Turning both panels square to the approach at z 10.775 m projects the original 2.53 m width to 83 and 80 px. It would take a panel only 1.10 m wide to match the two observed widths in that configuration.

The selected trial lets each outer wall turn inward 7.35° at a roof tile joint near z 23.08 m. One slope and three centre stations describe both walls. Common width, height and elevation limit the number of free dimensions. A robust least-squares fit includes soft scale priors and clearance penalties for the dome, the rear return and adjacent panels. The [profile](../data/gallery-fit.json) rounds these estimates to centres at z 20.73, 16.31 and 12.05 m, a 2.77 m span along z, 1.92 m height and 1.824 m centre elevation before deformation. It scores 5.70 px on the same coordinates. The furthest edge stops at z 10.665 m, about 90 mm before the clay return. The closest carved vertex is 12.70 m from the axis in plan. A 0.20 m outward shift of the isolated left pedestal brings the base closer to the observed x 59 and reveals part of the nearest panel.

This is one feasible reconstruction under symmetry and scale assumptions. The photograph alone cannot separate wall taper, lens distortion, panel size or a difference in station between sides. The new rear frames still project wider than the photograph. The two rear support feet project about 9 to 11 px too low. Apparent lighting boundaries make readings of the edges uncertain. A measured plan, an end-on view of a panel or a second calibrated oblique view could supersede the fit. No dates, iconography or identities follow from this study.

## Visibility and physical checks

Projecting corners misses occlusions. Rays from the known lens through pixel centres in the y 228–387 band count first hits on the actual carved meshes in the browser export. The first tapered trial still cut off the inner edges of the rear panels. The old full-width backing plane at z 11.55 crossed both slabs. The revised transom stops beside the dark opening and turns back to meet the rear wall. The bearing beam, pavement, skirting, roof bed and wall split at the bend. Navigation follows the same narrowing. The two light bakes trace the adjusted wall positions and inward normals. Shader tests recover the wall coordinate for material identification and retain physical floor coordinates.

| Visible carved pixels at 1000 × 600 | Left 3 | Right 3 |
| --- | ---: | ---: |
| Original axial | 960 | 227 |
| First tapered trial | 1,814 | 1,669 |
| Revised axial | 2,666 | 2,437 |
| Revised view 1.9 m to camera right, re-aimed | 2,050 | 2,051 |

All six carved faces have visible samples in the axial view. The lateral preset crops the nearest left panel entirely. This second view checks parallax and occlusion. No reference photograph was available from it. The near arch in the 1344 × 756 threshold check spans x 361.54 to 993.61 at y 378, with its apex at y 43.47. The registered axial aperture remains 101.80 px wide with apex y 290.18.

## Reproduction

Use the repository's Python environment and browser setup. Rebuild all light maps together after merging the geometry. The optional baseline flag on the fit script disables the new visibility thresholds for an older export.

```sh
.venv/bin/python scripts/fit-reliefs.py
sh scripts/rebuild-gallery.sh
.venv/bin/python scripts/fit-reliefs.py --mesh .cache/cycles/sanctuary.json
node scripts/test-navigation.mjs
```
