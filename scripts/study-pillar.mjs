/** Sarva Dharma pillar. Local frame at the dome, units in metres. */
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import { open } from './browser.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'

const options = process.argv.slice(2)
const select = options.filter((x) => !x.startsWith('--'))
const baseline = options.includes('--baseline')
const live = options.includes('--live')
const dir = process.env.OUT || 'renders/outer-gate'
const target = [0, 2.168, 37.984]
const poses = {
  pillar: [[4.039, 1.741, 40.317], target, 65.967, 16.8796, 1380, 1048],
  shift: [[4.039, 1.741, 41.817], target, 65.967, 16.8796, 1380, 1048],
  doors: [[1.376, 1.611, 37.632], [-0.09, 1.87, 34.15], 66, 9, 900, 1050],
  steps: [[-2.85, 1.602, 37.515], [-4.6, 0.85, 41.58], 55, 16.8796, 1100, 750],
  post: [[-11.922, 1.67, 44.02], [-10.505, 3.498, 40.966], 12.832, 10.28861, 1080, 656, 1],
}
// Nominal projected controls. See research/outer-gate.md for uncertainties.
const samples = [
  [-0.64, 0.022, 38.65, 273, 451],
  [0.64, 0.022, 38.65, 313, 491],
  [0.64, 0.022, 37.35, 430, 469],
  [-0.64, 3.767, 38.65, 280, 143],
  [0.64, 3.767, 38.65, 318, 94],
  [0.64, 3.767, 37.35, 426, 120],
  [0.64, 4.289, 38, 372, 58],
  [0.7, 3.329, 38.05, 371, 148],
  [0.7, 2.179, 38.05, 374, 260],
  [0.7, 0.92, 38.05, 374, 386],
  [-1.58, 0.022, 34.4, 455, 398],
  [1.5, 0.022, 34.4, 654, 429],
  [-1.58, 3.83, 34.4, 459, 197],
  [1.5, 3.83, 34.4, 645, 145],
  [-0.98, 0.04, 34, 505, 401],
  [0.9, 0.04, 34, 619, 409],
  [-0.98, 3.13, 34, 505, 231],
  [0.9, 3.13, 34, 615, 214],
]
function stairPoint(t, n) {
  const a = Math.atan2(0.313, 0.95)
  return [-4.54 + t * Math.cos(a) - n * Math.sin(a), 40.59 + t * Math.sin(a) + n * Math.cos(a)]
}
const nosings = [
  [0, 0, 0.16, 88, 389],
  [0, 0.487, 0.322, 59, 378],
  [0, 0.759, 0.462, 42, 370],
  [2.46, 0, 0.16, 0, 435],
].map(([t, n, y, u, v]) => {
  const [x, z] = stairPoint(t, n)
  return [x, y, z, u, v]
})
function project(name, points = samples) {
  const [eye, aim, fov] = poses[name]
  const c = new PerspectiveCamera(fov, 690 / 524, 0.07, 1300)
  c.position.fromArray(eye)
  c.lookAt(...aim)
  c.updateMatrixWorld()
  return points.map(([x, y, z, u, v]) => {
    const p = new Vector3(x, y, z).project(c)
    const a = (1 + p.x) * 345,
      b = (1 - p.y) * 262
    return { u: a, v: b, error: Math.hypot(a - u, b - v) }
  })
}
const front = project('pillar'),
  side = project('shift')
function rms(points) {
  return Math.sqrt(points.reduce((s, p) => s + p.error ** 2, 0) / points.length)
}
console.log('Manual controls at 690 x 524', {
  pillar: rms(front.slice(0, 10)),
  door: rms(front.slice(10)),
  total: rms(front),
  movementU: [1, 8, 13, 16].map((i) => side[i].u - front[i].u),
  stairRms: rms(project('pillar', nosings)),
  stairProjection: project('pillar', nosings).map((p) => [p.u, p.v]),
  displacedStair: project('shift', nosings).map((p) => [p.u, p.v]),
})
// Small margins over the reported 5.27, 10.05 and 2.30 px residuals.
assert(rms(front.slice(0, 10)) < 6, 'Pillar controls')
assert(rms(front.slice(10)) < 11, 'Portal controls')
assert(rms(project('pillar', nosings)) < 3, 'Stair controls')
if (options.includes('--check')) process.exit(0)
const previous = baseline
  ? execFileSync('git', ['show', 'a735ccc:src/dhyanalinga.ts'], { encoding: 'utf8' })
  : ''
const server = await createServer({
  cacheDir: '.cache/pillar-vite',
  server: { host: '127.0.0.1', port: 5529, hmr: false },
  plugins: [
    {
      name: 'pillar-study',
      enforce: 'pre',
      resolveId(id) {
        if (id === '/pillar-three.js') return id
      },
      load(id) {
        if (id === '/pillar-three.js') return 'export * from "three"'
      },
      transform(_, id) {
        if (baseline && id.endsWith('/src/dhyanalinga.ts')) return previous
      },
    },
  ],
})
await server.listen()
mkdirSync(dir, { recursive: true })
const { page, instance, errors } = await open(1380, 1048)
const root = server.resolvedUrls.local[0]
try {
  await page.goto(root + 'smoke.html')
  if (live) {
    const view = await page.evaluate(async ([eye, aim, fov, hour]) => {
      const { views, at } = await import('/src/views.ts')
      const index = views.findIndex((v) => v.name === 'Sarva Dharma pillar')
      const v = views[index]
      if (
        !v ||
        v.fov !== fov ||
        v.hour !== hour ||
        v.eye.distanceTo(at('dhyanalinga', ...eye)) > 1e-6 ||
        v.aim.distanceTo(at('dhyanalinga', ...aim)) > 1e-6
      )
        throw Error('Viewer camera differs from fitted station')
      return index
    }, poses.pillar)
    assert(view >= 0)
    let pose
    const record = new Map()
    const dates = [
      ['early', '2011-06-28', false, false],
      ['2011', '2011-06-29', true, false],
      ['2013', '2013-09-04', true, true],
    ].filter(([label]) => !select.length || select.includes(label))
    assert(dates.length, 'Unknown dated view')
    for (const [label, date, pillar, gallery] of [...dates, ...dates.slice(0, -1).reverse()]) {
      if (!record.size) {
        await page.goto(root + '?v=' + view + '&hour=16.8796&solarDate=2011-06-29&date=' + date, {
          timeout: 120000,
        })
        await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 120000 })
        await page.addStyleTag({ content: 'main{display:none!important}' })
      } else {
        await page.evaluate(async (d) => {
          const { start } = await import('/src/years.ts')
          const slider = document.getElementById('timeline')
          slider.value = String((Date.parse(d) - Date.parse(start)) / 86400000)
          slider.dispatchEvent(new Event('input', { bubbles: true }))
        }, date)
        await page.waitForFunction((d) => new URL(location.href).searchParams.get('date') === d, date, {
          timeout: 120000,
        })
      }
      const q = new URL(page.url()).searchParams
      assert.equal(q.get('date'), date)
      assert.equal(q.get('solarDate'), '2011-06-29')
      assert.equal(q.get('hour'), '16.8796')
      assert(q.has('cam'))
      pose ??= q.get('cam')
      assert.equal(q.get('cam'), pose)
      const data = await page.evaluate(() => window.stats)
      console.log(label, data.pillar, data.gallery, data.triangles)
      assert.equal(data.pillar, pillar)
      assert.equal(data.gallery, gallery)
      const probes = await page.evaluate(async (day) => {
        const { at } = await import('/src/views.ts')
        const { blocked } = await import('/src/world.ts')
        const checks = [
          [0, 38],
          [1.41, 34.17],
          [-7, 39],
          [-3.25, 41.8],
          [-5.6, 41.3],
          [-3.25, 40.4],
          [-5.66, 40.8],
          [-2.85, 37.515],
          [0, 34.1],
          [0.084, 33.312],
          [1.984, 33.312],
          [4.039, 40.317],
        ]
        return checks.map(([x, z]) => {
          const p = at('dhyanalinga', x, 0, z)
          return blocked(day, p.x, p.z)
        })
      }, date)
      assert.deepEqual(probes, [
        pillar,
        pillar,
        pillar,
        pillar,
        pillar,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
      ])
      const frame = await page.screenshot({ type: 'jpeg', quality: 96, timeout: 120000 })
      if (record.has(date)) {
        assert(frame.equals(record.get(date)), 'Frame changed on returning to ' + date)
      } else {
        record.set(date, frame)
        writeFileSync(dir + '/campus-' + label + '.jpg', frame)
      }
    }
  } else {
    const stats = await page.evaluate(async (old) => {
      const T = await import('/pillar-three.js')
      const { atmosphere } = await import('/src/sky.ts')
      const { toYaw } = await import('/src/geo.ts')
      const { stambha, pillarBlocked } = old
        ? await import('/src/dhyanalinga.ts')
        : await import('/src/outer-gate.ts')
      const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true })
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFShadowMap
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.1
      const scene = new T.Scene()
      const sky = atmosphere(scene)
      const sun = scene.children.find((o) => o.isDirectionalLight)
      Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 })
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.normalBias = 0.006
      sun.shadow.bias = -0.000028
      const ground = new T.Mesh(
        new T.PlaneGeometry(200, 200),
        new T.MeshStandardMaterial({ color: 0x90774f }),
      )
      ground.rotation.x = -Math.PI / 2
      ground.position.y = -0.01
      ground.receiveShadow = true
      const yaw = toYaw(97.24)
      const spin = (p) => new T.Vector3(...p).applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
      const build = performance.now()
      const gateway = stambha(),
        elapsed = performance.now() - build
      const group = new T.Group()
      group.add(gateway)
      let tris = 0,
        meshes = 0
      const maps = new Set()
      group.traverse((o) => {
        const g = o.geometry
        if (g) {
          meshes++
          tris += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.count ?? 1)
        }
        for (const m of [
          o.material?.map,
          o.material?.bumpMap,
          o.material?.normalMap,
          o.material?.roughnessMap,
        ])
          if (m) maps.add(m)
      })
      if (!old) {
        const { texture } = await import('/src/forms.ts')
        maps.add(texture('gneiss'))
      }
      const due = performance.now() + 20000
      await Promise.all(
        [...maps].map(async (m) => {
          while (!m.image && performance.now() < due)
            await new Promise((resolve) => setTimeout(resolve, 10))
          if (!m.image) throw Error('Unresolved study material')
          if (m.image.decode) await m.image.decode()
        }),
      )
      const checks = []
      if (!old) {
        group.updateMatrixWorld(true)
        for (const [x, z, wall] of [
          [0, 38, true],
          [0, 34.1, false],
          [1.4, 34.2, true],
          [0.084, 33.312, false],
          [1.984, 33.312, false],
          [4.039, 40.317, false],
          [-7, 39, true],
          [-3.25, 41.8, true],
          [-5.6, 41.3, true],
          [-3.25, 40.4, false],
          [-5.66, 40.8, false],
          [-2.85, 37.515, false],
        ]) {
          checks.push([x, z, pillarBlocked(x, z), wall])
        }
        for (let j = 0; j <= 100; j++)
          if (pillarBlocked(0.045, 33.25 + j * 0.03)) throw Error('Blocked doorway ' + j)
        for (let j = 0; j <= 200; j++) {
          const z = 33.3 + 0.065 * j,
            x = 1.64 * T.MathUtils.smoothstep(z, 35, 37.16)
          if (pillarBlocked(x, z)) throw Error('Blocked through route ' + j)
        }
        // Make downward casts through the three visible stone treads and
        // the paving just before them. Test all three depths across the run.
        const a = Math.atan2(0.313, 0.95)
        for (const t of [0.09, 0.855, 1.72, 2.54]) {
          for (const [n, top, blocked] of [
            [-0.41, 0.0215, false],
            [0.154, 0.16, true],
            [0.619, 0.322, true],
            [0.847, 0.462, true],
          ]) {
            const x = -4.54 + t * Math.cos(a) - n * Math.sin(a)
            const z = 40.59 + t * Math.sin(a) + n * Math.cos(a)
            const down = new T.Raycaster(new T.Vector3(x, 1.69, z), new T.Vector3(0, -1, 0), 0, 2)
            const hit = down.intersectObject(group, true)[0]
            if (!hit || Math.abs(hit.point.y - top) > 0.016 || pillarBlocked(x, z) !== blocked)
              throw Error('Tread does not agree with collision at ' + [x, z, top, hit?.point.y].join(','))
          }
        }
        const ray = new T.Raycaster(new T.Vector3(0.045, 1.69, 36.27), new T.Vector3(0, 0, -1), 0, 3.07)
        const obstruction = ray.intersectObject(group, true)[0]
        if (obstruction) throw Error('Mesh in passage ' + obstruction.point.toArray())
      }
      group.rotation.y = yaw
      scene.add(group, ground)
      window.drawPillar = ([eye, aim, fov, hour, width, height, month = 6]) => {
        renderer.setSize(width, height)
        const cam = new T.PerspectiveCamera(fov, width / height, 0.071, 19000)
        cam.position.copy(spin(eye))
        cam.lookAt(spin(aim))
        const solarDate = month === 1 ? '2019-01-22' : '2011-06-29'
        const extent = month === 1 ? 2.3 : 11
        Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent })
        sun.shadow.camera.updateProjectionMatrix()
        sky(hour, spin(month === 1 ? aim : [0, 2, 38]), false, false, month, solarDate)
        renderer.render(scene, cam)
        return {
          data: renderer.domElement.toDataURL('image/jpeg', 0.965).split(',')[1],
          error: renderer.getContext().getError(),
        }
      }
      return { elapsed, tris, meshes, checks }
    }, baseline)
    console.log(stats)
    for (const [x, z, actual, expected] of stats.checks)
      assert.equal(actual, expected, 'collision ' + x + ' ' + z)
    for (const name of select.length ? select : baseline ? ['pillar', 'shift'] : Object.keys(poses)) {
      const { data, error } = await page.evaluate((v) => window.drawPillar(v), poses[name])
      assert.equal(error, 0)
      const out = dir + '/' + name + (baseline ? '-before' : '') + '.jpg',
        bytes = Buffer.from(data, 'base64')
      assert(bytes.length > 10000)
      writeFileSync(out, bytes)
      console.log(out, bytes.length)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
