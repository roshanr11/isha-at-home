# Adiyogi in daylight and at dusk

Reviewed 14 December 2026 IST. The original geometric study and the earlier pavilion triangulation are in [the Adiyogi record](adiyogi.md). This pass uses the sculpture at revision `a26948a` as its baseline. The 112-foot height is documented. Surface finish, face depth, individual locks and the placement of lights remain estimates.

## Three discrepancies and their corrections

1. **Under direct light the early steel looked like matte blue stone.** The sunlit [walking view](../data/adiyogi-sources.json) shows bright, concentrated reflections across one cheek, neck and shoulder. The new shader uses the actual position of the sun, the eye direction, measured hills and varying surface roughness. I inspected the result under opposing solar angles. The first version crushed the lower lip and the nose into a dark patch. A broader reflected field and less aggressive occlusion bring those planes back into view.
2. **The brow, ears and hair had conspicuous seams.** In the west oblique the ear recedes behind a raised rim. The lobes overlap the hoops, the locks form a continuous mass and the chain follows the chest. I changed the sampled contours at the cheek, nostril sill, eyelids, lip edges and lower jaw. Each ear is a single recessed surface. The hoops have narrow bands on their lower arcs. The necklace samples the same chest equation as the torso. The neck expands lower down into the collar and the arm roots catch separate highlights. I replaced the tubes descending from the temples with continuous sculpted surfaces after an intermediate render showed sharp intersections on the shoulder. A later close view exposed the open end of the cobra stem, which now extends into the shoulder.
3. **The shrine backing had five generic round panels.** The dated retreat photograph shows seven figures. The revised screen has seven shallow modeled reliefs, a raised central crest and a foreground offering bowl with a stepped base. Its small overhead lights and warm reflections are local to this shrine. The figures are interpretations. Their precise identity, gestures and surface decoration are unresolved.

## Visual comparison

The paired study runs with the same current sky, light, field, lens and exposure. The before run substitutes only the prior sculpture and forecourt source. This controls for separate work on the terrain and atmosphere. The flat field in the isolated studies is a diagnostic background. The full landscape is visible in the application checks below.

| Position and light | Before | Revised |
|---|---|---|
| South, 10 am | [Morning](../renders/steel/before-front.png) | [Morning](../renders/steel/after-front.png) |
| Same eye, 4 pm | [Afternoon](../renders/steel/before-afternoon.png) | [Afternoon](../renders/steel/after-afternoon.png) |
| March sun, walking approach | [Walk](../renders/steel/before-equinox.png) | [Walk](../renders/steel/after-equinox.png) |
| East of axis, low sun | [East](../renders/steel/before-east.png) | [East](../renders/steel/after-east.png) |
| West of axis, afternoon | [West](../renders/steel/before-west.png) | [West](../renders/steel/after-west.png) |
| Across the plaza | [Oblique](../renders/steel/before-quarter.png) | [Oblique](../renders/steel/after-quarter.png) |
| Retreat photograph, nominal lens | [Dusk](../renders/steel/before-sojourn.png) | [Dusk](../renders/steel/after-sojourn.png) |
| Shrine in daylight | [Court](../renders/steel/before-court.png) | [Court](../renders/steel/after-court.png) |
| Same shrine, lamps on | [Lamps](../renders/steel/before-lamps.png) | [Lamps](../renders/steel/after-lamps.png) |

Additional checks include the [lateral profile](../renders/steel/after-side.png) and [frontal evening view](../renders/steel/after-dusk.png). The profile and rear remain particularly uncertain. The two sides of the hair have been modeled with related sections. Their inward curves and relief are inferred.

## Reference register

The primary site attribution and scale still come from **pm-2017** in [the main register](../data/sources.json). **kovai-front** supplied the original frontal camera. **ridge-holdout** in [the terrain register](../data/terrain-sources.json) shows the broad chin, hood, eyes, crown and unobstructed upper body. **kovai-walk** in [the earlier register](../data/adiyogi-sources.json) shows hard sun on the finish. The March sun in the walk comparison is illustrative. No capture date or hour was inferred for that photograph.

These additional photographs were inspected visually. Rights to redistribute the images were not established. All links below point to external copies. No photographic image, projected face, downloaded mesh or extracted texture is present in the model.

| View | Source and evidence | Uncertainty |
|---|---|---|
| West, 2048 × 1536 | [My-Yatra photograph](https://github.com/Muskangupta913/My-Yatra/blob/65631c4ca557ecb20c75541d22ac91e6760bcbdf/public/assets/images/coimbatore-attraction4-img.webp) and [Coimbatore listing](https://github.com/Muskangupta913/My-Yatra/blob/65631c4ca557ecb20c75541d22ac91e6760bcbdf/resources/views/coimbatore-section.blade.php). Strong raking light separates the cobra, throat, hoop, beaded chain and terminal drop. | Repository publisher Muskangupta913. Photographer, original date, crop and radiometric treatment unknown. The rear edge of the pavilion is difficult to distinguish. |
| East, 900 × 600 | [TNXR photograph](https://github.com/SadhanKumar-07/tnxr.github.io/blob/50b05f5d0432b94e63934e657606dbc6e2c48632/Coimbatore/ImagesCOB/isha.jpg) and [Coimbatore listing](https://github.com/SadhanKumar-07/tnxr.github.io/blob/50b05f5d0432b94e63934e657606dbc6e2c48632/Coimbatore/coimbatore.html). Warm reflections extend along the viewer's right cheek, neck, crown and ear. | Repository publisher SadhanKumar-07. Photographer and date unknown. Light direction is suggestive. The exact solar elevation and color balance are unresolved. |
| Sojourn, 3200 × 2135 | [Retreat photograph](https://github.com/rakshaji/theclassicalyoga/blob/933317d6cf9b7013756846a290e86fa2f8bd9013/images/isha_sojourn/adiyoginew.jpg) catalogued as **sojourn-adiyogi** in [the dating register](../data/dating-sources.json). EXIF records 5 January 2024 at 18:27 IST, a Sony ILCE-9M2 and a 34 mm focal length. | Adobe Camera Raw appears in the metadata. Sky, color, calibration and final crop are unknown. The simulated January lighting uses the application's representative solar date. |
| Additional frontal checks | [Global Tourist Centre](https://github.com/globaltouristcentre/Website/blob/a32a9cf3651fb9a17e0e30badd12133eb7e73f79/assets/destinations/Ooty/ooty-isha.webp) is a larger copy of the same dusk composition as **kovai-front**. A [second frontal image](https://github.com/SaurabhJadhav09/AI-TRAVEL-PLANNER/blob/72327073beed7a001e344fdbe36eab859be49d30/frontend/public/Pages_inside/img/Adiyogi%20Shiva%20%28MAIN%29.jpg) carries a Sudhir Tomar credit. | The duplicate supplies no independent camera. The second image appears stretched horizontally. Both were excluded from the numerical fit. |

A separate [geotagged photograph](https://github.com/amit-bhandari/photos/blob/e515ab8aa57a142edc1efc976774c24223611976/content/posts/adiyogi/adiyogi.jpg) indicated the other site in Karnataka. I excluded it.

| Reference | SHA-256 of inspected copy |
|---|---|
| West | `2ce70f2f1208945551f0256c6693bb2d9383ef6f6efdc42f8fc9edf99afd3afd` |
| East | `daf99fcae946510e6aefe5f01f095d263c4f15f3f8da990e646c3be621fbd2ad` |
| Sojourn | `2efd3ef5ac991b80015ec99c8b31143441802d394c735a7761ef06fddfdae31a` |
| Larger dusk copy | `f5684bd4edbcb2891efd3576e207f6319298f5fbcdb3af530a30f38b1d2147a3` |
| Credited frontal image | `3c4ba84527e0e456efe403df6f5306cc0c62b8184a0d35ff81979ab02ee9df5a` |

## What other renderers contributed

| Source inspected | Application to this model |
|---|---|
| Google Filament [material guide](https://github.com/google/filament/blob/e0f90eb519105fa148c750c0f771fce2404043ed/docs_src/src_markdeep/Filament.md.html), sections on roughness, coatings and horizon occlusion | The visible layer is modeled as a dark dielectric coating. Normal-incidence reflectance uses Three's 0.04 default. Body roughness starts at 0.364 with local variation and a floor at 0.27. Ornament metalness is 0.83. These values are visual estimates. |
| Filament [indirect illumination](https://github.com/google/filament/blob/e0f90eb519105fa148c750c0f771fce2404043ed/shaders/src/surface_light_indirect.fs#L776-L842) and [specular occlusion](https://github.com/google/filament/blob/e0f90eb519105fa148c750c0f771fce2404043ed/shaders/src/surface_ambient_occlusion.fs#L105-L145) | At assembly, 34 approximately equal-solid-angle depth passes over the distant geometry estimate the blocked cosine hemisphere and its first directional moment. Both tiers store four floats per vertex. A smoothed aperture test attenuates reflections inside the hair, ear and brow. The direct light also has a modest directional visibility correction outside the tracked shadow tile. This approximate test can miss small occluders. |
| Khronos [glTF sample renderer](https://github.com/KhronosGroup/glTF-Sample-Renderer/blob/57378065370e8f435b929a9f7dc9f15fa9f8a3a7/source/Renderer/shaders/ibl.glsl#L34-L69) | Separate directional radiance from the integrated material response. [The shader](../src/steel.ts) calls the installed Three.js `EnvironmentBRDF` with its distribution, Fresnel and geometry lookup texture. The environment is an analytic low-frequency approximation. The direct solar highlight comes from the shadowed GGX shader already in Three. |
| Blender [bump node](https://github.com/blender/blender/blob/19b49268ac05cb5f3acdecb16927c0342a6836f8/source/blender/gpu/shaders/material/gpu_shader_material_bump.bsl.hh) | Perturbation is applied along the tangent plane. Here the derivatives are analytic gradients of smooth local 3D fields. The finer variation and shallow course seams fade with the pixel footprint. The number of courses and coating weathering have no survey basis. |

The reflected horizon uses four angular Fourier pairs of the sine of elevation in the 360° [Adiyogi skyline](../data/terrain-horizon.json). Coefficients are recomputed by the measurement script. The terrain profile was sampled near the visitor, roughly 46 m from the sculpture. It approximates the reflected ridge on the whole bust. It cannot recover the view from every plate. The sky term follows the directional light's orientation and color. It omits individual clouds, nearby moving visitors and mirror images of neighboring objects. See [terrain provenance](terrain.md) for the underlying Copernicus and SRTM data.

## Measurements with the cameras held fixed

The [numerical report](../renders/steel/registration.json) uses [earlier vertices](../renders/steel/before-control-points.json) from the previous registered mesh and [current vertices](../renders/steel/after-control-points.json) extracted by the same test. The [measurement script](../scripts/measure-steel.py) contains every hand reading. Both versions use the same cameras, fitted to the earlier mesh only.

I assumed a centered pinhole camera 1.65 m above the base, no roll or radial distortion and an aim point on the z = 0 plane. The two obliques use robust least squares with a soft L1 loss for the eye position, aim and vertical field of view. Their controls include the forehead, crescent tips, nose, rings, hood, top and foot of the bust, finial and an apparent eave corner. From these angles I treated the visible outer corner as the rear corner. The January 2024 study holds the eye on the axis and uses the nominal full-frame field of view from 34 mm EXIF, fitting only the bust. Its roof discrepancy is particularly informative.

Values below are root mean square residuals across the measured horizontal and vertical coordinates, in native pixels. They describe landmark agreement, with no estimate of geographic error. The west comparison renders at half resolution and the retreat frame at approximately half resolution. All three photographs informed visual changes, which rules out treating them as blind tests.

| Photo | Native width | Bust before | Bust revised | Including pavilion before | Including pavilion revised |
|---|---:|---:|---:|---:|---:|
| West | 2048 | 27.58 | 23.78 | 36.05 | 33.79 |
| East | 900 | 8.46 | 6.12 | 8.77 | 7.02 |
| Wider copy of East | 1000 | 8.85 | 6.63 | 9.56 | 7.98 |
| January 2024 | 3200 | 23.14 | 19.64 | 62.95 | 62.07 |

The wider crop checks [before](../renders/steel/before-eastWide.png) and [after](../renders/steel/after-eastWide.png) use the same eastern exposure, with additional scenery visible to the left and a white Isha mark. Changing the assumed principal point and fitting the same landmarks changes the preferred distance from about 107 to 122 m. That moves the rendering to the reduced mesh tier. Numerical comparisons use the near geometry for consistent landmarks. The [wider image](https://github.com/praneethsaichunduru/ppcsofindia.github.io/blob/f4558c6fe738f8c1935a95c3f80c0b8b10e65f31/blog/blog-related-pictures/monuments/AdiYogi.jpg) appears in a GitHub archive by 18 March 2025. I counted that composition once. Its SHA-256 is `bb9fcdfa9dae5a78b945ab3d123e404bd9d65bbada88b38b38cbe5ae9c977c9f`.

Three large uncertainties remain.

* The western finial projects about 115 px left of its reading, while the eastern finial lands 18 px right. The oblique footprint and hand readings are sensitive to partial occlusion by people and steps. The western hood is also 44 px to the right, and the outer foot about 77 px to the left.
* The January 2024 eave spans about 1193 px in the image. At the nominal lens the model spans 800.5 px. Freeing the lens and fitting the earlier bust alone gives a 26.6 mm equivalent, 51.61 m distance, 15.63 px bust residual and 1005.47 px roof. A better numerical fit comes at the cost of disagreeing with EXIF. Given these inconsistencies and the [earlier frontal triangulation](adiyogi.md#fourth-review--pavilion-placement), I retained the estimated 25 m offset and 9.59 m roof span. Camera calibration, pavilion depth and actual dimensions remain open questions.
* Dusk lighting is interpretive. The processed retreat image shows a more saturated blue wash and warmer sky. It cannot supply unaltered scene radiance. Individual coating colors, seam spacing, sky conditions, rear profile, necklace materials and lamp positions remain unresolved.

## Direction of highlights

The exposure test samples paired 1100 × 618 renders, with hours supplied in Indian local time. At rows 136–182 and columns 486–520 or 569–603 I measured the 90th percentile of display luma using 0.2126 R + 0.7152 G + 0.0722 B, on a 0–255 scale. These are screen-space samples of the rendered cheeks. They test whether directional reflections change sides. They cannot calibrate physical reflectance.

| Hour | Earlier left | Earlier right | Revised left | Revised right |
|---|---:|---:|---:|---:|
| 10 am | 56.5 | 82.9 | 48.9 | 180.5 |
| 4 pm | 67.2 | 56.7 | 164.8 | 48.0 |

## What can be shown at each date

The [2017 speech](../data/sources.json) names Yogeshwar Linga alongside Adiyogi. The **ta-festival** text in the same register and **toi-2017-structure** newspaper report in the [dating register](../data/dating-sources.json) describe the ceremony, including an offering in the Tamil account. The records do not identify the pavilion form, railing arrangement or screen. The 2021 visitor account **singh-visit** describes a June 2018 booking and earthen paths toward the sculpture. It cannot resolve the exact visit date or the surface immediately below the shrine. Several later photographs show the orange cap, broad stairs and patterned apron but have no verified capture date.

The model uses the same estimated center for a plain rounded support from 24 February 2017. Its shape is a schematic way of indicating the linga. The surrounding level ground expresses missing evidence. A permanent roof or steps might already have been there. The separate unveiling garland follows **ta-festival**. The earlier necklace, jewelry and floodlighting also use visual analogies from later views.

The **sojourn-adiyogi** photograph records the roof, columns, lamps, seven reliefs, central bowl, steps, carved posts and sloping rails by 5 January 2024. Undated frontal and side views fill in portions of the approach, including the chevrons and shape of the rail at the foot of the steps. The same observation gate controls the entire detailed forecourt, including its local lights, contact shadows and fence. This is an evidence date. The dates of construction and installation remain unknown.

The application passes the same flag to the two detail tiers, support, walking height and collision. With the earlier state selected the later rail, podium and step posts have no collision. The sculpture and an illustrative 1.44 m safety radius around the central support remain blocked. Both versions use the same estimated placement.

## Application and regression checks

The application captures keep the full terrain, vegetation, site placement and lens. The browser hides the interface after the scene signals readiness. Morning is held fixed across historical views so elapsed time and changed weather do not account for the difference. These are illustrative studies at a common time of day, independent of the actual hour of the unveiling and of the dated camera.

| View | Frame |
|---|---|
| January 1995, before the sculpture | [Earlier field](../renders/steel/after-live-early.png) |
| 24 February 2017, period represented by the written accounts | [Bust and conjectural support](../renders/steel/after-live-2017.png) |
| 4 January 2024, same earlier representation | [Front](../renders/steel/after-live-2024-prior.png) · [Close](../renders/steel/after-live-plinth.png) |
| 5 January 2024, documented appearance of the court | [Front](../renders/steel/after-live-2024.png) · [Close](../renders/steel/after-live-shrine.png) |
| Present study, representative light | [Morning](../renders/steel/after-live-front.png) · [Across the plaza](../renders/steel/after-live-quarter.png) · [Dusk](../renders/steel/after-live-dusk.png) |

The [isolated regression](../scripts/test-adiyogi.mjs) measured a height of 34.1376 m on both tiers. The steel mesh increased from 142,228 to 182,088 near triangles and from 24,264 to 27,344 far triangles. With forecourt and shadows enabled the isolated view reported 481,042 triangles in 31 submissions near and 70,406 in 27 submissions far. Those counts depend on light, frustum and shadow coverage. The maximum sampled stair transition was 0.103 m, the near and far tiers switched as intended and the repeated front frame was byte-identical. Geometry attributes were finite and the only external sculpture texture requests were the two local granite and basalt maps.

The [study script](../scripts/study-steel.mjs) additionally checks four successive switches of the near and distant court and the alternate support. It tests the height and collision of the sculpture, landing, rail and posts. Its integrated 2017 check queries actual world coordinates on both sides of the 2017 and 2024 dates. The results below use the [application's own collision and height functions](../src/world.ts). With festival effects disabled, the frontal 2017 and 4 January 2024 screenshots matched byte for byte.

| Date | Sculpture center | Linga center | Foreground rail | Step post | Landing height at local (11, 25) |
|---|---|---|---|---|---:|
| 23 February 2017 | Open | Open | Open | Open | 0 m |
| 24 February 2017 | Blocked | Blocked | Open | Open | 0 m |
| 4 January 2024 | Blocked | Blocked | Open | Open | 0 m |
| 5 January 2024 | Blocked | Blocked | Blocked | Blocked | 0.663 m |

## Reproduction

Install the project dependencies and Python packages NumPy, SciPy and Pillow. Run these commands from the repository root. The paired baseline reads the earlier module directly from Git through a local Vite transform. The old vertices in this directory come from the previous registration mesh, unchanged through revision `a26948a`. The scripts need no network access once dependencies and local materials are available.

```sh
export OUT=renders/steel
node scripts/study-steel.mjs --baseline front afternoon east eastWide west equinox sojourn quarter court lamps
node scripts/study-steel.mjs front afternoon east eastWide west equinox sojourn quarter side dusk court lamps
node scripts/test-adiyogi.mjs .cache/steel/final --registration
cp .cache/steel/final/control-points.json renders/steel/after-control-points.json
.venv/bin/python scripts/measure-steel.py renders/steel/after-control-points.json > renders/steel/registration.json
node scripts/study-steel.mjs --world
```

Use a repository checkout containing the baseline commit if reproducing the earlier renders. The latest application uses the current sky, terrain and vegetation from the shared workspace. Future changes to those modules may change the photographic comparisons and highlight check.
