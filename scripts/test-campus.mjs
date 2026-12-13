/** External architecture review and route continuity check. Requires a WebGL2 browser. */
import { open } from './browser.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const server = await createServer({
  cacheDir: '.cache/vite-campus',
  server: { port: 5188, hmr: false },
  plugins: [
    {
      name: 'campus-review',
      resolveId(id) {
        if (id === '/review-three.js') return id
      },
      load(id) {
        if (id === '/review-three.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const { instance, page, errors } = await open(800, 500)
try {
  // Optional integrated review. Run node scripts/test-campus.mjs --views=12,13,14,16
  // to render the actual application at the saved cameras with only the UI hidden.
  const views = process.argv.find((arg) => arg.startsWith('--views='))
  if (views) {
    const selected = views.slice('--views='.length).split(',').map(Number)
    fs.mkdirSync('.cache', { recursive: true })
    await page.goto(server.resolvedUrls.local[0] + '?v=' + selected[0])
    await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 90000 })
    await page.addStyleTag({ content: 'main{display:none!important}' })
    for (const v of selected) {
      await page.evaluate((v) => {
        document.getElementById('settings').click()
        const select = document.getElementById('view')
        select.value = String(v)
        select.dispatchEvent(new Event('change'))
      }, v)
      await page.waitForFunction(
        (v) => new URLSearchParams(location.search).get('v') === String(v) && window.stats?.triangles > 0,
        v,
      )
      await page.screenshot({ path: '.cache/campus-camera-' + v + '.png', timeout: 60000 })
      console.log(
        'Camera ' + v,
        await page.evaluate(() => [window.stats.triangles, window.stats.drawCalls]),
      )
    }
    assert.deepEqual(errors, [])
  } else {
    await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
    const result = await page.evaluate(async () => {
      const T = await import('/review-three.js')
      const { campus, campusBlocked, campusHeight } = await import('/src/campus.ts')
      const { default: routes } = await import('/data/routes.json')
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.setSize(800, 500)
      document.body.append(renderer.domElement)
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.shadowMap.enabled = true
      const scene = new T.Scene(),
        cam = new T.PerspectiveCamera(52, 1.6, 0.13, 820)
      const group = campus()
      scene.add(group)
      const lawn = new T.Mesh(
        new T.PlaneGeometry(800, 800),
        new T.MeshStandardMaterial({ color: 0x76774c }),
      )
      lawn.rotation.x = -Math.PI / 2
      lawn.position.y = -0.015
      lawn.receiveShadow = true
      scene.add(lawn)
      scene.background = new T.Color(0x99bee0)
      scene.add(new T.HemisphereLight(0xfffbf3, 0x978473, 1.52))
      const sun = new T.DirectionalLight(0xffebc9, 2.08)
      sun.castShadow = true
      Object.assign(sun.shadow.camera, { left: -75, right: 75, bottom: -75, top: 75 })
      sun.shadow.mapSize.set(1536, 1536)
      sun.shadow.bias = -0.0003
      scene.add(sun, sun.target)
      window.draw = (position, target) => {
        cam.position.set(...position)
        cam.lookAt(...target)
        sun.target.position.set(...target)
        sun.position.set(...target).add(new T.Vector3(65, 122, -38))
        renderer.render(scene, cam)
      }
      const blocked = []
      let count = 0
      for (const { id, points } of routes) {
        for (let i = 1; i < points.length; i++) {
          const [x, z] = points[i - 1],
            dx = points[i][0] - x,
            dz = points[i][1] - z
          const steps = Math.ceil(Math.hypot(dx, dz) * 10)
          for (let j = 0; j <= steps; j++) {
            count++
            if (campusBlocked(x + (dx * j) / steps, z + (dz * j) / steps)) {
              blocked.push([id, i, x + (dx * j) / steps, z + (dz * j) / steps])
              break
            }
          }
        }
      }
      const bridge = group.getObjectByName('ponds')
      const crest = bridge.localToWorld(new T.Vector3(1.225, 0, 0))
      const middle = campusHeight(crest.x, crest.z)
      const slotBlocked = campusBlocked(bridge.position.x, bridge.position.z)
      const waterMesh = bridge.getObjectByProperty('isReflector', true)
      const geometry = waterMesh.geometry
      let waterArea = 0
      const pt = (i) =>
        new T.Vector3().fromBufferAttribute(geometry.attributes.position, geometry.index.getX(i))
      for (let j = 0; j < geometry.index.count; j += 3) {
        waterArea += new T.Triangle(pt(j), pt(j + 1), pt(j + 2)).getArea()
      }
      const gate = group.getObjectByName('sarpa')
      const front = gate.localToWorld(new T.Vector3(0, 0, 0))
      const pierBlocked = campusBlocked(front.x, front.z)
      const bank = bridge.localToWorld(new T.Vector3(8, 0, 4))
      const waterBlocked = campusBlocked(bank.x, bank.z)
      return { blocked, count, middle, pierBlocked, waterBlocked, slotBlocked, waterArea }
    })
    console.log(result)
    fs.mkdirSync('.cache', { recursive: true })
    for (const [id, cam, look] of [
      ['ponds', [116, 2.3, -19], [138, 2.2, -15]],
      ['sarpa', [225, 1.67, 157], [213.5, 3.45, 145.5]],
      ['campus', [72, 109, 35], [181, 0, -18]],
      ['halls', [97, 85, -94], [190, 1, -204]],
      ['chandra', [61, 5, -73], [32, 2, -74]],
      ['sadhana', [12, 22, -49], [-34, 1, -39]],
      ['bhiksha', [264, 23, -301], [244, 2, -380]],
    ]) {
      await page.evaluate(([cam, look]) => window.draw(cam, look), [cam, look])
      await page.locator('canvas').screenshot({ path: '.cache/review-' + id + '.png' })
    }
    assert.deepEqual(result.blocked, [])
    assert.equal(result.pierBlocked, true)
    assert.equal(result.waterBlocked, true)
    assert.equal(result.slotBlocked, true)
    assert.ok(Math.abs(result.waterArea - 2228.211) < 0.01)
    assert.ok(result.middle > 1.3 && result.middle < 1.5)
    assert.deepEqual(errors, [])
  }
} finally {
  await instance.close()
  await server.close()
}
