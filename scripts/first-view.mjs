// Make a tiny preview of the real start camera while the browser decodes
// materials and compiles WebGL. Rerun after changing its pose or geometry.
import { preview } from 'vite'
import { open } from './browser.mjs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4292 } })
const { instance, page, errors } = await open(900, 540)
try {
  await page.goto(server.resolvedUrls.local[0] + '?v=0')
  await page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 90000 })
  await page.addStyleTag({ content: 'main{display:none!important}' })
  await page.screenshot({ path: 'public/arrival.jpg', quality: 83 })
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
