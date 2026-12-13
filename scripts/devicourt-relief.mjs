/**
 * Render only the unlocated relief study. No world or app modules are loaded.
 * .venv/bin/python scripts/fit-devi-relief.py
 * node scripts/devicourt-relief.mjs [front,second,angle,check,repeat] [draft]
 */
import { createServer } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { open } from './browser.mjs'

const root = '.cache/devicourt/relief/'
const poses = JSON.parse(readFileSync(root + 'poses.json'))
const requested = process.argv[2]?.split(',') || ['front', 'second', 'angle', 'check', 'repeat']
const detail = process.argv[3] !== 'draft'
const server = await createServer({
  cacheDir: root + 'vite',
  optimizeDeps: {
    include: [
      'three',
      'three/addons/utils/BufferGeometryUtils.js',
      'three/addons/geometries/RoundedBoxGeometry.js',
    ],
  },
  server: { host: '127.0.0.1', port: 5359, hmr: false, watch: null },
  logLevel: 'warn',
})
await server.listen()
const { instance, page, errors } = await open(1080, 720)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  await page.evaluate(async (detail) => {
    const { objectStudy, lighting, engine } = await import('/scripts/studies/devi-relief.ts')
    const renderer = new engine.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.toneMapping = engine.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.31
    renderer.shadowMap.enabled = detail
    renderer.shadowMap.type = engine.PCFShadowMap
    const scene = new engine.Scene()
    lighting(scene, detail)
    const subjects = new Map()
    window.review = async (name, p) => {
      for (const object of subjects.values()) object.visible = false
      if (!subjects.has(name)) {
        const model = objectStudy(name === 'check' ? 'front' : name, detail)
        scene.add(model)
        subjects.set(name, model)
      }
      const model = subjects.get(name)
      model.visible = true
      let missing = true
      const start = performance.now()
      do {
        await new Promise((r) => setTimeout(r, 40))
        missing = false
        model.traverse((m) => {
          for (const t of [m.material?.bumpMap, m.material?.map]) {
            if (t && !t.image) missing = true
          }
          if (m.isMesh)
            for (const a of Object.values(m.geometry.attributes)) {
              if (!a.array.every(Number.isFinite)) throw Error('Invalid attribute')
            }
        })
        if (performance.now() - start > 20000) throw Error('Study textures unresolved')
      } while (missing)
      const [w, h] = p.size
      renderer.setSize(w, h)
      const camera = new engine.PerspectiveCamera(p.vfov, w / h, 0.031, 35)
      camera.position.fromArray(p.eye)
      camera.up.fromArray(p.up)
      camera.lookAt(...p.aim)
      renderer.render(scene, camera)
      // A small numerical error can conceal a view blocked by the
      // tentative side returns. Check the actual first surface in the ray.
      const ray = new engine.Raycaster()
      const differences = p.checks.map((point) => {
        const delta = new engine.Vector3().fromArray(point).sub(camera.position)
        const expected = delta.length()
        ray.set(camera.position, delta.normalize())
        const hit = ray.intersectObjects(
          model.children.filter((o) => o.isMesh),
          false,
        )[0]
        if (!hit) throw Error('No geometry near an optical control')
        return Math.round(1000 * (expected - hit.distance)) / 1000
      })
      if (Math.max(...differences) > 0.16) throw Error('Blocked object control ' + differences)

      return {
        jpeg: renderer.domElement.toDataURL('image/jpeg', 0.972).split(',')[1],
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        differences,
      }
    }
  }, detail)
  const results = {}
  for (const key of requested) {
    const name = key === 'repeat' ? 'front' : key
    assert(poses[name])
    const { jpeg, ...rest } = await page.evaluate(({ name, p }) => window.review(name, p), {
      name,
      p: poses[name],
    })
    const b = Buffer.from(jpeg, 'base64')
    assert(b.length > 20000)
    const hash = createHash('sha256').update(b).digest('hex')
    results[key] = { hash, ...rest }
    console.log(key, hash.slice(0, 12), rest)
    writeFileSync(root + key + (detail ? '' : '-draft') + '.jpg', b)
  }
  if (results.front && results.repeat) assert.equal(results.front.hash, results.repeat.hash)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
