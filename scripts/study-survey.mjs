/** Fixed geographic controls using the running local author server. */
import { open } from './browser.mjs'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const target = process.env.SURVEY_APP || 'http://127.0.0.1:5341/'
const pass = process.argv[2] || 'review'
assert.match(pass, /^[a-z0-9-]+$/)
const selected = process.argv[3]?.split(',')
const end = JSON.parse(readFileSync('data/versions.json', 'utf8')).at(-1).from
const previous = new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10)
const views = [
  ['east', [350, 136, 380], [343, 0, 247], 55],
  ['lawn', [50, 245, -185], [48, 0, -283], 53],
  ['orchard', [433, 240, 5], [357, 0, -215], 52],
  ['road', [315, 5.5, 221], [389, 0, 279], 60],
  ['walk', [337.5, 1.65, 235.1], [370, 1.65, 259], 60],
  ['fork', [219.5, 1.65, 166.5], [260, 1.3, 197], 62],
  ['junction', [500, 200, 583], [455, 0, 337], 57],
  ['earlier', [350, 136, 380], [343, 0, 247], 55, previous],
]
if (selected)
  for (const id of selected)
    assert(
      views.some(([v]) => id === v),
      'Unknown camera ' + id,
    )
const dir = 'renders/survey'
mkdirSync(dir, { recursive: true })
const { page, instance, errors } = await open(900, 540)
try {
  await page.goto(new URL('smoke.html', target).href)
  await page.evaluate(async () => {
    const { create } = await import('/src/world.ts')
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const w = create(canvas),
      { cam, scene, renderer } = w
    cam.rotation.order = 'YXZ'
    const routes = scene.getObjectByName('present-paths')
    const grove = scene.getObjectByName('present-planting')
    const textures = new Set()
    scene.traverse((o) => {
      const mat = o.material
      for (const t of [
        mat?.map,
        mat?.normalMap,
        mat?.bumpMap,
        ...Object.values(mat?.uniforms || {}).map((u) => u.value),
      ])
        if (t?.image?.decode) textures.add(t.image)
    })
    await Promise.all([...textures].map((i) => i.decode()))
    await new Promise((r) => setTimeout(r, 500))
    window.frame = ([position, aim, fov, day]) => {
      cam.position.fromArray(position)
      cam.lookAt(...aim)
      cam.fov = fov
      cam.updateProjectionMatrix()
      w.resize()
      const gl = renderer.getContext()
      w.draw(day, 10, 0, '1995-01-01', false, false, false, false, 12, false)
      const data = canvas.toDataURL('image/jpeg', 0.93).split(',')[1]
      return { data, stats: { routes: routes.visible, canopy: grove.visible, error: gl.getError() } }
    }
  })
  for (const [id, position, aim, fov, day = end] of views) {
    if (selected && !selected.includes(id)) continue
    const { data, stats } = await page.evaluate((args) => window.frame(args), [position, aim, fov, day])
    assert.equal(stats.error, 0)
    assert.equal(stats.routes, day === end)
    assert.equal(stats.canopy, day === end)
    const file = dir + '/' + id + '-' + pass + '.jpg'
    const bytes = Buffer.from(data, 'base64')
    assert(bytes.length > 8000)
    writeFileSync(file, bytes)
    console.log(file, day, stats)
    assert.deepEqual(errors, [])
  }
} finally {
  await instance.close()
}
