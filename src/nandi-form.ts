import * as T from 'three'

// A continuous clay model of the cast body. All dimensions are estimated
// from the one oblique control, in metres. Only the coarse form is shared
// across the two sides. The farther foreleg rises off the ground.
export function nandiBody() {
  const h = 0.073,
    ox = -1.971,
    oy = -0.511,
    oz = -3.504
  const nx = 55,
    ny = 63,
    nz = 104
  const layer = nx * ny,
    count = layer * nz
  const sdf = new Float32Array(count).fill(0.8)
  // Brush X remains lateral. Y and Z rotate to follow the limb or jaw.
  function brush(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    k: number,
    tilt = 0,
    cut = false,
  ) {
    const m = Math.min(a, b, c),
      co = Math.cos(tilt),
      si = Math.sin(tilt)
    const start = (q: number, r: number) => Math.max(0, Math.floor((q - r) / h))
    const stop = (q: number, r: number, n: number) => Math.min(n, Math.ceil((q + r) / h) + 1)
    const pad = 1 + (Math.min(0.26, k) + h * 1.1) / m
    const rx = pad * a,
      ry = pad * Math.hypot(co * b, si * c),
      rz = pad * Math.hypot(si * b, co * c)
    const x0 = start(x - ox, rx),
      x1 = stop(x - ox, rx, nx)
    const y0 = start(y - oy, ry),
      y1 = stop(y - oy, ry, ny)
    const z0 = start(z - oz, rz),
      z1 = stop(z - oz, rz, nz)
    for (let iz = z0; iz < z1; iz++) {
      const zz = oz + h * iz - z
      for (let iy = y0; iy < y1; iy++) {
        const yy = oy + h * iy - y
        const d = ((yy * co - zz * si) / b) ** 2 + ((zz * co + yy * si) / c) ** 2
        let i = iz * layer + iy * nx + x0
        for (let ix = x0; ix < x1; ix++, i++) {
          const xx = (ox + h * ix - x) / a
          const delta = (Math.sqrt(xx * xx + d) - 1) * m
          const old = cut ? -sdf[i] : sdf[i]
          const w = Math.max(0, k - Math.abs(delta - old))
          const next = Math.min(old, delta) - (w * w) / (4 * k)
          sdf[i] = cut ? -next : next
        }
      }
    }
  }

  // Barrel, rump, shoulder, withers and hump.
  brush(0, 1.023, -0.628, 1.272, 1.114, 2.37, 0.14)
  brush(0, 0.928, -1.958, 1.158, 0.988, 1.316, 0.24, 0.07)
  brush(0, 1.045, 0.89, 1.052, 1.09, 1.155, 0.35, 0.17)
  brush(0, 1.063, 1.419, 0.89, 1.103, 0.947, 0.225, 0.19)
  brush(0, 1.79, 0.793, 0.608, 0.928, 0.748, 0.145, -0.15)
  // Rising neck, brisket, underside of throat.
  brush(0, 0.682, 1.692, 0.885, 0.805, 0.782, 0.193)
  brush(0, 1.858, 1.61, 0.74, 0.8, 1.417, 0.28, 1.05)
  brush(0, 2.462, 2.017, 0.666, 0.616, 0.944, 0.205, 1.12)
  brush(0, 1.799, 2.121, 0.31, 0.294, 0.916, 0.14, 1.34)
  for (const s of [-1, 1]) {
    brush(0.44 * s, 2.255, 1.75, 0.284, 0.348, 0.793, 0.119, 1.047)
    brush(0.161 * s, 1.956, 2.191, 0.115, 0.192, 0.71, 0.1, 1.26)
    // The high pin bones fall into a narrower folded hock.
    brush(0.91 * s, 0.971, -1.913, 0.614, 0.779, 1.01, 0.149, 0.455)
    brush(1.232 * s, 0.943, -1.488, 0.327, 0.354, 1.026, 0.075, 1.109)
    brush(1.226 * s, 0.256, -2.015, 0.39, 0.326, 0.811, 0.064)
    brush(1.452 * s, 0.26, -1.665, 0.211, 0.31, 0.348, 0.062)
    brush(1.325 * s, 0.196, -1.446, 0.247, 0.239, 0.465, 0.078)
    brush(1.307 * s, 0.175, -1.033, 0.212, 0.205, 0.272, 0.04, -0.24)
    // A shallow hollow delineates the joint from the flank.
    brush(1.492 * s, 0.804, -0.996, 0.215, 0.228, 0.556, 0.065, 1.033, true)
    // Long transition from neck into upper arm.
    brush(0.804 * s, 1.114, 1.067, 0.46, 0.431, 0.98, 0.151, 1.168)
  }
  // Near elbow, bent joint and the backward-facing hoof.
  brush(-0.903, 0.553, 1.288, 0.36, 0.374, 0.667, 0.112, -0.332)
  brush(-1.004, 0.347, 1.546, 0.329, 0.328, 0.365, 0.112)
  brush(-1.102, 0.183, 0.973, 0.252, 0.244, 0.769, 0.092, 0.112)
  brush(-1.132, 0.2, 0.377, 0.272, 0.248, 0.305, 0.06)
  brush(-1.209, 0.145, -0.134, 0.236, 0.194, 0.421, 0.035, 0.208)
  // Far knee, descending cannon, pastern and planted hoof.
  brush(0.737, 0.55, 1.289, 0.435, 0.529, 0.77, 0.16, 0.372)
  brush(0.891, 0.976, 1.906, 0.318, 0.304, 0.987, 0.141, 0.773)
  brush(1.016, 1.431, 2.451, 0.284, 0.259, 0.316, 0.104, 0.18)
  brush(1.011, 1.018, 2.789, 0.227, 0.234, 0.746, 0.093, -1.015)
  brush(0.998, 0.59, 3.044, 0.226, 0.269, 0.212, 0.109)
  brush(0.988, 0.465, 3.115, 0.222, 0.207, 0.313, 0.08, -1.21)
  brush(0.978, 0.102, 3.201, 0.263, 0.409, 0.267, 0.072, 0.25)

  // Forehead, jowls, tapered bridge of nose and lip.
  brush(0, 3.174, 2.411, 0.651, 0.634, 0.658, 0.145, 0.13)
  brush(0, 2.797, 2.558, 0.618, 0.394, 0.514, 0.143, 0.04)
  brush(0, 3.037, 2.972, 0.388, 0.318, 0.843, 0.169, -0.588)
  brush(0, 2.625, 3.119, 0.381, 0.214, 0.621, 0.115, -0.327)
  brush(0, 2.39, 3.299, 0.329, 0.14, 0.296, 0.047, -0.143)
  for (const s of [-1, 1]) {
    brush(0.324 * s, 2.846, 2.583, 0.304, 0.391, 0.451, 0.09, 0.032)
    brush(0.379 * s, 3.481, 2.536, 0.298, 0.258, 0.338, 0.105)
    brush(0.12 * s, 2.577, 3.38, 0.317, 0.268, 0.355, 0.065, -0.056)
    brush(0.264 * s, 2.7, 3.463, 0.189, 0.149, 0.195, 0.058, -0.037)
    // Recesses receive a lid, the dark eye and a deeply set nostril.
    brush(0.559 * s, 3.282, 2.781, 0.168, 0.128, 0.163, 0.049, -0.091, true)
    brush(0.32 * s, 2.694, 3.599, 0.099, 0.065, 0.123, 0.029, -0.15, true)
  }

  // A few broad folds in the shoulder and neck survive at the distance of
  // the archival view. The finer hammered surface is shaded separately.
  for (let iz = 0; iz < nz; iz++) {
    const z = oz + iz * h
    for (let iy = 0; iy < ny; iy++) {
      const y = oy + iy * h
      const fold = Math.exp(-((z - 1.97) ** 2 * 3.24 + (y - 1.939) ** 2 * 7.18))
      const shoulder = Math.exp(-((z - 0.108) ** 2 * 0.86 + (y - 1.173) ** 2 * 1.7))
      if (fold + shoulder < 0.02) continue
      let i = iz * layer + iy * nx
      for (let ix = 0; ix < nx; ix++, i++) {
        if (Math.abs(sdf[i]) > 0.19) continue
        const x = Math.abs(ox + ix * h)
        sdf[i] +=
          0.018 * fold * Math.sin(28 * y - 5 * z - 7 * x) +
          0.016 * shoulder * Math.sin(21 * z - 9.5 * y + 2 * x) * Math.min(1, x * x)
      }
    }
  }

  // Surface nets. Average the edge crossings inside a cell, and connect
  // four incident cells in cyclic order around each sign-changing edge.
  const ids = new Int32Array(count).fill(-1)
  const edges: number[] = []
  const strides = [1, nx, layer]
  for (let mask = 0; mask < 8; mask++) {
    const x = mask & 1,
      y = (mask >> 1) & 1,
      z = mask >> 2
    for (let axis = 0; axis < 3; axis++)
      if (!(mask & (1 << axis))) edges.push(x + nx * y + layer * z, strides[axis], x, y, z, axis)
  }
  const vertices: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++) {
      let i = layer * z + nx * y
      for (let x = 0; x < nx - 1; x++, i++) {
        const neg = sdf[i] < 0
        if (
          sdf[i + 1] < 0 === neg &&
          sdf[i + nx] < 0 === neg &&
          sdf[i + layer] < 0 === neg &&
          sdf[i + nx + 1] < 0 === neg &&
          sdf[i + layer + 1] < 0 === neg &&
          sdf[i + layer + nx] < 0 === neg &&
          sdf[i + layer + nx + 1] < 0 === neg
        )
          continue
        let u = 0,
          v = 0,
          w = 0,
          n = 0
        for (let edge = 0; edge < edges.length; edge += 6) {
          const o = edges[edge],
            j = edges[edge + 1]
          const d = sdf[i + o],
            e = sdf[i + o + j]
          if (d < 0 === e < 0) continue
          const t = d / (d - e)
          const ax = edges[edge + 2],
            ay = edges[edge + 3],
            az = edges[edge + 4],
            axis = edges[edge + 5]
          u += ax + (axis === 0 ? t : 0)
          v += ay + (axis === 1 ? t : 0)
          w += az + (axis === 2 ? t : 0)
          n++
        }
        const id = (ids[i] = vertices.length / 3)
        vertices.push(ox + h * (x + u / n), oy + h * (y + v / n), oz + h * (z + w / n))
        uv.push(0.4 * h * (x + u / n + z + w / n), 0.4 * h * (y + v / n))
        for (let axis = 0; axis < 3; axis++) {
          if (sdf[i + strides[axis]] < 0 === neg) continue
          const a = strides[(axis + 1) % 3],
            b = strides[(axis + 2) % 3]
          const j = ids[i - a],
            k = ids[i - a - b],
            l = ids[i - b]
          if (j < 0 || k < 0 || l < 0) continue
          if (neg) indices.push(id, j, k, id, k, l)
          else indices.push(id, l, k, id, k, j)
        }
      }
    }
  // Relax the net without changing the large silhouette. Matching the
  // order of opposite diagonals avoids a directional bias in highlights.
  const points = new Float32Array(vertices)
  const delta = new Float32Array(points.length),
    degree = new Uint16Array(points.length / 3)
  const corners = new Int32Array(4)
  for (let k = 0; k < 3; k++) {
    delta.fill(0)
    degree.fill(0)
    for (let i = 0; i < indices.length; i += 6) {
      corners[0] = indices[i]
      corners[1] = indices[i + 1]
      corners[2] = indices[i + 2]
      corners[3] = indices[i + 5]
      for (let j = 0; j < 4; j++) {
        const a = corners[j],
          b = corners[(j + 1) % 4]
        degree[a]++
        degree[b]++
        for (let m = 0; m < 3; m++) {
          const diff = points[3 * b + m] - points[3 * a + m]
          delta[3 * a + m] += diff
          delta[3 * b + m] -= diff
        }
      }
    }
    for (let i = 0; i < points.length; i++)
      points[i] += (0.515 * delta[i]) / Math.max(1, degree[Math.floor(i / 3)])
  }
  // A final shaping pass leaves the flowing profile of the dewlap
  // narrower than the throat. Use smooth falloff at the jaw and chest.
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      y = points[i + 1],
      z = points[i + 2]
    if (z > 2 && y > 1.26 && y < 2.65 && Math.abs(x) < 0.75) {
      const taper = Math.sin((Math.PI * (y - 1.26)) / 1.39)
      points[i + 2] -=
        0.126 *
        taper *
        taper *
        T.MathUtils.smoothstep(z, 2, 2.39) *
        (1 - T.MathUtils.smoothstep(Math.abs(x), 0.44, 0.75))
    }
    if (z > 1.6 && y > 1.327 && y < 2.57 && Math.abs(x) < 0.852) {
      const neck =
        T.MathUtils.smoothstep(y, 1.327, 1.759) *
        (1 - T.MathUtils.smoothstep(y, 1.926, 2.57)) *
        T.MathUtils.smoothstep(z, 1.6, 2.128) *
        (1 - T.MathUtils.smoothstep(z, 2.52, 2.819)) *
        (1 - T.MathUtils.smoothstep(Math.abs(x), 0.64, 0.852))
      points[i] *= 1 - 0.151 * neck
      points[i + 2] -= 0.079 * neck
    }
    if (z > 1.23 && z < 2.34 && y > 2.24 && y < 2.93) {
      const nape = Math.sin((Math.PI * (y - 2.24)) / 0.69) * Math.sin((Math.PI * (z - 1.23)) / 1.11)
      points[i] *= 1 - 0.09 * nape * nape
    }
    if (x > 0.48 && z > 2.66 && y < 0.395) {
      // Preserve the broad, flat sole where the hoof reaches the stone.
      const grow = 1 + 0.063 * (1 - T.MathUtils.smoothstep(y, 0.04, 0.395))
      points[i] = 0.98 + (x - 0.98) * grow
      points[i + 2] = 3.201 + (z - 3.201) * grow
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.BufferAttribute(points, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}
