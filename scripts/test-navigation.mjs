/** Validate travel against the same geometry-dependent rules used by the viewer. */
import { open } from './browser.mjs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({
  cacheDir: '.cache/vite-navigation',
  server: { port: 5189, hmr: false },
})
await server.listen()
const { instance, page, errors } = await open(800, 500)
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const result = await page.evaluate(async () => {
    const { blocked, height } = await import('/src/world.ts')
    const { at, local, views, site } = await import('/src/views.ts')
    const { end, start } = await import('/src/years.ts')
    const { default: routes } = await import('/data/routes.json')
    const { default: versions } = await import('/data/versions.json')
    const failures = []
    const check = (ok, details) => {
      if (!ok && failures.length < 32) failures.push(details)
    }
    const points = [
      ['core', 'dhyanalinga', 0, 0],
      ['workshop', 'dhyanalinga', -0.8, 19.6],
      ['temple', 'dhyanalinga', 0, 6],
      ['temple', 'dhyanalinga', 0, 36.6],
      ['devi', 'devi', 0, -5],
      ['devi', 'devi', 0, 20.5],
      ['adiyogi', 'adiyogi', 0, 0],
      ['adiyogi', 'adiyogi', 0, 33],
      ['context', 'nandi', 0, 0],
      ['context', 'sarpa', 4, 0],
      ['context', 'ponds', 0, 10],
      ['context', 'suryakund', 0, 0],
      ['halls', 'spanda', 0, 0],
      ['context', 'chandrakund', 0, 0],
      ['context', 'bhiksha', 0, 0],
      ['halls', 'alayam', 0, 0],
      ['context', 'sadhana', 0, 0],
    ]
    const dates = new Set([start, end])
    let transitions = 0,
      poseChecks = 0,
      flightChecks = 0
    for (const { id, from } of versions.slice(1)) {
      const before = new Date(Date.parse(from) - 86400000).toISOString().slice(0, 10)
      dates.add(before)
      dates.add(from)
      for (const [layer, place, x, z] of points) {
        if (layer !== id) continue
        const pos = at(place, x, 0, z)
        for (const date of [before, from, before, from]) {
          check(blocked(date, pos.x, pos.z) === (date === from), {
            place,
            x,
            z,
            layer,
            date,
            problem: 'collision boundary',
          })
          transitions++
        }
      }
    }
    for (const date of dates) {
      for (const view of views) {
        const { x, y, z } = view.eye
        const [u, v] = local(view.id, x, z)
        const h = height(date, x, z)
        const details = { date, name: view.name, x, y, z, h }
        check(at(view.id, u, y, v).distanceTo(view.eye) < 1e-6, { ...details, problem: 'local frame' })
        check(
          Number.isFinite(view.eye.distanceTo(view.aim)) &&
            view.eye.distanceTo(view.aim) > 0.1 &&
            view.fov > 0 &&
            view.fov < 150,
          { ...details, problem: 'lens or aim' },
        )
        if (view.fly) {
          // Fly cameras can lie above a walk collision. Check their eye altitude separately.
          check(y > h + 3, { ...details, problem: 'fly altitude' })
          flightChecks++
        } else {
          check(!blocked(date, x, z), { ...details, problem: 'walking camera intersects architecture' })
          check(y - h >= 1.4 && y - h <= 2, { ...details, problem: 'walking eye height' })
          poseChecks++
        }
      }
    }
    const levels = [
      ['temple', 'dhyanalinga', 5, 16, 0.26],
      ['devi', 'devi', 0, 16, 0.6],
      ['adiyogi', 'adiyogi', 0, 47, 0.046],
      ['context', 'ponds', 0, 0, 1.43],
    ]
    for (const [layer, id, x, z, expected] of levels) {
      const from = versions.find((v) => v.id === layer).from
      const before = new Date(Date.parse(from) - 86400000).toISOString().slice(0, 10)
      const p = at(id, x, 0, z)
      check(height(before, p.x, p.z) === 0, { layer, id, before, problem: 'raised surface visible early' })
      check(Math.abs(height(from, p.x, p.z) - expected) < 1e-6, {
        layer,
        id,
        from,
        problem: 'surface height',
      })
    }
    let sampleCount = 0,
      largestStep = 0
    const bridge = site('ponds')
    let minBridgeDistance = Infinity
    for (const { id, points } of routes) {
      let previous = 0
      for (let i = 1; i < points.length; i++) {
        const [x0, z0] = points[i - 1]
        const dx = points[i][0] - x0,
          dz = points[i][1] - z0
        const steps = Math.ceil(Math.hypot(dx, dz) * 10)
        for (let j = 0; j <= steps; j++) {
          const x = x0 + (dx * j) / steps,
            z = z0 + (dz * j) / steps,
            h = height(end, x, z)
          if (i > 1 || j > 0) largestStep = Math.max(largestStep, Math.abs(h - previous))
          previous = h
          sampleCount++
          check(!blocked(end, x, z), { id, i, x, z, problem: 'current centerline blocked' })
          check(Number.isFinite(h) && h >= 0, { id, i, x, z, h, problem: 'invalid walk surface' })
          check(height(start, x, z) === 0 && !blocked(start, x, z), {
            id,
            i,
            x,
            z,
            problem: 'modern surface or collision in early layer',
          })
          minBridgeDistance = Math.min(minBridgeDistance, Math.hypot(bridge.x - x, bridge.z - z))
        }
      }
    }
    check(largestStep <= 0.26, { largestStep, problem: 'abrupt change on walking route' })
    check(minBridgeDistance < 0.1, { minBridgeDistance, problem: 'no crossing of the bridge crown' })
    return {
      failures,
      views: views.length,
      dates: dates.size,
      poseChecks,
      flightChecks,
      transitions,
      paths: routes.length,
      sampleCount,
      largestStep,
    }
  })
  console.log(result)
  assert.deepEqual(result.failures, [])
  assert.ok(result.views >= 19 && result.paths >= 8 && result.sampleCount >= 20610)
  assert.equal(result.poseChecks + result.flightChecks, result.views * result.dates)
  assert.ok(result.transitions >= 64)
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await server.close()
}
