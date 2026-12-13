import * as T from 'three'
import { Forms, PI, random, surface, dark, bronze } from './forms'
import data from './relief.b64?raw'

const heights = atob(data.trim())
const rock = surface('gneiss', 0xe2dfdb, 0.85)
const basRelief = surface('figures', 0xffffff, 0.98)
const bistre = surface('gneiss', 0x50423a, 0.78)
const oak = surface('bark', 0x633c24)
const fired = surface('clay', 0xfbd3b4)
const shadow = surface('clay', 0x3f271b)
import { bays, reliefProfile as profile } from './gallery-profile'

// A filleted, subtly battered granite solid. Dimensions include the corner
// radii. Move the existing outer edges in by the dressing allowance. Keep
// duplicate corners coincident so no daylight gets through the joins.
export function dress(
  f: Forms,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.013,
  size = 1.42,
  spacing = 0.22,
) {
  const rng = random(Math.round(7893 * x + 11731 * y + 3216 * z))
  const dims = [w, h, d],
    R = Math.min(...dims.map((v) => v * 0.21), r)
  const seg = dims.map((v) => 2 + Math.ceil(v / spacing))
  const g = new T.BoxGeometry(w, h, d, seg[0], seg[1], seg[2])
  const { position: p, normal: n, uv } = g.attributes
  const u = rng(),
    v = rng(),
    phase = 50 * rng(),
    point = new T.Vector3(),
    axis = new T.Vector3()
  const a = [0, 0, 0]
  for (let i = 0; i < p.count; i++) {
    const face = n.getX(i) ? 0 : n.getY(i) ? 1 : 2
    point.fromBufferAttribute(p, i)
    for (let j = 0; j < 3; j++) {
      const l = dims[j],
        k = Math.round((point.getComponent(j) / l + 0.5) * seg[j])
      a[j] = k === 0 ? -l * 0.5 : k === seg[j] ? l * 0.5 : ((k - 1) / (seg[j] - 2) - 0.5) * (l - 2 * R)
      axis.setComponent(j, Math.sign(a[j]) * Math.max(0, Math.abs(a[j]) - l * 0.5 + R))
    }
    const wear =
      Math.sin(a[0] * 49 + a[1] * 53 + a[2] * 101 + phase) * 0.52 +
      Math.cos(a[0] * 16 + a[1] * 5 + a[2] * 4 - phase) * 0.48
    point.set(...(a as [number, number, number])).sub(axis)
    axis.normalize()
    point.addScaledVector(axis, R * (1 + wear * 0.26))
    n.setXYZ(i, axis.x, axis.y, axis.z)
    p.setXYZ(i, point.x, point.y, point.z)
    uv.setXY(i, u + (face === 0 ? -point.z : point.x) / size, v + (face === 1 ? point.z : point.y) / size)
  }
  return f.add(g, m, x, y, z)
}

function relief(f: Forms, s: number, z: number, n: number) {
  const c = s * 8.51
  const { reliefWidth: width, reliefHeight: height, reliefY: y } = profile
  // Keep the front at 8.425 while bedding the reverse against the
  // wall at 8.68. The earlier 0.17 m slab left 85 mm of open air.
  dress(f, rock, c + s * .045, y, z, .26, height, width, .018)
  const w = 80,
    h = 60
  const g = new T.PlaneGeometry(width - .075, height - .078, w - 1, h - 1)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = j * w + i
      g.attributes.position.setZ(p, 0.004 + (0.089 * heights.charCodeAt(n * w * h + p)) / 255)
      g.attributes.uv.setXY(
        p,
        ((n % 3) + 0.004 + (0.992 * i) / (w - 1)) / 3,
        1 - (Math.floor(n / 3) + 0.006 + (0.988 * j) / (h - 1)) / 2,
      )
    }
  g.computeVertexNormals()
  f.add(g, basRelief, c - s * 0.086, y, z).rotation.y = (-s * PI) / 2
  for (const a of [-1, 1]) {
    dress(f, rock, c - 0.096 * s, y + a * (height / 2 - .021), z, 0.062, 0.051, width, 0.009)
    dress(f, rock, c - 0.096 * s, y, z + a * (width / 2 - .025), 0.062, height - .08, 0.052, 0.007)
  }
  dress(f, rock, c - 0.26 * s, 0.587, z, 0.113, 0.68, 0.267, 0.01).rotation.z = -s * 0.31
}

function post(f: Forms, x: number, z: number) {
  dress(f, rock, x, 1.694, z, 0.373, 2.891, 0.411, 0.014, 1.78, 0.135)
  for (const [y, h, w, d] of [
    [3.138, 0.051, 0.433, 0.49],
    [3.396, 0.465, 0.638, 0.66],
  ])
    dress(f, rock, x, y, z, w, h, d, 0.012, 1.26, 0.15)
  // Single narrow reveal at the foot where the stone meets the slab.
  dress(f, bistre, x, 0.273, z, 0.387, 0.036, 0.432, 0.006)
}

// Pitched clay soffit. A dark bed is exposed in the joints and the tile
// widths change across each run. Roof structure remains an inference.
export function colonnade(f: Forms, s: number) {
  const rng = random(s + 829)
  const slope = 0.093
  const angle = -s * Math.atan(slope)
  const centre = (x: number) => 3.94 - slope * (x - 3.24)
  for (let i = 0; i < bays.length; i++) {
    post(f, s * 3.04, bays[i])
    if (i < 3) relief(f, s, profile.reliefCenters[i], (s > 0 ? 3 : 0) + i)
  }
  for (let k = 0; k < 6; k++) {
    const a = [10.982, 12.75, 17.1, 21.28, 25.38, 29.46, 32.47]
    dress(
      f,
      rock,
      s * 3.04,
      3.808,
      (a[k] + a[k + 1]) / 2,
      0.407,
      0.478,
      a[k + 1] - a[k] - 0.005,
      0.009,
      2.3,
    )
  }
  // A straight rear cut at z≈10 would pierce the inner brick surface
  // beside the portal. Step the last tile row along the outer curvature.
  // These bearing depths are inferred. Check the full mesh after export.
  const tail = (x:number)=>Math.max(9.951, 11.094-.233*(x-3.17))
  for (const [a, b] of [[9.95, profile.outerBend], [profile.outerBend, 32.45]]) {
    const bed=f.box(shadow, s * 6.02, centre(6.02) + 0.086, (a+b)/2, 6.07, 0.138, b-a)
    bed.rotation.z = angle
    if (a<10) {
      const p=bed.geometry.attributes.position
      for(let k=0;k<p.count;k++) if(p.getZ(k)<0)
        p.setZ(k,tail(6.02+s*p.getX(k))-.071-bed.position.z)
      bed.geometry.computeVertexNormals()
    }
  }
  for (let j = 0; j < 18; j++) {
    const x = 3.17 + (j + 0.5) * 0.315
    for (let i = 0; i < 12; i++) {
      const from=i===0 ? tail(x) : 9.9535+i*1.876
      const to=11.8185+i*1.876
      const p = f.box(
        fired,
        s * x,
        centre(x) - 0.001 + rng() * 0.006,
        (from+to)/2,
        0.309,
        0.061,
        to-from,
        1.22,
      )
      p.rotation.z = angle
      const uv = p.geometry.attributes.uv
      const dx = rng(),
        dy = rng()
      for (let t = 0; t < uv.count; t++) uv.setXY(t, uv.getX(t) + dx, uv.getY(t) + dy)
    }
  }
  for (let i = 0; i < 16; i++) {
    const z = i===0 ? 11.145 : i===1 ? 12.017 : 10.01 + i * 1.49
    dress(f, oak, s * 5.95, centre(5.95) - 0.108, z, 5.76, 0.163, 0.118, 0.006, 2.3, 0.77).rotation.z =
      angle
  }
  for (const [a, b] of [[9.965, profile.outerBend], [profile.outerBend, 32.435]]) {
    dress(f, oak, s * 8.52, 3.19, (a+b)/2, 0.24, 0.206, b-a, 0.009, 2.68, 0.75)
  }
  // Low block course visible in the light spill beneath the tableaux.
  for (let i = 0; i < 16; i++) {
    dress(f, rock, s * 8.617, 0.397, 11.04 + i * 1.38, 0.115, 0.271, 1.37, 0.009, 1.74, 0.42)
  }
}

export function edgeDetails(f: Forms) {
  // These two details are visible at opposite edges of the full axial
  // reference only. Distances estimated from the apparent bases at floor level.
  const x = profile.edgePostX,
    z = 25.06
  dress(f, bistre, x, 0.489, z, 0.68, 0.46, 0.68)
  for (const [y, h, r] of [
    [0.752, 0.073, 0.76],
    [0.811, 0.053, 0.638],
    [0.871, 0.062, 0.519],
    [2.435, 0.095, 0.479],
    [2.555, 0.133, 0.57],
    [2.701, 0.114, 0.712],
  ]) {
    dress(f, bistre, x, y, z, r, h, r, 0.013)
  }
  f.lathe(
    bistre,
    x,
    0.888,
    z,
    [
      [0, 0],
      [0.261, 0],
      [0.245, 0.072],
      [0.233, 0.094],
      [0.233, 0.21],
      [0.219, 0.227],
      [0.215, 0.284],
      [0.19, 0.324],
      [0.187, 1.25],
      [0.202, 1.28],
      [0.225, 1.315],
      [0.237, 1.412],
      [0.24, 1.557],
      [0, 1.557],
    ],
    12,
  ).rotation.y = PI / 12
  for (const y of [1.14, 1.19, 2.221, 2.294, 2.358])
    f.lathe(
      bistre,
      x,
      y,
      z,
      [
        [0.198, 0],
        [0.244, 0.002],
        [0.25, 0.017],
        [0.249, 0.035],
        [0.198, 0.04],
      ],
      32,
    )
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    f.rod(
      bistre,
      [x + 0.182 * Math.cos(a), 1.224, z + 0.182 * Math.sin(a)],
      [x + 0.182 * Math.cos(a), 2.179, z + 0.182 * Math.sin(a)],
      0.013,
    )
  }
  const bowl = surface('gneiss', 0xbb895e, 0.34, 0.39)
  f.lathe(
    bowl,
    7.26,
    0.26,
    23.53,
    [
      [0, 0],
      [0.27, 0],
      [0.28, 0.049],
      [0.328, 0.074],
      [0.461, 0.124],
      [0.564, 0.196],
      [0.621, 0.261],
      [0.65, 0.273],
      [0.655, 0.307],
      [0.61, 0.31],
      [0.589, 0.274],
      [0.521, 0.213],
      [0.388, 0.151],
      [0.22, 0.121],
      [0, 0.117],
    ],
    64,
  )
  f.post(bronze, 7.26, 0.398, 23.53, 0.305, 0.01, 0.305, 56)
}
