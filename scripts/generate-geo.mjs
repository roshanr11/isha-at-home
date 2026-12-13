/**
 * Build the public inventory and current-day walk study. Run with Node 24.
 * Coordinates © OpenStreetMap contributors (ODbL), via the source records in
 * data/geo-sources.json. See research/geo.md and research/isha-tour-MIT.txt.
 * No aerial imagery or building tracings are included.
 */
import { writeFileSync } from 'node:fs'
import sample from '../data/osm-sample.json' with { type: 'json' }
import timeline from '../data/timeline.json' with { type: 'json' }
import { toLocal, toGeo } from '../src/geo.ts'

const oneDecimal = (n) => Number(n.toFixed(1))
const rounded = ({ x, z }) => ({ x: oneDecimal(x), z: oneDecimal(z) })
const ll = (lat, lon) => ({ lat, lon, ...rounded(toLocal(lat, lon)) })
const markers = sample.points
const dome = ll(markers.dhyanalinga.lat, markers.dhyanalinga.lon)
function offset(east, north) {
  const x = oneDecimal(dome.x + east),
    z = oneDecimal(dome.z - north)
  const { lat, lon } = toGeo(x, z)
  return { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)), x, z }
}

// Position here indicates a landmark reference point only. A reference point is
// not always a centroid, e.g. the two sections of Devi meet there.
const anchors = ['dhyanalinga', 'spanda', 'bhiksha', 'reception', 'nandi']
const bases = {
  dhyanalinga: 'OSM way 155640705 bounding-box centre. Same point as the secondary plan.',
  nandi: 'OSM node 6027054256. The position is mapped but unsurveyed in this study.',
  ponds: 'Centre of the interpreted crossing between OSM ponds 640475162 and 640475164.',
  suryakund: 'Plan centre. OSM node 6027054255 lies near the west side of the hall.',
  devi: 'Secondary architectural pivot, about 3 m from OSM node 6027054271.',
  chandrakund: 'Secondary architectural pivot, about 2 m from OSM node 6027054273.',
}
const inventory = []
function place(
  id,
  name,
  position,
  bearing,
  description,
  dimensions = null,
  materials = null,
  event = null,
) {
  const primary = anchors.includes(id)
  const sources = ['brief']
  if (position) sources.push('osm-anchor', 'osm')
  if (markers[id]) sources.push(markers[id].source)
  if (id === 'ponds') sources.push('osm-ponds', 'pond-bridge-photo', 'pond-court-photo')
  if (id === 'nandi') sources.push('pond-court-photo')
  if (id === 'devi') sources.push('devi-roof')
  if (id === 'adiyogi') sources.push('adi-yellow-path')
  if (id === 'dhyanalinga') sources.push('dh-brick-frame')
  if (id === 'spanda') sources.push('spanda-garden-photo','spanda-bays-photo','spanda-lawn-photo')
  if (position && id !== 'reception') sources.push('osm-campus')
  if (['adiyogi', 'yogeshwar'].includes(id)) sources.push('pm-2017', 'kovai-front', 'kovai-angle')
  if (id === 'yogeshwar') sources.push('ridge-holdout', 'kovai-walk', 'kovai-square')
  if (id === 'adiyogi') sources.push('news-adiyogi', 'guru-2019', 'kovai-square')
  if (id === 'devi') sources.push('devi-puzzle', 'devi-ritual', 'devi-sanctum')
  if (id === 'dhyanalinga')
    sources.push('dh-night-axial', 'dh-portal-close', 'dh-garden', 'dh-tour-2026', 'dh-span-lead')
  if (id === 'nandi') sources.push('dh-tour-2026', 'prem-nandi', 'retreat-2017')
  if (id === 'sarpa') sources.push('sojourn-sarpa','sarpa-shuttle26')
  if (id === 'suryakund') sources.push('prem-surya','sojourn-surya')
  if (id === 'chandrakund') sources.push('prem-chandra')
  if (id === 'adiyogi') sources.push('sojourn-adiyogi','toi-2017-structure','ppc-adiyogi')
  if (id === 'alayam') sources.push('ta-alayam-shade')
  if (id === 'reception') sources.push('ml-iyc-guide')
  if (id === 'dhyanalinga') sources.push('prem-inner','sojourn-side','dh-seated','dh-ritual','dh-post19')
  if (['dhyanalinga', 'devi', 'adiyogi', 'spanda', 'alayam', 'rejuvenation'].includes(id))
    sources.push('ta-corpus')
  if (['dhyanalinga', 'devi', 'adiyogi', 'ponds', 'suryakund', 'spanda', 'alayam', 'sadhana'].includes(id))
    sources.push('dh-campus-aerial')
  if (['sadhana', 'bhiksha', 'sarpa', 'spanda', 'alayam', 'suryakund', 'chandrakund', 'ponds'].includes(id))
    sources.push('tour-locales')
  const otherEvents = {
    dhyanalinga: ['stone', 'opening', 'chamber-09', 'pillar-11', 'approach-13','lamps-14','guru-14','pournami-16','msr-2016','halls','anniversary-19','rear-22'],
    nandi: ['bull-12','approach-13','retreat-17'],
    chandrakund: ['tank-09','approach-13'],
    suryakund: ['tank-13','approach-13'],
    ponds: ['pond-14'],
    gardens: ['pond-14'],
    adiyogi: ['construction-17','flag-18','msr-2018','plaza-24'],
    yogeshwar: ['plaza-24'],
    devi: ['pournami-16','devi-arati','approach-13','msr-2018'],
    kalabhairava: ['kala-hours'],
    spanda: ['halls'],
    alayam: ['halls'],
    festival: ['msr-1995','msr-2016','msr-2018', 'msr-2026'],
  }
  const linked = timeline.filter((t) => t.id === event || otherEvents[id]?.includes(t.id))
  for (const e of linked) for (const ref of e.sources) if (!sources.includes(ref)) sources.push(ref)
  inventory.push({
    id,
    name,
    ...(position ?? { lat: null, lon: null, x: null, z: null }),
    bearing,
    description,
    dimensions,
    materials,
    locationConfidence: !position ? 'unknown' : primary ? 'documented' : 'inferred from geometry',
    geometryConfidence:
      !position || id === 'reception'
        ? 'unknown'
        : ['ponds','sarpa'].includes(id)
          ? 'inferred from geometry'
          : 'illustrative',
    dateConfidence:
      id === 'yogeshwar' ? 'documented' : ['nandi','suryakund','chandrakund'].includes(id) ? 'inferred from metadata' : (linked.find((t) => t.id === event)?.confidence ?? 'unknown'),
    locationBasis:
      bases[id] ??
      (!position
        ? 'Unlocated'
        : primary
          ? 'Reported OSM building centroid'
          : id === 'yogeshwar'
            ? 'Relative offset from Adiyogi inferred from roof widths in three frontal views'
            : 'Secondary plan offset from Dhyanalinga'),
    bearingConfidence: bearing == null ? 'unknown' : 'illustrative',
    dimensionBasis:
      id === 'sarpa' ? 'Single-image fit with a 1.60 m camera height assumption' : id === 'ponds'
        ? 'OpenStreetMap polygon areas in local metres. The bridge profile and widths are illustrative.'
        : id === 'adiyogi'
          ? '112 ft height documented, width and depth approximate'
          : dimensions
            ? 'Approximate secondary model scale, no survey'
            : null,
    events: linked.map((e) => e.id),
    sources,
  })
}
place(
  'dhyanalinga',
  'Dhyanalinga',
  dome,
  97.24,
  'The dome anchors the local plan. Its approach runs slightly south of east through Nandi and the ponds. Consecration alone cannot date the entrance wings or paving.',
  'Dome about 23 m across, rise about 8 m above the drum, total height about 10 m',
  'Brick, ochre finish and stone',
  'dhyanalinga',
)
place(
  'devi',
  'Linga Bhairavi',
  offset(-43, -33),
  55.2,
  'Southwest of the dome. The position marks the proposed join of the triangular enclosure and rectangular forehall. The approach faces northeast.',
  'Triangle about 23 m wide and 24 m deep, forehall about 15 m square',
  'Gray stone, red masonry, pale render, timber, brass and cloth are illustrative',
  'devi',
)
place(
  'adiyogi',
  'Adiyogi',
  offset(562, -629),
  180,
  'The outdoor sculpture stands southeast of the temple precinct. Its south-facing plaza opens onto a long promenade. Adiyogi Alayam is a separate hall.',
  '112 ft (34.14 m) high, about 45 m wide and 25 m deep',
  'Steel',
  'adiyogi',
)
place(
  'nandi',
  'Nandi',
  ll(markers.nandi.lat, markers.nandi.lon),
  277.24,
  'The reclining bull faces back along the approach toward the dome, west of the ponds.',
  'About 4.6 m high',
)
place(
  'yogeshwar',
  'Yogeshwar Linga',
  offset(562, -654),
  null,
  'The 2017 speech places the linga here by the unveiling. Three frontal photographs suggest a position roughly 25 m south of the sculpture. A January 2024 camera record supports its pavilion and seven figures. Actual installation dates remain unresolved.',
  null,
  null,
  'adiyogi',
)
place(
  'sarpa',
  'Sarpa Vasal',
  offset(190, -175),
  137.4,
  'The serpent gateway has two openings divided by a carved pier. Its position and orientation are provisional.',
  'Outer width about 14.1 m with two 4 m openings and a lintel near 6 m. Estimated assuming a 1.60 m lens height.',
  'Granite, brick and terracotta',
)
place(
  'suryakund',
  'Suryakund',
  offset(185, -25),
  277.24,
  'The eastern bathing complex lies across the lotus ponds from Nandi. The model axis describes its relationship to the dome, not the stair entrance.',
  'Surrounding mandapam about 74 m across, pool depth about 6.7 m',
  'Stone and brick with a copper-coloured sun',
)
place(
  'chandrakund',
  'Chandrakund',
  offset(10, 44),
  97.24,
  'The second bathing complex lies just north of the dome and is reached by descending steps.',
  'Reported depth about 9 m',
  'Brick, steel and stone',
)
place(
  'ponds',
  'Lotus ponds',
  offset(111.7, -16.5),
  null,
  'Two OpenStreetMap outlines fix the banks between Nandi and Suryakund. The crossing follows the space between them. The photographs suggest two pale decks and a thin rail. The central gap and pedestrian access remain uncertain.',
  'South pond about 1,125 m² and north pond about 1,104 m² on the map. Bridge about 22 m long.',
  'Light stone or concrete decking, thin metal rail and planted banks',
)
place(
  'spanda',
  'Spanda Hall',
  ll(10.979925, 76.736903),
  236,
  'The hall lies northeast of the dome. The listed area may include the garden. The three shelters follow photographed forms. Their attribution to this lawn and their position are inferred.',
  'Hall and garden about 64,000 sq ft',
)
place(
  'alayam',
  'Adiyogi Alayam',
  offset(250, 62),
  97.24,
  'An indoor gathering space northeast of the dome with a raised central roof. Distinct from the outdoor Adiyogi.',
  'Reported area about 82,000 sq ft',
)
place(
  'bhiksha',
  'Bhiksha Hall',
  ll(10.981258, 76.737336),
  180,
  'The dining hall lies north of Spanda Hall. Its proposed entrance porch faces south.',
  'About 62 × 52 m',
)
place('nalanda', 'Nalanda', offset(3, 396), null, 'General exterior context north of the temple precinct.')
place(
  'sadhana',
  'Sadhana halls',
  offset(-55, 9),
  97.24,
  'Provisional shared building west of Dhyanalinga and north of Devi.',
  'About 64 × 16 m',
)
place(
  'kalabhairava',
  'Kalabhairava',
  offset(683, -1539),
  null,
  'Tentatively placed north of Malai Vasal. The Sthapana lead does not date any particular building.',
  null,
  null,
  'kalabhairava',
)
place(
  'reception',
  'Isha Information Center',
  ll(10.977239, 76.737505),
  null,
  'The visitor information point near the main approach is distinct from Welcome Point.',
)
place(
  'isha-life',
  'Isha Life',
  offset(57, 52),
  null,
  'A retail area tentatively identified north of the entrance wings.',
)
place(
  'welcome',
  'Welcome Point',
  offset(100, 125),
  null,
  'A second reception point near the approach to Spanda Hall. Its exact role needs current visitor guidance.',
)
place(
  'moondram',
  'Moondram Pirai',
  offset(195, -228),
  null,
  'Eatery across the road from Sarpa Vasal.',
  'About 36 × 24 m',
)
place('malai', 'Malai Vasal', offset(747, -1653), null, 'A southern gateway on the road toward Adiyogi.')
place(
  'festival',
  'Mahashivratri grounds',
  null,
  null,
  'Event-specific layouts and the early gathering location remain unresolved. No permanent festival footprint assigned.',
)
place(
  'triangle',
  'Triangle Block',
  null,
  null,
  'Location and relationship to the first programs need archival plans.',
)
place('samyama', 'Samyama spaces', null, null, 'A dedicated footprint has not been established.')
place('gardens', 'Gardens', null, null, 'Individual planting histories and boundaries are unresolved.')
place('rejuvenation', 'Isha Rejuvenation', null, null, 'The public entrance and bounds need verification.')
place(
  'pepper-vine',
  'Pepper Vine',
  null,
  null,
  'The eatery needs a distinct location within the retail precinct.',
)
place(
  'mandapams',
  'Associated mandapams',
  null,
  null,
  'Separate footprints and alterations at both bathing complexes need dated plans.',
)

// The crossing from the OSM way endpoint to Sarpa and the final plaza link
// are illustrative. Indoor paths are excluded. Widths are design estimates.
const routes = []
function route(id, width, coordinates, description, ways = []) {
  const points = coordinates.map(([e, n]) => {
    const { x, z } = offset(e, n)
    return [x, z]
  })
  // Start on the axis of the right-hand light of the two-opening gate.
  // Centroid and outer frame are withheld from the movement corridor.
  if (id.startsWith('sarpa-')) {
    points[0] = [215.708,143.469]
    points[1] = id==='sarpa-nandi' ? [212.689,140.186] : [218.727,146.752]
  }
  const length = points
    .slice(1)
    .reduce((sum, [x, z], i) => sum + Math.hypot(x - points[i][0], z - points[i][1]), 0)
  routes.push({
    id,
    width,
    points,
    description,
    lengthMetres: oneDecimal(length),
    source: 'osm-campus',
    sources: [
      'osm-campus',
      'osm-anchor',
      'osm',
      ...(id==='promenade'?['adi-yellow-path']:[]),
      ...(id.startsWith('sarpa-') ? ['sojourn-sarpa'] : []),
      ...(['sarpa-nandi', 'nandi-suryakund'].includes(id)
        ? ['osm-ponds', 'osm-nandi', 'pond-court-photo']
        : []),
    ],
    osmWays: ways,
    confidence: ways.length ? 'inferred from geometry' : 'illustrative',
    widthConfidence: id==='promenade'?'inferred from geometry':'illustrative',
    period: 'modern',
    constructionDate: null,
  })
}
route(
  'sarpa-adiyogi',
  4,
  [
    [190, -175],
    [193, -178.3],
    [196, -196],
    [229, -228],
    [285, -256],
    [371, -318],
    [444, -394],
    [510, -482],
    [529, -503],
    [517, -608],
    [517, -655],
    [535, -680],
    [562, -730],
  ],
  'Approximate western pedestrian path to the southern edge of the plaza. The road crossing at Sarpa is inferred.',
  [1532382010],
)
route(
  'promenade',
  7.8,
  [
    [577, -1142],
    [562, -1091],
    [557, -1068],
    [559, -890],
    [562, -730],
  ],
  'South approach to the plaza. Centreline from mapped offsets. Width and chevron pitch inferred at an assumed 1.65 m eye height from adi-yellow-path.',
  [553623269],
)
route(
  'sarpa-nandi',
  5,
  [
    [190, -175],
    [187, -171.7],
    [168, -128],
    [144, -65],
    [131, -59],
    [112, -59],
    [91, -50],
    [78, -38],
    [68, -36],
    [64, -19],
    [65, -8],
  ],
  'From Sarpa Vasal around the south edge of the ponds to the west side of Nandi.',
)
route(
  'nandi-devi',
  3,
  [
    [68, -36],
    [52, -38],
    [31, -42],
    [-14, -38],
    [-24, -22],
  ],
  'Proposed southerly approach around the temple precinct to the Devi forecourt.',
)
route(
  'nandi-suryakund',
  4,
  [
    [65, -8],
    [70, -3],
    [81, -4],
    [88, -13.5],
    [92, -12.8],
    [100.9, -13.9],
    [111.9, -15.3],
    [122.8, -16.7],
    [131.7, -17.9],
    [141, -20],
    [147, -20.5],
  ],
  'Walk north of Nandi onto the northern bridge deck. The mapped ponds constrain the crossing. The approach width narrows to about 1.7 m on each deck.',
)
route(
  'nandi-spanda',
  4,
  [
    [65, -8],
    [62, 17],
    [66, 33],
    [72, 70],
    [78, 105],
    [84, 142],
    [123, 171],
  ],
  'Northern walk toward the southwest side of Spanda Hall.',
)
route(
  'chandrakund',
  3,
  [
    [66, 33],
    [52, 38],
    [29, 42],
  ],
  'Illustrative connection to the bathing entrance. Location of the turn needs field confirmation.',
)
route(
  'bhiksha',
  4,
  [
    [84, 142],
    [97, 180],
    [107, 232],
    [117, 250],
    [142, 265],
    [199, 272],
    [221, 275],
    [221, 309],
  ],
  'Walk north beside Spanda Hall. The final approach to the dining hall porch is inferred.',
)
// OSM 1532382011 terminates on the road centreline. Use the existing
// approach crossing instead. The first 43.8 m is an inferred link only.
// scripts/check-survey.py verifies all nine subsequent OSM control points.
route(
  'east-approach',
  4,
  [
    [196, -196],
    [232, -221],
    [254, -229],
    [288, -248],
    [324, -271],
    [375, -311],
    [411, -345],
    [453, -390],
    [509, -472],
    [510, -482],
  ],
  'Eastern branch of the approach to Adiyogi. First segment inferred to share the Sarpa crossing. Access and width unverified.',
  [1532382011],
)
for (const [file, records] of [
  ['landmarks', inventory],
  ['routes', routes],
]) {
  if (file === 'landmarks' && process.argv.includes('--routes-only')) continue
  writeFileSync(
    new URL('../data/' + file + '.json', import.meta.url),
    JSON.stringify(records, null, 2) + '\n',
  )
}
