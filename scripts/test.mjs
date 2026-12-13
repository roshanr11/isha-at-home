import { open } from './browser.mjs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('.cache', { recursive: true })
const entries = (n) => JSON.parse(fs.readFileSync('data/' + n + '.json'))
const evidence = fs
  .readdirSync('data')
  .filter((n) => n.endsWith('sources.json'))
  .flatMap((n) => entries(n.slice(0, -5)))
const events = entries('timeline'),
  versions = entries('versions')
const ids = new Set(evidence.map((s) => s.id))
assert.equal(ids.size, evidence.length)
for (const r of [...events, ...versions, ...entries('landmarks'), ...entries('routes')])
  for (const id of r.sources) assert(ids.has(id), r.id + ' missing ' + id)
const server = await preview({ preview: { port: 4281, host: '127.0.0.1' } })
const root = server.resolvedUrls.local[0]
const { instance, page, errors } = await open(900, 540)
page.setDefaultTimeout(90000)
const loaded = []
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
  loaded.push(r.url())
})
const url = (key) => new URL(page.url()).searchParams.get(key)
const wait = () =>
  page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 90000 })
const waitDate = (d) =>
  page.waitForFunction((d) => new URL(location.href).searchParams.get('date') === d, d, { timeout: 90000 })
async function setDate(d) {
  await page.evaluate((d) => {
    const input = document.querySelector('#timeline')
    input.value = String((Date.parse(d) - Date.UTC(1993, 0, 1)) / 86400000)
    input.dispatchEvent(new Event('input'))
  }, d)
  await waitDate(d)
}
const hash = () =>
  page.evaluate(async () => {
    const s = document.querySelector('canvas').toDataURL()
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
    return [...new Uint8Array(buf)].join('.')
  })
const close = () => page.locator('#close').click()
try {
  const end = versions.at(-1).from
  await page.goto(root)
  await wait()
  console.log(
    'First draw',
    await page.evaluate(() => ({
      ms: Math.round(performance.now()),
      bytes: performance.getEntriesByType('resource').reduce((s, x) => s + x.transferSize, 0),
      ...window.stats,
    })),
  )
  assert(loaded.some((u) => u.endsWith('plaster.webp')))
  const camera = url('cam'),
    original = await hash()
  const dates = events.map((e) => (e.date + '-01-01').slice(0, 10)).concat(end)
  const durations = []
  for (const d of [...dates].reverse().concat(dates)) {
    const t = performance.now()
    await setDate(d)
    const layers = await page.evaluate(() => window.stats.active)
    const states = await page.evaluate(() => [window.stats.dedication, window.stats.gallery, window.stats.paths])
    assert.deepEqual(states, [d >= '1999-11-23' && d < '2009-09-04', d >= '2013-09-04', d === end], d)
    assert.equal(layers.includes('nandi'), d >= '2012-08-02', d)
    const {pillar,rail,forecourt,context,shrine,basin,offerings} = await page.evaluate(() => window.stats)
    assert.equal(basin,d>='2009-09-04',d)
    assert.equal(offerings,d===end,d)
    assert.equal(pillar, d>='2011-06-29',d)
    assert.equal(rail, d>='2012-08-02' && d<end,d)
    assert.equal(forecourt,d===end,d)
    assert.equal(shrine,d>='2024-01-05',d)
    assert.equal(context.includes('chandrakund'),d>='2009-09-06',d)
    assert.equal(context.includes('suryakund'),d>='2013-04-02',d)
    assert.equal(context.includes('spanda'),d>='2018-03-01',d)
    assert.equal(layers.includes('present-planting'), d === end, d)
    assert.equal(layers.includes('devi'), d >= '2010-01-30', d)
    assert.equal(layers.includes('adiyogi'), d >= '2017-02-24', d)
    assert.equal(layers.includes('dhyanalinga'), d >= '1999-06-24', d)
    assert.equal(layers.includes('Carving study'), d >= '1996-01-01' && d < '1999-06-24', d)
    assert.equal(url('cam'), camera)
    durations.push(performance.now() - t)
  }
  assert.equal(await hash(), original, 'Return to original frame')
  console.log(
    'Timeline',
    durations.length,
    'commits. Median ms',
    Math.round(durations.sort((a, b) => a - b)[durations.length >> 1]),
  )
  await page.click('#compare')
  await page.waitForSelector('#drag')
  await page.focus('#drag')
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('compare') === '0.55')
  assert.notEqual(await hash(), original)
  assert.equal(url('cam'), camera)
  await page.click('#compare')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('compare') === '0')
  await page.click('#place')
  assert.match(await page.innerText('#content'), /Geometry/)
  assert((await page.locator('#content details').count()) > 0)
  await close()
  await page.click('#history')
  await page.click('button[data-date="1999-06-24"]')
  assert.match(await page.innerText('#content'), /23 June/)
  await close()
  await page.click('#next')
  await waitDate('1999-11-23')
  await page.click('#back')
  await waitDate('1999-06-24')
  await page.click('#play')
  await page.waitForFunction(() => document.querySelector('#play').ariaLabel === 'Pause timeline')
  await page.click('#play')
  await setDate(end)
  await page.click('#sun')
  await page.click('[data-hour="9"]')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('hour') === '9')
  const before = url('cam')
  await page.keyboard.press('w')
  await page.waitForFunction((prev) => new URL(location.href).searchParams.get('cam') !== prev, before)
  await page.click('#map')
  await page.fill('#find', 'bhairavi')
  await page.click('#places [data-go="4"]')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('v') === '4')
  await page.click('#settings')
  await page.click('#save')
  assert(await page.locator('#load').isVisible())
  await close()
  const link = page.url(),
    deviHash = await hash()
  await page.screenshot({ path: '.cache/url-before.png' })
  await page.reload()
  await wait()
  assert.equal(page.url(), link)
  await page.screenshot({ path: '.cache/url-after.png' })
  assert.equal(await hash(), deviHash, 'Reload must restore scene')
  await page.click('#settings')
  await page.click('#fest')
  await page.click('[data-date="2017-02-24"]')
  await close()
  assert(await page.locator('#festival').isVisible())
  await waitDate('2017-02-24')
  assert.equal(await page.evaluate(() => window.stats.garland), true)
  await page.click('#back')
  await waitDate('2017-02-17')
  assert(await page.locator('#festival').isHidden())
  assert.equal(await page.evaluate(() => window.stats.garland), false)
  await page.keyboard.press('h')
  assert(await page.locator('#bottom').isHidden())
  await page.keyboard.press('h')
  assert(await page.locator('#bottom').isVisible())
  assert.deepEqual(errors, [])
  console.log(
    'Passed evidence links, timeline, exact frame return, comparison, movement, history, shared URL, bookmark, festival, quiet mode',
    ids.size,
    'source records',
  )
} finally {
  await instance.close()
  await server.close()
}
