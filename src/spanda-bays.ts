/**
 * Three open slab shelters. The lawn edge, orientation, wall extent and spur
 * are inferred for a daylight comparison only. See research/spanda-bays.md.
 */
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Forms, random, shade, surface } from './forms'
import { gardenPost } from './spanda-pillars'

const west = -23,
  along = 47
// Bounds of each ochre wall segment in the shelter frame.
const walls = [
  [-9.3, -4.7, -4.61, -4.224],
  [-4.7, 1.6, -4.61, -4.224],
  [1.37, 1.76, -4.388, -2.969],
  [1.56, 7.6, -3.17, -2.784],
  [-9.31, -8.923, -4.43, 1.49],
  [7.21, 7.6, -2.96, 2.07],
]
const posts: [number, number, boolean][] = [
  [1.623, 0, false],
  [1.623, -2.352, false],
  [1.979, 2.432, true],
  [4.139, 2.432, true],
  [4.139, -0.087, true],
]
export function baysBlocked(hallX: number, hallZ: number) {
  const x = Math.abs(along - hallZ),
    z = hallX - west
  if (x > 9.72 || z < -5.25 || z > 3) return false
  const u = along - hallZ
  if (walls.some(([a, b, c, d]) => u > a - 0.29 && u < b + 0.29 && z > c - 0.29 && z < d + 0.29))
    return true
  if (Math.hypot(u - 0.01, z + 3.52) < 0.36) return true
  return posts.some(([u, v]) => Math.abs(x - u) < 0.394 && Math.abs(z - v) < 0.394)
}
export function baysHeight(hallX: number, hallZ: number) {
  const x = Math.abs(along - hallZ),
    z = hallX - west
  if (x < 1.733) return z > -2.794 && z < 0.504 ? 0.268 : 0
  if (x < 4.561 && z > -0.503 && z < 2.827) return 0.268
  return along - hallZ < 0 && Math.abs(x - 3.147) < 0.865 && z >= 2.827 && z < 3.18 ? 0.132 : 0
}

type LeafCard = (x: number, y: number, z: number, w: number, h: number, shade: number) => void
export function spandaBays(card: LeafCard) {
  const f = new Forms(),
    far = new Forms(),
    near = new T.Group(),
    rand = random(322)
  const terra = surface('granite', 0xe08066, 0.9)
  const earth = surface('granite', 0xe6885d, 0.97)
  const plinth = surface('granite', 0xeb9d84)
  plinth.color.multiplyScalar(1.79)
  const slab = surface('granite', 0xffd6be)
  slab.color.multiplyScalar(1.7)
  const path = surface('granite', 0xffdecd, 0.89)
  path.color.multiplyScalar(1.92)
  const wood = surface('bark', 0x996540)
  const dressed = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
  ) => {
    const geo = new RoundedBoxGeometry(w, h, d, 1, r)
    const { position: p, normal: n, uv } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) + x,
        b = p.getY(i) + y,
        c = p.getZ(i) + z
      uv.setXY(
        i,
        (Math.abs(n.getX(i)) > 0.73 ? c : a) * 0.427,
        (Math.abs(n.getY(i)) > 0.73 ? c : b) * 0.427,
      )
    }
    f.add(geo, m, x, y, z)
  }
  // Each handed prototype is shared across two to three positions. Plain
  // rolls appear under the wings. The centre has prominent inward drops.
  const shadow = shade(0, 0, 0.815, 0.815, 0.77)
  const feet = new T.InstancedMesh(shadow.geometry.rotateX(-Math.PI / 2), shadow.material, posts.length * 2)
  let count = 0
  for (const s of [-1, 1])
    for (const wing of [false, true]) {
      const matrices: T.Matrix4[] = []
      const taper = wing ? 2.829 / 3.323 : 1
      for (const [u, z, isWing] of posts) {
        if (isWing !== wing) continue
        const x = s * (wing && u < 3 ? -u : u)
        const base = 0.268 * (1 - taper)
        matrices.push(new T.Matrix4().makeScale(0.955, taper, 0.955).setPosition(x, base, z))
        feet.setMatrixAt(count++, new T.Matrix4().makeTranslation(x, 0.271, z))
        far.box(slab, x, 0.268 + 1.662 * taper, z, 0.28, 3.324 * taper, 0.28)
      }
      for (const sample of gardenPost(s, wing).children as T.Mesh[]) {
        const mesh = new T.InstancedMesh(sample.geometry, sample.material, matrices.length)
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
        mesh.castShadow = mesh.receiveShadow = true
        near.add(mesh)
      }
    }
  near.add(feet)
  // The two lower planes sit forward of the taller central bay.
  for (const side of [-1, 0, 1]) {
    const x = side * 3.147,
      z = side ? 1.162 : -1.146
    const w = side ? 2.827 : 3.464,
      d = side ? 3.33 : 3.297
    const rise = side ? 3.097 : 3.591
    dressed(plinth, x, 0.116, z, w, 0.232, d, 0.018)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        f.box(
          slab,
          x + ((i - 1.5) * w) / 4,
          0.248,
          z + ((j - 1.5) * d) / 4,
          w / 4 - 0.003,
          0.039,
          d / 4 - 0.003,
          2.24,
        )
    dressed(terra, side * 3.035, rise + 0.067, z, side ? 2.77 : 3.747, 0.137, side ? 2.976 : 2.864, 0.045)
    // Shared rear corner. A second post would close the photographed gap.
    if (side) dressed(slab, side * 1.781, rise - 0.065, 0, 0.34, 0.134, 0.256, 0.038)
    if (side < 0) dressed(plinth, x, 0.065, z + 1.837, 1.73, 0.134, 0.355, 0.016)
  }
  // The wall returns and path end outside the photographed area. A small
  // bend joins the path to the existing public approach without a dead end.
  for (const [a, b, c, d] of walls) {
    const h = 2.212 + (rand() - 0.5) * 0.079
    dressed(earth, (a + b) / 2, h / 2, (c + d) / 2, b - a + 0.016, h, d - c + 0.013, 0.128)
  }
  for (const [x, z] of [
    [-9.115, 1.49],
    [7.405, 2.07],
  ])
    dressed(slab, x, 1.043, z, 0.411, 2.086, 0.348, 0.064)
  for (let j = 0; j < 26; j++)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.993,
        z = 0.9 + j * 0.79
      const paving = new T.BoxGeometry(0.991, 0.063, 0.787)
      const { position: p, uv } = paving.attributes
      for (let k = 0; k < p.count; k++) {
        const v = z + p.getZ(k),
          u = x + p.getX(k) + 3.061 * T.MathUtils.smoothstep(v, 0.88, 10.91)
        p.setX(k, u)
        uv.setXY(k, u * 0.39, v * 0.39)
      }
      f.add(paving, path, 0, -0.007, z)
    }
  const tree = [0.01, 0.004, -3.52]
  f.rod(wood, tree, [-0.083, 2.235, -3.47], 0.079, 0.034, 8)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      x = -0.035 + 0.652 * Math.cos(a),
      z = -3.5 + 0.623 * Math.sin(a),
      y = 1.584 + i * 0.077
    f.rod(wood, [-0.049, 1 + i * 0.107, -3.514], [x, y, z], 0.031, 0.01, 6)
    for (let j = 0; j < 5; j++)
      card(west + z + rand() * 0.25, y + rand() * 0.45, along - x, 1.058, 0.793, 1.01 + rand() * 0.46)
  }
  for (let i = 0; i < 18; i++)
    card(
      west - (i % 2 ? 2.72 : 3.63) + rand() * 0.514,
      0.23,
      along + (i % 2 ? -5.12 : 1.75) + rand() * 0.52,
      0.74,
      0.63,
      0.86,
    )
  const g = f.finish()
  g.add(new T.LOD().addLevel(near, 0).addLevel(far.finish(), 79, 0.1))
  g.position.set(west, 0, along)
  g.rotation.y = Math.PI / 2
  return g
}
