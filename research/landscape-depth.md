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
