/**
 * Run the real camera movement path and check the transitions back to full
 * quality. GPU readbacks are synchronized here only, never in the app.
 * Usage: node scripts/measure-rotation.mjs [width]
 */
import { createServer } from 'vite'
import { open } from './browser.mjs'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const width = +(process.argv[2] ?? 720)
const height = Math.round(width * 0.6)
const folder = '.cache/landscape-depth/rotation'
mkdirSync(folder, { recursive: true })
const server = await createServer({
  cacheDir: '.cache/vite-rotation',
  server: { host: '127.0.0.1', port: 5551, hmr: false, watch: null },
  logLevel: 'warn',
})
await server.listen()
const { instance, page, errors } = await open(width, height)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  await page.evaluate(async () => {
    const deps = await (await fetch('/src/terrain.ts')).text()
    const T = await import(deps.match(/from ["'](.*?three\.js[^"']*)["']/)[1])
    const { create } = await import('/src/world.ts')
    const { views } = await import('/src/views.ts')
    const { end } = await import('/src/years.ts')
    const canvas = document.createElement('canvas')
    document.body.replaceChildren(canvas)
    const loaded = new Promise((resolve, reject) => {
      T.DefaultLoadingManager.onLoad = resolve
      T.DefaultLoadingManager.onError = reject
    })
    const world = create(canvas)
    await loaded
    const { cam, renderer, scene } = world
    const gl = renderer.getContext()
    const pixel = new Uint8Array(4)
    const terrain = scene.getObjectByName('dem-velliangiri').children[0]
    const early = '1995-01-01'
    const viewsToCheck = {
      early: [0, 9, early],
      gallery: [0, 20, end],
      hill: [18, 8, end],
      plaza: [6, 10, end],
    }
    window.dragFrame = ({ name, delta = 0, moving = true, wipe = 0 }) => {
      const [id, hour, date] = viewsToCheck[name]
      const view = views[id]
      cam.position.copy(view.eye)
      cam.lookAt(view.aim)
      cam.rotation.set(cam.rotation.x, cam.rotation.y + delta, 0, 'YXZ')
      cam.fov = view.fov
      cam.updateProjectionMatrix()
      const start = performance.now()
      world.draw(date, hour, wipe, early, false, moving)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return {
        date,
        hour,
        delta,
        moving,
        wipe,
        ms: Math.round(performance.now() - start),
        gpu: window.stats.gpu,
        triangles: window.stats.triangles,
        calls: window.stats.drawCalls,
        surfaceTriangles: terrain.geometry.index.count / 3,
        image: !moving ? canvas.toDataURL() : null,
      }
    }
  })
  const report = []
  async function frame(label, request) {
    const { image, ...record } = await page.evaluate((r) => window.dragFrame(r), request)
    if (image) record.sha256 = createHash('sha256').update(image).digest('hex')
    report.push({ label, ...record })
    console.log(label, record.ms + ' ms', record.calls + ' calls', record.triangles + ' triangles')
    writeFileSync(folder + '/profile.json', JSON.stringify(report, null, 2) + '\n')
    return record
  }
  const still = await frame('before', { name: 'early', moving: false })
  const accelerated = /swiftshader|llvmpipe/i.test(still.gpu)
  for (const name of ['early', 'gallery', 'hill', 'plaza']) {
    const first = await frame(name + ' first', { name })
    assert.ok(first.triangles > 2)
    for (let i = 1; i <= 5; i++) {
      const tick = await frame(name + ' ' + i, { name, delta: i * 0.018 })
      // The first turn after a translation may need to capture a wider view.
      if (i >= 2 && accelerated) assert.equal(tick.triangles, 2)
    }
    await page.screenshot({ path: folder + '/' + name + '.png', timeout: 90000 })
  }
  const wipe = await frame('wipe', { name: 'gallery', wipe: 0.5 })
  assert.ok(wipe.triangles > 2)
  assert.equal(wipe.surfaceTriangles, still.surfaceTriangles)
  const replay = await frame('after', { name: 'early', moving: false })
  assert.equal(still.sha256, replay.sha256)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
