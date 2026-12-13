// Independent check inside the plant batches. Testing group visibility alone
// cannot catch plantations accidentally merged into the persistent margin.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { open } from './browser.mjs'

const server = await createServer({
  cacheDir: '.cache/vite-vegetation',
  server: { host: '127.0.0.1', port: 5193, hmr: false },
})
await server.listen()
const { page, instance, errors } = await open(480, 300)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const stats = await page.evaluate(async () => {
    const { woodland } = await import('/src/grove.ts')
    const { planting } = await import('/src/planting.ts')
    const { field } = await import('/src/grounds.ts')
    const { texture } = await import('/src/forms.ts')
    const { mapSVG } = await import('/src/panels.ts')
    const { iso, events, end } = await import('/src/years.ts')
    const { remote, canopy } = woodland()
    function inspect(group) {
      const [crown, contact, projection] = group.children
      const uv = crown.geometry.attributes.uv
      // Atlas columns 0..3. The last tile of each of the bottom two
      // rows contains the palm silhouette and the corresponding top view.
      let palms = 0
      const tile = (i) => Math.floor(uv.getX(i) * 4) + 4 * (2 - Math.floor(uv.getY(i) * 3))
      for (let i = 0; i < uv.count; i += 12) {
        const palm = tile(i) === 7
        if ((tile(i + 4) === 7) !== palm || (tile(i + 8) === 11) !== palm)
          throw new Error('Inconsistent crown projections')
        if (palm) palms++
      }
      if (uv.count / 12 !== contact.count || crown.geometry !== projection.geometry)
        throw new Error('Mismatched canopy and shadows')
      return { name: group.name, stems: contact.count, palms }
    }
    let earlyFronds = 0
    field().traverse((obj) => {
      if (obj.material?.map === texture('coconut')) earlyFronds += obj.count
    })
    const routes = (await import('/data/routes.json')).default
    const dates = new Set(events.map((e) => iso(e.date)))
    dates.add(new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10))
    for (const day of dates) {
      const map = mapSVG(day, 0, 0, 0, true)
      const lines = (map.match(/<polyline /g) ?? []).length
      if (lines !== (day === end ? routes.length : 0))
        throw new Error('Map route count on ' + day + ': ' + lines)
    }
    const sites = planting()
    return {
      natural: inspect(remote),
      present: inspect(canopy),
      earlyFronds,
      dates: dates.size,
      sites: sites.length,
      sitePalms: sites.filter((p) => p[3]).length,
    }
  })
  assert.equal(stats.natural.name, 'woodland-margin')
  assert(stats.natural.stems > 0)
  assert.equal(stats.natural.palms, 0)
  assert.equal(stats.earlyFronds, 0)
  assert.equal(stats.present.name, 'present-planting')
  const blocks = stats.present.stems - stats.sites
  assert(blocks > 0)
  assert.equal(stats.present.palms - stats.sitePalms, blocks)
  assert.deepEqual(errors, [])
  console.log({ ...stats, blocks })
} finally {
  await instance.close()
  await server.close()
}
