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
      ['pillar', 'dhyanalinga', 0, 38],
      ['gallery', 'dhyanalinga', 3.04, 20.86],
      ['devi', 'devi', 0, -5],
      ['devi', 'devi', 0, 20.5],
      ['adiyogi', 'adiyogi', 0, 0],
      ['adiyogi', 'adiyogi', 0, 25],
      ['nandi', 'nandi', 0, 0],
      ['context', 'sarpa', 0, 0],
      ['context', 'ponds', 0, 10],
      ['suryakund', 'suryakund', 0, 0],
      ['halls', 'spanda', 0, 0],
      ['chandrakund', 'chandrakund', 0, 0],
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
          if (view.name === 'Chamber lamps') {
            // This is the low archive camera under the arch, outside the walk.
            check(Math.abs(u) < 0.01 && v > 10.1 && v < 11.7 && y > 1 && y < 1.7, {
              ...details,
              problem: 'archive camera outside entrance channel',
            })
          } else if (['Copper coils','September 2009','From the cells','Rear silhouette'].includes(view.name)) {
            check(Math.hypot(u,v)>4 && Math.hypot(u,v)<10.67 && y>1, {...details,problem:'lateral chamber camera'})
          } else if(view.name==='Stone courses') {
            check(Math.abs(u)<8.4 && v<2 && v> -10.4 && y> -8.5 && y< -1,{...details,problem:'camera outside north tank'})
          } else if(view.name==='Pool and steps') {
            check(Math.abs(u)<15.7 && v> -5.2 && v<17 && y> -1 && y<2,{...details,problem:'camera outside east tank'})
          } else if(view.name==='January twilight') {
            check(y>h+1.5 && !blocked(date,x,z),{...details,problem:'camera intersects plaza'})
          } else check(y > h + 3, { ...details, problem: 'fly altitude' })
          flightChecks++
        } else {
          check(!blocked(date, x, z), { ...details, problem: 'walking camera intersects architecture' })
          check(y - h >= 1.4 && y - h <= 2, { ...details, problem: 'walking eye height' })
          poseChecks++
        }
      }
    }
    // The crossing axis is the slot. Walk either deck and require the
    // centreline to pass through the crown of the northern deck.
    const { toYaw } = await import('/src/geo.ts')
    const { pondRings, waterDistance } = await import('/src/shore.ts')
    const angle = toYaw(site('dhyanalinga').bearing)
    const northX = 1.225 * Math.cos(angle),
      northZ = -1.225 * Math.sin(angle)
    const levels = [
      ['gallery', 'dhyanalinga', 5, 16, 0.26],
      ['devi', 'devi', 0, 16, 0.6],
      ['shrine', 'adiyogi', 0, 47, 0.046],
      ['context', 'ponds', northX, northZ, 1.43],
      ['context', 'ponds', -northX, -northZ, 1.43],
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
    const bridge = at('ponds', northX, 0, northZ)
    const bridgeOrigin = site('ponds')
    check(blocked(end, bridgeOrigin.x, bridgeOrigin.z), { problem: 'open central slot' })
    for (let j = -110; j <= 110; j++) {
      for (const side of [-1, 1]) {
        const x = bridgeOrigin.x + side * northX + Math.sin(angle) * j * 0.1
        const z = bridgeOrigin.z + side * northZ + Math.cos(angle) * j * 0.1
        check(!blocked(end, x, z) && height(end, x, z) > 0.055, {
          problem: 'bridge interrupted',
          side,
          x,
          z,
        })
      }
    }
    const crossing = views.find((v) => v.id === 'ponds')
    const forward = crossing.aim.clone().sub(crossing.eye).setY(0).normalize()
    for (let step = 0; step <= 400; step++) {
      const pos = crossing.eye.clone().addScaledVector(forward, step * 0.1)
      check(!blocked(end, pos.x, pos.z), { step, problem: 'pond camera does not lead onto a clear deck' })
    }
    let shoreSamples = 0
    for (const ring of pondRings) {
      for (let i = 1; i < ring.length; i++) {
        const [x, z] = ring[i - 1],
          dx = ring[i][0] - x,
          dz = ring[i][1] - z
        const count = Math.ceil(Math.hypot(dx, dz) * 4)
        for (let j = 0; j < count; j++) {
          const px = x + (dx * j) / count,
            pz = z + (dz * j) / count
          check(blocked(end, px, pz) && !blocked(start, px, pz), { problem: 'shoreline collision', px, pz })
          shoreSamples++
        }
      }
    }
    // Quantify the error in the earlier route using the same projection
    // and water test. Retain its affected vertices for archive-only replay.
    const previousApproach = [
      [191.5, 98.5],
      [165.5, 33.5],
      [154.5, 19.5],
      [135.5, 16.5],
      [117.5, 13.5],
      [101.5, 8.5],
    ]
    let previousWetMetres = 0
    for (let i = 1; i < previousApproach.length; i++) {
      const [x, z] = previousApproach[i - 1]
      const dx = previousApproach[i][0] - x,
        dz = previousApproach[i][1] - z
      const distance = Math.hypot(dx, dz),
        steps = Math.ceil(distance / 0.02)
      for (let j = 0; j < steps; j++) {
        const t = (j + 0.5) / steps
        if (waterDistance(x + dx * t, z + dz * t) < 0) previousWetMetres += distance / steps
      }
    }
    let bankClearance = Infinity
    let southernClearance = Infinity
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
          const bank = waterDistance(x, z)
          bankClearance = Math.min(bankClearance, bank)
          if (id === 'sarpa-nandi') southernClearance = Math.min(southernClearance, bank)
          minBridgeDistance = Math.min(minBridgeDistance, Math.hypot(bridge.x - x, bridge.z - z))
        }
      }
    }
    check(bankClearance > 1.2, { bankClearance, problem: 'water edge too close to route' })
    check(southernClearance > 5.8, { southernClearance, problem: 'southern path too close to pond' })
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
      shoreSamples,
      previousWetMetres,
      bankClearance,
      southernClearance,
      minBridgeDistance,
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
