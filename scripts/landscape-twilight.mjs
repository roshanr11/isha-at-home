/**
 * Compare the same free lens at the Jan 5, 2024 sunset, near dark and noon.
 * node scripts/landscape-twilight.mjs [midmonth,match,west,...] [width] [--before]
 * --before pulls only the previous sky and terrain lighting with git show.
 */
import { createServer } from 'vite'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { open } from './browser.mjs'

const date = '2024-01-05'
const cam = [585.9127, 2.1678, 645.5506, 0.357639778, 0.02361962, 54.2407]
const west = [585.9127, 2.1678, 645.5506, 0.214, 1.896, 42]
const frames = {
  day: { hour: 10 },
  defaultDay: { hour: 10, representative: true },
  defaultNight: { hour: 20, representative: true },
  dawn: { hour: 6.32 },
  high: { hour: 18.45, cam: [585.9127, 77, 645.5506, 0.062, -2.06, 57] },
  early: { hour: 17.6 },
  sunset: { hour: 18.2 },
  midmonth: { hour: 18.45, representative: true },
  match: { hour: 18.45 },
  later: { hour: 18.625 },
  dark: { hour: 19.05 },
  night: { hour: 20 },
  west: { hour: 18.45, cam: west },
  westSun: { hour: 17.5, cam: west },
  monsoon: { hour: 18.45, rain: true },
  repeat: { hour: 18.45 },
}
const prior = process.argv.includes('--before')
const args = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const names = args[0]?.split(',') ?? Object.keys(frames)
const width = Number(args[1] ?? 800)
const height = Math.round((width * 1068) / 1600)
const dir = '.cache/landscape-twilight/' + (prior ? 'before' : 'after')
fs.mkdirSync(dir, { recursive: true })
const report = {}
const dev = await createServer({
  plugins: [
    {
      name: 'dusk-study',
      enforce: 'pre',
      transform(_, id) {
        if (prior)
          for (const file of ['src/sky.ts', 'src/daylight.ts', 'src/canopy-relief.ts'])
            if (id.endsWith('/' + file))
              return execFileSync('git', ['show', 'dedfaa5:' + file], { encoding: 'utf8' })
      },
      resolveId(id) {
        if (id === '/dusk-three.js') return id
      },
      load(id) {
        if (id === '/dusk-three.js') return 'export * from "three"'
      },
    },
  ],
  logLevel: 'error',
  cacheDir: '.cache/vite-twilight',
  server: {
    host: '127.0.0.1',
    port: Number(process.env.TWILIGHT_PORT ?? 5575),
    strictPort: true,
    hmr: false,
    watch: null,
  },
})
await dev.listen()
const { instance, page, errors } = await open(width, height)
try {
  await page.goto(new URL('smoke.html', dev.resolvedUrls.local[0]).href)
  await page.evaluate(async () => {
    const { create } = await import('/src/world.ts')
    const canvas = document.createElement('canvas')
    document.body.replaceChildren(canvas)
    document.body.style.margin = '0'
    canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false })
    const T = await import('/dusk-three.js')
    const assets = new Promise((resolve, reject) => {
      T.DefaultLoadingManager.onLoad = resolve
      T.DefaultLoadingManager.onError = (path) => reject(new Error('Missing asset ' + path))
    })
    const world = create(canvas)
    await assets
    const { cam, scene } = world
    const gl = world.renderer.getContext()
    const rgba = new Uint8Array(4)
    const sun = scene.children.find((o) => o.isDirectionalLight)
    window.captureLandscape = ({ cam: pose, hour, date, rain = false, representative = false }) => {
      world.resize()
      cam.position.fromArray(pose)
      cam.rotation.set(pose[3], pose[4], 0, 'YXZ')
      cam.fov = pose[5]
      cam.updateProjectionMatrix()
      const t = performance.now()
      world.draw(
        date,
        hour,
        0,
        undefined,
        false,
        false,
        false,
        false,
        1,
        rain,
        false,
        representative ? undefined : date,
      )
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
      const ms = Math.round(performance.now() - t)
      return {
        pose,
        date,
        hour,
        month: 1,
        rain,
        representative,
        width: innerWidth,
        height: innerHeight,
        ms,
        triangles: window.stats.triangles,
        calls: window.stats.drawCalls,
        light: sun.position.clone().sub(sun.target.position).normalize().toArray(),
        intensity: sun.intensity,
        fog: scene.fog.color.toArray(),
      }
    }
  })
  await page.waitForLoadState('networkidle')
  for (const name of names) {
    const frame = frames[name]
    assert.ok(frame, 'Unknown frame ' + name)
    const stats = await page.evaluate((frame) => window.captureLandscape(frame), { cam, date, ...frame })
    if (!prior && name === 'match')
      assert(Math.abs(stats.light[1] + 0.068336621) < 1e-6, 'Full-date direction absent')
    if (name === 'midmonth') assert(Math.abs(stats.light[1] + 0.0474578) < 1e-6)
    const bytes = await page.screenshot({ path: dir + '/' + name + '.png', timeout: 60000 })
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    console.log(name, stats.ms, stats.triangles, stats.calls, sha256.slice(0, 12))
    report[name] = { ...stats, sha256 }
  }
  fs.writeFileSync(dir + '/review.json', JSON.stringify(report, null, 2) + '\n')
  if (report.match && report.repeat) assert.equal(report.match.sha256, report.repeat.sha256)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await dev.close()
}
