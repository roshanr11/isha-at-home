/** Inspect the inferred Spanda shelters in the full dated scene at 1000 × 600. */
import { open } from './browser.mjs'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const server = await createServer({
  cacheDir: '.cache/spanda-bays-vite',
  server: { port: 5716, hmr: false, host: '127.0.0.1' },
  plugins: [
    {
      name: 'garden-three',
      resolveId(id) {
        if (id === '/garden-three.js') return id
      },
      load(id) {
        if (id === '/garden-three.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const { instance, page, errors } = await open(1000, 600)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const samples = await page.evaluate(async () => {
    const { create, blocked, height } = await import('/src/world.ts')
    const { at } = await import('/src/views.ts')
    const { end } = await import('/src/years.ts')
    const canvas = document.createElement('canvas')
    document.body.append(canvas)
    const { DefaultLoadingManager } = await import('/garden-three.js')
    const { cam, draw } = create(canvas)
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Missing textures')), 90000)
      DefaultLoadingManager.onLoad = () => {
        clearTimeout(timeout)
        resolve()
      }
    })
    const local = ([u, y, v]) => at('spanda', -23 + v, y, 47 - u)
    window.renderBays = (name) => {
      const close = name === 'near'
      cam.position.copy(local(close ? [0.31, 1.666, 6.527] : [6.3283, 1.3811, 19.2606]))
      cam.lookAt(local(close ? [-1.015, 1.91, 0] : [-0.8535, 2.4329, 0]))
      if (!close) cam.rotateZ(0.00272)
      cam.fov = close ? 44.8 : 18.8137
      cam.updateProjectionMatrix()
      draw(name === 'prior' ? '2019-09-03' : end, 10, 0, undefined, false, false, false, false, 3)
      return [window.stats.triangles, window.stats.drawCalls, canvas.toDataURL().split(',')[1]]
    }
    const probes = [
      [1.623, 0],
      [-4.139, 2.432],
      [-6, -4.4],
      [0, -1],
      [-3.147, 3],
      [0, 6],
    ]
    return probes.map(([u, v]) => {
      const { x, z } = local([u, 0, v])
      return [
        blocked(end, x, z),
        height(end, x, z),
        blocked('2019-09-03', x, z),
        height('2019-09-03', x, z),
      ]
    })
  })
  console.log('walk samples', samples)
  assert.deepEqual(samples, [
    [true, 0.268, false, 0],
    [true, 0.268, false, 0],
    [true, 0, false, 0],
    [false, 0.268, false, 0],
    [false, 0.132, false, 0],
    [false, 0, false, 0],
  ])
  mkdirSync('renders/context', { recursive: true })
  for (const name of ['matched', 'near', 'prior']) {
    if (process.argv[2] && !process.argv[2].split(',').includes(name)) continue
    const [triangles, draws, image] = await page.evaluate((name) => window.renderBays(name), name)
    const file = 'renders/context/spanda-bays-' + name + '.png'
    assert.ok(image.length > 100000)
    writeFileSync(file, Buffer.from(image, 'base64'))
    console.log(file, triangles, draws)
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
