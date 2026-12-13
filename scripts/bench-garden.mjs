/** Alternating test of actual roadside trees, same mesh positions, seeded
 * silhouettes, shadow-map size and scene lighting in one isolated renderer. */
import { open } from './browser.mjs'
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import assert from 'node:assert/strict'
const home = resolve('.cache/garden')
mkdirSync(home, { recursive: true })
const previous = (file) =>
  execFileSync('git', ['show', '36d8c36b1977b5f64eb914055cdeecf8ff752809:' + file], {
    maxBuffer: 2 * 1024 * 1024,
  })
const server = await createServer({
  cacheDir: home + '/bench-vite',
  server: { hmr: false, watch: null, port: 5454, host: '127.0.0.1' },
  optimizeDeps: {
    include: [
      'three',
      'three/addons/utils/BufferGeometryUtils.js',
      'three/addons/geometries/RoundedBoxGeometry.js',
    ],
  },
  plugins: [
    {
      name: 'canopy-compare',
      enforce: 'pre',
      resolveId(id) {
        if (id === '/bench-three.js') return id
      },
      load(id) {
        if (id === '/bench-three.js') return 'export * from "three"'
        if (!id.includes('/src/') || !id.endsWith('?baseline')) return
        const base = basename(id.replace('?baseline', ''))
        if (base === 'grounds.ts')
          return readFileSync('src/grounds.ts', 'utf8').replace(
            "from './grove'",
            "from './grove.ts?baseline'",
          )
        if (base === 'grove.ts')
          return previous('src/grove.ts')
            .toString('utf8')
            .replace("from './forms'", "from './forms.ts?baseline'")
        if (base === 'forms.ts')
          return readFileSync('src/forms.ts', 'utf8').replace("'/materials/'", "'/baseline-materials/'")
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url.startsWith('/baseline-materials/')) {
            const name = basename(req.url)
            if (!/^[a-z0-9-]+[.]webp$/.test(name)) return next()
            const file = 'public/materials/' + name
            res.setHeader('Content-Type', 'image/webp')
            res.end(['coconut.webp', 'twig.webp'].includes(name) ? previous(file) : readFileSync(file))
            return
          }
          next()
        })
      },
    },
  ],
})
await server.listen()
const width = 512,
  height = 320
const { page, instance, errors } = await open(width, height)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const result = await page.evaluate(async () => {
    const T = await import('/bench-three.js')
    const legacy = await import('/src/grounds.ts?baseline')
    const study = await import('/src/grounds.ts')
    const cam = new T.PerspectiveCamera(58, innerWidth / innerHeight, 0.125, 200)
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.setSize(innerWidth, innerHeight)
    document.body.append(renderer.domElement)
    const gl = renderer.getContext()
    const groups = []
    for (const source of [legacy, study]) {
      const scene = new T.Scene()
      const selected = source.paths().children.filter((item) => {
        const c = item.userData.center
        return c && Math.hypot(337 - c[0], 235 - c[1]) < 90
      })
      if (!selected.length) throw Error('Missing detail trees')
      scene.add(...selected)
      const sun = new T.DirectionalLight(0xffe3af, 3.8)
      sun.position.set(390, 51, 260)
      sun.target.position.set(335, 1, 230)
      sun.castShadow = true
      sun.shadow.mapSize.set(512, 512)
      Object.assign(sun.shadow.camera, { left: -48, right: 48, bottom: -48, top: 48, near: 0.25, far: 160 })
      scene.add(sun, sun.target, new T.HemisphereLight(0xe9f7ff, 0xa49881, 1.63))
      scene.background = new T.Color(0x778eaf)
      groups.push(scene)
    }
    const { texture } = await import('/src/forms.ts')
    const maps = [texture('palm-scar')]
    for (const scene of groups)
      scene.traverse((o) => {
        if (o.material?.map) maps.push(o.material.map)
      })
    for (let i = 0; i < 100 && maps.some((t) => !t.image); i++) await new Promise((r) => setTimeout(r, 30))
    if (maps.some((t) => !t.image)) throw Error('Incomplete textures')
    const stats = { times: [[], []], counts: [[], []], textures: [], visible: [] }
    for (const group of groups) {
      const set = new Set()
      group.traverse((obj) => {
        if (obj.material?.map) set.add(obj.material.map.image.src)
      })
      stats.textures.push([...set].filter(Boolean).map((x) => new URL(x, location.href).pathname))
    }
    function time(i, j) {
      if (j % 2 === 0) {
        cam.position.set(337.5, 2.2, 235.1)
        cam.lookAt(347, 9.75, 244)
      } else {
        cam.position.set(315, 5.5, 221)
        cam.lookAt(389, 1.5, 279)
      }
      cam.rotation.y += 0.035 * Math.sin(0.16 * j)
      const t = performance.now()
      renderer.render(groups[i], cam)
      gl.finish()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      const dt = performance.now() - t
      if (j >= 0) {
        stats.times[i].push(+dt.toFixed(2))
        stats.counts[i].push([renderer.info.render.calls, renderer.info.render.triangles])
      }
      if (j === 0) {
        const w = innerWidth,
          h = innerHeight,
          pixels = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        const colors = new Set()
        for (let k = 0; k < pixels.length; k += 4)
          colors.add(pixels[k] * 65536 + pixels[k + 1] * 256 + pixels[k + 2])
        stats.visible.push(colors.size)
      }
      if (gl.getError()) throw Error('GL error')
    }
    for (let j = -2; j < 12; j++) for (const i of j % 4 === 0 || j % 4 === 3 ? [0, 1] : [1, 0]) time(i, j)
    return stats
  })
  assert.deepEqual(errors, [])
  assert(result.visible.every((n) => n > 250))
  assert(result.textures[0].includes('/baseline-materials/twig.webp'))
  assert(result.textures[1].includes('/materials/twig.webp'))
  assert.deepEqual(result.counts[0], result.counts[1], 'Visible grove geometry changed')
  const med = (a) => {
    const x = [...a].sort((u, v) => u - v)
    return +(x.length % 2 ? x[(x.length - 1) / 2] : 0.5 * (x[x.length / 2] + x[x.length / 2 - 1])).toFixed(
      3,
    )
  }
  result.summary = {
    medianMs: result.times.map(med),
    pairedMedianRatio: med(result.times[0].map((v, i) => result.times[1][i] / v)),
    front: result.times.map((x) => med(x.filter((_, i) => !(i % 2)))),
    shade: result.times.map((x) => med(x.filter((_, i) => i % 2))),
    identicalCounts: JSON.stringify(result.counts[0]) === JSON.stringify(result.counts[1]),
  }
  console.log(result.summary, result.times, result.visible)
  writeFileSync(home + '/bench-near.json', JSON.stringify(result, null, 2) + '\n')
} finally {
  await instance.close()
  await server.close()
}
