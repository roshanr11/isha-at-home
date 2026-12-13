// Current planting is a density study. The contemporary open areas and
// the north orchard use secondary OSM way polygons. No tree was digitized.
// See research/survey.md for map provenance and classification checks.
import routes from '../data/routes.json' with { type: 'json' }
import plan from '../data/plan.json' with { type: 'json' }

export const lawn = plan.polygons[639660570]
export const parking = plan.polygons[640475151]
const orchard = plan.polygons[1532382029]
const branch = routes.find((r) => r.id === 'east-approach')!
const existing = routes.filter((r) => r.id !== 'east-approach')

// Positive distance is inside a parcel. Use the same coordinates for
// planting clearance and the feathered edge on the ground.
export function parcelMargin(x: number, z: number, polygon: number[][]) {
  let inside = false,
    d = Infinity
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j][0],
      b = polygon[j][1]
    const dx = polygon[i][0] - a,
      dz = polygon[i][1] - b
    if (z > b !== z > b + dz && x < a + ((z - b) * dx) / dz) inside = !inside
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
  }
  return (inside ? 1 : -1) * Math.sqrt(d)
}

export function clearOfEasternApproach(x: number, z: number, verge: number) {
  if (parcelMargin(x, z, parking) > -1.5 || parcelMargin(x, z, lawn) > -1.5) return false
  for (let i = 1; i < branch.points.length; i++) {
    const [a, b] = branch.points[i - 1],
      dx = branch.points[i][0] - a,
      dz = branch.points[i][1] - b
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < (branch.width / 2 + verge) ** 2) return false
  }
  return true
}

export function planting() {
  let state = 204156
  const rnd = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const sites: number[][] = []
  // Keep broad gaps around the modeled buildings, paths, camera axes and tanks.
  const exclusions = [
    [-53, -11, -82, -19],
    [-40, 9, -17, 24],
    [6, 102, -43, -7],
    [7, 60, -100, -44],
    [98, 169, -44, 13],
    [164, 253, -56, 55],
    [197, 234, 125, 173],
    [125, 252, -285, -174],
    [208, 344, -161, -34],
    [201, 288, -424, -330],
    [72, 119, -43, 14],
    [283, 335, 125, 214],
    [490, 729, 451, 980],
  ]
  function clear(x: number, z: number) {
    if (exclusions.some(([minX, maxX, minZ, maxZ]) => x > minX && x < maxX && z > minZ && z < maxZ))
      return false
    for (const { points, width } of existing)
      for (let i = 1; i < points.length; i++) {
        const [a, b] = points[i - 1],
          dx = points[i][0] - a,
          dz = points[i][1] - b
        const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
        if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < (width / 2 + 6) ** 2) return false
      }
    return true
  }
  // Mix irregular canopies near the public buildings with planted rows
  // on the approaches. Leave the eastern plaza and open grounds clear.
  for (let j = 0; j < 103; j++)
    for (let i = 0; i < 47; i++) {
      const gridX = -68 + i * 9.15,
        gridZ = -461 + j * 9.35
      const orchard = (gridZ > 60 && gridX < 239) || (gridZ < -70 && gridX > 138)
      if (gridZ > 223 && (gridX < 219 || gridX > 335)) continue
      const x = gridX + (rnd() - 0.5) * (orchard ? 2 : 8),
        z = gridZ + (rnd() - 0.5) * (orchard ? 2 : 8)
      const density = orchard
        ? 0.91
        : 0.78 + 0.16 * Math.sin(0.047 * x + 0.04 * z) + 0.14 * Math.cos(0.069 * z)
      if (rnd() > density || !clear(x, z)) continue
      sites.push([x, z, orchard ? 9 + rnd() * 5 : 6 + rnd() * 10, +(rnd() < (orchard ? 0.53 : 0.15))])
    }
  // Apply the later corrections after the seeded pass. Otherwise a removed
  // stem changes every subsequent random location, even across the campus.
  const revised = sites.filter(
    ([x, z]) =>
      !(x > 69 && x < 168 && z > -56 && z < 25) &&
      clearOfEasternApproach(x, z, 6) &&
      parcelMargin(x, z, orchard) < -2.6,
  )
  // OSM way 1532382029 with persistent tree cover and a 2020 coconut
  // classification. Spacing, row bearing, density and species mix inferred.
  // Give the parcel its own stream, independent of route and canopy changes.
  state = 1532382029
  for (let row = -3; row < 40; row++)
    for (let col = -6; col < 24; col++) {
      const x = 232 + 9.55 * col + 1.31 * row + (rnd() - 0.5) * 1.22,
        z = -363 + 9.55 * row - 1.31 * col + (rnd() - 0.5) * 1.22
      if (parcelMargin(x, z, orchard) < 2.5 || !clear(x, z) || rnd() > 0.94) continue
      const palm = rnd() < 0.83
      revised.push([x, z, (palm ? 9.4 : 7.7) + 5.2 * rnd(), +palm])
    }
  return revised
}
