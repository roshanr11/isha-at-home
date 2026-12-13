/** Two 2026 OSM pond outlines. © OpenStreetMap contributors, ODbL.
 * WGS84 to local metres. The same vertices drive the map, water and collision.
 */
import sample from '../data/osm-sample.json'
import { toLocal } from './geo'

export const pondRings = Object.values(sample.ponds).map((ring) =>
  ring.map(([lon, lat]) => {
    const { x, z } = toLocal(lat, lon)
    return [x, z]
  }),
)

// Signed distance in metres. Negative means inside an open-water polygon.
export function waterDistance(x: number, z: number) {
  let nearest = Infinity
  for (const ring of pondRings) {
    let hit = false
    let squared = Infinity
    for (let j = 1; j < ring.length; j++) {
      const [a, b] = ring[j - 1],
        [c, d] = ring[j]
      const dx = c - a,
        dz = d - b
      if (b > z !== d > z && x < a + ((z - b) * dx) / dz) hit = !hit
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      squared = Math.min(squared, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
    }
    if (hit) return -Math.sqrt(squared)
    nearest = Math.min(nearest, squared)
  }
  return Math.sqrt(nearest)
}
