import { open } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [name = 'view', query = '', width = 1000, height = 600] = process.argv.slice(2)
const { page, instance, errors } = await open(+width, +height)
try {
  await page.goto((process.env.SITE || 'http://localhost:5173/') + '?' + query)
  await page.waitForSelector('body[data-ready=true]', { state: 'attached', timeout: 60000 })
  if (!query.includes('showUI')) await page.addStyleTag({ content: 'main{display:none!important}' })
  await page.screenshot({ path: 'renders/' + name + '.png', timeout: 60000 })
  console.log(
    await page.evaluate(() => [
      performance.now(),
      performance.getEntriesByType('resource').reduce((n, x) => n + x.transferSize, 0),
      window.stats,
    ]),
  )
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
}
