/** Two traversable bays at Sarpa Vasal. See research/sarpa.md for evidence and limits. */
import { createServer } from 'vite'
import { execFileSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { open } from './browser.mjs'

const flags = process.argv.slice(2)
const baseline = flags.includes('--baseline')
const live = flags.includes('--live')
const names = flags.filter((a) => !a.startsWith('--'))
const folder = process.env.OUT || 'renders/serpent-gate'
const eye = [-0.095, 1.6, 12.348],
  aim = [-0.118, 4.167, 1.67]
const views = {
  front: [eye, aim, 52.175, 1470, 1102, 10, true],
  side: [[1.805, 1.6, 12.348], aim, 52.175, 1470, 1102, 10, true],
  carving: [[-1.79, 2.64, 7.03], [0.03, 5.35, 2], 52, 840, 1100, 9, false],
  walk: [[3, 1.67, 3.82], [2.53, 2.75, -1.9], 67, 1040, 690, 9, false],
  adorned: [eye, aim, 52.175, 1470, 1102, 10, true],
}
// Manually estimated corresponding points on sojourn-sarpa, in the
// reference dimensions. Use the same pose as the full-size renders.
const control = [
  [4.98, 6, 1.67, [129, 186], [620, 189]],
  [4.98, 0, 1.67, [90, 501], [652, 505]],
  [4.98, 5.72, -1.67, [181, 246], [568, 249]],
  [0.97, 6, 1.71, [327, 188], [424, 189]],
  [7.03, 8.08, 2.17, [27, 80], [720, 83]],
  [6.48, 7.46, 1.81, [60, 118], [688, 121]],
]
const detail = [
  [0, 7.9, 2.14, [374, 89]],
  [0, 7.48, 2.24, [374, 109]],
  [-0.512, 4.722, 2.073, [347, 240]],
  [-0.362, 4.383, 1.955, [357, 262]],
  [0.686, 5.186, 1.923, [410, 219]],
  [-0.378, 3.14, 1.91, [354, 326]],
  [0.445, 1.96, 1.85, [398, 391]],
]
function projected(name, [x, y, z]) {
  const [pos, target, vfov] = views[name]
  const cam = new PerspectiveCamera(vfov, 735 / 551, 0.07, 300)
  cam.position.fromArray(pos)
  cam.lookAt(...target)
  cam.updateMatrixWorld()
  const p = new Vector3(x, y, z).project(cam)
  return [(p.x + 1) * 367.5, (1 - p.y) * 275.5]
}
function residual(samples) {
  const e = samples.map(([x, y, z, [u, v]]) => {
    const [a, b] = projected('front', [x, y, z])
    return Math.hypot(a - u, b - v)
  })
  return {
    count: e.length,
    rmse: Math.sqrt(e.reduce((s, x) => s + x * x, 0) / e.length),
    max: Math.max(...e),
  }
}
const facade = residual(
  control.flatMap(([x, y, z, l, r]) => [
    [-x, y, z, l],
    [x, y, z, r],
  ]),
)
const serpent = residual(detail)
console.log('Manual control residuals in 735 × 551 reference pixels', { facade, serpent })
for (const view of ['front', 'side']) {
  const u = (x, z) => projected(view, [x, 4, z])[0]
  console.log(
    view,
    'rear reveal occluded by left and right jambs, in reference pixels',
    u(-4.98, -1.67) - u(-4.98, 1.67),
    u(4.98, 1.67) - u(4.98, -1.67),
  )
}
assert(facade.rmse < 4 && serpent.rmse < 4)
if (flags.includes('--check')) process.exit(0)
const old = baseline ? execFileSync('git', ['show', 'a26948a:src/campus.ts'], { encoding: 'utf8' }) : ''
const server = await createServer({
  cacheDir: '.cache/sarpa-vite',
  server: { host: '127.0.0.1', port: 5526, hmr: false },
  plugins: [
    {
      name: 'sarpa-study',
      enforce: 'pre',
      resolveId(id) {
        if (id === '/sarpa-three.js') return id
      },
      load(id) {
        if (id === '/sarpa-three.js') return 'export * from "three"'
      },
      transform(_, id) {
        if (baseline && id.endsWith('/src/campus.ts')) return old + '\nexport {buildGate as sarpa}'
      },
    },
  ],
})
await server.listen()
mkdirSync(folder, { recursive: true })
const { instance, page, errors } = await open(1470, 1102)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  if (live) {
    await page.goto(server.resolvedUrls.local[0] + '?v=11&hour=9')
    await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 120000 })
    await page.addStyleTag({ content: 'main{display:none!important}' })
    await page.screenshot({ path: folder + '/campus.jpg', quality: 96, timeout: 120000 })
    console.log('Live gate', await page.evaluate(() => window.stats))
  } else {
    const stats = await page.evaluate(
      async ([old, ornamented]) => {
        const T = await import('/sarpa-three.js')
        const { atmosphere } = await import('/src/sky.ts')
        const { toYaw } = await import('/src/geo.ts')
        const { sarpa, sarpaBlocked } = old ? await import('/src/campus.ts') : await import('/src/sarpa.ts')
        const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true })
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = T.PCFShadowMap
        renderer.toneMapping = T.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.1
        const start = performance.now()
        const subject = sarpa(ornamented)
        const ms = performance.now() - start
        subject.position.setScalar(0)
        subject.rotation.set(0, 0, 0)
        subject.updateMatrixWorld(true)
        const scene = new T.Scene()
        const sky = atmosphere(scene)
        const ground = new T.Mesh(
          new T.PlaneGeometry(320, 320),
          new T.MeshStandardMaterial({ color: 0xa79a76 }),
        )
        ground.position.y = -0.015
        ground.rotation.x = -Math.PI / 2
        ground.receiveShadow = true
        const textures = new Set()
        let meshes = 0,
          triangles = 0
        subject.traverse((o) => {
          const g = o.geometry
          if (g) {
            meshes++
            triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.count ?? 1)
          }
          for (const map of [
            o.material?.map,
            o.material?.bumpMap,
            o.material?.normalMap,
            o.material?.roughnessMap,
          ]) {
            if (map?.image?.decode) textures.add(map.image)
          }
        })
        await Promise.all([...textures].map((t) => t.decode()))
        const probes = [],
          widths = []
        const active = [],
          cost = []
        subject.traverse((o) => {
          if (!o.isLOD) return
          cost.push(
            o.levels.map(({ object }) => {
              let sum = 0
              object.traverse((m) => {
                const g = m.geometry
                if (g) sum += ((g.index?.count ?? g.attributes.position.count) / 3) * (m.count ?? 1)
              })
              return sum
            }),
          )
        })
        const detailed = subject.getObjectByName('Gate detail') ?? subject
        detailed.traverse((o) => {
          if (o.isMesh) active.push(o)
        })
        if (!old) {
          for (const x of [-6, -4, -3, 0, 3, 4, 6]) {
            const ray = new T.Raycaster(new T.Vector3(x, 1.64, 8), new T.Vector3(0, 0, -1), 0, 16)
            const hits = ray.intersectObjects(active, false)
            let blocked = 0
            for (let i = -80; i <= 80; i++) blocked += Number(sarpaBlocked(x, i * 0.05))
            probes.push({ x, hit: hits[0]?.point.z ?? null, blocked })
          }
        }
        if (!old) {
          for (const x of [-3, 3])
            for (const z of [-1.59, 0, 1.59]) {
              const offsets = [-1, 1].map((side) => {
                const ray = new T.Raycaster(new T.Vector3(x, 1.64, z), new T.Vector3(side, 0, 0), 0, 4)
                return ray.intersectObjects(active, false)[0].distance
              })
              widths.push({ x, z, width: offsets[0] + offsets[1] })
            }
        }
        const yaw = toYaw(137.4)
        subject.rotation.y = yaw
        scene.add(subject, ground)
        const spin = (p) => new T.Vector3(...p).applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
        window.frame = ([pos, target, fov, w, h, hour, wet, adorned]) => {
          const camera = new T.PerspectiveCamera(fov, w / h, 0.07, 19000)
          camera.position.copy(spin(pos))
          camera.lookAt(spin(target))
          const flowers = subject.getObjectByName('Occasional garlands')
          if (flowers) flowers.visible = adorned
          renderer.setSize(w, h)
          sky(hour, new T.Vector3(0, 3, 0), false, wet, 12)
          renderer.render(scene, camera)
          const data = renderer.domElement.toDataURL('image/jpeg', 0.968).split(',')[1]
          return { data, error: renderer.getContext().getError() }
        }
        return { triangles, meshes, ms, probes, cost, widths }
      },
      [baseline, !names.length || names.includes('adorned')],
    )
    console.log(stats)
    if (!baseline)
      for (const { x, hit, blocked } of stats.probes) {
        assert.equal(hit === null, [3, 4].includes(Math.abs(x)), 'mesh does not match openings')
        assert.equal(blocked === 0, [3, 4].includes(Math.abs(x)), 'collision does not match openings')
      }
    for (const { width } of stats.widths) assert(Math.abs(width - 4.01) < 0.03)
    for (const name of names.length ? names : baseline ? ['front', 'side'] : Object.keys(views)) {
      assert(views[name], 'Unknown view ' + name)
      const { data, error } = await page.evaluate(
        (v) => window.frame(v),
        [...views[name], name === 'adorned'],
      )
      assert.equal(error, 0)
      const file = folder + '/' + name + (baseline ? '-before' : '') + '.jpg'
      const bytes = Buffer.from(data, 'base64')
      assert(bytes.length > 18000)
      writeFileSync(file, bytes)
      console.log(file, bytes.length)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
