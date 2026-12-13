// January 2024 study with a fitted eye and a free lens. See research/sojourn.md.
// Swap only the sculpture source and its shader for a controlled comparison.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { open } from './browser.mjs'

const args = process.argv.slice(2)
const prior = args.includes('--before') ? 'a152562' : args.includes('--interim') ? '89d8304' : ''
const integrated = args.includes('--world')
const root = process.env.OUT || '.cache/twilight'
const prefix = prior === '89d8304' ? 'interim' : prior ? 'before' : 'after'
mkdirSync(root, { recursive: true })
const camera = [[0.4127, 2.1678, 46.0506], [-0.6752, 19.3822, 0], 54.2407]
const poses = {
  january: [...camera, 18.45, 1600, 1068],
  local: [...camera, 18.45, 960, 640],
  daylight: [...camera, 10, 960, 640],
  face: [[0.4127, 2.1678, 46.0506], [-0.6752, 23.4, 0], 25, 18.45, 900, 720],
  dawn: [[44.75, 1.65, 97.721], [-12.011, 16.874, 0], 28.997, 7.07, 900, 600, 12],
  west: [[-19.35, 1.65, 48.763], [1.193, 15.702, 0], 56.275, 16, 1024, 768, 12],
  front: [[0, 1.65, 49.1], [0.35, 13.99, 0], 44.41, 10, 1100, 618, 12],
  late: [[0, 1.65, 49.1], [0.35, 13.99, 0], 44.41, 19, 870, 489, 12],
  steps: [[-9.7, 1.736, 37.18], [-5.28, 0.874, 32.1], 43, 10.55, 1024, 680],
  marker: [[-6.21, 1.736, 35.19], [-5.905, 0.99, 33.512], 48, 12, 850, 738],
  altar: [[0, 2.35, 31.163], [0, 1.1, 24.18], 30, 18.45, 1100, 718],
  across: [[-12.49, 1.736, 35.413], [0, 1.71, 24.08], 36, 15.544, 1024, 640],
  close: [[3.15, 1.696, 37], [0, 1.48, 24], 29, 18.45, 960, 540],
}
const names = args.filter((s) => !s.startsWith('--'))
const server = await createServer({
  cacheDir: '.cache/vite-sojourn',
  server: { host: '127.0.0.1', port: 5686, hmr: false },
  plugins: [
    {
      name: 'sojourn',
      enforce: 'pre',
      transform(_, id) {
        if (prior)
          for (const f of ['src/adiyogi.ts', 'src/steel.ts'])
            if (id.endsWith('/' + f))
              return execFileSync('git', ['show', prior + ':' + f], { encoding: 'utf8' })
      },
      resolveId(id) {
        if (id === '/sojourn-three.js') return id
      },
      load(id) {
        if (id === '/sojourn-three.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const url = server.resolvedUrls.local[0]
const { instance, page, errors } = await open(1280, 854)
try {
  if (!integrated) {
    await page.goto(url + 'smoke.html')
    await page.evaluate(async (current) => {
      const T = await import('/sojourn-three.js')
      const { adiyogi, adiyogiBlocked, adiyogiHeight } = await import('/src/adiyogi.ts')
      const { atmosphere } = await import('/src/sky.ts')
      const { lens } = await import('/src/lens.ts')
      const scene = new T.Scene()
      const light = atmosphere(scene)
      const intensity = { value: 1 }
      if (current) {
        for (const [x, z] of [
          [-5.861, 33.469],
          [3.922, 33.4],
          [-4.833, 32.531],
          [15.72, 26],
        ]) {
          if (!adiyogiBlocked(x, z) || adiyogiBlocked(x, z, false))
            throw Error('Unexpected court gate at ' + [x, z])
        }
        if (adiyogiBlocked(0, 31.163) || adiyogiBlocked(-6.21, 35.19))
          throw Error('Camera inside collision proxy')
        if (Math.abs(adiyogiHeight(-5.861, 33.469) - 0.251) > 1e-6) throw Error('Plaque off stair')
      }
      const bust = adiyogi(intensity)
      const field = new T.Mesh(
        new T.PlaneGeometry(400, 400),
        new T.MeshStandardMaterial({ color: 0xaa8956 }),
      )
      field.receiveShadow = true
      field.rotation.x = -Math.PI / 2
      field.position.y = -0.03
      scene.add(bust, field)
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFShadowMap
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.1
      document.body.appendChild(renderer.domElement)
      const image = lens(renderer)
      const maps = new Set()
      bust.traverse((m) => {
        if (m.material?.map?.image?.decode) maps.add(m.material.map.image)
      })
      await Promise.all([...maps].map((v) => v.decode()))
      window.expose = ([eye, aim, fov, h, w, t, m = 1]) => {
        renderer.setSize(w, t)
        const day = h >= 6 && h < 18
        const cam = new T.PerspectiveCamera(fov, w / t, 0.092, 19000)
        cam.position.fromArray(eye)
        cam.lookAt(...aim)
        const snap = (v, c) => 12 * Math.round((v + c) / 12) - c
        light(
          h,
          new T.Vector3(snap(eye[0], 585.5), 3, snap(eye[2], 599.5)),
          false,
          false,
          m,
          m === 1 ? '2024-01-05' : undefined,
        )
        intensity.value = day ? 0.16 : 1
        if (image) image(scene, cam, day)
        else renderer.render(scene, cam)
        return renderer.info.render.triangles
      }
    }, !prior)
  }
  for (const name of names.length ? names : ['january']) {
    const pose = poses[name]
    assert.ok(pose, 'Unsupported camera ' + name)
    const [eye, aim, fov, h, w, t, m = 1] = pose
    await page.setViewportSize({ width: w, height: t })
    if (integrated) {
      const dx = eye[0] - aim[0],
        dz = eye[2] - aim[2]
      const camera = [
        585.5 + eye[0],
        eye[1],
        599.5 + eye[2],
        Math.atan2(aim[1] - eye[1], Math.hypot(dx, dz)),
        Math.atan2(dx, dz),
        fov,
      ].join(',')
      const query =
        name === 'january'
          ? '?v=28&solarDate=2024-01-05&hour=18.45&date=2024-01-05'
          : '?v=6&date=2024-01-05&hour=' +
            h +
            '&month=' +
            m +
            (m === 1 ? '&solarDate=2024-01-05' : '') +
            '&cam=' +
            camera
      console.log(query)
      await page.goto(url + query, { timeout: 90000 })
      await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 90000 })
      await page.addStyleTag({ content: 'main { display: none!important }' })
      const stats = await page.evaluate(() => window.stats)
      assert.equal(stats.shrine, true)
      if (name === 'january') {
        const record = await page.evaluate(async () => {
          const { views } = await import('/src/views.ts')
          const v = views[28]
          return [v.id, v.eye.toArray(), v.aim.toArray(), v.fov, v.hour]
        })
        assert.deepEqual(record, [
          'adiyogi',
          [585.5 + eye[0], eye[1], 599.5 + eye[2]],
          [585.5 + aim[0], aim[1], 599.5 + aim[2]],
          fov,
          h,
        ])
      }
      console.log(stats)
    } else console.log(name, await page.evaluate((pose) => window.expose(pose), pose))
    assert.deepEqual(errors, [])
    const file = [prefix, integrated ? 'live' : 'isolated', name].join('-')
    await page.screenshot({ path: root + '/' + file + '.png', timeout: 60000 })
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
