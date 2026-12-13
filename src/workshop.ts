import * as T from 'three'
import { Forms, PI, random, shade, surface } from './forms'
// Local illustrative study, never a claim about a specific worksite.
const blocks = [
  [-0.8, 19.6, 2.46, 0.83, 0.81, 0.18],
  [2.9, 21.6, 0.87, 0.56, 0.68, -0.63],
  [-4.29, 18.9, 1.08, 0.91, 0.76, 0.64],
  [1.82, 17.4, 0.74, 0.56, 0.69, -0.3],
  [-3.25, 23, 0.51, 0.54, 0.33, 0.8],
]
export function workshopBlocked(x: number, z: number) {
  return blocks.some(([cx, cz, w, , d, a]) => {
    const dx = x - cx,
      dz = z - cz
    return (
      Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < w + 0.25 &&
      Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < d + 0.25
    )
  })
}
export function workshop() {
  const f = new Forms(),
    r = random(4221),
    g = new T.Group(),
    chalk = surface('granite', 0xc2b4ad),
    stone = surface('granite', 0x726e67)
  blocks.forEach(([x, z, w, h, d, a], i) => {
    const geo = new T.IcosahedronGeometry(1, i === 0 ? 6 : 3)
    const p = geo.attributes.position
    for (let j = 0; j < p.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(p, j)
      const scale =
        0.98 +
        0.053 * Math.sin(v.x * 18.3 + v.y * 11.83) * Math.cos(v.z * 7) +
        0.063 * Math.cos(v.y * 11.5 - v.x * 2.1)
      const flatten = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), i === 0 ? 0.45 : 0.7)
      p.setXYZ(
        j,
        w * flatten(v.x) * scale,
        h * Math.min(0.85, flatten(v.y) * scale),
        d * flatten(v.z) * scale,
      )
    }
    geo.computeVertexNormals()
    f.add(geo, i === 0 ? stone : chalk, x, h * 0.72, z).rotation.y = a
    const ao = shade(x, z, w * 4, d * 4, 0.79, 0.035)
    ao.rotation.order = 'YXZ'
    ao.rotation.y = a
    g.add(ao)
  })
  for (let i = 0; i < 204; i++) {
    const a = r() * PI * 2,
      t = r() ** 2 * 1.85 + 0.96,
      l = r() ** 2 * 0.11 + 0.023
    f.add(
      new T.DodecahedronGeometry(l),
      r() < 0.5 ? chalk : stone,
      Math.sin(a) * t * 1.52 - 0.8,
      0.018,
      Math.cos(a) * t + 19.6,
    ).scale.y = 0.58
  }
  g.add(f.finish())
  return g
}
