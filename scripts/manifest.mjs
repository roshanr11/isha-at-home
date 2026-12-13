// One source index for research, the packaged assets and the independent checks.
// Source records live in topical registers so concurrent edits are easy to review.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const json = (path) => JSON.parse(fs.readFileSync(path, 'utf8'))
const read = (path) => fs.readFileSync(path)
const digest = (path) => createHash('sha256').update(read(path)).digest('hex')
const checking = process.argv.includes('--check')
function record(path, value) {
  const bytes = JSON.stringify(value, null, 2) + '\n'
  if (checking)
    assert.equal(
      fs.readFileSync(path, 'utf8') === bytes,
      true,
      'Regenerate ' + path + ' with npm run manifest',
    )
  else fs.writeFileSync(path, bytes)
}
const registers = fs
  .readdirSync('data')
  .filter((n) => n.endsWith('sources.json'))
  .sort()
const index = registers.flatMap((n) => json('data/' + n).map((s) => ({ ...s, register: 'data/' + n })))
index.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
const sources = new Map(index.map((s) => [s.id, s]))
assert.equal(index.length, sources.size, 'Duplicate source ID')
for (const s of index) {
  assert(s.url && s.title && s.rights, s.id)
  if (s.url === 'SPEC.md') assert.equal(s.sha256, digest(s.url))
}
for (const file of ['landmarks', 'timeline', 'routes', 'versions', 'daily']) {
  for (const row of json('data/' + file + '.json')) {
    const refs = row.sources ?? [row.sourceId]
    assert(refs.length)
    for (const id of refs) assert(sources.has(id), 'Unknown source ' + id)
  }
}
const places = json('data/landmarks.json')
for (const stop of json('data/daily.json')) {
  assert(places.some((place) => place.id === stop.placeId))
  assert(stop.hour >= 0 && stop.hour < 24 && stop.url.startsWith('https://'))
}
record('data/source-index.json', index)
const assets = []
function entry(path, kind, generate, rights, refs = []) {
  for (const id of refs) assert(sources.has(id), id)
  assets.push({
    path,
    kind,
    bytes: fs.statSync(path).size,
    sha256: digest(path),
    generate,
    rights,
    sources: refs,
  })
}
const original =
  'Original project work, supplied as editable source and assets. No third-party image pixels or audio recordings included. No separate public licence granted here.'
entry(
  'public/arrival.jpg',
  'Loading image from default WebGL camera',
  'npm run build && node scripts/first-view.mjs',
  original,
)
for (const file of fs.readdirSync('public/materials').sort()) {
  if(['hall.webp','offerings.webp'].includes(file)) {
    entry('public/materials/'+file,file==='hall.webp'?'Chamber visibility at four surface charts':'Separate visibility of temporary vessels and flowers',
      'node scripts/cycles/export.mjs && .venv/bin/python scripts/bake-chamber.py',original,
      ['prem-inner','sojourn-side','dh-reverse09','dh-seated'])
    continue
  }
  if(file==='devicourt.webp') {
    entry('public/materials/'+file,'Static courtyard transport and occlusion',
        'node scripts/devicourt.mjs geometry && .venv/bin/python scripts/bake-devicourt.py',original,
        ['devi-roof','dh-campus-aerial'])
    continue
  }
  if(['gneiss.webp','mineral-tint.webp','mineral-data.webp'].includes(file)){
    const refs=['cc0-rock-surface','cc0-granite-tile','cc0-sandstone-blocks-05','cc0-red-plaster-weathered']
    const only=file==='gneiss.webp'
    entry('public/materials/'+file,only?'Rock macrograin mask':file.includes('tint')?'Calibrated sRGB material atlas':'Aligned OpenGL normal XY and roughness atlas',
      'npm ci --prefix scripts/scans && node scripts/scans/compile.mjs',
      'CC0 1.0, Poly Haven. Amal Kumar'+(only?'':', Charlotte Baglioni, Rob Tuytel')+'. Processed material examples from outside the site. See research/scan-survey.md.',only?refs.slice(0,1):refs)
    continue
  }
  if (['coconut.webp', 'twig.webp', 'palm-scar.webp'].includes(file)) {
    const trunk = file === 'palm-scar.webp'
    const frond = file === 'coconut.webp'
    const artists = (trunk ? 'Dimitrios Savva' : 'Rob Tuytel') + ' and Rico Cilliers'
    entry(
      'public/materials/' + file,
      trunk ? 'Palm bark and occlusion' : frond ? 'Folded coconut leaflets' : 'Branch and broadleaf spray',
      'npm ci --prefix scripts/scans && node scripts/scans/garden.mjs',
      frond
        ? original
        : 'CC0 1.0, Poly Haven. ' + artists + '. Surface example from outside the site. See research/garden.md.',
      frond ? ['prem-nandi'] : [trunk ? 'cc0-palm-bark' : 'cc0-island-leaves'],
    )
    continue
  }
  const atlas = file === 'arcade.webp'
  const transport = ['court.webp', 'bounce.webp'].includes(file)
  const authored = file === 'figures.webp'
  const foliage = ['woodland.webp', 'pasture.webp', 'tilth.webp'].includes(file)
  entry(
    'public/materials/' + file,
    authored
      ? 'AI-generated illustrative material master'
      : transport
        ? 'Direct irradiance, diffuse bounce and visibility'
        : atlas
          ? 'Area light visibility, occlusion and open-sky atlas'
          : 'Generated material',
    authored
      ? 'Use the checked-in WebP master and see research/realism.md'
      : transport
        ? 'node scripts/cycles/export.mjs && .venv/bin/python scripts/transport.py'
        : foliage
          ? '.venv/bin/python scripts/generate-canopy.py'
          : atlas
            ? 'node scripts/cycles/export.mjs && .venv/bin/python scripts/bake.py'
            : '.venv/bin/python scripts/materials.py',
    authored
      ? 'Generated specifically for this model. No source photo pixels. Illustrative, no evidence status.'
      : original,
  )
}
entry('data/barrier-fit.json','Post, chain and vessel registration','OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-barrier.py > data/barrier-fit.json',original,
  ['dh-portal-close','dh-reverse09','dh-inner-wide','dh-seated'])
entry('data/chamber-light.json','Static transport checks','sh scripts/rebuild-gallery.sh',original,['prem-inner','sojourn-side','dh-reverse09','dh-seated'])
const photos=json('data/photo-views.json')
assert.equal(new Set(photos.map(p=>p.view)).size,photos.length,'duplicate photo view')
for (const p of photos) {
  const photo=sources.get(p.source)
  assert(photo?.url.startsWith('https://'),p.source)
  assert(places.some(l=>l.id===p.place),p.place)
  if(p.basis==='clock')assert.equal(photo.captureDate,p.date,p.source)
  else if(p.basis==='archive')assert.equal(sources.get(p.archiveSource??p.source).observedBy,p.date,p.source)
  else assert.equal(p.basis,'present')
}
entry('data/photo-views.json','Registered cameras, source references and time settings','node scripts/test-photo-views.mjs',original,photos.flatMap(p=>p.archiveSource?[p.source,p.archiveSource]:[p.source]))
entry('data/promenade-fit.json','Walkway width and position, camera-height and grade sensitivity','OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-promenade.py > data/promenade-fit.json',original,['adi-yellow-path','osm-campus'])
entry('data/rear-check.json','Rear silhouette and withheld waterline check','OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-rear.py > data/rear-check.json',original,['dh-backlit22'])
entry('data/seated-check.json','Oblique chamber check','OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/test-seated.py > data/seated-check.json',original,['dh-seated'])
entry('data/chamber-initial.json','Single-view camera estimates','At d984045 run scripts/fit-basin.py',original,['prem-inner','sojourn-side','dh-reverse09'])
entry('scripts/scans/catalog.json','CC0 asset input hashes','See research/scan-survey.md',original,['cc0-rock-surface','cc0-granite-tile','cc0-sandstone-blocks-05','cc0-red-plaster-weathered'])
entry('src/minerals.glsl','Material sampling and approximate volumetric integration','npm run build',original,['prem-inner','sojourn-side','dh-reverse09'])
entry('data/chamber-fit.json', 'Three chamber cameras and residuals', 'OPENBLAS_NUM_THREADS=1 .venv/bin/python scripts/fit-basin.py > data/chamber-fit.json', original, ['prem-inner','sojourn-side','dh-reverse09'])
entry('src/sanctum.glsl','Interior radiance and finish models','npm run build',original,['prem-inner','sojourn-side','dh-reverse09'])
entry('data/gallery-fit.json', 'Fitted approach and gallery dimensions', '.venv/bin/python scripts/fit-gallery.py and .venv/bin/python scripts/fit-reliefs.py, see research/registration.md and research/gallery-reliefs.md', original, ['dh-night-axial'])
entry('src/relief.b64', 'Shallow displacement samples', 'node scripts/relief.mjs', original)
entry(
  'src/lighting.json',
  'Bake mesh digest and batch offsets',
  'node scripts/cycles/export.mjs && .venv/bin/python scripts/transport.py',
  original,
)
for (const [file, refs] of Object.entries({
  dhyanalinga: ['dh-inner-wide', 'dh-night-axial', 'dh-portal-close', 'ta-dhyanalinga'],
  cords: ['dh-portal-close','dh-reverse09','dh-inner-wide','dh-seated'],
  inside: ['prem-inner','sojourn-side','dh-reverse09'],
  basin: ['prem-inner','sojourn-side','dh-reverse09','ta-dhyanalinga'],
  alcoves: ['prem-inner','prem-2013','sojourn-side'],
  'outer-gate': ['prem-pillar','prem-2013','ta-dhyanalinga','dh-post19','ta-corpus'],
  scans: ['cc0-rock-surface','cc0-granite-tile','cc0-sandstone-blocks-05','cc0-red-plaster-weathered'],
  solar: [],
  promenade: ['adi-yellow-path','osm-campus','cc0-granite-tile','cc0-rock-surface'],
  portal: ['dh-night-axial','dh-portal-close'],
  masonry: ['dh-night-axial', 'ta-dhyanalinga'],
  'gallery-profile': ['dh-night-axial'],
  arcade: ['dh-night-axial','dh-portal-close','dh-inner-wide'],
  lens: [],
  floor: [],
  nandi: ['prem-nandi','osm-nandi','pond-court-photo'],
  'nandi-form': ['prem-nandi','osm-nandi'],
  'nandi-grove': ['prem-nandi','osm-nandi','osm-ponds','osm-campus'],
  sarpa: ['sojourn-sarpa','osm-campus'],
  steel: ['kovai-walk','pm-2017','kovai-front','sojourn-adiyogi','kovai-angle'],
  'pond-plants': ['pond-court-photo','pond-bridge-photo','osm-ponds'],
  'pond-water': ['pond-court-photo','pond-bridge-photo','osm-ponds'],
  tanks: ['prem-surya','prem-chandra','sojourn-surya','prem-2013'],
  'tank-water': ['prem-surya','prem-chandra','sojourn-surya'],
  'tank-openings': ['osm-campus','prem-surya','prem-chandra'],
  workshop: ['ta-construction'],
  devi: ['devi-roof','devi-ritual', 'osm-campus'],
  adiyogi: ['kovai-walk','pm-2017', 'kovai-front', 'guru-2019', 'kovai-angle'],
  campus: ['osm-campus','osm-ponds','pond-bridge-photo','pond-court-photo'],
  shore: ['osm-ponds'],
  forecourt: ['pond-court-photo','osm-nandi'],
  chamber: ['dh-inner-wide'],
  grounds: ['osm-campus','survey-ways'],
  'parcel-surfaces': ['osm-campus','survey-ways','survey-lulc'],
  grove: ['survey-ways','survey-coconut','cc0-palm-bark','cc0-island-leaves'],
  planting: ['dh-campus-aerial','survey-lulc','survey-coconut'],
  sky: [],
  terrain: ['dem-velliangiri','srtm-n10e076','srtm-n11e076','nga-geoid-pair'],
  'canopy-relief': ['pond-court-photo','kovai-front','ridge-holdout','adi-yellow-path'],
  daylight: ['pond-court-photo','kovai-front','ridge-holdout'],
  'rotation-preview': [],
  sound: [],
  forms: [],
})) {
  entry(
    'src/' + file + '.ts',
    file === 'sound' ? 'Web Audio synthesis' : 'Procedural scene source',
    'npm run build',
    original,
    refs,
  )
}
entry('scripts/studies/devi-relief.ts', 'Isolated object study at arbitrary scale', 'node scripts/devicourt-relief.mjs', original,
  ['prem-devi','devi-sanctum','relief-sangha','relief-red'])
entry('src/spanda-pillars.ts','Spanda garden stone shaft study','node scripts/spanda-study.mjs',original,['spanda-garden-photo','spanda-bays-photo'])
entry('src/spanda-bays.ts','Three-bay shelter, footprint and location inferred','node scripts/capture-spanda-bays.mjs',original,['spanda-garden-photo','spanda-bays-photo','spanda-lawn-photo'])
for (const path of ['src/terrain.b64', 'src/terrain-motion.b64', 'data/terrain-horizon.json'])
  entry(
    path,
    'Modified elevation data',
    '.venv/bin/python scripts/generate-terrain.py',
    sources.get('dem-velliangiri').rights + ' SRTM data courtesy of the U.S. Geological Survey.',
    ['dem-velliangiri','srtm-n10e076','srtm-n11e076','nga-geoid-pair'],
  )
entry('data/plan.json','Contemporary mapped parcels','node scripts/generate-geo.mjs',
  '© OpenStreetMap contributors, ODbL 1.0. See research/survey.md.',
  ['osm-campus','osm-anchor','osm','survey-ways'])
entry('research/survey-plan.svg','Derived parcel and route diagram','.venv/bin/python scripts/plot-survey.py',
  '© OpenStreetMap contributors, ODbL 1.0. See research/survey.md.',
  ['osm-campus','osm-anchor','osm','survey-ways'])
entry('data/osm-sample.json','Derived geographic database','python3 scripts/extract-osm.py',
  '© OpenStreetMap contributors, ODbL 1.0. See research/geo.md.',
  ['osm-ponds','osm-nandi','osm-shrines'])
for (const path of ['data/landmarks.json', 'data/routes.json'])
  entry(
    path,
    'Derived geographic database',
    'node scripts/generate-geo.mjs',
    '© OpenStreetMap contributors, ODbL 1.0. See research/geo.md and research/isha-tour-MIT.txt.',
    ['osm-anchor', 'osm-campus'],
  )
for (const path of ['scripts/cycles/render.py', 'scripts/cycles/lens.py', 'scripts/cycles/detail.py'])
  entry(path, 'Offline renderer', 'See research/cycles-detail.md', original, [
    'dh-night-axial',
    'dh-portal-close',
  ])
for (const name of Object.keys(json('package.json').dependencies).sort()) {
  const path = 'node_modules/' + name
  const pkg = json(path + '/package.json')
  entry(
    path + '/LICENSE',
    'Runtime dependency notice for ' + name + ' ' + pkg.version,
    'npm ci',
    pkg.license + ' · dist/licenses/' + name.split('/').at(-1) + '.txt',
  )
}
record('data/assets.json', assets)
const renders = fs
  .readdirSync('renders', { recursive: true })
  .filter((n) => /\.(png|jpg)$/.test(n))
  .sort()
record(
  'renders/index.json',
  renders.map((n) => ({
    path: 'renders/' + n,
    sha256: digest('renders/' + n),
    type: n.startsWith('realism/ai-')
      ? 'AI-generated appearance study, not a rendered frame or archival photograph'
      : n.startsWith('cycles/') && !n.includes('review')
        ? 'Cycles reconstruction'
        : 'WebGL reconstruction',
  })),
)
console.log(
  index.length +
    ' sources and leads, ' +
    assets.length +
    ' assets, ' +
    renders.length +
    ' render checksums',
)
