// Surface layers for the present-day study. All map positions are from
// data/plan.json and data/routes.json. Ground finishes are illustrative.
import * as T from 'three'
import { parcelMargin } from './planting'

function overlay(name: string, geo: T.BufferGeometry, mat: T.MeshStandardMaterial, order: number) {
  mat.vertexColors = true
  mat.transparent = true
  mat.depthWrite = false
  // Resolve subpixel depth ties with the 2.5 cm terrain offset. Without
  // this, the meadow cuts angular holes into the open ground in flight.
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -0.2
  mat.polygonOffsetUnits = -2
  mat.alphaTest = 0.006
  const mesh = new T.Mesh(geo, mat)
  mesh.name = name
  mesh.receiveShadow = true
  // Blend with the common terrain, then apply contact and canopy shadows.
  mesh.renderOrder = order
  return mesh
}

export function openGround(name: string, polygon: number[][], mat: T.MeshStandardMaterial) {
  const east = polygon.map((p) => p[0]),
    south = polygon.map((p) => p[1])
  const x0 = Math.min(...east) - 6,
    z0 = Math.min(...south) - 6
  const width = Math.max(...east) - x0 + 6,
    length = Math.max(...south) - z0 + 6
  const size = name === 'parking' ? 3 : 4
  const geo = new T.PlaneGeometry(width, length, Math.ceil(width / size), Math.ceil(length / size))
    .rotateX(-Math.PI / 2)
    .translate(x0 + width / 2, -0.012, z0 + length / 2)
  const { position: p, uv } = geo.attributes
  const rgba = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    uv.setXY(i, x / 7, z / 7)
    const cover = 0.94 + 0.076 * Math.cos(x * 0.093 + z * 0.028) + 0.063 * Math.sin(z * 0.158 - x * 0.043)
    const margin = parcelMargin(x, z, polygon) + 0.68 * Math.cos(x * 0.53 - z * 0.78)
    const alpha = T.MathUtils.smoothstep(margin, -2.8, 3.4)
    rgba.push(
      cover,
      0.23 + 0.77 * cover,
      0.45 + 0.55 * cover,
      alpha * (0.83 + 0.055 * Math.sin(x * 0.23 + z * 0.143)),
    )
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  return overlay(name, geo, mat, -5)
}

// A continuous strip avoids a stack of crossing stone edging at the forks.
// Intersect the two offset lines at each bend. The first and last vertices
// touch the supplied centreline exactly. Surface wear is illustrative.
export function footpath(name: string, points: number[][], width: number, mat: T.MeshStandardMaterial) {
  const positions = [],
    rgba = [],
    uv = [],
    triangles = []
  const ring = [-1.28, -1, -0.81, 0, 0.81, 1, 1.28]
  const normals: T.Vector2[] = points
    .slice(1)
    .map(([x, z], i) => new T.Vector2(z - points[i][1], points[i][0] - x).normalize())
  const sides = points.map((_, i) => {
    const n = normals[Math.min(i, normals.length - 1)]
    const bisector = n.clone().add(normals[Math.max(0, i - 1)])
    return bisector.divideScalar(bisector.dot(n))
  })
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1],
      dx = points[i][0] - x0,
      dz = points[i][1] - z0,
      steps = Math.ceil(Math.hypot(dx, dz) / 2.1)
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
      const t = j / steps
      const side = sides[i - 1]
        .clone()
        .lerp(sides[i], t)
        .multiplyScalar(width / 2)
      for (let k = 0; k < ring.length; k++) {
        const offset = ring[k]
        const x = x0 + dx * t + offset * side.x,
          z = z0 + dz * t + offset * side.y
        const n = positions.length / 3,
          m = n - ring.length
        if (k && m >= 0) triangles.push(m - 1, n - 1, n, m - 1, n, m)
        positions.push(x, 0, z)
        uv.push(x / 3.8, z / 3.8)
        const a = Math.abs(offset)
        const rough = 0.5 + 0.21 * Math.sin(x * 2.3 + z * 1.6) + 0.25 * Math.cos(z * 1.21 - x * 1.15)
        const cover = 0.92 + 0.17 * rough - 0.12 * a
        rgba.push(cover, cover, cover, a > 1 ? 0 : a === 1 ? 0.28 + 0.44 * rough : 0.96 + 0.04 * rough)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(triangles)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  geo.computeVertexNormals()
  return overlay(name, geo, mat, -4)
}
