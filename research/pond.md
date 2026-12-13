# Lotus ponds and crossing

[Elevated study](../renders/pond/court-after.jpg) · [Low study](../renders/pond/low-after.jpg) · [View from the bridge](../renders/pond/leaf-after.jpg)

## Evidence and what it can support

The [elevated photograph](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/ashram-velliangiri.jpg) shows a pale split crossing, broken mats of floating leaves, low continuous planting and two nearer framing palms. The [low photograph](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha4.jpg) shows the arch in profile with a fine dark rail, violet and pale flowers and more open water near the far bank. The banner has a broad fade on its left and a large foreground figure without a mapped position. It has been left out. The [source register](../data/geo-sources.json) has the URLs, archive dates and digests under `pond-court-photo` and `pond-bridge-photo`. The capture dates are unknown. Both are external references. No pixels from the photographs are used in the model.

A [visitor account dated September 2013](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/english/blog/_posts/2013/2013-09-04-my-experience-with-dhyanalinga.md) describes a small artificial pond with lilies and fish en route to Dhyanalinga. The text cannot establish the shape, position, bridge, planting extent or the number of basins at that date. The [Nandi photograph](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-nandi.jpg) has a 2012 camera timestamp and shows a palm grove and planting beyond Nandi. See [the dating register](../data/dating-sources.json) for the limits of both dates. The present crossing, banks, water and planted margins remain together in the snapshot layer. Earlier frames omit unresolved geometry without claiming that the site was dry.

The two plan boundaries are from [OpenStreetMap](https://www.openstreetmap.org/copyright) ways [640475162](https://www.openstreetmap.org/way/640475162) and [640475164](https://www.openstreetmap.org/way/640475164), © OpenStreetMap contributors, ODbL. See the [sample](../data/osm-sample.json) and [provenance](geo.md). Together they enclose roughly 2,228 m². The 22 m span, 1.36 m crown rise over the 7 cm deck and nominal 0.72 m central gap remain estimates. Neither the connection between the water bodies nor public access across the bridge is resolved. The dark ground below the open slot represents shade.

## Camera comparison

The [camera script](../scripts/study-pond.mjs) uses the production renderer with fixed light and no controls. These are approximate pinhole fits. Both photographs informed the modelling. They offer no independent location test. Pose fields are world east, height, south, pitch and yaw in radians, then vertical field of view in degrees.

| Source crop | Pose | What matched | Residual evidence |
| --- | --- | --- | --- |
| Elevated, 1000 × 570 | `179,9.5,-4,0.087,1.418,39` | Nandi around x530 against x528, left eave y377 against y376, tall foreground palm around x760 against x770 | Far deck corners project to x498 and x559 against about x503 and x590. The near ends fall below the frame. The source could show a shorter or broader crossing. |
| Low, 1600 × 500 | `166,1.49464,-23.87687,0.18209,2.08702,35.23668` | Crest near y397 against y395 and top rail near y372. Left pier at about x1168. | Far foot about x1082 against x1110. The large foreground figure masks much of the approach. Grove density, Nandi silhouette and ridge still differ. |

Intersecting a few camera rays with the water plane provided approximate zones for the floating foliage. For example, the low image near (1400, 488) intersects the local water plane at approximately (14.5, 13.7) m and the elevated image near (430, 536) at (−5.9, 1.5) m. These are composition guides in a guessed camera frame. The procedural clusters vary in radius and gaps, while a spacing test keeps leaves from stacking or straying outside the mapped rings.

The mean encoded RGB over a small left deck patch in the reference (columns 504–534, rows 510–539) was about (198, 191, 185). The comparable model sample (508–528, 515–539) moved from about (195, 179, 153) to (193, 190, 178). This ruled out the strong yellow cast of the first pass. Exposure, compression, crop and light are uncontrolled, so the numbers do not identify a stone or predict a finish.

## Rendering decisions

* [Three.js Water](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/objects/Water.js#L139-L204) and [Water2](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/objects/Water2.js#L352-L375) use multiple normal scales, view-dependent reflectance and projected surface sampling. Here a seeded periodic slope field and a smaller rotated sample perturb the reflection in camera space. Short ripples fade beside leaves and banks. Both polygons share one planar camera and a 512 × 288 target. The open-water tint responds to sky, directional light and shadows without an extra underwater camera. The irregular surface is frozen for comparisons.
* [Filament’s water example and dielectric table](https://github.com/google/filament/blob/e0f90eb519105fa148c750c0f771fce2404043ed/docs/Filament.md.html#L669-L686), [Crest’s reflection function](https://github.com/crest-ocean/crest/blob/03cad6837584918bfcc9c8cb54b8888b987178cc/crest/Assets/Crest/Crest/Shaders/OceanReflection.hlsl#L33-L40) and [Evan Wallace’s water renderer](https://github.com/evanw/webgl-water/blob/73eda8be832b649367b25ea5690c1f0181bb56ad/renderer.js#L10-L12) informed the approximation. Schlick’s term uses 0.02037 reflectance normal to an air–water interface, rising toward grazing angles. An RG mask stores distance to the shoreline and leaf contact. Warmer scattering near the edge is illustrative. No measured depth, turbidity or water-quality information is available.
* [Three.js Reflector](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/objects/Reflector.js#L223-L256) hides itself while rendering the mirrored scene. With the reflector directly on a [level of detail switch](https://github.com/mrdoob/three.js/blob/r187/src/objects/LOD.js#L250-L292), the nested camera update set it visible again. The earlier camera run reported a framebuffer feedback warning, WebGL error 1282 and two callbacks. A group now isolates visibility. The reflection fades from 47 to 63 m. At 69 m the renderer can stop updating it altogether, with hysteresis when approaching again.
* The planting study draws on [al-ro’s instanced plant geometry](https://github.com/al-ro/al-ro.github.io/blob/8ccd05f02a8555acc2ec82cb9c85c807093935b3/projects/grass/grass.js#L350-L405) and [SimonDev’s root shading](https://github.com/SimonDevYouTube/Quick_Grass/blob/6b56164272f213e353a4045d1439d071d5a968cd/public/shaders/grass-lighting-model-fsh.glsl#L84-L103). The pond uses a joined low hedge, darkened roots and instanced sprays with original seeded leaf textures. Individual cupped pads, veins, stems and overlapping petals replace flat disks and round pink blossoms. The flower hues and clumps are observations. Species, individual position, counts and seasonal state remain unknown.
* [Water shader](../src/pond-water.ts), [plant geometry](../src/pond-plants.ts), [bridge and bank](../src/campus.ts). The bank stain follows water level. Wear and seams follow the deck curve. No external project assets or shader files are redistributed.

## Replay and visual checks

The original captures use revision `a26948a`. I also ran the revised pond sources against a separate archive of that revision so changes to sky, terrain, tanks and other structures would not affect this comparison. When replaying on a later production tree expect the surroundings to differ. Start Vite on loopback and use a single Chromium instance.

```sh
npm run dev -- --host 127.0.0.1 --port 5341
# From a second terminal, with Chromium available
node scripts/study-pond.mjs review
# A smaller run checks the split against both individual frames
node scripts/study-pond.mjs review bank,earlier,split
```

Use `POND_APP` to supply another local development URL. The script reads the current snapshot date and preceding day from the local version register. The pass label `before` is reserved for the original revision with the known feedback error.

| View | Before | Revised | Check |
| --- | --- | --- | --- |
| Elevated | [Original](../renders/pond/court-before.jpg) | [Revised](../renders/pond/court-after.jpg) | The [first planted pass](../renders/pond/court-leaves.jpg) still put the prominent palms along the far edge. The revision frames the nearer two trunks. |
| Low | [Original](../renders/pond/low-before.jpg) | [Revised](../renders/pond/low-after.jpg) | Greater density at right. A continuous shaded reveal grounds the arch. |
| Bank | [Original](../renders/pond/bank-before.jpg) | [Revised](../renders/pond/bank-after.jpg) | The [first connected hedge](../renders/pond/bank-hedge.jpg) looked smooth like felt. Added individual leaf sprays and reduced the raised core. |
| Crosswalk | [Original](../renders/pond/crossing-before.jpg) | [Revised](../renders/pond/crossing-after.jpg) | The darkened slot no longer exposes bright lawn under the planks. |
| At the rail | [Original](../renders/pond/leaf-before.jpg) | [Revised](../renders/pond/leaf-after.jpg) | The [water-only pass](../renders/pond/leaf-water.jpg) isolated the change in light and ripple behaviour before the geometry changed. |
| High flight | [Original](../renders/pond/plan-before.jpg) | [Revised](../renders/pond/plan-after.jpg) | Mapped silhouette and distant shading. |
| Overcast | [Original](../renders/pond/wet-before.jpg) | [Revised](../renders/pond/wet-after.jpg) | Reduced sun contribution. |
| Night | [Original](../renders/pond/night-before.jpg) | [Revised](../renders/pond/night-after.jpg) | Removes the fixed green glow in open water. |
| Previous day | [Original](../renders/pond/earlier-before.jpg) | [Revised](../renders/pond/earlier-after.jpg) | The complete pond group, including its mirrored camera, stays off. |
| Wipe | [Original](../renders/pond/split-before.jpg) | [Revised](../renders/pond/split-after.jpg) | Previous day on the left. The script samples uncompressed pixels against the separate frames. |

The ten controlled renders completed with zero WebGL errors. The nearby views registered one reflector callback, the plan and previous day zero. The visible pond group used 22 meshes and 113,354 triangles including instances, compared with 18 meshes and 110,616 triangles previously. The previous-day JPEGs matched byte for byte before and after. On the 950 × 590 bank comparison, every fourth column of the uncompressed wipe was sampled outside a four-pixel seam margin. The largest RGB difference against the corresponding single-date render was zero.

I repeated the bank comparison after the separate tank dates and new terrain were integrated. The [earlier frame](../renders/pond/earlier-live.jpg), [snapshot](../renders/pond/bank-live.jpg) and [wipe](../renders/pond/split-live.jpg) again produced a maximum channel difference of zero in the sampled areas. The prior date represents an evidence gap at the pond. The [two tank studies](tanks.md) are already present at that date.
