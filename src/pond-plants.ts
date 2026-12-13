/** Photographic study of clustered floating foliage and low bank planting.
 * Groupings, colours and dimensions are approximations. No plant survey.
 */
import * as T from 'three'
import { PI, Forms, random, texture, shade, V } from './forms'
import { waterDistance } from './shore'
import { waterline } from './pond-water'

const { sin, cos, sqrt, floor, abs } = Math

// Rosettes separated by clear water. A spatial hash excludes badly
// overlapping neighbours and the true shore polygon rejects stray leaves.
function floatingLeaves(rings: number[][][], world: (x: number, z: number) => number[]) {
  const rng = random(61933)
  const pads: number[][] = []
  const cells = new Map<number, number[][]>()
  for (const ring of rings) {
    const center = [0, 1].map((k) => ring.slice(1).reduce((acc, p) => acc + p[k], 0) / (ring.length - 1))
    const [cx, cz] = center
    // Broad areas inferred by intersecting a few foreground sight lines
    // with the water plane. Other islands distribute by the seeded ring.
    const patches =
      cx > 0
        ? [
            [8.25, 11.9],
            [14.5, 13.7],
            [15.8, 4.1],
            [5.4, -2.3],
            [12.9, 10.3],
            [17.2, 10.3],
          ]
        : [
            [-5.9, 1.5],
            [-11, 2.5],
            [-18.1, -3.5],
            [-8, 1.8],
          ]
    for (let i = 0; i < 24; i++) {
      const j = 1 + floor(rng() * (ring.length - 1))
      const edge = rng(),
        reach = 0.16 + 0.78 * sqrt(rng())
      const u =
        patches[i]?.[0] ?? cx * (1 - reach) + reach * (ring[j][0] * edge + ring[j - 1][0] * (1 - edge))
      const v =
        patches[i]?.[1] ?? cz * (1 - reach) + reach * (ring[j][1] * edge + ring[j - 1][1] * (1 - edge))
      const yaw = rng() * 2 * PI,
        w = i < patches.length ? 3.26 : 1.13 + 3.13 * rng(),
        d = w * (0.46 + 0.41 * rng())
      const tint = i < patches.length ? (i % 2 ? 0.36 : 0.71) : rng()
      for (let k = 0; k < w * d * 42; k++) {
        const a = 2 * PI * rng(),
          t = rng() ** 0.64
        const p = cos(a) * w * t,
          q = sin(a) * d * t
        const x = u + cos(yaw) * p - sin(yaw) * q,
          z = v + cos(yaw) * q + sin(yaw) * p
        const radius = (0.131 + 0.151 * rng()) * (1.07 - 0.22 * t)
        const key = floor(x / 0.6) * 200 + floor(z / 0.6)
        let available = true
        for (let h = -1; h <= 1 && available; h++)
          for (let l = -1; l <= 1; l++) {
            const list = cells.get(key + 200 * h + l)
            if (
              list &&
              list.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (0.915 * (r + radius)) ** 2)
            ) {
              available = false
              break
            }
          }
        if (!available) continue
        const [wx, wz] = world(x, z)
        if (waterDistance(wx, wz) > -(0.19 + radius)) continue
        const leaf = [x, z, radius, cos(t * 2 * PI) + yaw + rng() * 2.35, tint, a]
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key)!.push(leaf)
        pads.push(leaf)
      }
    }
  }
  return pads
}

// A single hand-built procedural albedo atlas. Branching veins are lighter
// towards the centre but never embossed onto the reflection underneath.
function padAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!,
    rng = random(23199)
  c.translate(128, 128)
  const gradient = c.createRadialGradient(0, 0, 2, 0, 0, 128)
  gradient.addColorStop(0, '#b6a977')
  gradient.addColorStop(0.27, '#fcf8eb')
  gradient.addColorStop(0.68, '#dedcd7')
  gradient.addColorStop(0.9, '#e2dcba')
  gradient.addColorStop(1, '#bc9d78')
  c.fillStyle = gradient
  c.fillRect(-128, -128, 256, 256)
  for (let j = 0; j < 470; j++) {
    c.fillStyle = j % 4 ? '#51442522' : '#86512951'
    c.beginPath()
    c.arc((rng() - 0.5) * 256, (rng() - 0.5) * 256, 0.6 + 3 * rng() ** 4, 0, 2 * PI)
    c.fill()
  }
  for (let i = 0; i < 19; i++) {
    c.rotate((2 * PI) / 19)
    c.strokeStyle = '#fffddb91'
    c.lineWidth = 1.35
    c.beginPath()
    c.moveTo(1, 0)
    c.quadraticCurveTo(42, 1, 119, 5 * rng() - 2.5)
    c.stroke()
    c.lineWidth = 0.8
    c.strokeStyle = '#fffff479'
    for (let j = 2; j < 8; j++)
      for (const side of [-1, 1]) {
        const u = 13 * j
        c.beginPath()
        c.moveTo(u, 0)
        c.quadraticCurveTo(u + 11, side * 6, u + 16, side * (0.175 * u + 3))
        c.stroke()
      }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 2
  return tex
}

function padShape() {
  const pos = [0, 0, 0],
    uv = [0.5, 0.5],
    index: number[] = []
  for (let j = 0; j <= 16; j++) {
    const a = 0.136 + ((2 * PI - 0.272) * j) / 16
    const r = 0.972 + 0.027 * sin(5 * a) + 0.031 * cos(3 * a)
    const x = r * cos(a),
      z = r * sin(a) * 0.912
    pos.push(x, 0.032 + 0.066 * cos(2 * a - 0.37) + 0.052 * sin(3 * a), z)
    uv.push(0.5 + 0.496 * x, 0.5 + 0.51 * z)
    if (j) index.push(0, j + 1, j)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function petals() {
  const p: number[] = [],
    color: number[] = [],
    index: number[] = []
  const rng = random(635)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996,
      w = 0.018 + 0.01 * rng()
    const open = i < 8,
      l = (open ? 0.066 : 0.04) + 0.023 * rng(),
      h = (open ? 0.029 : 0.056) + 0.024 * rng()
    const point = (u: number, v: number, y: number, t: number) => {
      p.push(cos(a) * u - sin(a) * v, y, sin(a) * u + cos(a) * v)
      color.push(t, t, t)
    }
    const k = p.length / 3
    point(0.007, 0, 0, 0.26)
    point(l * 0.57, -w, h * 0.43, 0.86)
    point(l * 0.62, 0, h * 0.35, 1.06)
    point(l * 0.57, w, h * 0.43, 0.8)
    point(l, 0, h, 1.22)
    index.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 2, k + 4, k + 1, k + 2, k + 3, k + 4)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function aquatic(rings: number[][][], world: (x: number, z: number) => number[]) {
  const pads = floatingLeaves(rings, world)
  const rng = random(414912)
  const group = new T.Group()
  const skin = new T.MeshStandardMaterial({ map: padAtlas(), roughness: 0.53, side: T.DoubleSide })
  const leaves = new T.InstancedMesh(padShape(), skin, pads.length)
  const flowers = new T.InstancedMesh(
    petals(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    pads.length,
  )
  const stems = new Forms(),
    green = new T.MeshLambertMaterial({ color: 0x718441 })
  const heart = new T.MeshLambertMaterial({ color: 0xffc03f })
  const m = new T.Matrix4(),
    scale = new V(),
    tint = new T.Color()
  let bloom = 0
  pads.forEach(([x, z, r, yaw, hue], i) => {
    m.makeRotationY(yaw).scale(scale.set(r, r * (0.28 + rng() * 0.76), r * (0.81 + rng() * 0.29)))
    leaves.setMatrixAt(i, m.setPosition(x, waterline + 0.006 + rng() * 0.009, z))
    const base = hue < 0.235 ? 0x758866 : hue < 0.54 ? 0x769054 : hue < 0.88 ? 0x829d69 : 0x9dac8c
    tint.setHex(base).multiplyScalar(0.59 + rng() * 0.87)
    if (rng() < 0.047) tint.setHex(0x95835a)
    leaves.setColorAt(i, tint)
    if (rng() > (z > 2 && x > 6 ? 0.107 : 0.05)) return
    const a = rng() * 2 * PI,
      hx = x + cos(a) * 0.069,
      hz = z + sin(a) * 0.069
    const y = waterline + 0.079 + 0.103 * rng(),
      s = 0.82 + rng() * 0.44
    m.makeRotationY(a).scale(scale.setScalar(s))
    flowers.setMatrixAt(bloom, m.setPosition(hx, y, hz))
    flowers.setColorAt(bloom++, tint.setHex(hue < 0.55 ? 0xbc7ddd : 0xfff0df))
    stems.rod(green, [x, waterline - 0.012, z], [hx, y, hz], 0.006, 0.004, 4)
    stems.ball(heart, hx, y + 0.029 * s, hz, 0.018 * s, 0.019 * s, 0.018 * s, 5)
  })
  flowers.count = bloom
  leaves.receiveShadow = flowers.receiveShadow = true
  group.add(leaves, flowers, stems.finish())
  // Keep the pads in the distant map, with zero extra passes for the flowers.
  return { group, pads }
}

// A dense radial spray of small ovate leaves. The garden tree atlas has too
// little coverage near the centre for this low, tightly trimmed silhouette.
function hedgeSprig() {
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const g = c.getContext('2d')!,
    rng = random(4478)
  g.translate(96, 96)
  for (let i = 0; i < 129; i++) {
    const a = i * 2.39996 + (0.5 - rng()) * 0.51
    const len = 8 + 15 * rng(),
      width = len * (0.29 + 0.27 * rng())
    const r = Math.sqrt(rng()) * (90 - len)
    g.save()
    g.translate(cos(a) * r, sin(a) * r)
    g.rotate(a + (rng() - 0.5) * 1.86)
    const light = 0.67 + 0.68 * rng() + (0.21 * r) / 81
    const base = rng() < 0.2 ? [108, 116, 48] : [82, 105, 47]
    const tone = (s: number) => 'rgb(' + base.map((v) => Math.round(v * s)).join(',') + ')'
    g.fillStyle = tone(light)
    g.beginPath()
    g.moveTo(-len * 0.46, 0)
    g.quadraticCurveTo(len * 0.05, -width, len, 0)
    g.quadraticCurveTo(len * 0.14, width, -len * 0.46, 0)
    g.fill()
    g.fillStyle = tone(light * 0.69)
    g.beginPath()
    g.moveTo(-len * 0.46, 0)
    g.lineTo(len, 0)
    g.quadraticCurveTo(len * 0.14, width, -len * 0.46, 0)
    g.fill()
    g.restore()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

// In the two garden views a dense, low band separates the flowers from the
// court. A joined crown and irregular sprays are less repetitive than planting
// an isolated bush against the middle of each rectangular bank segment.
export function clippedHedge(rings: number[][][]) {
  const rng = random(310716)
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = [],
    tint: number[] = []
  const layouts: number[][] = [],
    roots: number[][] = [],
    grass: number[][] = []
  for (const ring of rings) {
    const intervals: number[][] = []
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = ring[i - 1],
        [c, d] = ring[i]
      const n = Math.ceil(Math.hypot(c - a, d - b) / 0.31)
      for (let h = 0; h < n; h++) intervals.push([a + ((c - a) * h) / n, b + ((d - b) * h) / n])
    }
    const n = intervals.length
    let previous = -1,
      len = 0
    for (let j = 0; j <= n; j++) {
      const [x, z] = intervals[j % n]
      const [a, b] = intervals[(n + j - 1) % n],
        [c, d] = intervals[(j + 1) % n]
      const ds = Math.hypot(c - a, d - b),
        nx = (b - d) / ds,
        nz = (c - a) / ds
      len += Math.hypot(x - a, z - b)
      // Leave both entrance aprons and the space below the arch open.
      const room = T.MathUtils.smoothstep(abs(x), 2.68, 4.64)
      if (room <= 0.04) {
        previous = -1
        continue
      }
      const shape = 0.74 + 0.055 * sin(len * 2.5) + 0.084 * cos(1.2 * len) + 0.08 * rng()
      const height =
        (0.31 + 0.069 * sin(x * 0.55 + z * 0.48) + 0.04 * cos(x * 0.61 - z * 1.72) + 0.071 * rng()) * room +
        0.06
      const width = (0.76 + 0.105 * cos(x * 1.18 + z * 1.82) + 0.09 * rng()) * room
      const start = p.length / 3
      const sections = [
        [0.014, 0.18, 0.23],
        [-0.025, 0.68, 0.52],
        [0.12, 0.97, 0.78],
        [0.46, 1.04, 0.99],
        [0.84, 0.94, 0.81],
        [1, 0.52, 0.48],
        [1.02, -0.1, 0.24],
      ]
      for (let k = 0; k < sections.length; k++) {
        const [q, h, v] = sections[k],
          off = 0.045 + q * width
        p.push(x + off * nx, h * height * 0.84, z + off * nz)
        uv.push(len * 0.81, k * 0.243)
        tint.push(v * shape * 0.69, v * shape * 0.82, v * shape * 0.75)
        const id = start + k
        if (previous >= 0 && k > 0)
          index.push(previous + k - 1, previous + k, id - 1, previous + k, id, id - 1)
      }
      previous = start
      if (j === n) continue
      roots.push([x + nx * 0.43, z + nz * 0.43, width + 0.41])
      for (let k = 0; k < 7; k++) {
        const phi = (k + rng()) * 0.435
        const offset = 0.042 + width * (0.5 - 0.51 * cos(phi))
        const top = (0.52 + 0.43 * sin(phi)) * height
        const size = (0.225 + 0.27 * rng()) * (0.4 + 0.6 * room)
        const along = 0.3 * (rng() - 0.5)
        layouts.push([
          x + nx * offset - nz * along,
          top,
          z + nz * offset + nx * along,
          size,
          shape * (0.53 + 0.64 * sin(phi)),
        ])
      }
      if (rng() > 0.08) {
        const off = width + 0.12 + 0.37 * rng() ** 3
        grass.push([x + nx * off, z + nz * off, 0.07 + 0.126 * rng() ** 2])
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ map: texture('meadow'), vertexColors: true, side: T.DoubleSide })
  const crown = new T.Mesh(geo, mat)
  crown.castShadow = crown.receiveShadow = true
  const cutout = new T.MeshLambertMaterial({
    map: hedgeSprig(),
    side: T.DoubleSide,
    alphaTest: 0.33,
    alphaToCoverage: true,
  })
  // Independent root darkening and a high-normal bias approximate the
  // diffuse response of many small leaves on each sprig.
  cutout.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      vec3 up=viewMatrix[1].xyz;
      normal=normalize(normal*sign(dot(normal,up))+.79*up);
    `,
    )
  }
  const leaves = new T.InstancedMesh(new T.PlaneGeometry(1, 1), cutout, layouts.length)
  const smudge = shade(0, 0, 1, 1, 0.46)
  const feet = new T.InstancedMesh(smudge.geometry.rotateX(-PI / 2), smudge.material, roots.length)
  const pos = new V(),
    q = new T.Quaternion(),
    euler = new T.Euler(),
    s = new V(),
    m = new T.Matrix4(),
    tint3 = new T.Color()
  layouts.forEach(([x, y, z, size, light], i) => {
    const angle = (0.074 + 0.796 * rng()) * PI
    q.setFromEuler(euler.set(angle, rng() * 2 * PI, rng() * 3.14, 'YXZ'))
    leaves.setMatrixAt(i, m.compose(pos.set(x, y, z), q, s.set(size, size * 0.84, 1)))
    leaves.setColorAt(i, tint3.setHex(0xffefc3).multiplyScalar((0.76 + 1.26 * rng()) * light))
  })
  leaves.receiveShadow = true
  roots.forEach(([x, z, w], i) => {
    feet.setMatrixAt(i, m.makeScale(w * 1.4, 1, w * 1.4).setPosition(x, 0.015, z))
  })
  const group = new T.Group()
  const detail = new T.LOD().addLevel(new T.Group().add(leaves, feet), 0).addLevel(new T.Group(), 117)
  group.add(crown, detail)
  return { group, grass }
}
