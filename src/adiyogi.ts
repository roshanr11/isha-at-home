/** Original interpretive mesh of the Coimbatore monument. See research/adiyogi.md.
 * All coordinates in metres with +z out from the face. No downloaded mesh or textures.
 */
import * as T from 'three'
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
    total = new Float32Array(count)
  const side = 184,
    scale = (side - 2) / 58
  const depth = new Float32Array(side * side)
  const samples = 22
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
      const weight = angle * (1 + 0.34 * y)
      const fwd = a * p[j] + b * p[j + 2]
      const h = p[j + 1] - 15
      const ux = Math.round((b * p[j] - a * p[j + 2]) * scale + side / 2)
      const vy = Math.round((r * h - y * fwd) * scale + side / 2)
      const gap = depth[vy * side + ux] - (r * fwd + y * h)
      blocked[i] += weight * sat((gap * angle - 0.166) / 0.226)
      total[i] += weight
    }
  }
  // Smooth the finite directional samples along the mesh connectivity only.
  // This keeps the chin, neck and nearby strands independent.
  for (let i = 0; i < count; i++) blocked[i] /= max(0.001, total[i])
  const incident = new Float32Array(count)
  const faces = geo.index!.array
  for (let pass = 0; pass < 2; pass++) {
    total.fill(0)
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i],
        b = faces[i + 1],
        c = faces[i + 2]
      const mean = (blocked[a] + blocked[b] + blocked[c]) / 3
      total[a] += mean
      total[b] += mean
      total[c] += mean
      if (pass === 0) {
        incident[a]++
        incident[b]++
        incident[c]++
      }
    }
    for (let i = 0; i < count; i++) blocked[i] = total[i] / max(1, incident[i])
  }
  return new T.BufferAttribute(blocked, 1)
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
  surface(cols: number, rows: number, gen: (u: number, v: number) => SurfacePoint, loop = true) {
    if (!this.fine) {
      // Keep the eyelid and lip arcs intact on the distant approach.
      const ratio = cols > 170 ? 0.45 : 0.33
      cols = min(cols, max(cols === 16 && rows >= 40 ? 8 : 6, Math.round(cols * ratio)))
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
      const r = (typeof radius === 'number' ? radius : radius(v)) * (1 - 0.126 * groove)
      const width = flutes ? min(0.76, 1 - 0.6 * sat((c.y - 28.9) / 3)) : 1,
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
  [13.18, 5.89, 9.79, -1.61],
  [15.8, 6.69, 9.27, -4.27],
  [18.77, 6.99, 8.96, -6],
  [20.39, 7.09, 8.85, -6.78],
  [22.47, 7.04, 8.43, -6.98],
  [24.48, 6.91, 8.23, -6.8],
  [26.55, 6.74, 7.72, -6.03],
  [29.04, 6.14, 6.48, -4.96],
  [31.29, 3.42, 4, -2.25],
  [31.98, 0.09, 0.88, 0.81],
]
const eyeHeight = (x: number) => 21.52 - 0.145 * (x - 2.76) ** 2 - 0.038 * (x - 2.76)
const browHeight = (x: number) => 24.49 - 0.127 * (x - 2.78) ** 2
const mouthHeight = (x: number) =>
  16.368 - 0.482 * sat((x - 1.34) / 1.32) ** 1.03 + 0.215 * bell(x - 2.96, 0.29)

// A single continuous surface covers the nose, eyelids, lips and the face.
function face(x: number, y: number) {
  const a = abs(x),
    nasalY = y - 0.453 * bell(y - 18.1, 2.32),
    e = y - eyeHeight(a),
    b = y - browHeight(a),
    l = y - mouthHeight(a)
  const mouth = bell(a, 3.57) * sat((3.35 - a) / 0.55)
  const orbital = bell(a - 3, 2.62),
    eye = bell(a - 3.01, 2.43) * sat((2.36 - abs(a - 2.96)) / 0.72)
  const noseWidth = 0.876 + 0.115 * bell(y - 18, 1.36) + 0.24 * sat((y - 20) / 3)
  const noseH = sample(
    [
      [17.17, 0],
      [17.5, 0.61],
      [17.78, 2.13],
      [18.41, 2.16],
      [19.16, 1.87],
      [21, 1.21],
      [22.9, 0.57],
      [24.24, 0.13],
      [26, 0],
    ],
    nasalY,
    1,
  )
  const nostril = bell(a - 0.955, 0.443) * bell(nasalY - 17.84 + 0.13 * bell(a - 1.31, 0.44), 0.229)
  let z = 0
  z += orbital * (-1.35 * bell(e - 0.85, 1.57) + 0.145 * bell(e + 1.08, 0.76)) // orbit
  z += eye * 1.69 * bell(e - 0.56, 0.81) + 0.086 * bell(e + 0.34, 0.28) * orbital
  z -= eye * (0.185 * bell(e, 0.132) + 0.053 * bell(e - 1.31, 0.129))
  z += bell(a - 2.79, 2.68) * 0.59 * bell(b, 1.16) // brow ridge
  z += bell(a - 4.12, 2.01) * 0.51 * bell(y - 18.76, 1.96) // zygoma
  z -= bell(a - 4.32, 1.66) * 0.12 * bell(y - 16.48, 1.78)
  z += noseH * bell(a, noseWidth) + 1.25 * bell(a - 1.29, 0.593) * bell(nasalY - 18.21, 0.65)
  z -= 0.24 * bell(a - 1.797, 0.199) * bell(nasalY - 18.25, 0.58)
  z -= 0.588 * nostril
  // Fold beneath each nasal wing and the raised edge around its recess.
  const rim = bell(nasalY - 17.52 + 0.093 * bell(a - 1.312, 0.39), 0.143) * bell(a - 1.03, 0.667)
  z += 0.18 * rim - 0.207 * bell(nasalY - 17.292, 0.129) * bell(a - 0.69, 0.91)
  z += 0.31 * bell(a, 2.27) * bell(y - 16.23, 1.76)
  z += 0.087 * bell(a - 0.47, 0.22) * bell(y - 17.29, 0.45) // philtrum
  z += mouth * (1.09 * bell(l - 0.42, 0.51) - 0.32 * bell(l, 0.123))
  z += 1.19 * bell(a * a, 4.92) * sat((2.33 - a) / 1.08) * bell(l + 0.49, 0.379)
  z -= 0.22 * bell(a - 2.92, 0.23) * bell(l, 0.33)
  z -= 0.33 * bell(l + 0.99, 0.267) * bell(a, 1.83)
  z += 0.32 * bell(y - 12.92, 1.03) * bell(a, 2.63)
  const shade =
    (1 - 0.83 * eye * bell(e, 0.15)) *
    (1 - 0.28 * orbital * bell(e - 0.89, 1.96)) *
    (1 - 0.61 * sat(mouth * 2) * bell(l - 0.28, 0.492)) *
    (1 - 0.863 * nostril) *
    (1 + 0.98 * rim) *
    (1 - 0.26 * bell(l + 1.07, 0.4) * bell(a, 2.1)) *
    (1 + 1.42 * bell(l + 0.414, 0.273) * bell(a * a, 3.9)) *
    (1 + 0.51 * eye * bell(e - 0.61, 0.47)) *
    (1 + 0.48 * bell(a - 0.67, 0.43) * bell(y - 19.63, 1.5))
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
  const p = front ? pow(c, 0.73) : c
  const z = interp(back, f, (p + 1) * 0.5) + dz * sat(c * 2)
  return [x, y, z, shade * (0.41 + 0.59 * sat((y - 11.83) / 1.34))]
}
function maskDepth(x: number, y: number) {
  return headPoint(Math.asin(x / sample(head, y, 1)), y)[2]
}

function mask(s: Batch) {
  s.color(0x2b3340)
  // Allocate most samples to the front-facing features.
  s.surface(186, 172, (u, v) => {
    const phi = u < 0.8 ? (u / 0.8 - 0.5) * PI : (0.5 + (u - 0.8) * 5) * PI
    const y = 11.45 + (v < 0.8 ? v * 16.4 : 13.12 + 37.05 * (v - 0.8))
    return headPoint(phi, y)
  })
  for (const d of [-1, 1]) {
    s.color(0x11131b)
    const line: P[] = []
    for (let i = 0; i <= 16; i++) {
      const x = 1 + i * 0.26,
        y = eyeHeight(x)
      line.push([x * d, y, maskDepth(x, y) + 0.154])
    }
    s.sweep(line, (t) => 0.016 + 0.113 * pow(sin(PI * t), 0.63) * (1.15 - 0.4 * t), 7, 26)
    s.color(0x2b3340)
    s.ellipsoid([7.66 * d, 19.84, 3.12], [1.35, 3.01, 0.94], 22, 22, -0.29 * d)
    s.color(0x18191f)
    s.ellipsoid([7.77 * d, 20.13, 3.81], [0.85, 1.88, 0.28], 18, 18, -0.29 * d)
    s.color(0x2b3340)
    s.sweep(
      [
        [6.68 * d, 21.99, 3.49],
        [8.35 * d, 22.61, 3.68],
        [8.59 * d, 21.11, 3.63],
        [7.47 * d, 17.69, 3.81],
        [6.83 * d, 17.19, 3.83],
      ],
      0.29,
      10,
      26,
    )
    s.sweep(
      [
        [7.85 * d, 21.59, 3.88],
        [7.37 * d, 21.76, 4.01],
        [7.84 * d, 20.61, 4.11],
        [7.33 * d, 19.36, 4.11],
        [7.24 * d, 18.32, 4.03],
      ],
      (t) => 0.014 + 0.19 * pow(sin(PI * t), 0.55),
      9,
      24,
    )
    s.ellipsoid([7.09 * d, 16.71, 4.09], [0.8, 1.62, 0.72])
  }
  for (let i = 0; i < s.pos.length; i += 3) {
    const y = s.pos[i + 1]
    // Lift the corners at the mandibular angle, leaving the chin low.
    const lift = 0.425 * sat((abs(s.pos[i]) - 2.12) / 3.24) * bell(y - 12.41, 1.22)
    s.pos[i] *= 0.752
    s.pos[i + 1] = 14.16 + (y - 11.45) * 0.856 - 0.49 * sat((20.2 - y) / 7.1) + lift
    s.pos[i + 2] *= 0.804
  }
}

function torso(s: Batch) {
  const form: Section[] = [
    [0.02, 22.5, 11.2, -10.11],
    [1.8, 21.61, 10.82, -10.26],
    [4.2, 19.42, 10.12, -10.26],
    [5.59, 16.23, 9.57, -9.91],
    [6.55, 10.82, 8.18, -8.74],
    [7.34, 6.66, 6.52, -6.48],
    [9.41, 5.1, 5.16, -5.15],
    [13.41, 4.93, 4.88, -5.16],
    [15.4, 4.63, 4.93, -5.06],
    [18, 4.88, 5.61, -4.89],
  ]
  s.color(0x262d39)
  s.surface(132, 61, (u, v) => {
    const y = interp(0.02, 18, v),
      x = sin(TAU * u) * sample(form, y, 1),
      c = cos(TAU * u)
    const z = interp(sample(form, y, 3), sample(form, y, 2), (c + 1) / 2)
    const neck =
      bell(abs(x) - y * 0.281, 1.09) * 0.41 * bell(y - 11.02, 4.45) +
      0.18 * bell(x, 1.03) * bell(y - 12.4, 2.54) -
      0.25 * bell(x, 1.04) * bell(y - 6.72, 1.21)
    const collar = 0.24 * bell(y - 0.117 * abs(x) - 5.12, 0.72) * bell(abs(x) - 5.51, 4.28)
    const chest = 0.62 * bell(abs(x) - 7.51, 4.27) * bell(y - 2.26, 2.98)
    const shoulder = 0.81 * bell(abs(x) - 16, 3.51) * bell(y - 3.75, 1.96)
    return [x, y, z + sat(c * 2) * (neck + collar + chest + shoulder), 1 - 0.32 * sat((y - 9) / 6)]
  })
  s.color(0x1e1f25)
  // Steel plinth.
  s.surface(96, 3, (u, v) => {
    const radius = v > 0.98 ? 0.72 : 1
    return [radius * 22.54 * sin(TAU * u), -0.015 + 0.23 * min(1, v * 2), radius * 11.27 * cos(TAU * u)]
  })
}

function hair(s: Batch) {
  s.color(0x232a34)
  s.ellipsoid([0, 22.58, -1.94], [6.88, 9.94, 7.21], 47, 28)
  for (const d of [-1, 1]) {
    s.sweep(
      [
        [3.86 * d, 27.57, 0.54],
        [5.55 * d, 25.03, 1.45],
        [6.11 * d, 23.81, 0.29],
        [6.3 * d, 19.98, -0.82],
        [6.98 * d, 16.88, -1.74],
        [7.27 * d, 12.2, -2.51],
      ],
      (t) => 0.66 + 1.17 * sin(PI * t),
      14,
      32,
      3,
    )
    s.sweep(
      [
        [5.05 * d, 22.35, -0.03],
        [6.83 * d, 19.68, 0.57],
        [6.39 * d, 17.34, 1.43],
        [6.88 * d, 15.52, 2.87],
        [6.37 * d, 12.82, 4.18],
        [7.16 * d, 9.59, 4.89],
        [8.1 * d, 7.51, 5.02],
        [12.48 * d, 5.9, 4.76],
      ],
      (t) => 0.38 + 0.63 * sin(PI * t),
      15,
      34,
      2,
    )
  }
  s.ellipsoid([0, 10.3, -3.68], [8.64, 10.19, 8.02], 30, 22)
  for (const d of [-1, 1]) {
    // Locks sweep back and flare at the shoulders.
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.042) / 4.46,
        a = d * (6.03 * k),
        b = sqrt(1 - k * k),
        w = 1.09 + 0.203 * sin(7.8 * i + d),
        crest = [0.4, 0.08, -0.56, -1.42, -1.02][i] + 0.09 * d
      const strand: P[] = [
        [a * 0.69, 28.73 - 5.82 * k * k, 3.96 * b - 0.32],
        [a * 0.97, 29.43 - 5.62 * k * k, 5.12 * b - 0.52],
        [a * 1.17, 31.46 + crest - 5.53 * k * k, 4.58 * b - 0.38],
        [a * 1.12, 32.77 + crest - 5.77 * k * k, 2.21 * b - 0.27],
        [a * 1.07, 32.66 - 5.74 * k * k, -1.23],
        [a * 1.09, 31.27 - 6.23 * k * k, -5.19 * b - 2],
        [a * 1.05, 25 - 4 * k, -8.91 * b - 1.62],
        [a * 1.28, 14, -9.81 * b - 1.6],
        [a * 1.52, 7, -10.97 * b - 1],
        [a * 1.66, 0.19, -9.23 * b - 0.05],
      ]
      s.color([0x222c36, 0x252e3a, 0x212833][i % 3])
      s.sweep(strand, (t) => w * (0.29 + 0.79 * sat(t * 19)), 16, 64, 3)
    }
    for (let i = 0; i < 7; i++) {
      const k = i / 6 + 0.025 * sin(i * 1.386 + d),
        wave = 0.51 * sin(1.63 * i + d * 0.76)
      const strand: P[] = [
        [4.67 * d, 26.3 - 3 * k, 0.26 - 6.23 * k],
        [(5.7 + 0.07 * i) * d, 24.25 - 6.8 * k, 1.09 - 8 * k],
        [(6.62 + 0.41 * i + 0.31 * wave) * d, 18.39 - 4.5 * k, 0.67 - 7 * k],
        [(7.58 + 0.34 * i - wave) * d, 15.63 - 3.2 * k, 2.16 - 7 * k],
        [(7.38 + 0.49 * i + wave) * d, 12.24 - 3.3 * k, 2.94 - 6.5 * k],
        [(7.96 + 0.61 * i - wave) * d, 9.21 - 2.95 * k, 4.47 - 6.65 * k],
        [(9.76 + 0.73 * i) * d, 7.27 - 2.85 * k, 4.84 - 7.07 * k],
        [(11.21 + 0.82 * i) * d, 6.03 - 3 * k, 4.72 - 7 * k],
        [(14.03 + 0.55 * i) * d, 3.44 - 2 * k, 1.49 - 5.36 * k],
        [(14.36 + 0.37 * i) * d, 1.66, -1.89 - 0.71 * k],
      ]
      s.sweep(
        strand,
        (t) => 0.18 + (1.39 + 0.264 * sin(i * 6.8 + t * 6)) * pow(sin(PI * t), 0.38),
        16,
        41,
        3,
      )
    }
  }
}

function ornaments(s: Batch, metal: Batch) {
  // Raised white mark following the forehead curvature.
  s.color(0xacc9d9)
  s.surface(
    15,
    18,
    (u, v) => {
      const y = 25.85 + 2.27 * v,
        x = (u * 2 - 1) * 0.62 * pow(1 - v, 0.76) * sqrt(sat(1 - ((0.23 - min(v, 0.23)) / 0.23) ** 2))
      const z = maskDepth(x / 0.752, 11.45 + (y - 14.16) / 0.856) * 0.804
      return [x, y, z + 0.043 + 0.034 * sin(PI * u)]
    },
    false,
  )

  metal.color(0x808588)
  // Crescent, tips tapering away towards the sky.
  metal.surface(12, 40, (u, v) => {
    const a = PI * (0.872 + 0.81 * v),
      w = pow(sin(v * PI), 1.18),
      r = 3.41 + 0.421 * w * cos(TAU * u)
    return [7.62 + r * cos(a), 30.32 + r * sin(a), 4.75 + 0.26 * w * sin(TAU * u)]
  })
  s.color(0x202430)
  s.sweep(
    [
      [4.63, 28.97, 4.75],
      [4.64, 28.95, 3.7],
      [4.55, 28.63, 2.36],
    ],
    0.119,
    8,
    8,
  )
  metal.color(0x927051)
  for (const d of [-1, 1]) {
    metal.surface(12, 36, (u, v) => {
      const a = TAU * v,
        r = 0.604 + (0.147 - 0.088 * cos(a)) * cos(TAU * u)
      return [
        d * (5.39 + r * sin(a)),
        16.46 + r * cos(a) * 1.16,
        3.98 + (0.154 - 0.095 * cos(a)) * sin(TAU * u) - 0.15 * cos(a),
      ]
    })
    metal.ellipsoid([d * 5.39, 17.15, 3.65], [0.175, 0.25, 0.29])
  }
  s.color(0x42251e)
  for (const d of [-1, 1]) {
    const necklace: P[] = [
      [d * 6.41, 6.94, 5.02],
      [d * 5.51, 5.95, 9.19],
      [d * 3.4, 4.17, 10.39],
      [0, 2.56, 10.76],
    ]
    if (s.fine) {
      const curve = new T.CatmullRomCurve3(necklace.map((p) => new T.Vector3(...p)))
      for (const p of curve.getSpacedPoints(39)) s.ellipsoid([p.x, p.y, p.z], [0.13, 0.13, 0.13], 6, 4)
    }
    s.sweep(necklace, 0.071, 6, 24)
  }
}

function cobra(s: Batch) {
  s.color(0x242b35)
  const first = s.pos.length
  s.sweep(
    [
      [-7.71, 9.23, 5.4],
      [-7.04, 7.03, 6.39],
      [-9.52, 6.54, 5.65],
      [-11.72, 6.13, 5.42],
      [-13.68, 5.46, 4.93],
      [-11.72, 5.48, 1.73],
    ],
    (t) => 0.57 + 0.12 * cos(PI * t),
    11,
    36,
  )
  const hood: Section[] = [
    [6.74, 0.72, 6.81, 4.56],
    [8.55, 0.92, 6.65, 4.81],
    [10.33, 1.21, 6.61, 4.86],
    [12.36, 2.21, 7.63, 5.67],
    [13.21, 2.27, 7.91, 6.35],
    [13.72, 1.76, 8.24, 6.71],
    [14.04, 0.42, 7.91, 7.21],
  ]
  s.surface(36, 32, (u, v) => {
    const y = 6.74 + 7.3 * v,
      x = sin(TAU * u) * sample(hood, y, 1),
      z = interp(sample(hood, y, 3), sample(hood, y, 2), (1 + cos(TAU * u)) * 0.5)
    return [x - 7.43, y, z + 0.007 * sin(TAU * 12 * v) * sat(cos(TAU * u)), 1 - 0.28 * abs(x * 0.49)]
  })
  s.ellipsoid([-7.52, 13.58, 7.81], [0.63, 0.285, 0.69])
  s.color(0x141518)
  for (const d of [-1, 1]) s.ellipsoid([-7.52 + d * 0.443, 13.722, 8.203], [0.073, 0.069, 0.087], 9, 6)
  for (let i = first; i < s.pos.length; i += 3) s.pos[i + 2] += 1.33 * sat((12 - s.pos[i + 1]) / 3)
}

// Three frontal camera studies give a front lip about 9.5 m across.
// Keep the original drafting grid for the carved elements, terrace and rails.
// Transform its plan only. The steel body, fence and apron stay at full scale.
const pavilionZ = 25,
  planScale = 1.52,
  apronEnd = 64,
  rise = 0.103,
  treads = 6
/** Collision and standing height share the same local axes and stair dimensions. */
export function adiyogiHeight(x: number, z: number) {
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

export function adiyogiBlocked(x: number, z: number) {
  if ((x / 23.2) ** 2 + (z / 13.2) ** 2 <= 1) return true
  const dx = abs(x) / planScale,
    dz = (z - pavilionZ) / planScale
  if (dx < 5.41 && abs(dz) < 3.78) return true
  if (abs(dz - 6.46) < 0.22 && dx > 0.325 && dx < 3.33) return true
  if (dz < 2.7 || dz > 6.38 || dx > 19.18) return false
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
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
      for (let j = 0; j < 3; j++) {
        const x = d * (4.82 + i * 2.76),
          zz = z + 3.23 + j * 1.29,
          h = top - min(2 * j, 5) * rise,
          first = f.group.children.length
        dressed(paving, x, h + 0.221, zz, 0.39, 0.7, 0.4, 0.019)
        dressed(stairs, x, h + 0.576, zz, 0.428, 0.058, 0.438)
        if (fine) {
          f.box(roof, x, h + 0.526, zz, 0.392, 0.017, 0.405)
          f.box(stairs, x, h + 0.492, zz, 0.407, 0.034, 0.422)
          f.box(stairs, x, h + 0.264, zz + 0.205, 0.287, 0.39, 0.02)
          f.box(dark, x, h + 0.264, zz + 0.213, 0.261, 0.357, 0.012)
          f.box(stairs, x, h + 0.043, zz + 0.201, 0.3, 0.029, 0.019)
          f.box(paving, x, h + 0.264, zz + 0.216, 0.239, 0.334, 0.018)
          f.box(stairs, x, h + 0.264, zz + 0.227, 0.181, 0.181, 0.016).rotation.z = PI / 4
          f.box(paving, x, h + 0.264, zz + 0.235, 0.148, 0.148, 0.018).rotation.z = PI / 4
          f.ball(stairs, x, h + 0.264, zz + 0.249, 0.066, 0.069, 0.034, 7)
        }
        slim(first, x, zz, 0.67)
      }
    for (const x of [3.18, 5.05]) {
      const a = x * d
      for (let i = 0; i < 5; i++) {
        const zz = z - 2.72 + 1.5 * i
        f.post(bronze, a, top + 0.315, zz, 0.022, 0.63, 0.019, 8)
        if (fine) {
          f.post(bronze, a, top + 0.057, zz, 0.066, 0.052, 0.031, 9)
          f.post(bronze, a, top + 0.549, zz, 0.031, 0.034, 0.035, 9)
        }
        f.ball(bronze, a, top + 0.631, zz, 0.042, 0.059, 0.042, 8)
      }
      for (let i = 0; i < 3; i++)
        f.rod(bronze, [a, top + 0.12 + 0.212 * i, z - 2.72], [a, top + 0.12 + 0.212 * i, z + 3.28], 0.013)
    }
    // The triangular railing sits in front of the steps in both front
    // photographs. Its center is open to keep the existing approach clear.
    const railZ = z + 6.46
    for (let i = 0; i < 3; i++) {
      const xx = d * (0.55 + i * 1.29)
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
        for (const h of [0.168, 0.435])
          f.rod(bronze, [xx, h, railZ], [xx + 1.29 * d, h, railZ], 0.012, 0.012, 6)
        if (fine)
          for (const k of [0.25, 0.75]) {
            const cx = xx + 1.29 * k * d
            for (const side of [-1, 1])
              f.rod(bronze, [cx + side * 0.097, 0.168, railZ], [cx, 0.435, railZ], 0.009, 0.009, 6)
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
  // Broad flat cornice, low cap and finial. Wall treatments remain schematic.
  dressed(dark, 0, top + 1.675, z, 5.65, 0.104, 3.36)
  dressed(bronze, 0, top + 1.742, z, 5.94, 0.046, 3.69)
  dressed(roof, 0, top + 1.785, z, 6.3, 0.06, 3.96)
  if (fine) {
    // The fascia splays out from the stone beam to the outer metal lip.
    for (const d of [-1, 1]) {
      f.box(dark, 0, top + 1.683, z + 1.82 * d, 5.95, 0.047, 0.375).rotation.x = -0.34 * d
      f.box(dark, 2.959 * d, top + 1.683, z, 0.351, 0.047, 3.82).rotation.z = 0.34 * d
      f.box(bronze, 0, top + 1.754, z + 1.979 * d, 6.276, 0.032, 0.028)
      f.box(bronze, d * 3.139, top + 1.754, z, 0.028, 0.032, 3.96)
      dressed(roof, 0, top + 1.586, z + d * 1.18, 5.009, 0.073, 0.157)
    }
  }
  if (fine)
    for (let i = -22; i <= 22; i++) {
      const x = i * 0.135
      // The frontal study resolves a repeating openwork edge motif.
      f.rod(bronze, [x - 0.052, top + 1.82, z + 1.987], [x + 0.052, top + 1.82, z + 1.987], 0.007, 0.007, 5)
      for (const dx of [-1, 1]) {
        f.rod(bronze, [x, top + 1.82, z + 1.987], [x + 0.045 * dx, top + 1.86, z + 1.99], 0.008, 0.008, 5)
        f.rod(
          bronze,
          [x + 0.045 * dx, top + 1.86, z + 1.99],
          [x + 0.039 * dx, top + 1.893, z + 1.99],
          0.008,
          0.006,
          5,
        )
      }
      f.rod(bronze, [x, top + 1.82, z + 1.987], [x, top + 1.914, z + 1.987], 0.01, 0.004, 5)
      if (Math.abs(i) < 21) f.box(roof, x, top + 1.601, z, 0.07, 0.055, 3.31)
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
      [0.128, 0],
      [0.096, 0.071],
      [0.05, 0.103],
      [0.068, 0.146],
      [0, 0.226],
    ],
    15,
  ).scale.y = 1.34
  // The low screen has a curved crest in the twilight photograph. Only
  // its silhouette and an understated central relief are modeled here.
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
  f.add(screen, dark, 0, top + 0.046, z - 1.261)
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
  f.box(stairs, 0, top + 0.096, z, 3.3, 0.13, 1.5)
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
  slim(lingaStart, 0, z, 0.77)
  if (fine)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.702
      // Low-contrast recessed panels stand in for unresolved reliefs.
      f.ball(roof, x, top + 0.633, z - 1.026, 0.188, 0.216, 0.032, 12)
      f.ball(bronze, x, top + 0.633, z - 1.019, 0.144, 0.173, 0.031, 12)
      f.ball(dark, x, top + 0.633, z - 1.003, 0.127, 0.156, 0.04, 14)
      f.ball(roof, x, top + 0.633, z - 0.981, 0.064, 0.082, 0.027, 10)
    }
  // Apply the fit before merging so the painted foot shadows and the
  // traversable steps use identical world coordinates. Keep stone risers
  // and the column clearances independent of the horizontal estimate.
  const plan = new T.Matrix4().makeScale(planScale, 1, planScale).setPosition(0, 0, z * (1 - planScale))
  fitFrom(0, plan)
  // In the registered walk view paving fills the low edge of the frame.
  // Use a short overlap with the promenade so the surface has no gap.
  f.box(paving, 0, -0.024, (apronEnd - 16) / 2, 80, 0.14, apronEnd + 16, 3.1)
  // Low fence, dark against the sculpture. Spacing is approximate.
  if (fine)
    for (let i = -85; i <= 85; i++) {
      const a = (i * PI) / 174,
        x = 23.12 * sin(a),
        zz = 12.57 * cos(a)
      f.post(black, x, 0.52, zz, 0.023, 0.94, 0.018, 5)
      f.post(black, x, 1.02, zz, 0.052, 0.116, 0.007, 5)
      if (i < 85) {
        const b = ((i + 1) * PI) / 174
        f.rod(black, [x, 0.769, zz], [23.12 * sin(b), 0.769, 12.57 * cos(b)], 0.013, 0.013, 5)
      }
    }
  const result = f.finish()
  result.add(
    shade(0, 0, 64, 35, 0.62, 0.053),
    shade(0, z, planScale * 10, planScale * 6, 0.59, top + 0.062),
  )
  result.name = 'Yogeshwar Linga • approximate pavilion and approach'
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
  const adornment = metal.mesh('Adiyogi • ornaments', 0.437, 0.637)
  const bust = sculpture.mesh('Adiyogi • steel', 0.659, 0.126)
  // The far tier is also the depth proxy. Sample both sets of normals
  // against it to keep the shading in agreement across the LOD boundary.
  bust.geometry.setAttribute('occluded', exposure(bust.geometry, proxy ?? bust.geometry))
  adornment.geometry.setAttribute(
    'occluded',
    new T.BufferAttribute(new Float32Array(metal.pos.length / 3), 1),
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
    material.customProgramCacheKey = () => (steel ? 'bust-wash' : 'pavilion-wash')
    material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.bustLamp = intensity
      shader.vertexShader =
        (steel ? 'attribute float occluded; varying float bustShade; ' : '') +
        'varying vec3 plazaP; varying vec3 plazaN;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n plazaP=position; plazaN=normal;' +
            (steel ? ' bustShade=occluded;' : ''),
        )
      const wash = steel
        ? `
        vec3 N=normalize(plazaN);
        float leftFill=max(0.,dot(N,vec3(-.74,.51,.44)));
        float rightFill=max(0.,dot(N,vec3(.76,.05,.63)));
        float spot=exp(-1.49*length(vec3(q.x-5.3,q.y-17.8,q.z-3.6)));
        vec3 p=plazaP;
        vec3 V=normalize(vViewPosition);
        float fresnel=pow(1.-clamp(dot(normal,V),0.,1.),3.);
        vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        float horizon=smoothstep(-.45,.52,R.y);
        float canopy=dot(normalize(vec3(-.68,.38,.61)),N)*.5+.5;
        float bounce=.51+.49*max(N.y,.0);
        vec3 skyIrradiance=vec3(.677,.85,1.06)*(.61+.65*canopy)*bounce;
        vec3 skyReflection=vec3(.61,.77,1.)*(.17+.83*horizon)*(.008+.08*fresnel);
        // Slight differences between adjacent sheets of painted steel.
        float grain=.56*steelNoise(p*3.)+.44*mix(steelNoise(p*vec3(17.,4.,20.)),.5,smoothstep(40.,120.,length(vViewPosition)));
        float breakUp=1.+.17*(grain-.5)+.125*(steelNoise(p*.9)-.5);
        float rain=steelNoise(p*vec3(6.4,.42,5.7));
        // Slight waviness of curved steel sheets. Disturb the reflected light,
        // never the silhouettes or the datum of the 112-foot casting.
        float finish=steelNoise(p*vec3(.85,.64,.61));
        float sheet=steelNoise(p*vec3(1.73,2.23,1.36));
        skyReflection*=.78+.29*finish+.15*sheet;
        breakUp+=.10*(rain-.5)+.142*(finish-.5);
        float contact=mix(.27,1.,smoothstep(.10,1.32,p.y));
        float backlight=pow(max(0.,dot(N,normalize(vec3(-.83,.41,-.15)))),3.);
        float coldRim=pow(max(0.,dot(N,normalize(vec3(.91,.19,-.36)))),3.);
        float lowerMask=smoothstep(5.,14.,p.y)*(1.-smoothstep(16.,21.,p.y));
        float throat=smoothstep(6.2,10.4,p.y)*(1.-smoothstep(13.46,15.75,p.y))*smoothstep(2.,4.23,p.z);
        float narrowBounce=exp(-1.68*abs(p.x))*max(0.,N.z);
        skyIrradiance+=backlight*vec3(.51,.69,1.03)+vec3(.38,.36,.34)*lowerMask;
        vec3 sky=(skyIrradiance*diffuseColor.rgb+skyReflection)*(.83+.57*coldRim);
        float glint=pow(max(0.,dot(normalize(vec3(.73,.15,.667)),N)),9.);
        sky+=vec3(.018,.021,.026)*glint*smoothstep(5.,16.,p.y);
        // Soft reflection of the low, bright horizon along the temporal
        // plane, edges of the nose, and the shoulder-facing tresses.
        float glancing=pow(max(0.,1.-abs(dot(normal,V))),1.71);
        sky+=vec3(.033,.044,.059)*glancing*smoothstep(-.55,.3,N.y)*(.35+.65*abs(N.x));
        // The coating responds with broad sky reflections. Suppress hard
        // specular glints from the direct light on this very dark paint.
        float coating=1.-smoothstep(.07,.16,diffuseColor.r);
        float daylight=(1.-night)*coating;
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.58,.64,.7)+sky,daylight);
        // A bronze finish picks up reflected sky on its shaded side.
        outgoingLight+=daylight*vec3(.014,.017,.021)*backlight;
        outgoingLight+=(1.-night)*metalness*sqrt(max(diffuseColor.rgb, vec3(0.)))*(.108+.11*horizon)*smoothstep(.25,.48,metalness);
        outgoingLight+=throat*(.27+.73*narrowBounce)*vec3(.014,.016,.02)*(1.-night*.39);
        outgoingLight*=breakUp*contact;
        vec3 reflected=vec3(.28,.47,.86)*(.12+leftFill*1.58+rightFill*.51);
        reflected+=vec3(.43,.72,.91)*pow(leftFill,8.)*2.55;
        vec3 aureole=vec3(1.,.57,.22)*spot;
        outgoingLight+=night*(diffuseColor.rgb*reflected+sqrt(max(diffuseColor.rgb, vec3(0.)))*aureole*1.68);
        outgoingLight*=mix(1.,.26,pow(clamp(bustShade,0.,1.),.74));
      `
        : `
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
        float row=clamp(floor((dz-2.585)/1.29),0.,2.);
        vec2 toBollard=abs(vec2(inset,dz-3.23-1.29*row));
        float stepContact=exp(-9.7*length(max(vec2(0.),toBollard-vec2(.127,.14))));
        float stair=1.-.67*stepContact*(1.-smoothstep(.651,.823,q.y+row*.206));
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
        outgoingLight+=night*(blue*diffuseColor.rgb+amber*pow(diffuseColor.rgb,vec3(.71))*(.64+.48*abs(plazaN.y)));
      `
      shader.fragmentShader =
        (steel
          ? `
        varying float bustShade;
        float steelHash(vec3 p){
          p=fract(p*.1031);
          p+=dot(p,p.zyx+31.7);
          return fract((p.x+p.y)*p.z);
        }
        float steelNoise(vec3 p) {
          vec3 a=floor(p),u=fract(p);
          u=u*u*(3.-2.*u);
          vec3 d=vec3(1.,0.,0.);
          return mix(
            mix(mix(steelHash(a),steelHash(a+d.xyz),u.x),mix(steelHash(a+d.yxz),steelHash(a+d.xxy),u.x),u.y),
            mix(mix(steelHash(a+d.yzx),steelHash(a+d.xyx),u.x),mix(steelHash(a+d.yxx),steelHash(a+d.xxx),u.x),u.y),u.z);
        }
      `
          : '') +
        'uniform float bustLamp; varying vec3 plazaP; varying vec3 plazaN;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            steel
              ? '#include <map_fragment>'
              : `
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

export function adiyogi(intensity = { value: 0.16 }): T.Group {
  const group = new T.Group()
  const lod = new T.LOD()
  const far = model(false)
  lod.addLevel(model(true, far.proxy).group, 0)
  lod.addLevel(far.group, 108, 0.08)
  group.add(lod)
  lighting(group, intensity)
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
