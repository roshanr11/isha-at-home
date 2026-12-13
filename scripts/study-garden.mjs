// Fixed cameras for prem-nandi, sojourn-sarpa and the eastern path.
// --baseline changes only the three garden modules and two existing maps.
// --plate combines local capture pairs without loading any third-party photo.
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { open } from './browser.mjs'
import { createServer } from 'vite'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = resolve('.cache/garden/review')
const before = process.argv.includes('--baseline')
const oldRevision = '36d8c36b1977b5f64eb914055cdeecf8ff752809'
function readOld(file) {
  return execFileSync('git', ['show', oldRevision + ':' + file], { maxBuffer: 2 * 1024 * 1024 })
}
const dest = root + (before ? '/before' : '/after')
mkdirSync(dest, { recursive: true })
if (process.argv.includes('--plate')) {
  const sharp = createRequire(new URL('./scans/package.json', import.meta.url))('sharp')
  const [left, right] = ['before', 'after'].map((tag) =>
    JSON.parse(readFileSync(root + '/' + tag + '/results.json', 'utf8')),
  )
  for (const id of Object.keys(left)) {
    assert.equal(left[id].render.calls, right[id].render.calls, id + ' draw calls')
    assert.equal(left[id].render.triangles, right[id].render.triangles, id + ' triangles')
  }
  assert(
    readFileSync(root + '/before/prior.png').equals(readFileSync(root + '/after/prior.png')),
    'Early camera changed before the historical grove was present',
  )
  const layers = []
  let y = 0
  const width = 620
  for (const [id, left, top, w, h] of [
    ['archive', 0, 46, 800, 302],
    ['gate', 164, 230, 403, 232],
    ['crown', 265, 0, 455, 305],
    ['back', 265, 0, 455, 305],
    ['walk', 350, 35, 450, 251],
  ]) {
    const height = Math.round((h * width) / w)
    for (const [dx, tag] of [
      [0, 'before'],
      [width + 4, 'after'],
    ]) {
      const input = await sharp(root + '/' + tag + '/' + id + '.png')
        .extract({ left, top, width: w, height: h })
        .resize(width, height)
        .png()
        .toBuffer()
      layers.push({ input, left: dx, top: y })
    }
    y += height + 4
  }
  mkdirSync('renders/garden', { recursive: true })
  await sharp({ create: { width: width * 2 + 4, height: y - 4, channels: 3, background: '#20282a' } })
    .composite(layers)
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toFile('renders/garden/comparison.jpg')
  process.exit(0)
}
const camera = JSON.parse(readFileSync('research/devicourt-controls.json', 'utf8')).archive
const end = JSON.parse(readFileSync('data/versions.json', 'utf8')).at(-1).from
const views = [
  [
    'archive',
    'nandi',
    camera.eye,
    camera.aim,
    camera.vfov,
    camera.hour,
    800,
    600,
    camera.capture,
    camera.capture,
  ],
  ['gate', 'sarpa', [-0.095, 1.6, 12.348], [-0.118, 4.167, 1.67], 52.175, 10, 735, 552],
  ['walk', '', [337.5, 1.65, 235.1], [370, 1.65, 259], 60, 10, 800, 480],
  ['crown', '', [337.5, 2.2, 235.1], [347, 9.75, 244], 55, 9, 720, 500],
  ['back', '', [337.5, 2.2, 235.1], [347, 9.75, 244], 55, 16, 720, 500],
  [
    'prior',
    'nandi',
    camera.eye,
    camera.aim,
    camera.vfov,
    camera.hour,
    800,
    600,
    '2012-08-01',
    camera.capture,
  ],
  [
    'return',
    'nandi',
    camera.eye,
    camera.aim,
    camera.vfov,
    camera.hour,
    800,
    600,
    camera.capture,
    camera.capture,
  ],
]
const server = await createServer({
  cacheDir: root + '/vite',
  server: { hmr: false, watch: null, port: 5453, host: '127.0.0.1' },
  optimizeDeps: {
    include: [
      'three',
      'three/addons/utils/BufferGeometryUtils.js',
      'three/addons/geometries/RoundedBoxGeometry.js',
    ],
  },
  plugins: [
    {
      name: 'leaf-study',
      enforce: 'pre',
      load(id) {
        if (
          before &&
          id.includes('/src/') &&
          ['grove.ts', 'sarpa.ts', 'nandi-grove.ts'].includes(basename(id))
        ) {
          return readOld('src/' + basename(id)).toString('utf8')
        }
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (before && ['/materials/twig.webp', '/materials/coconut.webp'].includes(req.url)) {
            res.setHeader('Content-Type', 'image/webp')
            res.end(readOld('public' + req.url))
            return
          }
          next()
        })
      },
    },
  ],
})
await server.listen()
const { page, instance, errors } = await open(800, 600)
const output = {}
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  await page.evaluate(async () => {
    const { create } = await import('/src/world.ts')
    const { at } = await import('/src/views.ts')
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const w = create(canvas),
      { cam, scene, renderer } = w
    cam.rotation.order = 'YXZ'
    const textures = new Set()
    scene.traverse((o) => {
      const m = o.material
      for (const t of [
        m?.map,
        m?.normalMap,
        m?.bumpMap,
        ...Object.values(m?.uniforms || {}).map((q) => q.value),
      ])
        if (t?.image?.decode) textures.add(t.image)
    })
    await Promise.all([...textures].map((q) => q.decode()))
    await new Promise((r) => setTimeout(r, 550))
    window.frame = ([location, eye, aim, fov, hour, day, solar]) => {
      const gl = renderer.getContext()
      w.resize()
      if (location) {
        cam.position.copy(at(location, ...eye))
        cam.lookAt(at(location, ...aim))
      } else {
        cam.position.fromArray(eye)
        cam.lookAt(...aim)
      }
      cam.fov = fov
      cam.updateProjectionMatrix()
      const start = performance.now()
      w.draw(
        day,
        hour,
        0,
        undefined,
        false,
        false,
        false,
        false,
        location === 'nandi' ? 8 : 12,
        false,
        false,
        solar,
      )
      gl.finish()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      const timing = Math.round(performance.now() - start)
      const stats = {
        day,
        hour,
        ms: timing,
        error: gl.getError(),
        render: { ...renderer.info.render },
        textures: renderer.info.memory.textures,
        canopy: scene.getObjectByName('present-planting')?.visible,
        nandi: scene.getObjectByName('nandi')?.visible,
        oldGrove: scene.getObjectByName('nandi-grove')?.visible,
      }
      return { data: canvas.toDataURL('image/png').split(',')[1], stats }
    }
  })
  for (const [id, place, eye, aim, fov, time, width, height, date = end, solar] of views) {
    await page.setViewportSize({ width, height })
    const { data, stats } = await page.evaluate(
      (args) => window.frame(args),
      [place, eye, aim, fov, time, date, solar],
    )
    assert.equal(stats.error, 0)
    assert.deepEqual(errors, [])
    assert.equal(stats.canopy, date === end)
    if (place === 'nandi') assert.equal(stats.nandi, id !== 'prior')
    assert.equal(stats.oldGrove, id === 'archive' || id === 'return')
    const bytes = Buffer.from(data, 'base64')
    if (id === 'return')
      assert(
        bytes.equals(readFileSync(dest + '/archive.png')),
        'Date replay must reproduce the August 2012 view',
      )
    writeFileSync(dest + '/' + id + '.png', bytes)
    output[id] = stats
    console.log(id, JSON.stringify(stats))
    writeFileSync(dest + '/results.json', JSON.stringify(output, null, 2))
  }
} finally {
  await instance.close()
  await server.close()
}
