/** Geometry probe only. Run check-survey.py first and start a local Vite server. */
import { open } from './browser.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const url = process.env.SURVEY_APP || 'http://127.0.0.1:5341/'
const ways = JSON.parse(readFileSync('.cache/survey/ways.json', 'utf8'))
const { page, instance, errors } = await open(800, 500)
try {
  await page.goto(new URL('smoke.html', url).href)
  const diagnostics = await page.evaluate(
    async ({ alternateBranchWithInferredFirstSegment: line, polygons }) => {
      const { blocked, height } = await import('/src/world.ts')
      const { end } = await import('/src/years.ts')
      const { planting } = await import('/src/planting.ts')
      const { paths } = await import('/src/grounds.ts')
      const { texture } = await import('/src/forms.ts')
      const { default: routes } = await import('/data/routes.json')
      const branch = routes.find((r) => r.id === 'east-approach')
      if (
        branch.period !== 'modern' ||
        branch.constructionDate !== null ||
        JSON.stringify(branch.points) !== JSON.stringify(line)
      )
        throw Error('Route registration changed')
      const west = routes.find((r) => r.id === 'sarpa-adiyogi')
      for (const [x, z] of [line[0], line.at(-1)])
        if (!west.points.some(([a, b]) => x === a && z === b)) throw Error('Disconnected branch')
      let samples = 0,
        hits = 0,
        maxY = 0
      const segments = []
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          dx = line[i][0] - x,
          dz = line[i][1] - z
        const d = Math.hypot(dx, dz),
          n = Math.ceil(d * 10)
        for (let j = 0; j <= n; j++)
          for (const side of [-2, -1, 0, 1, 2]) {
            const px = x + (dx * j) / n + (side * dz) / d
            const pz = z + (dz * j) / n - (side * dx) / d
            if (blocked(end, px, pz)) hits++
            maxY = Math.max(maxY, Math.abs(height(end, px, pz)))
            samples++
          }
        segments.push([x, z, dx, dz, d])
      }
      function sep(x, z) {
        let nearest = Infinity
        for (const [a, b, dx, dz, d] of segments) {
          const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (d * d)))
          nearest = Math.min(nearest, Math.hypot(x - a - t * dx, z - b - t * dz))
        }
        return nearest
      }
      const first = planting(),
        roots = []
      let trunkMin = Infinity
      const group = paths()
      const surfaces = {}
      for (const id of ['east-approach', 'sarpa-adiyogi', 'parking', 'nalanda-ground']) {
        const mesh = group.getObjectByName(id)
        if (!mesh || mesh.parent?.name !== 'present-paths') throw Error('Missing modern mesh ' + id)
        const { position, normal, color } = mesh.geometry.attributes
        const n = position.count
        for (let i = 0; i < n; i++) {
          if (
            normal.getY(i) < 0.999 ||
            !Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i))
          )
            throw Error('Folded mesh ' + id)
          if (color.getW(i) < 0 || color.getW(i) > 1) throw Error('Inconsistent alpha ' + id)
        }
        const route = routes.find((r) => r.id === id)
        if (route) {
          for (const [x, z] of route.points) {
            let d = Infinity
            for (let i = 0; i < n; i++)
              d = Math.min(d, Math.hypot(position.getX(i) - x, position.getZ(i) - z))
            if (d > 0.0001) throw Error('Route mesh moved ' + id)
          }
        }
        surfaces[id] = mesh.geometry.index.count / 3
      }
      group.traverse((mesh) => {
        if (!mesh.geometry) return
        if (mesh.isInstancedMesh && mesh.material.transparent) {
          const a = mesh.instanceMatrix.array
          for (let i = 0; i < mesh.count; i++) roots.push([a[16 * i + 12], a[16 * i + 14]])
        } else if (!mesh.isInstancedMesh && mesh.material.map === texture('bark')) {
          const p = mesh.geometry.attributes.position
          for (let i = 0; i < p.count; i++)
            if (p.getY(i) < 2.1) trunkMin = Math.min(trunkMin, sep(p.getX(i), p.getZ(i)))
        }
      })
      function count(points) {
        const distances = points.map(([x, z]) => sep(x, z))
        return {
          total: points.length,
          within2: distances.filter((x) => x < 2).length,
          within3: distances.filter((x) => x < 3).length,
          minimum: +Math.min(...distances).toFixed(3),
          infringements: points
            .filter((_, i) => distances[i] < 2)
            .map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]),
        }
      }
      const existingSeededPlanting = {},
        roadPlanting = {}
      for (const [id, poly] of Object.entries(polygons)) {
        let n = 0,
          road = 0
        for (const [x, z, ...rest] of [...first, ...roots]) {
          let inside = false
          poly.forEach(([u, v], i) => {
            const [a, b] = poly[(i + 1) % poly.length]
            if (z > v != z > b && x < u + ((z - v) * (a - u)) / (b - v)) inside = !inside
          })
          if (inside) {
            if (rest.length) n++
            else road++
          }
        }
        existingSeededPlanting[id] = n
        roadPlanting[id] = road
      }
      return {
        date: end,
        samples,
        hits,
        maxY,
        targetHalfWidth: 2,
        planting: count(first),
        roadside: count(roots),
        trunkMin,
        existingSeededPlanting,
        roadPlanting,
        surfaces,
      }
    },
    ways,
  )
  console.log(JSON.stringify(diagnostics, null, 2))
  assert.equal(diagnostics.hits, 0)
  assert.equal(diagnostics.maxY, 0)
  assert.ok(diagnostics.roadside.total > 0 && diagnostics.planting.total > 0)
  assert.equal(diagnostics.samples, 21780)
  assert(diagnostics.planting.minimum >= 8)
  assert(diagnostics.roadside.minimum >= 3.4)
  assert(Number.isFinite(diagnostics.trunkMin) && diagnostics.trunkMin > 2.25)
  for (const id of [639660570, 640475151]) {
    assert.equal(diagnostics.existingSeededPlanting[id], 0)
    assert.equal(diagnostics.roadPlanting[id], 0)
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
}
