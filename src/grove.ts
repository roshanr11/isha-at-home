import { planting } from './planting'
import * as T from 'three'
import { Forms, random, PI, texture, surface, shade, V } from './forms'
const bark = surface('bark')
const broad = new T.MeshLambertMaterial({ map: texture('leaves'), alphaTest: 0.42, side: T.DoubleSide })
const frond = new T.MeshLambertMaterial({ map: texture('palm'), alphaTest: 0.42, side: T.DoubleSide })
const leafGeom = new T.PlaneGeometry(1, 1)
const palmGeom = new T.PlaneGeometry(1, 1, 2, 8)
const pv = palmGeom.attributes.position
for (let i = 0; i < pv.count; i++) pv.setZ(i, 0.25 - (pv.getY(i) + 0.14) ** 2 - 0.23 * Math.abs(pv.getX(i)))
class Cards {
  items: T.Matrix4[] = []
  colors: T.Color[] = []
  put(
    x: number,
    y: number,
    z: number,
    ax: number,
    ay: number,
    az: number,
    w: number,
    h: number,
    color: T.Color,
  ) {
    this.items.push(
      new T.Matrix4().compose(
        new V(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(ax, ay, az, 'YXZ')),
        new V(w, h, 1),
      ),
    )
    this.colors.push(color)
  }
  build(palm = false) {
    const m = new T.InstancedMesh(palm ? palmGeom : leafGeom, palm ? frond : broad, this.items.length)
    this.items.forEach((mat, i) => {
      m.setMatrixAt(i, mat)
      m.setColorAt(i, this.colors[i])
    })
    m.receiveShadow = m.castShadow = true
    return m
  }
}
export function grove(seed: number, plants: number[][], bushes: number[][] = []) {
  const f = new Forms(),
    r = random(seed),
    cards = new Cards(),
    palms = new Cards(),
    g = new T.Group()
  for (const [x, z, h, palm] of plants) {
    const width = h * (palm ? 0.016 : 0.034)
    let a = [x, -0.01, z]
    g.add(shade(x, z, width * 14, width * 14, 0.63))
    const dx = (r() - 0.5) * h * 0.12,
      dz = (r() - 0.5) * h * 0.12
    const crown = h * (palm ? 1 : 0.5)
    for (let i = 1; i <= 6; i++) {
      const t = i / 6
      const b = [x + t * dx + 0.16 * Math.sin(t * PI), t * crown, z + dz * t]
      f.rod(bark, a, b, width * (i === 1 ? 1.6 : 1.1 - i * 0.047), width * (1.05 - i * 0.047), 10)
      if (palm)
        for (let j = 1; j <= 5; j++) {
          const s = j / 5,
            y = a[1] + s * (b[1] - a[1])
          f.post(
            bark,
            a[0] + (b[0] - a[0]) * s,
            y,
            a[2] + (b[2] - a[2]) * s,
            width * (1.08 - i * 0.047),
            0.07,
          )
        }
      a = b
    }
    if (palm) {
      for (let j = 0; j < 29; j++) {
        const k = j * 2.4,
          angle = 2.55 - j * 0.079,
          l = h * (0.32 + r() * 0.15),
          w = Math.sin(angle) * l * 0.5
        palms.put(
          a[0] + Math.sin(k) * w,
          a[1] + Math.cos(angle) * l * 0.5,
          a[2] + Math.cos(k) * w,
          angle,
          k,
          r() * 0.45 - 0.225,
          l * 0.36,
          l,
          new T.Color(0x8d9e52).multiplyScalar(0.7 + j * 0.048),
        )
      }
    } else {
      for (let j = 0; j < 11; j++) {
        const k = j * 2.4,
          s = 0.36 - j * 0.028,
          b = [
            a[0] + Math.sin(k) * s * h,
            a[1] + (0.07 + r() * 0.18 + j * 0.018) * h,
            a[2] + Math.cos(k) * s * h,
          ]
        const joint = [
          a[0] + Math.sin(k) * s * h * 0.64,
          b[1] - 0.12 * h,
          a[2] + Math.cos(k) * s * h * 0.64,
        ]
        f.rod(bark, [a[0], a[1] - r() * h * 0.23, a[2]], joint, width * 0.51, width * 0.22)
        f.rod(bark, joint, b, width * 0.24, width * 0.075)
        for (let m = 0; m < 5; m++) {
          const u = [b[0] + (r() - 0.5) * h * 0.26, b[1] + r() * h * 0.108, b[2] + (r() - 0.5) * h * 0.26]
          f.rod(bark, b, u, width * 0.1, 0.009, 5)
          for (let q = 0; q < 4; q++) {
            const w = (r() * 0.12 + 0.17) * h
            cards.put(
              u[0] + (r() - 0.5) * w * 0.52,
              u[1] + (r() - 0.5) * w * 0.66,
              u[2] + (r() - 0.5) * w * 0.53,
              r() * PI,
              r() * PI * 2,
              r() * PI,
              w,
              w,
              new T.Color(0xabc07c).multiplyScalar(0.42 + j * 0.055 + 0.5 * r()),
            )
          }
        }
      }
    }
  }
  for (const [x, z, h] of bushes)
    for (let i = 0; i < 19; i++) {
      const k = i * 2.4,
        len = h * (0.62 + r() * 0.5),
        a = 0.3 + r() * 1.15,
        w = Math.sin(a) * len * 0.46
      palms.put(
        x + Math.sin(k) * w,
        0.03 + Math.cos(a) * len * 0.5,
        z + Math.cos(k) * w,
        a,
        k,
        r() - 0.5,
        len * 0.6,
        len,
        new T.Color(0x849a5e).multiplyScalar(0.6 + r()),
      )
    }
  g.add(f.finish(), cards.build(), palms.build(true))
  return g
}
export function gardens() {
  const plants: number[][] = [],
    beds: number[][] = [],
    r = random(51)
  for (const s of [-1, 1]) {
    plants.push(
      [s * 14, 8, 12, 1],
      [s * 16, 17, 15, 1],
      [s * 12, 24, 13, 1],
      [s * 13, 29, 10],
      [s * 11, 35, 14],
      [s * 12, 43, 12],
      [s * 9, 49, 15, 1],
      [s * 9, 53, 11],
    )
    for (let i = 0; i < 58; i++) beds.push([s * (8.58 + r() * 0.83), 27 + r() * 20, 0.49 + r() * 1.3])
  }
  return grove(82, plants, beds)
}
export function woodland() {
  // Distant foliage stays outside the modeled public route. Crossed cutouts
  // preserve crown edges at a distance with fewer triangles than solid shells.
  const r = random(361),
    g = new T.Group()
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const limb = (x: number, y: number, x2: number, y2: number, width: number, color: string) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  for (let slot = 0; slot < 8; slot++) {
    const u = (slot % 4) * 256 + 128,
      v = (slot >> 2) * 256
    ctx.save()
    ctx.beginPath()
    ctx.rect(u - 127, v, 254, 256)
    ctx.clip()
    const dy = v + 128 + r() * 40,
      dx = u + r() * 13 - 6.5
    limb(u, v + 256, dx, dy, slot === 7 ? 6 : 10, '#4f4032')
    if (slot === 7) {
      const y = v + 65
      limb(dx, dy, dx + 1, y, 5, '#504331')
      for (let j = 0; j < 24; j++) {
        const side = j % 2 ? 1 : -1,
          s = side * (30 + r() * 90),
          h = 10 + r() * 90
        for (let k = 0; k < 28; k++) {
          const t = k / 28,
            a = dx + s * t,
            b = y - h * t + t * t * (20 + j * 4)
          limb(a, b, a + side * 6, b + 8 + r() * 20, 4, j % 3 ? '#596538' : '#3d4d2a')
        }
      }
    } else {
      const lobes: number[][] = []
      for (let j = 0; j < 19; j++) {
        const t = (j + 1) / 20
        const angle = j * 2.4,
          amp = (0.65 + r() * 0.35) * (1 - 0.32 * t)
        const x = dx + Math.sin(angle) * amp * 93,
          y = v + 151 - 109 * t + r() * 28
        limb(dx, dy + 22 * r(), x, y, 2 + r() * 4, '#453925')
        lobes.push([x, y, t])
      }
      for (const [x, y, t] of lobes) {
        const k = slot % 3 === 2 ? 1.23 : 0.92
        for (let i = 0; i < 104; i++) {
          const theta = r() * 2 * PI,
            radius = r() ** 0.6 * 32
          const px = x + Math.sin(theta) * radius,
            py = y + Math.cos(theta) * radius * 0.78
          const lum = k * (0.39 + 0.31 * t + 0.54 * r() + (y - py) * 0.007)
          ctx.beginPath()
          ctx.ellipse(px, py, 3 + r() * 9, 2 + r() * 6, r(), 0, PI * 2)
          ctx.fillStyle = 'rgb(' + 76 * lum + ',' + 96 * lum + ',' + 56 * lum + ')'
          ctx.fill()
        }
      }
    }
    ctx.restore()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const material = new T.MeshLambertMaterial({ map: tex, alphaTest: 0.25, alphaToCoverage: true })
  // Counteract the dark fringe at the boundary of minified alpha cutouts.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 + 0.34 * (1.0 - diffuseColor.a);',
    )
  }
  const positions: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    colors: number[] = []
  const feet: number[][] = []
  let contemporary = false
  function plant(x: number, z: number, h: number, palm = false) {
    if (
      !contemporary &&
      ((x > -72 && x < 355 && z > -466 && z < 222) || (x > 220 && x < 746 && z > 105 && z < 1180))
    )
      return
    const w = h * (palm ? 0.62 : 0.75 + r() * 0.45),
      rot = r() * PI
    const color = new T.Color(0xe6f1ff).multiplyScalar(0.79 + r() * 0.52)
    for (let j = 0; j < 2; j++) {
      const a = rot + j * PI * 0.5,
        s = palm ? 7 : Math.floor(r() * 7)
      const u = (s % 4) * 0.25,
        v = s < 4 ? 0.5 : 0
      for (const index of [0, 1, 3, 1, 2, 3, 0, 3, 1, 1, 3, 2]) {
        const m = index === 1 || index === 2 ? 0.5 : -0.5,
          b = index >= 2 ? 1 : 0
        positions.push(x + Math.cos(a) * m * w, b * h - 0.036, z + Math.sin(a) * m * w)
        colors.push(color.r, color.g, color.b)
        normal.push(0, 1, 0)
        uv.push(u + (m + 0.5) * 0.25, v + b * 0.5)
      }
    }
    feet.push([x, z, w])
  }
  // Irregular forest margin, with a lower skirt on the edge of the meadow.
  for (let i = 0; i < 4140; i++) {
    const x = r() * 1570 - 505,
      z = r() * 1850 - 765
    if ((x > 350 && x < 770 && z < 100) || (x > 45 && x < 216 && z > 230 && z < 608)) continue
    const wet = 0.55 + 0.22 * Math.sin(x * 0.04 + 0.52 * Math.cos(z * 0.07)) + 0.18 * Math.sin(z * 0.083)
    if (r() > 0.43 + wet * 0.72) continue
    plant(x, z, (4 + r() * 12) * (0.6 + 0.55 * wet))
  }
  for (let i = 0; i < 880; i++) {
    const z = r() * 660 - 330,
      x = -76 - r() * 145 - (12 + 9 * Math.sin(z * 0.087) + 16 * Math.sin(z * 0.03))
    plant(
      x,
      z,
      0.93 +
        r() ** 1.6 *
          Math.min(18, -x * 0.117) *
          (0.79 + 0.28 * Math.sin(z * 0.034) + 0.19 * Math.sin(z * 0.165)),
    )
  }
  // Interpretive block planting outside public paths and their safety margins.
  for (const [x, z, cols, rows] of [
    [363, -307, 26, 20],
    [54, 245, 12, 28],
    [785, 134, 15, 51],
  ])
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        if (r() > 0.1) plant(x + i * 10 + r(), z + j * 11 + r(), 8 + 5 * r(), true)
      }
  // Transitional scrub below the main canopy breaks up the hard line of trunks.
  for (let i = 0; i < 320; i++) {
    const z = r() * 465 - 245
    plant(-75 - r() * 39 - 12 * (1 + Math.sin(z * 0.16)), z, 1.92 + r() * 4.61)
  }
  function finish(g: T.Group) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    material.vertexColors = true
    const trees = new T.Mesh(geo, material)
    trees.castShadow = true
    g.add(trees)
    // Soft occlusion under each crown, including in the low-cost shadow mode.
    const smudge = shade(0, 0, 1, 1, 0.57)
    const shadows = new T.InstancedMesh(smudge.geometry, smudge.material, feet.length)
    const matrix = new T.Matrix4(),
      s = new V()
    feet.forEach(([x, z, w], i) =>
      shadows.setMatrixAt(
        i,
        matrix
          .makeRotationX(-PI / 2)
          .scale(s.set(w * 2.32, w * 2.32, 1))
          .setPosition(x, 0.013, z),
      ),
    )
    g.add(shadows)
  }
  finish(g)
  positions.length = normal.length = uv.length = colors.length = feet.length = 0
  contemporary = true
  const canopy = new T.Group()
  for (const [x, z, h, palm] of planting()) plant(x, z, h, !!palm)
  finish(canopy)
  canopy.name = 'present-planting'
  return { remote: g, canopy }
}
