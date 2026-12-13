import { open } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
const body = fs.readFileSync('release/Isha-through-time.html')
const requests = []
const server = http.createServer((req, res) => {
  requests.push(req.url)
  res.writeHead(req.url.startsWith('/Isha-through-time.html') ? 200 : 404, {
    'Content-Type': 'text/html; charset=utf-8',
  })
  res.end(body)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const { page, instance, errors } = await open(1200, 750)
try {
  await page.goto('http://127.0.0.1:' + server.address().port + '/Isha-through-time.html?compare=.5')
  await page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 90000 })
  await page.evaluate(() => document.fonts.ready)
  await page.context().setOffline(true)
  await page.screenshot({ path: 'renders/portable.png' })
  await page.click('#compare')
  await page.click('#map')
  await page.click('#places [data-go="6"]')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('v') === '6')
  await page.click('#history')
  await page.click('[data-date="1995-01-01"]')
  await page.waitForFunction(() => new URL(location.href).searchParams.get('date') === '1995-01-01')
  assert.deepEqual(errors, [])
  assert.equal(requests.length, 1)
  console.log('Single document served in one request, offline controls passed.', body.length, 'bytes')
} finally {
  await instance.close()
  server.close()
}
