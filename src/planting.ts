// Current planting is a density study. Only the separation of open and
// planted areas is informed by the aerial overview. No tree was digitized.
import routes from '../data/routes.json' with { type: 'json' }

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
    for (const { points, width } of routes)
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
  // Reserve the mapped ponds and the light forecourt for local planting.
  return sites.filter(([x, z]) => !(x > 69 && x < 168 && z > -56 && z < 25))
}
