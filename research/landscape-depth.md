# The Velliangiri skyline from the valley

14 December 2026 IST. This review isolates the hill and sky changes from the parallel architecture and planting studies. The [terrain notebook](terrain.md) gives the ground frame and full checksums. [Source records](../data/terrain-sources.json) include licences, provenance and uncertainties.

## Closing the district boundary

The initial mesh ended where the Coimbatore administrative mask cut through the Western Ghats. An earlier vertical skirt hid sightlines under floating pieces of terrain. The missing elevations mattered most outside the two original frontal photographs.

A second attempt to retrieve Copernicus GLO-30 and Skadi tiles directly from public S3 endpoints failed with HTTP 403 in this environment. A public GitHub commit search for the two exact tile names found [N10E076](https://github.com/fafa1899/SRTM/blob/f433276f01849b19020eedec1f14987dbde16afe/SRTM-GL1/Eurasia/N10E076.tif) and [N11E076](https://github.com/fafa1899/SRTM/blob/a5c38fd60e8d537d7216c691836c7f39be6ed451/SRTM-GL1/Eurasia/N11E076.tif). The mirror identifies the files as SRTM GL1. Each contains a 3,601 by 3,601 array of integer heights. The repeated 11° N row agrees exactly across all 3,601 samples. Only the underlying radar elevation samples are used.

The TIFFs lack embedded CRS declarations. The generator interprets SRTM elevations as WGS84 geographic nodes at integer arc seconds. A search over offsets from −1 to +1 sample in half-sample increments found the lowest in-district residual spread at zero offset on both axes. Before vertical adjustment the standard deviation was about 4.8 m, increasing to 5.6–5.8 m for a half-sample shift on one axis. Treating these nodes as pixel centres half a cell from their integer intersections would introduce roughly 15 m of horizontal displacement.

SRTM normally reports orthometric heights relative to EGM96. Copernicus GLO-30 normally uses EGM2008. The district derivative also lacks explicit vertical metadata. [NGA geoid undulations via OSGeo](https://github.com/OSGeo/PROJ-data/blob/47c9e3aab6c25ad7bd397aa715e5ced0118e57f5/us_nga/us_nga_README.txt) allow a consistent working assumption. For the same ellipsoidal height we have **H08 = H96 + N96 − N08**. The script bilinearly interpolates 3 × 3 and 8 × 8 windows of the worldwide grids, stored to the nearest millimetre. I verified all 73 entries against their public-domain GeoTIFFs. The same procedure is available through `--verify-geoid`. Corrections span −0.831 to +0.569 m across the square and equal −0.353 m at the origin.

| Coverage and checks | Result |
| --- | ---: |
| Valid district cells retained | 380,383 |
| SRTM cells outside the district mask | 261,218 |
| Full 30 m grid | 801 × 801 |
| Overlap difference, SRTM minus district, 5th / 50th / 95th percentiles | −7.105 / +0.300 / +6.862 m |
| Standard deviation of overlap differences | 4.795 m |
| Largest crest increase near Dhyanalinga | 1.126° at 185° true |
| Largest crest increase from Adiyogi | 2.440° at 256° true |
| Number of one-degree bearings raised more than 0.5°, Dhyanalinga / Adiyogi | 4 / 16 |

The elevations remain tied to the same 477.10 m origin. No additional empirical bias or vertical exaggeration was applied. The terrain generator preserves the existing campus flattening, curvature correction and regional triangulation criteria. The skirt is gone. The boundary test now checks that every unpaired edge is on the outer 24 km square. SRTM flew in February 2000. Canopy height, buildings, radar penetration, seasonal differences, later processing and the uncertain source datums limit comparisons with Copernicus. The two grids are surface observations from different epochs. They supply the same fixed geographic context in each era and cannot establish historical planting.

### Credits

**Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.**

**SRTM data courtesy of the U.S. Geological Survey.** See the [SRTM attribution guidance](https://github.com/tilezen/joerd/blob/0b86765156d0612d837548c2cf70376c43b3405c/docs/attribution.md#srtm). The geoid grids are public-domain US NGA data via OSGeo PROJ-data. GeographicLib prepared the EGM2008 grid.

## Rendering studies

The linked implementations informed the following original shader and data-generation work. The browser uses no copied cloud images, source photographs, sampled location textures or additional rendering packages for the landscape.

| Implementation reviewed | Applied to this scene |
| --- | --- |
| [Three.js Sky, r187](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/objects/Sky.js) | Wavelength-dependent blue skylight, a forward-scattering aerosol lobe and a solar disc with roughly 0.53° diameter. The sun direction comes from the existing latitude, month and IST calculation. |
| [Eric Bruneton, Precomputed Atmospheric Scattering](https://github.com/ebruneton/precomputed_atmospheric_scattering/blob/34f14e745cff948f4ca3157d1b62a445ffa7286f/atmosphere/functions.glsl#L1787) and [Cesium's scattering function](https://github.com/CesiumGS/cesium/blob/a7db27e6fac2d01d5881727b31d9f08c0c1f6e32/packages/engine/Source/Shaders/Builtin/Functions/computeScattering.glsl) | Resolve the light arriving from a finite terrain point separately from the light scattered along the intervening air. Use eye-to-sample distance, which remains stable as the visitor turns. The local approximation omits planetary ray tracing and full multiple-scattering tables. |
| [Filament height fog](https://github.com/google/filament/blob/e0f90eb519105fa148c750c0f771fce2404043ed/shaders/src/surface_fog.fs) | Integrate decaying aerosol density over the elevation difference, with an explicit small-slope limit. A much shallower layer lets foothill mist collect in the valley while the upper ridges remain visible. |
| [MapLibre hillshade preparation](https://github.com/maplibre/maplibre-gl-js/blob/d8d43342b5a38a786a6d23eea3c35a723acc6cfa/src/shaders/glsl/hillshade_prepare.fragment.glsl) and [shading methods](https://github.com/maplibre/maplibre-gl-js/blob/d8d43342b5a38a786a6d23eea3c35a723acc6cfa/src/shaders/glsl/hillshade.fragment.glsl) | Keep metre-based slope derivatives separate from lighting. A second, local derivative field describes illustrative crowns above the coarse surface. Its normals tilt toward the current light, leaving the measured geometry intact. |
| [Sebastian Lague, Clouds](https://github.com/SebLague/Clouds/blob/fcc997c40d36c7bedf95a294cd2136b8c5127009/Assets/Scripts/Clouds/Shaders/Clouds.shader) | Use a broad density field, finer boundary variation, a vertical growth profile and attenuation toward the sun. A short, bounded ray integral with front-to-back absorption replaces the flat cloud pattern. The volume uses our own periodic value noise. |

The daylight model in [daylight.ts](../src/daylight.ts) uses a generated 64³ single-channel density texture, a 700 m cloud band beginning 1,340 m above the campus and up to 15 samples per sky ray. It runs at far depth behind solid geometry. A coarse projection of the same volume modulates illumination on the hills. The dawn, afternoon, wet and mist appearances are simulations. Particular cloud positions, optical coefficients, visibility distances and weather on historical dates remain unknown. The sky never advances based on wall-clock time.

The first canopy pass broke up smooth hillsides but produced unnaturally hard light and dark patches. [Canopy relief](../src/canopy-relief.ts) now generates overlapping main crowns with eight uneven branch groups, stores height, slope and colour variation in one texture, and samples several scales along the slope. A sunward height sample estimates local shade. Additional low strips follow only nearby ridgelines between adjacent terrain faces. They give otherwise straight triangle edges an uneven crown outline. These strips model unresolved foliage, separate from the measured surface. They never supply missing topography. There is no claim that a particular tree, species or growth pattern existed in a given year.

## Photographic checks

The [west-facing pond photograph](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/ashram-velliangiri.jpg), the [frontal Adiyogi view](https://github.com/sp-muthu10/Explore-Kovai/blob/90955535c52a0330dae666441d7e225031655713/public/images/Isha%20Yoga%20Center.jpg) and the [second northern skyline](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-717.jpeg) are external comparison references. Their rights remain with their creators. Cropping, processing history and actual weather are unknown. The Adiyogi calibration improved from 3.41 to 3.29 pixels mean vertical error with the added elevation coverage. Transferring that camera to the second photograph reduced the mean from 15.79 to 15.15 pixels. A 68.62 pixel error persists on the far right. See [the camera procedure](terrain.md#comparison-with-external-photographs).

The [pond calibration](../scripts/fit-pond-ridge.py) adds a third camera with its eye fixed at (158, 10, −12) m. I marked 38 points on the visible crest in the 1000 × 570 reference. The solver used alternating points. The remaining 19 evaluate interpolation within that photograph. This does not provide an independent camera survey. All fits assume central projection, no lens distortion or roll and the existing level site. The joint fit also constrains the approximate centre column, horn row and plinth row of Nandi.

| Camera | Pitch, yaw in radians | Vertical field of view | Fit mean | Withheld mean | Withheld max | Bull centre error |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Original camera](../renders/landscape-depth/pond-after.png) | 0.089, 1.486 | 44° | 31.86 px | 30.79 px | 55.65 px | +1.11 px |
| Crest alone | 0.06653, 1.45586 | 41.12125° | 8.89 px | 7.69 px | 47.80 px | −19.94 px |
| [Crest and Nandi](../renders/landscape-depth/fit.png) | 0.06462, 1.47150 | 40.56508° | 10.66 px | 9.59 px | 49.39 px | −7.68 px |

The adjusted study is a separate view. The original camera remains in the before and after pair. The model shows a high distant ridge through the far left of the frame where the foreground spur continues down toward the corner in the photograph. Visibility, lens pose, differences in ground levels, trees and the accuracy of the photograph remain plausible contributors. No ridge was moved to force the fit.

## Integrated inspection

The baseline is Git revision `a26948a`. The paired captures came from a separate checkout of that revision with only the landscape modules and terrain data exchanged. This isolates the sky, canopy, elevation and haze from parallel edits to the gallery, pools, sculpture and other architecture. Every pair uses the same camera and hour. The full app's scene, shadows, materials, still-frame lens and date selection run in Chromium with WebGL 2 on SwiftShader. The [baseline log](../renders/landscape-depth/baseline.json) and [review log](../renders/landscape-depth/review.json) record poses, dates, image hashes and render counts.

| View and IST | Baseline | Revised |
| --- | --- | --- |
| 1995 approach at 09:00 | [Before](../renders/landscape-depth/early-before.png) | [After](../renders/landscape-depth/early-after.png) |
| West from the ponds at 10:00 | [Before](../renders/landscape-depth/pond-before.png) | [After](../renders/landscape-depth/pond-after.png) |
| Nandi at 10:00 | [Before](../renders/landscape-depth/nandi-before.png) | [After](../renders/landscape-depth/nandi-after.png) |
| North from Adiyogi at 10:00 | [Before](../renders/landscape-depth/adiyogi-before.png) | [After](../renders/landscape-depth/adiyogi-after.png) |
| Southwest from the plaza at 11:00 | [Before](../renders/landscape-depth/southwest-before.png) | [After](../renders/landscape-depth/southwest-after.png) |
| Above campus at 08:00 | [Before](../renders/landscape-depth/hill-before.png) | [After](../renders/landscape-depth/hill-after.png) |
| Gallery at 20:00 | [Before](../renders/landscape-depth/night-before.png) | [After](../renders/landscape-depth/night-after.png) |

The southwest view shows the extra ridge in the formerly empty notch. The initial [overly contrasty trial](../renders/landscape-depth/pond-contrast.png) made neighbouring crowns read as isolated blobs. In the final material a second projection uses height to break up streaks on steep slopes. In the sky, regular sample planes made low cloud edges look combed. Slightly staggered samples replaced the regular bands with fine grain. The same horizon appears under [mist](../renders/landscape-depth/mist.png), [rain](../renders/landscape-depth/rain.png) and [evening light](../renders/landscape-depth/dusk.png). Early mist tests obscured all hillside detail. Lowering the height of the dense fog bank exposed the ridge above it.

### Measuring the result

The first child of the terrain group is the triangulated surface with 56,494 vertices and 112,428 triangles. A second 22,570-triangle mesh represents crown outlines. The [browser test](../scripts/test-terrain.mjs) found no reversed surface triangles or internal boundary edges. At 360 sampled bearings across two eye points the surface alone differs from the height grid by 0.01064° mean and 0.06153° maximum. Additional crown height changes the silhouette by 0.00597° mean and 0.13058° maximum. The combined silhouette differs from the grid by 0.01508° mean and 0.16108° maximum. These are sampling and illustration errors relative to the input grid. They do not measure survey accuracy.

The [image check](../scripts/measure-landscape.py) reads unmodified local reference files and rendered frames. It reports median display RGB and the standard deviation of horizontal differences in display luma, weighted 0.213 R + 0.715 G + 0.072 B. Larger differences suggest stronger small-scale detail, but noise and sharpening also raise this number. The west photograph and render use identical rectangles. The northern references use separately chosen patches on the visible ridge because the crop and resolution differ. The two views have different lighting. The values guide the appearance of the two distance bands, without implying a surface reflectance measurement.

| Region | Photo median RGB | Before | Revised | Horizontal differences, photo / before / revised |
| --- | --- | --- | --- | --- |
| Near west spur | 51, 97, 67 | 122, 143, 143 | 53, 104, 74 | 14.73 / 3.99 / 15.01 |
| Shaded west valley | 33, 93, 86 | 132, 155, 164 | 32, 87, 83 | 11.92 / 2.40 / 10.09 |
| Upper left sky over the pond | 191, 202, 214 | 162, 185, 203 | 140, 177, 209 | 1.28 / 1.97 / 3.10 |
| North ridge, left of Adiyogi | 33, 104, 149 | 173, 191, 202 | 51, 100, 134 | 0.81 / 3.28 / 4.74 |
| North ridge, right of Adiyogi | 38, 119, 168 | 176, 194, 205 | 47, 95, 145 | 0.46 / 1.92 / 2.81 |

The near hill now has a comparable range of colours and local contrast. The shadowed valley still looks slightly too dark. The sky patch has more blue and less cloud cover than the photograph, and the north ridge retains more two-pixel variation than the second frontal view. The canopy can stretch across steep grazing slopes. From high above, the transition to individually placed trees and the limit of the level campus are still apparent. The weather is one illustrative choice.

The gallery at 20:00 uses the original lighting, exposure, lens and night sky code. Its before and after images differ by a mean 0.024 per channel on an 8-bit scale, median zero, 99th percentile one and maximum eight. The landscape above the gallery can still change a few pixels. Both the baseline and revised batches returned to a byte-identical 1995 view after intervening scenes and weather settings.

## Low-resolution movement

Profiled motion in a separate local checkout. At a 1000 × 600 viewport the software path drew 450,624 triangles per gallery frame, 288,296 for the early approach, 767,352 in the elevated study and 488,092 at the plaza. A pass that hid only the sky still issued almost the same amount of work. The main opportunity during pointer drags was to reuse a fixed optical centre and reduce the cost of drawing each newly exposed direction.

The [generator](../scripts/generate-terrain.py) writes a second triangle index into the same packed elevations. It protects high points in half-degree sectors from ten eye positions, their adjacent faces, the early Delatin refinements and the near-campus region. Delaunay triangulation reconnects the remaining vertices. The result uses 19,482 surface triangles. The same 22,570 crown triangles stay in place. No second height field, shifted landmark or flattened proxy enters the scene.

The [screen-space check](../scripts/check-motion-terrain.py) projects all surface edges and takes their highest intercept at each column. The figures describe these sampled cameras only. The canopy outline is common to both versions. At runtime the selector defaults to the full index. It enables the lighter index only on a low-resolution single moving view, with at least a 42° vertical lens, no more than 150 m camera elevation and less than one pixel of estimated error from the focal length and edge angle. Full detail returns at rest and across historical wipes.

| View | Maximum vertical difference at 1000 px width | At 48% moving resolution |
| --- | ---: | ---: |
| Foothills | 0.427 px | 0.173 px |
| Early field | 1.243 px | 0.567 px |
| Pond | 1.263 px | 0.624 px |
| North plaza | 0.550 px | 0.257 px |
| Southwest plaza | 0.569 px | 0.265 px |

[Rotation preview](../src/rotation-preview.ts) draws one wider perspective during software-rendered movement. As long as all four new corners fit and the camera stays at the same position, each displayed ray maps through the inverse current projection and camera rotations into that wider view. The result takes one draw and two triangles. Zoom and angular movement can reuse it. A translation uses a new direct scene render. A new date, different lighting or visibility, a changed target size or uncovered corner invalidates the source. Still images, historical wipes, rain and change overlays follow the ordinary renderer. An early offscreen trial turned transparent parts of tree crowns white. The final target requires multisampling for alpha-to-coverage and floating-point colour support. The ordinary moving renderer remains available when either is absent.

The working image is softer than a settled still. Small foliage near the horizon can shimmer, and generating another view when turning beyond its edge still incurs a full draw. The software renderer in the shared cloud workspace is sensitive to simultaneous browser jobs. Synchronized readbacks document individual frames and are excluded from the application itself.

An [integrated 720 × 432 SwiftShader replay](../renders/landscape-depth/rotation.json) issued five successive yaw changes of 0.018 rad at each of four positions. Eighteen of the twenty small turns reused a valid projection. Their median synchronized frame time was 10 ms, with a range of 4–52 ms. The remaining two followed a translation to a different location and captured a new source view. Drawing or refreshing the moving scene took 1.05–6.68 seconds in this shared run, including shader compilation in some cases. These costs still interrupt long pans and walks. The results do not establish a sustained frame rate. The replay then drew a historical wipe with the full 112,428-triangle surface. Returning to the settled early view reproduced the initial canvas hash. The simpler [browser test](../scripts/test-terrain.mjs) also changes a coloured marker between eras and checks cache invalidation after crossing a view boundary, translating or clearing the preview.

## Reproduce

Run from the repository root after installing the project's Python and Node dependencies. The terrain generator uses the pinned packages in `scripts/terrain-requirements.txt`. The image measurements also require Pillow from `scripts/requirements.txt`. A separate rebuild from the verified terrain cache reproduced the full surface, movement index and JSON horizon byte for byte.

```sh
.venv/bin/python -m pip install -r scripts/terrain-requirements.txt
.venv/bin/python scripts/generate-terrain.py --verify-geoid
.venv/bin/python scripts/fit-skyline.py
.venv/bin/python scripts/fit-pond-ridge.py
.venv/bin/python scripts/check-motion-terrain.py
.venv/bin/python scripts/measure-landscape.py
node scripts/test-terrain.mjs
node scripts/measure-rotation.mjs 720
# With a Vite authoring server running
SITE=http://127.0.0.1:5173/ node scripts/landscape-depth.mjs
```

Supply optional `--pond` and `--north` paths to the image check for lawful local copies of the 1000 × 570 and 1920 × 1080 reference photographs. The [batch capture](../scripts/landscape-depth.mjs) writes its own output to `.cache/landscape-depth/`. It takes an optional comma-separated list of names, such as `pond,fit,hill,early`. To isolate the original comparison, use the script with the original `a26948a` scene, then repeat with only the revised landscape modules and terrain files. Running against the integrated scene will also show subsequent work on the foreground. In the viewer, the additional fitted pond view uses `?date=2026-12-14&v=10&mode=fly&hour=10&cam=158,10,-12,0.06462,1.47150,40.56508` at 1000 × 570.
