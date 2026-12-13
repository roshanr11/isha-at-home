# Campus plan and visitor approaches

## Coordinate frame

The project uses the WGS84 grid point 10.9778° N, 76.7351° E as a fixed origin close to Dhyanalinga. This is a chosen numerical reference. It has no status as a monument or survey control. One model unit is one metre. X increases east, Z increases south and Y increases upward. The site floor is Y = 0. The [terrain study](terrain.md) explains how the surface and its estimated 477.10 m elevation zero are joined to the flat site.

[geo.ts](../src/geo.ts) uses the WGS84 meridional and prime vertical radii at the origin. One degree north maps to −110,614.55 m in Z and one degree east to 109,295.73 m in X. Linearization is appropriate at the scale of the campus. The scale along a parallel varies with latitude, so this projection should not be used to survey a regional trail. Azimuths in [landmarks.json](../data/landmarks.json) increase clockwise from true north. A model whose front is local +Z rotates about Y by 180° minus the bearing.

## Control points and provenance

I checked public sources on 14 December 2026 in India. The network proxy denied the OpenStreetMap API map request with HTTP 403. GitHub searches including “Coimbatore OSM”, “Isha Yoga Center”, “Isha campus coordinates” and “Dhyanalinga” led to two public secondary records. They share a common OpenStreetMap lineage. Their agreement helps identify a coordinate or axis mistake but cannot establish survey accuracy.

| Public landmark | Reported WGS84 latitude, longitude | Model X, Z in metres | Basis |
| --- | --- | --- | --- |
| Dhyanalinga | 10.978067, 76.735315 | 23.5, −29.5 | Reported building centroid used as the local anchor |
| Spanda Hall | 10.979925, 76.736903 | 197.1, −235.1 | Second reported centroid |
| Bhiksha Hall | 10.981258, 76.737336 | 244.4, −382.5 | Third reported centroid |
| Information Center | 10.977239, 76.737505 | 262.9, 62.1 | Building pin. The location described as just inside Sarpa Vasal in a different account could be a different office. |

- [osm-anchor](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/prisma/seed.ts#L5-L14) explicitly attributes those four building centroids to an August 2026 Overpass query. This dates the reported extraction. Each building's actual survey date is unknown.
- [osm-campus](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/tour.js) supplies approximate offsets from the dome and identifies two pedestrian ways. It combines open map data with artistic interpretation. All other numeric site positions are inferred from relative placements. No roof tracings or satellite tiles were reused. The model places its dome 1 m south of its stated origin. We instead anchor the dome at the reported centroid. The other plan offsets were taken relative to that anchor. At the two overlapping controls, Spanda and Bhiksha, the resulting discrepancies are 0.72 m and 1.10 m after rounding. Neither distance measures accuracy against the ground.
- The aerial overview identified as `dh-campus-aerial` in [the photography register](../data/dhyanalinga-sources.json) was inspected visually only. The dome, paired roofs, two lobes of water, neighboring red-roofed complex and open ground toward Adiyogi are consistent with the broad arrangement. The photo's date, camera model and rights are unresolved. It is neither a measured plan nor a source of textures.
- [The geography source register](../data/geo-sources.json) pins the repositories and SHA-256 hashes of the two files consulted. Historical records are linked separately. The generator reads the event confidence and sources from the current timeline. A dated event does not establish the age of every pathway or visible building part.

Six decimal places in latitude/longitude preserve the source precision for control points and round-trip positions for other sites. They imply no comparable positional accuracy. Seven unlocated records retain null coordinates. The outdoor Adiyogi and the Adiyogi Alayam gathering hall have separate entries.

## Connections and confidence

The [route data](../data/routes.json) represent a contemporary walk study. The western pedestrian path follows a secondary representation of [way 1532382010](https://www.openstreetmap.org/way/1532382010) and the south promenade follows [way 553623269](https://www.openstreetmap.org/way/553623269). Widths, the road crossing at Sarpa Vasal and connections within the precinct are illustrative. No way has been independently checked for current access, detours or legal visitor use. Do not use the study to navigate the physical site.

| Centerline | Modeled length |
| --- | ---: |
| Sarpa Vasal to the Adiyogi plaza edge | 721 m |
| Sarpa Vasal to the Nandi court | 233 m |
| Southern branch to Linga Bhairavi | 102 m |
| Nandi court across the ponds to Suryakund | 88 m |
| Nandi court toward Spanda Hall | 201 m |
| Branch to Chandrakund | 38 m |
| Northern branch toward Bhiksha Hall | 257 m |
| South promenade along the grounds | 415 m |

These are lengths of polylines rounded to the nearest metre. They do not include walking within courtyards. Points shared by different lines form the 52 nodes of a single connected graph. Only the endpoints and bends of each line are represented. The context test checked 20,610 centerline samples at intervals no larger than 10 cm against the eight context structures. A separate integrated navigation test checked the same positions against the full world collision and height functions. The largest step in the modeled ground height was 7 cm. Neither check verifies real-world access, path edges, foliage clearance or conditions on the ground.

## Exterior studies

Spanda Hall and Adiyogi Alayam appear by the March 2018 archive, as discussed in [the historical record](history.md). Their opening dates are unresolved. The other six structures in [campus.ts](../src/campus.ts) and the Spanda garden study appear only in the present snapshot. All building heights, internal clearances, setbacks, decorative motifs and vegetation placements below are interpretive. Some roof and wall descriptions come from `osm-campus` and `tour-locales`, two parts of the same secondary publication.

| Component | Evidence used | Important limits |
| --- | --- | --- |
| Ponds | Aerial overview, bridge alignment and description of a white arched bridge over a narrow waist | Two-lobed mathematical shoreline. Bridge span 22 m and deck height 1.43 m are design assumptions. The walking surface and water collision share coordinates. The northern circular pool remains unresolved. |
| Sarpa Vasal | Stepped granite and rubble, brick edging, a terracotta arch and black cobra | The arch radius, wall length and serpent position are hypotheses. A centerline through the opening leaves clear space between the piers. |
| Suryakund | Columned mandapam, raised barrel vault, reported 74 m overall scale | Exterior envelope only. Neither below-ground water nor stair levels are rendered. The same secondary source calls the sun bronze in a code note and copper in its English narrative. The model uses a warm metal material. |
| Chandrakund | Brick entrance, steel grate roof, two stone turtles | Approximate canopy. The descent and private bathing interior are omitted. |
| Spanda Hall | Low hipped metal roof, ridge skylight and square posts. The aerial overview suggests a blue cast | Hall and garden areas are ambiguous. The building envelope is inferred. |
| Adiyogi Alayam | Pale arched roof, wide opening, reported 82,000 sq ft | Approximate 86 m square mass. Column carving and exact bay rhythm remain unresolved. |
| Sadhana halls | Two-storey exterior, repeated small barrel vaults, east colonnade | Inferred number and dimensions of bays. No private interior modeled. |
| Bhiksha Hall | Approximate 62 × 52 m hall and south porch | Simple envelope on a reported centroid. No interior or dining layout is claimed. |

### Render review

The [bridge and gate captures](../renders/context/) use isolated context geometry, identical cameras and a neutral test floor. The first render produced orange bridge rails from a clay-coloured plaster texture. The secondary description calls the bridge white. The corrected material uses a pale granite texture. Lower normal strength and higher water roughness reduced repetitive glints, and planting breaks up the banks. The gate pass restored contrast to the serpent hood and added vegetation around the wings. These changes were inspected in Chromium at 800 × 500 using software WebGL. No independent ground-level photograph was available for either camera. The captures test legibility and free space, not photographic agreement.

### Spanda Hall review, 14 December 2026 in India

In the full application, [the first view](../renders/context/2026-12-14-spanda-before.png) showed a plain dark wall behind the colonnade, a smooth roof and dry ground between the steps and the route. The route endpoint falls at local X 0.39 m, Z 61.30 m. The lower step lies near Z 30.4 m. [The revised view](../renders/context/2026-12-14-spanda-after.png) uses an illustrative straight apron to bridge this gap, with lawn, side planting and stone edging. Roof seams and timber framing around the shaded glazing help separate the surfaces from a distance. A second pass softened the lawn colour and added edge shade. Descriptions of the timber-framed doors, metal hip roof, stone path and lawn come from the `osm-campus` Spanda notes. The number of bays, finish, planting and exact path alignment are inferred. The secondary source also mentions pavilions and a pond. Their locations need better evidence.

Both images use application viewpoint 13 at 10 am, a 54° vertical field of view, 800 × 500 pixels and software WebGL. Run `node scripts/test-campus.mjs --views=13` for the same application camera with the controls hidden. It writes `.cache/campus-camera-13.png`. The geometry and shading changes leave walking boundaries intact. The garden is a visual surface overlay and is excluded from the measured route lengths.

## Reproduce and verify

Run from the checkout root with Node 24, the locked packages and Chromium.

```sh
node scripts/generate-geo.mjs
node scripts/test-geo.mjs
node scripts/test-campus.mjs
node scripts/test-navigation.mjs
```

The first command regenerates the inventory and route data from the listed control points, offsets, selected shape notes and current event metadata. The second checks 625 projection round trips, source identifiers, axis relationships, rounded offsets and graph connectivity. The third starts a temporary Vite server, renders seven views to `.cache/review-*.png`, tests the bridge height and checks route clearance. It also samples a water location and a gate pier to verify that the collision tests can reject a position. The fourth command checked 19 cameras across 15 dates, 68 before/after collision probes and four raised surfaces. Fly views are checked for altitude and valid framing only. Walk views must have a clear position and eye level between 1.4 and 2 m above the rendered surface height.

To verify against current OSM data when the platform allows the required destination, request a small extract once. The optional parser was tested on synthetic XML only.

```sh
mkdir -p .cache
curl -fSL -A 'IshaAtHome-geometry-review/1.0' \
  'https://api.openstreetmap.org/api/0.6/map?bbox=76.733,10.961,76.745,10.984' \
  -o .cache/visitor-area.osm
python3 scripts/audit-osm.py .cache/visitor-area.osm
```

The parser reports named candidates, offsets of bounding-box centers, edit timestamps and path tags. Manually resolve name matches, check the feature geometry and review path restrictions before changing the model. An edit timestamp does not date construction. Record additional permission-cleared images of the gate, bridge and hall facades. Match elevation and orientation to separate street-level photographs before changing their present confidence.

## Attribution and reuse

Map information © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The OSM-derived geographic database in `data/landmarks.json` and `data/routes.json`, including its regeneration inputs, is provided under ODbL 1.0. Keep the attribution visible with maps and make the derived database available on redistribution under those terms. Geographic offsets were consulted via sadhgurum's Isha Yoga Center 3D Virtual Tour, © 2026 sadhgurum. The [MIT notice](isha-tour-MIT.txt) is included. No source imagery, tour mesh, application logic or externally rendered tile is packaged here.

## Lotus ponds

The [first bridge view](../renders/2026-12-14/ponds-before.png) had flat green banks of water and bright patches with little connection to overhead geometry. The [second view](../renders/2026-12-14/ponds.png) uses the Three.js planar reflector with a local reflected camera and two procedural normal scales. The nearby colonnade and palms now shift across the water as the viewer moves. A simpler normal-mapped surface takes over at roughly 69 m. This improves the appearance of water without adding any geographic evidence for the modeled pool outline or bridge. The still surface, colour, plants, parapet and paving are illustrative.

### Bridge, roof and gate review, 14 December 2026 in India

These comparisons use the application cameras at 800 × 500 pixels in Chromium with software WebGL. Run `node scripts/test-campus.mjs --views=10,12,11` to regenerate the current views in `.cache/campus-camera-*.png`. The shared vegetation changed during this review, so the pairs also show a new canopy and ground cover.

| Camera and simulated local time | Initial frame | Revised frame | Visible correction |
| --- | --- | --- | --- |
| 10 · Lotus ponds, 8 am | [Before](../renders/context/2026-12-14-bridge-before.png) | [After](../renders/context/2026-12-14-bridge-after.png) | A continuous arched deck and bevelled pale rails replace the stepped joints. Paving now runs continuously over the arch. The foot of the parapet darkens where it meets the raised curb. |
| 12 · Suryakund, 10 am | [Before](../renders/context/2026-12-14-vault-before.png) | [After](../renders/context/2026-12-14-vault-after.png) | Roof planes meet at the hips. A visible gap at the rear and a beam protruding through the tiles have been closed. The faceted barrel now has a continuous curve with narrow ribs and variation in the finish. |
| 11 · Sarpa Vasal, 9 am | [Before](../renders/context/2026-12-14-gateway-before.png) | [After](../renders/context/2026-12-14-gateway-after.png) | Shallow recesses in the stepped wings and a shaded threshold separate masonry from piers. The black hood remains visible against the opening. |

The bridge follows the existing 1.36 m rise above a 7 cm deck. No walking boundary changed. The first planting pass read as a dark solid line along both sides of the approach. The final grass is shorter, sparser and more widely scattered. Each patch uses a seeded texture and receives light from above, with a distance cutoff for the small blades.

The aerial overview (`dh-campus-aerial`) and secondary descriptions (`osm-campus`, `tour-locales`) support the broad forms described above. The photographs needed to check these ground-level perspectives are still missing. Individual paving joints, roof seams, weathering, wing recesses and planting are illustrative. These tests leave the underlying location, geometry and date confidence unchanged.
