import { open } from './browser.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const server = await createServer({ cacheDir: '.cache/vite-terrain', server: { port: 5186, hmr: false } })
await server.listen()
const width = 870,
  height = 489
const { instance, page, errors } = await open(width, height)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const checks = await page.evaluate(
    async ({ width, height }) => {
      const deps = await (await fetch('/src/terrain.ts')).text()
      const T = await import(deps.match(/from ["'](.*?three\.js[^"']*)["']/)[1])
      const { terrain, selectTerrain } = await import('/src/terrain.ts')
      const { rotationPreview } = await import('/src/rotation-preview.ts')
      const { atmosphere } = await import('/src/sky.ts')
      const scene = new T.Scene(),
        ground = terrain(),
        relief = ground.children[0],
        crown = ground.children[1].geometry
      scene.add(ground)
      const sun = atmosphere(scene)
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.setSize(width, height)
      document.body.replaceChildren(renderer.domElement)
      const cam = new T.PerspectiveCamera(44.42, width / height, 0.1, 18000)
      const checks = JSON.parse(await (await fetch('/data/terrain-horizon.json')).text()).cameras
      const positions = relief.geometry.getAttribute('position'),
        indices = relief.geometry.index.array
      const index = relief.geometry.index
      cam.fov = 56
      cam.updateProjectionMatrix()
      if (!selectTerrain(ground, true, cam, 288)) throw Error('Expected a movement index')
      const motionTriangles = relief.geometry.index.count / 3
      if (selectTerrain(ground, false, cam, 288) || relief.geometry.index !== index)
        throw Error('Still frame retained the movement index')
      if (selectTerrain(ground, true, cam, 1440)) throw Error('Excessive projected terrain error')
      cam.fov = 30
      cam.updateProjectionMatrix()
      if (selectTerrain(ground, true, cam, 144)) throw Error('Narrow lens used the movement index')
      cam.fov = 44.42
      cam.updateProjectionMatrix()
      let reversed = 0
      const border = new Set()
      for (let i = 0; i < indices.length; i++) {
        const a = indices[i],
          b = indices[i % 3 === 2 ? i - 2 : i + 1]
        if (!border.delete(b * positions.count + a)) border.add(a * positions.count + b)
      }
      // There must be no internal holes where the district raster ended.
      let gaps = 0
      for (const edge of border) {
        const a = Math.floor(edge / positions.count),
          b = edge % positions.count
        const sameLimit = (a, b) => a === b && Math.abs(a) === 12000
        if (
          !sameLimit(positions.getX(a), positions.getX(b)) &&
          !sameLimit(positions.getZ(a), positions.getZ(b))
        )
          gaps++
      }
      const a = new T.Vector3(),
        b = new T.Vector3(),
        c = new T.Vector3()
      for (let i = 0; i < indices.length; i += 3) {
        a.fromBufferAttribute(positions, indices[i])
        b.fromBufferAttribute(positions, indices[i + 1])
        c.fromBufferAttribute(positions, indices[i + 2])
        if (b.sub(a).cross(c.sub(a)).y <= 0) reversed++
      }
      window.drawTerrain = (name, az, pitch, hour) => {
        cam.position.fromArray(checks[name].xyz)
        cam.rotation.set((pitch * Math.PI) / 180, (-az * Math.PI) / 180, 0, 'YXZ')
        sun(hour, cam.position)
        renderer.render(scene, cam)
        return renderer.info.render.triangles
      }
      // Project each edge to the camera's bearing plane and retain its top intercept.
      // Geometry triangles are planar, so a skyline extremum lies on an edge.
      function silhouette([x, y, z], az, mesh) {
        const positions = mesh.getAttribute('position'),
          indices = mesh.index.array
        const sin = Math.sin((az * Math.PI) / 180),
          cos = Math.cos((az * Math.PI) / 180)
        const side = new Float64Array(positions.count),
          depth = new Float64Array(positions.count),
          rise = new Float64Array(positions.count)
        for (let i = 0; i < positions.count; i++) {
          const dx = positions.getX(i) - x,
            dz = positions.getZ(i) - z
          side[i] = dx * cos + dz * sin
          depth[i] = dx * sin - dz * cos
          rise[i] = positions.getY(i) - y
        }
        let slope = -Infinity
        for (let i = 0; i < indices.length; i++) {
          const a = indices[i],
            b = indices[i % 3 === 2 ? i - 2 : i + 1]
          if (side[a] === side[b] || side[a] * side[b] > 0) continue
          const t = side[a] / (side[a] - side[b])
          const d = depth[a] * (1 - t) + depth[b] * t
          if (d > 0) slope = Math.max(slope, (rise[a] * (1 - t) + rise[b] * t) / d)
        }
        return (Math.atan(slope) * 180) / Math.PI
      }
      const errors = [],
        fringe = [],
        combined = []
      for (const camera of Object.values(checks)) {
        for (const [az, elevation] of camera.profile.filter(([az]) => az % 2 === 0)) {
          const ground = silhouette(camera.xyz, az, relief.geometry)
          const height = Math.max(ground, silhouette(camera.xyz, az, crown))
          fringe.push(height - ground)
          combined.push(Math.abs(height - elevation))
          errors.push(Math.abs(ground - elevation))
        }
      }
      // Exercise coverage, invalidation and translation with a tiny scene.
      // A stable centre colour must change when the era changes. A cache hit
      // should draw only the two triangles of the reprojected image.
      const preview = rotationPreview(renderer)
      const toy = new T.Scene()
      const marker = new T.Mesh(new T.BoxGeometry(14, 14, 1), new T.MeshBasicMaterial({ color: 0xff0000 }))
      marker.position.z = -5
      toy.add(marker)
      const eye = new T.PerspectiveCamera(53, width / height, 0.092, 50)
      const accelerated =
        renderer.capabilities.maxSamples > 1 && renderer.extensions.has('EXT_color_buffer_float')
      function inspect(key, expectedHit) {
        preview(toy, eye, key)
        const hit = renderer.info.render.triangles === 2
        if (hit !== (accelerated && expectedHit)) throw Error('Unexpected rotation preview cache state')
        const gl = renderer.getContext()
        const pixel = new Uint8Array(4)
        gl.readPixels(width >> 1, height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        if (pixel[key === 'early' ? 0 : 1] < 225 || pixel[key === 'early' ? 1 : 0] > 15)
          throw Error('Stale era colour')
      }
      inspect('early', false)
      eye.rotation.y = 0.03
      inspect('early', true)
      marker.material.color.setHex(0x00ff00)
      inspect('today', false)
      eye.position.x = 0.35
      inspect('today', false)
      inspect('today', false)
      inspect('today', true)
      eye.rotation.y = 0.42
      inspect('today', false)
      preview.clear()
      inspect('today', false)
      return {
        triangles: indices.length / 3,
        motionTriangles,
        accelerated,
        reversed,
        gaps,
        crownTriangles: crown.index.array.length / 3,
        meanCrownRise: fringe.reduce((a, b) => a + b, 0) / fringe.length,
        maxCrownRise: Math.max(...fringe),
        meanCombinedError: combined.reduce((a, b) => a + b, 0) / combined.length,
        maxCombinedError: Math.max(...combined),
        samples: errors.length,
        meanError: errors.reduce((a, b) => a + b, 0) / errors.length,
        maxError: Math.max(...errors),
      }
    },
    { width, height },
  )
  console.log(checks)
  fs.mkdirSync('.cache/terrain', { recursive: true })
  for (const [name, az, pitch, hour] of [
    ['dhyanalinga', 277, 10, 9],
    ['adiyogi', -6.4, 14.37, 9],
    ['dhyanalinga', 315, 10, 16],
  ]) {
    await page.evaluate((args) => window.drawTerrain(...args), [name, az, pitch, hour])
    await page.screenshot({ path: '.cache/terrain/' + name + '-' + az + '.png' })
  }
  assert.equal(checks.reversed, 0)
  assert.ok(checks.motionTriangles < checks.triangles / 4)
  assert.equal(checks.samples, 360)
  assert.equal(checks.gaps, 0)
  assert.ok(checks.maxCrownRise < 0.3)
  assert.ok(checks.maxCombinedError < 0.5)
  assert.ok(checks.meanError < 0.1)
  assert.ok(checks.maxError < 0.5)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
