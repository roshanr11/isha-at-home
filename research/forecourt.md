# Nandi court and the colonnade toward Dhyanalinga

The [elevated pond view](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/ashram-velliangiri.jpg) shows a row of pale rectangular piers behind Nandi, a thin dark roof edge, a raised stone frontage, horizontal rails and a broad tree slightly right of the bull. In the [lower view across the bridge](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha4.jpg), people give a rough scale for the piers and the shaded wall behind them.

The records `pond-court-photo` and `pond-bridge-photo` in [the source register](../data/geo-sources.json) identify both files and their hashes. Neither archive supplies a verified capture date, photographer or redistribution licence. The images are external visual references only. The construction date is unknown. The colonnade, tree and associated walk boundaries appear only in the present composite.

## Photographic comparison on 14 December 2026 IST

The view uses Nandi and the direction of the pond crossing to establish a rough axis. I varied the tilt, yaw and field of view to compare the left-hand eave and pier spacing. Those same features informed the geometry. These are fitting observations with unknown lens and crop, unsuitable for evaluating absolute position or scale.

Reproduce the pond view in the app at 1000 × 570 with `/?date=2026-12-14&v=10&mode=fly&hour=10&cam=158,10,-12,0.089,1.486,44`. Pose values are world X, Y, Z in metres, pitch and yaw in radians, then vertical field of view in degrees. The [initial view](../renders/forecourt/2026-12-14-pond-before.jpg), [first pass](../renders/forecourt/2026-12-14-pond-pass1.jpg) and [revision](../renders/forecourt/2026-12-14-pond-after.jpg) record the same camera. Pond geometry, paving and neighbouring plants also changed during this work.

| Feature | Approximate pixel location in the 1000 × 570 reference | Revised model |
| --- | --- | --- |
| Four consecutive clear piers on the left | x 292, 338, 384, 431 | Projected eave above the piers at x 292, 337, 382, 427 |
| Roof edge at the left | y 376 | y 376, down from y 372 in the first pass |
| Bottom of the steps | y 435–440 | y 433–434 |
| Trunk at ground level behind Nandi | x 554, y 438 | x 556, y 439 |

The outermost visible pier near x 246 has no corresponding bay. An extension along the present row would interrupt the modelled Devi approach. The apparent width of the central opening, the back wall and the northern bays are unresolved behind vegetation. The model exposes more of the temple behind the tree. The ridge profile, bridge, foreground palms and bull plinth still differ. A verified oblique with a common visible ground point on each wing would help separate the building width from the camera estimate.

The [first oblique](../renders/forecourt/2026-12-14-side-pass1.jpg) showed excessive plaster mottling and a path palm intersecting the platform. The [revised oblique](../renders/forecourt/2026-12-14-side-after.jpg) uses a quieter mineral finish and excludes that palm. Use the same URL with `cam=102,1.72,-7,0.055,1.135,60`. This view checks the model at eye level. It has no matched source camera.

## Geometry and walking checks

[The facade generator](../src/forecourt.ts) uses metres in Nandi's local frame, with positive Z toward the dome. The front row sits 26 m beyond Nandi. Five piers on each side start 6.75 m off axis at 5.45 m intervals. I lowered the model roof edge to 6.62 m and shortened the back wings to keep the existing planting clear of the rear wall. The mirrored bays, seven step rises, exact materials, dark wall panels, unlit fittings and tree dimensions are illustrative. The elevated platforms are exterior scenery only. A few upper twigs from the adjacent garden overlap the north eave and one pier near roof height.

The model has 5,450 triangles including the tree, with repeated geometry counted per instance. The architecture merges into one mesh. The tree shares bark and leaf materials with the garden. The tree at local (−3.03, 19.2) has a walk boundary of radius 0.87 m. Its ground position is an estimate from the photographed silhouette.

The integrated `node scripts/test-navigation.mjs` check passed 20,624 centreline samples on eight routes, across a suite covering 20 cameras and 15 timeline dates. Separate checks sampled `forecourtBlocked` at quarter and half widths to both sides of each route, adding 82,496 positions. All were clear. The 4 m wide central corridor between local Z 15 and 35 was clear of the new obstacles at 8,000 samples. The left platform and trunk block movement only in the present layer. These checks describe virtual navigation. Public access and exact walking routes remain unverified.
