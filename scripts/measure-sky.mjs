/**
 * Isolate the full-sky cost on SwiftShader. Alternate the prior shader and
 * current shader to avoid comparing two separate periods of machine load.
 * Run node scripts/measure-sky.mjs in a checkout containing dedfaa5.
 */
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { open } from './browser.mjs'
const host = await createServer({
  plugins: [
    {
      name: 'sky-benchmark',
      resolveId(id) {
        if (['/prior-sky.ts', '/prior-daylight.ts', '/sky-three.js'].includes(id)) return id
      },
      load(id) {
        if (id === '/sky-three.js') return 'export * from "three"'
        if (id === '/prior-sky.ts' || id === '/prior-daylight.ts') {
          const source = 'dedfaa5:src/' + id.slice('/prior-'.length)
          return execFileSync('git', ['show', source], { encoding: 'utf8' })
            .replace("'./forms'", "'/src/forms.ts'")
            .replace("'./daylight'", "'/prior-daylight.ts'")
        }
      },
    },
  ],
  cacheDir: '.cache/vite-sky-benchmark',
  logLevel: 'warn',
  server: { host: '127.0.0.1', port: 5576, strictPort: true, hmr: false, watch: null },
})
await host.listen()
const { instance, page, errors } = await open(384, 216)
try {
  await page.goto(host.resolvedUrls.local[0] + 'smoke.html')
  const report = await page.evaluate(async () => {
    const a = await import('/prior-sky.ts')
    const b = await import('/src/sky.ts')
    const T = await import('/sky-three.js')
    const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
    renderer.setSize(innerWidth, innerHeight)
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    const cam = new T.PerspectiveCamera(54.2407, innerWidth / innerHeight, 0.092, 19000)
    cam.position.set(585.9127, 2.1678, 645.5506)
    const gl = renderer.getContext()
    const pixels = new Uint8Array(4)
    const scenes = [a, b].map(({ atmosphere }) => {
      const scene = new T.Scene()
      return { scene, update: atmosphere(scene) }
    })
    const result = {}
    for (const hour of [10, 18.45, 20]) {
      const samples = [[], []]
      for (let i = -2; i < 9; i++) {
        for (const j of [i & 1, 1 - (i & 1)]) {
          const { scene, update } = scenes[j]
          cam.rotation.set(0.358, 0.024 + 0.006 * i, 0, 'YXZ')
          update(hour, cam.position, false, false, 1)
          const stamp = performance.now()
          renderer.render(scene, cam)
          gl.readPixels(12, 12, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          if (i >= 0) samples[j].push(Math.round(performance.now() - stamp))
        }
      }
      result[hour] = { samples, medians: samples.map((arr) => [...arr].sort((a, b) => a - b)[4]) }
    }
    return result
  })
  console.log(JSON.stringify(report))
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await host.close()
}
