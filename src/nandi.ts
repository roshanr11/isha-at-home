import * as T from 'three'
import { Forms, PI, V, bronze, dark, gold, stone, shade, surface } from './forms'

// An original, approximate model of the reclining zebu. The front faces +Z.
// Ring entries are [centre X, centre Y, centre Z, radius, second radius].
// The first radius points across the body or across a curved appendage.
type Ring = [number, number, number, number, number]
function sculpt(f: Forms, m: T.Material, rings: Ring[], across = new V(1, 0, 0), sides = 14) {
  const curve = new T.CatmullRomCurve3(rings.map(([x, y, z]) => new V(x, y, z)))
  const section = new T.CatmullRomCurve3(rings.map((r, i) => new V(r[3], r[4], i)))
  const mesh = new T.BufferGeometry()
  const vertices: number[] = [],
    index: number[] = [],
    uv: number[] = []
  const steps = (rings.length - 1) * 2
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const p = curve.getPoint(t),
      n = curve.getTangent(t),
      s = section.getPoint(t)
    const b = new V().crossVectors(n, across).normalize()
    const a = new V().crossVectors(b, n)
    across = a
    for (let j = 0; j < sides; j++) {
      const angle = (2 * PI * j) / sides
      const v = p
        .clone()
        .addScaledVector(a, Math.max(0.001, s.x) * Math.cos(angle))
        .addScaledVector(b, Math.max(0.001, s.y) * Math.sin(angle))
      vertices.push(v.x, v.y, v.z)
      uv.push(j / sides, t)
      if (i === steps) continue
      const u = i * sides + j,
        w = i * sides + ((j + 1) % sides)
      index.push(u, w, u + sides, w, w + sides, u + sides)
    }
  }
  mesh.setIndex(index)
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.computeVertexNormals()
  f.add(mesh, m)
}

export function nandi(): T.Group {
  const f = new Forms()
  const iron = surface('', 0x303139, 0.49, 0.15),
    charcoal = surface('', 0x17191e, 0.44, 0.16)
  const inset = surface('', 0x090809, 0.73),
    burnished = surface('', 0x36363d, 0.36, 0.23)
  const glint = surface('', 0x090a0b, 0.18, 0.08)
  const sand = surface('granite', 0xd3ac70)
  // Recessed stone footing.
  f.box(dark, 0, 0.06, 0, 4, 0.12, 7)
  f.box(stone, 0, 0.145, 0, 3.91, 0.05, 6.91)
  f.box(dark, 0, 0.225, 0, 3.84, 0.11, 6.84)
  f.box(stone, 0, 0.315, 0, 3.94, 0.07, 6.94)
  // Body, shoulder and rising neck
  sculpt(
    f,
    iron,
    [
      [0, 1.55, -2.94, 0, 0],
      [0, 1.48, -2.8, 0.57, 0.67],
      [0, 1.49, -2.41, 0.91, 0.97],
      [0, 1.51, -1.91, 1.05, 1.13],
      [0, 1.49, -0.89, 1.22, 1.15],
      [0, 1.51, 0.17, 1.19, 1.2],
      [0, 1.52, 0.95, 0.96, 1.05],
      [0, 1.48, 1.44, 0.71, 0.73],
      [0, 1.51, 1.74, 0.42, 0.45],
      [0, 1.63, 1.85, 0, 0],
    ],
    undefined,
    24,
  )
  sculpt(
    f,
    iron,
    [
      [0, 1.57, 0.34, 0.73, 0.74],
      [0, 2.18, 0.34, 1.025, 1.08],
      [0, 2.48, 0.34, 0.981, 1.018],
      [0, 2.75, 0.34, 0.852, 0.934],
      [0, 2.99, 0.34, 0.718, 0.816],
      [0, 3.31, 0.34, 0.557, 0.66],
      [0, 3.53, 0.34, 0.32, 0.4],
      [0, 3.61, 0.34, 0, 0],
    ],
    undefined,
    20,
  )
  sculpt(
    f,
    iron,
    [
      [0, 1.62, 0.86, 0.68, 0.71],
      [0, 2, 1.31, 0.89, 0.76],
      [0, 2.46, 1.62, 0.78, 0.64],
      [0, 2.91, 1.78, 0.59, 0.54],
      [0, 3.38, 2.01, 0.5, 0.52],
      [0, 3.66, 2.16, 0.08, 0.09],
    ],
    undefined,
    20,
  )
  // Underside of jaw and folds of dewlap
  for (const s of [-1, 0, 1]) {
    sculpt(
      f,
      iron,
      [
        [s * 0.12, 2.88, 2.39, 0, 0],
        [s * 0.15, 2.6, 2.21, 0.13, 0.17],
        [s * 0.13, 2.16, 2.12, 0.13, 0.25],
        [s * 0.105, 1.79, 2, 0.09, 0.24],
        [s * 0.08, 1.41, 1.83, 0.05, 0.16],
        [0, 1.21, 1.69, 0, 0],
      ],
      undefined,
      12,
    )
  }
  // High skull, slightly dropped muzzle, upper lip and chin
  sculpt(
    f,
    iron,
    [
      [0, 3.28, 1.63, 0.21, 0.28],
      [0, 3.46, 1.99, 0.59, 0.584],
      [0, 3.4, 2.31, 0.65, 0.65],
      [0, 3.32, 2.56, 0.54, 0.5],
      [0, 3.24, 2.78, 0.405, 0.375],
      [0, 3.04, 3.2, 0.36, 0.25],
      [0, 2.94, 3.33, 0.27, 0.18],
      [0, 2.92, 3.37, 0, 0],
    ],
    undefined,
    20,
  )
  f.ball(charcoal, 0, 2.84, 2.96, 0.398, 0.154, 0.415, 14)
  f.ball(burnished, 0, 3.035, 3.12, 0.46, 0.248, 0.307, 16)
  f.rope(
    inset,
    [
      [-0.379, 2.91, 2.91],
      [-0.362, 2.865, 3.17],
      [0, 2.835, 3.38],
      [0.362, 2.865, 3.17],
      [0.379, 2.91, 2.91],
    ],
    0.023,
  )
  for (const s of [-1, 1]) {
    f.ball(iron, 0.29 * s, 3.105, 3.24, 0.191, 0.128, 0.166, 12).rotation.y = -0.26 * s
    f.ball(inset, 0.32 * s, 3.125, 3.371, 0.099, 0.052, 0.044, 10).rotation.y = 0.59 * s
    f.ball(iron, 0.32 * s, 3.127, 3.347, 0.129, 0.073, 0.03, 10).rotation.y = 0.59 * s
    f.ball(iron, 0.344 * s, 3.205, 2.42, 0.282, 0.39, 0.356, 14)
    f.ball(glint, 0.546 * s, 3.516, 2.555, 0.105, 0.084, 0.153).rotation.y = 0.32 * s
    const lid = [
      [0.436 * s, 3.534, 2.75],
      [0.547 * s, 3.625, 2.618],
      [0.617 * s, 3.62, 2.41],
      [0.598 * s, 3.577, 2.31],
    ]
    f.rope(iron, lid, 0.064)
    f.rope(
      charcoal,
      [
        [0.484 * s, 3.503, 2.69],
        [0.586 * s, 3.456, 2.57],
        [0.609 * s, 3.468, 2.425],
      ],
      0.035,
    )
    // Swept crescent horns with flared collars
    sculpt(
      f,
      burnished,
      [
        [s * 0.301, 3.737, 2.09, 0.232, 0.256],
        [s * 0.592, 3.765, 2.082, 0.209, 0.231],
        [s * 0.792, 3.83, 2.055, 0.176, 0.19],
        [s * 1.031, 4.059, 2.111, 0.126, 0.148],
        [s * 1.072, 4.374, 2.232, 0.084, 0.092],
        [s * 0.94, 4.674, 2.364, 0.045, 0.051],
        [s * 0.741, 4.906, 2.48, 0.001, 0.001],
      ],
      new V(0, 0, 1),
    )
    for (const x of [0.535, 0.606, 0.667])
      f.rod(
        charcoal,
        [s * x, 3.75, 2.084],
        [s * (x + 0.033), 3.758, 2.082],
        0.245 - (x - 0.535) * 0.183,
        undefined,
        16,
      )
    // Broad ears below the root of each horn.
    sculpt(
      f,
      iron,
      [
        [s * 0.41, 3.44, 2.007, 0.114, 0.148],
        [s * 0.691, 3.435, 1.991, 0.149, 0.161],
        [s * 0.979, 3.391, 2.008, 0.104, 0.219],
        [s * 1.203, 3.349, 2.106, 0.049, 0.17],
        [s * 1.402, 3.309, 2.195, 0, 0],
      ],
      new V(0, 0, 1),
    )
    f.ball(charcoal, 0.994 * s, 3.387, 2.116, 0.279, 0.135, 0.051).rotation.y = -0.28 * s
    f.rope(
      burnished,
      [
        [0.622 * s, 3.42, 2.093],
        [0.967 * s, 3.2, 2.123],
        [1.32 * s, 3.238, 2.185],
      ],
      0.034,
    )
    // Folded hindquarters and hooves.
    f.ball(iron, s * 0.846, 1.319, -1.894, 0.634, 0.944, 1.037, 16).rotation.x = 0.451
    sculpt(f, iron, [
      [s * 0.65, 1.48, -2.27, 0.316, 0.48],
      [s * 1.029, 1.1, -1.926, 0.445, 0.535],
      [s * 1.22, 0.886, -1.184, 0.345, 0.398],
      [s * 1.319, 0.756, -0.775, 0.239, 0.222],
      [s * 1.25, 0.684, -0.614, 0, 0],
    ])
    f.ball(iron, s * 1.22, 0.621, -1.68, 0.311, 0.27, 0.841, 12)
    f.ball(charcoal, s * 1.317, 0.537, -0.802, 0.2, 0.173, 0.364, 11)
    // One near knee propped up, the opposite leg folded flat.
    const lift = s === 1 ? 0.24 : 0,
      end = s === 1 ? 2.204 : 1.821
    sculpt(f, iron, [
      [s * 0.576, 2.345, 0.463, 0, 0],
      [s * 0.683, 2.079, 0.664, 0.387, 0.504],
      [s * 0.797, 1.611, 0.859, 0.476, 0.521],
      [s * 0.791, 1.061, 0.901, 0.362, 0.419],
      [s * 0.808, 0.775 + lift, 1.486, 0.28, 0.298],
      [s * 0.832, 0.641 + lift, end, 0.258, 0.245],
      [s * 0.771, 0.625 + lift, end + 0.169, 0.033, 0.037],
    ])
    sculpt(f, iron, [
      [s * 0.547, 0.516, 0.147, 0.168, 0.133],
      [s * 0.776, 0.538, 0.719, 0.201, 0.179],
      [s * 0.829, 0.539, end - 0.4, 0.165, 0.164],
      [s * 0.824, 0.61 + lift * 0.71, end, 0.208, 0.221],
      [s * 0.791, 0.632 + lift * 0.82, end + 0.174, 0.067, 0.096],
    ])
    for (const j of [-1, 1])
      f.ball(charcoal, s * (0.628 + j * 0.118), 0.512, 0.154, 0.139, 0.15, 0.346, 10).rotation.y =
        -0.251 * s
    f.ball(iron, s * 0.834, 0.628 + lift, end, 0.254, 0.239, 0.224, 13)
  }
  // Tail sweeps around the hind haunch onto the stone.
  f.rope(
    iron,
    [
      [0, 2.29, -2.34],
      [-0.12, 2.1, -2.74],
      [-0.412, 1.735, -2.968],
      [-0.624, 0.94, -2.815],
      [-0.965, 0.542, -2.719],
      [-1.303, 0.476, -2.431],
    ],
    0.097,
  )
  f.ball(charcoal, -1.431, 0.472, -2.181, 0.163, 0.117, 0.443).rotation.y = -0.283
  // A chain of cast bells follows the lower curve of the neck.
  const chain = (t: number): number[] => [
    (1 - 0.16 * Math.pow(Math.sin(t), 6)) * Math.sin(t),
    2.17 - 0.59 * Math.cos(t),
    1.315 + 0.932 * Math.cos(t),
  ]
  const pts = Array.from({ length: 23 }, (_, i) => chain(((i - 11) * PI) / 20))
  f.rope(bronze, pts, 0.047)
  for (let i = -6; i <= 6; i++) {
    const [x, y, z] = chain(i * 0.233)
    f.ball(gold, x, y, z, 0.067, 0.08, 0.065, 10)
    const height = i === 0 ? 0.343 : 0.19
    f.lathe(
      bronze,
      x,
      y - height,
      z,
      [
        [0, 0],
        [0.39 * height, 0],
        [0.41 * height, 0.03],
        [0.32 * height, 0.048],
        [0.22 * height, height * 0.716],
        [0.16 * height, height * 0.813],
        [0, height],
      ],
      14,
    )
    f.ball(gold, x, y - height - 0.019, z, 0.034, 0.052, 0.034, 9)
  }
  // Incised bands between the horns.
  for (let j = 0; j < 3; j++) {
    const y = 3.698 + j * 0.067,
      z = 2.815 - 0.046 * j
    f.rope(
      sand,
      [
        [-0.174, y + 0.016, z - 0.039],
        [0, y, z],
        [0.174, y + 0.016, z - 0.039],
      ],
      0.017,
    )
  }
  const g = f.finish()
  g.add(shade(0, 0, 6.5, 9.5, 0.86, 0.018), shade(0, -0.31, 3.88, 7.09, 0.83, 0.354))
  return g
}
