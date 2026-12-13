/**
 * Reproject a sparse set of prem-nandi contours in pixels, in software.
 * This is in-sample error of the silhouette in the one measured frame.
 *   node scripts/nandi-projection.mjs
 *   node scripts/nandi-projection.mjs base   # requires local a26948a
 */
import controls from '../research/devicourt-controls.json' with { type: 'json' }
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import { open } from './browser.mjs'
import assert from 'node:assert/strict'

const base = process.argv[2] === 'base'
const source = base
  ? execFileSync('git', ['show', 'a26948a:src/nandi.ts'], { encoding: 'utf8' }).replace(
      "'./forms'",
      "'/src/forms.ts'",
    )
  : ''
const server = await createServer({
  cacheDir: '.cache/devicourt/check-vite',
  server: { host: '127.0.0.1', port: 5358, watch: null, hmr: false },
  plugins: [
    {
      name: 'nandi-check',
      resolveId(name) {
        if (name === '/nandi-base.ts') return name
      },
      load(id) {
        if (id === '/nandi-base.ts') return source
      },
    },
  ],
})
await server.listen()
const { instance, page, errors } = await open()
try {
  await page.goto(server.resolvedUrls.local[0] + 'smoke.html')
  const report = await page.evaluate(
    async ({ base, profile }) => {
      const { V, dark, stone } = await import('/src/forms.ts')
      const { nandi } = await import(base ? '/nandi-base.ts' : '/src/nandi.ts')
      if (!base) {
        const { views, at } = await import('/src/views.ts')
        const match = views.find((v) => v.id === 'nandi' && Math.abs(v.fov - profile.vfov) < 1e-6)
        if (
          !match ||
          match.eye.distanceTo(at('nandi', ...profile.eye)) > 1e-5 ||
          match.aim.distanceTo(at('nandi', ...profile.aim)) > 1e-5
        )
          throw Error('The saved view and recorded lens differ')
      }
      const t = performance.now()
      const model = nandi()
      const generationMs = Math.round(performance.now() - t)
      const body = model.getObjectByName('Nandi · continuous cast body')
      const fx = (Math.hypot(...profile.imageSize) * profile.camera35mm) / Math.hypot(36, 24)
      const eye = new V(...profile.eye)
      const d = new V(...profile.aim).sub(eye).normalize()
      const r = d
        .clone()
        .cross(new V(0, 1, 0))
        .normalize()
      const up = r.clone().cross(d)
      // Cross-check the independent inverse-light study on the actual
      // cap centres and the real solar driver. This permits post drift to
      // be detected without reusing the control positions as predictions.
      const light = []
      if (!base) {
        const { solarDirection } = await import('/src/solar.ts')
        const { site } = await import('/src/views.ts')
        const { toYaw } = await import('/src/geo.ts')
        const yaw = toYaw(site('nandi').bearing)
        const rail = model.getObjectByName('nandi-rail')
        const centers = []
        for (const mesh of rail.children) {
          const p = mesh.geometry.attributes.position
          for (let i = 0; i < p.count; i++) {
            if (Math.abs(p.getY(i) - 0.853) > 1e-6) continue
            const x = p.getX(i),
              z = p.getZ(i)
            let group = centers.find((g) => Math.hypot(x - g[0], z - g[1]) < 0.34)
            if (!group) {
              group = [x, z, new V(), 0]
              centers.push(group)
            }
            group[2].add(new V(x, 0.0265, z))
            group[3]++
          }
        }
        if (centers.length !== 4) throw Error('Four 2012 post caps expected')
        const project = (p) => {
          const q = p.clone().sub(eye)
          return [800 + (fx * q.dot(r)) / q.dot(d), 600 - (fx * q.dot(up)) / q.dot(d)]
        }
        const roots = centers
          .map(([, , p, n]) => p.divideScalar(n))
          .sort((a, b) => project(a)[0] - project(b)[0])
        const { tips, assumedPostHeight, datedAlternativeHour, alternativeHour } = profile.postShadows
        for (const hour of [profile.hour, datedAlternativeHour, alternativeHour]) {
          const date = hour === alternativeHour ? undefined : profile.capture
          const sun = solarDirection(hour, 8, date)
          const azimuth = ((Math.atan2(sun.x, -sun.z) * 180) / Math.PI + 360) % 360,
            elevation = (Math.asin(sun.y) * 180) / Math.PI
          sun.applyAxisAngle(new V(0, 1, 0), -yaw)
          const error = roots.map((foot, i) => {
            let p = foot.clone().addScaledVector(sun, -assumedPostHeight / sun.y)
            p.y = foot.y
            const [x, y] = project(p)
            return Math.hypot(x - tips[i][0], y - tips[i][1])
          })
          light.push({
            date: date ?? 'August',
            hour,
            azimuth,
            elevation,
            mean: error.reduce((a, b) => a + b) / 4,
          })
        }
      }
      const top = new Float32Array(1600).fill(Infinity)
      const left = new Float32Array(1200).fill(Infinity)
      const right = new Float32Array(1200).fill(-Infinity)
      function edge(x0, y0, x1, y1) {
        if (x0 !== x1) {
          for (
            let i = Math.max(0, Math.ceil(Math.min(x0, x1)));
            i <= Math.min(1599, Math.max(x0, x1));
            i++
          ) {
            // A vertical scan through the withers may also meet a horn and
            // pinna above the body. Sample only the lower body region.
            const y = y0 + ((y1 - y0) * (i - x0)) / (x1 - x0)
            if (y >= 450) top[i] = Math.min(top[i], y)
          }
        }
        if (y0 !== y1) {
          for (
            let i = Math.max(0, Math.ceil(Math.min(y0, y1)));
            i <= Math.min(1199, Math.max(y0, y1));
            i++
          ) {
            const x = x0 + ((x1 - x0) * (i - y0)) / (y1 - y0)
            left[i] = Math.min(left[i], x)
            right[i] = Math.max(right[i], x)
          }
        }
      }
      let triangles = 0
      model.traverse((mesh) => {
        if (!mesh.isMesh) return
        const g = mesh.geometry
        if (
          !g.attributes.position.array.every(Number.isFinite) ||
          !g.attributes.normal.array.every(Number.isFinite)
        )
          throw Error('Non-finite mesh')
        triangles +=
          ((g.index?.count ?? g.attributes.position.count) / 3) * (mesh.isInstancedMesh ? mesh.count : 1)
      })
      for (const mesh of model.children) {
        if (!mesh.isMesh || mesh.material.transparent) continue
        // Exclude the old stepped plinth. The modern geometry has separate
        // child meshes for solid black details and an indexed body.
        if (
          base
            ? mesh.material === dark || mesh.material === stone
            : mesh.material !== body.material && mesh.name !== 'Nandi · recess'
        )
          continue
        const g = mesh.geometry
        const p = g.attributes.position,
          index = g.index
        const x = [],
          y = [],
          q = new V()
        for (let i = 0; i < p.count; i++) {
          q.fromBufferAttribute(p, i).sub(eye)
          const scale = fx / q.dot(d)
          x.push(800 + q.dot(r) * scale)
          y.push(600 - q.dot(up) * scale)
        }
        for (let j = 0; j < (index?.count ?? p.count); j += 3) {
          const a = index ? index.getX(j) : j,
            b = index ? index.getX(j + 1) : j + 1,
            c = index ? index.getX(j + 2) : j + 2
          edge(x[a], y[a], x[b], y[b])
          edge(x[a], y[a], x[c], y[c])
          edge(x[b], y[b], x[c], y[c])
        }
      }
      // Hand-read profiles in the 1600 × 1200 copy. Each pair is the
      // scanline coordinate, then the distance from top or left in pixels.
      const samples = []
      function group(part, scan, points) {
        for (const [line, observation] of points) {
          const prediction = Math.round(scan[line])
          samples.push({
            part,
            line,
            observation,
            prediction: Number.isFinite(prediction) ? prediction : null,
            error: Number.isFinite(prediction) ? prediction - observation : null,
          })
        }
      }
      const scan = { top, left, right }
      for (const { part, side, points } of profile.profiles) group(part, scan[side], points)
      const errors = samples
        .filter((o) => o.error !== null)
        .map((o) => Math.abs(o.error))
        .sort((a, b) => a - b)
      const n = errors.length
      return {
        generationMs,
        light,
        triangles,
        samples,
        summary: {
          n,
          missing: samples.length - n,
          mae: errors.reduce((a, b) => a + b, 0) / n,
          median: errors[Math.floor(n / 2)],
          max: errors[n - 1],
        },
      }
    },
    { base, profile: controls.archive },
  )
  console.table(report.samples)
  console.log(report.summary, 'model generation ms', report.generationMs, 'all triangles', report.triangles)
  if (!base) {
    console.table(report.light)
    assert(report.light[1].mean < 18 && report.light[2].mean < 22)
    assert(report.light[0].mean > report.light[1].mean + 100)
    const metrics = await page.evaluate(async () => {
      const { nandiPlants, awningSupports } = await import('/src/nandi-grove.ts')
      const { nandiBlocked } = await import('/src/nandi.ts')
      const { at, local } = await import('/src/views.ts')
      const { waterDistance } = await import('/src/shore.ts')
      const { campusBlocked } = await import('/src/campus.ts')
      const { blocked } = await import('/src/world.ts')
      const { end } = await import('/src/years.ts')
      const { default: routes } = await import('/data/routes.json')
      const breaks = []
      let shoreline = Infinity,
        walk = Infinity,
        bath = Infinity,
        nearWalk = []
      for (const [u, v] of [...nandiPlants, ...awningSupports]) {
        const { x, z } = at('nandi', u, 0, v)
        const [tx, tz] = local('suryakund', x, z)
        bath = Math.min(
          bath,
          Math.hypot(Math.max(0, Math.abs(tx) - 36.8), Math.max(0, Math.abs(tz) - 36.8)),
        )
        shoreline = Math.min(shoreline, waterDistance(x, z))
        if (campusBlocked(x, z)) breaks.push([u, v, 'other built surface'])
        for (const { points, width, id } of routes)
          for (let i = 1; i < points.length; i++) {
            const [a, b] = points[i - 1],
              dx = points[i][0] - a,
              dz = points[i][1] - b
            const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
            const d = Math.hypot(x - a - t * dx, z - b - t * dz) - width / 2
            if (d < walk) {
              walk = d
              nearWalk = [id, u, v]
            }
          }
      }
      for (const [u, v] of [
        ...nandiPlants,
        ...awningSupports,
        [-2.86, -0.21],
        [-2.91, 2.57],
        [-3.07, 6],
        [2.91, 2.23],
        [-2.884, 1.17],
      ]) {
        const { x, z } = at('nandi', u, 0, v)
        if (!nandiBlocked(u, v, true) || nandiBlocked(u, v, false)) breaks.push([u, v, 'hidden blocker'])
        for (const d of ['2012-08-01', '2012-08-02', '2013-09-04', end]) {
          if (blocked(d, x, z) !== (d >= '2012-08-02' && d !== end)) breaks.push([u, v, 'wrong date', d])
        }
      }
      return { stems: nandiPlants.length, shoreline, bath, walk, nearWalk, breaks }
    })
    console.log(metrics)
    assert.deepEqual(metrics.breaks, [])
    assert(metrics.shoreline > 1 && metrics.bath > 2 && metrics.walk > 0.8)
  }
  assert.deepEqual(errors, [])
  assert(report.summary.n > 24)
  if (!base) {
    assert.equal(report.summary.missing, 0)
    assert(report.summary.mae < 24)
  }
} finally {
  await instance.close()
  await server.close()
}
