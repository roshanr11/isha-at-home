/** Original interpretive mesh of the Coimbatore monument. See research/adiyogi.md.
 * All coordinates in metres with +z out from the face. No downloaded mesh or textures.
 */
import * as T from 'three'
import { Forms, surface, shade, dark, black, bronze, gold } from './forms'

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
  surface(cols: number, rows: number, gen: (u: number, v: number) => SurfacePoint, loop = true) {
    if (!this.fine) {
      cols = min(cols, max(6, Math.round(cols * 0.33)))
      rows = min(rows, max(4, Math.round(rows * 0.33)))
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
    // The reduced tier samples a subset of frames from the same path.
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const frames = curve.computeFrenetFrames(m, false)
    const centers = curve.getSpacedPoints(m)
    this.surface(n, m, (u, v) => {
      const i = Math.round(v * m),
        b = frames.binormals[i],
        a = frames.normals[i],
        c = centers[i]
      const groove = flutes ? pow((cos(TAU * u * flutes + 2 * v) + 1) * 0.5, 2) : 0
      const r = (typeof radius === 'number' ? radius : radius(v)) * (1 - 0.065 * groove)
      const width = flutes ? 0.6 : 1,
        ca = cos(TAU * u),
        sa = sin(TAU * u)
      const p = Math.sign(ca) * pow(abs(ca), width) * r,
        q = Math.sign(sa) * pow(abs(sa), width) * r
      return [c.x + p * a.x + q * b.x, c.y + p * a.y + q * b.y, c.z + p * a.z + q * b.z, 1 - groove * 0.28]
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
  [11.62, 3.21, 9.28, 5.42],
  [12.08, 5.04, 9.68, 2.77],
  [13.18, 5.92, 9.68, -1.61],
  [15.8, 6.54, 9.25, -4.27],
  [18.77, 6.99, 8.96, -6],
  [20.39, 7.09, 8.85, -6.78],
  [22.47, 6.97, 8.43, -6.98],
  [24.48, 7.12, 8.23, -6.8],
  [26.55, 7.04, 7.72, -6.03],
  [29.04, 6.14, 6.48, -4.96],
  [31.29, 3.42, 4, -2.25],
  [31.98, 0.09, 0.88, 0.81],
]
const eyeHeight = (x: number) => 21.14 - 0.169 * (x - 2.76) ** 2 - 0.057 * (x - 2.76)
const browHeight = (x: number) => 23.91 - 0.125 * (x - 2.48) ** 2
const mouthHeight = (x: number) =>
  15.94 - 0.42 * sat((x - 1.45) / 1.36) ** 1.25 + 0.084 * bell(x - 3.02, 0.31)

// A single continuous surface covers the nose, eyelids, lips and the face.
function face(x: number, y: number) {
  const a = abs(x),
    e = y - eyeHeight(a),
    b = y - browHeight(a),
    l = y - mouthHeight(a)
  const mouth = bell(a, 3.42) * sat((3.24 - a) / 0.59)
  const orbital = bell(a - 3, 2.32),
    eye = bell(a - 3.01, 2.43) * sat((2.36 - abs(a - 2.96)) / 0.72)
  const noseWidth = 0.91 + 0.15 * bell(y - 18, 1.36) + 0.24 * sat((y - 20) / 3)
  const noseH = sample(
    [
      [17.05, 0],
      [17.55, 0.86],
      [17.86, 2.04],
      [18.41, 2.16],
      [19.16, 1.87],
      [21, 1.21],
      [22.9, 0.57],
      [24.24, 0.13],
      [26, 0],
    ],
    y,
    1,
  )
  const nostril = bell(a - 0.875, 0.43) * bell(y - 17.81 + 0.06 * bell(a - 1.31, 0.44), 0.204)
  let z = 0
  z += orbital * (-1.16 * bell(e - 0.75, 1.42) + 0.11 * bell(e + 1.18, 0.66)) // orbit
  z += eye * 1.55 * bell(e - 0.58, 0.7) + 0.09 * bell(e + 0.29, 0.21) * orbital
  z -= eye * (0.24 * bell(e, 0.135) + 0.12 * bell(e - 1.24, 0.112))
  z += bell(a - 2.79, 2.77) * 0.46 * bell(b, 1.23) // brow ridge
  z += bell(a - 4.12, 1.82) * 0.51 * bell(y - 18.76, 1.66) // zygoma
  z -= bell(a - 4.32, 1.66) * 0.12 * bell(y - 16.48, 1.78)
  z += noseH * bell(a, noseWidth) + 1.16 * bell(a - 1.191, 0.57) * bell(y - 18.26, 0.68)
  z -= 0.15 * bell(a - 1.65, 0.19) * bell(y - 18.25, 0.66)
  z -= 0.58 * nostril
  z += 0.31 * bell(a, 2.27) * bell(y - 15.92, 1.76)
  z += 0.087 * bell(a - 0.47, 0.22) * bell(y - 16.88, 0.45) // philtrum
  z += mouth * (0.96 * bell(l - 0.41, 0.49) - 0.24 * bell(l, 0.105))
  z += 1.09 * bell(a, 2.19) * sat((2.39 - a) / 1.17) * bell(l + 0.52, 0.49)
  z -= 0.22 * bell(a - 2.92, 0.23) * bell(l, 0.33)
  z -= 0.29 * bell(l + 1.11, 0.32) * bell(a, 1.83)
  z += 0.32 * bell(y - 12.92, 1.03) * bell(a, 2.63)
  const shade =
    (1 - 0.83 * eye * bell(e, 0.15)) *
    (1 - 0.28 * orbital * bell(e - 0.89, 1.96)) *
    (1 - 0.66 * sat(mouth * 2) * bell(l - 0.28, 0.46)) *
    (1 - 0.94 * nostril) *
    (1 - 0.16 * bell(l + 1.07, 0.4) * bell(a, 2.1))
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
  return [x, y, z, shade * (0.66 + 0.34 * sat((y - 11.7) / 2))]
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
      line.push([x * d, y, maskDepth(x, y) + 0.195])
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
    s.ellipsoid([7.09 * d, 16.96, 4.09], [0.85, 1.68, 0.72])
  }
  for (let i = 0; i < s.pos.length; i += 3) {
    const y = s.pos[i + 1]
    s.pos[i] *= 0.752
    s.pos[i + 1] = 14.16 + (y - 11.45) * 0.856
    s.pos[i + 2] *= 0.804
  }
}

function torso(s: Batch) {
  const form: Section[] = [
    [0.02, 22.5, 11.2, -10.11],
    [1.8, 21.71, 10.82, -10.26],
    [4.2, 19.64, 10.12, -10.26],
    [5.85, 16.37, 9.57, -9.91],
    [6.48, 10.1, 8.18, -8.74],
    [7.14, 6.66, 6.49, -6.48],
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
      bell(abs(x) - y * 0.281, 0.74) * 0.57 * bell(y - 11.02, 4.45) +
      0.29 * bell(x, 0.86) * bell(y - 12.4, 2.54) -
      0.25 * bell(x, 1.04) * bell(y - 6.72, 1.21)
    const collar = 0.33 * bell(y - 0.143 * abs(x) - 5.12, 0.65) * bell(abs(x) - 5.51, 4.28)
    const chest = 0.48 * bell(abs(x) - 7.51, 5.7) * bell(y - 2.26, 2.98)
    const shoulder = 0.6 * bell(abs(x) - 16, 3.88) * bell(y - 3.75, 1.96)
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
  s.ellipsoid([0, 22.58, -1.94], [6.88, 10.61, 7.37], 47, 28)
  for (const d of [-1, 1]) {
    s.sweep(
      [
        [3.86 * d, 27.57, 0.54],
        [5.55 * d, 25.03, 1.45],
        [6.12 * d, 23.32, 0.29],
        [6.3 * d, 19.98, -0.82],
        [6.98 * d, 16.88, -1.74],
        [7.27 * d, 12.2, -2.51],
      ],
      (t) => 0.76 + 1.05 * sin(PI * t),
      14,
      32,
      3,
    )
    s.sweep(
      [
        [5.05 * d, 22.35, -0.03],
        [6.95 * d, 19.68, 0.57],
        [6.91 * d, 16.81, 1.3],
        [6.49 * d, 13.57, 2.77],
        [7.11 * d, 9.59, 4.44],
        [8.1 * d, 7.51, 5.02],
        [12.48 * d, 5.9, 4.76],
      ],
      (t) => 0.37 + 0.59 * sin(PI * t),
      15,
      34,
      2,
    )
  }
  s.ellipsoid([0, 10.8, -4.1], [8.17, 10.52, 7.58], 30, 22)
  for (const d of [-1, 1]) {
    // Locks sweep back and flare at the shoulders.
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.042) / 4.46,
        a = d * (6.03 * k),
        b = sqrt(1 - k * k),
        w = 1.05 + 0.148 * sin(7.8 * i + d)
      const strand: P[] = [
        [a * 0.69, 28.73 - 5.82 * k * k, 3.96 * b - 0.32],
        [a * 0.97, 29.43 - 5.62 * k * k, 5.12 * b - 0.52],
        [a * 1.11, 31.68 - 6.19 * k * k, 4.22 * b - 0.44],
        [a * 1.11, 32.88 - 6.03 * k * k, -1.23],
        [a * 1.09, 31.27 - 6.23 * k * k, -5.19 * b - 2],
        [a * 1.05, 25 - 4 * k, -8.91 * b - 1.62],
        [a * 1.28, 14, -9.81 * b - 1.6],
        [a * 1.52, 7, -10.97 * b - 1],
        [a * 1.66, 0.19, -9.23 * b - 0.05],
      ]
      s.color([0x222c36, 0x252e3a, 0x212833][i % 3])
      s.sweep(strand, (t) => w * (0.29 + 0.79 * sat(t * 19)), 16, 64, 2)
    }
    for (let i = 0; i < 7; i++) {
      const k = i / 6 + 0.025 * sin(i * 1.386 + d)
      const strand: P[] = [
        [4.67 * d, 26.3 - 3 * k, 0.26 - 6.23 * k],
        [(5.7 + 0.07 * i) * d, 24.25 - 6.8 * k, 1.09 - 8 * k],
        [(6.62 + 0.42 * i) * d, 18.39 - 5 * k, 0.67 - 7 * k],
        [(6.94 + 0.51 * i) * d, 14.48 - 4 * k, 2.44 - 7 * k],
        [(7.91 + 0.53 * i) * d, 8.35 - 3 * k, 4.83 - 6.65 * k],
        [(11.21 + 0.86 * i) * d, 6.03 - 3 * k, 4.72 - 7 * k],
        [(14.1 + 0.71 * i) * d, 3.44 - 2 * k, 1.49 - 6 * k],
        [(15 + 0.51 * i) * d, 1.53, -2.11 - 1 * k],
      ]
      s.sweep(
        strand,
        (t) => 0.18 + (1.45 + 0.18 * sin(i * 6.8 + t * 5)) * pow(sin(PI * t), 0.38),
        16,
        41,
        2,
      )
    }
  }
}

function ornaments(s: Batch, metal: Batch) {
  // Raised white mark following the forehead curvature.
  s.color(0xd6dbd9)
  s.surface(
    15,
    18,
    (u, v) => {
      const y = 25.52 + 2.2 * v,
        x = (u * 2 - 1) * 0.62 * pow(1 - v, 0.76) * sqrt(sat(1 - ((0.23 - min(v, 0.23)) / 0.23) ** 2))
      const z = maskDepth(x / 0.752, 11.45 + (y - 14.16) / 0.856) * 0.804
      return [x, y, z + 0.043 + 0.034 * sin(PI * u)]
    },
    false,
  )

  metal.color(0x969594)
  // Crescent, tips tapering away towards the sky.
  metal.surface(12, 40, (u, v) => {
    const a = PI * (0.872 + 0.81 * v),
      w = pow(sin(v * PI), 1.18),
      r = 3.45 + 0.35 * w * cos(TAU * u)
    return [7.96 + r * cos(a), 30.03 + r * sin(a), 4.75 + 0.26 * w * sin(TAU * u)]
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
  metal.color(0xaa7d48)
  for (const d of [-1, 1]) {
    metal.surface(12, 36, (u, v) => {
      const a = TAU * v,
        r = 0.604 + (0.147 - 0.088 * cos(a)) * cos(TAU * u)
      return [
        d * (5.39 + r * sin(a)),
        16.6 + r * cos(a) * 1.16,
        3.98 + (0.154 - 0.095 * cos(a)) * sin(TAU * u) - 0.15 * cos(a),
      ]
    })
    metal.ellipsoid([d * 5.39, 17.29, 3.65], [0.175, 0.25, 0.29])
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
      [-9.52, 6.74, 5.65],
      [-11.72, 6.5, 5.42],
      [-13.68, 5.69, 4.93],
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
    [12.36, 2.18, 7.57, 5.67],
    [13.21, 2.19, 7.81, 6.35],
    [13.72, 1.77, 8.21, 6.71],
    [14.04, 0.42, 7.81, 7.21],
  ]
  s.surface(36, 32, (u, v) => {
    const y = 6.74 + 7.3 * v,
      x = sin(TAU * u) * sample(hood, y, 1),
      z = interp(sample(hood, y, 3), sample(hood, y, 2), (1 + cos(TAU * u)) * 0.5)
    return [x - 7.43, y, z + 0.013 * sin(TAU * 16 * v) * sat(cos(TAU * u)), 1 - 0.28 * abs(x * 0.49)]
  })
  s.ellipsoid([-7.52, 13.58, 7.81], [0.63, 0.27, 0.69])
  s.color(0x141518)
  for (const d of [-1, 1]) s.ellipsoid([-7.52 + d * 0.53, 13.77, 8.32], [0.09, 0.075, 0.12], 9, 6)
  for (let i = first; i < s.pos.length; i += 3) s.pos[i + 2] += 1.33 * sat((12 - s.pos[i + 1]) / 3)
}

const pavilionZ = 33,
  rise = 0.103,
  treads = 6
/** Collision and standing height share the same local axes and stair dimensions. */
export function adiyogiHeight(x: number, z: number) {
  if (abs(x) > 40 || z < -16 || z > 60) return 0
  for (let i = treads - 1; i >= 0; i--) {
    if (abs(x) <= (43 - 0.74 * i) / 2 && abs(z - pavilionZ) <= (12.35 - 0.83 * i) / 2)
      return 0.045 + rise * (i + 1)
  }
  return 0.046
}

export function adiyogiBlocked(x: number, z: number) {
  if ((x / 23.2) ** 2 + (z / 13.2) ** 2 <= 1) return true
  const dx = abs(x),
    dz = z - pavilionZ
  if (dx < 5.41 && abs(dz) < 3.78) return true
  if (dz < 2.7 || dz > 6.38 || dx > 19.18) return false
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
      if (abs(dx - 4.82 - 2.76 * i) < 0.48 && abs(dz - 3.23 - 1.29 * j) < 0.48) return true
    }
  return false
}

/** The pavilion is a silhouette-level interpretation of the undated frontal view.
 * Setback is from the secondary plan. Do not treat its depth as measured. */
function forecourt(fine: boolean) {
  const f = new Forms()
  const z = pavilionZ,
    top = rise * treads + 0.044
  const paving = surface('granite', 0xf0f2f5)
  const stairs = surface('granite', 0xe9e2d6)
  const roof = surface('granite', 0x6f6463)
  const podium = surface('basalt', 0x6c6461)
  f.box(paving, 0, -0.024, 22, 80, 0.14, 76, 3.1)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 5; i++) f.box(roof, d * (3.37 + i * 7.3), 0.046, 49.5, 0.29, 0.014, 21, 2)
  }
  // Wide landing flanked by steps and regularly spaced low posts.
  for (let i = 0; i < treads; i++) {
    const h = (i + 1) * rise
    f.box(stairs, 0, h / 2 + 0.045, z, 43 - 0.74 * i, h, 12.35 - 0.83 * i, 3.3)
    f.box(podium, 0, h + 0.048, z + 5.9 - 0.415 * i, 6.2, 0.016, 0.34)
  }
  f.box(podium, 0, top + 0.018, z, 10.2, 0.038, 7.48, 3.5)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const x = d * (4.82 + i * 2.76),
          zz = z + 3.23 + j * 1.29,
          h = top - min(2 * j, 5) * rise
        f.box(paving, x, h + 0.221, zz, 0.39, 0.7, 0.4)
        f.box(stairs, x, h + 0.576, zz, 0.42, 0.058, 0.43)
        if (fine) {
          f.box(stairs, x, h + 0.495, zz + 0.201, 0.28, 0.024, 0.015)
          f.box(stairs, x, h + 0.043, zz + 0.201, 0.3, 0.029, 0.019)
          f.box(paving, x, h + 0.28, zz + 0.201, 0.218, 0.218, 0.014).rotation.z = PI / 4
          f.box(stairs, x, h + 0.28, zz + 0.214, 0.156, 0.156, 0.018).rotation.z = PI / 4
          f.ball(paving, x, h + 0.28, zz + 0.23, 0.061, 0.061, 0.021, 7)
        }
      }
    for (const x of [3.18, 5.05]) {
      const a = x * d
      for (let i = 0; i < 5; i++) {
        const zz = z - 2.72 + 1.5 * i
        f.post(bronze, a, top + 0.315, zz, 0.024, 0.63, 0.021, 8)
        f.ball(bronze, a, top + 0.631, zz, 0.042, 0.059, 0.042, 8)
      }
      for (let i = 0; i < 3; i++)
        f.rod(bronze, [a, top + 0.12 + 0.212 * i, z - 2.72], [a, top + 0.12 + 0.212 * i, z + 3.28], 0.013)
    }
    // Low metal railing across the top landing, broken for the central approach.
    for (let i = 0; i < 3; i++) {
      const xx = d * (0.84 + i * 1.13)
      f.lathe(
        bronze,
        xx,
        top + 0.038,
        z + 3.45,
        [
          [0.079, 0],
          [0.079, 0.03],
          [0.043, 0.062],
          [0.022, 0.149],
          [0.022, 0.46],
          [0.042, 0.5],
          [0.023, 0.535],
          [0.012, 0.574],
        ],
        10,
      )
      if (i < 2) {
        for (const h of [0.14, 0.4])
          f.rod(bronze, [xx, top + h, z + 3.45], [xx + 1.13 * d, top + h, z + 3.45], 0.012, 0.012, 6)
        if (fine) {
          const cx = xx + 0.565 * d
          f.rod(bronze, [cx - 0.158, top + 0.134, z + 3.45], [cx, top + 0.404, z + 3.45], 0.012)
          f.rod(bronze, [cx + 0.158, top + 0.134, z + 3.45], [cx, top + 0.404, z + 3.45], 0.012)
        }
      }
    }
    for (const zz of [z + 1.19, z - 1.19]) {
      const x = d * 2.16
      f.box(stairs, x, top + 0.164, zz, 0.55, 0.32, 0.53)
      f.box(paving, x, top + 0.89, zz, 0.29, 1.26, 0.28)
      f.box(bronze, x, top + 0.34, zz, 0.42, 0.085, 0.41)
      f.box(paving, x, top + 1.465, zz, 0.48, 0.14, 0.43)
      f.box(stairs, x, top + 1.564, zz, 0.72, 0.094, 0.63)
      if (fine) {
        f.box(stairs, x, top + 0.094, zz, 0.59, 0.117, 0.57)
        f.box(dark, x, top + 0.23, zz, 0.558, 0.031, 0.532)
        f.box(stairs, x, top + 0.382, zz, 0.394, 0.054, 0.383)
        f.box(paving, x, top + 1.39, zz, 0.39, 0.06, 0.38)
        f.box(bronze, x, top + 1.52, zz, 0.63, 0.032, 0.61)
      }
      if (fine)
        for (const dx of [-0.1, 0, 0.1]) f.box(bronze, x + dx, top + 0.89, zz + 0.14, 0.009, 0.94, 0.016)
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
  f.box(paving, 0, top + 1.65, z, 5.65, 0.135, 3.36)
  f.box(bronze, 0, top + 1.76, z, 6.04, 0.083, 3.81)
  f.box(roof, 0, top + 1.858, z, 6.3, 0.122, 3.96)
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
      f.box(bronze, x, top + 1.596, z, 0.051, 0.063, 3.29)
    }
  f.lathe(
    surface('granite', 0xb26c52),
    0,
    top + 1.914,
    z,
    [
      [0.85, 0],
      [0.78, 0.139],
      [0.57, 0.292],
      [0.36, 0.415],
      [0.18, 0.442],
      [0, 0.46],
    ],
    28,
  )
  f.lathe(
    gold,
    0,
    top + 2.33,
    z,
    [
      [0.128, 0],
      [0.096, 0.071],
      [0.05, 0.103],
      [0.068, 0.146],
      [0, 0.226],
    ],
    15,
  )
  f.box(dark, 0, top + 0.54, z - 1.14, 3.72, 1.04, 0.23)
  f.box(bronze, 0, top + 1.061, z - 1.14, 3.77, 0.055, 0.26)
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
  f.post(bronze, 0, top + 0.215, z, 0.611, 0.12, 0.51)
  f.lathe(
    black,
    0,
    top + 0.265,
    z,
    [
      [0.44, 0],
      [0.46, 0.07],
      [0.32, 0.14],
      [0.3, 0.42],
      [0.275, 0.6],
      [0.193, 0.73],
      [0.108, 0.787],
      [0, 0.805],
    ],
    24,
  )
  f.post(bronze, 0, top + 0.481, z, 0.315, 0.028, 0.315)
  if (fine)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.702
      // Subdued circular reliefs stand in for details below photographic resolution.
      f.ball(bronze, x, top + 0.638, z - 1.004, 0.156, 0.178, 0.038, 12)
      if (i !== 0)
        for (let a = 0; a < 10; a++) {
          const k = (a * TAU) / 10
          f.ball(
            bronze,
            x + sin(k) * 0.156,
            top + 0.638 + cos(k) * 0.186,
            z - 1.021,
            0.048,
            0.065,
            0.032,
            7,
          )
        }
      f.ball(dark, x, top + 0.638, z - 0.982, 0.116, 0.139, 0.029, 12)
    }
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
  result.add(shade(0, 0, 64, 35, 0.62, 0.053), shade(0, z, 10, 6, 0.59, top + 0.062))
  result.name = 'Yogeshwar Linga • approximate pavilion and approach'
  return result
}

function model(fine: boolean): T.Group {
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
  group.add(metal.mesh('Adiyogi • ornaments', 0.48, 0.49))
  group.add(sculpture.mesh('Adiyogi • steel', 0.594, 0.096))
  group.add(forecourt(fine))
  return group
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
        'varying vec3 plazaP; varying vec3 plazaN;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n plazaP=position; plazaN=normal;',
        )
      const wash = steel
        ? `
        vec3 N=normalize(plazaN);
        float leftFill=max(0.,dot(N,vec3(-.74,.51,.44)));
        float rightFill=max(0.,dot(N,vec3(.76,.05,.63)));
        float spot=exp(-1.49*length(vec3(q.x-5.3,q.y-17.8,q.z-3.6)));
        // Broad cool skylight catches the raised planes of the painted steel.
        // View-space terms follow the camera when walking around the sculpture.
        vec3 V=normalize(vViewPosition);
        float fresnel=pow(1.-clamp(dot(normal,V),0.,1.),3.);
        vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        float horizon=smoothstep(-.53,.68,R.y);
        float canopy=dot(normalize(vec3(-.68,.38,.61)),N)*.5+.5;
        float bounce=.53+.47*max(N.y,.0);
        vec3 skyIrradiance=vec3(.62,.82,1.13)*(.31+.62*canopy)*bounce;
        vec3 skyReflection=vec3(.53,.68,.90)*(.10+.90*horizon)*(.006+.092*fresnel);
        // Soft, mottled panel finish. Noise is fixed in object space and
        // fades at grazing distances to avoid shimmer in the far tier.
        vec3 p=plazaP;
        float grain=.62*steelNoise(p*3.)+.38*mix(steelNoise(p*vec3(17.,4.,20.)),.5,smoothstep(40.,120.,length(vViewPosition)));
        float breakUp=1.+.118*(grain-.5)+.058*(steelNoise(p*.9)-.5);
        // Subtle vertical weathering, fixed to the metal rather than the image.
        float rain=steelNoise(p*vec3(6.4,.42,5.7));
        breakUp+=.066*(rain-.5);
        float collarOcclusion=1.-.18*smoothstep(11.,14.,p.y)*(1.-smoothstep(14.,16.,p.y));
        float contact=mix(.35,1.,smoothstep(.10,1.32,p.y));
        float backlight=pow(max(0.,dot(N,normalize(vec3(-.83,.41,-.15)))),3.);
        float faceMask=smoothstep(8.,19.,p.y);
        float lowerMask=smoothstep(5.,14.,p.y)*(1.-smoothstep(16.,21.,p.y));
        skyIrradiance+=backlight*vec3(.51,.69,1.03)+vec3(.47,.41,.32)*lowerMask;
        outgoingLight+=(.65+.08*faceMask)*(1.-night)*(skyIrradiance*diffuseColor.rgb+skyReflection);
        outgoingLight*=breakUp*collarOcclusion*contact;
        vec3 reflected=vec3(.28,.47,.86)*(.12+leftFill*1.58+rightFill*.51);
        reflected+=vec3(.43,.72,.91)*pow(leftFill,8.)*2.55;
        vec3 aureole=vec3(1.,.57,.22)*spot;
        outgoingLight+=night*(diffuseColor.rgb*reflected+sqrt(diffuseColor.rgb)*aureole*1.68);
      `
        : `
        float dz=q.z-33.;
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
        float postContact=exp(-16.*max(0.,length(p-vec2(2.16,1.19))-.26));
        float plinthContact=exp(-9.*length(max(abs(p)-vec2(1.65,.75),vec2(0.))));
        float floorAO=1.-min(.74,.76*postContact+.78*plinthContact)*(1.-smoothstep(.7,.87,q.y));
        float ledgeAO=1.-.35*exp(-13.*abs(q.y-2.246))*smoothstep(.7,1.,abs(plazaN.y));
        float stepAO=1.-.34*exp(-28.*abs(mod(abs(dz)-4.1+.2075,.415)-.2075))*smoothstep(4.1,4.18,abs(dz))*(1.-smoothstep(6.18,6.19,abs(dz)));
        float stoneJoin=abs(fract((q.x+.08)/1.43)-.5);
        float joints=1.-.23*exp(-128.*stoneJoin)*(1.-smoothstep(.66,.72,q.y));
        float shadow=exp(-.76*max(0.,q.y-.04)*10.)*exp(-.036*pow(max(0.,q.x-21.),2.));
        float foot=exp(-3.71*max(0.,abs(dz)-6.04));
        float inset=min(1.,abs(q.x-4.82-2.76*clamp(floor((q.x-3.44)/2.76),0.,5.)));
        float stair=1.-.32*exp(-3.1*inset)*smoothstep(2.8,3.45,dz)*(1.-smoothstep(6.12,6.4,dz));
        outgoingLight*=occlusion*(1.-.48*foot*shadow)*stair*floorAO*ledgeAO*stepAO*joints;
        outgoingLight+=(1.-night)*(.083+.19*inside)*pow(diffuseColor.rgb,vec3(.72))*vec3(.91,.77,.62)*
          (1.-smoothstep(2.29,2.42,q.y))*smoothstep(.64,.86,q.y)*smoothstep(26.,29.,q.z);
        outgoingLight+=night*(blue*diffuseColor.rgb+amber*pow(diffuseColor.rgb,vec3(.71))*(.64+.48*abs(plazaN.y)));
      `
      shader.fragmentShader =
        (steel
          ? `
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
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 q=vec3(abs(plazaP.x),plazaP.y,plazaP.z);
          float night=smoothstep(.16,1.,bustLamp);
          ${wash}
          #include <opaque_fragment>`,
        )
    }
  })
}

export function adiyogi(intensity = { value: 0.16 }): T.Group {
  const group = new T.Group()
  const lod = new T.LOD()
  lod.addLevel(model(true), 0)
  lod.addLevel(model(false), 108, 0.08)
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
