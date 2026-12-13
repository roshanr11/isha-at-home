/** Reproduce the isolated sculpture review. No remote requests or photographs. */
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { open } from './browser.mjs'

const registration = process.argv.includes('--registration')
const materialReview = process.argv.includes('--materials')
const out = process.argv.slice(2).find((arg) => !arg.startsWith('--')) || '.cache/adiyogi'
mkdirSync(out, { recursive: true })
const server = await createServer({
  cacheDir: '.cache/vite-adiyogi',
  server: { port: 5194, host: '127.0.0.1' },
  plugins: [
    {
      name: 'sculpture-review',
      resolveId(id) {
        if (id === '/study-three.js') return id
      },
      load(id) {
        if (id === '/study-three.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const { instance, page, errors } = await open(870, 489)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const checks = await page.evaluate(async (materialReview) => {
    const T = await import('/study-three.js')
    const { adiyogi, adiyogiHeight, adiyogiBlocked } = await import('/src/adiyogi.ts')
    const intensity = { value: 0.16 },
      object = adiyogi(intensity),
      scene = new T.Scene()
    window.adiyogiAssembly = object.children[0].levels[0].object
    const tiers = object.children[0].levels.map((level) => {
      const geo = level.object.getObjectByName('Adiyogi • steel').geometry
      geo.computeBoundingBox()
      return { height: geo.boundingBox.max.y, triangles: geo.index.count / 3 }
    })
    const textures = new Set()
    object.traverse((mesh) => {
      if (!mesh.isMesh) return
      for (const [key, attribute] of Object.entries(mesh.geometry.attributes)) {
        if (!attribute.array.every(Number.isFinite)) throw Error(mesh.name + ' invalid ' + key)
      }
      if (mesh.material.map && !mesh.material.map.isCanvasTexture) textures.add(mesh.material.map)
    })
    await Promise.all(
      [...textures].map(
        (texture) =>
          new Promise((resolve, reject) => {
            const start = performance.now()
            const timer = setInterval(() => {
              if (texture.image?.complete && texture.image.naturalWidth) {
                clearInterval(timer)
                resolve()
              } else if (performance.now() - start > 8000) {
                clearInterval(timer)
                reject(Error('Texture timeout'))
              }
            }, 20)
          }),
      ),
    )
    if (adiyogiHeight(0, 62.9) !== 0.046) throw Error('Walk view lost its foreground paving')
    let maxStep = 0
    for (let i = 0; i < 701; i++) {
      const z = 101 - i * 0.1
      if (adiyogiBlocked(0, z)) throw Error('Promenade blocked at ' + z)
      maxStep = Math.max(maxStep, Math.abs(adiyogiHeight(0, z) - adiyogiHeight(0, z - 0.1)))
    }
    const blocked = [
      [0, 25],
      [3, 25 + 6.46 * 1.52],
      [0, 0],
      [-18, 3],
      [7.58 * 1.52, 25 + 5.81 * 1.52],
    ].every((p) => adiyogiBlocked(...p))
    scene.background = new T.Color(0xadcde5)
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    document.body.appendChild(renderer.domElement)
    const sky = new T.HemisphereLight(0xe6eeff, 0xf0b683, 1.9)
    const sun = new T.DirectionalLight(0xfff6d1, 2.8)
    sun.position.set(20, 30, 15)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -43, right: 43, top: 43, bottom: -43, near: 0.1, far: 120 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.036
    sun.shadow.bias = -0.0001
    const field = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: 0xaa8956 }))
    field.rotation.x = -Math.PI / 2
    field.receiveShadow = true
    field.position.y = -0.03
    renderer.shadowMap.enabled = true
    scene.add(object, field)
    let light
    if (materialReview) {
      const { atmosphere } = await import('/src/sky.ts')
      light = atmosphere(scene)
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.1
      renderer.shadowMap.type = T.PCFShadowMap
    } else scene.add(sky, sun)
    window.study = ({ pos, target, fov, w, h, hour }) => {
      if (light) {
        light(hour, new T.Vector3(0, 3, pos[2]))
        renderer.shadowMap.enabled = hour > 6 && hour < 18
        intensity.value = renderer.shadowMap.enabled ? 0.16 : 1
      }
      renderer.setSize(w, h)
      const camera = new T.PerspectiveCamera(fov, w / h, 0.08, materialReview ? 19000 : 500)
      camera.position.fromArray(pos)
      camera.lookAt(...target)
      renderer.render(scene, camera)
      const lod = object.children[0]
      const steel = lod.levels[lod.getCurrentLevel()].object.getObjectByName('Adiyogi • steel')
      const attr = steel.geometry.attributes.position,
        v = new T.Vector3()
      const bounds = new T.Box2()
      for (let i = 0; i < attr.count; i++) {
        v.fromBufferAttribute(attr, i).project(camera)
        bounds.expandByPoint(new T.Vector2(((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2))
      }
      return {
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        lod: lod.getCurrentLevel(),
        bounds: [...bounds.min.toArray(), ...bounds.max.toArray()].map(Math.round),
      }
    }
    return {
      tiers,
      blocked,
      maxStep,
      textures: [...textures].map((t) => new URL(t.image.src).pathname).sort(),
    }
  }, materialReview)
  assert.ok(checks.maxStep <= 0.11)
  assert.ok(checks.blocked)
  assert.deepEqual(checks.textures, ['/materials/basalt.webp', '/materials/granite.webp'])
  assert.ok(checks.tiers.every((t) => Math.abs(t.height - 112 * 0.3048) < 0.0001))
  assert.ok(checks.tiers[1].triangles < 0.25 * checks.tiers[0].triangles)
  if (registration) {
    const controls = await page.evaluate(controlPoints)
    assert.equal(controls.finial[2], 25)
    assert.ok(controls.rightLip[0] - controls.leftLip[0] > 9.5)
    writeFileSync(out + '/control-points.json', JSON.stringify(controls))
  }
  const front = [[0, 1.65, 49.1], [0.35, 13.99, 0], 44.41]
  const results = {}
  const materialPoses = materialReview
    ? {
        'refined-front': [...front, 1360, 765, 10],
        'refined-quarter': [[33, 6, 49], [0.35, 13.99, 0], 44.41, 1360, 765, 16],
        'refined-near': [[6, 1.65, 41], [0, 2, 33], 47, 1360, 765, 10],
        'refined-dusk': [...front, 1360, 765, 19],
      }
    : {}
  for (const [name, [pos, target, fov, w = 870, h = 489, hour = 10]] of Object.entries({
    front,
    profile: [[60, 7, 0], [0, 16.6, 0], 43],
    quarter: [[33, 6, 49], [0, 16.6, 0], 43],
    pavilion: [[7, 1.65, 41], [0, 2, 33], 47],
    check: [[-8.15, 1.65, 58.5], [0.9, 11.3, 0], 65, 554, 554],
    far: [[0, 1.65, 129], [0, 15, 0], 22],
    ...(registration
      ? {
          walk: [[0, 1.65, 68.27], [-1.17, 10.95, 0], 49.06, 1000, 600],
          ridge: [[0, 1.65, 62.3], [-0.55, 18.35, 0], 38.7, 1920, 1080],
        }
      : {}),
    ...materialPoses,
    repeat: front,
  })) {
    await page.setViewportSize({ width: w, height: h })
    results[name] = await page.evaluate((opts) => window.study(opts), { pos, target, fov, w, h, hour })
    const buffer = await page.screenshot(name === 'repeat' ? {} : { path: out + '/' + name + '.png' })
    if (name === 'repeat') assert.deepEqual(buffer, readFileSync(out + '/front.png'))
  }
  console.log(JSON.stringify({ checks, results }, null, 2))
  assert.equal(results.far.lod, 1)
  assert.equal(results.front.lod, 0)
  assert.ok(results.far.triangles < results.front.triangles * 0.3)
  const [l, t, r, b] = results.front.bounds
  // Broad bounds catch clipping and accidental changes in scale. See audit for provenance.
  assert.ok(
    Math.abs(l - 130) < 18 && Math.abs(t - 15) < 15 && Math.abs(r - 726) < 18 && Math.abs(b - 410) < 24,
  )
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}

// Extract model vertices rather than measuring screen pixels by appearance.
// Runs inside the same browser after the near tier has been assembled.
function controlPoints() {
  const group = window.adiyogiAssembly
  const steel = group.getObjectByName('Adiyogi • steel').geometry.attributes
  const ornaments = group.getObjectByName('Adiyogi • ornaments').geometry.attributes
  const pavilion = group.getObjectByName('Yogeshwar Linga • approximate pavilion and approach')
  function points(attributes, include) {
    const out = []
    const p = attributes.position.array
    for (let i = 0; i < p.length; i += 3)
      if (include(p[i], p[i + 1], p[i + 2], i)) out.push([p[i], p[i + 1], p[i + 2]])
    return out
  }
  const extreme = (rows, d, sign = 1) => rows.reduce((a, b) => (a[d] * sign > b[d] * sign ? a : b))
  const center = (rows) => rows[0].map((_, d) => (extreme(rows, d)[d] + extreme(rows, d, -1)[d]) * 0.5)
  const crescent = points(ornaments, (_, y) => y > 24)
  const roof = pavilion.children
    .filter((o) => o.isMesh)
    .flatMap((o) => points(o.geometry.attributes, (_, y, z) => y > 2 && z > 16))
  const lip = (sign) =>
    roof.reduce((a, b) => (sign * a[0] + a[2] + a[1] * 0.01 > sign * b[0] + b[2] + b[1] * 0.01 ? a : b))
  return {
    crown: points(steel, (_, y, z) => y > 32.2 && z > 0),
    forehead: center(points(steel, (_, y, z, i) => steel.color.array[i + 1] > 0.2 && y > 23)),
    leftRing: center(points(ornaments, (x, y) => x < 0 && y < 21)),
    rightRing: center(points(ornaments, (x, y) => x > 0 && y < 21)),
    upperMoon: extreme(crescent, 1),
    rightMoon: extreme(crescent, 0),
    nose: extreme(
      points(steel, (x, y) => Math.abs(x) < 1.5 && y > 20 && y < 23),
      2,
    ),
    // The last high-resolution surface is the hood (44 columns, 43
    // intervals). A fixed depth cut picked the neck after the profile moved.
    hood: extreme(points(steel, (_x, _y, _z, i) => i >= steel.position.array.length - 3 * 44 * 44), 1),
    base: points(steel, (_, y, z) => y < 0.12 && z > 0),
    finial: extreme(roof, 1),
    leftLip: lip(-1),
    rightLip: lip(1),
  }
}
