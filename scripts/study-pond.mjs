/** Production lighting, camera and renderer, without controls. One WebGL context. */
import { open } from './browser.mjs'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const target = process.env.POND_APP || 'http://127.0.0.1:5341/'
const pass = process.argv[2] || 'review'
assert.match(pass, /^[a-z0-9-]+$/)
const selected = process.argv[3]?.split(',')
const end = JSON.parse(readFileSync('data/versions.json', 'utf8')).at(-1).from
const previous = new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10)
const low = [166, 1.49464, -23.87687, 0.18209, 2.08702, 35.23668]
const high = [179, 9.5, -4, 0.087, 1.418, 39]
const bank = [165, 1.7, 8, -0.025, 0.901, 42]
const views = [
  ['court', high, 10, 1000, 570],
  ['low', low, 10, 1600, 500],
  ['bank', bank, 10, 950, 590],
  ['crossing', [112.54, 1.7, -17.11, -0.02174, -1.69702, 55], 8, 950, 590],
  ['leaf', [135.35, 3.12, -14.22, -0.428, 0.647, 52], 10, 950, 590],
  ['plan', [136.4, 94, -9.6, -1.55, 0, 51], 11, 850, 680],
  ['wet', bank, 10, 950, 590, end, true],
  ['night', bank, 20, 950, 590],
  ['earlier', bank, 10, 950, 590, previous],
  ['split', bank, 10, 950, 590, end, false, 0.5],
]
if (selected)
  for (const item of selected)
    assert(
      views.some(([v]) => v === item),
      'Unknown view ' + item,
    )
const dir = 'renders/pond'
mkdirSync(dir, { recursive: true })
const { page, instance, errors } = await open(1000, 570)
page.on('console', (m) => {
  if (m.type() === 'warning') console.log('GL warning:', m.text())
})
try {
  await page.goto(new URL('smoke.html', target).href)
  await page.evaluate(async () => {
    const { create } = await import('/src/world.ts')
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const w = create(canvas),
      { cam, scene, renderer } = w
    cam.rotation.order = 'YXZ'
    const pond = scene.getObjectByName('ponds')
    const all = new Set()
    scene.traverse((o) => {
      const mat = o.material
      for (const t of [
        mat?.map,
        mat?.normalMap,
        mat?.bumpMap,
        ...Object.values(mat?.uniforms || {}).map((u) => u.value),
      ])
        if (t?.image?.decode) all.add(t.image)
    })
    await Promise.all([...all].map((i) => i.decode()))
    await new Promise((r) => setTimeout(r, 500))
    const mirror = pond.getObjectByProperty('isReflector', true)
    let renderCount = 0
    const onBeforeRender = mirror.onBeforeRender
    mirror.onBeforeRender = function (...args) {
      renderCount++
      onBeforeRender.apply(this, args)
    }
    const diagnostics = () => {
      let meshes = 0,
        tris = 0
      pond.traverseVisible((o) => {
        if (!o.geometry) return
        meshes++
        const g = o.geometry
        tris += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.count ?? 1)
      })
      return { visible: pond.visible, meshes, tris, renderCount }
    }
    window.frame = ([pose, hour, day, wet, split, previous]) => {
      renderCount = 0
      cam.position.fromArray(pose)
      cam.rotation.set(pose[3], pose[4], 0, 'YXZ')
      cam.fov = pose[5]
      cam.updateProjectionMatrix()
      w.resize()
      const gl = renderer.getContext()
      const preError = gl.getError()
      w.draw(day, hour, split, previous, false, false, false, false, 12, wet)
      let splitError = 0
      // Read uncompressed pixels before JPEG encoding, avoiding the seam.
      if (canvas.width === 950 && canvas.height === 590 && hour === 10 && !wet && pose[0] === 165) {
        const w = canvas.width,
          h = canvas.height
        const pixels = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        if (!split) {
          if (day === previous) window.pastPond = pixels
          else window.currentPond = pixels
        } else if (window.pastPond && window.currentPond) {
          let differences = 0
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x += 4) {
              if (Math.abs(x - w / 2) < 4) continue
              const expected = x < w / 2 ? window.pastPond : window.currentPond
              const k = 4 * (y * w + x)
              for (let c = 0; c < 3; c++) {
                splitError = Math.max(splitError, Math.abs(pixels[k + c] - expected[k + c]))
                if (Math.abs(window.pastPond[k + c] - window.currentPond[k + c]) > 24) differences++
              }
            }
          if (differences < 1000) throw Error('Date change did not affect the pond camera')
        }
      }
      const data = canvas.toDataURL('image/jpeg', 0.955).split(',')[1]
      return {
        data,
        stats: { ...diagnostics(), preError, splitError },
        error: renderer.getContext().getError(),
      }
    }
  })
  for (const [id, pose, hour, width, height, day = end, wet = false, split = 0] of views) {
    if (selected && !selected.includes(id)) continue
    await page.setViewportSize({ width, height })
    const { data, stats, error } = await page.evaluate(
      (args) => window.frame(args),
      [pose, hour, day, wet, split, previous],
    )
    if (pass === 'before' && error === 1282) console.log('baseline GL feedback', error)
    else assert.equal(error, 0)
    assert.equal(stats.preError, 0)
    assert.ok(stats.splitError <= 1, 'Temporal split deviated by ' + stats.splitError)
    assert.equal(stats.visible, !split && day === end)
    assert.equal(stats.renderCount, day === end && id !== 'plan' ? (pass === 'before' ? 2 : 1) : 0)
    const name = dir + '/' + id + '-' + pass + '.jpg'
    const bytes = Buffer.from(data, 'base64')
    assert.ok(bytes.length > 10000)
    writeFileSync(name, bytes)
    console.log(name, stats)
    assert.deepEqual(errors, [])
  }
} finally {
  await instance.close()
}
