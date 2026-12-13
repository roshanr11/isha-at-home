// Astronomical regression, without GL or network access. Reference values
// and assumptions are documented in research/landscape-twilight.md.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Vector3 } from 'three'

const vite = await createServer({
  cacheDir: '.cache/vite-solar',
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const { solarDirection, valleySun } = await vite.ssrLoadModule('/src/solar.ts')
  // NREL SPA via pvlib, geometric (unrefracted) elevation, azimuth clockwise from north.
  const samples = [
    ['1995-01-01', 9, 29.131119, 124.372684],
    ['2017-02-24', 12.5, 69.599934, 175.579787],
    ['2024-01-05', 18.45, -3.923616, 247.691043],
    ['2024-02-29', 17.5, 14.396671, 259.034645],
    ['2024-03-20', 8.5, 29.276975, 96.24592],
    ['2024-06-21', 5.75, -4.601261, 65.033695],
    ['2024-09-22', 18.45, -2.807928, 270.541093],
    ['2026-12-21', 6.5, -2.293125, 113.433409],
  ]
  const deg = 180 / Math.PI
  let maxError = 0
  for (const [date, hour, elevation, azimuth] of samples) {
    const d = solarDirection(hour, 1, date)
    assert(Math.abs(d.length() - 1) < 1e-8)
    assert.deepEqual(d, solarDirection(hour, 8, date))
    const expected = new Vector3().setFromSphericalCoords(1, (90 - elevation) / deg, (180 - azimuth) / deg)
    maxError = Math.max(maxError, d.angleTo(expected) * deg)
  }
  assert(maxError < 0.02, 'Solar angular error ' + maxError)
  assert.deepEqual(solarDirection(18.45, 1, '2024-02-31'), solarDirection(18.45, 1))
  assert(Math.abs(solarDirection(18.45, 1).y + 0.047457800642757925) < 1e-8)
  const observe = (h) => solarDirection(h, 1, '2024-01-05')
  function event(test) {
    let low = 16,
      high = 21
    for (let i = 0; i < 24; i++) {
      const t = (low + high) / 2
      if (test(observe(t))) low = t
      else high = t
    }
    return Math.round(high * 3600)
  }
  const site = new Vector3(585.9, 2.2, 645.5)
  const sunset = event((d) => Math.asin(d.y) * deg > -0.833)
  const civil = event((d) => Math.asin(d.y) * deg > -6)
  const nautical = event((d) => Math.asin(d.y) * deg > -12)
  const ridge = event((d) => valleySun(d, site) > 0.5)
  assert(Math.abs(sunset - (18 * 3600 + 13 * 60 + 21)) < 5)
  assert(Math.abs(civil - (18 * 3600 + 36 * 60 + 8)) < 5)
  assert(Math.abs(nautical - (19 * 3600 + 2 * 60 + 25)) < 5)
  assert(ridge > 17 * 3600 && ridge < 18 * 3600)
  assert.equal(valleySun(observe(18.45), site), 0)
  console.log({ maxError, secondsFromMidnightIST: { ridge, sunset, civil, nautical } })
} finally {
  await vite.close()
}
