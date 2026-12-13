# Adiyogi at 18:27 on 5 January 2024

The earlier [coated steel study](steel.md) measured a discrepancy between the pavilion in the dated photograph and a nominal 34 mm camera. This follow-up tests whether height, crop, optical center or the apparent width of the pavilion can explain it. The new viewpoint is a **composition match with an effective wider lens**. The actual camera location, lens calibration and dimensions of the pavilion remain uncertain.

[Photograph in the retreat listing](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/adiyoginew.jpg) · [Source record](../data/dating-sources.json) · [New render](../renders/sojourn/after-live-january.png) · [Earlier casting with the same lighting controls](../renders/sojourn/before-live-january.png)

## Photograph and confidence

The image is **sojourn-adiyogi** in the dating register. The 3200 × 2135 JPEG lists a Sony ILCE-9M2, 24–70 mm lens, 34 mm focal length and 34 mm full-frame equivalent. The recorded local exposure is 18:27:03 +05:30, 5 January 2024. The image accompanied a listing for the Coimbatore center. Its [SHA-256](steel.md#reference-register), provenance and rights are recorded in the earlier study. The photograph stays outside the project. No image pixels, textures projected from a photo, billboards or downloaded meshes are used.

I reviewed the embedded Camera Raw XMP for evidence of optical correction. The saved settings include `HasCrop=False`, `PerspectiveUpright=0`, `PerspectiveScale=100`, zero shifts, aspect, rotation, horizontal and vertical corrections, `LensProfileEnable=0` and `LensManualDistortionAmount=0`. The file also stores several candidate Upright transforms. The selected index is zero, the identity. A background mask, detail enhancement and denoising are recorded. Exposure is +2.18 EV, contrast +67, highlights −90, shadows +80, temperature 4200 K, vibrance +14 and saturation −10. This metadata argues against assuming a large crop in that Raw step. It cannot rule out other processing, resized output, montage or inconsistent metadata. The colors give visual guidance, with no recovered lamp powers or measured steel reflectance.

## Solving the perspective

I kept the earlier [hand readings](../renders/steel/registration.json), including the eave and finial, and fitted the [previous mesh](../renders/steel/after-control-points.json) at revision `a152562`. The [script](../scripts/measure-sojourn.py) uses unweighted least squares on 23 scalar image coordinates measured from the upper left. It assumes zero roll, a pinhole lens and no distortion. The chart below gives RMS error in native pixels. The front eave spans about **1193 px** in this photograph. The [numerical record](../renders/sojourn/registration.json) includes each constraint, optimized eye, aim, principal-point offsets and full projections.

| Pose hypothesis | Height in m | Vertical field | Projected eave in px | Bust RMS | Whole frame RMS |
|---|---:|---:|---:|---:|---:|
| Earlier axis, nominal lens | 1.65 | 38.88° | 800.57 | 19.64 | 62.07 |
| Nominal lens, fit bust alone | 0.45 | 38.88° | 777.76 | 15.82 | 68.48 |
| Nominal lens, include roof | 0.45 | 38.88° | 887.94 | 32.76 | 53.87 |
| Nominal lens, allow optical shift | 0.45 | 38.88° | 900.56 | 33.92 | 52.95 |
| Nominal lens, enlarge and move roof | 1.44 | 38.88° | 1192.56 | 18.71 | 16.71 |
| Free lens at conventional eye height | 1.65 | 52.66° | 1162.59 | 16.52 | 15.69 |
| **Selected centered projection** | **2.17** | **54.24°** | **1175.16** | **14.75** | **12.99** |
| Free lens and optical shift | 2.18 | 55.75° | 1192.67 | 8.30 | 7.19 |

Three nominal fits hit the 0.45 m lower bound for the eye. Allowing optical shift at the nominal lens reduces the overall error by less than one pixel. Allowing both lens and shift gives the lowest residual, but requires a 289 px vertical principal-point translation and −57 px horizontally. The metadata gives no basis for that translation. I kept the centered solution supported by the application camera. It corresponds to about 23.4 mm full-frame equivalent, slightly wider than the listed zoom's range. That discrepancy is significant and rules out a claim to have recovered the photographer's physical setup.

The nominal-lens geometry variant would enlarge the existing plan by 23.6% to a span of 11.84 m and move the pavilion 6 m toward the eye, hitting the search bound. I applied this variant to the earlier three frontal cameras without changing their poses or focal lengths.

| Earlier comparison | Observed span | Existing plan | Enlarged, moved plan |
|---|---:|---:|---:|
| kovai-front | 281 | 278.11 | 501.87 |
| ridge-holdout | 441 | 442.36 | 678.65 |
| kovai-walk | 162 | 157.56 | 233.52 |

I retained the working plan estimate of about 9.59 m across, centered 25 m south of the bust. The test demonstrates a contradiction among assumptions. It does not establish the true dimensions, or whether the pavilion changed between undated photographs.

## Reconstruction changes and visual checks

The first daylight geometry check still showed broad ridges above the eyes, a strongly downturned mouth, conspicuous cylindrical hoops and a weak shoulder break. I softened the brow, narrowed the raised seam on each lid and reshaped the nasal openings, upper lip corners and lower lip. Smaller rings meet the extended earlobes. I drew the hair back at the temples, adjusted the crest and extended the crown's asymmetric sweep. The neck now has a stronger central ridge and the deltoids separate from the chest. The silhouette and both crescent horns were checked from three angles. A further adjustment lowered the hood and changed the depth of the crescent tips after the first revision slightly worsened the fit from the west.

The first twilight test kept the earrings bright amber and the steel matte except for isolated highlights. The revised treatment uses distinct estimated blue flood positions on each side, grazing light across the chest, a separate neck wash and cool reflection on the hoops. The equipment itself is unresolved. The shader uses surface normals, the eye, inverse-distance attenuation, angular falloff and the casting's directional occlusion. At ordinary daylight intensities the twilight terms stay off. The January image shows a green-blue cast over the cap and warm light concentrated on the relief screen, with less spill on the side columns. The bright foreground bowl in the first pass was reduced. The front fascia has spaced gilt marks interpreted as paired strokes. Their symbols remain unresolved.

The paired images below use the same current atmosphere and application lens. The earlier run reads only the former casting and local material code from Git. Isolated frames omit the surrounding landscape to expose geometry and light.

| Check | Earlier | Revised |
|---|---|---|
| January, complete frame | [Earlier](../renders/sojourn/before-live-january.png) | [Revised](../renders/sojourn/after-live-january.png) |
| January, isolated | [Earlier](../renders/sojourn/before-isolated-local.png) | [Revised](../renders/sojourn/after-isolated-local.png) |
| Face detail, tighter lens | [Earlier](../renders/sojourn/before-isolated-face.png) | [Revised](../renders/sojourn/after-isolated-face.png) |
| Shrine from the approach | [Earlier](../renders/sojourn/before-isolated-close.png) | [Revised](../renders/sojourn/after-isolated-close.png) |
| Original front, 10 am | [Earlier](../renders/sojourn/before-isolated-front.png) | [Revised](../renders/sojourn/after-isolated-front.png) |
| East, low sun | [Earlier](../renders/sojourn/before-isolated-dawn.png) | [Revised](../renders/sojourn/after-isolated-dawn.png) |
| West, afternoon | [Earlier](../renders/sojourn/before-isolated-west.png) | [Revised](../renders/sojourn/after-isolated-west.png) |
| December, 7 pm | [Earlier](../renders/sojourn/before-isolated-late.png) | [Revised](../renders/sojourn/after-isolated-late.png) |

All landmark comparisons below hold cameras fixed between the two mesh versions. The side poses come from the rounded values published in the earlier study, which can change the last hundredth of a pixel. The photographs informed the model, so the readings describe agreement on known images. The wider eastern image is a second crop of the same exposure.

| Native image | Bust before | Bust revised | Full frame before | Full frame revised |
|---|---:|---:|---:|---:|
| January, 3200 × 2135 | 14.75 | 11.90 | 12.99 | 10.61 |
| East, 900 × 600 | 6.12 | 5.79 | 7.03 | 6.79 |
| Wider east, 1000 × 600 | 6.63 | 6.31 | 7.98 | 7.76 |
| West, 2048 × 1536 | 23.77 | 22.83 | 33.78 | 33.25 |

The January finial now projects to (1608.7, 1694.4), within 3 px of the reading (1608, 1692). The outer lips differ by about 8–10 px horizontally. The west finial still differs by about 115 px, inherited from the earlier placement estimate. Both findings should remain visible when assessing the fit.

## Reproduction and checks

The application view is [January twilight](../src/views.ts) at `?v=28&solarDate=2024-01-05&hour=18.45&date=2024-01-05`. The fitted eye in local meters is (0.4127, 2.1678, 46.0506), looking at (−0.6752, 19.3822, 0), vertical field of view 54.2407°. Local axes point east, up and south. A second route bypasses the preset by setting the six camera values directly, `?v=6&date=2024-01-05&hour=18.45&solarDate=2024-01-05&cam=585.9127,2.1678,645.5506,.357639778,.023619620,54.2407`. A 1600 × 1068 viewport closely matches the photograph's aspect ratio. The calculated solar altitude is about −3.92°.

The [runner](../scripts/study-sojourn.mjs) checks the live view against the frozen eye, aim, hour and lens and checks that the shrine is visible. The `--before` option requires commit `a152562` in Git history. The commands below write to a temporary directory. The last command uses Python with NumPy and SciPy. It reads [the earlier reference measurements](../renders/steel/registration.json) and [model vertices](../renders/sojourn/control-points.json), so no source photograph is needed.

```sh
export OUT=.cache/sojourn-check
node scripts/study-sojourn.mjs local face close front dawn west late
node scripts/study-sojourn.mjs --before local face close front dawn west late
node scripts/study-sojourn.mjs --world january
node scripts/study-sojourn.mjs --world --before january
node scripts/test-adiyogi.mjs "$OUT/geometry" --registration
cmp "$OUT/geometry/control-points.json" renders/sojourn/control-points.json
python3 scripts/measure-sojourn.py "$OUT/geometry/control-points.json" > "$OUT/registration.json"
```

This treatment represents a plausible twilight illumination state. The [steel](../src/steel.ts) and [plaza](../src/adiyogi.ts) materials respond to the application lamp control and the source direction from the [sky](../src/sky.ts). As the source switches from the setting sun to a night surrogate, the stronger blue wash transitions out across a directional height component of 0.106 to 0.186. Low morning sun can also produce this wash when the lights are on. Lamp schedules for other dates and the actual switching sequence are unknown.

The live January route passed the browser camera, hour and shrine visibility assertions. SwiftShader reported 690,312 submitted triangles over 42 draw calls with the woodland margin, DEM and Adiyogi active. The application currently changes the lamp control at 06:00 and 18:00 IST. As a result the twilight wash can switch on abruptly at 18:00 even though its fade to night uses a continuous solar threshold.
