/** Capture the actual integrated scene, or export the fixed architectural
 * occluders and emitters for bake-devicourt.py. All poses use metres.
 *   node scripts/devicourt.mjs geometry
 *   node scripts/devicourt.mjs review [front,portico,side,lamp,dusk,...]
 *   node scripts/devicourt.mjs nandi [archive,lower,representative,today,angle,edge,overview,prior,return]
 * Add --baseline to geometry or review to substitute the Devi module
 * and corresponding light map at ee13dd0, retaining the current campus.
 * Captures go to .cache/devicourt or .cache/devicourt/baseline.
 */
import { execFileSync } from 'node:child_process'
import controls from '../research/devicourt-controls.json' with { type: 'json' }
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { open } from './browser.mjs'

const mode = process.argv[2] ?? 'review'
const selected = process.argv.slice(3).find((arg) => !arg.startsWith('--'))?.split(',')
const baseline = process.argv.includes('--baseline')
const prior = (path) => execFileSync('git', ['show', 'ee13dd0:' + path])
const nandi = mode === 'nandi'
const { eye, aim, vfov, hour, capture } = controls.archive
const historical = [...eye, ...aim, vfov, hour]
const frames = nandi
  ? {
      archive: [...historical, capture, capture],
      lower: [...eye, ...aim, vfov, controls.archive.postShadows.datedAlternativeHour, capture, capture],
      representative: [...eye, ...aim, vfov, controls.archive.postShadows.alternativeHour, capture],
      today: [...historical, undefined, capture],
      angle: [6, 1.68, 11, 0, 2.24, 0, 48, 10],
      edge: [6, 1.68, 11, 0, 2.24, 0, 48, 10, '2012-08-02'],
      overview: [45, 74, 48, 27, 0, -44, 60, 10, '2012-08-02'],
      prior: [...historical, '2012-08-01', capture],
      return: [...historical, capture, capture],
    }
  : {
      front: [3, 1.65, 30, 0, 2.6, 14, 53, 9],
      oblique: [13.65, 2.19, 7.6, 8.78, 4.9, -1.54, 54, 11],
      pier: [-3.87, 2.17, 15.73, -2.2, 1.25, 13.02, 42, 9],
      night: [-5.17, 1.73, 21.3, -2.02, 1.44, 14.61, 58, 20],
      side: [-9.2, 1.69, 21.3, 0.7, 2.5, 12.2, 57, 9],
      portico: [0, 2.28, 12.4, 0, 2.2, 1, 56, 10],
      lamp: [2.02, 1.71, 22.43, 3.61, 1.73, 19.6, 57, 9],
      step: [-1.64, 1.71, 18.35, -2.63, 1.54, 13.45, 57, 11],
      dusk: [3, 1.65, 30, 0, 2.6, 14, 53, 19],
      overhead: [5, 51, 24, 0, 0, 1, 54, 15],
      before: [3, 1.65, 30, 0, 2.6, 14, 53, 9, '2010-01-29'],
      opening: [3, 1.65, 30, 0, 2.6, 14, 53, 9, '2010-01-30'],
      repeat: [3, 1.65, 30, 0, 2.6, 14, 53, 9],
    }
const folder = baseline ? '.cache/devicourt/baseline' : '.cache/devicourt'
mkdirSync(folder, { recursive: true })
const server = await createServer({
  cacheDir: folder + '/vite',
  plugins: baseline ? [{
    name: 'devi-before',
    enforce: 'pre',
    load(id) {
      if (id.endsWith('/src/devi.ts')) return prior('src/devi.ts').toString('utf8')
    },
  }] : [],
  optimizeDeps: {
    noDiscovery: true,
    include: [
      'three',
      'three/addons/utils/BufferGeometryUtils.js',
      'three/addons/geometries/RoundedBoxGeometry.js',
    ],
  },
  server: { host: '127.0.0.1', port: 5357, hmr: false, watch: null },
  logLevel: 'warn',
})
await server.listen()
const { instance, page, errors } = await open(nandi ? 1600 : 1100, nandi ? 1200 : 660)
const sha = (s) => createHash('sha256').update(s).digest('hex')
try {
  if (baseline && mode === 'review') {
    const body = prior('public/materials/devicourt.webp')
    await page.route('**/materials/devicourt.webp', (r) => r.fulfill({ contentType: 'image/webp', body }))
  }
  if (mode === 'geometry') {
    // No lighting image is needed to recreate its source geometry.
    await page.route('**/materials/devicourt.webp', (r) => r.fulfill({ status: 204 }))
  }
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  if (mode === 'geometry') {
    const geometry = await page.evaluate(async () => {
      const { devi } = await import('/src/devi.ts')
      const model = devi()
      const encode = (float) => {
        assertFinite(float)
        const bytes = new Uint8Array(float.buffer, float.byteOffset, float.byteLength)
        let raw = ''
        for (let i = 0; i < bytes.length; i += 32768)
          raw += String.fromCharCode(...bytes.subarray(i, i + 32768))
        return btoa(raw)
      }
      function assertFinite(float) {
        if (!float.every(Number.isFinite)) throw Error('Expected finite values')
      }
      const surfaces = {}
      let offset = 0
      for (const name of ['Masonry and threshold', 'Brass', 'Timber grain', 'Draped screen']) {
        const m = model.getObjectByName(name)
        const g = m.geometry
        surfaces[name] = {
          positions: encode(g.attributes.position.array),
          triangles: g.index.count / 3,
          normals: encode(g.attributes.normal.array),
          reflectance: encode(g.attributes.color.array),
          indices: encode(new Uint32Array(g.index.array)),
          offset: m.material.userData.courtOffset ?? offset,
        }
        offset += g.attributes.position.count
      }
      const lamps = model.getObjectByName('Lamp halos').geometry.attributes.position
      const floor = []
      const { deviHeight } = await import('/src/devi.ts')
      for (let iz = 0; iz < 600; iz++)
        for (let ix = 0; ix < 400; ix++) floor.push(deviHeight((ix + 0.5) / 20 - 10, (iz + 0.5) / 20))
      return { surfaces, lamps: encode(lamps.array), floor: encode(new Float32Array(floor)) }
    })
    const digest = sha(JSON.stringify(geometry))
    console.log('Mesh SHA-256', digest)
    console.table(Object.entries(geometry.surfaces).map(([name, m]) => ({ name, triangles: m.triangles })))
    writeFileSync(folder + '/geometry.json', JSON.stringify({ digest, ...geometry }))
  } else {
    assert(['review', 'nandi'].includes(mode))
    await page.evaluate(async (nandi) => {
      const { create } = await import('/src/world.ts')
      const { at } = await import('/src/views.ts')
      const { end } = await import('/src/years.ts')
      const canvas = document.createElement('canvas')
      document.body.appendChild(canvas)
      const world = create(canvas)
      world.resize()
      const { scene, cam } = world
      // The texture loader may retain maps outside the standard materials.
      const t0 = performance.now()
      do {
        await new Promise((r) => setTimeout(r, 100))
        const missing = []
        scene.traverse((o) => {
          const map = o.material?.map
          if (map && !map.image) missing.push(o.name)
        })
        if (!missing.length && performance.now() - t0 > 650) break
        if (performance.now() - t0 > 20000) throw Error('Unresolved materials ' + missing)
      } while (true)
      window.capture = ([x, y, z, u, v, w, fov, hour, date = end, solarDate]) => {
        const name = nandi ? 'nandi' : 'devi'
        cam.position.copy(at(name, x, y, z))
        cam.lookAt(at(name, u, v, w))
        cam.fov = fov
        cam.updateProjectionMatrix()
        world.draw(
          date,
          hour,
          0,
          undefined,
          false,
          false,
          false,
          false,
          nandi ? 8 : 12,
          false,
          false,
          solarDate,
        )
        const architecture = scene.children.find((o) => o.name === name)
        const planting = architecture.getObjectByName('devi-planting')
        if (architecture.visible !== date >= (nandi ? '2012-08-02' : '2010-01-30'))
          throw Error('Building date mismatch')
        if (!nandi && planting.visible !== (date === end)) throw Error('Planting date mismatch')
        if (nandi) {
          for (const site of ['nandi-grove', 'nandi-rail']) {
            if (architecture.getObjectByName(site)?.visible !== (architecture.visible && date !== end))
              throw Error(site + ' date mismatch')
          }
          if (window.stats.forecourt !== (date === end)) throw Error('Forecourt date mismatch')
        }
        const pose = [...cam.position.toArray(), cam.rotation.x, cam.rotation.y, cam.fov]
        return {
          pose,
          date,
          hour,
          solarDate,
          triangles: window.stats.triangles,
          calls: window.stats.drawCalls,
          visible: architecture.visible,
          plants: planting?.visible,
          rail: architecture.getObjectByName('nandi-rail')?.visible,
          grove: architecture.getObjectByName('nandi-grove')?.visible,
          jpeg: canvas.toDataURL('image/jpeg', 0.96).split(',')[1],
        }
      }
    }, nandi)
    await page.waitForLoadState('networkidle')
    const results = {}
    for (const [key, pose] of Object.entries(frames)) {
      if (selected && !selected.includes(key)) continue
      const { jpeg, ...data } = await page.evaluate((p) => window.capture(p), pose)
      const bytes = Buffer.from(jpeg, 'base64')
      assert(bytes.length > 32000)
      writeFileSync(folder + '/' + key + '.jpg', bytes)
      results[key] = { ...data, sha256: sha(bytes) }
      console.log(key, data.date, data.triangles, data.calls, results[key].sha256.slice(0, 12))
    }
    if (results.front && results.repeat) assert.equal(results.front.sha256, results.repeat.sha256)
    if (results.before && results.opening) assert.deepEqual(results.before.pose, results.opening.pose)
    if (results.archive && results.return) assert.equal(results.archive.sha256, results.return.sha256)
    assert(Object.keys(results).length)
    writeFileSync(folder + '/cameras.json', JSON.stringify(results, null, 2) + '\n')
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
