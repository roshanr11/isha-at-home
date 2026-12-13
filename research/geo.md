# Campus plan and visitor approaches

## Coordinate frame

The project uses the WGS84 grid point 10.9778° N, 76.7351° E as a fixed origin close to Dhyanalinga. This is a chosen numerical reference. It has no status as a monument or survey control. One model unit is one metre. X increases east, Z increases south and Y increases upward. The site floor is Y = 0. The [terrain study](terrain.md) explains how the surface and its estimated 477.10 m elevation zero are joined to the flat site.

[geo.ts](../src/geo.ts) uses the WGS84 meridional and prime vertical radii at the origin. One degree north maps to −110,614.55 m in Z and one degree east to 109,295.73 m in X. Linearization is appropriate at the scale of the campus. The scale along a parallel varies with latitude, so this projection should not be used to survey a regional trail. Azimuths in [landmarks.json](../data/landmarks.json) increase clockwise from true north. A model whose front is local +Z rotates about Y by 180° minus the bearing.

## Control points and provenance

I checked public sources on 14 December 2026 in India. The network proxy denied the OpenStreetMap API map request with HTTP 403. GitHub searches including “Coimbatore OSM”, “Isha Yoga Center”, “Isha campus coordinates” and “Dhyanalinga” initially led to two public secondary records. A second search located three downloadable snapshots, detailed below. They share a common OpenStreetMap lineage. Their agreement helps identify a coordinate or axis mistake but cannot establish survey accuracy.

| Public landmark | Reported WGS84 latitude, longitude | Model X, Z in metres | Basis |
| --- | --- | --- | --- |
| Dhyanalinga | 10.978067, 76.735315 | 23.5, −29.5 | Overpass bounding-box centre for [way 155640705](https://www.openstreetmap.org/way/155640705), also reported as the building centroid |
| Nandi | 10.9779753, 76.7360027 | 98.7, −19.4 | Monument [node 6027054256](https://www.openstreetmap.org/node/6027054256) |
| Spanda Hall | 10.979925, 76.736903 | 197.1, −235.1 | Second reported centroid |
| Bhiksha Hall | 10.981258, 76.737336 | 244.4, −382.5 | Third reported centroid |
| Information Center | 10.977239, 76.737505 | 262.9, 62.1 | Building pin. The location described as just inside Sarpa Vasal in a different account could be a different office. |

- [osm-anchor](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/prisma/seed.ts#L5-L14) explicitly attributes the four original building centroids to an August 2026 Overpass query. This dates the reported extraction. Each building's actual survey date is unknown.
- [osm-campus](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/tour.js) supplies approximate offsets from the dome and identifies two pedestrian ways. It combines open map data with artistic interpretation. Most other model pivots are inferred from relative placements. No roof tracings or satellite tiles were reused. The model places its dome 1 m south of its stated origin. We instead anchor the dome at the reported centroid. The other plan offsets were taken relative to that anchor. At the two overlapping controls, Spanda and Bhiksha, the resulting discrepancies are 0.72 m and 1.10 m after rounding. Neither distance measures accuracy against the ground.
- The aerial overview identified as `dh-campus-aerial` in [the photography register](../data/dhyanalinga-sources.json) was inspected visually only. The dome, paired roofs, two lobes of water, neighboring red-roofed complex and open ground toward Adiyogi are consistent with the broad arrangement. The photo's date, camera model and rights are unresolved. It is neither a measured plan nor a source of textures.
- [The geography source register](../data/geo-sources.json) pins the repositories and SHA-256 hashes of the consulted records. Historical records are linked separately. The generator reads the event confidence and sources from the current timeline. A dated event does not establish the age of every pathway or visible building part.

The coordinate precision retained here permits round-trip tests. It implies no comparable positional accuracy. Seven unlocated records retain null coordinates. The outdoor Adiyogi and the Adiyogi Alayam gathering hall have separate entries.

### Additional OSM records recovered on 14 December 2026 IST

Searches for “Tamil Nadu OSM temples” and “Coimbatore OSM” in GitHub project descriptions and READMEs led to a water atlas, a monument inventory and a temple inventory. All three offer cached OpenStreetMap results without login. The direct OpenStreetMap map request remained unavailable. The sources have independent publishers and shared map ancestry. Repeated coordinates establish consistency with the map, without supplying a second field observation.

| Register ID and reproducible source | What was read | Application |
| --- | --- | --- |
| [osm-ponds](https://github.com/bytamilan/waterbody-atlas/blob/301b5bb0a42ab7002296835dfaa05c33e38ac54f/viewer/data/districts/coimbatore.geojson) | Waterbody Atlas, raw district layer from Overpass. The [index](https://github.com/bytamilan/waterbody-atlas/blob/301b5bb0a42ab7002296835dfaa05c33e38ac54f/viewer/data/index.json) dates its generation to 30 August 2026. | Two unnamed polygons between Nandi and Suryakund. Their position and pairing agree with the photographs. The script omits the separate merged census product. |
| [osm-nandi](https://github.com/dineshrajdhanapathyDD/HeritageTrail-India/blob/88a09d9c346fdb5d2e654c6d7a1e7a0a3b7cd187/data/raw/tamil-nadu/osm-overpass/sites.json#L849-L858) | HeritageTrail India, archived Overpass response for monuments. Database base time 30 October 2026. | Nandi moved about 0.8 m west to the named node. The catalogue describes its own record as unverified. The map supplies no orientation or installation date. |
| [osm-shrines](https://github.com/Udhayan26/south-india-temples/blob/7896d750ab51a84db7416824853252d063e6a651/data/raw/osm/IN-TN/1819317.csv) | South India Temples, raw Coimbatore table dated 21 November 2026. The [collector](https://github.com/Udhayan26/south-india-temples/blob/7896d750ab51a84db7416824853252d063e6a651/temples/osm.py#L120-L146) uses Overpass centre tags for ways. | Only single-source OSM rows for five public features. The combined catalogue, generated links and inferred religious labels are excluded. |

The [small source extract](../data/osm-sample.json) contains exactly the two polygon rings and six named positions. Dhyanalinga matches the original anchor within coordinate rounding. The [Linga Bhairavi](https://www.openstreetmap.org/node/6027054271) and [Chandra Kund](https://www.openstreetmap.org/node/6027054273) points are 3.03 m and 2.04 m from the model pivots. A point label cannot identify the join between the shrine and forehall. The [Suryakund](https://www.openstreetmap.org/node/6027054255) pin lies 32.49 m from the model pivot, close to the western colonnade. Moving the 74 m wide structure to this pin would place it across the water. The model retains its existing centre pending a footprint. [Naga Shrine](https://www.openstreetmap.org/node/6027054252) lies east of the Suryakund pin. Its spatial relationship to the building is unresolved, so the point remains a research record only. All quoted distances are between datasets.

## Connections and confidence

The [route data](../data/routes.json) represent a contemporary walk study. The two pedestrian paths follow secondary representations of [way 1532382010](https://www.openstreetmap.org/way/1532382010) and [way 1532382011](https://www.openstreetmap.org/way/1532382011). The south promenade follows [way 553623269](https://www.openstreetmap.org/way/553623269). See the [survey and map](survey.md) for the inferred fork, land cover and unsupported earlier ground conditions. Widths, the road crossing at Sarpa Vasal and connections within the precinct are illustrative. No way has been independently checked for current access, detours or legal visitor use. Do not use the study to navigate the physical site.

| Centerline | Modeled length |
| --- | ---: |
| Sarpa Vasal to the Adiyogi plaza edge by the west branch | 723 m |
| Eastern branch between the two junctions | 434 m |
| Sarpa Vasal to the Nandi court | 231 m |
| Southern branch to Linga Bhairavi | 102 m |
| Nandi court across the ponds to Suryakund | 90 m |
| Nandi court toward Spanda Hall | 201 m |
| Branch to Chandrakund | 38 m |
| Northern branch toward Bhiksha Hall | 257 m |
| South promenade along the grounds | 415 m |

These are lengths of polylines rounded to the nearest metre. They do not include walking within courtyards. Points shared by different lines form the 64 nodes of a single connected graph. Only the endpoints and bends of each line are represented. The context test checked 24,989 centerline samples at intervals no larger than 10 cm against the eight context structures. A separate integrated navigation test checked the same positions against the full world collision and height functions. The largest step in the modeled ground height was 6 cm. The [branch study](survey.md) also checks the four-metre-wide corridor at five lateral offsets. None of these checks verifies real-world access or conditions.

## Exterior studies

Spanda Hall and Adiyogi Alayam appear by the March 2018 archive, as discussed in [the historical record](history.md). Their opening dates are unresolved. The other six structures in [campus.ts](../src/campus.ts) and the Spanda garden study appear only in the present snapshot. All building heights, internal clearances, setbacks, decorative motifs and vegetation placements below are interpretive. Some roof and wall descriptions come from `osm-campus` and `tour-locales`, two parts of the same secondary publication.

| Component | Evidence used | Important limits |
| --- | --- | --- |
| Ponds | Two OSM pond polygons, low bridge photograph and elevated court view | OpenStreetMap controls the banks. The 22 m crossing, split decks and 1.43 m maximum deck elevation are interpretations. A further circular pool remains unresolved. |
| Sarpa Vasal | Stepped granite and rubble, brick edging, a terracotta arch and black cobra | The arch radius, wall length and serpent position are hypotheses. A centerline through the opening leaves clear space between the piers. |
| Suryakund | Columned mandapam, raised barrel vault, reported 74 m overall scale | Exterior envelope only. Neither below-ground water nor stair levels are rendered. The same secondary source calls the sun bronze in a code note and copper in its English narrative. The model uses a warm metal material. |
| Chandrakund | Brick entrance, steel grate roof, two stone turtles | Approximate canopy. The descent and private bathing interior are omitted. |
| Spanda Hall | Low hipped metal roof, ridge skylight and square posts. The aerial overview suggests a blue cast | Hall and garden areas are ambiguous. The building envelope is inferred. |
| Adiyogi Alayam | Pale arched roof, wide opening, reported 82,000 sq ft | Approximate 86 m square mass. Column carving and exact bay rhythm remain unresolved. |
| Sadhana halls | Two-storey exterior, repeated small barrel vaults, east colonnade | Inferred number and dimensions of bays. No private interior modeled. |
| Bhiksha Hall | Approximate 62 × 52 m hall and south porch | Simple envelope on a reported centroid. No interior or dining layout is claimed. |

### Render review

The earliest [bridge and gate captures](../renders/context/) use isolated context geometry, identical cameras and a neutral test floor. The first render produced orange bridge rails from a clay-coloured plaster texture. The secondary description calls the bridge white. The corrected material uses a pale granite texture. Lower normal strength and higher water roughness reduced repetitive glints, and planting breaks up the banks. The gate pass restored contrast to the serpent hood and added vegetation around the wings. These changes were inspected in Chromium at 800 × 500 using software WebGL. At that stage no independent ground-level photograph was available for either camera. The revised pond study below supersedes that comparison.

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

The first command regenerates the inventory and route data from the listed control points, offsets, selected shape notes and current event metadata. The second checks 625 projection round trips, source identifiers, axis relationships, rounded offsets and graph connectivity. The third starts a temporary Vite server, renders seven views to `.cache/review-*.png`, tests the bridge height and checks route clearance. It also samples a water location and a gate pier to verify that the collision tests can reject a position. The fourth command checked 29 cameras across 29 dates, 72 before/after collision probes, five raised surface points and both banks. Fly views are checked for altitude and valid framing only. Walk views must have a clear position and eye level between 1.4 and 2 m above the rendered surface height.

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

Map information © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The OSM-derived geographic database in `data/osm-sample.json`, `data/landmarks.json`, `data/plan.json` and `data/routes.json`, including its regeneration inputs, is provided under ODbL 1.0. Keep the attribution visible with maps and make the derived database available on redistribution under those terms. Geographic offsets were consulted via sadhgurum's Isha Yoga Center 3D Virtual Tour, © 2026 sadhgurum. The [MIT notice](isha-tour-MIT.txt) is included. No source imagery, tour mesh, application logic or externally rendered tile is packaged here.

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

The aerial overview (`dh-campus-aerial`) and secondary descriptions (`osm-campus`, `tour-locales`) support the broad forms described above. This first comparison preceded the two views of the ponds detailed below. No ground photograph of Sarpa Vasal was recovered. Individual paving joints, roof seams, weathering, wing recesses and planting are illustrative. These tests leave the underlying location, geometry and date confidence unchanged.

### Revised Lotus ponds and Nandi court, 14 December 2026 IST

Two photographs supersede the earlier interpretation of a single waist-shaped pool with a solid white balustrade. The [low view](https://github.com/prakr/wedding_nov_coimbatore/blob/3ab1f3b1ca1968281e4d5c34ff870d26a024a2f9/assets/images/isha4.jpg) shows a thin dark rail, a curved light deck, flowering aquatic plants, palms, a pale colonnade and a wooded ridge. The [elevated view](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/ashram-velliangiri.jpg) shows a central slot, paved banks, a contrasting curved court around Nandi and a colonnade on axis. The latter view appears to look west from the Suryakund side. The archive commits date the files to at least 11 February and 24 October 2026 IST respectively. Both exposure dates remain unknown. Their original photographers and reuse permissions are unresolved. This comparison uses visual observations and supplies links. All published project frames are renders.

The district layer contains [way 640475162](https://www.openstreetmap.org/way/640475162) with 12 edges on the south and [way 640475164](https://www.openstreetmap.org/way/640475164) with 14 edges on the north. Local plane areas are about 1,125 m² and 1,104 m² respectively. The source atlas's hectare fields suggest 1,132 m² and 1,111 m². The model computes areas from coordinates in the same WGS84 frame as the routes. The [mesh test](../scripts/test-campus.mjs) sums the areas of the rendered surface triangles, which totalled 2,228.211 m². The [coordinate test](../scripts/test-geo.mjs) independently sums the signed polygon areas, agreeing within 0.01 m². These decimal places describe numerical consistency only. Segment straightness, map precision and water level in any particular season remain uncertain.

The earlier bridge centre lay within 15 cm of the northern polygon. About 35 m of the former Sarpa approach fell inside the mapped southern pond. The navigation script reproduces this comparison using the affected vertices from the earlier route, with midpoint samples at intervals of at most 2 cm. The revised bridge centre lies 0.3 m farther west and 2.5 m farther south. A 22 m span with two approximately 1.73 m decks, a 0.72 m slot and a rise of 1.36 m above the 7 cm deck are modeling assumptions. A common projected outline controls the two surfaces, banks, map and movement. The [navigation test](../scripts/test-navigation.mjs) checked 1,009 bank samples in present and early states, both decks at 10 cm intervals and a 40 m straight walk from the Lotus ponds camera. It rejected the central opening. The closest sampled route centre was 1.45 m from mapped water on the crossing and 5.89 m on the revised Sarpa path. The route uses the northern deck. The secondary account and the low image support the possibility of a crossing, while a transverse bar in the elevated view leaves access uncertain. The virtual route grants no access at the physical site.

| Locked camera | Before | First correction | Revised | Inspection |
| --- | --- | --- | --- | --- |
| Overhead, 850 × 680 | [Plan](../renders/context/2026-12-14-ponds-plan-before.png) | [Mapped banks](../renders/context/2026-12-14-ponds-plan-pass1.png) | [Revised plan](../renders/context/2026-12-14-ponds-plan-after.png) | The old shore was too short east to west and left the southern approach crossing the water. The west apron of Suryakund now ends short of the two banks. |
| Crossing, 850 × 530 | [Pale parapets](../renders/context/2026-12-14-ponds-crossing-before.png) | [Twin decks](../renders/context/2026-12-14-ponds-crossing-pass1.png) | [Revised approach](../renders/context/2026-12-14-ponds-crossing-after.png) | The shifted crossing is now right of this original camera axis. The default walk preset has moved to the northern deck axis. |
| Court, 1000 × 570 | [Initial](../renders/context/2026-12-14-ponds-court-before.png) | [First paving](../renders/context/2026-12-14-ponds-court-pass1.png) | [Colonnade and court](../renders/context/2026-12-14-ponds-court-after.png) | An oval ground treatment, pale paving and palms replace the angular path through open lawn. The final view here includes the concurrent facade study. |
| Oblique bank, 850 × 530 | [Initial](../renders/context/2026-12-14-ponds-bank-before.png) | [Planting overlap](../renders/context/2026-12-14-ponds-bank-pass1.png) | [Revised apron](../renders/context/2026-12-14-ponds-bank-after.png) | The first planting reached into the applied paving near the eastern bank. Shortening the assumed apron preserves the mapped edge and a strip for the planted margin. |

The [capture script](../scripts/capture-ponds.mjs) fixes each lens and light for before/after review. These four poses test changes in the application. The separate facade study uses its own lens and framing for comparison to the elevated photograph. The photographs influenced the modeling. Neither supplies an independent test. The low view shows a robed sculpture whose exact location could not be established. It remains omitted. The [Spanda garden photo](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/public/images/ashram/spanda-hall.jpg) from the same repository as the elevated image also shows open pavilions and a path through a lawn. An [archive caption](https://github.com/neelmani07/isha-sangha-frontend/blob/c1b35c52a35b2b0096e0e23ccbe10a88c82bfd3c/src/content/sitePhotos.ts#L71-L75) names the Spanda garden. The [shelter study](spanda-bays.md) uses an illustrative position on the lawn. No pavilion coordinates have been recovered.

Replay from the checkout root. The first command verifies the two district tables, atlas index and monument snapshot against four SHA-256 digests before checking the stored reduction. The stored reduction is sufficient for offline builds. To replay from existing files, append `--from-dir .cache/osm` after saving those four source files by their original basenames.

```sh
python3 scripts/extract-osm.py --check
node scripts/generate-geo.mjs
node scripts/test-geo.mjs
node scripts/test-navigation.mjs
node scripts/test-campus.mjs
node scripts/capture-ponds.mjs review
```

## Revisions from the dated views

The [dual opening study](sarpa.md) supersedes the single-opening gateway in the earlier overview and the earlier statement that no ground photograph was known. Both modern walks now begin 3 m off the centre of the gate in the same clear passage. The estimated opening width reflects a human-height camera assumption. The OSM road observations are unchanged. The [pond review](pond.md) separates the wet bank, reflected surface and the pale crossing. Both inventories remain tied to the contemporary context layer.
