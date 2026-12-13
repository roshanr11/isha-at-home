/** Check the historical UI without creating a WebGL context.
 * Use SITE=http://localhost:4173/ to test an existing production preview. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { open } from './browser.mjs'

const data = (file) => JSON.parse(readFileSync('data/' + file + '.json'))
const end = data('versions').at(-1).from
const routes = data('routes')
const ponds = Object.keys(data('osm-sample').ponds)
const landmarks = data('landmarks')
const daily = data('daily')
const server = process.env.SITE
  ? null
  : await createServer({
      cacheDir: '.cache/vite-chronology',
      server: { host: '127.0.0.1', port: 5198, hmr: false },
    })
await server?.listen()
const root = process.env.SITE || server.resolvedUrls.local[0]
const { page, instance, errors } = await open(390, 844)
const text = (s) => page.textContent(s)
const query = (k) => new URL(page.url()).searchParams.get(k)
const waitDate = (d) =>
  page.waitForFunction((d) => new URL(location.href).searchParams.get('date') === d, d)
const jump = async (d) => {
  const pose = query('cam')
  await page.locator('#timeline').evaluate((el, d) => {
    el.value = String((Date.parse(d) - Date.UTC(1993, 0, 1)) / 86400000)
    el.dispatchEvent(new Event('input'))
  }, d)
  await waitDate(d)
  assert.equal(query('cam'), pose, d + ' camera drift')
}
const labels = () => page.locator('#fallback svg text').allTextContents()
const close = () => page.click('#close')
try {
  await page.goto(root + '?map=1&date=1995&festival=1&compare=.5&past=1999-06-24')
  await page.waitForFunction(() => document.body.dataset.ready)
  assert.equal(query('date'), '1995-01-01')
  assert.equal(query('compare'), '0')
  assert.match(await text('#festival'), /Location unverified/)
  assert.match(await text('#place'), /foothills/)
  await page.click('#year')
  assert.equal(await page.locator('#past').count(), 0)
  await close()
  for (const [d, tag] of [
    ['1995-12-31', /Layout unknown/],
    ['1996-01-01', /Location unknown/],
    ['1999-06-23', /Location unknown/],
    ['1999-06-24', /Central form/],
    ['1999-11-22', /Central form/],
    ['1999-11-23', /Dome/],
    ['2010-01-29', /Dome/],
    ['2010-01-30', /Dome/],
    ['2011-06-29', /entrance pillar/],
    ['2012-08-01', /entrance pillar/],
    ['2012-08-02', /entrance pillar/],
    ['2013-04-02', /entrance pillar/],
    ['2013-09-03', /entrance pillar/],
    ['2013-09-04', /Axial approach/],
    ['2017-02-24', /Axial approach/],
    ['2018-02-28', /Axial approach/],
    ['2018-03-01', /Axial approach/],
    ['2026-12-13', /Axial approach/],
    [end, /Axial approach/],
    ['1995-01-01', /Layout unknown/],
  ]) {
    await jump(d)
    const shown = await labels()
    assert.match(await text('#tag'), tag, d)
    assert.equal(shown.includes('Dhyanalinga'), d >= '1999-06-24', d)
    assert.equal(shown.includes('Linga Bhairavi'), d >= '2010-01-30', d)
    assert.equal(shown.includes('Spanda Hall'), d >= '2018-03-01', d)
    assert.equal(shown.includes('Nandi'), d >= '2012-08-02', d)
    assert.equal(shown.includes('Chandrakund'), d >= '2013-09-04', d)
    assert.equal(shown.includes('Suryakund'), d >= '2013-09-04', d)
    assert.equal(shown.includes('Stone tank'), d >= '2009-09-06' && d<'2013-09-04', d)
    assert.equal(await page.locator('#fallback polyline').count(), d === end ? routes.length : 0, d)
    assert.equal(await page.locator('#fallback polygon:not([data-parcel])').count(), d === end ? ponds.length : 0, d)
    assert.equal(await page.locator('#fallback polygon[data-parcel]').count(), d === end ? Object.keys(data('plan').polygons).length : 0, d)
    if (d === '1999-11-23') {
      assert.equal(await text('#then'), '24 Jun 1999')
      assert.equal(await text('#now'), '23 Nov 1999')
    }
    if (d === '2017-02-24') {
      await page.click('#tag')
      assert.equal(await text('#content h2'), 'Dhyanalinga')
      assert.match(await text('#content aside'), /reliefs on the approach/i)
      assert.equal(await page.locator('#content [data-date="2018-03-01"]').count(), 1)
      await close()
    }
  }
  assert.deepEqual(await labels(), ['N'])
  await page.click('#map')
  assert.equal(await page.locator('#places button:visible').count(), 0)
  await page.fill('#find', 'Adiyogi')
  await page.click('[data-name="adiyogi"]')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('v') === '6')
  assert.doesNotMatch(await text('.caption'), /Adiyogi|gathering/)
  await page.click('#place')
  assert.equal(await text('#content h2'), 'Site only')
  assert.match(await text('#content h3'), /Present-day reference · Adiyogi/)
  await close()
  for (const d of ['2017-02-23', '2017-02-24', end, '1995-01-01']) {
    await jump(d)
    assert.equal((await labels()).includes('Adiyogi'), d >= '2017-02-24', d)
    assert.equal((await text('#place')) === 'Adiyogi', d >= '2017-02-24', d)
  }
  for (const [i, stop] of daily.entries()) {
    await page.click('#history')
    await page.click('[data-panel="daily"]')
    await page.click(`[data-moment="${i}"]`)
    await waitDate(end)
    assert.equal(query('month'), '9')
    assert.equal(Number(query('hour')), stop.hour)
    assert.equal(await text('#place'), landmarks.find((l) => l.id === stop.placeId).name)
    await jump('1995-01-01')
    assert.equal(await page.locator('#toast').isVisible(), false)
    assert.deepEqual(await labels(), ['N'])
    assert.match(await text('#place'), /foothills/)
  }
  await page.click('#home')
  await waitDate(end)
  await page.click('#place')
  await page.click('[data-match="19"]')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('v') === '19')
  assert.match(await text('#tag'), /Chamber lamps/)
  await jump('2014-07-08')
  assert.match(await text('#tag'), /Chamber lamps/)
  await jump('2014-07-07')
  assert.match(await text('#tag'), /Inside the dome/)
  await jump('1995-01-01')
  assert.doesNotMatch(await text('.caption'), /Chamber|dome|Dhyanalinga/)
  assert.deepEqual(errors, [])
  console.log(
    'Passed map chronology, same-camera transitions, landmark labels and',
    daily.length,
    'daily stops.',
  )
} finally {
  await instance.close()
  await server?.close()
}
