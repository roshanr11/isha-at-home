import { photographs } from './photographs'
import inventory from '../data/landmarks.json'
import plan from '../data/plan.json'
import routes from '../data/routes.json'
import versions from '../data/versions.json'
import { events, end, iso, siteLayers, sitePhase, visible, start, label as eraName } from './years'
import { views, site } from './views'
import { toGeo } from './geo'
import { pondRings } from './shore'
import { createElement, ArrowUpRight, ChevronRight, MapPin } from 'lucide'
type Source = {
  id: string
  title: string
  url: string
  publisher: string
  rights: string
  attribution?:string
  status?: string
  captureDate?: string
  publicationDate?: string
  observedBy?: string
  repositoryDate?: string
  videoPages?: string[]
  claims: string[]
}
const files = import.meta.glob<Source[]>('../data/*sources.json', { import: 'default', eager: true })
const sources = Object.values(files).flat()
export function icon(i: typeof ArrowUpRight) {
  return createElement(i).outerHTML
}
export const human = (d: string) =>
  d.length === 4
    ? d
    : new Date(iso(d)).toLocaleDateString('en-GB', {
        day: d.length === 10 ? 'numeric' : undefined,
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
function cite(ids: string[]) {
  return [...new Set(ids)]
    .map((id) => {
      const s = sources.find((s) => s.id === id)
      if (!s) return ''
      const archive = s.observedBy ?? s.repositoryDate
      return `<details class="ref"><summary>${s.title}</summary><small>${s.publisher} · ${s.publicationDate ?? 'Publication date unknown'}${archive ? ' · Archived by ' + human(archive) : ''}</small><p>${s.claims?.join(' ') || 'Research lead. Not independently verified.'}</p><small>${s.rights}</small><a href="${s.url}" target="_blank" rel="noopener">View source ${icon(ArrowUpRight)}</a>${s.videoPages?.map((u) => `<a href="${u}" target="_blank" rel="noopener">Original video ${icon(ArrowUpRight)}</a>`).join('') || ''}</details>`
    })
    .join('')
}
const titles: Record<string, string> = {
  dhyanalinga:
    'The colonnade frames a shallow stone arch beneath a hood of seven serpents. The apparent width of each bay and the dome profile were checked against a night photograph. A published 76 ft diameter sets the scale. The six reliefs follow a Tamil account of the gallery. The relief poses are AI-generated illustrations. Surface samples come from the Poly Haven library. The exact carvings and lamp positions remain unverified.',
  adiyogi:
    'The steel face rises about 34.14 m. The front silhouette and the ridge behind it were compared with photographs. The profile, hair and pavilion are less certain. The date records the unveiling, not the first appearance of the steelwork.',
  devi: 'An annotated overhead view shows a pale roof around a darker triangle. A campus overview helps place the adjoining forehall. The precise opening and entrance remain uncertain. The sanctum remains closed in this study.',
  nandi:
    'The reclining bull faces the temple axis. Its raised foreleg, curved horns and bells follow a photograph with an August 2012 camera date. The opposite flank and overall scale are inferred.',
}
const extra: Record<string, string[]> = {
  dhyanalinga: [
    'dh-night-axial',
    'dh-portal-close',
    'dh-inner-wide', 'dh-reverse09', 'dh-seated', 'prem-inner', 'sojourn-side', 'prem-2013', 'prem-pillar',
    'ta-corpus',
    'ta-dhyanalinga',
    'dh-tour-2026',
  ],
  adiyogi: ['adi-yellow-path', 'kovai-front', 'kovai-angle', 'kovai-walk', 'pm-2017', 'guru-2019', 'ridge-holdout'],
  devi: ['devi-roof', 'dh-campus-aerial', 'devi-ritual', 'devi-sanctum', 'ta-biography'],
  spanda: ['spanda-garden-photo','spanda-lawn-photo','spanda-bays-photo'],
  nandi: ['osm-nandi', 'pond-court-photo', 'dh-tour-2026', 'prem-nandi', 'retreat-2017'],
}
const section = `<figure><svg viewBox="0 0 320 148" fill="none" stroke="currentColor" stroke-width="1"><path d="M14 116H306 M36 116V96 A124 86 0 0 1 284 96 V116 M40 116V96 A120 82 0 0 1 280 96V116 M157 9v-6h6v6"/><path stroke-dasharray="3 4" d="M36 92H284M160 10V120 M22 10H160 M22 10V116"/><path d="M36 122v12m248-12v12M36 127h248M146 116v-9h9V78q5-8 10 0v29h9v9"/><g font-size="10" text-anchor="middle" fill="currentColor" stroke="none"><text x="160" y="142">76 ft · 23.16 m</text><text x="16" y="62" transform="rotate(-90 16 62)">≈ 10 m</text></g></svg><figcaption>Illustrative section · elliptic profile and stone base. Wall thickness is schematic.</figcaption></figure>`
function photoViews(place:string) {
  const cameras=photographs.filter(p=>p.place===place)
  if(!cameras.length)return ''
  return `<h3>Through the lens</h3><p>Match a photograph in the 3D model. The frame follows the original proportions. Move to leave it. Camera clocks can be wrong. Archive dates tell us when a picture was already in circulation.</p>
    ${cameras.map(p=>{
      const source=sources.find(s=>s.id===p.source)!
      const earlier=sources.find(s=>s.id===p.archiveSource)
      const observed=source.observedBy ?? source.repositoryDate
      const when=p.basis==='clock' ? 'Camera clock · '+human(p.date!)+' · '+p.clock :
        p.basis==='archive' ? 'Archive · '+human(p.date!) :
        'Present study · exposure date unknown'
      return `<div class="photo-entry"><button class="line" data-match="${p.view}">${views[p.view].name}${icon(ChevronRight)}</button>
        <small>${when} · ${p.size.join(' × ')}</small>
        <p>${p.note}</p>
        <a target="_blank" rel="noopener" href="${source.url}">View photograph ${icon(ArrowUpRight)}</a>
        ${earlier?`<a target="_blank" rel="noopener" href="${earlier.url}">Earlier copy ${icon(ArrowUpRight)}</a>`:''}
        <small>${source.attribution || source.publisher}${p.basis==='present' && observed?' · archived by '+human(observed):''}</small></div>`
    }).join('')}`
}
export function record(id: string, d: string) {
  const l = site(id)
  const layer = sitePhase(d, id)
  const linkedEvents = new Set([...l.events, ...siteLayers(id).map((v) => v.event)])
  const history = events.filter((e) => e.id !== 'present' && linkedEvents.has(e.id))
  const heading = layer?.id === 'workshop' ? 'Stone carving' : layer ? eraName(d,id,l.name) : 'Site only'
  const note =
    layer?.note ?? 'We lack a model of this place on the selected date. The layout here is unknown.'
  return `<div class="kicker">Field notes · ${human(d)}</div><h2>${heading}</h2>
 ${d === end ? '' : `<aside>${note}</aside><h3>Present-day reference · ${l.name}</h3>`}
 <p>${titles[id] ?? l.description}</p>
 <dl>${[
   ['Location', l.locationConfidence],
   ['Geometry', l.geometryConfidence],
   ['Date', l.dateConfidence],
 ]
   .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
   .join('')}</dl>
 <p>${titles[id] ? l.description : ''} ${l.dimensions || ''}</p>
 ${id === 'dhyanalinga' ? section : ''}
 ${photoViews(id)}
 <small>${l.locationBasis} · ${l.lat?.toFixed(5) ?? '—'}° N, ${l.lon?.toFixed(5) ?? '—'}° E</small>
 ${views.map((v, i) => (v.id !== id ? '' : `<button class="line" data-go="${i}">${v.name}${icon(ChevronRight)}</button>`)).join('')}
 ${history.length ? '<h3>Place history</h3>' + history.map((e) => eventButton(e)).join('') : ''}
 <h3>Evidence</h3>${cite([...(layer?.sources ?? []), ...(extra[id] ?? []), ...l.sources, ...history.flatMap((e) => e.sources)])}
 <h3>Reading the model</h3>
 <p>Documented means one account supports a claim. Corroborated means independent accounts agree. Inferred from geometry means a spatial estimate. Illustrative features stand in for unknown details. Unknown means evidence is missing.</p>
 <button class="line" data-panel="credits">Sources and rights ${icon(ChevronRight)}</button>`
}
function eventButton(e: (typeof events)[number]) {
  return `<button data-date="${iso(e.date)}" class="line"><small>${human(e.date)}</small><span>${e.title}</span>${icon(ChevronRight)}</button>`
}
export const book = () => `<div class="kicker">1993 — 2026</div><h2>Through time</h2>
 <p>Before there was a campus, a Tamil account traces yoga classes in Coimbatore to 1989. In 1993 the search for land began. Choose an event to stand at the same point on another date.</p>
 <button class="line" data-panel="daily">A day at Isha · September 2026 ${icon(ChevronRight)}</button>
 ${events.map(eventButton).join('')}<h3>Interpretation</h3><p>Where the source gives only a year, the timeline selects its first day. Models appear at the first represented state, not necessarily on their construction date.</p>${cite(['ta-biography', 'ta-foundation'])}`
export function eventPanel(e: (typeof events)[number], d: string) {
  const layers = versions.filter((v) => v.event === e.id && v.from <= d)
  return `<div class="kicker">${e.type} · ${human(e.date)}</div><h2>${e.title}</h2><p>${e.description}</p><aside>${e.uncertainty}</aside>
 ${layers.map((v) => `<p>${v.note}</p>`).join('')}
 <small>Event · ${e.confidence}</small>
 ${views.some((v) => v.id === e.id) ? `<button class="line" data-go="${views.findIndex((v) => v.id === e.id)}">Visit ${site(e.id).name} ${icon(ChevronRight)}</button>` : ''}
 <h3>Evidence</h3>${cite([...e.sources, ...layers.flatMap((v) => v.sources)])}
 <button class="line" data-panel="history">All milestones ${icon(ChevronRight)}</button>`
}
export function credits() {
  return `<div class="kicker">Research record</div><h2>Sources & rights</h2><p>Independent reconstruction, Coimbatore. Project endpoint ${human(end)} IST. Latest dated historical report in this study is 25 November 2026. Present-day context is a composite.</p>
 <p>Coordinates use WGS84 with an origin at 10.9778° N, 76.7351° E, a level campus and a Copernicus surface with SRTM gap filling beyond it. Walks are approximate. This is not an on-site navigation aid.</p>
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a><a href="research/geo.md" target="_blank">Map provenance & licensing</a>
 <p>Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. SRTM data courtesy of the U.S. Geological Survey.</p>
 <a target="_blank" href="data/source-index.json">Complete source register</a>
 <a target="_blank" href="data/assets.json">Asset credits and checksums</a>
 <p>Selected rock, paving, split stone, palm bark, broadleaf and weathering samples are CC0 assets from Poly Haven. They illustrate material response. All are material analogues. Palm Tree Bark by Dimitrios Savva and Rico Cilliers. Island Tree 01 by Rob Tuytel and Rico Cilliers.</p>
 <a target="_blank" href="research/scan-survey.md">Material artists, licences and processing</a>
 <a target="_blank" href="research/terrain.md">Terrain and skyline checks</a>
 <a target="_blank" href="research/history.md">Historical research</a>
 <a target="_blank" href="research/daily.md">The daily timetable</a>
 <p>All visualizations are generated. Photographs are linked for reference only. Records without retrieved evidence are identified as leads.</p>
 ${cite(sources.map((s) => s.id))}`
}
export function mapSVG(date: string, x: number, z: number, heading: number, wide = false) {
  const w = wide ? 1480 : 512,
    ox = wide ? 338 : 92,
    oz = wide ? 480 : 270
  const path = (pts: number[][]) => pts.map((p) => p.join(',')).join(' ')
  return `<svg viewBox="${-ox} ${-oz} ${w} ${w * 0.89}" role="img" aria-label="Campus map, true north up" class="carto">
 <rect x="${-ox}" y="${-oz}" width="${w}" height="${w}" fill="#253d33"/>
 <g stroke="#52614b" fill="none" stroke-width="${w * 0.0022}">${Array.from({ length: 18 }, (_, i) => `<path d="M${-355 + 12 * i} -490 Q${-74 + i * 16} -211 ${-184 + i * 12} -38 T${-210 + i * 17} 760"/>`).join('')}</g>
 ${date === end ? Object.entries(plan.polygons).map(([id,ring]) => {
   const fill=id==='640475151'?'#897356':id==='1532382029'?'#365641':'#546b49'
   return `<polygon data-parcel="${id}" points="${path(ring)}" fill="${fill}"/>`
 }).join('') : ''}
 ${date === end ? pondRings.map((r) => `<polygon points="${path(r)}" fill="#43787b"/>`).join('') : ''}
 ${date === end ? routes.map((r) => `<polyline points="${path(r.points)}" fill="none" stroke="#b09b76" stroke-width="${Math.max(w / 240, r.width)}" stroke-linecap="round"/>`).join('') : ''}
 ${inventory.map((l) => (l.x === null || !visible(date, l.id) || !views.find((v) => v.id === l.id) ? '' : `<circle cx="${l.x}" cy="${l.z}" r="${w / 107}" fill="#f7d193"/>`)).join('')}
 ${(wide
   ? ['adiyogi', 'dhyanalinga', 'sarpa', 'spanda']
   : ['devi', 'dhyanalinga', 'nandi', 'sarpa', 'suryakund', 'spanda', 'alayam','chandrakund']
 )
   .map((id) => {
     const l = site(id)
     return visible(date, id)
       ? `<text text-anchor="${id === 'alayam' ? 'end' : 'start'}" x="${l.x! + ((id === 'alayam' ? -1 : 1) * w) / 66}" y="${l.z! + (id === 'nandi' ? 20 : id === 'devi' ? 17 : -6)}" fill="#fff1d8" font-size="${w / 33}">${eraName(date,id,l.name)}</text>`
       : ''
   })
   .join('')}
 <g transform="translate(${x} ${z}) rotate(${heading}) scale(${w / 320})"><circle r="10" fill="#e79744"/><path fill="#fff" d="M0 -9L6 6L0 3L-6 6Z"/></g>
 <text x="${w - ox - w * 0.06}" y="${w * 0.09 - oz}" fill="#ffefce" font-size="${w / 28}">N</text>
 </svg>`
}
export function directory(d: string, x: number, z: number, heading: number, wide: boolean) {
  const geo = toGeo(x, z)
  const here: string[] = [],
    other: string[] = []
  for (const l of inventory) {
    const i = views.findIndex((v) => v.id === l.id)
    const shown = visible(d, l.id)
    const label = i < 0 ? 'Notes' : shown ? '' : sitePhase(d, l.id) ? 'Carving study' : 'Site only'
    const list = shown ? here : other
    const name = shown ? eraName(d,l.id,l.name) : l.name
    list.push(
      `<button class="line" data-name="${name.toLowerCase()}" ${i >= 0 ? 'data-go="' + i + '"' : 'data-record="' + l.id + '"'}>${icon(MapPin)}<span>${name}</span><small>${label}</small>${icon(ChevronRight)}</button>`,
    )
  }
  return `<div class="kicker">Coimbatore · ${human(d)}</div><h2>Explore the campus</h2>
 <button class="map" id="scale" title="Change map scale">${mapSVG(d, x, z, heading, wide)}<span>${wide ? 'Closer view' : 'Full campus'}</span></button>
 <div class="credit"><a target="_blank" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> <a target="_blank" href="research/geo.md">Credits</a></div>
 <small>${geo.lat.toFixed(5)}° N, ${geo.lon.toFixed(5)}° E · approximate</small>
 <input type="search" id="find" placeholder="Find a place" aria-label="Search landmarks">
 <div id="places">${here.join('')}
 ${other.length ? `<details id="other-places"><summary>Other places by present-day name</summary><small>Travel keeps your date. These sites lack a full model for this period.</small>${other.join('')}</details>` : ''}</div>`
}
export function dateFields(date: string, past: string | null, speed: number) {
  return `<div class="kicker">Playback</div><h2>Choose a date</h2>
 <label>Scene date<input type="date" id="exact" min="${start}" max="${end}" value="${date}"></label>
 ${past ? `<label>Compare with<input type="date" id="past" min="${start}" max="${end}" value="${past}"></label>` : ''}
 <label>Playback speed<select id="speed">${[0.5, 1, 2, 4].map((n) => `<option ${speed === n ? 'selected' : ''} value="${n}">${n}×</option>`).join('')}</select></label>
 <button class="line" data-panel="history">Go to a milestone ${icon(ChevronRight)}</button>
 <p>The slider moves continuously. Buildings change only at modeled stops. Pauses in the evidence are intentional.</p>`
}
