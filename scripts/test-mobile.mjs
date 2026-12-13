/** Serve dist first, then run node scripts/test-mobile.mjs. The test emulates
 * CSS pixels and native touch events on Chromium with software WebGL. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { open } from './browser.mjs'

const root = process.env.SITE || 'http://localhost:4173/'
const dir = '.cache/mobile'
fs.mkdirSync(dir, { recursive: true })
const { instance, page, errors } = await open(390, 844)
page.setDefaultTimeout(60000)
const session = await page.context().newCDPSession(page)
const diagnosis = []
const missed = []
page.on('response', (r) => {
  if (r.status() >= 400) missed.push([r.url(), r.status()])
})
const query = async (key) => page.evaluate((k) => new URL(location.href).searchParams.get(k), key)
const until = async (key, wanted) =>
  page.waitForFunction(([k, v]) => new URL(location.href).searchParams.get(k) === v, [key, wanted])
async function screen(name) {
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
}
async function mobile(width, height) {
  await page.setViewportSize({ width, height })
  await session.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    mobile: true,
    deviceScaleFactor: 1,
  })
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
}
async function ready(url) {
  await page.goto(url)
  await page.locator('body[data-ready="true"]').waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  const [reduce, motion, touch] = await page.evaluate(() => [
    matchMedia('(prefers-reduced-motion:reduce)').matches,
    document.getAnimations().filter((a) => a.playState === 'running').length,
    navigator.maxTouchPoints,
  ])
  assert.ok(reduce && motion === 0 && touch > 0, 'Reduced motion and touch emulation must be active')
}
async function touch(type, x = 0, y = 0) {
  const touchPoints = type === 'touchEnd' ? [] : [{ x, y, force: 0.6 }]
  await session.send('Input.dispatchTouchEvent', { type, touchPoints })
}
async function tap(selector) {
  const el = page.locator(selector)
  await el.waitFor({ state: 'visible' })
  await el.scrollIntoViewIfNeeded()
  const box = await el.boundingBox()
  assert.ok(box, selector + ' has a box')
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  const hit = await el.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y])
  assert.ok(hit, selector + ' is obscured at its center')
  await touch('touchStart', x, y)
  await touch('touchEnd')
}
async function drag(x, y, delta) {
  await touch('touchStart', x, y)
  await touch('touchMove', x + delta * 0.35, y)
  await touch('touchMove', x + delta, y)
  await touch('touchEnd')
}
async function layout(name) {
  assert.deepEqual(
    await page.evaluate(() => ({ width: innerWidth, height: innerHeight })),
    page.viewportSize(),
    name + ' CSS dimensions',
  )
  const issues = await page.evaluate(() => {
    const nodes = document.querySelectorAll(
      document.getElementById('drawer').hidden
        ? 'header button,#tools button,#bottom button,#timeline,#drag,#pair button'
        : '#close,#content button,#content input,#content select',
    )
    const issues = []
    for (const el of nodes) {
      const b = el.getBoundingClientRect()
      if (!b.width || !b.height) continue
      const id = el.id || el.textContent.trim().slice(0, 35)
      if (b.left < -0.5 || b.right > innerWidth + 0.5) issues.push('x:' + id)
      if (!el.closest('#drawer') && (b.top < -0.5 || b.bottom > innerHeight + 0.5)) issues.push('y:' + id)
      if (b.top < 0 || b.bottom > innerHeight || el.disabled) continue
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
      if (!el.contains(hit))
        issues.push('hidden:' + id + ' by ' + (hit?.closest('button')?.id || hit?.nodeName))
    }
    if (document.documentElement.scrollWidth > innerWidth) issues.push('document overflow')
    const d = document.getElementById('drawer')
    if (!d.hidden && d.scrollWidth > d.clientWidth + 1) issues.push('drawer overflow')
    return issues
  })
  if (issues.length) diagnosis.push([name, ...issues])
}
try {
  await mobile(390, 844)
  await ready(root)
  const start = page.url()
  const initial = await query('cam')
  const date = await query('date')
  assert.ok(initial && date)
  assert.equal(await query('map'), null)
  await screen('01-portrait')
  await layout('portrait')
  await drag(127, 355, 61)
  await page.waitForFunction((c) => new URL(location.href).searchParams.get('cam') !== c, initial)
  const moved = await query('cam')
  assert.deepEqual(moved.split(',').slice(0, 3), initial.split(',').slice(0, 3))
  await tap('#center')
  await until('cam', initial)

  await tap('#map')
  await layout('search')
  await page.locator('#find').fill('Bhairavi')
  assert.equal(await page.locator('#places button:visible').count(), 1)
  await screen('02-search')
  await tap('#places button:visible')
  await until('v', '4')
  assert.match(await page.locator('#place').innerText(), /Linga Bhairavi/)
  const pose = await query('cam')
  await tap('#year')
  await layout('date')
  await page.locator('#exact').fill('2010-01-29')
  await until('date', '2010-01-29')
  await tap('#close')
  assert.equal(await query('cam'), pose)
  assert.ok(!(await page.evaluate(() => window.stats.active)).includes('devi'))
  await tap('#next')
  await until('date', '2010-01-30')
  assert.ok((await page.evaluate(() => window.stats.active)).includes('devi'))
  assert.equal(await query('cam'), pose)
  await tap('#compare')
  await until('compare', '0.5')
  await layout('compare')
  const handle = await page.locator('#drag').boundingBox()
  await drag(handle.x + handle.width / 2, handle.y + handle.height / 2, 60)
  await page.waitForFunction(() => +new URL(location.href).searchParams.get('compare') > 0.59)
  assert.equal(await query('cam'), pose)
  await screen('03-wipe')

  const link = page.url()
  await mobile(740, 390)
  await ready(link)
  assert.equal(await query('date'), '2010-01-30')
  assert.equal(await query('cam'), pose)
  assert.equal(await query('compare'), new URL(link).searchParams.get('compare'))
  await screen('04-landscape-link')
  await layout('landscape-link')
  await tap('#compare')
  await until('compare', '0')
  await tap('#home')
  await until('v', '0')
  await until('date', date)
  await layout('landscape')
  await screen('05-landscape')
  await tap('#history')
  await page.locator('#content h2').waitFor()
  await layout('history')
  await screen('06-history')
  await tap('#close')
  const track = await page.locator('#timeline').boundingBox()
  await drag(track.x + track.width - 8, track.y + track.height / 2, -0.5 * track.width)
  await page.waitForFunction((d) => new URL(location.href).searchParams.get('date') < d, date)
  assert.equal((await query('date')).slice(0, 4), (await page.locator('#year').innerText()).trim())
  await screen('07-timeline')

  // Exercise the actual context-unavailable branch, without forcing the query flag.
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : context.call(this, kind, ...args)
    }
  })
  await mobile(390, 844)
  await ready(start)
  await until('map', '1')
  await layout('fallback')
  await screen('08-fallback')
  assert.equal(await page.locator('#fallback svg').count(), 1)
  assert.equal(await page.locator('#compare').isVisible(), false)
  const now = await page.locator('#fallback svg text').allTextContents()
  assert.ok(now.includes('Linga Bhairavi'))
  await tap('[data-jump="1993-01-01"]')
  await until('date', '1993-01-01')
  assert.ok(!(await page.locator('#fallback svg text').allTextContents()).includes('Linga Bhairavi'))
  await screen('09-fallback-early')
  await tap('#map')
  await page.locator('#find').fill('Adiyogi')
  await tap('[data-name="adiyogi"]')
  await until('v', '6')
  await tap('#home')
  await until('date', date)
  assert.ok((await page.locator('#fallback svg text').allTextContents()).includes('Linga Bhairavi'))
  await mobile(740, 390)
  await page.waitForFunction(() => window.innerWidth === 740)
  await layout('landscape-fallback')
  await screen('10-landscape-map')
  console.log('Mobile layout findings', diagnosis)
  assert.deepEqual(missed, [])
  assert.deepEqual(errors, [])
  assert.deepEqual(diagnosis, [])
  console.log(
    'Passed portrait and landscape layout, touch rotation, timeline, swipe comparison, date boundary, shared pose, search, reduced motion and WebGL fallback.',
  )
} finally {
  await instance.close()
}
