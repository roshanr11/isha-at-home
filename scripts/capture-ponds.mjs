/** Repeat the same four production-app cameras without controls. */
import { open } from './browser.mjs'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const pass = process.argv[2] ?? 'review'
assert.ok(/^[a-z0-9-]+$/.test(pass))
const server = await createServer({ cacheDir: '.cache/ponds-vite', server: { port: 5192, hmr: false } })
await server.listen()
const { instance, page, errors } = await open(850, 530)
try {
  for (const [id, pose, hour, width, height] of [
    ['crossing', '112.5,1.7,-18.5,-0.021553192616857408,-1.7004988639508087,55', 8, 850, 530],
    ['court', '158,10,-12,-0.133,1.446,49', 10, 1000, 570],
    ['bank', '165,1.7,8,-0.025,0.901,42', 10, 850, 530],
    ['plan', '136.4,94,-9.6,-1.55,0,51', 11, 850, 680],
  ]) {
    if (process.argv[3] && !process.argv[3].split(',').includes(id)) continue
    await page.setViewportSize({ width, height })
    await page.goto(server.resolvedUrls.local[0] + '?v=10&cam=' + pose + '&mode=fly&hour=' + hour)
    await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 110000 })
    const png = await page.locator('canvas#world').evaluate((el) => el.toDataURL().split(',')[1])
    assert(png.length > 100000)
    const path = 'renders/context/2026-12-14-ponds-' + id + '-' + pass + '.png'
    writeFileSync(path, Buffer.from(png, 'base64'))
    console.log(path, await page.evaluate(() => window.stats.triangles))
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
