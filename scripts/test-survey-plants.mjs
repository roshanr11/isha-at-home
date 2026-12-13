/** Verify that remapping contemporary canopy does not move earlier vegetation. */
import assert from 'node:assert/strict'
import { open } from './browser.mjs'
const url = process.env.SURVEY_APP || 'http://127.0.0.1:5341/'
const { page, instance, errors } = await open(480, 300)
try {
  await page.goto(new URL('smoke.html', url).href)
  const result = await page.evaluate(async () => {
    const { woodland } = await import('/src/grove.ts')
    const { planting } = await import('/src/planting.ts')
    const { default: plan } = await import('/data/plan.json')
    const { remote, canopy } = woodland()
    // Hash only geometry. The lighting, shaders and textures can evolve independently.
    async function digest(buffer) {
      const hash = await crypto.subtle.digest('SHA-256', buffer)
      return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
    }
    async function margin(group) {
      const [mesh, shadows] = group.children
      const geom = mesh.geometry
      const hash = {}
      for (const [k, a] of Object.entries(geom.attributes)) hash[k] = await digest(a.array)
      hash.contact = await digest(shadows.instanceMatrix.array)
      return { stems: shadows.count, hash }
    }
    const [mesh, shadows] = canopy.children
    const matrices = shadows.instanceMatrix.array
    const uv = mesh.geometry.attributes.uv
    const canopyPoints = []
    const regions = { west: [], east: [], oldNorth: [], orchard: [], parking: [], lawn: [] }
    function inside([x, z], polygon) {
      let inPoly = false
      polygon.forEach(([u, v], i) => {
        const [a, b] = polygon[(i + 1) % polygon.length]
        if (z > v !== z > b && x < u + ((z - v) * (a - u)) / (b - v)) inPoly = !inPoly
      })
      return inPoly
    }
    for (let i = 0; i < shadows.count; i++) {
      const x = matrices[16 * i + 12],
        z = matrices[16 * i + 14],
        palm = Math.floor(uv.getX(12 * i) * 4) === 3 && Math.floor(uv.getY(12 * i) * 3) === 1
      const p = [x, z, +palm]
      canopyPoints.push(p)
      if (x >= 54 && x < 174 && z >= 245 && z < 553) regions.west.push(p)
      if (x >= 785 && x < 935 && z >= 134 && z < 695) regions.east.push(p)
      if (x >= 460 && x < 623 && z >= -307 && z <= -87) regions.oldNorth.push(p)
      if (inside(p, plan.polygons[1532382029])) regions.orchard.push(p)
      if (inside(p, plan.polygons[640475151])) regions.parking.push(p)
      if (inside(p, plan.polygons[639660570])) regions.lawn.push(p)
    }
    const regionsSummary = {}
    for (const [id, points] of Object.entries(regions)) {
      const palms = points.filter(([, , p]) => p === 1).length
      const positions = points.flatMap(([x, z]) => [x, z])
      regionsSummary[id] = { stems: points.length, palms }
      if (points.length) regionsSummary[id].sha256 = await digest(new Float32Array(positions))
    }
    return {
      early: await margin(remote),
      current: canopyPoints.length,
      seeded: planting().length,
      regions: regionsSummary,
    }
  })
  console.log(JSON.stringify(result, null, 2))
  // These controls were collected before the change in this same browser.
  assert.deepEqual(result.early, {
    stems: 4030,
    hash: {
      position: 'add413ee1940457cba90228a6271b6bc68e0ddab481c8dd5613c4d97d092049a',
      normal: '48f7604cde644e69d22ae8f84727198ae92bb067ff67905d953a5991c961cc44',
      uv: '8e1b3904a4b32821d2356c2d677207f41e261a63349a3dea5a0b7c90c54a7eeb',
      color: '060518c2b104e97cbfdc0cdb5b27bee8589392d75c5f127d5573b674d14640a8',
      axis: 'f33810b5e48ed5cc61378d3cee6f93860a8700cb7d44010635aa6f96ca939dd3',
      contact: '5b914f057aa0a56d3adaf237d59298b6ccf78de51725591a731fa290fe5f6d96',
    },
  })
  assert.deepEqual(result.regions.west, {
    stems: 305,
    palms: 305,
    sha256: '8c913ef114c48039a82f39b63187a054a5589957ff23574fa62eb08f9cbae65a',
  })
  assert.equal(result.current, result.seeded + result.regions.west.stems)
  for (const key of ['east', 'oldNorth', 'parking', 'lawn']) assert.equal(result.regions[key].stems, 0, key)
  const { stems, palms } = result.regions.orchard
  assert(stems >= 300 && stems < 500 && palms > 0.65 * stems && palms < stems)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
}
