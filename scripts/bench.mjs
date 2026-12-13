/**
 * Run npm run build && node scripts/bench.mjs at the checkout root.
 * Local Vite preview of dist, fresh Chromium context, nominal DPR 1.
 * Times include GL completion and a small readback. Six warmed drag frames
 * describe this one camera and machine only. Read .cache/bench.json for details.
 */
import { preview } from 'vite'
import { open } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

assert.ok(fs.existsSync('dist/index.html'), 'Run npm run build first')
const server = await preview({ preview: { host: '127.0.0.1', port: 4198, open: false } })
const { instance, page, errors } = await open(900, 540)
try {
  const session = await page.context().newCDPSession(page)
  page.on('response', (response) => {
    if (!response.ok()) errors.push(response.status() + ' ' + response.url())
  })
  page.on('requestfailed', (req) => errors.push(req.failure()?.errorText + ' ' + req.url()))
  await page.addInitScript(() => {
    function inspect() {
      const gl = document.getElementById('world').getContext('webgl2')
      if (!gl || gl.isContextLost()) throw Error('WebGL 2 unavailable')
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const pixels = new Uint8Array(64 * 48 * 4)
      gl.finish()
      gl.readPixels((w - 64) >> 1, (h - 48) >> 1, 64, 48, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      const time = performance.now()
      if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL error during frame measurement')
      let min = 765,
        max = 0,
        hash = 2166136261
      for (let i = 0; i < pixels.length; i += 4) {
        const value = pixels[i] + pixels[i + 1] + pixels[i + 2]
        min = Math.min(min, value)
        max = Math.max(max, value)
        hash = Math.imul(hash ^ value, 16777619)
      }
      if (max === min) throw Error('Center sample is blank')
      return { time, buffer: [w, h], sampleRange: [min, max], hash: hash >>> 0 }
    }
    window.probeGL = inspect
    // Observe app readiness in the same task as the first completed draw.
    const observer = new MutationObserver(() => {
      if (document.body?.dataset.ready !== 'true') return
      observer.disconnect()
      window.initial = { ...inspect(), stats: window.stats }
    })
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] })
  })
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForFunction(() => window.initial, undefined, { timeout: 120000 })
  const initial = await page.evaluate(async () => {
    await document.fonts.ready
    const entries = [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ].filter((e) => e.name.startsWith(location.origin + '/'))
    const resources = entries.map((e) => ({
      path: new URL(e.name).pathname,
      transferBytes: e.transferSize,
      encodedBodyBytes: e.encodedBodySize,
      decodedBodyBytes: e.decodedBodySize,
    }))
    const sum = (k) => resources.reduce((n, e) => n + e[k], 0)
    return {
      frame: window.initial,
      viewport: [innerWidth, innerHeight],
      dpr: devicePixelRatio,
      bytes: {
        resources,
        transfer: sum('transferBytes'),
        encodedBody: sum('encodedBodyBytes'),
        decodedBody: sum('decodedBodyBytes'),
      },
      view: location.search,
    }
  })
  const heapAfterLoad = await session.send('Runtime.getHeapUsage')
  const canvas = page.locator('#world')
  assert.ok(await canvas.isVisible())
  await page.mouse.move(450, 270)
  await page.mouse.down()
  const samples = await page.evaluate(async () => {
    const canvas = document.getElementById('world')
    const frames = []
    for (let i = 1; i <= 7; i++) {
      const previous = window.stats
      const start = performance.now()
      // The real mouse press captured the pointer. Dispatch each incremental
      // movement from inside Chromium to exclude Playwright round trips.
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 1,
          pointerType: 'mouse',
          buttons: 1,
          clientX: 450 + 8 * i,
          clientY: 270,
          bubbles: true,
        }),
      )
      // The production drag handler queues its paint before this callback.
      await new Promise((resolve) => requestAnimationFrame(resolve))
      if (previous === window.stats) throw Error('Pointer movement did not trigger a new render')
      const frame = window.probeGL()
      frames.push({ ...frame, ms: frame.time - start, stats: window.stats })
    }
    return frames
  })
  await page.mouse.up()
  const heapAfterDrag = await session.send('Runtime.getHeapUsage')
  assert.deepEqual(errors, [])
  assert.match(initial.frame.stats.gpu, /SwiftShader/i)
  assert.ok(initial.bytes.transfer > 0)
  assert.equal(new Set(samples.map((s) => s.hash)).size, samples.length, 'Unchanged camera output')
  const [warmup, ...drag] = samples
  const times = drag.map((s) => s.ms).sort((a, b) => a - b)
  const round = (n) => +n.toFixed(1)
  const summary = {
    chromium: instance.version(),
    renderer: initial.frame.stats.gpu,
    viewport: initial.viewport,
    dpr: initial.dpr,
    initialBuffer: initial.frame.buffer,
    movingBuffer: warmup.buffer,
    firstUsableMs: round(initial.frame.time),
    transferBytes: initial.bytes.transfer,
    encodedBodyBytes: initial.bytes.encodedBody,
    decodedBodyBytes: initial.bytes.decodedBody,
    sampleCount: drag.length,
    dragMs: drag.map((s) => round(s.ms)),
    medianMs: round((times[2] + times[3]) / 2),
    p95NearestRankMs: round(times[Math.ceil(0.95 * times.length) - 1]),
    initialUsedJsHeapBytes: heapAfterLoad.usedSize,
    dragUsedJsHeapBytes: heapAfterDrag.usedSize,
  }
  const report = {
    measuredAt: new Date().toISOString(),
    replay: 'npm run build && node scripts/bench.mjs',
    method: [
      'Fresh headless Chromium context, local Vite production preview, default camera and time.',
      'First usable frame from navigation start until data-ready, gl.finish and nonuniform 64 × 48 center readback.',
      'Chrome Resource Timing for same-origin navigation and loaded resources after fonts.ready. Transfer includes estimated headers.',
      'After a real mouse press, each 8 px scripted drag is timed through the next animation frame, gl.finish and readback.',
      'Warm-up excluded. Six samples, p95 by nearest rank equals the maximum. These timings are latency samples, not sustained FPS.',
      'Heap values from CDP Runtime.getHeapUsage. They exclude GPU and total process memory.',
    ],
    summary,
    initial,
    heapAfterLoad,
    warmup,
    drag,
    heapAfterDrag,
  }
  fs.mkdirSync('.cache', { recursive: true })
  fs.writeFileSync('.cache/bench.json', JSON.stringify(report, null, 2) + '\n')
  console.log(summary)
} finally {
  await instance.close()
  await server.close()
}
