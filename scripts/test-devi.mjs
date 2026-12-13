/** Isolated, deterministic exterior review. No photographs are loaded. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createServer } from 'vite'
import { open } from './browser.mjs'

const server = await createServer({
  cacheDir: '.cache/vite-devi',
  server: { port: 5187, hmr: false },
  plugins: [
    {
      name: 'devi-review',
      resolveId(id) {
        if (id === '/devi-three.js') return id
      },
      load(id) {
        if (id === '/devi-three.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const { instance, page, errors } = await open()
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const check = await page.evaluate(async () => {
    const T = await import('/devi-three.js')
    const { devi, deviHeight, deviBlocked } = await import('/src/devi.ts')
    const { default: routes } = await import('/data/routes.json')
    const { default: sites } = await import('/data/landmarks.json')
    const { toYaw } = await import('/src/geo.ts')
    const scene = new T.Scene()
    scene.background = new T.Color(0xbfd8dd)
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(1280, 800)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    document.body.appendChild(renderer.domElement)
    const directional = new T.DirectionalLight(0xffe7bd, 2.55)
    directional.position.set(-19, 26, 22)
    directional.castShadow = true
    directional.shadow.mapSize.set(2048, 2048)
    Object.assign(directional.shadow.camera, {
      left: -30,
      right: 30,
      top: 30,
      bottom: -30,
      near: 0.5,
      far: 80,
    })
    directional.shadow.bias = -0.00045
    directional.shadow.normalBias = 0.016
    scene.add(directional, new T.HemisphereLight(0xe5eeff, 0xb49c88, 1.95))
    const cam = new T.PerspectiveCamera(53, 1.6, 0.1, 500)
    const ground = new T.Mesh(new T.PlaneGeometry(500, 500), new T.MeshLambertMaterial({ color: 0xb38b6d }))
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)
    const intensity = { value: 0.16 }
    const model = devi(intensity)
    scene.add(model)
    const { texture } = await import('/src/forms.ts')
    const materials = new Set(['mineral-tint', 'mineral-data', 'devicourt'].map(texture))
    let finite = true,
      nonnegativeAlbedo = true
    model.traverse((obj) => {
      if (!obj.isMesh) return
      if (!obj.geometry.attributes.position.array.every(Number.isFinite)) finite = false
      const color = obj.geometry.attributes.color
      if (color && !color.array.every((x) => Number.isFinite(x) && x >= 0)) nonnegativeAlbedo = false
      if (obj.material.map?.isTexture) materials.add(obj.material.map)
    })
    await Promise.all(
      [...materials].map((tex) => {
        if (tex.isDataTexture || tex.isCanvasTexture || tex.image?.complete) return Promise.resolve()
        return new Promise((resolve, reject) => {
          const timer = setInterval(() => {
            if (tex.image?.complete) {
              clearInterval(timer)
              resolve()
            }
          }, 30)
          setTimeout(() => {
            clearInterval(timer)
            reject(new Error('Texture load timeout'))
          }, 8000)
        })
      }),
    )
    window.paint = (p) => {
      intensity.value = p[6] ?? 0.16
      directional.intensity = p[6] ? 0.18 : 2.55
      scene.children.find((o) => o.isHemisphereLight).intensity = p[6] ? 0.32 : 1.95
      scene.background.set(p[6] ? 0x1c2539 : 0xbfd8dd)
      cam.position.set(...p.slice(0, 3))
      cam.lookAt(...p.slice(3, 6))
      renderer.render(scene, cam)
      return [renderer.info.render.triangles, renderer.info.render.calls]
    }
    const site = sites.find((s) => s.id === 'devi')
    const angle = toYaw(site.bearing),
      c = Math.cos(angle),
      s = Math.sin(angle)
    const walk = routes
      .find((r) => r.id === 'nandi-devi')
      .points.map(([x, z]) => [(x - site.x) * c - (z - site.z) * s, (x - site.x) * s + (z - site.z) * c])
    walk.push([1.55, 22], [1.55, 17.7], [0, 15], [0, 1.2])
    const collisions = []
    let count = 0,
      step = 0
    for (let i = 1; i < walk.length; i++) {
      const [a, b] = walk[i - 1],
        dx = walk[i][0] - a,
        dz = walk[i][1] - b
      const n = Math.ceil(Math.hypot(dx, dz) * 10)
      let h = deviHeight(a, b)
      for (let j = 0; j <= n; j++) {
        const x = a + (dx * j) / n,
          z = b + (dz * j) / n
        if (deviBlocked(x, z)) collisions.push([i, x, z])
        step = Math.max(step, Math.abs(h - deviHeight(x, z)))
        h = deviHeight(x, z)
        count++
      }
    }
    return {
      finite,
      nonnegativeAlbedo,
      collisions,
      count,
      step,
      blocked: [
        [0, 0],
        [0, -21],
        [0, 20.5],
        [7, 13.4],
        [-3.6, 19.6],
        [-7.4, 4],
        [2.4, 7.5],
      ].every(([x, z]) => deviBlocked(x, z)),
      height: deviHeight(0, 15),
    }
  })
  assert.equal(check.finite, true)
  assert.equal(check.nonnegativeAlbedo, true)
  assert.equal(check.blocked, true)
  assert.equal(check.height, 0.6)
  assert.deepEqual(check.collisions, [])
  assert.ok(check.step <= 0.19)
  const dir = '.cache/devi'
  fs.mkdirSync(dir, { recursive: true })
  const counts = {}
  for (const [name, pose] of Object.entries({
    front: [3, 1.65, 30, 0, 2.6, 14],
    side: [-13, 1.65, 18, 0, 2.5, 12],
    portico: [0, 2.29, 13, 0, 1.48, 1],
    plan: [5, 51, 24, 0, 0, 1],
    far: [-45, 70, 160, 0, 0, 0],
    dusk: [3, 1.65, 30, 0, 2.6, 14, 1],
    repeat: [3, 1.65, 30, 0, 2.6, 14],
  })) {
    counts[name] = await page.evaluate((p) => window.paint(p), pose)
    await page.locator('canvas').screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
  }
  assert.deepEqual(fs.readFileSync(dir + '/front.jpg'), fs.readFileSync(dir + '/repeat.jpg'))
  assert.ok(counts.far[0] < counts.front[0] * 0.15)
  assert.deepEqual(errors, [])
  console.log({ check, counts })
} finally {
  await instance.close()
  await server.close()
}
