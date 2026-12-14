/** Run node scripts/before-after.mjs first. Pass --screenshots for layout captures. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { browser } from './browser.mjs'

const doc = new URL('../release/Compare.html', import.meta.url)
const html = readFileSync(doc, 'utf8')
const ids = ['approach', 'lateral', 'threshold', 'chamber', 'opening', 'devi', 'south', 'adiyogi']
const files = [
  'registration/rake-aisle',
  'registration/ashlar-aisle',
  'registration/rake-lateral',
  'registration/taper-lateral',
  'registration/rake-through',
  'registration/ashlar-through',
  'registration/ashlar-wide',
  'realism/wide-before',
  'realism/opening-after',
  'realism/opening-before',
  'devi-detail/front-after.jpg',
  'devi-detail/front-before.jpg',
  'registration/south-first',
  'registration/south-before',
  'adiyogi/2026-12-14/registration/live-after',
  'adiyogi/2026-12-14/registration/live-before',
]
// Each pair puts the revised image underneath the clipped previous image.
const images = [...html.matchAll(/src="data:image\/(?:png|jpeg);base64,([^"]+)"/g)]
assert.equal(images.length, files.length)
for (const [i, file] of files.entries()) {
  const original = readFileSync(new URL('../renders/' + file + (file.endsWith('.jpg') ? '' : '.png'), import.meta.url))
  assert.ok(original.equals(Buffer.from(images[i][1], 'base64')), 'Stale or altered capture ' + file)
}

async function exercise(page, frame, touch) {
  const slider = frame.getByRole('slider')
  const value = async () => Number(await slider.inputValue())
  assert.equal(await value(), 42)
  for (const [key, target] of [
    ['End', 100],
    ['Home', 0],
    ['ArrowRight', 1],
    ['ArrowLeft', 0],
  ]) {
    await slider.press(key)
    assert.equal(await value(), target)
  }
  await slider.scrollIntoViewIfNeeded()
  const box = await slider.boundingBox()
  const x = (t) => box.x + box.width * t
  const y = box.y + box.height / 2
  if (touch) {
    await page.touchscreen.tap(x(0.35), y)
    assert.ok(Math.abs((await value()) - 35) < 2)
    const dispatch = (type, t) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: t === undefined ? [] : [{ x: x(t), y }],
      })
    await dispatch('touchStart', 0.35)
    for (const t of [0.4, 0.55, 0.7]) await dispatch('touchMove', t)
    await dispatch('touchEnd')
  } else {
    await page.mouse.move(x(0.35), y)
    await page.mouse.down()
    await page.mouse.move(x(0.7), y, { steps: 4 })
    await page.mouse.up()
  }
  const dragged = await value()
  assert.ok(Math.abs(dragged - 70) < 2, 'Expected 70% coverage, got ' + dragged)
  assert.equal(await frame.evaluate((el) => el.style.getPropertyValue('--split')), dragged + '%')
  assert.equal(
    await slider.getAttribute('aria-valuetext'),
    dragged + '% previous, ' + (100 - dragged) + '% revised',
  )
  const revised = frame.getByRole('button', { name: /Show revised/ })
  await frame.getByRole('button', { name: /Show previous/ }).click()
  assert.equal(await value(), 100)
  assert.ok(await frame.locator('.divider').isHidden())
  await revised.click()
  assert.equal(await value(), 0)
  assert.equal(await revised.getAttribute('aria-pressed'), 'true')
  await revised.click()
  assert.equal(await value(), dragged)
  assert.ok(await frame.locator('.divider').isVisible())
}

const instance = await browser()
try {
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    const mobile = width < 900
    const page = await instance.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (r) => errors.push(r.url().slice(0, 120)))
    await page.context().setOffline(true)
    // Managed Chromium can block file URLs. Load the exact document bytes
    // offline and fail on any request for an external asset.
    await page.setContent(html)
    await page.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await page.getByRole('slider').count(), ids.length)
    assert.deepEqual(await page.locator('figure').evaluateAll((els) => els.map((el) => el.id)), ids)
    const layout = await page.evaluate(() => {
      const problems = []
      for (const figure of document.querySelectorAll('figure')) {
        const [old, title, fresh] = [...figure.querySelector('figcaption').children].map((el) =>
          el.getBoundingClientRect(),
        )
        if (old.right > title.left || fresh.left < title.right)
          problems.push(figure.id + ' controls overlap')
        for (const img of figure.querySelectorAll('img')) {
          const b = img.getBoundingClientRect()
          if (b.width < 100 || Math.abs(b.width / b.height - img.naturalWidth / img.naturalHeight) > 0.001)
            problems.push(figure.id + ' aspect ratio')
        }
      }
      return problems
    })
    assert.deepEqual(layout, [], width + ' px')
    if (process.argv.includes('--screenshots'))
      await page.screenshot({ path: '.cache/comparison-' + width + '.png', fullPage: true })
    const touch = mobile ? await page.context().newCDPSession(page) : null
    for (const id of ids) await exercise(page, page.locator('#' + id), touch)
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Passed offline comparison at', width, '×', height)
  }
} finally {
  await instance.close()
}
