/** Integrated tank cameras. Each shot uses the exterior world and daylight model. */
import { open } from './browser.mjs'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = process.env.TANK_APP || 'http://127.0.0.1:5341/'
const tag = process.argv[2] || 'review'
const selected = process.argv[3]?.split(',')
assert.match(tag, /^[a-z0-9-]+$/)
const dir = 'renders/tanks'
mkdirSync(dir, { recursive: true })
const versions = JSON.parse(readFileSync('data/versions.json', 'utf8'))
const end = versions.at(-1).from
const views = [
  ['chandra', 'chandrakund', [-2.11018, -6.05718, -2.4446, -0.208388, 0.398597, 47.638], 10, 1000, 600],
  ['surya', 'suryakund', [14.2523, 4.80715, 0.59777, -0.621232, 1.77, 44.133], 12.62, 1051, 699],
  ['wide', 'suryakund', [12.59734, -0.15, 14.99206, -0.145, 0.543, 55.15], 10, 735, 441],
]
const { page, instance, errors } = await open(1000, 600)
try {
  await page.goto(new URL('smoke.html', root).href)
  await page.evaluate(async () => {
    const { create } = await import('/src/world.ts')
    const { site, at } = await import('/src/views.ts')
    const { toYaw } = await import('/src/geo.ts')
    const canvas = document.createElement('canvas')
    document.body.appendChild(canvas)
    const { scene, renderer, cam, draw, resize } = create(canvas)
    await new Promise((r) => setTimeout(r, 620))
    window.shot = ([name, view, hour, day, month]) => {
      cam.position.copy(at(name, ...view.slice(0, 3)))
      cam.rotation.set(view[3], view[4] + toYaw(site(name).bearing), 0, 'YXZ')
      cam.fov = view[5]
      cam.updateProjectionMatrix()
      resize()
      draw(day, hour, 0, '1995-01-01', false, false, false, false, month, false)
      if (!scene.getObjectByName(name)?.visible) throw Error(name + ' invisible on ' + day)
      return {
        world: [...cam.position.toArray(), cam.rotation.x, cam.rotation.y, cam.fov],
        error: renderer.getContext().getError(),
        data: canvas.toDataURL('image/jpeg', 0.972).split(',')[1],
      }
    }
  })
  for (const [id, site, pose, hour, width, height] of views) {
    if (selected && !selected.includes(id)) continue
    await page.setViewportSize({ width, height })
    const day = id === 'wide' ? end : versions.find((e) => e.id === site).from
    const month = id === 'chandra' ? 9 : 4
    const { data, world, error } = await page.evaluate(
      (args) => window.shot(args),
      [site, pose, hour, day, month],
    )
    assert.equal(error, 0)
    assert.deepEqual(errors, [])
    const image = Buffer.from(data, 'base64')
    assert.ok(image.length > 12000)
    writeFileSync(dir + '/' + id + '-' + tag + '.jpg', image)
    console.log(id, day, hour, month, world.map((x) => Number(x.toFixed(6))).join(','), image.length)
  }
} finally {
  await instance.close()
}
