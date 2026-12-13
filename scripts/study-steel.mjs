// Compare the same sculpture, camera and lighting in sequence. No photo or
// external asset required. See research/steel.md for pose rationale.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { open } from './browser.mjs'

const args = process.argv.slice(2)
const path = process.env.OUT || '.cache/steel'
const old = args.includes('--baseline')
const approachBase = args.includes('--approach-before')
assert.ok(!old || !approachBase, 'Choose one reference revision')
const live = args.includes('--world')
const prefix = old || approachBase ? 'before' : 'after'
const source = old ? execFileSync('git', ['show', 'a26948a:src/adiyogi.ts'], { encoding: 'utf8' }) : ''
mkdirSync(path, { recursive: true })

const front = [[0, 1.65, 49.1], [0.35, 13.99, 0], 44.41]
const poses = live
  ? {
      'live-front': ['v=6&hour=10', 1100, 660],
      'live-quarter': ['v=7&hour=16', 1100, 660],
      'live-dusk': ['v=6&hour=19', 1100, 660],
      'live-2017': ['v=6&hour=10&date=2017-02-24', 1100, 660],
      'live-2024-prior': ['v=6&hour=10&date=2024-01-04', 1100, 660],
      'live-2024': ['v=6&hour=10&date=2024-01-05', 1100, 660],
      'live-plinth': ['v=6&hour=10&date=2024-01-04&cam=588.65,1.696,636.5,-.017,.238,29', 1100, 660],
      'live-shrine': ['v=6&hour=10&date=2024-01-05&cam=588.65,1.696,636.5,-.017,.238,29', 1100, 660],
      'live-early': ['v=6&hour=10&date=1995-01-01', 1100, 660],
    }
  : {
      // South promenade, 1280 × 1707 projection. Preserve the photo's
      // focal length while examining the sculpture at native pixel size.
      promenade: [[0, 1.65, 400.56884816547], [2.22169197397, 32.31589633199, 0],
        17.93392768305, 11, 820, 660, false, 12, [1280, 1707, 205, 692]],
      promenadeHigh: [[0, 1.65, 400.56884816547], [2.22169197397, 32.31589633199, 0],
        17.93392768305, 11, 840, 670, false, 12, [3840, 5121, 1420, 2400]],
      january: [[.4127, 2.1678, 46.0506], [-.6752, 19.3822, 0],
        54.2407, 18.45, 1100, 735, false, 1, null, '2024-01-05'],
      // Camera poses held fixed across both versions, world axes in metres.
      eastWide: [[51.29, 1.65, 111.081], [-17.291, 17.072, 0], 25.58, 7.07, 1000, 600],
      east: [[44.75, 1.65, 97.721], [-12.011, 16.874, 0], 28.997, 7.07, 900, 600],
      west: [[-19.35, 1.65, 48.763], [1.193, 15.702, 0], 56.275, 16, 1024, 768],
      sojourn: [[0, 1.65, 65.336], [-0.665, 19.472, 0], 38.88, 18.45, 1600, 1068, false, 1],
      equinox: [[0, 1.65, 68.27], [-1.17, 10.95, 0], 49.06, 16.12, 1000, 600, false, 3],
      court: [[3.15, 1.696, 37], [0, 1.48, 24], 29, 10, 1152, 648],
      lamps: [[3.15, 1.696, 37], [0, 1.48, 24], 29, 19, 1152, 648],
      sunrise: [...front, 8, 1100, 618],
      front: [...front, 10, 1100, 618],
      afternoon: [...front, 16, 1100, 618],
      quarter: [[34, 1.65, 47], [0, 13, 1], 46, 16, 1100, 618],
      dusk: [...front, 19, 870, 489],
      walk: [[0, 1.65, 68.27], [-1.17, 10.95, 0], 49.06, 16, 1000, 600],
      ridge: [[0, 1.65, 62.3], [-0.55, 18.35, 0], 38.7, 10, 1920, 1080, true],
      detail: [[2, 2.3, 34], [0, 22, 0], 25, 16, 1360, 765],
      distant: [[0, 1.65, 129], [0, 15, 0], 22, 16, 870, 489],
      side: [[58, 4, 0], [0, 14, 0], 44, 10, 870, 489],
      check: [[-8.15, 1.65, 58.5], [0.9, 11.3, 0], 65, 10, 554, 554],
    }
const names = args.filter((n) => !n.startsWith('--'))
const server = await createServer({
  cacheDir: '.cache/vite-steel',
  server: { host: '127.0.0.1', port: 5662, hmr: false },
  plugins: [
    {
      name: 'steel-study',
      enforce: 'pre',
      transform(_, id) {
        if (old && id.endsWith('/src/adiyogi.ts')) return source
        if (approachBase) {
          for (const file of ['adiyogi.ts', 'steel.ts']) {
            if (id.endsWith('/src/' + file)) {
              return execFileSync('git', ['show', '11a554d:src/' + file], { encoding: 'utf8' })
            }
          }
        }
      },
      resolveId(id) {
        if (id === '/steel-three.js') return id
      },
      load(id) {
        if (id === '/steel-three.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const root = server.resolvedUrls.local[0]
const { instance, page, errors } = await open(1100, 618)
try {
  if (!live) {
    await page.goto(root + 'smoke.html')
    console.log(
      prefix,
      await page.evaluate(async () => {
        const T = await import('/steel-three.js')
        const { adiyogi, adiyogiBlocked, adiyogiHeight, setAdiyogiCourt } = await import('/src/adiyogi.ts')
        const { atmosphere } = await import('/src/sky.ts')
        const scene = new T.Scene()
        const intensity = { value: 0.16 }
        const start = performance.now()
        const assembly = adiyogi(intensity)
        const elapsed = performance.now() - start
        // Existing elevation and collision calls retain detailed defaults.
        // Toggle both tiers twice to check that comparisons are reversible.
        if (setAdiyogiCourt) {
          for (const detailed of [false, true, false, true]) {
            setAdiyogiCourt(assembly, detailed)
            const groups = assembly.getObjectsByProperty(
              'name',
              'Yogeshwar Linga • approximate pavilion and approach',
            )
            const support = assembly.getObjectByName('Yogeshwar Linga • 2017 accounts, support inferred')
            if (
              groups.length !== 2 ||
              groups.some((g) => g.visible !== detailed) ||
              support?.visible !== !detailed
            )
              throw Error('Court visibility disagrees with observation gate')
            if (!adiyogiBlocked(0, 25, detailed) || !adiyogiBlocked(0, 0, detailed))
              throw Error('Lost support or sculpture collision')
            for (const [x, z] of [
              [3, 25 + 6.46 * 1.52],
              [7.58 * 1.52, 25 + 5.81 * 1.52],
              [5, 25],
            ]) {
              if (adiyogiBlocked(x, z, detailed) !== detailed) throw Error('Stale rail or step collision')
            }
            if (Math.abs(adiyogiHeight(11, 25, detailed) - (detailed ? 0.663 : 0)) > 0.0001)
              throw Error('Stale landing height')
          }
        }
        const field = new T.Mesh(
          new T.PlaneGeometry(400, 400),
          new T.MeshStandardMaterial({ color: 0xaa8956 }),
        )
        field.rotation.x = -Math.PI / 2
        field.receiveShadow = true
        field.position.y = -0.03
        const light = atmosphere(scene)
        scene.add(assembly, field)
        const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = T.PCFShadowMap
        renderer.toneMapping = T.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.1
        document.body.appendChild(renderer.domElement)
        const maps = new Set()
        assembly.traverse((m) => {
          if (m.material?.map?.image?.decode) maps.add(m.material.map.image)
        })
        await Promise.all([...maps].map((image) => image.decode()))
        window.study = ([pos, target, fov, hour, width, height, wet = false, month = 12, crop, solarDate]) => {
          const cam = new T.PerspectiveCamera(fov, width / height, 0.092, 19000)
          cam.position.fromArray(pos)
          cam.lookAt(...target)
          if (crop) cam.setViewOffset(...crop, width, height)
          renderer.setSize(width, height)
          const grid = (v, origin) => 12 * Math.round((origin + v) / 12) - origin
          light(hour, new T.Vector3(grid(pos[0], 585.5), 3, grid(pos[2], 599.5)), false, wet, month, solarDate)
          intensity.value = hour >= 6 && hour < 18 ? 0.16 : 1
          renderer.render(scene, cam)
          return renderer.info.render.triangles
        }
        return {
          buildMilliseconds: elapsed,
          steelTriangles: assembly.children[0].levels.map(
            ({ object }) => object.getObjectByName('Adiyogi • steel').geometry.index.count / 3,
          ),
        }
      }),
    )
  }
  const approach = ['promenade', 'promenadeHigh', 'january']
  const defaults = approachBase && !live ? approach : Object.keys(poses).filter((name) => !approach.includes(name))
  for (const name of names.length ? names : defaults) {
    const config = poses[name]
    assert.ok(config, 'Unknown pose ' + name)
    const offset = live ? 1 : 4
    await page.setViewportSize({ width: config[offset], height: config[offset + 1] })
    if (live) {
      await page.goto(root + '?' + config[0], { timeout: 90000 })
      await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 90000 })
      await page.addStyleTag({ content: 'main{display:none!important}' })
      const stats = await page.evaluate(() => window.stats)
      const observed = new URLSearchParams(config[0]).get('date') || '2026-12-14'
      assert.equal(stats.shrine, observed >= '2024-01-05')
      if (name === 'live-2017') {
        const probes = await page.evaluate(async () => {
          const { blocked, height } = await import('/src/world.ts')
          const { at } = await import('/src/views.ts')
          return ['2017-02-23', '2017-02-24', '2024-01-04', '2024-01-05'].map((date) => {
            const collision = (x, z) => {
              const p = at('adiyogi', x, 0, z)
              return blocked(date, p.x, p.z)
            }
            const p = at('adiyogi', 11, 0, 25)
            return {
              date,
              bust: collision(0, 0),
              support: collision(0, 25),
              rail: collision(3, 25 + 6.46 * 1.52),
              post: collision(7.58 * 1.52, 25 + 5.81 * 1.52),
              landing: Math.round(height(date, p.x, p.z) * 1000) / 1000,
            }
          })
        })
        for (const { date, bust, support, rail, post, landing } of probes) {
          assert.equal(bust, date >= '2017-02-24')
          assert.equal(support, bust)
          assert.equal(rail, date >= '2024-01-05')
          assert.equal(post, rail)
          assert.equal(landing, rail ? 0.663 : 0)
        }
        console.log('Navigation', probes)
      }
      console.log(name, stats)
    } else console.log(name, await page.evaluate((c) => window.study(c), config))
    assert.deepEqual(errors, [])
    await page.screenshot({ path: path + '/' + prefix + '-' + name + '.png', timeout: 60000 })
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
