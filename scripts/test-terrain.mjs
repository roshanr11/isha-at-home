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
      const { terrain } = await import('/src/terrain.ts')
      const { atmosphere } = await import('/src/sky.ts')
      const scene = new T.Scene(),
        ground = terrain(),
        relief = ground.children[0]
      scene.add(ground)
      const sun = atmosphere(scene)
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.setSize(width, height)
      document.body.replaceChildren(renderer.domElement)
      const cam = new T.PerspectiveCamera(44.42, width / height, 0.1, 18000)
      const checks = JSON.parse(await (await fetch('/data/terrain-horizon.json')).text()).cameras
      const positions = relief.geometry.getAttribute('position'),
        indices = relief.geometry.index.array
      let reversed = 0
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
      function silhouette([x, y, z], az) {
        const sin = Math.sin((az * Math.PI) / 180),
          cos = Math.cos((az * Math.PI) / 180)
        const side = [],
          depth = [],
          rise = []
        for (let i = 0; i < positions.count; i++) {
          const dx = positions.getX(i) - x,
            dz = positions.getZ(i) - z
          side.push(dx * cos + dz * sin)
          depth.push(dx * sin - dz * cos)
          rise.push(positions.getY(i) - y)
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
      const errors = []
      for (const camera of Object.values(checks)) {
        for (const [az, elevation] of camera.profile.filter(([az]) => az % 2 === 0)) {
          const delta = silhouette(camera.xyz, az) - elevation
          errors.push(Math.abs(delta))
        }
      }
      return {
        triangles: indices.length / 3,
        reversed,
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
  assert.equal(checks.samples, 360)
  assert.ok(checks.meanError < 0.1)
  assert.ok(checks.maxError < 0.5)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
