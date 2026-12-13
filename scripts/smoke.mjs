import { open } from './browser.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server = await createServer({ cacheDir: '.cache/smoke-vite', server: { port: 5180 } })
await server.listen()
const { instance, page, errors } = await open(480, 300)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  console.log(
    await page.evaluate(async () => {
      const T = await import('/node_modules/three/build/three.module.js')
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.setSize(480, 300)
      document.body.append(renderer.domElement)
      const gl = renderer.getContext(),
        ex = gl.getExtension('WEBGL_debug_renderer_info')
      const scene = new T.Scene(),
        cam = new T.PerspectiveCamera(45, 1.6, 0.1, 50)
      const map = new T.DataTexture(
        new Uint8Array([200, 125, 70, 255, 120, 70, 40, 255, 120, 70, 40, 255, 200, 125, 70, 255]),
        2,
        2,
      )
      map.needsUpdate = true
      for (let i = 0; i < 2; i++) {
        const box = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map }))
        box.position.set(i * 1.6 - 0.45, 0, -i * 2)
        scene.add(box)
      }
      scene.add(new T.HemisphereLight(0xffffff, 0x554433, 1.5))
      const sun = new T.DirectionalLight(0xffeed0, 2)
      sun.position.set(1, 3, 2)
      scene.add(sun)
      window.draw = (x) => {
        cam.position.set(x, 1, 4)
        cam.lookAt(0, 0, -1)
        renderer.render(scene, cam)
      }
      const gpu = await navigator.gpu?.requestAdapter()
      return [
        gl.getParameter(gl.VERSION),
        ex && gl.getParameter(ex.UNMASKED_RENDERER_WEBGL),
        gpu?.info?.description || 'no WebGPU adapter',
      ]
    }),
  )
  fs.mkdirSync('.cache', { recursive: true })
  for (const x of [0, 2]) {
    await page.evaluate((x) => window.draw(x), x)
    await page.screenshot({ path: '.cache/smoke' + x + '.png' })
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
