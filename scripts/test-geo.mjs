import { planting } from '../src/planting.ts'
import osm from '../data/osm-sample.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { origin, toLocal, toGeo, toYaw } from '../src/geo.ts'
import sites from '../data/landmarks.json' with { type: 'json' }
import routes from '../data/routes.json' with { type: 'json' }
import { readFileSync, readdirSync } from 'node:fs'
import events from '../data/timeline.json' with { type: 'json' }

const data = new URL('../data/', import.meta.url)
const sourceIds = new Set(
  readdirSync(data)
    .filter((file) => file === 'sources.json' || file.endsWith('-sources.json'))
    .flatMap((file) => JSON.parse(readFileSync(new URL(file, data), 'utf8')))
    .map((item) => item.id),
)
const eventIds = new Set(events.map((item) => item.id))
const byId = Object.fromEntries(sites.map((item) => [item.id, item]))
assert.equal(Object.keys(byId).length, sites.length)
assert.deepEqual(toLocal(origin.lat, origin.lon), { x: 0, z: 0 })
assert.ok(toLocal(origin.lat + 0.001, origin.lon).z < -110)
assert.ok(toLocal(origin.lat, origin.lon + 0.001).x > 109)
assert.equal(toYaw(180), 0)
for (let i = -12; i <= 12; i++)
  for (let j = -12; j <= 12; j++) {
    const { lat, lon } = toGeo(i * 1000, j * 1000)
    const { x, z } = toLocal(lat, lon)
    assert.ok(Math.hypot(x - i * 1000, z - j * 1000) < 1e-7)
  }
for (const site of sites) {
  for (const id of site.sources) assert.ok(sourceIds.has(id), 'Unknown source ' + id)
  for (const id of site.events) assert.ok(eventIds.has(id), 'Unknown event ' + id)
  if (site.lat == null) {
    assert.deepEqual([site.lon, site.x, site.z], [null, null, null])
    continue
  }
  const { x, z } = toLocal(site.lat, site.lon)
  assert.ok(Math.hypot(x - site.x, z - site.z) < 0.1, 'mixed axes or rounding for ' + site.id)
}
const { dhyanalinga: dome, nandi, suryakund, adiyogi, yogeshwar } = byId
function lateral(site) {
  const a = toYaw(dome.bearing)
  return (site.x - dome.x) * Math.cos(a) - (site.z - dome.z) * Math.sin(a)
}
assert.ok(Math.abs(lateral(nandi)) < 1 && Math.abs(lateral(suryakund)) < 2)
assert.equal(yogeshwar.x, adiyogi.x)
assert.equal(yogeshwar.z - adiyogi.z, 25)

// Independent check of arithmetic only. Both sources rely on OSM.
for (const [id, e, n] of [
  ['spanda', 174, 205],
  ['bhiksha', 222, 353],
]) {
  const delta = Math.hypot(dome.x + e - byId[id].x, dome.z - n - byId[id].z)
  assert.ok(delta < 2, id + ' mismatch')
  console.log(id + ' relative offset discrepancy ' + delta.toFixed(2) + ' m')
}
// Cross-check fixed polygon areas and source identities separately from the
// browser's triangulation. A coordinate match does not establish an entrance.
assert(sourceIds.has(osm.pondSource))
assert.equal(Object.keys(osm.ponds).length, 2)
for (const [ref, points] of Object.entries(osm.ponds)) {
  const ring = points.map(([lon, lat]) => toLocal(lat, lon))
  assert.deepEqual(ring[0], ring.at(-1))
  const area = ring.slice(1).reduce((sum, p, i) => sum + (p.x * ring[i].z - p.z * ring[i].x) * 0.5, 0)
  const expected = { 'way/640475162': 1124.524, 'way/640475164': 1103.687 }[ref]
  assert(Math.abs(area - expected) < 0.001, ref + ' ring area, winding or source changed')
  console.log(ref, ring.length - 1, 'segments', area.toFixed(3), 'square metres')
}
for (const [id, p] of Object.entries(osm.points)) {
  assert(sourceIds.has(p.source))
  if (!byId[id]) continue
  const { x, z } = toLocal(p.lat, p.lon)
  const distance = Math.hypot(x - byId[id].x, z - byId[id].z)
  if (id === 'nandi' || id === 'dhyanalinga') assert(distance < 0.08)
  assert(byId[id].sources.includes(p.source))
  console.log(id, 'map point to model reference point', distance.toFixed(2), 'm')
}
const graph = new Map()
for (const route of routes) {
  assert.ok(sourceIds.has(route.source))
  assert.ok(route.width > 0 && route.points.length > 1)
  let length = 0
  route.points.forEach(([x, z], i) => {
    const key = [x, z].join(',')
    if (!graph.has(key)) graph.set(key, new Set())
    if (i === 0) return
    const [px, pz] = route.points[i - 1],
      previous = [px, pz].join(',')
    length += Math.hypot(x - px, z - pz)
    assert.notEqual(previous, key)
    graph.get(previous).add(key)
    graph.get(key).add(previous)
  })
  assert.ok(Math.abs(route.lengthMetres - length) <= 0.051)
}
const visited = new Set([graph.keys().next().value])
for (const key of visited) for (const next of graph.get(key)) visited.add(next)
assert.equal(visited.size, graph.size, 'disconnected route graph')
console.log(
  '625 coordinate round trips, ' +
    sites.length +
    ' places, ' +
    routes.length +
    ' paths, ' +
    visited.size +
    ' connected nodes checked.',
)

const stems = planting()
assert(stems.length > 500)
let clearance = Infinity
for (const [x, z] of stems)
  for (const { points, width } of routes)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        dx = points[i][0] - a,
        dz = points[i][1] - b
      const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      clearance = Math.min(clearance, Math.hypot(x - a - t * dx, z - b - t * dz) - width / 2)
    }
assert(clearance >= 6)
console.log(
  stems.length,
  'illustrative stems, minimum clearance from route edge',
  clearance.toFixed(2),
  'm',
)
