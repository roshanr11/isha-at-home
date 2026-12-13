/**
 * Linga Bhairavi · Coimbatore. Illustrative exterior study in metres.
 * See research/devi.md for assumed parameters and missing photo controls.
 * Model origin at front wall, local +Z faces arrival court, +Y is up.
 */
import * as T from 'three'
import { grove } from './grove'
import { shade, texture, random } from './forms'

type Point = [number, number, number]
type Colour = T.Color
const PI = Math.PI

/** A single indexed mesh per finish. Each face stores independent edge
 * shading and true-scale UVs, so the stone grain does not stretch. */
class Surface {
  positions: number[] = []
  colours: number[] = []
  uvs: number[] = []
  indices: number[] = []

  face(a: Point, b: Point, c: Point, d: Point, colour: Colour, shade = 1) {
    const n = this.positions.length / 3
    const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])
    const du = (a[0] * 0.31 + a[1] * 0.62) % 1,
      dv = (a[2] * 0.72 + a[0] * 0.51) % 1
    this.uvs.push(du, dv, du + u, dv, du + u, dv + v, du, dv + v)
    for (const [i, p] of [a, b, c, d].entries()) {
      this.positions.push(...p)
      const k = i < 2 ? shade : 1
      this.colours.push(colour.r * k, colour.g * k, colour.b * k)
    }
    this.indices.push(n, n + 1, n + 2)
    if (c !== d) this.indices.push(n, n + 2, n + 3)
  }
  mesh(material: T.Material, name: string) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colours, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const obj = new T.Mesh(g, material)
    obj.name = name
    obj.castShadow = true
    obj.receiveShadow = true
    return obj
  }
}

/** Periodic colour / relief field. Mixture of feldspar speckles, coarse
 * mottling, low-frequency iron stains and fine grain. No image downloads. */
function mineralMap(rand: () => number) {
  const n = 256
  const bytes = new Uint8Array(n * n * 4)
  const field = new Float32Array(n * n)
  for (const [frequency, amplitude] of [
    [4, 0.052],
    [12, 0.064],
    [32, 0.12],
    [64, 0.125],
    [192, 0.28],
  ]) {
    const lattice = Float32Array.from({ length: frequency ** 2 }, rand)
    const val = (x: number, y: number) => lattice[(x % frequency) + (y % frequency) * frequency]
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * frequency) / n,
          y = (j * frequency) / n
        const a = Math.floor(x),
          b = Math.floor(y),
          u = x - a,
          v = y - b
        const row = (k: number) => (1 - u) * val(a, k) + u * val(a + 1, k)
        field[i + j * n] += amplitude * ((1 - v) * row(b) + v * row(b + 1) - 0.5)
      }
  }
  for (let i = 0; i < n * n; i++) {
    const value = Math.round(255 * Math.max(0.25, Math.min(1, 0.78 + field[i] + (rand() - 0.5) * 0.24)))
    bytes.set([value, value, value, 255], 4 * i)
  }
  const map = new T.DataTexture(bytes, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Approximate planting, intentionally outside the paved arrival route.
const plants = [
  [-13, -1, 11],
  [12.5, -3, 10, 1],
  [14, 12, 10],
  [-11.6, 14.3, 13, 1],
  [11.7, 25.4, 12, 1],
  [-14, 27.2, 10],
  [9, -13, 14, 1],
  [-10, -15, 12],
]

// Cluster broad ground cover under the existing trees. Six crossed cutouts
// per plant replace the many curved fronds formerly used for every shrub.
// Leave a break on the left for the Nandi path and the full forecourt clear.
function planting() {
  const bed = grove(594, plants)
  const rand = random(414)
  const clusters: number[][] = []
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const z = -2 + i * 0.93 + rand() * 0.4
      if (sign < 0 && Math.abs(z - 21.3) < 3.7) continue
      const x = sign * ((z < 0.5 ? 12.7 : 10.7) + rand() * 0.65)
      const size = 0.59 + 0.23 * Math.cos(z * 0.86) + rand() * 0.29
      clusters.push([x, z, size])
    }
  }
  // Understory at the foot of the oblique walls, with an irregular margin.
  for (let i = 0; i < 49; i++) {
    const z = -1 - rand() * 23,
      sign = i % 2 ? 1 : -1
    const x = sign * (13 + z * 0.46 + rand() * 2.8)
    clusters.push([x, z, 0.84 + rand() * 1.09])
  }
  const leaves = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({ map: texture('leaves'), alphaTest: 0.39, side: T.DoubleSide }),
    clusters.length * 6,
  )
  const base = shade(0, 0, 1, 1, 0.67)
  const shadow = new T.InstancedMesh(base.geometry, base.material, clusters.length)
  const transform = new T.Object3D()
  for (const [i, [x, z, h]] of clusters.entries()) {
    transform.rotation.set(-PI / 2, 0, rand() * PI)
    transform.position.set(x, 0.021, z)
    transform.scale.set(4.2 * h, 3.4 * h, 1)
    transform.updateMatrix()
    shadow.setMatrixAt(i, transform.matrix)
    for (let j = 0; j < 6; j++) {
      const t = j * 2.4,
        r = rand() * 0.43 * h
      transform.rotation.set(-rand() * 0.6, t, (rand() - 0.5) * 1.05, 'YXZ')
      transform.position.set(x + r * Math.cos(t), (0.22 + rand() * 0.21) * h, z + r * Math.sin(t))
      transform.scale.set((1.1 + rand() * 0.61) * h, (0.82 + rand() * 0.51) * h, 1)
      transform.updateMatrix()
      leaves.setMatrixAt(i * 6 + j, transform.matrix)
      leaves.setColorAt(i * 6 + j, new T.Color(0x92a570).multiplyScalar(0.56 + rand() * 0.74))
    }
  }
  leaves.receiveShadow = true
  // Contact shading is sufficient for these low plants on mobile.
  bed.add(leaves, shadow)
  return bed
}

/** Feet-relative heights and body clearance in the model's LOCAL frame.
 * Use only while the corresponding version is visible. */
export function deviHeight(x: number, z: number) {
  const a = Math.abs(x)
  if (z < 0 || a > 10 || z > 30) return 0
  if (a <= 8.5 && z <= 16) return 0.6
  if (a <= 4.5 && z <= 17.52) return z < 16.52 ? 0.6 : z < 17.02 ? 0.42 : 0.24
  return 0.06
}

export function deviBlocked(x: number, z: number) {
  const a = Math.abs(x)
  if (z < 0.76 && z > -25 && a < 12.1 + (Math.min(0, z) * 11.5) / 24) return true
  if (Math.hypot(x, z - 20.5) < 0.94 || Math.hypot(a - 3.6, z - 19.6) < 0.82) return true
  if (a > 3.02 && a < 4.66 && Math.abs(z - 14.82) < 0.43) return true
  if (z > 0.75 && z < 7.45 && Math.abs(a - 7.4) < 0.32) return true
  if (Math.abs(a - 7) < 0.8 || Math.abs(a - 2.4) < 0.8)
    if ([1.6, 7.5, 13.4].some((c) => Math.abs(z - c) < 0.8)) return true
  // Access the raised plinth by the steps only.
  if (a > 4.24 && a < 8.78 && z > 0 && z < 16.26 && (a > 8.22 || z > 15.74)) return true
  return plants.some(([u, v, h, palm]) => Math.hypot(x - u, z - v) < 0.3 + h * (palm ? 0.017 : 0.038))
}

// Small pools of indirect light in the local frame avoid a separate WebGL
// light per wick. Reuse the parent scene's comparison-safe lamp intensity.
function lampLight(material: T.MeshStandardMaterial, intensity: { value: number }) {
  material.customProgramCacheKey = () => 'devi-pools'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lampIntensity = intensity
    shader.vertexShader =
      'varying vec3 shrine;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nshrine=position;')
    shader.fragmentShader =
      'varying vec3 shrine; uniform float lampIntensity;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=vec3(abs(shrine.x),shrine.y,shrine.z);
      vec2 tower=p.xz-vec2(3.6,19.6);
      vec2 tray=p.xz-vec2(3.84,14.82);
      vec2 axis=p.xz-vec2(0.,20.5);
      vec2 post=vec2(min(abs(p.x-2.4),abs(p.x-7.)),min(abs(p.z-7.5),abs(abs(p.z-7.5)-5.9)));
      float nearPost=max(post.x,post.y);
      float ao=1.-(1.-smoothstep(.45,1.,nearPost))*.48*step(.59,p.y)*step(p.y,.605);
      ao*=1.-.55*(1.-smoothstep(.38,.85,min(length(tower),length(axis))))*step(p.y,.09);
      float light=.28*exp(-.42*dot(tower,tower))+.38*exp(-.67*dot(tray,tray));
      light+=.07*exp(-abs(p.z-.35)*.7-.15*p.x);
      light+=.075*exp(-.085*(p.z-13.)*(p.z-13.));
      light*=1.-smoothstep(3.5,5.6,p.y);
      outgoingLight=ao*(outgoingLight+lampIntensity*vec3(1.,.43,.12)*light*sqrt(diffuseColor.rgb));
      #include <opaque_fragment>`,
      )
  }
  return material
}

export function devi(intensity = { value: 0.16 }): T.Group {
  const group = new T.Group()
  group.name = 'Linga Bhairavi · illustrative courtyard'
  let seed = 34171
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const tint = (c: number, f = 1) => new T.Color(c).multiplyScalar(f)
  const stone = new Surface(),
    metal = new Surface(),
    flowers = new Surface(),
    fire = new Surface()
  const distant = new Surface()
  const lights: number[] = []
  const dark = tint(0x302724),
    joint = tint(0x534a41),
    deep = tint(0x251c16)
  const granite = () => tint(0x746e63, 0.75 + rand() * 0.42)
  const brass = tint(0xd59445),
    patina = tint(0x744022),
    bright = tint(0xffcf74)
  const edge = 23,
    apothem = edge / (2 * Math.sqrt(3))
  const top = 7.35,
    door = 3.2
  const point = (x: number, y: number, z: number): Point => [x, y, z]

  // Local frame per face, tangent X and outward Z.
  let cs = 1,
    sn = 0,
    origin = 0,
    shell = false
  function vertex(x: number, y: number, z: number): Point {
    const depth = x * sn + (z + origin) * cs
    return [x * cs - (z + origin) * sn, y, shell ? ((depth - apothem) * 24) / (3 * apothem) : depth]
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colour: Colour,
    s = stone,
    shade = 0.8,
  ) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2
    const A = vertex(a, y, l),
      B = vertex(b, y, l),
      C = vertex(b, y, r),
      D = vertex(a, y, r)
    const E = vertex(a, y + h, l),
      F = vertex(b, y + h, l),
      G = vertex(b, y + h, r),
      H = vertex(a, y + h, r)
    s.face(D, C, G, H, colour, shade)
    s.face(B, A, E, F, colour, shade)
    s.face(C, B, F, G, colour, shade)
    s.face(A, D, H, E, colour, shade)
    s.face(H, G, F, E, colour)
    s.face(A, B, C, D, colour, 0.6)
  }
  function turn(
    x: number,
    z: number,
    profile: [number, number][],
    colour: Colour,
    s = metal,
    segments = 16,
  ) {
    function at(i: number, k: number): Point {
      const t = (2 * PI * i) / segments,
        [h, r] = profile[k]
      return vertex(x + Math.cos(t) * r, h, z + Math.sin(t) * r)
    }
    for (let i = 0; i < segments; i++)
      for (let j = 1; j < profile.length; j++)
        s.face(at(i + 1, j - 1), at(i, j - 1), at(i, j), at(i + 1, j), colour, 0.64)
  }

  // Joint bed and individual honed slabs. The edge walk meets the site at z=30.
  block(0, -0.08, 15, 20, 0.114, 30, dark)
  for (let row = 0; row < 30; row++) {
    let x = -10
    for (let col = 0; x < 9.99; col++) {
      const w = Math.min(10 - x, col === 0 && row % 2 === 1 ? 0.625 : 1.25)
      const z = 0.5 + row
      const rim = Math.min(1, 0.43 + Math.max(z - 16, Math.abs(x) - 8.5) * 0.19)
      const contact = Math.min(
        Math.hypot(x + w * 0.5, z - 20.5),
        Math.hypot(Math.abs(x + w * 0.5) - 3.6, z - 19.6),
      )
      const shadow = rim * Math.min(1, 0.42 + contact * 0.4)
      if (row >= 16 || Math.abs(x + w * 0.5) > 7.7) {
        const y = 0.057 + rand() * 0.004
        const col = tint(0x8c857a, (0.76 + rand() * 0.39) * shadow)
        if (row === 29 || x < -9.9 || x + w > 9.9)
          block(x + w / 2, -0.02, z, w - 0.009, 0.02 + y, 0.993, col)
        else
          stone.face(
            point(x, y, z + 0.497),
            point(x + w - 0.009, y, z + 0.497),
            point(x + w - 0.009, y, z - 0.497),
            point(x, y, z - 0.497),
            col,
          )
      }
      x += w
    }
  }

  // Three full elevations, mitered bands and a plain cap. Closed threshold
  // prevents a conjectural view of the interior or the deity.
  function band(y: number, h: number, d: number, colour: Colour) {
    const a = edge / 2 + d * Math.sqrt(3)
    const A = vertex(-a, y, d),
      B = vertex(a, y, d),
      C = vertex(a, y + h, d),
      D = vertex(-a, y + h, d)
    stone.face(A, B, C, D, colour, 0.76)
    const centre = point(0, y + h, -8),
      base = point(0, y, -8)
    stone.face(D, C, centre, centre, colour)
    stone.face(B, A, base, base, colour, 0.5)
  }
  shell = true
  for (let side = 0; side < 3; side++) {
    cs = Math.cos((-side * 2 * PI) / 3)
    sn = Math.sin((-side * 2 * PI) / 3)
    origin = apothem
    const front = side === 0
    const width = edge / 2
    const A = vertex(-width, 0, 0),
      B = vertex(width, 0, 0),
      C = vertex(width, 4.2, 0),
      D = vertex(-width, 4.2, 0)
    const E = vertex(-width, top, 0),
      F = vertex(width, top, 0),
      centre = point(0, top, -8)
    distant.face(A, B, C, D, tint(0xd8cebb), 0.5)
    distant.face(D, C, F, E, tint(0x9e563e))
    distant.face(E, F, centre, centre, tint(0x958677))
    band(-0.08, 0.21, 0.25, dark)
    band(0.13, 0.23, 0.17, granite())
    band(0.36, 0.12, 0.21, granite())
    band(0.48, 0.12, 0.12, dark)
    band(top - 0.38, 0.12, 0.1, dark)
    band(top - 0.26, 0.065, 0.14, granite())
    band(top - 0.195, 0.12, 0.27, deep)
    band(top - 0.075, 0.09, 0.31, tint(0x655c4f))
    band(top + 0.015, 0.04, 0.25, tint(0xa59585))
    const intervals = front
      ? [
          [-edge / 2, -door],
          [door, edge / 2],
        ]
      : [[-edge / 2, edge / 2]]
    for (const [start, end] of intervals) {
      block(
        (start + end) / 2,
        0.59,
        -0.18,
        end - start,
        3.61,
        0.36,
        tint(0xe5dac5, front ? 0.68 : 1),
        stone,
        0.62,
      )
      block((start + end) / 2, 4.2, -0.18, end - start, top - 4.2, 0.36, tint(0x713629))
    }
    if (front) block(0, 5.5, -0.18, door * 2, top - 5.5, 0.36, tint(0x57261b))
    // Broad red masonry courses with slight colour and depth shifts.
    for (let j = 0; j < 15; j++) {
      const y = 4.2 + j * 0.185
      for (const [start, end] of front && y < 5.5 ? intervals : [[-edge / 2, edge / 2]]) {
        let x = start
        while (x < end - 0.01) {
          let w = x === start && j % 2 === 0 ? 0.32 : 0.58 + rand() * 0.09
          if (x + w > end - 0.18) w = end - x
          const shade = Math.min(1, 0.58 + 0.14 * j, 0.52 + (16 - j) * 0.24)
          const col = tint(0xb56046, (0.82 + 0.35 * rand()) * shade)
          const depth = 0.021 + rand() * 0.014
          stone.face(
            vertex(x, y, depth),
            vertex(x + w - 0.009, y, depth),
            vertex(x + w - 0.009, y + 0.176, depth),
            vertex(x, y + 0.176, depth),
            col,
            0.82,
          )
          x += w
        }
      }
    }
  }
  cs = 1
  sn = 0
  origin = 0
  shell = false
  // Distant silhouette and floor. The tower lamps remain visible as thin
  // uprights beyond the point where the individual flames become subpixel.
  block(0, 0, 15, 20, 0.055, 30, tint(0x897f71), distant)
  block(0, 0.055, 8, 17, 0.54, 16, joint, distant)
  block(0, 0.055, 16.74, 9, 0.27, 1.48, joint, distant)
  block(0, 5.23, 8.28, 19.56, 0.64, 16.56, tint(0x6d6155), distant)
  for (const sign of [-1, 1]) {
    block(sign * 1.6, 0.6, 0.08, 3.2, 4.9, 0.2, tint(sign > 0 ? 0x334a35 : 0x781615), distant)
    block(sign * 3.6, 0.055, 19.6, 0.35, 3.47, 0.35, patina, distant)
    for (const x of [2.4, 7])
      for (const z of [1.6, 13.4]) {
        block(sign * x, 0.6, z, 0.93, 1, 0.93, joint, distant)
        block(sign * x, 1.6, z, 0.31, 3.64, 0.31, deep, distant)
      }
  }
  // Roof lattice in a shallow triangular recess. The opaque shadow below
  // retains the unknown interior.
  const cap = top + 0.07
  for (let i = 0; i < 17; i++) {
    const w = 11.5 * (1 - i / 17)
    block(0, cap, -5 - i * 0.69, w, 0.025, 0.69, dark)
    block(0, cap + 0.025, -5 - i * 0.69, w, 0.06, 0.075, granite())
    for (let j = 0; j < Math.ceil(w / 0.65); j++)
      block(-w / 2 + 0.08 + j * 0.65, cap + 0.025, -5 - i * 0.69, 0.07, 0.06, 0.695, granite())
  }

  block(0, 0.06, 8, 17, 0.49, 16, granite())
  block(0, 0.13, 8, 17.14, 0.06, 16.12, dark)
  block(0, 0.49, 8, 17.15, 0.107, 16.13, joint)
  for (let x = -8; x <= 8; x++)
    for (let z = 0; z < 16; z++) {
      // Keep diffuse light positive even at the deepest part of the portico.
      // Negative values here previously entered the lamp shader's square root.
      const distanceToEdge = Math.min(8.5 - Math.abs(x), 15.5 - z)
      const k = 0.56 + 0.44 * Math.exp(-distanceToEdge * 0.47)
      stone.face(
        point(x - 0.496, 0.6, z + 0.996),
        point(x + 0.496, 0.6, z + 0.996),
        point(x + 0.496, 0.6, z),
        point(x - 0.496, 0.6, z),
        tint(0x807569, (0.79 + 0.35 * rand()) * k),
      )
    }
  for (let i = 0; i < 3; i++) {
    const depth = 1.52 - 0.5 * i
    block(0, 0.06 + i * 0.18, 16 + depth / 2, 9, 0.16, depth, dark)
    block(0, 0.19 + i * 0.18, 16 + depth / 2, 9.07, 0.05, depth + 0.055, granite())
  }
  // Covered approach. Timber soffit and rhythm of dark posts on stone plinths.
  block(0, 5.38, 8.2, 19.08, 0.33, 16.4, tint(0x633522))
  block(0, 5.69, 8.28, 19.56, 0.18, 16.56, granite())
  block(0, 5.58, 8.21, 19.22, 0.07, 16.42, dark)
  block(0, 5.34, 16.36, 19.14, 0.07, 0.18, tint(0x9b5e42))
  for (let j = -20; j <= 20; j++) {
    block(j * 0.45, 5.26, 8.1, 0.138, 0.145, 16.2, tint(0x563528, 0.78 + rand() * 0.42))
  }
  const ebony = tint(0x45322b)
  for (const z of [1.6, 7.5, 13.4]) {
    block(0, 5.03, z, 18.15, 0.23, 0.3, ebony)
    for (const x of [-7, -2.4, 2.4, 7]) {
      block(x, 0.6, z, 1.04, 0.18, 1.04, dark)
      block(x, 0.78, z, 0.88, 0.67, 0.88, granite())
      // Shallow coiling relief on the front plinth, stylized only.
      if (z > 12) {
        const shade = tint(0x594e44)
        block(x, 0.85, z + 0.444, 0.72, 0.53, 0.035, shade)
        for (const sign of [-1, 1]) {
          for (let j = 0; j < 34; j++) {
            const path = (q: number, r: number): Point => {
              const u = q / 34
              return point(
                x + 0.221 * sign * Math.sin(u * 2 * PI) + r,
                0.869 + 0.488 * u,
                z + 0.468 + 0.006 * sign,
              )
            }
            stone.face(
              path(j, -0.052),
              path(j, 0.052),
              path(j + 1, 0.052),
              path(j + 1, -0.052),
              granite(),
              0.73,
            )
          }
        }
        block(x, 0.806, z, 0.94, 0.075, 0.94, granite())
        block(x, 1.368, z, 0.94, 0.064, 0.94, granite())
      }
      block(x, 1.45, z, 0.97, 0.11, 0.97, dark)
      block(x, 1.56, z, 0.9, 0.085, 0.9, granite())
      block(x, 1.645, z, 0.37, 0.18, 0.37, ebony)
      block(x, 1.825, z, 0.27, 2.835, 0.27, ebony)
      block(x, 4.66, z, 0.39, 0.12, 0.39, ebony)
      block(x, 4.78, z, 0.55, 0.13, 0.55, ebony)
      block(x, 4.91, z, 0.82, 0.12, 0.69, ebony)
      for (const y of [1.89, 1.97, 4.51]) block(x, y, z, 0.285, 0.018, 0.285, brass, metal)
    }
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j <= 21; j++) block(sign * 7.4, 0.6, 1.8 + 0.25 * j, 0.07, 3.2, 0.064, ebony)
    for (let i = 0; i < 14; i++) block(sign * 7.4, 0.62 + 0.24 * i, 4.43, 0.076, 0.064, 5.4, ebony)
  }
  // A screen across the inner threshold; drapes only, no interior.
  block(0, 0.6, -0.08, 6.46, 4.96, 0.12, deep)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const u = (i + 0.5) / 54,
        tx = sign * (0.012 + u * 3.15)
      const shade = 0.85 + 0.36 * Math.sin(u * 14 * PI) + rand() * 0.08
      block(
        tx,
        0.64 + 0.035 * rand(),
        0.02 + 0.02 * Math.sin(u * 14 * PI),
        0.061,
        4.87,
        0.06,
        tint(sign > 0 ? 0x335a46 : 0xb01f16, shade),
      )
    }
    for (const y of [0.78, 0.88, 5.15]) block(sign * 1.59, y, 0.08, 3.13, 0.032, 0.011, brass, metal)
    for (const xx of [2.94, 3.06]) block(sign * xx, 0.64, 0.08, 0.027, 4.86, 0.012, brass, metal)
    block(sign * 3.2, 0.6, 0.12, 0.43, 4.9, 0.48, granite())
    block(sign * 3.2, 0.6, 0.12, 0.69, 0.43, 0.54, granite())
    block(sign * 3.2, 4.82, 0.12, 0.59, 0.34, 0.54, granite())
  }
  block(0, 5.16, 0.14, 7.2, 0.36, 0.75, granite())
  block(0, 5.1, 0.39, 6.4, 0.055, 0.075, brass, metal)

  function blossom(x: number, y: number, z: number, r: number, colour: Colour) {
    const a = vertex(x, y - r, z),
      b = vertex(x, y + r, z)
    const row: Point[] = []
    const rot = rand() * PI
    for (let j = 0; j < 5; j++)
      row.push(
        vertex(
          x + r * Math.cos(rot + j * PI * 0.4),
          y + (rand() - 0.5) * r,
          z + r * Math.sin(rot + j * PI * 0.4),
        ),
      )
    for (let j = 0; j < 5; j++) {
      const p = row[j],
        q = row[(j + 1) % 5]
      flowers.face(a, p, q, q, colour, 0.48)
      flowers.face(q, p, b, b, colour, 0.86)
    }
  }
  const ochre = tint(0xff920d),
    lemon = tint(0xffd229),
    rose = tint(0xbd1725),
    jasmine = tint(0xffefca)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 43; i++) {
      const u = i / 42
      const c = i % 12 < 3 ? rose : i % 12 < 10 ? jasmine : ochre
      blossom(
        sign * (0.02 + 2.38 * u),
        5.04 - 0.62 * (4 * u * (1 - u)),
        13.61 + rand() * 0.025,
        0.071 + rand() * 0.019,
        c,
      )
      blossom(
        sign * (2.43 + 0.07 * Math.sin(u * PI)),
        5.01 - 3.3 * u,
        13.6 + rand() * 0.03,
        0.068 + rand() * 0.013,
        c,
      )
    }
  }

  // Brass votive stands and small points of flame.
  function lamp(x: number, z: number, k: number, y = 0.06) {
    const p: [number, number][] = [
      [0, 0.24],
      [0.06, 0.24],
      [0.09, 0.2],
      [0.1, 0.15],
      [0.14, 0.16],
      [0.16, 0.08],
      [0.22, 0.06],
      [0.27, 0.084],
      [0.29, 0.084],
      [0.31, 0.055],
      [0.68, 0.043],
      [0.72, 0.09],
      [0.75, 0.09],
      [0.81, 0.054],
      [0.85, 0.08],
      [0.93, 0.24],
      [0.965, 0.25],
      [0.965, 0.22],
      [0.935, 0.2],
      [0.92, 0.06],
      [1.02, 0.043],
      [1.07, 0.087],
      [1.22, 0],
    ]
    turn(
      x,
      z,
      p.map(([h, r]) => [h * k + y, r * k]),
      brass,
      metal,
      12,
    )
    for (let i = 0; i < 6; i++) {
      const angle = (i * PI) / 3
      const u = x + 0.23 * k * Math.cos(angle),
        v = z + 0.23 * k * Math.sin(angle)
      lights.push(u, y + 0.985 * k, v)
      turn(
        u,
        v,
        [
          [y + 0.957 * k, 0.009],
          [y + 0.98 * k, 0.019],
          [y + 1.045 * k, 0],
        ],
        bright,
        fire,
        5,
      )
    }
  }
  for (const sign of [-1, 1]) {
    lamp(sign * 3.36, 14.82, 0.88, 0.6)
    lamp(sign * 3.84, 14.82, 0.76, 0.6)
    lamp(sign * 4.32, 14.82, 0.88, 0.6)
    const x = sign * 3.6,
      z = 19.6
    turn(
      x,
      z,
      [
        [0.06, 0.46],
        [0.13, 0.46],
        [0.16, 0.435],
        [0.175, 0.39],
        [0.21, 0.41],
        [0.28, 0.34],
        [0.31, 0.3],
        [0.34, 0.27],
        [0.44, 0.215],
        [0.48, 0.176],
        [0.49, 0.23],
        [0.52, 0.23],
        [0.55, 0.16],
        [0.71, 0.108],
        [3.1, 0.062],
        [3.21, 0.103],
        [3.27, 0.154],
        [3.32, 0.15],
        [3.39, 0.07],
        [3.6, 0],
      ],
      patina,
      metal,
      20,
    )
    for (let i = 0; i < 6; i++) {
      const y = 1.05 + 0.4 * i,
        r = 0.38 - 0.027 * i
      turn(
        x,
        z,
        [
          [y - 0.22, 0.082],
          [y - 0.2, 0.123],
          [y - 0.18, 0.12],
          [y - 0.17, 0.074],
          [y - 0.137, 0.085],
          [y - 0.052, r - 0.04],
          [y - 0.01, r],
          [y, r],
          [y, r - 0.02],
          [y - 0.03, 0.071],
        ],
        brass,
      )
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * PI) / 9
        lights.push(x + (r - 0.02) * Math.cos(a), y + 0.03, z + (r - 0.02) * Math.sin(a))
        turn(
          x + (r - 0.02) * Math.cos(a),
          z + (r - 0.02) * Math.sin(a),
          [
            [y, 0.015],
            [y + 0.025, 0.022],
            [y + 0.095, 0],
          ],
          bright,
          fire,
          5,
        )
      }
    }
  }
  // Fine ground pattern in loose petals. Kept as a separate illustrative
  // surface rather than recorded as a dated or permanent installation.
  for (let ring = 0; ring < 4; ring++) {
    const r = 0.42 + ring * 0.17
    for (let i = 0; i < 94; i++) {
      const t = ((i + rand() * 0.5) * PI) / 47,
        radius = r + 0.11 * Math.sin(t * 8) + rand() * 0.045
      const x = Math.cos(t) * (radius + 0.37),
        z = 20.5 + Math.sin(t) * (radius + 0.37)
      blossom(x, 0.07, z, 0.029 + rand() * 0.012, [rose, lemon, jasmine, ochre][ring])
    }
  }

  // A small votive emblem on the approach axis.
  turn(
    0,
    20.5,
    [
      [0.058, 0.64],
      [0.25, 0.56],
      [0.29, 0.56],
      [0.33, 0.51],
      [0.43, 0.49],
      [0.43, 0],
    ],
    granite(),
    stone,
  )
  turn(
    0,
    20.5,
    [
      [0.43, 0.105],
      [0.54, 0.091],
      [0.59, 0.06],
      [2.29, 0.055],
      [2.34, 0.097],
      [2.46, 0.079],
      [2.48, 0.03],
      [3.05, 0.044],
      [3.35, 0],
    ],
    brass,
  )
  for (const sign of [-1, 1]) {
    const a = vertex(sign * 0.04, 2.51, 20.5),
      b = vertex(sign * 0.35, 2.72, 20.5)
    const c = vertex(sign * 0.28, 2.77, 20.5),
      d = vertex(sign * 0.04, 2.59, 20.5)
    metal.face(a, b, c, d, brass)
    metal.face(d, c, b, a, brass)
    const e = vertex(sign * 0.35, 3.03, 20.5),
      f = vertex(sign * 0.46, 3.22, 20.5)
    const g = vertex(sign * 0.275, 3.08, 20.5)
    metal.face(b, e, g, c, brass)
    metal.face(c, g, e, b, brass)
    metal.face(e, f, g, g, brass)
    metal.face(g, f, e, e, brass)
  }
  // Keep nearby branches and masonry detailed, cull them beyond the courtyard.
  const foliage = new T.LOD().addLevel(planting(), 0)
  foliage.addLevel(new T.Group(), 104)
  const detail = new T.Group()
  group.add(foliage)
  const map = mineralMap(rand)
  detail.add(
    stone.mesh(
      lampLight(
        new T.MeshStandardMaterial({
          vertexColors: true,
          map,
          bumpMap: map,
          bumpScale: 0.008,
          roughness: 0.96,
        }),
        intensity,
      ),
      'Masonry and threshold',
    ),
  )
  detail.add(
    metal.mesh(
      lampLight(
        new T.MeshStandardMaterial({
          vertexColors: true,
          metalness: 0.51,
          roughness: 0.31,
          roughnessMap: map,
        }),
        intensity,
      ),
      'Brass',
    ),
  )
  detail.add(flowers.mesh(new T.MeshLambertMaterial({ vertexColors: true }), 'Garlands and petals'))
  detail.add(fire.mesh(new T.MeshBasicMaterial({ vertexColors: true }), 'Lamp wicks'))
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(lights, 3))
  const halos = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { power: intensity },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(400./max(.2,-v.z),2.,75.);
      }`,
      fragmentShader: `
      uniform float power;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        gl_FragColor=vec4(1.,.48,.12,power*(.15*exp(-6.*r)+.63*exp(-48.*r)));
      }`,
    }),
  )
  halos.name = 'Lamp halos'
  detail.add(halos)
  const low = distant.mesh(new T.MeshLambertMaterial({ vertexColors: true }), 'Distant Devi')
  // Match LOD at identical poses in either time direction.
  group.add(new T.LOD().addLevel(detail, 0).addLevel(low, 128))
  return group
}
