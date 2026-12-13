# Velliangiri surface and skyline

**Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.**

**SRTM data courtesy of the U.S. Geological Survey. Geoid undulations from US NGA via OSGeo PROJ-data.**

## What is observed

On 14 December 2026 in India, the cloud proxy denied direct access to Copernicus GLO-30 and Mapzen's SRTM-derived Skadi tiles on S3. I reviewed the [AWS registry](https://github.com/awslabs/open-data-registry/blob/main/datasets/copernicus-dem.yaml), the [Mapzen source documentation](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) and [attribution guide](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The first release used only the district extract. The [coverage revision](landscape-depth.md) uses SRTM to supply the missing cells. A search for Coimbatore elevation in public projects led to [a district extract of GLO-30](https://github.com/mathirvishnu0711/Crop_Suitability_QGIS/blob/592f4d7477881d3dbdd5361c5be3decdfde98f73/data/processed/terrain/elevation_30m.tif) available via GitHub, recorded as `dem-velliangiri`. The repository README describes an earlier Terrarium tile. Its [manifest](https://github.com/mathirvishnu0711/Crop_Suitability_QGIS/blob/592f4d7477881d3dbdd5361c5be3decdfde98f73/dataset_manifest.csv) identifies the replacement Copernicus grid and the [processing record](https://github.com/mathirvishnu0711/Crop_Suitability_QGIS/blob/592f4d7477881d3dbdd5361c5be3decdfde98f73/scripts/phase2_correction/03_terrain.py) shows that the elevation band keeps its UTM source heights. We use only the underlying Copernicus elevation values. The [licence link](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) comes from the registry. Its landing page was not accessible for direct review here.

The raster captures a steep spur close to the west of the visitor precinct. At roughly 500 m due west, it is already about 87 m above the origin. A rough eye point at [52, 1.65, −25] m near Dhyanalinga sees the highest sampled silhouette at 16.66° elevation, azimuth 279° true. Due north from [585.5, 1.65, 645] m in the Adiyogi plaza the modeled crest is at 6.35°, about 7.3 km away. These are model predictions, not surveyed camera measurements. The data do not establish which visible point, if any, corresponds to the named Seventh Hill. No summit label has been inferred from apparent height.

## How to reproduce

From the project root with Python 3.12 and the project virtual environment, run

```sh
.venv/bin/python -m pip install -r scripts/terrain-requirements.txt
.venv/bin/python scripts/generate-terrain.py
.venv/bin/python scripts/fit-skyline.py
.venv/bin/python scripts/fit-pond-ridge.py
.venv/bin/python scripts/check-motion-terrain.py
node scripts/test-terrain.mjs
```

The generator verifies SHA-256 before reading the source GeoTIFFs in `.cache/terrain/`. Keep the rasters outside the source archive. Add `--verify-geoid` to the generation command to download both worldwide geoid grids and verify the small public-domain windows stored in the script. The browser needs only the bundled mesh and its movement index. See the [coverage and visual review](landscape-depth.md) for the datum checks and camera measurements.

| File | SHA-256 |
| --- | --- |
| District GeoTIFF | `1b1ccc9d682e7657cfb8e27131ee32e51dc1b3a7eeb4a74e1239f1a4952016e3` |
| N10E076 SRTM | `3a67f7d47f491c3a98fa6fcd8b492be8d01ef66cb402d84b3a8bc02fb77dadaa` |
| N11E076 SRTM | `9b5b860519d337f1b694c6acf534c34bd9f9cd6ff69b90bcb07531b993fedb11` |
| src/terrain.b64 | `7fb74f208597a1528b13f5f9f6443be3555fa0946e0641c8369e40b79431aaa2` |
| src/terrain-motion.b64 | `a493954cf72826978cf1ec3f5baf13610dab362c9b08c12d724084b4b42b2185` |
| data/terrain-horizon.json | `92247c34679d4e0fc82d38da86c93544e8b12f669f72d02db33ca3eb32fc7479` |

### Coordinates and concessions

- Horizontal locations use the same local WGS84 linearization as `src/geo.ts`, origin 10.9778° N, 76.7351° E, +X east, +Z south. Rasterio reads the projected EPSG:32643 source at 30.653 m spacing. Pyproj maps a true-north grid onto it for bilinear height sampling.
- The 30 m grid follows the native spacing approximately. The elevation baseline is the raster at the origin, 477.10 m. Copernicus GLO-30 normally uses EGM2008 orthometric heights. The district file has no vertical CRS, so absolute datum inheritance is assumed. A tangent-plane Earth curvature correction subtracts distance squared divided by twice the Earth radius. Refraction is omitted.
- The terrain covers a 24 km square. SRTM supplies cells with missing or implausibly low district elevations. The generator converts EGM96 heights to EGM2008 before combining the two surfaces. The surface includes canopy and buildings. To avoid their collision with the architecture, a level patch slightly below campus surfaces blends into the surrounding observations over 330 m. Flattening bounds are X −360 to 1020, Z −1000 to 1520. Sloped campus paths would require better local ground data.
- A weighted Delatin mesh concentrates detail at the closest spur. The 56,494 vertices and 112,428 triangles use 10 cm height quantization. Quantization precision is unrelated to source accuracy. Procedural crown texture, slope-based rock and vegetation colouring and a cool atmospheric tint are illustrative. The same relief is used across the timeline, without claiming historical land cover.
- The rendered mesh was tested against its pre-triangulation height field at 360 bearings, every two degrees at each of two positions. The mean absolute difference was 0.011°, maximum 0.062°. This measures simplification and angular sampling effects only. It cannot validate the underlying geography.

## Comparison with external photographs

The file `scripts/fit-skyline.py` holds manually observed coordinates and no photograph. It projects the one-degree segmented ridge through a pinhole camera with the principal point at frame center, zero roll, no distortion, and the fixed Adiyogi check position. The crest was measured on either side of the sculpture. Positive errors place the predicted ridge lower than observed.

| Reference | Calibration | Visible samples | Mean absolute vertical error | Maximum |
| --- | --- | ---: | ---: | ---: |
| [kovai-front](https://github.com/sp-muthu10/Explore-Kovai/blob/90955535c52a0330dae666441d7e225031655713/public/images/Isha%20Yoga%20Center.jpg), 870 × 489 | Initial, due north, pitch 14°, focal length 580 px | 14 | 9.81 px | 23.73 px |
| Same view | Local fit, azimuth 353.54°, pitch 14.38°, focal length 599.99 px | 14 | 3.29 px | 8.09 px |
| [ridge-holdout](https://github.com/ashoksumaniya/landing-page/blob/6eea0e409d185693fec435967a180362ab21750e/images/wallpaper-717.jpeg), 1920 × 1080 | Independent crop, same assumed azimuth, pitch 18.51°, focal length 1195.92 px | 18 | 15.15 px | 68.62 px |

The second photograph used the sculpture's apparent shoulder span ratio 1178/591 to transfer focal length, then a base row near 987 px, eye height 1.65 m and provisional distance 47.7 m to estimate pitch. Its skyline points were excluded from fitting. It is another frontal view with uncertain position. The largest discrepancy is on the far right where the photograph shows a more sustained rise. The ridge-only optimum is one possible solution and cannot determine the sculpture's axis. In particular, the origin, leveling, differing crops, obscured center, possible retouching and mixed terrain resolution make a physical lens claim unjustified. The foreground monument takes precedence for the actual travel camera.

### Earlier district-only render inspection

The 870 × 489 test renders isolate terrain, before building and planting occlusion. The first west pass exposed a uniformly bright mineral patch across the closest spur. The first north pass washed the distant escarpment nearly into the sky. The revision moves exposed-rock thresholds toward steep slopes, adds deterministic overlapping crowns at metre scale, and cools distant atmospheric scattering. The paired views retain identical geometry and test lenses. The closest texture repeats, and the tree line lacks measured canopy profiles.

| View | Before | After |
| --- | --- | --- |
| West, Dhyanalinga, azimuth 277° | [Before](../renders/terrain/2026-12-14-west-before.png) | [After](../renders/terrain/2026-12-14-west-after.png) |
| North, Adiyogi, azimuth 353.6° | [Before](../renders/terrain/2026-12-14-north-before.png) | [After](../renders/terrain/2026-12-14-north-after.png) |

The [later comparison](landscape-depth.md) tests the district clip against both SRTM tiles and a third photograph. Unclipped Copernicus N10/N11 E076 and surveyed eye-level photographs remain useful checks.

## Field, woodland and district-margin pass

The [first early view](../renders/06-meadow-before.png) at 09:00 IST showed repeated circular leaf clusters and a bright yellow plane, with angular solid crowns on the edge of the clearing. I replaced the foreground vegetation with four deterministically drawn varieties of tapering grass and seed heads. Crossed blades pick up changes in ground colour, local density and shade. The ground is now a continuous vertex-coloured surface. Its patchy green, red-earth and dried-grass mix extends past the camera area. The finer surface samples are concentrated near the approach. A grass-base occlusion layer, broader tree-base shading, canopy cutouts, uneven woodland margins and low scrub softened the transition to the mountain. A pass with stronger edge brightening produced light fringes. The [revised early view](../renders/06-meadow.png) uses milder edge correction.

The 1995 layout and colours are **illustrative**. These are original generated textures and arrangements. Neither the tree species, the rows suggesting surrounding agriculture, the clearing nor its suitability as an actual gathering ground have been verified for that year. Background blocks are static context. The grass field is swapped out when the approach appears. Grass and distant trees use crossed cutouts that remain recognizable as planes up close. The model does not resolve individual stem collisions.

The exclusion regions around public landmarks and paths were sampled against all eight current route polylines with a 2 m buffer beyond each path edge. No route left the woodland exclusion regions. The early and revised 1000 × 600 frames used Chromium with WebGL 2 on SwiftShader, view 0 and the same camera. The reported frame counts changed from 313,691 triangles and 23 draw calls to 283,505 triangles and 26 draw calls. No timing claim follows from these counts. Further profiling on a GPU is needed.

The [Adiyogi context frame](../renders/adiyogi/2026-12-14/in-context.png) revealed a thin gap below the far right ridge around image column 820 at 870 × 489. A vertical skirt temporarily closed exposed mesh edges at the district clip, leaving measured elevations intact. The [recheck](../renders/terrain/2026-12-14-margin.png) shows continuous terrain. The surface-only 360-sample angular check still passes with unchanged residuals. The combined terrain now covers this area. The temporary skirt was removed after the mesh boundary test showed zero interior gaps.

Recreate the two revised frames with the development server running.

```sh
SITE=http://localhost:5173/ node scripts/capture.mjs 06-meadow 'date=1995-01-01&hour=9'
SITE=http://localhost:5173/ node scripts/capture.mjs terrain/2026-12-14-margin 'v=6&hour=10' 870 489
```

## Current vegetation review

The first [elevated campus view](../renders/2026-12-14/foothills-before.png) exposed a repeated ground pattern and a nearly empty yellow rectangle. The broad reserve around the walking network had excluded every foreground tree outside individually modeled gardens. This contradicts the general impression of canopy in the undated aerial overview. The [revision](../renders/2026-12-14/foothills.png) blends two differently scaled meadow textures at distance and adds an illustrative planting layer with 2,419 stems. Its irregular western planting and planted rows convey density. It does not trace trees from imagery. Tree species, dates, exact locations, gaps between fields and row orientation are unknown. The layer exists only in the present composite. The test in scripts/test-geo.mjs computes minimum distance to every route segment for the added stems. For that earlier layout the nearest stem was 6.02 m outside a modeled path edge. Crowns can overhang paths. Ground-level crossed cutouts and low-density private areas remain visible compromises.

## Canopy and surface revision

Four checks use the same camera, lens, hour and viewport within each pair. They are live WebGL captures from Chromium on SwiftShader at 1000 × 600. Concurrent work changed several buildings between captures. Only compare the landscape in these images.

| Camera and IST | Earlier | Revised |
| --- | --- | --- |
| Dhyanalinga approach, 1995-01-01, 09:00 | [Earlier](../renders/canopy/early-before.png) | [Revised](../renders/canopy/early-after.png) |
| Above the dome, 09:00 | [Earlier](../renders/canopy/day-before.png) | [Revised](../renders/canopy/day-after.png) |
| Nandi, 10:00 | [Earlier](../renders/canopy/nandi-before.png) | [Revised](../renders/canopy/nandi-after.png) |
| Foothills, 08:00 | [Earlier](../renders/canopy/foothills-before.png) | [Revised](../renders/canopy/foothills-after.png) |

The first trees had straight, regularly radiating branches, blunt leaf clusters and spiky palms. Bent, continuously tapering trunks now support asymmetrical forks, root flares and individually oriented sprays of leaves. The palms carry arching leaves with a raised central rib and drooping ranks of leaflets. A projected silhouette follows the solar vector beyond the local shadow camera. Its opacity falls off at low light and the projection length is limited near the horizon. It assumes level ground.

In flight, the original crossed outlines were conspicuous from above. The revision uses a separate crown projection and several variants of procedurally generated trees. One intermediate pass left straight streaks where the projections were nearly edge-on. The final shader attenuates those edges. The western woodland extends to the foot of the spur. The softer ridge colours come from two scales of texture and additional atmospheric scattering. The terrain elevations and skyline samples did not change. The broad distinction between denser woodland, open lawn and planted rows draws on the undated campus overview. Exact species, locations and growth over time remain unverified. At close range the cheaper distant trees and grass sprays can still reveal their flat construction.

The early view keeps its original eleven tree positions. The foreground uses irregular stem groups and a grit and straw surface. An intermediate soil pass showed green triangular intrusions at low points. Raising the thin layer clear of the base surface removed that seam. The revised early frame used 316,587 triangles and 20 draw calls, compared with 283,505 and 26 in the earlier frame. Instancing trunk shadows reduced draw calls. Additional ground cover, canopy projections and shadows account for the extra triangles. Hardware frame rates have not been measured.

The five new texture assets total 1,264,026 bytes. The generator uses seeded branch, blade and grain distributions. All pixels are synthesized. The linked screenshots are evaluation records only.

```sh
.venv/bin/python scripts/generate-canopy.py
node scripts/test-geo.mjs
node scripts/test-terrain.mjs
# With the development server running
export SITE=http://localhost:5173/
node scripts/capture.mjs canopy/early-after 'date=1995-01-01&hour=9'
node scripts/capture.mjs canopy/day-after 'v=3&hour=9'
node scripts/capture.mjs canopy/nandi-after 'v=9&hour=10'
node scripts/capture.mjs canopy/foothills-after 'v=18&hour=8'
```

## Vegetation and path chronology review

The aerial review found three blocks of palms in the 1995 render. Their silhouettes and shadows had been merged into the woodland retained across every date. The undated [campus overview](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/public/maps/campus.jpg) suggests present-day rows. It cannot establish their age, exact placement or crop. The [Tamil recollection](history.md) indexed as `ta-track` describes a wooded approach and open ground along the forest. The year and tree species remain uncertain.

| Inspection at 09:00 IST | Before correction | After correction |
| --- | --- | --- |
| 1995 field from above | [Rows and striped ground](../renders/vegetation-history/1995-before.png) | [Open ground and irregular woodland](../renders/vegetation-history/1995-after.png) |
| 1995 approach at eye level | [Isolated palms](../renders/vegetation-history/approach-before.png) | [Broadleaf cover](../renders/vegetation-history/approach-after.png) |
| Present study from above | [Earlier capture](../renders/vegetation-history/present-before.png) | [Rows and visitor paths retained](../renders/vegetation-history/present-after.png) |

The three blocks, totalling 1,449 modeled palms, now belong to `present-planting` along with their contact and directional shadows. After updating the pond clearance the other present-day planting study has 2,404 stems with a minimum 6.05 m path-edge clearance, for 3,853 trees in the combined present-day batch. The persistent woodland contains 4,030 illustrative broadleaf trees and shrubs. The early field keeps eleven irregularly spaced woody plants. Three short broadleaf forms replaced isolated palms, and five decorative frond clumps were removed. Species and numbers are modeling choices. Omitting the rows in historical scenes makes no claim about whether agriculture existed at the time.

The 350 m flight also exposed false straight lines. The regular lawn showed through the thin early soil at some camera distances. The viewer now disables that lawn while the early field is active and uses a 1 m near plane above 65 m altitude. Stripes that remained came from interpolating colour over long, narrow triangles. A continuous noise field now supplies the outlying colour in ground coordinates. The older canopy captures above predate this correction.

The overhead pairs use the same position, 95° vertical lens, hour and 1060 × 660 viewport. The eye-level pair uses the original approach at 1000 × 600. These are Chromium browser captures with software WebGL. The [vegetation test](../scripts/test-vegetation.mjs) inspects the actual atlas coordinates in both canopy batches, verifies their shadows, checks the early field for fronds and tests map route visibility across the milestones and the day preceding the present snapshot. All eight public walk polylines are confined to that snapshot. The earlier woodland remains illustrative throughout.

A separate live timeline replay used the same overhead pose at 350 × 216. It visited 1995, the June and November 1999 boundaries, the 2010, 2017 and 2018 boundaries, 13 and 14 December 2026, then 13 December and 1995 again. Only the 14 December snapshot showed the planting and visitor path groups. All ten stops retained the camera URL values. The two 1995 canvas readbacks had identical SHA-256 digests.

```sh
node scripts/test-vegetation.mjs
# With the development server running
export SITE=http://localhost:5173/
view='cam=430,350,201,-1.55,0,95&mode=fly&hour=9'
node scripts/capture.mjs vegetation-history/1995-after "date=1995-01-01&$view" 1060 660
node scripts/capture.mjs vegetation-history/present-after "date=2026-12-14&$view" 1060 660
node scripts/capture.mjs vegetation-history/approach-after 'date=1995-01-01&hour=9' 1000 600
```
