/** Original interpretive mesh of the Coimbatore monument. See research/adiyogi.md.
 * All coordinates in metres with +z out from the face. No downloaded mesh or textures.
 */
import * as T from 'three'
import { coatSteel } from './steel'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Forms, surface, shade, dark, black, gold } from './forms'

type P = [number, number, number]
type Section = [number, number, number, number] // height, half-width, front, back
const { PI, sin, cos, abs, exp, pow, max, min, sqrt } = Math
const TAU = 2 * PI
const sat = (x: number) => min(1, max(0, x))
const bell = (v: number, spread: number) => exp(-(v * v) / (spread * spread))
const interp = (a: number, b: number, t: number) => a + (b - a) * t

// Cubic interpolation on unevenly spaced horizontal sections.
function sample(sections: number[][], y: number, col: number) {
  let i = 0
  while (i + 2 < sections.length && sections[i + 1][0] < y) ++i
  const a = sections[max(0, i - 1)],
    b = sections[i],
    c = sections[i + 1],
    d = sections[min(i + 2, sections.length - 1)]
  const interval = c[0] - b[0],
    t = sat((y - b[0]) / interval)
  const m0 = (interval * (c[col] - a[col])) / (c[0] - a[0])
  const m1 = (interval * (d[col] - b[col])) / (d[0] - b[0])
  return interp(b[col], c[col], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m0 - t * m1)
}

// A small software depth pass over the indexed casting, evaluated once at
// construction. Project the assembled head, locks, necklace and shoulders in
// equal-solid-angle directions. Cosine weighting measures sky hidden from
// each vertex by adjacent surfaces without readback or per-frame shadow maps.
function exposure(geo: T.BufferGeometry, blocker: T.BufferGeometry) {
  const p = geo.attributes.position.array
  const n = geo.attributes.normal.array
  const count = p.length / 3
  const index = blocker.index!.array
  const silhouette = blocker.attributes.position.array
  const points = silhouette.length / 3
  const u = new Float32Array(points),
    v = new Float32Array(points),
    z = new Float32Array(points)
  const blocked = new Float32Array(count),
    moment = new Float32Array(count * 3),
    total = new Float32Array(count)
  const side = 224,
    scale = (side - 2) / 58
  const depth = new Float32Array(side * side)
  const samples = 34
  for (let ray = 0; ray < samples; ray++) {
    const az = 2.399963229728653 * ray
    const y = (2 * ray + 1) / samples - 1
    const r = sqrt(1 - y * y),
      a = sin(az),
      b = cos(az)
    depth.fill(-Infinity)
    for (let i = 0, j = 0; i < points; i++, j += 3) {
      const fwd = a * silhouette[j] + b * silhouette[j + 2]
      const h = silhouette[j + 1] - 15
      u[i] = (b * silhouette[j] - a * silhouette[j + 2]) * scale + side / 2
      v[i] = (r * h - y * fwd) * scale + side / 2
      z[i] = r * fwd + y * h
    }
    for (let i = 0; i < index.length; i += 3) {
      const A = index[i],
        B = index[i + 1],
        C = index[i + 2]
      const x0 = u[A],
        y0 = v[A],
        x1 = u[B],
        y1 = v[B],
        x2 = u[C],
        y2 = v[C]
      const L = Math.ceil(min(x0, x1, x2)),
        R = max(x0, x1, x2)
      if (L > R) continue
      const bottom = Math.ceil(min(y0, y1, y2)),
        top = max(y0, y1, y2)
      if (bottom > top) continue
      const dx1 = x1 - x0,
        dy1 = y1 - y0,
        dx2 = x2 - x0,
        dy2 = y2 - y0
      const area = dx1 * dy2 - dx2 * dy1
      if (area <= 1e-6) continue
      for (let py = bottom; py <= top; py++) {
        for (let px = L; px <= R; px++) {
          const w1 = (px - x0) * dy2 - (py - y0) * dx2
          const w2 = (py - y0) * dx1 - (px - x0) * dy1
          if (w1 < 0 || w2 < 0 || w1 + w2 > area) continue
          const d = z[A] + (w1 * (z[B] - z[A]) + w2 * (z[C] - z[A])) / area
          const cell = py * side + px
          if (d > depth[cell]) depth[cell] = d
        }
      }
    }
    for (let i = 0, j = 0; i < count; i++, j += 3) {
      const angle = (n[j] * a + n[j + 2] * b) * r + n[j + 1] * y
      if (angle <= 0) continue
      const weight = angle
      const fwd = a * p[j] + b * p[j + 2]
      const h = p[j + 1] - 15
      const ux = Math.round((b * p[j] - a * p[j + 2]) * scale + side / 2)
      const vy = Math.round((r * h - y * fwd) * scale + side / 2)
      const gap = depth[vy * side + ux] - (r * fwd + y * h)
      const hidden = weight * sat((gap * angle - 0.115) / 0.219)
      blocked[i] += hidden
      moment[j] += a * r * hidden
      moment[j + 1] += y * hidden
      moment[j + 2] += b * r * hidden
      total[i] += weight
    }
  }
  // The full cosine hemisphere's first moment is 2/3 n. Subtract
  // obstructed directions before filtering, keeping the normal of flat,
  // unoccluded planes exact even with few angular quadrature samples.
  const cone = new Float32Array(count * 4)
  for (let i = 0; i < count; ++i) {
    const scale = 1 / max(0.001, total[i])
    for (let c = 0; c < 3; c++) cone[4 * i + c] = moment[3 * i + c] * scale
    cone[4 * i + 3] = blocked[i] * scale
  }
  // Filter moments along edges only, never between neck, chin and hair.
  const incident = new Float32Array(count)
  const faces = geo.index!.array
  for (let pass = 0; pass < 2; pass++) {
    const sum = new Float32Array(count * 4)
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i] * 4,
        b = faces[i + 1] * 4,
        c = faces[i + 2] * 4
      for (let k = 0; k < 4; k++) {
        const mean = (cone[a + k] + cone[b + k] + cone[c + k]) / 3
        sum[a + k] += mean
        sum[b + k] += mean
        sum[c + k] += mean
      }
      if (pass === 0) {
        incident[a / 4]++
        incident[b / 4]++
        incident[c / 4]++
      }
    }
    for (let i = 0; i < count * 4; i++) cone[i] = sum[i] / max(1, incident[i >> 2])
  }
  return new T.BufferAttribute(cone, 4)
}

type SurfacePoint = [number, number, number, number?] // xyz, optional ambient occlusion
class Batch {
  pos: number[] = []
  col: number[] = []
  idx: number[] = []
  readonly fine: boolean
  constructor(fine: boolean) {
    this.fine = fine
  }
  tint = new T.Color()
  color(hex: number) {
    this.tint.setHex(hex)
  }
  // Adapt the tessellation while keeping the same analytic surface and path.
  surface(
    cols: number,
    rows: number,
    gen: (u: number, v: number) => SurfacePoint,
    loop = true,
    coarse: 'native' | 'lock' | 'auto' = 'auto',
  ) {
    if (!this.fine && coarse !== 'native') {
      // Keep the eyelid and lip arcs intact on the distant approach.
      const ratio = cols > 170 ? 0.45 : 0.33
      cols = min(
        cols,
        max(coarse === 'lock' ? 12 : cols === 16 && rows >= 40 ? 8 : 6, Math.round(cols * ratio)),
      )
      rows = min(rows, max(4, Math.round(rows * ratio)))
    }
    const base = this.pos.length / 3,
      stride = loop ? cols : cols + 1
    for (let j = 0; j <= rows; ++j)
      for (let i = 0; i < stride; ++i) {
        const [x, y, z, shade = 1] = gen(i / cols, j / rows)
        this.pos.push(x, y, z)
        this.col.push(this.tint.r * shade, this.tint.g * shade, this.tint.b * shade)
        if (i < cols && j < rows) {
          const a = base + j * stride + i,
            b = base + j * stride + ((i + 1) % stride)
          this.idx.push(a, b, a + stride, b, b + stride, a + stride)
        }
      }
  }
  ellipsoid(o: P, r: P, n = 14, m = 8, angle = 0) {
    this.surface(n, m, (u, v) => {
      const lat = (v - 0.5) * PI,
        x = r[0] * sin(TAU * u) * cos(lat),
        y = r[1] * sin(lat)
      return [
        o[0] + x * cos(angle) - y * sin(angle),
        o[1] + x * sin(angle) + y * cos(angle),
        o[2] + r[2] * cos(TAU * u) * cos(lat),
      ]
    })
  }
  sweep(points: P[], radius: number | ((t: number) => number), n = 10, m = 24, flutes = 0) {
    // Compute evenly spaced frames at the actual resolution of this tier.
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const rings = this.fine ? m : min(m, max(4, Math.round(m * 0.33)))
    const frames = curve.computeFrenetFrames(rings, false)
    const centers = curve.getSpacedPoints(rings)
    this.surface(n, m, (u, v) => {
      const i = Math.round(v * rings),
        b = frames.binormals[i],
        a = frames.normals[i],
        c = centers[i]
      const groove = flutes ? pow((cos(TAU * u * flutes + 2.5 * v + 0.41 * sin(12 * v)) + 1) * 0.5, 2) : 0
      const r = (typeof radius === 'number' ? radius : radius(v)) * (1 - 0.061 * groove)
      const width = flutes ? 0.531 + 0.092 * sin(4.87 * v) : 1,
        ca = cos(TAU * u),
        sa = sin(TAU * u)
      const p = Math.sign(ca) * pow(abs(ca), width) * r,
        q = Math.sign(sa) * pow(abs(sa), width) * r
      return [c.x + p * a.x + q * b.x, c.y + p * a.y + q * b.y, c.z + p * a.z + q * b.z, 1 - groove * 0.4]
    })
  }
  mesh(name: string, roughness: number, metalness: number) {
    const geo = new T.BufferGeometry()
    geo.setIndex(this.idx)
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness, side: T.DoubleSide }),
    )
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

const head: Section[] = [
  [11.45, 0.1, 8.55, 8.45],
  [11.62, 2.82, 9.12, 5.42],
  [12.08, 4.51, 9.57, 2.77],
  [13.18, 5.965, 9.805, -1.61],
  [15.8, 6.761, 9.265, -4.27],
  [18.77, 6.99, 8.96, -6],
  [20.39, 7.09, 8.85, -6.78],
  [22.47, 7.04, 8.43, -6.98],
  [24.48, 6.91, 8.23, -6.8],
  [26.55, 6.74, 7.72, -6.03],
  [29.04, 6.14, 6.48, -4.96],
  [31.29, 3.42, 4, -2.25],
  [31.98, 0.09, 0.88, 0.81],
]
const eyeHeight = (x: number) => 21.332 - 0.154 * (x - 2.878) ** 2 - 0.021 * (x - 2.878)
const browHeight = (x: number) => 24.57 - 0.14 * (x - 2.87) ** 2
const mouthHeight = (x: number) => {
  const t = sat((x - 1.301) / 1.224)
  return 16.342 - 0.371 * t * t * (3 - 2 * t) + 0.061 * bell(x - 2.951, 0.352) - 0.019 * bell(x, 0.423)
}
const bridge = [
  [17.16, 0],
  [17.38, 0.44],
  [17.68, 1.89],
  [18.19, 2.19],
  [18.94, 1.95],
  [21.13, 1.24],
  [22.97, 0.64],
  [24.3, 0.18],
  [25.98, 0],
]

// A single continuous surface covers the nose, eyelids, lips and the face.
function face(x: number, y: number) {
  const a = abs(x),
    nasalY = y - 0.445 * bell(y - 18.1, 2.12),
    e = y - eyeHeight(a),
    b = y - browHeight(a),
    l = y - mouthHeight(a)
  const mouth = bell(a, 3.93) * sat((3.272 - a) / 0.633)
  const orbital = bell(a - 3.04, 2.75),
    eye = bell(a - 3.267, 2.692) * sat((2.331 - abs(a - 3.19)) / 0.781)
  const noseWidth = 0.829 + 0.245 * bell(y - 18.61, 1.3) + 0.28 * sat((y - 20) / 3)
  const noseH = sample(bridge, nasalY, 1)
  // The wing folds over the opening. Its rounded sill turns upward
  // where the underside of the nose meets the outer plane.
  const arch = nasalY - 17.702 - 0.065 * (a - 0.85) - 0.054 * bell(a - 1.18, 0.306)
  const ellipse = ((a - 0.966) / 0.469) ** 2 + (arch / 0.174) ** 2
  const nostril = bell(ellipse, 0.809)
  const rim = bell(ellipse - 1.13, 0.676)
  let z = 0
  z += orbital * (-0.956 * bell(e - 1.224, 1.807) + 0.142 * bell(e + 1.05, 1.111))
  z += eye * 1.076 * bell(e - 0.619, 0.994) + 0.078 * bell(e + 0.333, 0.311) * orbital
  z -= eye * (0.173 * bell(e, 0.102) + 0.013 * bell(e - 1.367, 0.149))
  z += bell(a - 2.97, 2.85) * 0.365 * bell(b, 1.644)
  z += bell(a - 4.23, 2.31) * 0.483 * bell(y - 18.68, 2.04)
  z -= bell(a - 4.64, 1.69) * 0.11 * bell(y - 16.26, 1.93)
  const rounded = 1 + 0.263 * bell(nasalY - 18.18, 0.616)
  z +=
    0.909 * noseH * bell((a / noseWidth) ** rounded, 1) +
    1.099 * bell(a - 1.317, 0.572) * bell(nasalY - 18.021, 0.637)
  z -= 0.169 * bell(a - 1.816, 0.239) * bell(nasalY - 18.14, 0.51)
  z -= 0.329 * nostril
  z += 0.084 * rim - 0.079 * bell(nasalY - 17.297, 0.124) * bell(a - 0.71, 0.913)
  z += 0.289 * bell(a, 2.31) * bell(y - 16.25, 1.79)
  z += 0.067 * bell(a - 0.464, 0.21) * bell(y - 17.31, 0.37)
  z += mouth * (0.626 * bell(l - 0.31, 0.438) - 0.083 * bell(l, 0.101))
  z += 0.746 * bell(a * a, 3.245) * bell(l + 0.311, 0.36)
  z -= 0.127 * bell(a - 2.884, 0.384) * bell(l, 0.208)
  z -= 0.169 * bell(l + 0.891, 0.349) * bell(a, 1.925)
  z += 0.246 * bell(y - 13.06, 1.207) * bell(a, 2.66)
  const shade =
    (1 - 0.81 * eye * bell(e, 0.131)) *
    (1 - 0.088 * orbital * bell(e - 1.394, 1.915)) *
    (1 - 0.35 * sat(mouth * 2) * bell(l - 0.166, 0.31)) *
    (1 - 0.41 * sat(mouth * 3) * bell(l, 0.094)) *
    (1 - 0.294 * bell(a - 1.637, 0.25) * bell(nasalY - 17.74, 0.53)) *
    (1 - 0.939 * nostril) *
    (1 + 0.204 * rim) *
    (1 - 0.375 * bell(l + 0.875, 0.291) * bell(a, 2.127)) *
    (1 + 0.48 * bell(l + 0.334, 0.336) * bell(a * a, 3.521)) *
    (1 + 0.66 * eye * bell(e - 0.718, 0.738))
  return [z, shade]
}

function headPoint(phi: number, y: number): SurfacePoint {
  const w = sample(head, y, 1),
    f = sample(head, y, 2),
    back = sample(head, y, 3)
  const x = w * sin(phi),
    c = cos(phi),
    front = c > 0
  const [dz, shade] = front ? face(x, y) : [0, 1]
  const p = front ? pow(c, 0.661) : c
  const z = interp(back, f, (p + 1) * 0.5) + dz * sat(c * 2)
  return [x, y, z, shade * (0.41 + 0.59 * sat((y - 11.83) / 1.34))]
}
function maskDepth(x: number, y: number) {
  return headPoint(Math.asin(x / sample(head, y, 1)), y)[2]
}

function mask(s: Batch) {
  s.color(0x2b3340)
  // Allocate most samples to the front-facing features.
  s.surface(214, 185, (u, v) => {
    const t = u / 0.844 - 0.5
    const phi = u < 0.844 ? PI * t * (0.853 + 0.588 * t * t) : PI * (0.5 + (u - 0.844) / 0.156)
    // More contour rings around the nasal sill, eyelids and lip seam.
    const y =
      v < 0.129
        ? interp(11.45, 14.38, v / 0.129)
        : v < 0.787
          ? interp(14.38, 23.41, (v - 0.129) / 0.658)
          : interp(23.41, 31.98, (v - 0.787) / 0.213)
    return headPoint(phi, y)
  })
  for (const d of [-1, 1]) {
    s.color(0x11131b)
    const line: P[] = []
    for (let i = 0; i <= 16; i++) {
      const x = 1.309 + i * 0.255,
        y = eyeHeight(x)
      line.push([x * d, y, maskDepth(x, y) + 0.169])
    }
    s.sweep(line, (t) => 0.015 + 0.091 * pow(sin(PI * t), 0.63) * (1.15 - 0.4 * t), 7, 26)
    s.color(0x2b3340)
    // Continuous auricle, with turned helix, recessed bowl,
    // raised antihelix, narrowing lower lobe and copper attachment.
    const ear = [
      [15.49, 7.2, 0.04, 4.64, 4.39],
      [15.97, 7.2, 0.35, 4.88, 3.83],
      [16.72, 7.23, 0.68, 4.56, 3.1],
      [17.81, 7.48, 0.851, 4.33, 2.65],
      [19.3, 7.77, 1.087, 4.1, 2.47],
      [20.42, 7.92, 0.944, 3.97, 2.62],
      [20.96, 7.95, 0.65, 3.72, 2.81],
      [21.23, 7.9, 0.07, 3.38, 3.18],
    ]
    s.surface(40, 47, (u, v) => {
      const y = interp(15.49, 21.23, v)
      const outer = sin(TAU * u),
        r = outer * d,
        f = cos(TAU * u)
      const x = sample(ear, y, 1) + r * sample(ear, y, 2)
      const z = interp(sample(ear, y, 4), sample(ear, y, 3), 0.5 * (1 + f))
      const bowl = bell((r / 0.756) ** 2 + ((y - 19.11) / 1.637) ** 2, 0.795)
      const lip = bell((r / 0.76) ** 2 + ((y - 19.18) / 1.718) ** 2 - 1, 0.441)
      const arc = bell(r - 0.128 + 0.219 * bell(y - 19.51, 0.767), 0.297) * bell(y - 18.9, 1.23)
      const forward = sat(f * 3)
      return [
        d * (x + 0.042),
        y - 0.181 - 0.541 * bell(y - 15.54, 1.341),
        z - 0.829 + forward * (0.371 * lip - 0.561 * bowl + 0.488 * arc),
        1 + forward * (0.512 * lip - 0.45 * bowl + 0.361 * arc),
      ]
    })
  }
  for (let i = 0; i < s.pos.length; i += 3) {
    const y = s.pos[i + 1]
    // Lift the corners at the mandibular angle, leaving the chin low.
    const lift = 0.635 * sat((abs(s.pos[i]) - 2.12) / 3.24) * bell(y - 12.41, 1.22)
    s.pos[i] *= 0.752 * (1 + 0.042 * bell(y - 16.97, 6.53))
    s.pos[i + 1] = 14.16 + (y - 11.45) * 0.856 - 0.49 * sat((20.2 - y) / 7.1) + lift
    s.pos[i + 2] *= 0.804
    // Keep the crown and forehead fixed. Ease the jaw and cheeks back
    // toward the ears for the near frontal and oblique cameras.
    const chin = sat((26.63 - y) / 5.14)
    s.pos[i + 1] += 0.059 * chin
    s.pos[i + 2] -= 0.529 * chin * sat((s.pos[i + 2] - 3.22) / 3.21)
  }
}

const form: Section[] = [
  [0.02, 22.5, 11.2, -10.11],
  [1.8, 21.61, 10.82, -10.26],
  [4.2, 19.084, 10.12, -10.26],
  [5.59, 15.261, 9.57, -9.91],
  [6.46, 10.344, 8.03, -8.74],
  [7.23, 7.42, 6.77, -6.73],
  [9.28, 5.88, 5.46, -5.62],
  [11.27, 5.46, 5.19, -5.37],
  [13.45, 5.53, 5.28, -5.37],
  [15.38, 5.32, 5.23, -5.11],
  [18, 4.96, 5.59, -4.98],
]
function torsoPoint(angle: number, y: number): SurfacePoint {
  const x = sin(angle) * sample(form, y, 1),
    c = cos(angle),
    a = abs(x)
  const z = interp(sample(form, y, 3), sample(form, y, 2), 0.5 * (c + 1))
  // The throat flares into a broad clavicular shelf. Deltoid insertion
  // and sternum catch separate glints on either side of the midline.
  const neck =
    bell(a - y * 0.305, 1.43) * 0.434 * bell(y - 11.58, 4.49) +
    0.387 * bell(x, 0.572) * bell(y - 9.017, 3.911) -
    0.222 * bell(x, 0.881) * bell(y - 6.81, 0.796)
  const collar = 0.19 * bell(y - 0.071 * a - 5.38, 0.78) * bell(a - 6.28, 4.87)
  const chest =
    0.714 * bell(a - 7.81, 4.46) * bell(y - 2.59, 3.36) - 0.207 * bell(x, 1.58) * bell(y - 2.16, 2.99)
  const shoulder =
    0.96 * bell(a - 16.81, 3.27) * bell(y - 3.382, 2.39) -
    0.923 * bell(a - 14.571 + 0.394 * y, 0.958) * bell(y - 2.103, 3.21)
  return [x, y, z + sat(c * 2) * (neck + collar + chest + shoulder), 1 - 0.19 * sat((y - 9) / 6)]
}
function torso(s: Batch) {
  s.color(0x262d39)
  s.surface(162, 74, (u, v) => torsoPoint(TAU * u, interp(0.02, 18, v)))
  s.color(0x1e1f25)
  // Steel plinth.
  s.surface(96, 3, (u, v) => {
    const radius = v > 0.98 ? 0.72 : 1
    return [radius * 22.54 * sin(TAU * u), -0.015 + 0.23 * min(1, v * 2), radius * 10.88 * cos(TAU * u)]
  })
}

// The broad crest turns edge-on above each temple, unlike cylindrical
// tubes. Keep a transverse reference axis through the crown and bend each
// flattened arch back into one of the long locks at the nape.
function crest(s: Batch) {
  for (let index = -3; index <= 3; index++) {
    const d = Math.sign(index),
      i = abs(index)
    const x = d * [0, 2.063, 3.921, 5.594][i]
    const w = [1.086, 1.147, 1.261, 1.354][i]
    const front = [4.133, 3.975, 3.581, 3.244][i]
    const high = [33.438, 32.652, 30.384, 26.624][i] + d * 0.128
    const back = [11.38, 10.94, 9.51, 7.02][i]
    const strand: P[] = [
      [x * 0.77, high - 4.61, front - 0.81],
      [x * 0.87, high - 2.66, front],
      [x * 0.971, high - 0.62, front - 0.68],
      [x, high, front - 2.57],
      [x * 0.97, high - 0.27, -1.437],
      [x * 1.06, high - 1.68, -0.603 * back],
      [x * 1.088, 24.8 - i * 1.43, -0.926 * back],
      [x * 1.272, 13.85, -1.048 * back],
      [x * 1.449, 7.38, -1.072 * back],
      [x * 1.565, 0.81, -0.792 * back],
    ]
    const curve = new T.CatmullRomCurve3(strand.map((p) => new T.Vector3(...p)))
    const rows = 72
    const segments = s.fine ? rows : Math.round(rows * 0.33)
    const points = curve.getPoints(segments)
    const frames = points.map((_, j) => {
      const t = curve.getTangent(j / segments)
      const a = new T.Vector3(1, 0, 0).projectOnPlane(t).normalize()
      const b = new T.Vector3().crossVectors(t, a)
      return { a, b }
    })
    s.color([0x222a35, 0x252e39, 0x252b35, 0x212936][i])
    s.surface(
      20,
      rows,
      (u, v) => {
        const offset = Math.round(segments * v)
        const { a, b } = frames[offset],
          c = points[offset]
        const angle = TAU * u
        const groove = pow(0.5 + 0.5 * cos(4 * angle + 1.54 * v + 0.37 * sin(13 * v + i)), 3)
        const widen = (0.62 + 0.38 * sat(v * 8)) * (1 - 0.052 * groove)
        const power = 0.619 + 0.076 * min(1, i) + 0.151 * sat((v - 0.35) * 7)
        const across =
          widen *
          w *
          Math.sign(cos(angle)) *
          pow(abs(cos(angle)), power) *
          (1 + 0.323 * sat((v - 0.27) * 3.84))
        const depth =
          widen *
          Math.sign(sin(angle)) *
          pow(abs(sin(angle)), power) *
          (1.014 + 0.31 * sat((v - 0.42) * 4.2))
        const temple = bell(v - 0.24, 0.192)
        const rake = d * across * [0.106, 0.317, 0.431, 0.53][i]
        const arch = across * across * [0.109, 0.219, 0.235, 0.11][i]
        return [
          c.x + a.x * across + b.x * depth + d * 0.177 * temple,
          c.y + a.y * across + b.y * depth - temple * (rake + arch),
          c.z + a.z * across + b.z * depth,
          1 - 0.204 * groove,
        ]
      },
      true,
      'lock',
    )
  }
}

function hair(s: Batch) {
  s.color(0x232a34)
  s.ellipsoid([0, 22.67, -2.19], [6.76, 10.02, 7.09], 49, 28)
  s.ellipsoid([0, 10.3, -3.68], [8.64, 10.19, 8.02], 35, 22)
  crest(s)
  for (const d of [-1, 1]) {
    s.sweep(
      [
        [4.48 * d, 26.35, 2.58],
        [5.71 * d, 25.52, 2.47],
        [6.25 * d, 24.91, 1.91],
        [6.24 * d, 23.27, 0.816],
        [6.11 * d, 19.16, -0.84],
        [7.31 * d, 13.82, -2.71],
      ],
      (t) => 0.483 + 1.051 * pow(sin(PI * t), 0.58),
      18,
      38,
      3,
    )
    // One fluted mantle per side. Common cross-sections remove the
    // intersections that appeared where independent tubes hit the shoulder.
    // Height, inner x, outer x, front z, back z, outward lean of the ridge.
    const locks = [
      [0.71, 6.23, 10.75, 1.61, -4.71, 1.19],
      [3.19, 8.14, 12.77, 4.06, -5.12, 1.42],
      [5.44, 8.71, 14.12, 5.79, -5.31, 1.93],
      [6.47, 7.31, 13.45, 6.31, -6.02, 1.96],
      [7.2, 6.51, 12.17, 6.24, -6.73, 1.86],
      [8.95, 5.66, 10.013, 5.98, -7.63, 1.79],
      [11.47, 5.12, 9.83, 5.207, -8.47, 1.661],
      [13.64, 5.14, 9.176, 4.77, -9.32, 1.38],
      [15.63, 5.154, 9.35, 3.598, -8.99, 0.86],
      [18.36, 5.16, 8.821, 2.481, -8.42, 0.72],
      [20.63, 4.93, 8.54, 1.828, -7.69, 0.594],
      [22.7, 4.43, 7.751, 1.62, -7.03, 0.4],
      [25.13, 3.68, 6.55, 1.44, -5.77, 0.346],
      [27.57, 3.26, 5.74, 0.96, -4.92, 0.25],
      [29.8, 3.14, 4.23, -0.15, -2.56, 0.19],
    ]
    s.color(0x252c37)
    s.surface(112, 69, (u, v) => {
      const angle = d * TAU * u
      const y = interp(0.71, 29.8, v)
      const f = cos(angle),
        side = sin(angle)
      const front = sample(locks, y, 3),
        back = sample(locks, y, 4)
      const right = sample(locks, y, 2),
        left = sample(locks, y, 1)
      const phase =
        13 * angle +
        0.123 * y +
        1.356 * sin(0.416 * y + 0.736 * d + 2 * angle) +
        0.521 * sin(0.7 * y + 3 * angle)
      const groove = pow(0.5 + 0.5 * cos(phase), 2)
      const sideStrength = 1 + 0.863 * bell(side - 0.968, 0.356)
      const relief =
        sideStrength *
        (0.174 - 0.326 * groove + 0.089 * sin(8 * angle + 0.092 * y + 0.224 * d)) *
        sat(y / 3.4) *
        sat((27.21 - y) / 4.1)
      const width = 0.5 * (right - left)
      const lean = sample(locks, y, 5)
      const x =
        left +
        width +
        (width + relief) * Math.sign(side) * pow(abs(side), 0.684) +
        lean * (0.172 - 0.671 * f - 0.749 * sat(-f)) +
        0.497 * bell(y - 8.8, 1.91) * bell(side - 0.86, 0.25)
      const z = 0.5 * (front + back) + (0.5 * (front - back) + relief) * Math.sign(f) * pow(abs(f), 0.91)
      return [x * d, y, z, 1 - 0.287 * groove]
    })
  }
}

function ornaments(s: Batch, metal: Batch) {
  // Raised white mark following the forehead curvature.
  s.color(0xeef4fb)
  s.surface(
    15,
    18,
    (u, v) => {
      const y = 25.693 + 2.27 * v,
        x = (u * 2 - 1) * 0.681 * pow(1 - v, 0.746) * sqrt(sat(1 - ((0.206 - min(v, 0.206)) / 0.206) ** 2))
      const z = maskDepth(x / 0.752, 11.45 + (y - 14.16) / 0.856) * 0.804
      // With a 24-bit depth buffer, 400 m viewing distance and the
      // app's 92 mm near plane, adjacent depth bins span about 0.1 m.
      // Keep the contrasting mark clear of the stepped coarse forehead.
      return [x, y, z + (s.fine ? 0.048 : 0.201) + 0.034 * sin(PI * u)]
    },
    false,
    'native',
  )

  metal.color(0xc5cfd2)
  // Crescent, tips tapering away towards the sky.
  metal.surface(
    12,
    40,
    (u, v) => {
      const a = PI * (0.872 + 0.81 * v),
        w = pow(sin(v * PI), 1.18),
        r = 3.41 + 0.426 * w * cos(TAU * u)
      // The two horns sit at different depths. Splay the middle of
      // the arc forward so it clears the lock over the temple.
      return [
        8.322 + 0.055 * v + r * cos(a),
        32.366 - 1.766 * v - 0.737 * sin(v * PI) + r * sin(a),
        2.875 - 0.078 * v + 1.196 * sin(v * PI) + 0.224 * w * sin(TAU * u),
      ]
    },
    true,
    'native',
  )
  s.color(0x202430)
  s.sweep(
    [
      [4.992, 29.296, 4.134],
      [4.735, 29.718, 3.561],
      [4.513, 29.413, 2.374],
    ],
    0.119,
    8,
    8,
  )
  metal.color(0x916343)
  for (const d of [-1, 1]) {
    metal.surface(14, 48, (u, v) => {
      const a = TAU * v,
        r = 0.548 + (0.122 - 0.068 * cos(a)) * cos(TAU * u)
      return [
        d * (5.766 + r * sin(a)),
        16.489 + r * cos(a) * 1.119,
        3.505 + (0.122 - 0.075 * cos(a)) * sin(TAU * u) - 0.15 * cos(a),
        1 + 0.48 * bell(v - 0.5, 0.076),
      ]
    })
    metal.ellipsoid([d * 5.722, 17.18, 3.318], [0.11, 0.206, 0.215])
    // Narrow binding across the lower arc, visible in the west-side view.
    if (s.fine) {
      metal.color(0xa57a42)
      for (const k of [-1, 1]) {
        metal.surface(12, 4, (u, v) => {
          const a = PI + k * 0.423 + (v - 0.5) * 0.074
          const tube = 0.189 + 0.012 * sin(v * PI)
          const r = 0.548 + tube * cos(TAU * u)
          return [
            d * (5.766 + r * sin(a)),
            16.489 + r * cos(a) * 1.119,
            3.501 + tube * sin(TAU * u) - 0.15 * cos(a),
          ]
        })
      }
      metal.color(0x916343)
    }
  }
  s.color(0x49281b)
  for (const d of [-1, 1]) {
    const necklace: P[] = []
    // Sample the draped chain against the actual shoulder surface.
    for (let j = 0; j <= 20; j++) {
      const t = j / 20,
        x = 7.169 * t
      const y = 1.958 + 4.812 * pow(t, 1.58)
      const angle = Math.asin(x / sample(form, y, 1))
      const z = torsoPoint(angle, y)[2]
      necklace.push([d * x, y + 0.066, z + 0.115])
    }
    if (s.fine) {
      const curve = new T.CatmullRomCurve3(necklace.map((p) => new T.Vector3(...p)))
      for (const p of curve.getSpacedPoints(53)) s.ellipsoid([p.x, p.y, p.z], [0.109, 0.109, 0.103], 6, 4)
    }
    s.sweep(necklace, 0.066, 6, 37)
  }
  const pendantZ = torsoPoint(0, 1.71)[2] + 0.15
  s.color(0x827358)
  s.surface(10, 9, (u, v) => {
    const r = 0.019 + 0.126 * pow(v, 0.72)
    return [r * sin(TAU * u), 2.062 - 0.622 * v, pendantZ + r * cos(TAU * u)]
  })
}

function cobra(s: Batch) {
  s.color(0x242b35)
  s.sweep(
    [
      [-7.93, 8.83, 5.391],
      [-8.33, 7.02, 5.729],
      [-9.74, 6.93, 5.79],
      [-11.51, 6.612, 5.53],
      [-13.38, 5.997, 4.81],
      [-14.42, 5.07, 4.21],
      [-13.31, 4.93, 2.11],
    ],
    (t) => 0.522 + 0.081 * cos(PI * t) + 0.215 * bell(t - 0.735, 0.214),
    16,
    41,
  )
  const hood: Section[] = [
    [4.86, 0.167, 6.39, 5.41],
    [5.59, 0.511, 7.72, 5.32],
    [6.19, 0.611, 7.89, 5.37],
    [7.48, 0.836, 7.44, 5.04],
    [8.95, 0.928, 6.73, 4.41],
    [10.13, 1.351, 6.75, 4.39],
    [11.64, 2.08, 6.86, 5.18],
    [12.92, 2.336, 7.44, 5.72],
    [13.65, 2.139, 7.81, 6.08],
    [14.037, 1.514, 7.72, 6.37],
    [14.15, 0.041, 7.208, 6.922],
  ]
  s.surface(44, 43, (u, v) => {
    const y = interp(4.86, 14.15, v)
    const w = sample(hood, y, 1),
      c = cos(TAU * u)
    const x = sin(TAU * u) * w
    const z = interp(sample(hood, y, 3), sample(hood, y, 2), (1 + c) * 0.5)
    const roll = 0.316 * bell(y - 13.4, 1.478) * pow(abs(x) / 2.29, 2)
    const tongue = 0.111 * bell(y - 13.92, 0.171) * bell(x, 0.777)
    const lip = 0.048 * bell(y - 13.44, 0.08) * bell(x, 0.84)
    return [
      x - 8.132 - 0.17 * v * v + 0.129 * bell(y - 10.68, 2.67),
      y + 0.464 * v * v,
      z - 0.318 * v - 1.224 * v * v + roll + (tongue - lip) * sat(c * 2),
      1 - 0.174 * abs(x / 2.32),
    ]
  })
}

// Three frontal camera studies give a front lip about 9.5 m across.
// Keep the original drafting grid for the carved elements, terrace and rails.
// Transform its plan only. The steel body, fence and apron stay at full scale.
const pavilionZ = 25,
  planScale = 1.52,
  apronEnd = 64,
  rise = 0.103,
  treads = 6,
  railOffsets = [2.58, 3.18],
  markerX = -3.856,
  markerOffset = 5.572
/** Collision and standing height share the same local axes and stair dimensions. */
export function adiyogiHeight(x: number, z: number, detailed = true) {
  if (!detailed) return 0
  if (abs(x) > 40 || z < -16 || z > apronEnd) return 0
  for (let i = treads - 1; i >= 0; i--) {
    if (
      abs(x) / planScale <= (43 - 0.74 * i) / 2 &&
      abs(z - pavilionZ) / planScale <= (12.35 - 0.83 * i) / 2
    )
      return 0.045 + rise * (i + 1)
  }
  return 0.046
}

export function adiyogiBlocked(x: number, z: number, detailed = true) {
  if ((x / 23.2) ** 2 + (z / 13.2) ** 2 <= 1) return true
  if (!detailed) return Math.hypot(x, z - pavilionZ) < 1.44
  const dx = abs(x) / planScale,
    dz = (z - pavilionZ) / planScale
  if (dx < 5.41 && abs(dz) < 3.78) return true
  if (abs(x / planScale - markerX) < 0.398 && abs(dz - markerOffset) < 0.396) return true
  if (dz >= 3.78 && dz < 5.979 && railOffsets.some((a) => abs(dx - a) < 0.188)) return true
  if (abs(dz - 6.46) < 0.22 && dx > 0.325 && dx < 3.33) return true
  if (dz < 0.14 || dz > 6.38 || dx > 19.18) return false
  for (let i = 0; i < 6; i++)
    for (let j = -2; j < 3; j++) {
      if (abs(dx - 4.82 - 2.76 * i) < 0.48 && abs(dz - 3.23 - 1.29 * j) < 0.48) return true
    }
  return false
}

/** The pavilion is a silhouette-level interpretation. Its depth and offset
 * come from a frontal multi-view fit and a plan aspect assumption, not a survey. */
function forecourt(fine: boolean) {
  const f = new Forms()
  const z = pavilionZ,
    top = rise * treads + 0.044
  function fitFrom(first: number, matrix: T.Matrix4) {
    for (let i = first; i < f.group.children.length; i++) {
      const part = f.group.children[i] as T.Mesh
      part.updateMatrix()
      part.geometry.applyMatrix4(part.matrix.premultiply(matrix))
      part.position.set(0, 0, 0)
      part.quaternion.identity()
      part.scale.setScalar(1)
    }
  }
  function slim(first: number, x: number, z: number, s: number) {
    fitFrom(first, new T.Matrix4().makeScale(s, 1, s).setPosition(x * (1 - s), 0, z * (1 - s)))
  }
  const paving = surface('granite', 0xe5ecf6, 0.7)
  const bronze = surface('', 0x80694c, 0.37, 0.7)
  // Retain broad flat masonry faces but catch skylight on the dressed arrises.
  function dressed(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.011,
  ) {
    if (!fine) return f.box(m, x, y, z, w, h, d)
    const g = new RoundedBoxGeometry(w, h, d, 1, r)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 108)
      uv.setXY(i, (uv.getX(i) * (face === 0 ? d : w)) / 2.3, (uv.getY(i) * (face === 1 ? d : h)) / 2.3)
    }
    return f.add(g, m, x, y, z)
  }
  const stairs = surface('granite', 0xd7dbe2, 0.77)
  const roof = surface('granite', 0x686064, 0.69)
  const podium = surface('basalt', 0x938d90, 0.51)
  // Wide landing flanked by steps and regularly spaced low posts.
  for (let i = 0; i < treads; i++) {
    const h = (i + 1) * rise
    dressed(stairs, 0, h / 2 + 0.045, z, 43 - 0.74 * i, h, 12.35 - 0.83 * i, 0.009)
    dressed(roof, 0, h + 0.048, z + 5.9 - 0.415 * i, 6.2, 0.016, 0.34, 0.006)
  }
  f.box(podium, 0, top + 0.018, z, 10.2, 0.038, 7.48, 3.5)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      for (let j = -2; j < 3; j++) {
        const x = d * (4.82 + i * 2.76),
          zz = z + 3.23 + j * 1.29,
          h = adiyogiHeight(x * planScale, z + (zz - z) * planScale),
          first = f.group.children.length
        // Raised hood and two inward scrolls appear on the dressed
        // stone posts in the west view. Keep the carving in relief.
        dressed(paving, x, h + 0.326, zz, 0.39, 0.766, 0.4, 0.019)
        dressed(stairs, x, h + 0.736, zz, 0.428, 0.054, 0.438)
        if (fine) {
          f.box(roof, x, h + 0.687, zz, 0.392, 0.014, 0.405)
          f.box(stairs, x, h + 0.664, zz, 0.407, 0.034, 0.422)
          f.box(stairs, x, h + 0.032, zz, 0.472, 0.064, 0.466)
          f.box(stairs, x, h + 0.09, zz, 0.41, 0.041, 0.425)
          f.box(stairs, x, h + 0.479, zz + 0.205, 0.322, 0.328, 0.02)
          f.box(dark, x, h + 0.479, zz + 0.213, 0.316, 0.303, 0.012)
          f.box(paving, x, h + 0.479, zz + 0.216, 0.291, 0.287, 0.018)
          if (i < 4) {
            for (const side of [-1, 1]) {
              const points = [
                [0, 0.435],
                [0.083, 0.544],
                [0.06, 0.587],
                [0, 0.601],
              ]
              const cap = points.map(([u, v]) => new T.Vector3(x + side * u, h + v, zz + 0.234))
              f.add(new T.TubeGeometry(new T.CatmullRomCurve3(cap), 5, 0.011, 4), stairs)
              const coil = [
                [0.008, 0.471],
                [0.034, 0.402],
                [0.077, 0.374],
                [0.121, 0.41],
                [0.096, 0.447],
                [0.073, 0.427],
              ]
              const path = coil.map(([u, v]) => new T.Vector3(x + side * u, h + v, zz + 0.24))
              f.add(new T.TubeGeometry(new T.CatmullRomCurve3(path), 8, 0.016, 5), stairs)
            }
            f.ball(stairs, x, h + 0.529, zz + 0.229, 0.073, 0.063, 0.026, 7)
          }
        }
        slim(first, x, zz, 0.67)
      }
    // The outer rails continue past the landing down the side steps.
    for (const x of railOffsets) {
      const a = x * d
      const stations = [
        [-2.72, 0],
        [-1.22, 0],
        [0.28, 0],
        [1.78, 0],
        [3.28, 0],
        [4.047, 0],
        [4.93, 2],
        [5.584, 4],
      ]
      for (let i = 0; i < stations.length; i++) {
        const [along, steps] = stations[i]
        const zz = z + along
        const base = top - steps * rise
        f.post(bronze, a, base + 0.341, zz, 0.022, 0.683, 0.019, 8)
        if (fine) {
          f.box(stairs, a, base + 0.054, zz, 0.139, 0.116, 0.138)
          f.box(paving, a, base + 0.123, zz, 0.151, 0.031, 0.156)
          f.post(bronze, a, base + 0.147, zz, 0.051, 0.035, 0.031, 9)
          f.post(bronze, a, base + 0.646, zz, 0.027, 0.031, 0.031, 9)
        }
        f.post(bronze, a, base + 0.687, zz, 0.026, 0.014, 0.025, 8)
        if (i === 0) continue
        const [previous, back] = stations[i - 1]
        for (const level of [0.231, 0.422, 0.634]) {
          const r = level > 0.5 ? 0.015 : 0.009
          f.rod(bronze, [a, top - back * rise + level, z + previous], [a, base + level, zz], r, r, 7)
        }
      }
    }
    // The triangular railing sits in front of the steps in both front
    // photographs. Its center is open to keep the existing approach clear.
    const railZ = z + 6.46
    for (let i = 0; i < 3; i++) {
      const xx = d * (0.55 + i * 1.29)
      if (fine) {
        dressed(stairs, xx, 0.122, railZ, 0.147, 0.154, 0.151)
        f.box(paving, xx, 0.191, railZ, 0.163, 0.041, 0.164)
        f.box(paving, xx, 0.076, railZ, 0.171, 0.041, 0.181)
      }
      f.lathe(
        bronze,
        xx,
        0.046,
        railZ,
        [
          [0.062, 0],
          [0.062, 0.03],
          [0.031, 0.062],
          [0.018, 0.149],
          [0.018, 0.46],
          [0.029, 0.5],
          [0.017, 0.535],
          [0.009, 0.574],
        ],
        10,
      )
      if (i < 2) {
        for (const h of [0.231, 0.479])
          f.rod(bronze, [xx, h, railZ], [xx + 1.29 * d, h, railZ], 0.012, 0.012, 6)
        if (fine)
          for (const k of [0.25, 0.75]) {
            const cx = xx + 1.29 * k * d
            for (const side of [-1, 1])
              f.rod(bronze, [cx + side * 0.097, 0.231, railZ], [cx, 0.479, railZ], 0.009, 0.009, 6)
          }
      }
    }
    for (const zz of [z + 1.19, z - 1.19]) {
      const x = d * 2.16,
        first = f.group.children.length
      dressed(stairs, x, top + 0.164, zz, 0.55, 0.32, 0.53, 0.031)
      dressed(paving, x, top + 0.89, zz, 0.306, 1.26, 0.297, 0.044)
      f.box(bronze, x, top + 0.34, zz, 0.42, 0.085, 0.41)
      dressed(paving, x, top + 1.465, zz, 0.48, 0.14, 0.43, 0.032)
      dressed(stairs, x, top + 1.564, zz, 0.72, 0.094, 0.63, 0.024)
      if (fine) {
        dressed(stairs, x, top + 0.094, zz, 0.59, 0.117, 0.57, 0.022)
        f.box(dark, x, top + 0.23, zz, 0.558, 0.031, 0.532)
        f.box(stairs, x, top + 0.382, zz, 0.394, 0.054, 0.383)
        f.box(paving, x, top + 1.39, zz, 0.39, 0.06, 0.38)
        f.box(bronze, x, top + 1.52, zz, 0.63, 0.032, 0.61)
      }
      if (fine) {
        for (const direction of [-1, 1]) {
          dressed(stairs, x, top + 0.882, zz + direction * 0.144, 0.19, 0.88, 0.031)
          dressed(stairs, x + direction * 0.151, top + 0.882, zz, 0.026, 0.88, 0.19)
          f.box(dark, x, top + 0.882, zz + direction * 0.159, 0.149, 0.824, 0.003)
          f.box(paving, x, top + 0.882, zz + direction * 0.161, 0.136, 0.811, 0.006)
          f.box(bronze, x, top + 0.882, zz + direction * 0.168, 0.007, 0.786, 0.012)
        }
        // A shield with a central boss and curling edges is visible on
        // the two lower plinths. The fine iconography remains uncertain.
        if (zz > z) {
          const carving = new T.PlaneGeometry(0.312, 0.278, 24, 23)
          const pos = carving.attributes.position
          for (let k = 0; k < pos.count; k++) {
            const u = pos.getX(k) / 0.156,
              v = pos.getY(k) / 0.139
            const a = abs(u),
              radius = sqrt(u * u + v * v)
            const angle = Math.atan2(u, v)
            const petals = bell(radius - 0.68 - 0.116 * cos(angle * 8), 0.138)
            const border = bell(radius - 0.884, 0.093)
            const spiral = bell(sqrt((a - 0.287) ** 2 + (v - 0.192) ** 2) - 0.22, 0.118)
            const mid = bell(u, 0.144) * bell(v - 0.023, 0.409)
            const flare = bell(v + 0.126 - 0.388 * a, 0.112) * bell(a, 0.421)
            const lip = bell(v + 0.332 + 0.069 * cos(9 * u), 0.119) * bell(u, 0.441)
            const height =
              0.037 * border + 0.03 * spiral + 0.046 * mid + 0.036 * flare + 0.027 * lip + 0.031 * petals
            pos.setZ(k, (0.037 * bell(radius, 0.59) + height) * sat(7 * (1 - radius)))
          }
          carving.computeVertexNormals()
          f.add(carving, stairs, x, top + 0.23, zz + 0.273)
          f.box(paving, x, top + 0.23, zz + 0.26, 0.325, 0.285, 0.025)
        }
        for (const offset of [0.423, 1.363]) dressed(stairs, x, top + offset, zz, 0.353, 0.052, 0.345)
      }
      slim(first, x, zz, 0.75)
    }
    f.lathe(
      bronze,
      d * 1.34,
      top + 0.04,
      z + 1.42,
      [
        [0.14, 0],
        [0.14, 0.03],
        [0.051, 0.1],
        [0.027, 0.29],
        [0.13, 0.34],
        [0.12, 0.37],
        [0.025, 0.39],
        [0.01, 0.47],
      ],
      12,
    )
  }
  // Western stair marker is visible in both the daylight west view
  // and the dated January view. The smaller body text is unresolved.
  {
    const x = markerX,
      zz = z + markerOffset
    const h = adiyogiHeight(x * planScale, z + (zz - z) * planScale)
    const marker = surface('', 0x182627, 0.584, 0.11)
    const folded = new T.Shape()
    folded.moveTo(-0.087, 0.104)
    folded.lineTo(-0.087, 1.137)
    folded.bezierCurveTo(-0.087, 1.329, 0.087, 1.329, 0.087, 1.137)
    folded.lineTo(0.087, 0.104)
    folded.lineTo(0.069, 0.104)
    folded.lineTo(0.069, 1.137)
    folded.bezierCurveTo(0.069, 1.297, -0.069, 1.297, -0.069, 1.137)
    folded.lineTo(-0.069, 0.104)
    folded.closePath()
    const panel = new T.ExtrudeGeometry(folded, {
      depth: 0.374,
      bevelSize: 0.004,
      bevelThickness: 0.003,
      bevelSegments: 1,
      curveSegments: fine ? 11 : 4,
    })
    f.add(panel, marker, x - 0.187, h, zz).rotation.y = PI / 2
    for (const d of [-1, 1]) {
      dressed(stairs, x + 0.131 * d, h + 0.063, zz, 0.091, 0.123, 0.227)
      f.box(bronze, x + 0.131 * d, h + 0.13, zz, 0.046, 0.015, 0.204)
    }
    if (fine) {
      // Oval cartouche above the legible heading. Each letter is
      // constructed from short strokes on the face of the curved stand.
      f.ball(bronze, x, h + 1.072, zz + 0.096, 0.087, 0.092, 0.011, 18)
      f.ball(paving, x, h + 1.073, zz + 0.101, 0.056, 0.059, 0.012, 18)
      for (const d of [-1, 1]) {
        const arc = [
          [0.121, 1.031],
          [0.093, 1.114],
          [0.039, 1.163],
          [0, 1.165],
        ]
        const path = arc.map(([u, v]) => new T.Vector3(x + d * u, h + v, zz + 0.096))
        f.add(new T.TubeGeometry(new T.CatmullRomCurve3(path), 9, 0.003, 5), gold)
      }
      const heading = 'YOGESHWAR LINGA'
      const glyphs: Record<string, string> = {
        Y: '002240 2224',
        O: '103041433414030110',
        G: '401001031434444222',
        E: '40000444 0232',
        S: '400002424404',
        H: '0004 4044 0242',
        W: '0004224440',
        A: '042044 1232',
        R: '040030414202 2244',
        L: '000444',
        I: '0040 2024 0444',
        N: '04004440',
      }
      for (const [i, letter] of [...heading].entries()) {
        if (letter === ' ') continue
        const center = x + (i - 7) * 0.0217
        for (const stroke of glyphs[letter].split(' ')) {
          const pt = (k: number) => [
            center + (Number(stroke[k]) - 2) * 0.00381,
            h + 0.882 - Number(stroke[k + 1]) * 0.0071,
            zz + 0.094,
          ]
          for (let j = 2; j < stroke.length; j += 2) f.rod(gold, pt(j - 2), pt(j), 0.00151, 0.00151, 5)
        }
      }
      f.box(bronze, x, h + 0.823, zz + 0.094, 0.296, 0.003, 0.002)
    }
  }
  // Broad flat cornice, low cap and finial. Wall treatments remain schematic.
  dressed(dark, 0, top + 1.675, z, 5.65, 0.104, 3.36)
  dressed(bronze, 0, top + 1.742, z, 5.94, 0.046, 3.69)
  dressed(roof, 0, top + 1.785, z, 6.3, 0.06, 3.96)
  if (fine) {
    // Recessed downlights on the lower beam, visible in sojourn-adiyogi.
    for (let i = -6; i <= 6; i++) {
      f.post(bronze, 0.411 * i, top + 1.57, z + 1.511, 0.047, 0.019, 0.047, 12)
      f.post(gold, 0.411 * i, top + 1.557, z + 1.511, 0.033, 0.011, 0.033, 10)
    }
    // The fascia splays out from the stone beam to the outer metal lip.
    for (const d of [-1, 1]) {
      f.box(dark, 0, top + 1.683, z + 1.82 * d, 5.95, 0.047, 0.375).rotation.x = -0.34 * d
      f.box(dark, 2.959 * d, top + 1.683, z, 0.351, 0.047, 3.82).rotation.z = 0.34 * d
      f.box(bronze, 0, top + 1.754, z + 1.979 * d, 6.276, 0.032, 0.028)
      f.box(bronze, d * 3.139, top + 1.754, z, 0.028, 0.032, 3.96)
      dressed(roof, 0, top + 1.586, z + d * 1.18, 5.009, 0.073, 0.157)
    }
  }
  if (fine) {
    // The dated study resolves seven spaced gilt marks on the front
    // fascia. Their symbols are too small to identify. Each is a pair
    // of rounded relief strokes on the inward-sloping bronze sheet.
    const fascia = surface('', 0x886741, 0.49, 0.58)
    for (const d of [-1, 1]) {
      f.box(fascia, 0, top + 1.865, z + d * 1.917, 6.191, 0.261, 0.045).rotation.x = -0.516 * d
      f.box(fascia, 0, top + 1.972, z + d * 1.855, 6.141, 0.025, 0.055)
      f.box(fascia, d * 3.079, top + 1.865, z, 0.045, 0.261, 3.84).rotation.z = 0.516 * d
    }
    for (let i = -3; i <= 3; ++i) {
      const cx = i * 0.834
      const point = (x: number, y: number) => [cx + x, top + 1.863 + y, z + 1.945 - y * 0.574]
      for (const d of [-1, 1]) {
        const design = [
          [0, -0.049],
          [d * 0.046, -0.049],
          [d * 0.054, -0.01],
          [d * 0.02, 0.019],
          [d * 0.041, 0.049],
        ]
        for (let j = 1; j < design.length; j++) {
          const a = design[j - 1],
            b = design[j]
          f.rod(gold, point(a[0], a[1]), point(b[0], b[1]), 0.007, 0.007, 6)
        }
      }
      f.rod(gold, point(0, -0.053), point(0, 0.064), 0.011, 0.004, 7)
    }
    for (let i = -20; i <= 20; i++) f.box(roof, i * 0.135, top + 1.601, z, 0.07, 0.055, 3.31)
  }
  f.lathe(
    surface('granite', 0xce8a7b, 0.55, 0.16),
    0,
    top + 1.809,
    z,
    [
      [0.872, 0],
      [0.878, 0.043],
      [0.831, 0.076],
      [0.796, 0.143],
      [0.696, 0.287],
      [0.573, 0.389],
      [0.352, 0.495],
      [0.177, 0.534],
      [0, 0.55],
    ],
    28,
  ).scale.y = 1.475
  f.lathe(
    gold,
    0,
    top + 2.583,
    z,
    [
      [0.086, 0],
      [0.082, 0.055],
      [0.072, 0.083],
      [0.071, 0.14],
      [0.067, 0.168],
      [0.052, 0.199],
      [0.028, 0.219],
      [0, 0.226],
    ],
    15,
  ).scale.y = 1.34
  // The low screen rises slightly over the central figure in sojourn-adiyogi.
  const wallStart = f.group.children.length
  const contour = new T.Shape()
  contour.moveTo(-1.89, 0)
  contour.lineTo(1.89, 0)
  contour.lineTo(1.89, 0.93)
  contour.lineTo(0.54, 0.93)
  contour.bezierCurveTo(0.22, 0.93, 0.19, 1.107, 0, 1.107)
  contour.bezierCurveTo(-0.19, 1.107, -0.22, 0.93, -0.54, 0.93)
  contour.lineTo(-1.89, 0.93)
  contour.closePath()
  const screen = new T.ExtrudeGeometry(contour, {
    depth: 0.219,
    steps: 1,
    bevelSize: 0.018,
    bevelThickness: 0.02,
    bevelSegments: 1,
    curveSegments: 8,
  })
  f.add(screen, surface('granite', 0xb3956d, 0.48, 0.39), 0, top + 0.046, z - 1.261)
  if (fine) {
    const crown = contour.getPoints(9).slice(2, -1)
    for (let k = 1; k < crown.length; k++) {
      const a = crown[k - 1],
        b = crown[k]
      f.rod(
        bronze,
        [a.x, top + 0.041 + a.y, z - 1.018],
        [b.x, top + 0.041 + b.y, z - 1.018],
        0.015,
        0.015,
        6,
      )
    }
  }
  fitFrom(wallStart, new T.Matrix4().makeScale(0.963, 0.83, 1).setPosition(0, top * 0.17, 0))
  f.box(stairs, 0, top + 0.049, z, 3.3, 0.082, 1.5)
  f.lathe(
    dark,
    0,
    top + 0.038,
    z + 2.64,
    [
      [0.2, 0],
      [0.24, 0.065],
      [0.39, 0.14],
      [0.396, 0.164],
      [0.368, 0.168],
      [0.18, 0.074],
      [0.02, 0.063],
    ],
    18,
  )
  const lingaStart = f.group.children.length
  f.post(bronze, 0, top + 0.215, z, 0.611, 0.12, 0.51)
  f.lathe(
    surface('granite', 0x51525a, 0.25, 0.046),
    0,
    top + 0.265,
    z,
    [
      [0.44, 0],
      [0.46, 0.07],
      [0.34, 0.128],
      [0.316, 0.161],
      [0.31, 0.367],
      [0.301, 0.481],
      [0.277, 0.61],
      [0.237, 0.685],
      [0.191, 0.739],
      [0.114, 0.785],
      [0.046, 0.802],
      [0, 0.805],
    ],
    32,
  )
  f.post(bronze, 0, top + 0.481, z, 0.319, 0.028, 0.319, 32)
  slim(lingaStart, 0, z, 0.426)
  fitFrom(lingaStart, new T.Matrix4().makeScale(1, 0.47, 1).setPosition(0, top * 0.53, 0))
  if (fine) {
    // Seven low-relief figures across the back. Only count, placement
    // and the broad seated forms are resolved in the 2024 photograph.
    const patina = surface('', 0x3f3223, 0.52, 0.61)
    const robe = new T.Shape()
    robe.moveTo(-0.032, 0.393)
    robe.bezierCurveTo(-0.071, 0.374, -0.118, 0.375, -0.108, 0.324)
    robe.bezierCurveTo(-0.103, 0.267, -0.056, 0.23, -0.062, 0.163)
    robe.bezierCurveTo(-0.07, 0.101, -0.191, 0.159, -0.216, 0.081)
    robe.bezierCurveTo(-0.231, 0.015, -0.108, 0.001, 0, 0.019)
    robe.bezierCurveTo(0.108, 0.001, 0.231, 0.015, 0.216, 0.081)
    robe.bezierCurveTo(0.191, 0.159, 0.07, 0.101, 0.062, 0.163)
    robe.bezierCurveTo(0.056, 0.23, 0.103, 0.267, 0.108, 0.324)
    robe.bezierCurveTo(0.118, 0.375, 0.071, 0.374, 0.032, 0.393)
    robe.closePath()
    const casting = new T.ExtrudeGeometry(robe, {
      depth: 0.027,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 4,
    })
    for (let i = -3; i <= 3; ++i) {
      const x = 0.489 * i,
        base = top + 0.139,
        plane = z - 1.009
      const start = f.group.children.length
      const lean = [0.007, -0.006, 0.012, 0, 0.002, -0.007, 0.012][i + 3]
      const raised = i === 1,
        folded = i === -1 || i === 3
      f.add(casting.clone(), patina, x, base, plane)
      f.ball(patina, x + lean, base + 0.439, plane + 0.015, 0.057, 0.085, 0.044, 10)
      f.ball(patina, x + lean + 0.003, base + 0.519, plane + 0.009, 0.027, 0.029, 0.027, 8)
      // Raised ridges flank the shoulders and the crossed legs. These
      // narrow elements pick up a copper reflection in raking light.
      for (const d of [-1, 1]) {
        const trace = (coordinates: number[][], r: number, m: T.Material, depth = 0.041) => {
          const points = coordinates.map(([u, v]) => new T.Vector3(x + d * u, base + v, plane + depth))
          f.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 8, r, 5), m)
        }
        const elbow = 0.121 + 0.01 * sin(i * 2.7)
        const arm = raised
          ? [
              [0.071, 0.349],
              [0.121, 0.493],
              [0.094, 0.573],
              [0, 0.624],
            ]
          : folded
            ? [
                [0.091, 0.342],
                [elbow, 0.249],
                [0.093, 0.17],
                [0, 0.157],
              ]
            : [
                [0.09, 0.343],
                [elbow, 0.262],
                [0.141, 0.173],
                [0.181, 0.105],
              ]
        trace(arm, 0.018, patina)
        trace(
          [
            [0.169, 0.104],
            [0.097, 0.074],
            [0.024, 0.046],
            [-0.063, 0.079],
          ],
          0.017,
          bronze,
          0.049,
        )
        trace(
          [
            [0.168, 0.113],
            [0.109, 0.115],
            [0.042, 0.091],
            [0.021, 0.077],
          ],
          0.011,
          patina,
          0.06,
        )
        trace(
          [
            [0.047, 0.39],
            [0.078, 0.335],
            [0.044, 0.28],
            [0, 0.243],
          ],
          0.007,
          bronze,
          0.042,
        )
        if ((i + d) % 2 !== 0)
          trace(
            [
              [0.066, 0.343],
              [0.038, 0.233],
              [-0.061, 0.139],
            ],
            0.009,
            bronze,
            0.043,
          )
      }
      const scale = raised ? 0.901 : 0.908 + 0.019 * sin(4.831 * i)
      fitFrom(start, new T.Matrix4().makeScale(1, scale, 1).setPosition(0, base * (1 - scale), 0))
    }
    dressed(bronze, 0, top + 0.107, z - 0.941, 3.63, 0.054, 0.185)
    dressed(dark, 0, top + 0.052, z - 0.933, 3.691, 0.091, 0.216)
    // Low lamp standards align with the two gaps either side of the
    // central figure, separate from the larger lamps at the front.
    for (const side of [-1, 1]) {
      f.lathe(
        bronze,
        side * 0.785,
        top + 0.082,
        -0.726 + z,
        [
          [0.093, 0],
          [0.086, 0.032],
          [0.029, 0.072],
          [0.021, 0.217],
          [0.051, 0.264],
          [0.084, 0.302],
          [0.041, 0.309],
          [0, 0.312],
        ],
        12,
      )
      f.ball(gold, side * 0.785, top + 0.41, z - 0.726, 0.019, 0.043, 0.015, 8)
      const arch = [
        [0.066, 0.17],
        [0.138, 0.291],
        [0.117, 0.366],
        [0.063, 0.422],
        [0, 0.427],
      ]
      const points = arch.map(([u, v]) => new T.Vector3(side * u, top + v, z + 2.633))
      f.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 9, 0.016, 6), gold)
      f.ball(gold, side * 0.105, top + 0.247, z + 2.667, 0.026, 0.036, 0.018, 8)
    }
    f.ball(gold, 0, top + 0.43, z + 2.64, 0.032, 0.045, 0.025, 8)
    // The open offering bowl sits on a stepped foot in front of the posts.
    f.lathe(
      bronze,
      0,
      top + 0.03,
      z + 2.64,
      [
        [0.238, 0],
        [0.25, 0.019],
        [0.221, 0.043],
        [0.172, 0.049],
        [0.179, 0.068],
        [0.386, 0.128],
        [0.404, 0.148],
        [0.395, 0.164],
        [0.352, 0.165],
      ],
      32,
    )
    f.lathe(
      bronze,
      0,
      top + 0.117,
      z + 2.64,
      [
        [0.095, 0],
        [0.142, 0.032],
        [0.144, 0.048],
        [0.104, 0.062],
        [0.046, 0.102],
        [0.023, 0.228],
        [0.039, 0.245],
        [0.034, 0.253],
        [0, 0.276],
      ],
      18,
    )
  }
  // Apply the fit before merging so the painted foot shadows and the
  // traversable steps use identical world coordinates. Keep stone risers
  // and the column clearances independent of the horizontal estimate.
  const plan = new T.Matrix4().makeScale(planScale, 1, planScale).setPosition(0, 0, z * (1 - planScale))
  fitFrom(0, plan)
  // In the registered walk view paving fills the low edge of the frame.
  // Use a short overlap with the promenade so the surface has no gap.
  f.box(paving, 0, -0.024, (apronEnd - 16) / 2, 80, 0.14, apronEnd + 16, 3.1)
  // Fine, irregular stem profiles against the lower edge of the bust
  // are visible from the west and in the January photograph.
  if (fine) {
    let previous: number[] | undefined
    for (let i = -85; i <= 85; i++) {
      const a = (i * PI) / 174,
        x = 23.12 * sin(a),
        zz = 12.57 * cos(a)
      const tilt = 0.041 * sin(3.67 * i) + 0.101 * sin(1.49 * i)
      const height = 1.061 + 0.106 * sin(1.41 * i) + 0.074 * cos(2.816 * i)
      const joint = [x + tilt * 0.23, 0.711 + 0.056 * cos(0.452 * i), zz]
      const tip = [x + tilt, height, zz]
      f.rod(black, [x, 0.043, zz], joint, 0.014, 0.012, 4)
      f.rod(black, joint, tip, 0.012, 0.011, 4)
      f.lathe(
        black,
        tip[0],
        tip[1] - 0.026,
        zz,
        [
          [0.011, 0],
          [0.046, 0.075],
          [0.038, 0.115],
          [0.016, 0.133],
        ],
        5,
      )
      if (previous) f.rod(black, previous, joint, 0.009, 0.009, 4)
      previous = joint
    }
  }
  const result = f.finish()
  result.add(
    shade(0, 0, 64, 35, 0.62, 0.053),
    shade(0, z, planScale * 10, planScale * 6, 0.59, top + 0.062),
  )
  result.name = detailedName
  return result
}

function model(fine: boolean, proxy?: T.BufferGeometry) {
  const group = new T.Group()
  group.name = 'Adiyogi'
  const sculpture = new Batch(fine)
  mask(sculpture)
  torso(sculpture)
  hair(sculpture)
  const metal = new Batch(fine)
  ornaments(sculpture, metal)
  cobra(sculpture)
  // Height corrections from the eye-level frontal study. The crown and footprint are fixed.
  for (const batch of [sculpture, metal]) {
    for (let i = 1; i < batch.pos.length; i += 3) {
      const y = batch.pos[i]
      batch.pos[i] +=
        1.15 * sat(y / 5) * sat((33.4 - y) / 3.4) + 0.48 * sat((y - 15) / 4) * sat((32.21 - y) / 3.92)
    }
  }
  const height = 112 * 0.3048
  let maxY = 0
  for (let i = 1; i < sculpture.pos.length; i += 3) maxY = max(maxY, sculpture.pos[i])
  for (const batch of [sculpture, metal]) {
    for (let i = 1; i < batch.pos.length; i += 3) batch.pos[i] *= height / maxY
  }
  const adornment = metal.mesh('Adiyogi • ornaments', 0.323, 0.83)
  const bust = sculpture.mesh('Adiyogi • steel', 0.364, 0)
  // The far tier is also the depth proxy. Sample both sets of normals
  // against it to keep the shading in agreement across the LOD boundary.
  bust.geometry.setAttribute('steelCone', exposure(bust.geometry, proxy ?? bust.geometry))
  adornment.geometry.setAttribute(
    'steelCone',
    new T.BufferAttribute(new Float32Array((metal.pos.length / 3) * 4), 4),
  )
  group.add(adornment, bust)
  group.add(forecourt(fine))
  return { group, proxy: bust.geometry }
}

// Approximate the warm pavilion and blue fill seen in kovai-front. Analytic
// falloff avoids adding point lights to distant structures or comparison eras.
function lighting(root: T.Group, intensity: { value: number }) {
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return
    const material = (mesh.material = mesh.material.clone())
    const steel = mesh.name.startsWith('Adiyogi')
    material.customProgramCacheKey = () => (steel ? 'coated-steel' : 'pavilion-wash')
    material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.bustLamp = intensity
      if (steel) return coatSteel(shader)
      shader.vertexShader =
        'varying vec3 plazaP; varying vec3 plazaN;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n plazaP=position; plazaN=normal;',
        )
      const wash = `
        float dz=(q.z-${pavilionZ.toFixed(1)})/${planScale};
        q.x/=${planScale};
        vec2 p=vec2(q.x,dz);
        float falloff=exp(-.193*dot(p,p));
        float lamp=exp(-2.9*length(p-vec2(1.34,1.42)));
        float pillar=exp(-1.92*length(p-vec2(2.16,1.19)));
        float indirect=.25*exp(-.13*abs(dz)-.18*q.x);
        float pool=(1.71*falloff+3.22*lamp+2.26*pillar)*smoothstep(.01,.69,q.y);
        pool*=1.-smoothstep(2.25,2.56,q.y);
        vec3 blue=vec3(.051,.098,.23)*(.51+.49*abs(plazaN.y));
        vec3 amber=vec3(1.,.52,.18)*(indirect+pool);
        float dx=q.x-.411*min(6.,floor(q.x/.411+.5));
        float spotDistance=length(vec2(dx,dz-1.511));
        float recessed=exp(-18.*abs(q.y-2.219));
        float lampBank=exp(-6.*abs(dz-1.511))*smoothstep(1.84,2.213,q.y);
        lampBank*=1.-smoothstep(2.25,2.39,q.y);
        amber+=vec3(1.,.442,.089)*(lampBank*1.31+recessed*exp(-14.*spotDistance)*3.7);
        // Reflected lamp pool on the bronze screen and at the central bowl.
        float screen=exp(-8.4*abs(dz+1.018))*smoothstep(.776,.955,q.y)*(1.-smoothstep(1.459,1.732,q.y));
        float wick=exp(-26.*length(vec3(q.x,q.y-1.055,dz-2.64)));
        wick+=exp(-34.*length(vec3(q.x-1.34,q.y-1.174,dz-1.42)));
        amber+=vec3(1.,.51,.072)*screen*(1.89+2.07*exp(-2.27*q.x));
        outgoingLight+=night*vec3(2.61,1.19,.293)*wick;
        outgoingLight+=night*vec3(2.4,1.41,.61)*recessed*(1.-smoothstep(.019,.046,spotDistance));
        // Diffuse sky and indirect earth bounce soften the canopy shadow.
        float inside=exp(-.157*dot(p,p));
        float occlusion=1.-.54*inside*(1.-smoothstep(.69,.86,q.y));
        float postContact=exp(-12.*length(max(abs(vec2(p.x,abs(p.y))-vec2(2.16,1.19))-vec2(.214,.206),vec2(0.))));
        float closeLamp=exp(-17.*max(0.,length(p-vec2(1.34,1.42))-.131));
        float bowl=exp(-8.2*max(0.,length(p-vec2(0.,2.64))-.156));
        vec2 rail=vec2(.55+1.29*clamp(floor((q.x+.095)/1.29),0.,2.),6.46);
        float railAO=exp(-17.*max(0.,length(p-rail)-.069));
        float plinthContact=exp(-9.*length(max(abs(p)-vec2(1.65,.75),vec2(0.))));
        float floorAO=1.-min(.84,.76*postContact+.78*plinthContact+.81*closeLamp+.7*bowl+.8*railAO)*(1.-smoothstep(.7,.87,q.y));
        float insideRoof=1.-smoothstep(-.25,1.09,max(q.x-2.82,abs(dz)-1.59));
        float overhead=insideRoof*smoothstep(.8,2.26,q.y)*(1.-smoothstep(2.25,2.45,q.y));
        float canopyContact=mix(1.,.38,overhead);
        float shaftAO=exp(-12.*abs(q.y-1.081))+exp(-8.5*abs(q.y-2.038));
        canopyContact*=1.-.53*shaftAO*postContact;
        float ledgeAO=1.-.35*exp(-13.*abs(q.y-2.246))*smoothstep(.7,1.,abs(plazaN.y));
        float stepAO=1.-.34*exp(-28.*abs(mod(abs(dz)-4.1+.2075,.415)-.2075))*smoothstep(4.1,4.18,abs(dz))*(1.-smoothstep(6.18,6.19,abs(dz)));
        // Irregularity of adjacent stone flags and a narrow, filtered mortar line.
        vec2 flag=vec2(plazaP.x/1.16+floor(dz/.785+.5)*.5,dz/.785);
        vec2 joint=abs(fract(flag)-.5);
        float jointDistance=min(joint.x,joint.y);
        float width=max(.001,fwidth(jointDistance));
        float seam=1.-smoothstep(.001,.003+width,jointDistance);
        float variation=.904+.192*fract(sin(dot(floor(flag+.5),vec2(23.4,54.7)))*458.769);
        float joints=mix(1.,variation*(1.-.24*seam/(1.+41.*width)),(1.-smoothstep(.66,.72,q.y))*max(0.,plazaN.y));
        float shadow=exp(-.76*max(0.,q.y-.04)*10.)*exp(-.036*pow(max(0.,q.x-21.),2.));
        float foot=exp(-3.71*max(0.,abs(dz)-6.04));
        float inset=min(1.,abs(q.x-4.82-2.76*clamp(floor((q.x-3.44)/2.76),0.,5.)));
        float row=clamp(floor((dz-2.585)/1.29),-2.,2.);
        vec2 toBollard=abs(vec2(inset,dz-3.23-1.29*row));
        float stepContact=exp(-9.7*length(max(vec2(0.),toBollard-vec2(.127,.14))));
        float stair=1.-.67*stepContact*(1.-smoothstep(.651,.823,q.y+max(0.,row)*.206));
        outgoingLight*=occlusion*(1.-.48*foot*shadow)*stair*floorAO*ledgeAO*stepAO*joints*canopyContact;
        // Sky strip reflected in the dark bronze railings. The broad, cooler
        // reflection keeps the metal separate from the rough granite.
        vec3 V=normalize(vViewPosition);
        vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        float reflectedSky=smoothstep(-.165,.235,R.y);
        float edge=pow(1.-clamp(dot(normal,V),0.,1.),3.);
        vec3 skyStrip=mix(vec3(.015,.011,.01),vec3(.092,.124,.166),reflectedSky);
        vec3 incident=skyStrip*(.21+1.12*edge)*(.7+.3*max(0.,plazaN.y));
        outgoingLight+=incident*(1.-night)*(.074+.58*metalness)*canopyContact*floorAO;
        // Soft reflection from the narrow, open sides on the polished oval.
        if (roughness < .28) {
          float opening=exp(-14.*abs(R.y-.036))*smoothstep(.28,.79,abs(R.x));
          float sheen=pow(max(0.,dot(R,normalize(vec3(-.86,.19,.47)))),16.);
          vec3 surrounding=mix(vec3(.21,.28,.38),vec3(1.,.56,.25),night);
          outgoingLight+=surrounding*((.17+.48*edge)*opening+.023+.136*sheen);
        }
        outgoingLight*=mix(vec3(.79,.88,.99),vec3(1.),night);
        // Successive shallow chevrons seen in kovai-walk. Inlay and the
        // field of flagstones meet in one plane, filtered at pixel scale.
        float line=plazaP.z-.34*abs(plazaP.x);
        float band=abs(mod(line-35.45+1.125,2.25)-1.125);
        float footprint=min(.17,.52*fwidth(line));
        float inlay=1.-smoothstep(max(0.,.085-footprint),.097+footprint,band);
        float apron=(1.-smoothstep(.05,.08,q.y))*smoothstep(34.39,34.44,plazaP.z)*max(0.,plazaN.y);
        outgoingLight*=mix(vec3(1.),vec3(1.42,1.46,1.51)*(1.-.48*inlay),apron);
        outgoingLight+=(1.-night)*(.059+.14*inside)*pow(diffuseColor.rgb,vec3(.72))*vec3(.91,.77,.62)*
          (1.-smoothstep(2.29,2.42,q.y))*smoothstep(.64,.86,q.y)*smoothstep(-7.,-4.,dz);
        // Bronze lamp bodies mirror the brighter openings and wick.
        // Separate these highlights from the diffuse pool on stone.
        float lampMetal=smoothstep(.44,.68,metalness);
        float warmEdge=exp(-9.6*abs(R.y-.115));
        float streak=pow(max(0.,dot(R,normalize(vec3(.76,.48,.33)))),11.);
        vec3 copper=amber*lampMetal*(.144*warmEdge+.246*streak+.073*edge);
        vec3 indirectWarm=pow(diffuseColor.rgb,vec3(.71))*amber*(.64+.48*abs(plazaN.y));
        outgoingLight+=night*(blue*diffuseColor.rgb+indirectWarm*(1.-.836*lampMetal)+copper);
        // Blue spill on the roof and a warm pool below the eave at civil
        // twilight. Keep the bright back screen and the unlit side bays
        // separate. This wash leaves daytime and full dark unchanged.
        #if NUM_DIR_LIGHTS > 0
        vec3 dir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        float twilight=night*(1.-smoothstep(.106,.186,dir.y));
        if(twilight>0.) {
          float roof=smoothstep(2.544,2.667,q.y)*(1.-smoothstep(3.221,3.294,q.y));
          float column=smoothstep(.641,.766,q.y)*(1.-smoothstep(2.219,2.316,q.y))*postContact;
          float lip=smoothstep(2.274,2.446,q.y)*(1.-smoothstep(2.614,2.68,q.y));
          float rear=smoothstep(-1.41,-1.24,dz)*(1.-smoothstep(-.89,-.799,dz));
          float recess=smoothstep(.412,.579,metalness);
          float bowlGlow=exp(-.36*q.x*q.x)*exp(-.17*dz*dz);
          vec3 twilightLight=outgoingLight*vec3(.77,.638,.455);
          twilightLight*=1.-.326*column;
          // The three pools visible in front of the shrine extend onto
          // separate stair treads. Keep the outer railing metal cool.
          float flags=exp(-.266*max(0.,dz-2.78))*smoothstep(1.22,2.51,dz);
          float sideGlow=exp(-.761*abs(q.x-2.53)-.307*abs(dz-2.15));
          float apronFill=exp(-.363*max(0.,q.x-3.61))*exp(-.16*max(0.,dz-2.612));
          float treadKey=(1.814*flags*exp(-.128*q.x*q.x)+.791*sideGlow+.226*apronFill);
          vec3 stepBounce=vec3(1.36,.676,.116)*treadKey+vec3(.092,.286,.383)*apronFill;
          float riser=.363+.637*max(0.,plazaN.y);
          twilightLight+=stepBounce*diffuseColor.rgb*floorAO*stepAO*stair*riser*(1.-lampMetal)*(1.-smoothstep(1.22,1.41,q.y));
          twilightLight+=lampMetal*apronFill*(.097*skyStrip+.085*edge*stepBounce+.118*warmEdge*vec3(1.,.651,.267));
          twilightLight+=vec3(1.088,.509,.091)*column*(.173+.74*max(0.,-sign(plazaP.x)*plazaN.x))*diffuseColor.rgb;
          twilightLight+=vec3(.158,.083,.016)*bowlGlow*(1.-smoothstep(.69,.783,q.y));
          twilightLight*=1.-.84*rear*recess;
          float key=exp(-1.014*q.x*q.x)*exp(-1.7*abs(q.y-1.282));
          // Reflections in the raised edges of the figures. Occluded
          // areas remain in silhouette against the hammered screen.
          float foldedEdge=pow(max(0.,1.-abs(plazaN.z)),1.79);
          twilightLight+=rear*recess*vec3(.326,.144,.029)*foldedEdge*(.391+.609*max(0.,plazaN.y));
          float brushing=.486+.889*fract(22.*diffuseColor.r+13.*diffuseColor.g);
          twilightLight+=vec3(1.031,.437,.029)*screen*(1.-recess)*(.136+1.118*key)*brushing;
          twilightLight+=vec3(.162,.063,.017)*rear*recess*pow(1.-clamp(plazaN.z,0.,1.),3.);
          twilightLight+=vec3(.429,.201,.021)*exp(-4.52*length(vec3(q.x,q.y-.967,dz-2.64)))*(1.-.866*recess);
          float lampTip=exp(-69.*length(vec3(q.x,q.y-1.128,dz-2.64)));
          lampTip+=exp(-56.*length(vec3(q.x-.105,q.y-.933,dz-2.667)));
          float petal=exp(-14.*length(vec3(q.x-.785,q.y-1.086,dz+.726)));
          twilightLight+=vec3(6.67,1.866,.126)*(lampTip+.317*petal);
          twilightLight+=vec3(.021,.012,.009)*lip;
          // Split the curved bronze reflection into a dark belly and
          // two lit edges. The highlights turn with the viewer.
          float offering=exp(-4.9*max(0.,length(vec2(q.x,dz-2.64))-.239));
          twilightLight*=1.-.729*offering*smoothstep(.694,.731,q.y)*(1.-smoothstep(.912,.99,q.y));
          float railLight=smoothstep(2.261,2.562,q.x)*smoothstep(2.191,3.099,dz);
          twilightLight*=1.-.383*railLight*lampMetal;
          float crest=smoothstep(3.244,3.399,q.y);
          twilightLight+=vec3(.103,.082,.064)*crest+vec3(.816,.584,.101)*crest*pow(abs(plazaN.x),4.);
          twilightLight*=1.-.437*exp(-.673*dot(p,p))*smoothstep(.96,1.35,q.y)*(1.-smoothstep(1.66,1.82,q.y))*(1.-rear);
          float altarAO=exp(-7.89*max(0.,length(p)-.243))*(1.-smoothstep(.758,.805,q.y));
          twilightLight*=1.-.731*altarAO;
          if (roughness<.28) {
            float copperEdge=exp(-9.*abs(.29-R.y))*smoothstep(.31,.89,abs(R.x));
            twilightLight=twilightLight*.372+copperEdge*vec3(.364,.177,.036);
          }
          vec3 cap=vec3(.0019,.031,.047)*(.861+.863*max(0.,dot(plazaN,vec3(-.81,.58,.45))));
          twilightLight=mix(twilightLight,cap,roof);
          outgoingLight=mix(outgoingLight,twilightLight,twilight);
        }
        #endif
      `
      shader.fragmentShader =
        'uniform float bustLamp; varying vec3 plazaP; varying vec3 plazaN;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
          #include <map_fragment>
          #ifdef USE_MAP
            // A second, differently oriented sample breaks up the stamped
            // texture across the promenade. The intervention is local to this court.
            vec2 gritUv = plazaP.xz + vec2(.29,.87)*plazaP.y;
            vec2 grit = mat2(.825,-.565,.565,.825)*gritUv;
            vec3 deposit=texture2D(map,grit * .127).rgb;
            vec3 fines=texture2D(map,grit * 1.323).rgb;
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*(.62*deposit+.38*fines),.39);
          #else
            float oxidation=.17*sin(plazaP.z*17.+plazaP.y*25.)+.2*sin(36.*plazaP.x+6.*plazaP.z);
            diffuseColor.rgb*=vec3(1.,.99,.96)+oxidation*vec3(.58,.4,.25);
          #endif
        `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
          vec3 q=vec3(abs(plazaP.x),plazaP.y,plazaP.z);
          float night=smoothstep(.16,1.,bustLamp);
          ${wash}
          // Subpixel metal edges can produce invalid BRDF values on some GPUs.
          // Keep them out of the HDR mip chain used for lens diffusion.
          if(any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight=diffuseColor.rgb*.58;
          outgoingLight=clamp(outgoingLight,vec3(0.),vec3(12.));
          #include <opaque_fragment>`,
          )
    }
  })
}

// An offering at Yogeshwar Linga is recorded in 2017. An EXIF-dated view
// resolves the dressed approach and lamps in 2024. These are observation
// gates. Neither an earlier open site nor later construction is established.
export const detailedName = 'Yogeshwar Linga • approximate pavilion and approach'
const earlyName = 'Yogeshwar Linga • 2017 accounts, support inferred'

function earlyLinga() {
  const f = new Forms()
  const darkStone = surface('granite', 0x454750, 0.29)
  // Use a plain central support at the same estimated center. The support,
  // height and outline are schematic and imply no surrounding footprint.
  f.post(dark, 0, 0.076, pavilionZ, 1.042, 0.242, 1.004, 40)
  f.lathe(darkStone, 0, 0.16, pavilionZ, [
    [0.956, 0],
    [0.952, 0.041],
    [0.791, 0.086],
    [0.732, 0.142],
    [0.698, 0.218],
    [0.691, 0.323],
    [0.719, 0.374],
    [0.688, 0.402],
    [0.511, 0.426],
    [0.402, 0.473],
    [0.374, 0.54],
    [0.363, 0.832],
    [0.349, 0.968],
    [0.313, 1.101],
    [0.256, 1.189],
    [0.183, 1.25],
    [0.099, 1.293],
    [0, 1.308],
  ])
  const group = f.finish()
  group.add(shade(0, 0, 64, 35, 0.61, 0.006), shade(0, pavilionZ, 3.6, 3.6, 0.71, 0.006))
  group.name = earlyName
  group.visible = false
  return group
}

/** Switch both detail tiers together. Pass the same flag to height and collision. */
export function setAdiyogiCourt(bust: T.Object3D, detailed: boolean) {
  for (const court of bust.getObjectsByProperty('name', detailedName)) court.visible = detailed
  const support = bust.getObjectByName(earlyName)
  if (support) support.visible = !detailed
}

export function adiyogi(intensity = { value: 0.16 }): T.Group {
  const group = new T.Group()
  const lod = new T.LOD()
  const far = model(false)
  lod.addLevel(model(true, far.proxy).group, 0)
  lod.addLevel(far.group, 108, 0.08)
  group.add(lod)
  lighting(group, intensity)
  // Outside the pavilion shader so no later fixtures illuminate the support.
  group.add(earlyLinga())
  return group
}

// The later Tamil account recalls a rudraksha garland on unveiling night.
// The bead scale and drape are illustrative. Keep this separate from the
// dark necklace visible in the undated photos of the finished sculpture.
export function unveiling() {
  const f = new Forms()
  const seed = new T.MeshStandardMaterial({ color: 0x9f5426, roughness: 0.92 })
  const cord = new T.MeshStandardMaterial({ color: 0xcb854a, roughness: 0.72 })
  for (const s of [-1, 1]) {
    const curve = new T.CatmullRomCurve3(
      [
        [7.1, 8.33, 5.65],
        [6.1, 6.55, 9.38],
        [4.12, 4.43, 10.88],
        [1.99, 3.11, 11.11],
        [0, 2.68, 11.28],
      ].map(([x, y, z]) => new T.Vector3(s * x, y, z)),
    )
    f.add(new T.TubeGeometry(curve, 68, 0.095, 7), cord)
    curve
      .getSpacedPoints(32)
      .slice(s === 1 ? 1 : 0)
      .forEach((p) => f.ball(seed, p.x, p.y, p.z, 0.19, 0.17, 0.194, 10))
  }
  const group = f.finish()
  group.name = 'Unveiling garland'
  return group
}
