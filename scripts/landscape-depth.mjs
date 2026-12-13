/**
 * Repeatable integrated landscape review in one browser and scene. Run with
 * SITE=http://127.0.0.1:5173/ node scripts/landscape-depth.mjs [pond,hill,...]
 * against a local Vite authoring server. Camera list in the output JSON.
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { open } from './browser.mjs'

const frames = {
  night: { view: 0, hour: 20 },
  early: { view: 0, hour: 9, date: '1995-01-01' },
  hill: { view: 18, hour: 8 },
  nandi: { view: 9, hour: 10 },
  adiyogi: { view: 6, hour: 10 },
  pond: { cam: [158, 10, -12, 0.089, 1.486, 44], hour: 10, height: 570 },
  fit: { cam: [158, 10, -12, 0.06462, 1.4715, 40.56508], hour: 10, height: 570 },
  southwest: { cam: [585.5, 2, 645, 0.109, 1.82, 39], hour: 11 },
  mist: { view: 18, hour: 8, mist: true },
  rain: { view: 18, hour: 8, rain: true },
  dusk: { view: 18, hour: 18 },
  repeat: { view: 0, hour: 9, date: '1995-01-01' },
}
const names = process.argv[2]?.split(',') ?? Object.keys(frames)
const dir = '.cache/landscape-depth'
fs.mkdirSync(dir, { recursive: true })
const report = {}
const { instance, page, errors } = await open(1000, 600)
try {
  await page.goto(new URL('smoke.html', process.env.SITE ?? 'http://127.0.0.1:5173/').href)
  await page.evaluate(async () => {
    const { create } = await import('/src/world.ts')
    const { views } = await import('/src/views.ts')
    const { end } = await import('/src/years.ts')
    const canvas = document.createElement('canvas')
    document.body.replaceChildren(canvas)
    document.body.style.margin = '0'
    canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false })
    const deps = await (await fetch('/src/terrain.ts')).text()
    const T = await import(deps.match(/from ["'](.*?three\.js[^"']*)["']/)[1])
    let complete
    const assets = new Promise((resolve, reject) => {
      complete = resolve
      T.DefaultLoadingManager.onError = (path) => reject(new Error('Missing asset ' + path))
    })
    T.DefaultLoadingManager.onLoad = complete
    const world = create(canvas)
    await assets
    const { cam, scene } = world
    window.captureLandscape = ({ view, cam: pose, hour, date = end, mist = false, rain = false }) => {
      scene.traverse((o) => {
        const map = o.material?.map
        if (map && !map.image) throw Error('Missing map on ' + o.name)
      })
      world.resize()
      if (pose) {
        cam.position.fromArray(pose)
        cam.rotation.set(pose[3], pose[4], 0, 'YXZ')
        cam.fov = pose[5]
      } else {
        const v = views[view]
        cam.position.copy(v.eye)
        cam.lookAt(v.aim)
        cam.rotation.set(cam.rotation.x, cam.rotation.y, 0, 'YXZ')
        cam.fov = v.fov
      }
      cam.updateProjectionMatrix()
      world.draw(date, hour, 0, undefined, mist, false, false, false, 12, rain)
      return {
        date,
        hour,
        width: innerWidth,
        height: innerHeight,
        mist,
        rain,
        pose: [...cam.position.toArray(), cam.rotation.x, cam.rotation.y, cam.fov],
        triangles: window.stats.triangles,
        calls: window.stats.drawCalls,
      }
    }
  })
  await page.waitForLoadState('networkidle')
  for (const name of names) {
    const frame = frames[name]
    assert.ok(frame, 'Unknown frame ' + name)
    await page.setViewportSize({ width: 1000, height: frame.height ?? 600 })
    const stats = await page.evaluate((frame) => window.captureLandscape(frame), frame)
    const bytes = await page.screenshot({ path: dir + '/' + name + '.png', timeout: 60000 })
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    console.log(name, stats.triangles, stats.calls, sha256.slice(0, 12))
    report[name] = { ...stats, sha256 }
  }
  fs.writeFileSync(dir + '/review.json', JSON.stringify(report, null, 2) + '\n')
  if (report.early && report.repeat) assert.equal(report.early.sha256, report.repeat.sha256)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
}
