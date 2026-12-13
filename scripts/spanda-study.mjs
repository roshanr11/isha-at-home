/** Freestanding detail model. The viewer does not import this module. */
import { open } from './browser.mjs'
import { createServer } from 'vite'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'

const pairPose = {
  x: -0.436,
  y: 1.9584,
  z: 4.6241,
  target: [-0.1156, 1.7737, 0],
  fov: 42.764,
  width: 1500,
  height: 851,
}

// Hand-read correspondences from spanda-garden-photo, left then right.
// These include the points used to choose the pose. This is an in-sample
// projection check and cannot constrain physical dimensions or location.
const samples = [
  // x, y, z on right model, left observed, right observed
  [1.808, 3.185, 0, [222, 64], [802, 74]], // pendant
  [2.205, 2.628, 0, [165, 155], [852, 154]], // high fillet
  [2.205, 2.109, 0, [163, 222], [851, 221]], // panel centre
  [2.205, 1.617, 0, [162, 316], [850, 305]], // low fillet
  [2.205, 0.268, 0.166, [151, 531], [861, 505]], // foot, front edge
]
function fitResidual({ x, y, z, target, fov, width, height }) {
  const c = new PerspectiveCamera(fov, width / height, 0.025, 180)
  c.position.set(x, y, z)
  c.lookAt(...target)
  c.updateMatrixWorld()
  const errors = []
  for (const sign of [-1, 1]) {
    for (const [px, py, pz, left, right] of samples) {
      const [u, v] = sign < 0 ? left : right
      const point = new Vector3(sign * px, py, pz).project(c)
      errors.push(Math.hypot((1 + point.x) * 500 - u, (1 - point.y) * 283.5 - v))
    }
  }
  return Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length)
}
assert.ok(
  [undefined, 'pair', 'oblique', '--check'].includes(process.argv[2]),
  'Use pair, oblique, --check or no argument',
)
const initial = fitResidual({
  ...pairPose,
  x: 0.075,
  y: 1.765,
  z: 3.94,
  target: [0.015, 1.75, 0],
  fov: 49.4,
})
const adjusted = fitResidual(pairPose)
console.log('10 anchors RMS in reference pixels', { initial, adjusted })
assert.ok(adjusted < initial)
if (process.argv[2] === '--check') process.exit(0)

const server = await createServer({
  cacheDir: '.cache/spanda-review',
  server: { host: '127.0.0.1', port: 5202, hmr: false },
  plugins: [
    {
      name: 'spanda-review',
      resolveId(id) {
        if (id === '/spanda-review.js') return id
      },
      load(id) {
        if (id === '/spanda-review.js') return 'export * from "three"'
      },
    },
  ],
})
await server.listen()
const { page, instance, errors } = await open(1250, 710)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  await page.evaluate(async () => {
    const T = await import('/spanda-review.js')
    const { spandaPillars } = await import('/src/spanda-pillars.ts')
    const subject = spandaPillars()
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true })
    const scene = new T.Scene()
    const ground = new T.Mesh(
      new T.PlaneGeometry(270, 270),
      new T.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.98 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.background = new T.Color(0xe4e1d9)
    scene.fog = new T.Fog(0xe4e1d9, 6.9, 20)
    const light = new T.DirectionalLight(0xffefd9, 3)
    light.position.set(-5.5, 6.2, 2.1)
    light.target.position.y = 1.66
    light.castShadow = true
    light.shadow.mapSize.set(2048, 2048)
    Object.assign(light.shadow.camera, {
      left: -3.9,
      right: 3.9,
      top: 3.9,
      bottom: -3.9,
      near: 0.3,
      far: 18,
    })
    light.shadow.bias = -0.00019
    light.shadow.normalBias = 0.002
    light.shadow.radius = 2.6
    const fill = new T.DirectionalLight(0xd6e8ff, 0.57)
    fill.position.set(1, 3, -4)
    scene.add(ground, subject, light, light.target, fill, new T.HemisphereLight(0xfffefe, 0xb6b5b8, 1.67))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.setPixelRatio(1)
    const textures = new Set()
    scene.traverse((o) => {
      if (o.material?.map?.image?.decode) textures.add(o.material.map.image)
    })
    const { texture } = await import('/src/forms.ts')
    for (const name of ['granite', 'clay', 'bark']) {
      const start = performance.now()
      while (!texture(name).image?.complete) {
        await new Promise((r) => setTimeout(r, 20))
        if (performance.now() - start > 20000) throw new Error('Missing texture ' + name)
      }
      textures.add(texture(name).image)
    }
    await Promise.all([...textures].map((t) => t.decode()))
    window.frame = ({ x, y, z, target, fov, width, height }) => {
      renderer.setSize(width, height)
      const camera = new T.PerspectiveCamera(fov, width / height, 0.025, 180)
      camera.position.set(x, y, z)
      camera.lookAt(...target)
      renderer.render(scene, camera)
      return renderer.domElement.toDataURL().split(',')[1]
    }
  })
  const shots = [
    ['pair', pairPose],
    [
      'oblique',
      { x: 0.51, y: 1.515, z: 2.342, target: [2.23, 1.983, 0], fov: 71.5, width: 900, height: 1320 },
    ],
  ]
  mkdirSync('renders/context', { recursive: true })
  for (const [key, pose] of shots) {
    if (process.argv[2] && process.argv[2] !== key) continue
    const data = await page.evaluate((p) => window.frame(p), pose)
    const filename = 'renders/context/spanda-study-' + key + '.png'
    const bytes = Buffer.from(data, 'base64')
    assert.ok(bytes.length > 50000)
    writeFileSync(filename, bytes)
    console.log(key, filename, bytes.length)
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
