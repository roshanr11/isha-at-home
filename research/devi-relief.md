# Linga Bhairavi framed form · unlocated study

14 December 2026 IST. This separate object study is **synthetic, undated and excluded from the campus model**. The registered photographs show the central relief at close range. They do not establish its dimensions in metres, orientation, outward view, location inside a building or route from the approach. The [campus forehall](devicourt.md) retains its closed screen. This study creates no published room, historical transition or navigable doorway.

![Original synthetic frontal study, with paper coordinates defined by the backing panel](../renders/devicourt/relief-front.jpg)

## Evidence

| Record | View and usable evidence | Limits |
| --- | --- | --- |
| [prem-devi](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-linga-bhairavi-temple.jpg) | 1000 × 600, frontal. Dark form, rectangular frame with carved field, diagonal bands, nose ring, small lamps at left, fabric hanging from the right and a low barrier. | The blog credits photographs from the internet. Its publication date cannot establish when this image was taken. The photographer is unidentified. |
| [devi-sanctum](https://github.com/KrishJ4856/omarchy-linga-bhairavi-theme/blob/43fffca091602b2c1ccb3db348becdc1acc8ac23/backgrounds/2-devi-black-form.jpg) | 1920 × 1080, reviewed at 1050 × 591. Similar frontal view with broad white and red floral sections, bright wrist ornaments, two raised lamp stands and a different flower arrangement at the base. | The [credits](https://github.com/KrishJ4856/omarchy-linga-bhairavi-theme/blob/43fffca091602b2c1ccb3db348becdc1acc8ac23/ASSETS-LICENSE.md) cite a Coimbatore article. The original page and capture date remain unverified. |
| [relief-sangha](https://github.com/neelmani07/isha-sangha-frontend/blob/9cc7fcf8873684dfcb521746341effcec2a7bdf8/public/images/ashram/devi-linga-bhairavi.webp) | 1728 × 1152, reviewed at 1080 × 720. Oblique view of an apparently similar form with a pale yellow face. Useful for testing projection in depth and the widening space between the two visible wall sections. | Site and correspondence are unverified. The right lower corner is occluded. Its input represents a continuation of the visible frame edge. |
| [relief-red](https://github.com/KrishJ4856/omarchy-linga-bhairavi-theme/blob/43fffca091602b2c1ccb3db348becdc1acc8ac23/backgrounds/1-devi-sanctum.jpg) | 3840 × 2160, reviewed at 1080 × 608. Dim exposure with red surface. Five discernible features used for a final check after the object controls were frozen. | The cited source is Isha’s About Devi page. Capture site, lens, date and degree of grading are unverified. The dark lower edge is too faint to use as a camera control. |

The first two records are in [dating-sources.json](../data/dating-sources.json) and [devi-sources.json](../data/devi-sources.json). The additional visual leads, image hashes, limitations and numerical observations are in [devi-relief.json](devi-relief.json). All photographs are external, rights reserved or unconfirmed. The study contains independently generated forms, project-generated surface textures, original lighting and rendered comparisons. No photographic textures, embedded reference images or third-party geometry are used.

## Registration in drawing coordinates

The lower centre of the dark frame is the origin. Left and right edges are at x = −1 and +1, the upper edge at y = 2.97 and the backing plane at z = 0. Positive z points out of the frame. One unit means half of the assumed panel width. For the frontal images a centred pinhole camera faces the panel directly. The distance was fixed to eight units because the corners of a frontal rectangle alone cannot separate focal length, crop and camera distance. The [fit](../scripts/fit-devi-relief.py) solves for lateral and vertical shifts and focal pixels. The oblique solution adds pitch, yaw, roll and distance, with a weak prior of five drawing units at 1.4 px/unit. It uses the frame, edges of the patterned upper strip and square emblem. The loss is soft-L1 at a 6 px scale.

The principal checks are the left and right pupils, centre of the ring, apex, centre of the high eye and red mark below it. The red mark is too uncertain in the fourth photograph. Feature coordinates use a single 3D hypothesis. The planar comparison sets their depth to zero without changing the camera or their x and y coordinates. Values below are mean Euclidean distances in the listed review sizes.

| Frame | Eye in drawing units | Vertical field | Frame control mean | Features on plane | Features in 3D | Largest 3D error |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [prem-devi](../renders/devicourt/relief-front.jpg) | (0.0625, 1.3725, 8) | 26.38° | 0.72 px | 4.12 px | 2.07 px | 4.47 px |
| [devi-sanctum](../renders/devicourt/relief-second.jpg) | (−0.0052, 1.5033, 8) | 21.87° | 0.20 px | 8.42 px | 5.09 px | 6.81 px |
| [relief-sangha](../renders/devicourt/relief-angle.jpg) | (1.9834, 1.5124, 4.2468) | 50.81° | 5.25 px | 24.77 px | 3.12 px | 4.94 px |
| [relief-red geometry check](../renders/devicourt/relief-check.jpg) | (0.0260, 1.5533, 8) | 22.39° | 0.00 px¹ | 12.36 px | 8.54 px | 13.67 px |

¹ The fourth registration uses only the two endpoints of the upper edge. Their shared height and separation determine scale and translation exactly under the assumed frontal pose. The two-point fit has no spare constraint. This fourth render intentionally preserves the dark finish and lighting of the first study so it can test the same shape. The red photograph was withheld from numerical feature tuning. It shares a frontal direction and may share image processing with other views. The largest error is vertical displacement of the ring. The first three images informed the form and cannot serve as independent tests. No value measures historical, geographic or absolute dimensional accuracy.

## What changed during inspection

- The [first shape](../renders/devicourt/relief-draft.jpg) aligned the eye and ring positions but exposed long lamp supports and a drape that curved back up too soon. The [first material study](../renders/devicourt/relief-first.jpg) introduced clustered blossoms, incised backing and local light around the lamps.
- Despite low numerical error, the [first oblique render](../renders/devicourt/relief-obstructed.jpg) saw only a wall. Parallel side strips blocked the camera. Shortening them and increasing their half-separation by approximately 0.337 drawing units per unit of depth permitted the [side trial](../renders/devicourt/relief-side-trial.jpg). This local slope is one possible interpretation of perspective. It does not establish the building plan. The script now tests first visible mesh intersections on the control rays. The deepest obstruction toward a control in the final sequence was 0.038 units at the raised high eye. The centre of the open ring instead met the underlying face up to 0.057 units beyond its centre plane.
- The [revised oblique](../renders/devicourt/relief-angle.jpg) joins both colours at one seam to remove an overlap in the upper drape. It adds the observed light drape edge, small ornamental leaves on the visible stand faces, flowers near the foot and a darker contact under the serving ledge. The central object uses continuously varying cross sections. Eye outlines and diagonal bands follow its depth. Five lateral projections per side, oval base, textile curvature, lamp cups and local carved strokes are original approximations. Warm light is estimated with a generated reflection environment, direct and local lights, and falloff at individual wicks.
- Surface colour, floral arrangement, bracelets and lamp stands vary between references. These visual alternatives have no dates. Precise carvings, projected depth, points of attachment and the obscured lower edge remain unresolved. Differences from the images include the overly regular wall lamps, the simple polished sides of the stands, the lighter floor and missed floral or small fittings near the bottom of the oblique view. The study only includes cropped portions of visible adjoining surfaces. No enclosing architecture is established.

## Reproduce

From the project root, after the documented Node and Python setup, run the following.

```sh
.venv/bin/python scripts/fit-devi-relief.py
node scripts/devicourt-relief.mjs
node_modules/.bin/tsc --ignoreConfig --noEmit --module esnext --target es2022 --strict --moduleResolution bundler --resolveJsonModule --skipLibCheck scripts/studies/devi-relief.ts
```

The [local mesh generator](../scripts/studies/devi-relief.ts) is loaded only by the [dedicated capture script](../scripts/devicourt-relief.mjs). Poses and current JPEGs are written to `.cache/devicourt/relief/`. The review directory retains earlier trials under distinct names. Repeating the frontal frame after changing the camera and decoration yielded an identical JPEG with SHA-256 prefix `35fba7d0b712` in the review environment. Filesystem output from the scripts remains local. No network fetches of source images are required.

The most useful next evidence would be a documented oblique photograph with a visible scale and adjoining wall corners, plus a matching public plan showing the object's orientation. Those could test camera distance and the proposed local relief depth before any attempt to locate it in the larger project.
