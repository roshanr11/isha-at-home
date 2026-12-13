import { preview } from 'vite'
import { open } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server = await preview({ preview: { host: '127.0.0.1', port: 4291 } })
const { instance, page, errors } = await open(900, 540)
const root = server.resolvedUrls.local[0]
const click = (selector) => page.locator(selector).click()
const query = (key) => new URL(page.url()).searchParams.get(key)
const until = (key, value) =>
  page.waitForFunction(
    ([key, value]) => new URL(location.href).searchParams.get(key) === value,
    [key, value],
  )
const close = () => click('#close')
const ready = () =>
  page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 90000 })
page.setDefaultTimeout(70000)
try {
  await page.goto(root + '?compare=.5')
  await ready()
  const initial = query('cam')
  // The right half is present. Its near pillar must remain inspectable even
  // though the last scissored draw was the early landscape.
  await page.mouse.click(707, 226)
  await page.locator('#drawer').waitFor({ state: 'visible' })
  const day=JSON.parse(fs.readFileSync('data/versions.json','utf8')).at(-1).from
  const label=new Date(day).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  assert((await page.innerText('#content')).includes(label))
  assert.deepEqual(
    await page.locator('[data-match]').evaluateAll((buttons) => buttons.map((b) => b.dataset.match)),
    ['0','2','19','20','21','23','24','29','30'],
  )
  await click('[data-match="2"]')
  await until('v', '2')
  assert.equal(query('compare'), '0')
  assert.notEqual(query('cam'), initial)
  await click('#home')
  await until('v', '0')
  assert.equal(await page.evaluate(() => document.elementFromPoint(459, 384).id), 'world')
  await page.mouse.click(459, 384)
  await page.waitForFunction((prev) => new URL(location.href).searchParams.get('cam') !== prev, initial)
  assert(await page.locator('#drawer').isHidden())
  await click('#sun')
  await page.selectOption('#season', '6')
  await click('#rain')
  await until('rain', '1')
  assert.equal(query('month'), '6')
  await close()
  fs.mkdirSync('.cache', { recursive: true })
  await page.screenshot({ path: '.cache/shower.png' })
  await click('#sun')
  await click('#rain')
  await click('[data-panel="daily"]')
  assert.equal(await page.locator('[data-moment]').count(), 10)
  assert.match(await page.innerText('[data-moment="2"]'), /07:40/)
  await click('[data-moment="2"]')
  await until('v', '4')
  assert.equal(query('month'), '9')
  assert.equal(Math.round(Number(query('hour')) * 60), 460)
  await click('#sound')
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true')
  await click('#sound')
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false')
  await click('#settings')
  await click('[data-mode="orbit"]')
  await until('mode', 'orbit')
  await click('#settings')
  await click('[data-mode="fly"]')
  await until('mode', 'fly')
  await click('#settings')
  await click('#highlight')
  await close()
  await until('changes', '1')
  assert.deepEqual(errors, [])
  console.log(
    'Date-specific picking, photo poses, travel, seasons, shower, daily stops, sound, orbit, flight and change overlay passed.',
  )
} finally {
  await instance.close()
  await server.close()
}
