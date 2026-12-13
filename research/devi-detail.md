# Linga Bhairavi forecourt · material and lighting study

## Evidence boundary

The starting model is `ee13dd0`. [The project register](../data/devi-sources.json) and [previous review](devicourt.md) distinguish the distant roof observation from the working dimensions and the closed, illustrative threshold. I found no independently captioned photograph of the full Coimbatore entrance that could support a lens fit. The façade width, number of bays, timber arrangement, lamps, flower arrangements and screen remain estimates. No new historical date or interior was inferred here.

The renewed public repository search covered “Linga Bhairavi” with “entrance”, “courtyard”, “forecourt”, “approach”, “Coimbatore”, “lamp”, “abode”, the Tamil spelling “லிங்க பைரவி” and Hindi “लिंग भैरवी”. The [2016 Gulf tour text](https://github.com/ram-manthry/emails/blob/5df47d4bfbc19e0bf16f5961e9e17ea4e84f2c72/src/pages/gulf/2016/isha-pournami-pooja.html#L192-L203) repeats the Pournami account already registered. The [repository tree](https://github.com/ram-manthry/emails/tree/5df47d4bfbc19e0bf16f5961e9e17ea4e84f2c72) did not include the linked Arathi.jpg. The external file and the photograph of the campus were unavailable from this environment. A [district atlas image](https://github.com/Sudharsan-6955/tn-districts-atlas/blob/98d99ba73c1d94ef79f15fe79af8328758a71eea/Coimbatore/Isha%20Yoga%20Center.jpg) depicts Adiyogi. The [2013 visitor's close-up](https://github.com/premkumar-masilamani/premkumar-masilamani.github.io/blob/2b2b2bbf58cf76e54909f77276857e16e6891c08/downloads/english/blog/dhyanalinga-linga-bhairavi-temple.jpg) cannot identify the roof junction or the length of the approach.

## Methods and limits from other reconstructions

The [Temple of Bel comparison](https://github.com/smcavoy12/hierarchichal_reconstruction_comparison/blob/b60317ffcc562d602fc85670568945f9afdcec0d/README.md) in Palmyra compares each reconstruction stage to registered terrestrial measurements. [Virsa3D's Amb Hindu Shahi Temple case](https://github.com/Abubakar-netizen/virsa-3d/blob/2cd77e09defed03e2a7f60ca5ccb6de26b76534a/README.md#L125-L130) discusses missing surfaces under cornices and porticoes in overhead imagery. Both inform the choice to check covered and exposed faces separately. At Devi there is no registered point cloud or calibrated photograph. The [comparison script](../scripts/check-devicourt.py) measures changes from the earlier model under identical camera rays. It cannot measure physical accuracy to the site.

The [Old City Walker pipeline](https://github.com/yuranu/old-city-walker-gemini/blob/24e1b0c3904d4e702de47fed1d7f2e904ae0e2c3/README.md#L31-L43) separates a material library from the reference photographs. The [Ishtar Gate walkthrough](https://github.com/Borq1000/babylon-ishtar-gate/blob/a1a523fc2255cb1907518792d6b3fac01c9cb2e5/README.md#L229-L240) varies the visual response of masonry with daylight and sky visibility. Neither structure supplies dimensions or a model for Coimbatore. Here I reused three CC0 material scans already in the project, retained the common sun and sky, and traced diffuse transport through the specific forecourt geometry. I consulted [pbrt's description in code of direct sampling and path continuation](https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/cpu/integrators.cpp#L710-L788). This study uses a discrete irradiance field and dedicated visibility rays, with two diffuse transfers after the initial visibility evaluation. It is an approximation in relative units. No meshes or code from these examples were incorporated.

## Geometry and scale

On the baseline, oblique views revealed open space along disconnected brick faces and paving joints. Large distant surfaces and slender posts also shared flat, uniform light. The camera close to the front pier exposed faceted flower heads and a bright cone with no reflection of the shaded roof.

The revision keeps the provisional 23 m by 24 m triangle, 15.4 m forehall depth, stair heights, access rules, post axes and overhead roof colour relationship [described in the original study](devi.md). Local changes address the visible joins. The masonry courses now return to their backing through short chamfers. Each granite slab meets the bed at four cut edges. The risers, lamp positions and walk heights are unchanged. Sampling along the height of the timber shafts improves indirect light interpolation. The closed fabric screen still indicates an unknown threshold.

The initial model represented a red unit as 0.58–0.67 m long by 0.178 m high. In the oblique test those units looked almost as wide as the front plinth. A [civil engineering reference from Bengaluru](https://github.com/bhargavchintam/elements-of-civil-engineering/blob/493cf705201429f30d8289557290fc997e0f10e4/README.md#L29-L40) describes a common 190 × 90 × 90 mm brick with a 10 mm mortar joint. The original IS 1077 document was inaccessible here. The revised study uses that example as a provisional module. It fits 28 courses from 4.2 m up to the existing 6.97 m cap. The final course is clipped where it meets the cap. The physical bed joint runs along each course. A filtered shader places the staggered vertical joints on the face and perturbs their normals. There is no local proof of the brick type, colour or bond.

The two shared [material sheets](../scripts/scans/catalog.json) supply [Rock Surface](https://polyhaven.com/a/rock_surface) and [Red Plaster Weathered](https://polyhaven.com/a/red_plaster_weathered) by Amal Kumar and [Granite Tile](https://polyhaven.com/a/granite_tile) by Charlotte Baglioni. Their colour variation, surface normals and roughness are representative samples. They do not identify specific stone or a quarry at this site. The two-metre rock image sets the broader grain. Granite crops representing about 43 cm of the scan supply fine variation on paving, layered independently of the geometry's joints. The application samples normal and roughness data in linear space. Filtering damps the smallest facets as they become subpixel.

## Transport study

[The export](../scripts/devicourt.mjs) saves indexed coordinates, normals, linear base colours and positions of 144 wicks across four fixed surface batches and one emitter list. The [CPU bake](../scripts/bake-devicourt.py) checks the export hash and traces visibility against those surfaces with Embree. Geometry outside the study area, loose flowers, flame shapes and vegetation are absent from the fixed occluder set. The map leaves the historical planting toggle and the live sky independent.

1. There are 529,920 plane samples, including guards, for paving, stair treads, front wall and soffit at 20 pixels per metre. A further 119,200 samples follow the indexed vertices of piers, lamps, door screen and smaller details. Vertex lookups use the same per-batch offsets verified during export.
2. For each receiver, 64 stratified cosine-weighted directions estimate sky access and near occlusion. Areas beyond the local mesh contribute a uniform sky or a dimmer ground return. Each facing wick within 12 m receives a separate visibility test. The inverse-square term softens at the source and tapers to zero from 9 to 12 m.
3. The diffuse solution propagates twice, with 32 then 16 cosine-weighted rays per receiver. A returning ray uses physical coordinates on large planes and barycentric interpolation on fine geometry. Averages of linear vertex colours stand in for diffuse reflectance. The shader evaluates the textured appearance at display resolution. These are relative illumination estimates. They cannot establish historical lux levels, weather or sun exposure.
4. Five 184 × 92 directional fields record the court around the tall lamps, smaller stands and central emblem. The CPU tracer omits metal during those queries to avoid starting inside a stand. The renderer uses the moving eye direction and separates daylight from wick light. The near-dish calculation samples three adjacent wick positions and an approximate luminous height. The fields have fixed origins and no global parallax correction. The horizon beyond the model remains analytic.
5. The lossless WebP contains reflected colour, direct exposure, wick response and local clearance in two halves, followed by the ten guarded directional fields. The renderer uses the site's live direct light and shadow pass. The day and night mix follows the existing 06:00 and 18:00 transitions. A scalar approximation of the light reflected from the illuminated approach follows the current solar elevation and incident colour. Filtered reflected light, softened wick response and small glows are appearance estimates. No photographed pixels or fixed solar angle enter the transport image.

The [transport check](../scripts/check-devicourt.py) samples four patches. These values are coefficients in the model, with independent scales. The inner ceiling receives essentially no direct sky. The front soffit still receives a red-channel diffuse return about 13 times that at the rear.

| Surface | Local bounds in metres | Sky access | Red channel after diffuse transfers | Wick field |
| --- | --- | ---: | ---: | ---: |
| Arrival paving | x −1 to 1, z 25 to 27 | 0.9602 | 0.0009 | 0.2508 |
| Covered paving | x −1 to 1, z 5 to 7 | 0.0715 | 0.0057 | 0.0329 |
| Front soffit | x −1 to 1, z 14.2 to 15 | 0.0043 | 0.0571 | 0.9200 |
| Rear soffit | x −1 to 1, z 0.6 to 1.4 | 0.0000 | 0.0045 | 0.0013 |

## Matched views

The cameras are authored inspection positions in metres. Each pair uses identical orientation, vertical field of view, hour, date and campus code at `ee13dd0`. All captures are synthetic, 1100 × 660 pixels, from the integrated Three.js viewer. The controls below compare two models and cannot establish a calibration to the physical building.

| Camera and hour | Eye and aim | Vertical angle | Earlier model | Revised model |
| --- | --- | --- | --- | --- |
| Approach at 09:00 | (3, 1.65, 30) to (0, 2.6, 14) | 53° | [Before](../renders/devi-detail/front-before.jpg) | [After](../renders/devi-detail/front-after.jpg) |
| Side wall at 11:00 | (13.65, 2.19, 7.6) to (8.78, 4.9, −1.54) | 54° | [Before](../renders/devi-detail/oblique-before.jpg) | [After](../renders/devi-detail/oblique-after.jpg) |
| Front pier at 09:00 | (−3.87, 2.17, 15.73) to (−2.2, 1.25, 13.02) | 42° | [Before](../renders/devi-detail/pier-before.jpg) | [After](../renders/devi-detail/pier-after.jpg) |
| Portico at 10:00 | (0, 2.28, 12.4) to (0, 2.2, 1) | 56° | [Before](../renders/devi-detail/portico-before.jpg) | [After](../renders/devi-detail/portico-after.jpg) |
| Lamp at 20:00 | (−5.17, 1.73, 21.3) to (−2.02, 1.44, 14.61) | 58° | [Before](../renders/devi-detail/night-before.jpg) | [After](../renders/devi-detail/night-after.jpg) |
| Roof at 15:00 | (5, 51, 24) to (0, 0, 1) | 54° | [Before](../renders/devi-detail/overhead-before.jpg) | [After](../renders/devi-detail/overhead-after.jpg) |

The [first diffuse pass](../renders/devi-detail/front-trial.jpg) improved the separation of rafters and the recesses below the plinths. It also darkened the posts and blurred grain along the approach. The next pass used the current sunlight to estimate reflected daylight, preserved more high-frequency texture at grazing angles and introduced five local metal reflections. [The lamp trial](../renders/devi-detail/night-trial.jpg) still showed fixed radial streaks. The revised shader computes their replacements from the nearest wicks and the moving eye. The bright lintel bands that incorrectly reflected open sky now take account of local exposure. The timber screen and decorated posts remain idealized.

[29 January 2010](../renders/devi-detail/2010-01-29.jpg) and [30 January 2010](../renders/devi-detail/2010-01-30.jpg) show the project date cut at the approach pose. The fallback before the cut is unbuilt ground. No claim follows about the construction state on either date. The date gate also checks that recent planting is absent.

### Geometry and route checks

The first-hit check uses 550 × 330 directions per pose and the four static meshes. It excludes moving objects, vegetation, free flowers, wick geometry and all other landmarks. Shared rays refer to directions hitting both meshes. Silhouette changes count all rays hitting just one mesh, divided by the entire grid.

| Camera | Shared rays | Changed silhouette | Median displacement | 95th percentile | 99th percentile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Approach | 101,164 | 0.0110% | 0 mm | 0 mm | 35.68 mm |
| Side wall | 104,625 | 0% | 0 mm | 33.02 mm | 44.62 mm |
| Portico | 181,500 | 0% | 0 mm | 4.88 mm | 38.63 mm |
| Pier | 170,966 | 0% | 0 mm | 0 mm | 2.11 mm |
| Roof | 35,246 | 0.0022% | 0 mm | 0 mm | 39.12 mm |

The side wall differences correspond mainly to the reduction in the old gap between the masonry face and backing. The fixed export grew from 45,597 to 57,541 triangles. Its sampled walking heights and all 144 wick positions remained byte-identical. The independent approach walk tested 1,273 positions with no collisions and a maximum single step of 18 cm. The isolated front test reported 163,410 submitted triangles in 21 calls including shadows. The distant camera fell to 610 triangles and 3 calls.

## Reproduction

Run inside the project checkout with the project Node packages, Chromium and Python environment. The two `--baseline` commands read the earlier model and, for the browser review, its transport map from Git revision `ee13dd0`. The other commands use the working tree. Both review commands use the current campus outside Devi. Changes elsewhere on the site can therefore affect the context of a later run.

```sh
node scripts/devicourt.mjs geometry --baseline
node scripts/devicourt.mjs geometry
OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/bake-devicourt.py
.venv/bin/python scripts/check-devicourt.py
node scripts/devicourt.mjs review --baseline
node scripts/devicourt.mjs review
node scripts/test-devi.mjs
node scripts/test-navigation.mjs
```

The bake writes `public/materials/devicourt.webp`. Regenerate it whenever positions, surface colours, indexing, batching or lamp locations change. The checked geometry digest is `18c4b8cd1bf65cebc6e6b31e6fe5bf48a3ce14fdcec0b41f0d784fa2789996d5`. The 960 × 1553 image from this run occupies 996,884 bytes, with SHA-256 `de0571d69eaed476bd734510dc988256853898cf6674599ba7f2bc79864f41b8`. The scripts save reviewed frames and camera records under `.cache/devicourt/`, with the reference run in its `baseline/` subdirectory.
