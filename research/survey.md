# The two Sarpa Vasal approaches

The present-day study now shows two paths from the road crossing toward Adiyogi. The eastern branch follows nine secondary OpenStreetMap control points. Its first 43.8 m are inferred. A mapped open ground, parking area and northern orchard also alter the scene. All four changes belong only to the latest context layer. There is no new date for construction or public access.

![North-up plan showing the paths, unverified road crossing and statistical cell boundary](survey-plan.svg)

The overview shows the regional boundary and the disputed southern orchard. The detail shows the gap between the mapped east path and the crossing in the model. The road centreline, six small building footprints and southern parcel appear here for review only. This is a reconstruction study. Do not use it for directions.

## What the geometry supports

The [geographic register](../data/geo-sources.json) identifies the dome reference and the [secondary OpenStreetMap offsets](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/tour.js#L248-L278). The [survey register](../data/survey-sources.json) adds the imagery provenance check, separate footprint file and three regional classification products. All input files and byte ranges have SHA-256 checksums.

- The western way 1532382010 and eastern way 1532382011 meet at local X 533.5, Z 452.5 m. Sampling the original eastern centreline every 10 cm gives a median separation of 8.97 m from the west line. The middle half lies between 7.81 and 9.69 m. Their distinct courses merit separate paths.
- The raw 449.0 m eastern line ends at the centre of Narasipuram Road, 18.1 m from the western endpoint. Extending it directly across the road would imply a second crossing. The modeled branch starts at the existing shared point X 219.5, Z 166.5 m. A 43.8 m straight connection to the next east control yields 434.1 m in total. The corresponding western branch measures 430.0 m. Neither centreline enters the [parking parcel](https://www.openstreetmap.org/way/640475151). The raw line stays at least 3.78 m away. The inferred connection grazes a corner, with 113 of 4,343 samples within 2 m. The assumed four-metre width therefore shares a short strip of the parking margin. This is an unresolved junction.
- Retain Dhyanalinga's 97.24° bearing. The line from the modeled dome to the mapped Nandi point runs at 97.65° across 75.9 m. The pond centre and Suryakund model pivot give 98.40° and 97.70°. The latter two are partly dependent on the existing axis. No independent position measurement warrants rotating the complex.
- Retain Adiyogi at 180°. The straight promenade leg projects south at 181.07°. Its extension misses the sculpture pivot by 1.89 m in X. A 60 m segment on the service road behind the sculpture has a southward normal at 180.95°. These agree at the scale of metre-rounded offsets. Roads give weak evidence for the precise alignment of the sculpture.

### Buildings left unresolved

The opening section of the [footprint file](https://github.com/sadhgurum/isha-tour/blob/8bebdcdd4e1d4c55d083ce67f398fefa4ab0f937/src/building-footprints.js#L5-L241) names individual OSM ways. The file mixes sources. The parser reads only the expressly attributed OSM section and excludes the image-derived roof sections. The dimensions below bound the reported ground polygons using the smallest rectangle aligned with a polygon edge. These numbers inherit the map's rounding.

| Way | Local X, Z midpoint in m | Bounding sides in m | Polygon area in m² |
| --- | ---: | ---: | ---: |
| 640475144 | 236.5, 337.0 | 12.0 × 9.0 | 98 |
| 640475153 | 370.5, 156.5 | 36.5 × 10.9 | 372 |
| 640475155 | 409.0, 164.0 | 33.3 × 11.4 | 351.5 |
| 1530839542 | 480.0, 689.5 | 13.3 × 10.2 | 128.5 |
| 1530839543 | 477.5, 678.5 | 13.2 × 10.2 | 122.5 |
| 1530839553 | 309.5, 278.0 | 13.0 × 11.1 | 114.5 |

No verified name, facade, roof height, exposure date or visitor function links those outlines to the principal halls. The 50 m grid below returns built-up labels at Bhiksha Hall in all eight years, mixed labels at Spanda and barren at the Alayam pivot. The pond is also classified as built-up in every year. This demonstrates the danger of identifying a hall or measuring an individual building from these cells. Existing hall positions and dimensions remain estimates.

## Testing the planting against regional observations

The public [Coimbatore classifications](https://github.com/Sathyavelalar/LCLU-Classification/blob/b9b3bd7fe94f09966217bd1bca6ebec048ba3e6d/Coimbatore_LULC/Code.txt) combine Sentinel-1, Sentinel-2, SRTM and Dynamic World training labels. The eight GeoTIFFs share a WGS84 grid with local spacing of 49.09 × 49.68 m. The table counts cells whose centres lie inside the listed parcels or old rectangular study sectors. Each cell contributes eight annual classifications for 2019–2026. These are repeated observations from one workflow. Each annual model is trained separately. The last interval ends before September.

The [2020 coconut labels](https://github.com/Athithiyanmr/coconut_verification_tool/blob/b776277773cd98a276b42c85acbd8bf2642cf1e0/README.md) are a second thematic product derived from Sentinel-2. Their application seeks visual verification. The labels have about 20 m nominal resolution and share some source imagery with the first study. A five-metre quadrature grid estimates aggregate overlap. This spacing controls numerical integration only. The classification cannot identify a specific tree. No third-party basemap, map tile or reviewer submission was accessed.

| Sector | Area or X, Z limits in m | Tree observations | Approximate candidate coconut area | Decision |
| --- | --- | ---: | ---: | --- |
| [Northern orchard 1532382029](https://www.openstreetmap.org/way/1532382029) | 4.32 ha | 135 / 144 | 1.88 ha | A mixed orchard with palm rows |
| [Southern parcel 1532382013](https://www.openstreetmap.org/way/1532382013) | 5.46 ha | 30 / 192 | 0 ha | Withhold |
| Old north extension | 460–623, −307 to −87 | 33 / 96 | 0.28 ha | Remove the unsupported regular extension |
| Old western planting | 54–174, 245–553 | 135 / 144 | 0.90 ha | Retain the illustrative western stand |
| Old eastern planting | 785–935, 134–695 | 2 / 264 | 0 ha | Remove the rectangle of 684 palms |
| [Nalanda Ground 639660570](https://www.openstreetmap.org/way/639660570) | 2.52 ha | 0 / 88 | — | Clear 217 generated stems and suggest open turf |
| Sarpa Vasal parking | 0.75 ha | 0 / 24 | — | Clear the parking polygon and show worn ground |

The [registered parcels](../data/plan.json) contain only the three retained OSM outlines. Candidate coconut label 2999 covers 2.04 ha in all, roughly 1.88 ha within the northern polygon. It supports the presence of palms in that area. The row spacing, precise crop mix, ground finish, turf colour and number of trees remain illustrative. Parking has no vehicles, markings or structures. The labels give no basis for specifying asphalt or an operating layout.

The model plants 398 stems inside the orchard boundary, including 340 palm silhouettes. Nearby 3D trees and the distant silhouette batch are filtered separately. The older grid used illustrative rectangles extending across unrelated areas. Its western stream and the woodland margin now start from saved random states so changing today's crops cannot relocate the older forest. The 305 western positions and all six tested buffers of the 4,030 earlier stems match their pre-change SHA-256 values. Contemporary canopy falls from 3,853 stems to 2,673.

## The eastern ground before 2017

[India Under Hexagon](https://github.com/india-hex/India_Hex/blob/b097dc23b8ea047dc1e532c2c046d471adefc92c/config.json) publishes H3 resolution 8 summaries of GHSL built-up surface and Hansen Global Forest Change. The script reads the variable metadata and index, locates parent 846033bffffffff and verifies just the corresponding byte slices. Each cell is about 75.04 ha. The quantization interval is 0.4 percentage points. Cells combine many sites, vegetation types and roads.

| Cell and model controls | GHSL 2015 | GHSL 2020 | GHSL 2025 | Hansen canopy ≥10% in 2016 |
| --- | ---: | ---: | ---: | ---: |
| 886033b731fffff · Dome, Sarpa, Adiyogi | 3.6% | 5.6% | 7.6% | 20.4% |
| 886033b739fffff · Yogeshwar and southern grounds | 1.2% | 2.8% | 3.6% | 0.4% |
| 886033b735fffff · Spanda and Bhiksha | 4.0% | 6.4% | 6.8% | 2.8% |

The modeled Adiyogi pivot is just 4.55 m inside one cell. Yogeshwar lies about 16.98 m into its neighbour. A modest registration error can change the sculpture's cell. The southern cell has little reported forest in 2012, 2015 and 2016 and a lower built share in 2015 than 2020. This supports caution about dense forest in that general approach. It cannot establish a field boundary, a particular crop, a path, a clearing event or the time that a structure appeared. No change to the earlier scene is justified.

## Camera and movement checks

All frames use the live scene at 900 × 540, 10 am in December. The visibility gate uses the existing current-context date. The day before that gate remains a reconstruction with unresolved areas. The absence of paths on that date denotes the evidence limit.

| Camera | Before | Revised | Observation |
| --- | --- | --- | --- |
| East approach | [Single line](../renders/survey/east-before.jpg) | [Paired lines](../renders/survey/east-after.jpg) | Both paths skirt the parking area. The [first trial](../renders/survey/east-trial.jpg) exposed angular terrain gaps at flight height. A small depth bias resolves them. |
| Nalanda Ground | [Trees](../renders/survey/lawn-before.jpg) | [Clearing](../renders/survey/lawn-after.jpg) | The southern notch retains surrounding trees. Turf fades into the existing meadow. |
| North orchard | [Rectangles](../renders/survey/orchard-before.jpg) | [Mapped parcel](../renders/survey/orchard-after.jpg) | Rows end at the irregular orchard boundary. |
| Roadside | [Obstruction](../renders/survey/road-before.jpg) | [Clear line](../renders/survey/road-after.jpg) | A tree intersected the newly identified route. Its removal exposes the second path. |
| Earlier snapshot | [Control](../renders/survey/earlier-before.jpg) | [Repeat](../renders/survey/earlier-after.jpg) | The new route, ground overlays and contemporary palms remain hidden. |

The [fork](../renders/survey/fork-after.jpg), [walking view](../renders/survey/walk-after.jpg) and [far junction](../renders/survey/junction-after.jpg) check continuity from both ends. The continuous soil strip avoids crossing kerbs at the forks. The [second trial](../renders/survey/walk-pass2.jpg) had a smooth grass margin. Fine surface variation now breaks up that edge at walking height. The two earlier-date controls differ by more than four channel levels at just three pixels on the top edge, with zero changes of that size around the paths.

All nine route centrelines pass 24,989 samples in both the campus and world tests. The new eastern branch passes 21,780 collision and elevation probes along five lines at offsets of −2, −1, 0, 1 and 2 m, with a longitudinal interval of at most 10 cm. The closest low trunk vertex moved from 0.04 m to 2.59 m from this centreline. Planting, material and edge assumptions still need on-site validation. Branch lengths describe the drawn paths only.

## Reproduction and rights

Use the project Python environment with NumPy and Pillow. Optional h3-py 4.3.1 independently checks the cells, areas and common boundary. The scripts use Node 24 and the project's Chromium setup. The survey download requires public GitHub raw file access. The first command checks every file and byte range before analysis. Subsequent runs omit `--fetch`.

```sh
.venv/bin/python scripts/check-survey.py --fetch
.venv/bin/python scripts/plot-survey.py
node scripts/test-geo.mjs
node scripts/test-navigation.mjs
node scripts/test-vegetation.mjs
node scripts/test-campus.mjs
```

Run `npm run dev -- --host 127.0.0.1 --port 5341` in a separate shell or set `SURVEY_APP` to the local author server. Then run the following.

```sh
node scripts/test-survey-route.mjs
node scripts/test-survey-plants.mjs
node scripts/study-survey.mjs review
```

To regenerate only the registered parcels, use `.venv/bin/python scripts/check-survey.py --write-plan`. Regenerate route data with `node scripts/generate-geo.mjs --routes-only`, then rerun the survey check without the write flag. The camera script accepts a comma-separated subset, for example `node scripts/study-survey.mjs review walk,east`. Earlier captures are retained observations of earlier code.

The network policy prevented independent checks through the live OSM API, Geofabrik and several imagery services. The [campus basemap implementation](https://github.com/srikanth-karamala/isha-sahayata/blob/ad0f0c4f98068b5f01fe4752cc68ed7bbe107bce/app/api/map-basemap/route.ts) pairs an existing aerial reference with an Esri World Imagery fallback. This raises a source-rights concern. The investigation used no aerial pixels for measurements or textures and made no new basemap requests. The statistical sources remain external and their underlying imagery and label files stay out of the distributed project.

Map information © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), consulted through sadhgurum's secondary map. The OSM-derived database and regeneration inputs remain available under ODbL. See [geographic attribution](geo.md) and the [MIT notice](isha-tour-MIT.txt).
