/**
 * The freestanding comparison has no georeferenced coordinates. Its shaft
 * profile is reused as a typological study in the inferred garden bays.
 * The lower relief is an abstract study of depth and rhythm. Source and
 * unresolved details are recorded in research/spanda-study.md.
 */
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Forms, PI, random, shade, surface } from './forms'

const { cos, sin, abs, sqrt, exp } = Math
const rise = 0.268
const spacing = 2.205

// Each ring records height over the paving, half width and corner cut.
// Changing a single ring from square to octagonal also alters the silhouette.
const courses = [
  [0, 0.161, 0.009],
  [0.017, 0.166, 0.008],
  [0.042, 0.166, 0.009],
  [0.051, 0.161, 0.01],
  [0.059, 0.161, 0.01],
  [0.064, 0.155, 0.012],
  [0.073, 0.162, 0.01],
  [0.109, 0.162, 0.01],
  [0.119, 0.154, 0.013],
  [0.164, 0.151, 0.014],
  [0.269, 0.151, 0.014],
  [0.279, 0.154, 0.012],
  [0.301, 0.154, 0.012],
  [0.313, 0.149, 0.012],
  [0.978, 0.149, 0.012],
  [1.013, 0.147, 0.015],
  [1.034, 0.144, 0.023],
  [1.057, 0.126, 0.036],
  [1.081, 0.119, 0.058],
  [1.282, 0.119, 0.058],
  [1.311, 0.126, 0.06],
  [1.319, 0.128, 0.061],
  [1.326, 0.127, 0.061],
  [1.336, 0.135, 0.06],
  [1.362, 0.135, 0.06],
  [1.373, 0.127, 0.053],
  [1.398, 0.125, 0.037],
  [1.415, 0.12, 0.027],
  [1.578, 0.12, 0.026],
  [1.599, 0.124, 0.016],
  [1.632, 0.133, 0.01],
  [2.059, 0.133, 0.01],
  [2.081, 0.124, 0.019],
  [2.111, 0.106, 0.057],
  [2.296, 0.106, 0.057],
  [2.32, 0.115, 0.05],
  [2.337, 0.119, 0.047],
  [2.358, 0.119, 0.047],
  [2.368, 0.122, 0.047],
  [2.383, 0.122, 0.047],
  [2.414, 0.115, 0.048],
  [2.623, 0.115, 0.048],
  [2.656, 0.123, 0.02],
  [2.679, 0.132, 0.008],
  [2.903, 0.132, 0.008],
  [2.931, 0.128, 0.012],
  [2.959, 0.151, 0.017],
  [3.022, 0.157, 0.016],
]
function shaft() {
  const p: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  let prev: number[][] = []
  for (const [y, r, c] of courses) {
    const ring = [
      [-r + c, y, r],
      [r - c, y, r],
      [r, y, r - c],
      [r, y, -r + c],
      [r - c, y, -r],
      [-r + c, y, -r],
      [-r, y, -r + c],
      [-r, y, r - c],
    ]
    if (prev.length) {
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8,
          offset = p.length / 3
        for (const xyz of [prev[j], prev[k], ring[j], ring[k]]) {
          const [x, h, z] = xyz
          p.push(x, h, z)
          const a = (PI * j) / 4
          uv.push((x * cos(a) - z * sin(a) + j * 0.19) * 2.5, h * 2.5)
        }
        indices.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3)
      }
    }
    prev = ring
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Relief heights depend on distance to a small family of worn curves.
// Shallow facets and changing curvature remain readable from the side.
// Exact iconography is unresolved. Leave rear and outside faces plain.
function carving(seed: number, short: boolean, compact: boolean) {
  const w = short ? 0.219 : 0.266,
    h = short ? 0.348 : 0.703
  const g = new T.PlaneGeometry(w, h, compact ? 10 : 50, compact ? (short ? 8 : 18) : short ? 58 : 124)
  const { position, uv } = g.attributes
  const rnd = random(seed)
  for (let i = 0; i < position.count; i++) {
    const u = (2 * position.getX(i)) / w,
      v = (2 * position.getY(i)) / h
    const x = u + 0.035 * sin(v * 10 + seed),
      z = v + 0.01 * sin(u * 14)
    const ridge = (d: number, b = 0.09) => exp(-((d / b) ** 2))
    const ellipse = (a: number, b: number, r: number, s: number) => Math.hypot((x - a) / r, (z - b) / s)
    const shoulder = ellipse(0, 0.34, 0.78, 0.46)
    const arch = ellipse(0, 0.48, 0.82, 0.456)
    let depth = 0.008
    depth += 0.011 * ridge(abs(u) - 0.929, 0.045) + 0.007 * ridge(abs(v) - 0.956, 0.023)
    depth += 0.017 * ridge(arch - 1, 0.088) * T.MathUtils.smoothstep(z, 0.32, 0.55)
    depth += 0.009 * ridge(shoulder - 1, 0.088)
    depth += 0.019 * ridge(ellipse(0, 0.44, 0.38, 0.206), 0.81)
    depth += 0.017 * ridge(ellipse(0.06, -0.09, 0.45, 0.4), 0.99)
    for (const s of [-1, 1]) {
      depth += 0.012 * ridge(x - s * (0.56 + 0.12 * sin(11 * z + seed)), 0.122) * ridge(z, 0.55)
      depth += 0.013 * ridge(ellipse(s * 0.51, 0.047, 0.229, 0.119) - 1, 0.304)
      depth += 0.013 * ridge(ellipse(s * 0.216, -0.475, 0.21, 0.306), 1)
      depth += 0.01 * ridge(ellipse(s * 0.47, -0.51, 0.234, 0.148) - 1, 0.34)
    }
    depth += 0.009 * ridge(z + 0.798, 0.036) + 0.008 * ridge(z + 0.886, 0.027)
    depth += 0.0018 * (rnd() - 0.5) + 0.00081 * sin(42 * x + 17 * v)
    const mask = 1 - T.MathUtils.smoothstep(Math.max(abs(u), abs(v)), 0.94, 1)
    position.setZ(i, depth * mask - 0.0007)
    uv.setXY(i, u * w * 1.25 + 0.21, v * h * 1.25)
  }
  g.computeVertexNormals()
  return g
}

function pillar(s: number, part: 'study' | 'center' | 'wing' = 'study') {
  const compact = part !== 'study'
  const f = new Forms()
  const granite = surface('granite', 0xffe6ea, 0.92)
  granite.color.multiplyScalar(1.23)
  granite.bumpMap = granite.map
  granite.bumpScale = 0.003
  const edges = surface('granite', 0xeed1d4, 0.94)
  edges.bumpMap = edges.map
  edges.bumpScale = 0.002
  function block(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.005,
  ) {
    const g = new RoundedBoxGeometry(w, h, d, compact ? 1 : 2, r)
    const { position: p, normal: n, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i)
      uv.setXY(i, (abs(n.getX(i)) > 0.6 ? c : a) * 1.71 + x, (abs(n.getY(i)) > 0.6 ? c : b) * 1.71 + z)
    }
    return f.add(g, m, x, y, z)
  }
  // Jointed paving and two raised platforms. Only a short sample is shown.
  const span = 1.725,
    depth = 1.576,
    dx = 0.286 * s
  if (!compact) {
    const dark = surface('granite', 0x847074)
    const terracotta = surface('clay', 0xe0b0a3)
    const white = surface('', 0xf3e5d8)

    block(terracotta, dx, 0.097, 0, span, 0.194, depth, 0.013)
    block(dark, dx, 0.195, 0, span + 0.009, 0.012, depth + 0.006, 0.003)
    const rnd = random(42)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const w = span / 4,
          d = depth / 4
        block(
          rnd() < 0.33 ? edges : granite,
          dx + (i - 1.5) * w,
          0.233,
          (j - 1.5) * d,
          w - 0.003,
          0.069 + rnd() * 0.002,
          d - 0.003,
          0.006,
        )
      }
    // A small pale repeating line on the inward-facing riser, parallel to Z.
    const rim = dx - s * (span / 2 + 0.003)
    for (const y of [0.076, 0.088, 0.167, 0.178]) {
      f.rod(white, [rim, y, -depth / 2], [rim, y, depth / 2], 0.0028, 0.0028, 6)
    }
    for (let i = 0; i < 16; i++) {
      const z = ((i - 7.5) * depth) / 16
      for (const sign of [-1, 1]) {
        f.rod(white, [rim, 0.092, z + sign * 0.045], [rim, 0.162, z - sign * 0.045], 0.0032, 0.0032, 6)
        f.ball(white, rim, 0.127, z + sign * 0.035, 0.003, 0.006, 0.006, 6)
      }
      for (const y of [0.104, 0.15]) f.ball(white, rim, y, z, 0.003, 0.006, 0.006, 6)
    }
  }
  f.add(shaft(), granite, 0, rise)
  for (const short of [false, true]) {
    const y = rise + (short ? 1.84 : 0.652)
    const radius = short ? 0.133 : 0.149
    if (part !== 'wing')
      f.add(carving(4 + s, short, compact), granite, -s * radius, y).rotation.y = (-s * PI) / 2
    f.add(carving(7 + s, short, compact), granite, 0, y, radius)
  }
  // A short two-direction corbel with a softened cyma profile and a
  // pendant at the tip. Its reverse is conjectural and undecorated.
  const bracket = new T.Shape()
  bracket.moveTo(-0.287, 3.323)
  if (part === 'wing') {
    bracket.lineTo(0.306, 3.323)
    bracket.bezierCurveTo(0.306, 3.059, 0.177, 2.949, 0.034, 2.94)
  } else {
    bracket.lineTo(0.446, 3.323)
    bracket.bezierCurveTo(0.46, 3.276, 0.472, 3.215, 0.46, 3.164)
    bracket.lineTo(0.453, 3.14)
    bracket.lineTo(0.339, 3.14)
    bracket.bezierCurveTo(0.319, 3.216, 0.21, 3.145, 0.206, 3.067)
    bracket.bezierCurveTo(0.19, 3.006, 0.102, 2.948, 0.034, 2.94)
  }
  bracket.lineTo(-0.084, 2.94)
  bracket.bezierCurveTo(-0.205, 2.964, -0.272, 3.058, -0.287, 3.221)
  bracket.closePath()
  for (const angle of [s > 0 ? PI : 0, -PI / 2]) {
    const shape = new T.ExtrudeGeometry(bracket, {
      depth: 0.195,
      bevelSize: 0.017,
      bevelThickness: 0.017,
      bevelSegments: compact ? 1 : 4,
      curveSegments: compact ? 4 : 12,
    })
    shape.translate(0, 0, -0.0975).rotateY(angle)
    f.add(shape, granite, 0, rise)
  }
  // Flanking slabs in the oblique have plain inward rolls.
  if (part === 'wing') return f.finish()
  const x = -s * 0.397
  for (const [y, w, d, h] of [
    [3.145, 0.222, 0.275, 0.033],
    [3.102, 0.181, 0.246, 0.059],
    [3.06, 0.217, 0.274, 0.026],
  ]) {
    block(granite, x, y + rise, 0, w, h, d, 0.011)
  }
  f.lathe(
    edges,
    x,
    rise,
    0,
    [
      [0.001, 2.917],
      [0.019, 2.926],
      [0.038, 2.95],
      [0.063, 2.985],
      [0.071, 3.01],
      [0.071, 3.035],
      [0.055, 3.049],
      [0.003, 3.066],
    ],
    14,
  )
  for (const b of [-1, 1]) {
    f.rope(
      edges,
      [
        [s * 0.211, 3.06 + rise, b * 0.122],
        [s * 0.062, 2.972 + rise, b * 0.122],
        [-s * 0.071, 2.978 + rise, b * 0.122],
        [-s * 0.197, 3.105 + rise, b * 0.122],
        [-s * 0.26, 3.146 + rise, b * 0.122],
      ],
      0.012,
    )
  }
  if (compact) return f.finish()
  const wood = surface('bark', 0xe6a36c)
  // Short timber sample terminates just past the capital.
  block(wood, s * 0.333, 3.375 + rise, 0, 1.47, 0.102, 0.47, 0.012)
  for (let i = 0; i < 7; i++)
    block(wood, 0.41 * s, rise + 3.461, (i - 3) * 0.225, 1.54, 0.069, 0.222, 0.007)
  const group = f.finish()
  group.add(shade(0, 0, 0.82, 0.72, 0.78, rise + 0.0038), shade(dx, 0, 2.87, 2.37, 0.27, 0.002))
  group.position.x = s * spacing
  return group
}

export function spandaPillars() {
  const scene = new T.Group()
  scene.name = 'Unlocated study · Spanda garden photograph'
  return scene.add(pillar(-1), pillar(1))
}

export const gardenPost = (side: number, wing: boolean) => pillar(side, wing ? 'wing' : 'center')
