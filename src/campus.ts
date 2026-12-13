/** Exterior context for the contemporary layer. See research/geo.md.
 * Surfaces and silhouettes are studies, with unknown interior circulation.
 * The bridge and pools use the same local frame for walking and rendering.
 */
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import sites from '../data/landmarks.json'
import { grove } from './grove'
import { toYaw } from './geo'
import { pondRings, waterDistance } from './shore'
import {
  Forms,
  PI,
  stone,
  dark,
  black,
  bronze,
  gold,
  brick,
  surface,
  pavers,
  random,
  tile,
  texture,
  shade,
} from './forms'

const { sin, cos, abs, max } = Math
const axis = 97.24
function frame(id: string, fallbackBearing: number) {
  const site = sites.find((site) => site.id === id)!
  const angle = toYaw(site.bearing ?? fallbackBearing)
  const X = site.x!,
    Z = site.z!,
    c = cos(angle),
    s = sin(angle)
  return {
    id,
    local(x: number, z: number) {
      return [(x - X) * c - (z - Z) * s, (x - X) * s + (z - Z) * c]
    },
    world(x: number, z: number) {
      return [X + x * c + z * s, Z - x * s + z * c]
    },
    place(g: T.Group) {
      g.position.set(X, 0, Z)
      g.rotation.y = angle
      g.name = id
      return g
    },
  }
}
const pond = frame('ponds', axis),
  gate = frame('sarpa', 137.4),
  bath = frame('suryakund', 277.24)
const spanda = frame('spanda', 236),
  alayam = frame('alayam', axis)

const chandra = frame('chandrakund', axis),
  sadhana = frame('sadhana', axis),
  bhiksha = frame('bhiksha', 180)

const rise = (d: number) => 1.36 * max(0, 1 - (d / 11) ** 2)

export function campusHeight(x: number, z: number) {
  const [t, d] = pond.local(x, z)
  if (abs(t) < 2.1 && abs(d) < 11) return abs(t) > 0.36 ? 0.07 + rise(d) : 0
  if (abs(t) < 2.14 && abs(d) <= 20) return 0.06
  return 0
}
export function hallBlocked(x: number, z: number) {
  const [p, q] = spanda.local(x, z),
    [r, s] = alayam.local(x, z)
  return (abs(p) < 34 && abs(q) < 29) || (abs(r) < 44 && abs(s) < 44)
}
export function campusBlocked(x: number, z: number) {
  const [t, d] = pond.local(x, z)
  if (abs(t) < 2.42 && abs(d) < 11.22 && (abs(t) < 0.55 || abs(t) > 1.84)) return true
  if (abs(t) < 42 && abs(d) < 32 && waterDistance(x, z) < 0.61) return true
  const [a, b] = gate.local(x, z)
  if (abs(a) > 2.85 && abs(a) < 16.5 && abs(b) < 1.45) return true
  const [u, v] = bath.local(x, z)
  if (abs(u) < 36.8 && abs(v) < 36.8) return true
  if (hallBlocked(x, z)) return true
  const [f, g] = chandra.local(x, z)
  if ((abs(f) < 10.5 && g > -12.5 && g < 3.64) || (abs(abs(f) - 5.24) < 1.24 && g > 3.5 && g < 16.5))
    return true
  const [h, j] = sadhana.local(x, z)
  if (abs(h) < 32.4 && abs(j) < 8.5) return true
  const [k, l] = bhiksha.local(x, z)
  return (abs(k) < 31.5 && abs(l) < 26.5) || (abs(k) < 9.6 && l > 26 && l < 41.9)
}

const white = surface('granite', 0xf2ffff),
  rust = surface('brick', 0xb78b70)
white.color.multiplyScalar(3.82)
const deep = surface('basalt', 0x7e7773)
const pad = surface('', 0x546d30),
  padLight = surface('', 0x7c8b42),
  lotus = surface('', 0xe8a09b)
const stonePool = surface('basalt'),
  metal = surface('', 0x546787, 0.67, 0.19)
const sienna = surface('plaster', 0xd88e4a),
  pale = surface('granite', 0xffb697)
pale.color.multiplyScalar(3.5)
function waterSurface() {
  // Deterministic shallow-wave normals, weak enough to retain the bank silhouettes.
  const n = 128,
    pixels = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (2 * PI * i) / n,
        z = (2 * PI * j) / n,
        k = 4 * (i + j * n)
      pixels[k] = 128 + 12 * sin(3 * x + 12 * z + sin(5 * x)) + 8 * cos(8 * x + 4 * z)
      pixels[k + 1] = 128 + 18 * cos(6 * x + 14 * z + 1.4 * sin(x * 3 - z)) + 16 * cos(4 * x - 9 * z)
      pixels[k + 2] = 252
      pixels[k + 3] = 255
    }
  const nrm = new T.DataTexture(pixels, n, n)
  nrm.wrapS = nrm.wrapT = T.RepeatWrapping
  nrm.magFilter = T.LinearFilter
  nrm.minFilter = T.LinearMipMapLinearFilter
  nrm.generateMipmaps = true
  nrm.needsUpdate = true
  return new T.MeshStandardMaterial({
    color: 0x405e55,
    normalMap: nrm,
    normalScale: new T.Vector2(0.6, 0.6),
    roughness: 0.48,
  })
}
const water = waterSurface()

// A local reflected camera allows the hall, palms and bridge to move in
// parallax. A second normal scale breaks up the reflection near the shore.
function reflectedPond(geometry: T.BufferGeometry) {
  const mirror = new Reflector(geometry, {
    textureWidth: 512,
    textureHeight: 288,
    multisample: 0,
    clipBias: 0.0006,
    shader: {
      name: 'Pond',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        waves: { value: water.normalMap },
      },
      vertexShader: `
       uniform mat4 textureMatrix;
       varying vec4 reflection;
       varying vec3 point;
       void main(){
         reflection=textureMatrix*vec4(position,1.);
         point=(modelMatrix*vec4(position,1.)).xyz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
      fragmentShader: `
       uniform sampler2D tDiffuse;
       uniform sampler2D waves;
       varying vec4 reflection;
       varying vec3 point;
       void main(){
         vec3 eye=normalize(cameraPosition-point);
         vec2 p=point.xz;
         vec2 wave=texture2D(waves,p*.157).xy-.5;
         wave+=(texture2D(waves,mat2(.31,-.14,.14,.31)*p).yx-.5)*.67;
         float grazing=clamp(eye.y+wave.y*.16,.0,1.);
         float reflectance=.046+.75*pow(1.-grazing,4.);
         vec2 st=reflection.xy/reflection.w;
         st+=wave*vec2(.04,.108)*smoothstep(.0,4.,reflection.w);
         vec3 tint=vec3(.028,.078,.072)*(.83+.5*wave.x);
         vec3 reflectionColor=texture2D(tDiffuse,clamp(st,.002,.998)).rgb;
         gl_FragColor=vec4(mix(tint,reflectionColor,reflectance),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`,
    },
  })
  mirror.getRenderTarget().texture.type = T.UnsignedByteType
  const waterLevel = new T.LOD()
  const plain = new T.Mesh(geometry, water)
  waterLevel.addLevel(mirror, 0).addLevel(plain, 69, 0.075)
  waterLevel.position.y = 0.09
  waterLevel.rotation.x = -PI / 2
  return waterLevel
}

// Sweep the deck and rails along the very same profile used by walking.
// Sharing vertices in the longitudinal direction smooths the arch while
// retaining sharp breaks at the bevels. Texture coordinates are in metres.
function bridgeSection(x: number, level: number, w: number, h: number, bevel: number, scale: number) {
  const a = w / 2,
    b = h / 2,
    c = bevel
  const contour = [
    [-a + c, -b],
    [a - c, -b],
    [a, -b + c],
    [a, b - c],
    [a - c, b],
    [-a + c, b],
    [-a, b - c],
    [-a, -b + c],
  ]
  const pos: number[] = [],
    tex: number[] = [],
    faces: number[] = []
  const steps = 44
  let u = 0
  for (let edge = 0; edge < 8; edge++) {
    const p = contour[edge],
      q = contour[(edge + 1) % 8]
    const span = Math.hypot(p[0] - q[0], p[1] - q[1])
    for (let j = 0; j <= steps; j++) {
      const z = (22 * j) / steps - 11,
        y = level + rise(z)
      const k = pos.length / 3
      pos.push(x + p[0], y + p[1], z, x + q[0], y + q[1], z)
      tex.push(u / scale, z / scale, (u + span) / scale, z / scale)
      if (j < steps) faces.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
    u += span
  }
  for (const end of [-1, 1]) {
    const k = pos.length / 3
    for (const [u, v] of contour) {
      pos.push(x + u, level + v, 11 * end)
      tex.push(u / scale, v / scale)
    }
    for (let j = 1; j < 7; j++) {
      if (end > 0) faces.push(k, k + j, k + j + 1)
      else faces.push(k, k + j + 1, k + j)
    }
  }
  const section = new T.BufferGeometry()
  section.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  section.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  section.setIndex(faces)
  section.computeVertexNormals()
  return section
}

// The bridge material receives less skylight near the decks and joints.
// Soft wear near the bases is illustrative and follows the curved deck.
function bridgeStone() {
  const mat = surface('granite', 0xededda)
  mat.color.multiplyScalar(3.52)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 bridgePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbridgePoint=position;',
      )
    shader.fragmentShader =
      'varying vec3 bridgePoint;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float t=bridgePoint.z/11.;
      float y=bridgePoint.y-1.36*max(0.,1.-t*t);
      float light=smoothstep(-.21,.55,y);
      float wear=texture2D(map,bridgePoint.zy*.32).r;
      diffuseColor.rgb *= mix(vec3(.40,.39,.29),vec3(1.12),light)*(.88+wear*.54);
    `,
      )
  }
  return mat
}

// Batches of low, open grasses soften planting edges. The silhouettes and
// contact shadows are illustrative, generated once from a fixed seed.
function plantingMargin(centres: number[][]) {
  const rng = random(16743)
  const atlas = document.createElement('canvas')
  atlas.width = 512
  atlas.height = 256
  const ctx = atlas.getContext('2d')!
  for (let i = 0; i < 142; i++) {
    const ox = 256 + (rng() - 0.5) * 330,
      tip = ox + (ox - 256) * 0.37 + (rng() - 0.5) * 124
    const h = 24 + 228 * rng() ** 1.33
    const mid = ox + (tip - ox) * 0.15,
      w = 0.72 + rng() * 2.6
    const v = 83 + Math.floor(rng() * 87)
    ctx.fillStyle = 'rgb(' + Math.floor(0.79 * v) + ',' + v + ',' + Math.floor(0.42 * v) + ')'
    ctx.beginPath()
    ctx.moveTo(ox - w, 256)
    ctx.quadraticCurveTo(mid - w, 256 - h * 0.86, tip, 256 - h)
    ctx.quadraticCurveTo(mid + w, 256 - h * 0.93, ox + w, 256)
    ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-atop'
  const fade = ctx.createLinearGradient(0, 140, 0, 256)
  fade.addColorStop(0, '#180b0200')
  fade.addColorStop(1, '#160c01aa')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 512, 256)
  const map = new T.CanvasTexture(atlas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.22,
    alphaToCoverage: true,
  })
  // Every tuft receives overhead light independently of card orientation.
  const foliage = new T.PlaneGeometry(1, 1)
  for (let i = 0; i < 4; i++) foliage.attributes.normal.setXYZ(i, 0, 1, 0)
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    )
  }
  const blades = new T.InstancedMesh(foliage, material, centres.length * 3)
  const smudge = shade(0, 0, 1, 1, 0.32)
  const foot = new T.InstancedMesh(smudge.geometry.rotateX(-PI / 2), smudge.material, centres.length)
  const m = new T.Matrix4(),
    size = new T.Vector3(),
    tint = new T.Color()
  centres.forEach(([x, z, h], i) => {
    foot.setMatrixAt(i, m.makeScale(h * 3.5, 1, h * 2.8).setPosition(x, 0.017, z))
    for (let j = 0; j < 3; j++) {
      m.makeRotationY(rng() * 0.56 + (j * PI) / 3).scale(size.set(h * (1.7 + rng()), h, 1))
      blades.setMatrixAt(i * 3 + j, m.setPosition(x, h * 0.484, z))
      blades.setColorAt(
        i * 3 + j,
        tint.setHex(j === 2 ? 0xffd49b : 0xe5e9a0).multiplyScalar(0.82 + rng() * 0.51),
      )
    }
  })
  blades.receiveShadow = true
  return new T.LOD().addLevel(new T.Group().add(blades, foot), 0).addLevel(new T.Group(), 115)
}

// Court extent and colour break are observations in pond-court-photo.
// The Nandi node is the only mapped reference within this paving.
function nandiCourt() {
  const f = new Forms()
  const paving = surface('pavers', 0xe9eefc)
  paving.color.multiplyScalar(1.29)
  f.box(paving, 0, 0.003, 3.25, 72, 0.058, 45.5, 5.7)
  const earth = surface('loam', 0xd6edf7)
  earth.color.multiplyScalar(0.85)
  const border = surface('granite', 0x97846f)
  const swept = tile(new T.CircleGeometry(1, 96), 6.2, 7.1).rotateX(-PI / 2)
  const inner = tile(new T.CircleGeometry(1, 64), 3.4, 3.7).rotateX(-PI / 2)
  const sand = surface('granite', 0xf1d0c8)
  sand.color.multiplyScalar(1.86)
  f.add(swept, earth, 0, 0.037, 1).scale.set(17.9, 1, 20.1)
  f.add(inner, sand, 0, 0.042, 1).scale.set(17.4, 1, 19.6)
  // Edge band curving through the two flanks. Keep the centre clear.
  for (let j = 0; j < 80; j++) {
    const a = (2 * PI * j) / 80
    if (abs(cos(a)) < 0.37) continue
    f.box(border, 17.75 * cos(a), 0.047, 1 + 19.96 * sin(a), 0.23, 0.035, 1.36).rotation.y = -a
  }
  const group = f.finish()
  group.add(shade(0, -0.47, 9.42, 12.8, 0.58, 0.052))
  frame('nandi', 277.24).place(group)
  group.name = 'nandi-paving'
  return group
}

function buildPond() {
  const f = new Forms(),
    rand = random(821)
  const grass: number[][] = [],
    bushes: number[][] = []
  const rings = pondRings.map((ring) => ring.map(([x, z]) => pond.local(x, z)))
  const outlines = rings.map((ring) => new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))))
  // Both rings have the same winding. Work outward from the bank, leaving
  // the gap for the bridge. The original vertices also drive collisions.
  for (const ring of rings) {
    for (let j = 1; j < ring.length; j++) {
      const [a, b] = ring[j - 1],
        [c, d] = ring[j]
      const dx = c - a,
        dz = d - b,
        length = Math.hypot(dx, dz)
      const nx = -dz / length,
        nz = dx / length
      const count = Math.ceil(length / 1.12)
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count,
          x = a + dx * t,
          z = b + dz * t
        f.box(
          rand() > 0.32 ? stonePool : dark,
          x,
          0.074,
          z,
          length / count + 0.016,
          0.245 + 0.067 * rand(),
          0.29 + 0.04 * rand(),
        ).rotation.y = -Math.atan2(dz, dx)
        if (abs(x) < 3.29) continue
        const clearance = 0.45 + rand() * 0.22
        bushes.push([x + nx * clearance, z + nz * clearance, 0.72 + rand() * 0.21])
        for (let h = 0; h < 3; h++) {
          const margin = 0.22 + rand() * 0.57
          grass.push([
            x + nx * margin + (rand() - 0.5) * 0.49,
            z + nz * margin + (rand() - 0.5) * 0.49,
            0.21 + rand() ** 2 * 0.31,
          ])
        }
      }
    }
    // Clusters grow inside each polygon. Avoid single continuous mats of
    // floating leaves, so reflections remain visible between them.
    const center = [0, 1].map((i) => ring.slice(1).reduce((s, p) => s + p[i], 0) / (ring.length - 1))
    for (let k = 0; k < 41; k++) {
      const i = 1 + Math.floor(rand() * (ring.length - 1))
      const mix = rand(),
        reach = 0.34 + 0.62 * Math.sqrt(rand())
      const [a, b] = center.map(
        (v, j) => v * (1 - reach) + reach * (ring[i][j] * mix + ring[i - 1][j] * (1 - mix)),
      )
      for (let j = 0; j < 13; j++) {
        const x = a + (rand() - 0.5) * 4.5,
          z = b + (rand() - 0.5) * 3.72
        const [wx, wz] = pond.world(x, z)
        if (waterDistance(wx, wz) > -0.48) continue
        const size = 0.105 + 0.22 * rand()
        const leaf = tile(new T.CircleGeometry(size, 8, 0.27, PI * 1.86), 1, 1)
        leaf.rotateX(-PI / 2).scale(1, 1, 0.79)
        f.add(leaf, rand() < 0.46 ? pad : padLight, x, 0.108 + rand() * 0.033, z).rotation.y =
          PI * 2 * rand()
        if (rand() > 0.065) continue
        const height = 0.21 + 0.13 * rand()
        f.rod(pad, [x, 0.09, z], [x, height, z], 0.009, 0.009, 5)
        for (let k = 0; k < 6; k++) {
          const a = (k * PI) / 3
          f.ball(lotus, x + 0.053 * cos(a), height, z + 0.053 * sin(a), 0.052, 0.066, 0.052, 5)
        }
        f.ball(gold, x, height + 0.048, z, 0.033, 0.033, 0.033, 5)
      }
    }
  }
  // Share one reflection pass between the two disjoint surfaces.
  const surfaceLevel = reflectedPond(tile(new T.ShapeGeometry(outlines), 0.12, 0.12))
  const lime = bridgeStone()
  const rail = surface('', 0x33332f, 0.63, 0.18)
  const paving = surface('pavers', 0xfffafa)
  paving.color.multiplyScalar(1.46)
  for (const s of [-1, 1]) {
    f.box(paving, 0, 0.009, s * 15.5, 4.28, 0.102, 9.02, 4.41)
    for (const side of [-1, 1]) {
      f.box(stone, side * 2.145, 0.022, s * 15.5, 0.108, 0.077, 9, 3.2)
      for (let j = 0; j < 37; j++)
        grass.push([side * (2.31 + rand() * 0.28), s * (11.52 + 4.82 * rand()), 0.05 + rand() ** 2 * 0.138])
    }
    // The overhead image suggests a narrow open slot between two pale
    // walkways. Exact rail arrangement and slot dimensions remain inferred.
    f.add(bridgeSection(1.225 * s, -0.164, 1.73, 0.424, 0.047, 3.42), lime)
    f.add(bridgeSection(1.225 * s, 0.035, 1.752, 0.07, 0.013, 4.28), paving)
    f.add(bridgeSection(2.023 * s, 0.084, 0.12, 0.135, 0.018, 2.8), lime)
    f.add(bridgeSection(2.023 * s, 1.013, 0.065, 0.067, 0.016, 3), rail)
    f.add(bridgeSection(2.023 * s, 0.55, 0.027, 0.025, 0.008, 3), rail)
    for (let i = 0; i <= 12; i++) {
      const z = (22 * i) / 12 - 11
      f.post(rail, 2.023 * s, rise(z) + 0.572, z, 0.026, 0.9, 0.025, 7)
      f.post(rail, 2.023 * s, rise(z) + 0.15, z, 0.057, 0.076, 0.046, 7)
    }
  }
  f.box(dark, 0, 0.011, 0, 0.717, 0.015, 22)
  const plants = [
    [-17.8, -18.3, 10.5, 1],
    [-28, -16.3, 13, 1],
    [9.1, -17.46, 7.1, 1],
    [16.3, -17.5, 12.5, 1],
    [27.8, -12.9, 13.5, 1],
    [33.6, 7.2, 12, 1],
    [-34, 27.8, 10, 1],
    [-18, 28.6, 11.7, 1],
    [22, 29, 14.1, 1],
  ]
  const group = f.finish()
  group.add(grove(372, plants, bushes), surfaceLevel, plantingMargin(grass))
  for (const s of [-1, 1]) group.add(shade(0, s * 10.82, 6.19, 1.94, 0.39, 0.078))
  return pond.place(group)
}

// Longitudinal masonry vault. Slightly oversized extrados tiles cover each seam.
function vault(f: Forms, spring: number, radius: number, depth: number, skin: T.Material, n = 40) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * PI) / n
    f.box(
      skin,
      radius * sin(a - PI / 2),
      spring + radius * sin(a),
      0,
      (PI * radius) / n + 0.03,
      0.27,
      depth,
      3.8,
    ).rotation.z = PI / 2 - a
  }
}
function buildGate() {
  const f = new Forms(),
    rand = random(742)
  f.box(pavers, 0, 0.018, 0, 8, 0.078, 8)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const h = 1.76 + 0.084 * (6 - i) ** 2
      const x = s * (5.52 + 1.89 * i)
      f.box(stonePool, x, h / 2, 0, 1.9, h, 1.25, 2.5)
      f.box(black, x, h + 0.069, 0, 1.96, 0.14, 1.41)
      f.box(brick, x, h + 0.24, 0, 1.88, 0.2, 1.32)
      f.box(dark, x, h + 0.38, 0, 1.92, 0.11, 1.42)
      // Thin stepped borders and recessed rubble infill, with the leaf face
      // of the wall offset from the arch jambs to preserve contact shadows.
      for (const edge of [-1, 1]) {
        f.box(stone, x + edge * 0.833, h * 0.5, 0.656, 0.187, h, 0.19, 2.6)
        f.box(dark, x + edge * 0.699, h * 0.5, 0.645, 0.063, h, 0.112)
      }
      f.box(stone, x, h - 0.174, 0.68, 1.779, 0.321, 0.208)
      f.box(dark, x, 0.31, 0.68, 1.84, 0.46, 0.278)
      f.box(stone, x, 0.61, 0.705, 1.86, 0.118, 0.242)
    }
    const x = s * 3.9
    f.box(dark, x, 1.57, 0, 1.52, 3.14, 2.03)
    for (const [h, w, t] of [
      [0.19, 1.93, 0.38],
      [0.5, 1.72, 0.2],
      [2.77, 1.77, 0.18],
      [2.99, 1.92, 0.22],
    ]) {
      f.box(stone, x, h, 0, w, t, 2.27)
    }
    f.box(black, s * 3.26, 1.66, 0, 0.17, 1.99, 2.08)
    f.box(stonePool, x, 1.694, 1.037, 0.92, 1.78, 0.11, 1.5)
    for (const edge of [-1, 1]) f.box(stone, x + edge * 0.566, 1.694, 1.05, 0.105, 2.04, 0.146)
    for (const y of [0.757, 2.628]) f.box(stone, x, y, 1.064, 1.194, 0.104, 0.16)
    for (let j = 0; j < 30; j++) {
      const a = ((j + 0.5) * PI) / 30,
        r = 3.51
      f.box(
        rand() > 0.56 ? brick : rust,
        r * cos(a),
        3 + r * sin(a),
        s * 1.035,
        0.377,
        0.75,
        0.26,
      ).rotation.z = a - PI / 2
      for (const r of [3.1, 3.96]) {
        f.box(dark, r * cos(a), 3 + r * sin(a), s * 1.03, 0.014 + (PI * r) / 30, 0.13, 0.31).rotation.z =
          a - PI / 2
      }
    }
  }
  vault(f, 3, 3.35, 2.02, brick)
  // Black hooded serpent suspended beneath the centre of the barrel.
  f.post(black, 0, 5.64, 0, 0.12, 1.24)
  f.ball(black, 0, 5.37, 0, 0.72, 0.68, 0.18)
  for (const s of [-1, 1]) {
    f.rope(
      black,
      [
        [0, 4.15, 0],
        [s * 0.3, 4.68, 0],
        [s * 0.68, 5.35, 0],
        [s * 0.43, 5.95, 0],
        [0, 6.09, 0],
      ],
      0.095,
    )
    f.ball(black, 0, 5.95, s * 0.19, 0.36, 0.18, 0.275)
    for (const i of [-1, 1]) {
      f.ball(gold, i * 0.225, 6, s * 0.39, 0.044)
      f.rope(
        bronze,
        [
          [i * 0.12, 4.61, s * 0.15],
          [i * 0.48, 5.14, s * 0.18],
          [i * 0.5, 5.61, s * 0.15],
          [i * 0.21, 5.82, s * 0.18],
        ],
        0.022,
      )
    }
    for (let i = 0; i < 7; i++) {
      const y = 4.48 + i * 0.18
      f.rod(dark, [-0.1 - i * 0.027, y, s * 0.165], [0.1 + i * 0.027, y, s * 0.165], 0.026)
    }
  }
  for (let i = 0; i < 8; i++) {
    const w = 0.162 + 0.046 * i
    f.ball(black, 0, 4.36 + i * 0.172, 0, w, 0.17, 0.167)
  }
  const group = f.finish()
  group.add(
    grove(
      758,
      [
        [10, -4, 14, 1],
        [-14, -6, 15, 1],
        [-18, -3, 12],
        [17, -4, 12],
      ],
      Array.from({ length: 50 }, (_, i) => [
        (i % 2 ? 1 : -1) * (5 + 10 * rand()),
        1.6 + rand() * 1.3,
        0.65 + 1.18 * rand(),
      ]),
    ),
  )
  const edge: number[][] = []
  for (let i = 0; i < 150; i++) {
    const s = i % 2 ? -1 : 1
    edge.push([s * (4.46 + rand() * 11.27), 1.6 + rand() * 1.91, 0.09 + rand() ** 2 * 0.51])
  }
  group.add(plantingMargin(edge), shade(0, 0, 11.5, 5.49, 0.62, 0.061))
  return gate.place(group)
}

function squarePillar(f: Forms, x: number, z: number, h: number, w: number) {
  f.box(stonePool, x, 0.29, z, 1.36 * w, 0.58, 1.36 * w)
  f.box(stone, x, h * 0.5, z, w, h, w)
  f.box(dark, x, h - 0.4, z, 1.15 * w, 0.26, 1.15 * w)
  f.box(stone, x, h - 0.15, z, 1.58 * w, 0.3, 1.58 * w)
}
// A shallow four-sided roof meets the raised vault. The aerial view
// supports the outline and colour family, not an exact cladding pattern.
function bathRoof(f: Forms) {
  const tileMat = surface('clay', 0xd9d2f6, 0.88)
  tileMat.color.multiplyScalar(0.93)
  const roof = new T.CylinderGeometry(1, 1, 2.25, 4, 1, false, PI / 4)
  const { position, uv } = roof.attributes
  for (let i = 0; i < position.count; i++) {
    const low = position.getY(i) < 0
    const x = position.getX(i) * Math.SQRT2 * (low ? 37.55 : 22)
    const z = position.getZ(i) * Math.SQRT2 * (low ? 37.55 : 1.6)
    position.setX(i, x)
    position.setZ(i, z)
    uv.setXY(i, x / 6.3, z / 6.3)
  }
  const panels = roof.toNonIndexed()
  panels.computeVertexNormals()
  f.add(panels, tileMat, 0, 6.655)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      f.rod(tileMat, [s * 37.56, 5.55, q * 37.56], [s * 22, 7.8, q * 1.6], 0.16, 0.16, 8)
    }
    for (let i = -36; i <= 36; i += 1.5) {
      const u = Math.min(1, (37.55 - abs(i)) / 15.55)
      f.rod(tileMat, [i, 5.55, 37.55 * s], [i, 5.55 + 2.25 * u, (37.55 - 35.95 * u) * s], 0.059, 0.059, 4)
      const v = Math.min(1, (37.55 - abs(i)) / 35.95)
      f.rod(tileMat, [37.55 * s, 5.55, i], [(37.55 - 15.55 * v) * s, 5.55 + 2.25 * v, i], 0.059, 0.059, 4)
    }
    // Narrow stone cornices shield the deep setback beyond the eaves.
    f.box(dark, 0, 5.41, s * 37.43, 75, 0.2, 0.18)
    f.box(dark, s * 37.43, 5.41, 0, 0.18, 0.2, 75)
    f.box(stonePool, 0, 5.26, s * 37.27, 74.65, 0.123, 0.28)
    f.box(stonePool, s * 37.27, 5.26, 0, 0.28, 0.123, 74.65)
  }
}

function bathVault(f: Forms) {
  // A continuous cylindrical skin avoids daylight showing between adjacent
  // tangent boards. The end trim is slightly proud of the arch face.
  const patina = surface('granite', 0xffdeb0, 0.48, 0.27)
  patina.color.multiplyScalar(2.77)
  patina.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vaultPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvaultPoint=position;',
      )
    shader.fragmentShader =
      'varying vec3 vaultPoint;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        float weather=texture2D(map,vaultPoint.zy*vec2(.29,.045)).r;
        float contact=smoothstep(6.3,9.1,vaultPoint.y);
        float sheet=smoothstep(.11,.19,.5-abs(fract(vaultPoint.z/2.84)-.5));
        diffuseColor.rgb*=mix(vec3(.53,.47,.42),vec3(1.),contact)*(.72+.89*weather+.08*sheet);
      `,
      )
  }
  const shell = tile(new T.CylinderGeometry(6.58, 6.58, 43.2, 64, 1, true, -PI / 2, PI), 3.8, 6.2)
  shell.rotateX(-PI / 2)
  f.add(shell, patina, 0, 6.5, 0)
  for (const s of [-1, 1]) f.box(stonePool, 6.515 * s, 6.91, 0, 0.31, 0.69, 43.22, 5)
  for (let i = -7; i <= 7; i++) {
    f.add(new T.TorusGeometry(6.58, 0.064, 5, 32, PI), bronze, 0, 6.5, 2.84 * i)
  }
  for (const s of [-1, 1]) {
    f.add(new T.TorusGeometry(6.72, 0.132, 6, 32, PI), bronze, 0, 6.5, s * 21.25)
    f.add(new T.TorusGeometry(6.14, 0.119, 6, 32, PI), stonePool, 0, 6.5, s * 21.87)
  }
}

function buildBath() {
  // Exterior only. The interior floor and stair below the campus datum are omitted.
  const f = new Forms()
  f.box(stonePool, 0, 0.18, 0, 73, 0.36, 73, 4)
  // The closest northern shoreline is at local Z 44.98 m. Stop the
  // inferred paving short so it clears the bank and bordering shrubs.
  f.box(pavers, 0, 0.003, 39.5, 70, 0.048, 7, 4)
  for (let j = 0; j < 3; j++)
    f.box(stone, 0, 0.06 * (j + 1), 37.35 - 0.34 * j, 29, 0.12 * (j + 1), 0.36, 3.2)
  for (const s of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      squarePillar(f, i * 5.85, s * 35.1, 5.5, 0.81)
      if (abs(i) < 6) squarePillar(f, 35.1 * s, i * 5.85, 5.5, 0.81)
    }
    f.box(stone, 0, 5.435, 35.1 * s, 71.4, 0.24, 1.14)
    f.box(stone, s * 35.1, 5.435, 0, 1.14, 0.24, 71.4)
    f.box(deep, 0, 2.53, s * 30.7, 61.8, 5.06, 0.64, 3.6)
    f.box(deep, s * 30.7, 2.53, 0, 0.64, 5.06, 61.8, 3.6)
    f.box(black, 0, 5.1, s * 30, 61.8, 1.65, 0.96)
    f.box(black, s * 30, 5.1, 0, 0.96, 1.65, 60)
    for (let i = -36; i <= 36; i += 2) f.box(dark, i, 5.38, s * 35.84, 0.16, 0.16, 3.18)
    f.box(stone, 0, 1.07, s * 31.06, 61.76, 0.28, 0.22, 3)
    f.box(stone, 0, 4.81, s * 31.06, 61.76, 0.21, 0.22, 3)
    for (let i = -5; i <= 5; i++) {
      f.box(stonePool, i * 5.85, 2.85, s * 31.11, 0.52, 4.31, 0.34, 3)
      f.box(stone, i * 5.85, 0.67, s * 35.1, 1.07, 0.19, 1.07)
      f.box(stone, i * 5.85, 4.81, s * 35.1, 0.95, 0.24, 0.95)
    }
  }
  bathRoof(f)
  // Long axis of vault is north–south. Orient the vault's local Z along local X.
  const barrel = new Forms()
  bathVault(barrel)
  for (const s of [-1, 1]) {
    barrel.box(brick, s * 6.6, 4.64, 0, 1, 4.28, 44.4)
    for (let i = 0; i < 28; i++) {
      const a = ((i + 0.5) * PI) / 28
      barrel.box(brick, 6.48 * cos(a), 6.5 + 6.48 * sin(a), s * 21.6, 0.77, 0.87, 0.68).rotation.z =
        a - PI / 2
    }
  }
  // A suggestion of the bronze sun under the raised vault, partly occluded by eaves.
  barrel.rod(bronze, [0, 10.3, 0], [0, 13, 0], 0.145)
  barrel.post(bronze, 0, 7.68, 0, 2.53, 0.26, 2.53, 40).rotation.x = PI / 2
  for (let i = 0; i < 32; i++) {
    const a = (i * 2 * PI) / 32
    barrel.rod(
      bronze,
      [2.46 * cos(a), 7.68 + 2.46 * sin(a), 0],
      [3.04 * cos(a), 7.68 + 3.04 * sin(a), 0],
      0.16,
      0.014,
      4,
    )
  }
  const g = f.finish(),
    bg = barrel.finish()
  bg.rotation.y = PI / 2
  bg.position.z = 5
  g.add(bg)
  return bath.place(g)
}

function buildSpanda() {
  const f = new Forms()
  const plaster = surface('granite', 0xe5a55e)
  plaster.color.multiplyScalar(2.15)
  const frames = surface('bark', 0x8e5f43),
    panes = surface('', 0x526464, 0.27, 0.22)
  f.box(plaster, 0, 0.58, 0, 66, 1.16, 56, 6)
  f.box(dark, 0, 0.12, 0, 66.2, 0.24, 56.2, 5)
  f.box(white, 0, 1.25, 0, 66.2, 0.18, 56.2, 6)
  f.box(deep, 0, 4.65, 0, 58, 6.7, 47, 6)
  // The entrance faces the lawn. Keep glazing opaque in this exterior study.
  f.box(panes, 0, 3.61, 23.57, 57.8, 4.41, 0.12)
  for (let j = -16; j <= 16; j++) {
    const x = j * 1.76
    f.box(frames, x, 3.6, 23.71, j % 3 ? 0.094 : 0.18, 4.65, 0.16)
    if (j % 3 === 0) f.box(frames, x, 6.72, 23.64, 0.18, 1.88, 0.2)
  }
  for (const y of [1.57, 2.54, 4.99, 5.81]) f.box(frames, 0, y, 23.72, 58, 0.158, 0.21, 3)
  f.box(white, 0, 6.45, 23.55, 58, 0.98, 0.08)
  for (const s of [-1, 1]) {
    f.box(dark, 0, 7.92, s * 27, 66, 0.42, 1.64, 4)
    f.box(dark, 0, 8.04, s * 29.23, 69, 0.19, 0.18)
    f.box(dark, 34.38 * s, 8.04, 0, 0.18, 0.19, 58.46)
    // Rib lines follow the fall of the four shallow roof planes.
    for (let i = -24; i <= 24; i++) {
      const x = i * 1.35,
        k = Math.min(1, (34.5 - abs(x)) / 23.5)
      f.rod(metal, [x, 8.055, s * 29.3], [x, 8.055 + 3.65 * k, s * (29.3 - 24.9 * k)], 0.069, 0.069, 4)
      if (abs(x) < 28) {
        const t = Math.min(1, (29.3 - abs(x)) / 24.9)
        f.rod(metal, [s * 34.5, 8.055, x], [s * (34.5 - 23.5 * t), 8.055 + 3.65 * t, x], 0.069, 0.069, 4)
      }
    }
    for (const q of [-1, 1])
      f.rod(metal, [34.5 * s, 8.1, 29.3 * q], [11 * s, 11.74, 4.4 * q], 0.17, 0.17, 6)
    f.box(dark, s * 32, 7.92, 0, 1.64, 0.42, 54, 4)
    for (let i = -6; i <= 6; i++) {
      squarePillar(f, i * 5.32, s * 27, 7.78, 0.91)
      if (abs(i) < 6) squarePillar(f, s * 32, i * 4.5, 7.78, 0.91)
    }
  }
  const hip = tile(new T.CylinderGeometry(1, 1, 3.65, 4, 1, false, PI / 4), 14, 4)
  const attr = hip.getAttribute('position')
  for (let i = 0; i < attr.count; i++) {
    const base = attr.getY(i) < 0
    attr.setX(i, attr.getX(i) * Math.SQRT2 * (base ? 34.5 : 11))
    attr.setZ(i, attr.getZ(i) * Math.SQRT2 * (base ? 29.3 : 4.4))
  }
  const planes = hip.toNonIndexed()
  planes.computeVertexNormals()
  f.add(planes, metal, 0, 9.86, 0)
  f.box(deep, 0, 12.04, 0, 22, 0.84, 8.4, 4)
  f.box(metal, 0, 12.54, 0, 24, 0.29, 9.3, 4)
  for (let i = -8; i <= 8; i++)
    for (const sign of [-1, 1]) f.box(stone, i * 1.32, 12.05, 4.22 * sign, 0.1, 0.8, 0.18)
  for (let i = 0; i < 6; i++) f.box(stone, 0, 0.1 * (i + 1), 30.4 - 0.42 * i, 16, 0.2 * (i + 1), 0.44, 3)
  return spanda.place(f.finish())
}

// Undated planting and paving form a separate present-day layer. The apron
// joins the interpreted end of the public path to the modeled steps.
function spandaGarden() {
  const f = new Forms(),
    rand = random(3415)
  const lawn = surface('meadow', 0x96a789)
  const grass = tile(new T.PlaneGeometry(67, 33.6, 32, 18), 6.3, 3.5).rotateX(-PI / 2)
  const coords = grass.getAttribute('position')
  const tint = new Float32Array(coords.count * 3)
  lawn.vertexColors = true
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i),
      z = coords.getZ(i)
    const edgeShade = 0.42 * Math.exp(-(((33.5 - abs(x)) / 5) ** 2))
    const borderShade = 0.65 * Math.exp(-(((z + 16) / 2.7) ** 2))
    const v =
      (0.79 + 0.053 * sin(x * 0.54 + z * 0.41) + 0.065 * cos(x * 0.29 - z * 0.44)) *
      (1 - edgeShade) *
      (1 - borderShade)
    tint.set([v * 1.14, v, v * 0.97], 3 * i)
  }
  grass.setAttribute('color', new T.BufferAttribute(tint, 3))
  f.add(grass, lawn, 0, 0.007, 44.8)
  f.box(pavers, 0.18, -0.01, 46.05, 4.24, 0.066, 31.4, 3.8)
  f.box(pavers, 0, -0.012, 31.5, 18, 0.058, 2.4, 3.8)
  for (const s of [-1, 1]) {
    f.box(stone, s * 2.17 + 0.18, 0.007, 46.72, 0.13, 0.056, 30.03, 2.6)
    f.box(stone, s * 33.53, 0.038, 44.6, 0.23, 0.152, 33.3)
    f.box(stone, 17.9 * s, 0.036, 61.25, 30.91, 0.15, 0.24)
  }
  // Soft garden edges and canopy context. Shared crossed cards limit the cost
  // of vegetation beyond the hall. No placement is a mapped tree position.
  const leaves = new T.MeshLambertMaterial({ map: texture('leaves'), alphaTest: 0.39, side: T.DoubleSide })
  const canopy = new T.InstancedMesh(new T.PlaneGeometry(1, 1), leaves, 2000)
  const contact = shade(0, 0, 1, 1, 0.6)
  const feet = new T.InstancedMesh(contact.geometry.rotateX(-PI / 2), contact.material, 36)
  let trees = 0
  const matrix = new T.Matrix4(),
    rot = new T.Quaternion(),
    sc = new T.Vector3(),
    pos = new T.Vector3()
  const green = new T.Color(),
    angle = new T.Euler()
  let index = 0
  function card(x: number, y: number, z: number, w: number, h: number, shade: number) {
    rot.setFromEuler(angle.set(rand() * 0.64 - 0.32, rand() * PI, rand() * 0.59 - 0.29, 'YXZ'))
    matrix.compose(pos.set(x, y, z), rot, sc.set(w, h, 1))
    canopy.setMatrixAt(index, matrix)
    canopy.setColorAt(index++, green.setHex(0x9aac78).multiplyScalar(shade))
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const z = -34 + 5.3 * i + (rand() - 0.5) * 5,
        x = s * (37 + rand() * 7.2)
      if (s < 0 && z > 45) continue // leave the Bhiksha path clear
      const h = 7 + rand() * 10,
        y = h * 0.59
      f.post(deep, x, y * 0.5, z, 0.32, y, 0.18, 5)
      feet.setMatrixAt(trees++, matrix.makeScale(h * 0.94, 1, h * 0.91).setPosition(x, 0.018, z))
      for (let j = 0; j < 15; j++) {
        const a = j * 2.4,
          t = j / 14,
          r = (1 - t) * 0.3 * h
        card(
          x + sin(a) * r,
          y + h * t * 0.28,
          z + cos(a) * r,
          h * (0.34 + 0.31 * rand()),
          h * 0.56,
          0.52 + t * 0.58,
        )
      }
    }
    for (let i = 0; i < 95; i++) {
      const x = s * (8.78 + rand() * 24),
        z = 28.76 + rand() * 1.92
      const w = 1.15 + rand() * 1.3
      card(x, w * 0.32, z, w, w * 0.8, 0.54 + rand() * 0.61)
      card(x, w * 0.28, z, w, w * 0.7, 0.4 + rand() * 0.77)
      card(x, 1, 59.9 + rand(), w, w, 0.58 + rand() * 0.49)
    }
  }
  feet.count = trees
  canopy.count = index
  canopy.receiveShadow = true
  const group = f.finish()
  const foliage = new T.LOD().addLevel(canopy, 0).addLevel(new T.Group(), 200)
  group.add(foliage, feet)
  spanda.place(group)
  group.name = '' // click-through ground, independent of the dated hall volume
  return group
}

function buildAlayam() {
  const f = new Forms()
  f.box(sienna, 0, 0.28, 0, 86, 0.56, 86, 6)
  f.box(deep, 0, 4.75, -4, 81, 8.72, 73, 6)
  f.box(black, 0, 11.54, -4, 31, 5.22, 72, 6)
  f.box(black, 0, 10, -4, 63, 3.3, 72, 6)
  const h = (x: number) => 10.3 + 4.4 * (1 - (x / 45) ** 2)
  for (let i = -7; i <= 7; i++) {
    const x = i * 5.76
    squarePillar(f, x, 41, h(x), 1.02)
    f.box(dark, x, h(x) - 0.95, 41.6, 1.68, 0.55, 1.9)
    f.box(pale, x, h(x) - 1.65, 41.59, 1.25, 0.91, 0.92)
  }
  for (let i = -7; i < 7; i++) {
    const a = i * 6.3,
      b = (i + 1) * 6.3,
      x = (a + b) / 2
    const ha = h(a),
      hb = h(b),
      t = Math.atan2(hb - ha, b - a)
    f.box(pale, x, (ha + hb) / 2, 0, Math.hypot(ha - hb, b - a) + 0.09, 0.53, 88, 6).rotation.z = t
    f.box(rust, x, (ha + hb) / 2 - 0.4, 43.82, 6.54, 0.69, 0.46, 4).rotation.z = t
    f.box(rust, a, ha + 0.28, 0, 0.18, 0.27, 88, 5)
    f.box(dark, x, (ha + hb) / 2 - 0.4, 0, 6.45, 0.45, 87, 6).rotation.z = t
    for (const s of [-1, 1]) f.box(white, s * 42, 4.65, x, 1.34, 9.24, 6.37, 6)
  }
  return alayam.place(f.finish())
}

function buildChandra() {
  // Above-grade entrance only. The stair opening is a deep recess in the facade.
  const f = new Forms()
  f.box(pavers, 0, 0.005, 3, 23, 0.095, 29, 3)
  f.box(stonePool, 0, 0.36, -4, 20, 0.72, 16)
  f.box(rust, 0, 1.62, -4, 16, 2.52, 13.8)
  for (let i = 0; i < 5; i++) {
    const w = 16 - 1.24 * i
    f.box(brick, 0, 3.06 + 0.315 * i, -4, w, 0.328, 13.8)
    f.box(stonePool, 0, 2.935 + 0.315 * i, -4, w + 0.18, 0.107, 13.94)
    for (let j = 0; j < 2; j++)
      f.box(stone, (j ? 1 : -1) * (w / 2 - 0.23), 3.08 + 0.315 * i, 2.94, 0.24, 0.19, 0.18)
  }
  f.box(deep, 0, 1.66, 3.03, 7.24, 3.28, 0.24)
  f.box(black, 0, 1.57, 3.18, 6.7, 3.02, 0.11)
  for (const s of [-1, 1]) {
    f.box(brick, s * 3.72, 1.68, 3.26, 0.62, 3.36, 1.21)
    for (let k = 0; k < 3; k++) squarePillar(f, s * 5.27, 4.68 + k * 4.3, 3.97, 0.53)
    f.box(dark, s * 5.27, 4.08, 8.46, 0.37, 0.39, 11.1)
    // Two low stone turtles flank the entry.
    const x = s * 5.2
    f.ball(stonePool, x, 0.44, 14.86, 0.76, 0.35, 0.99)
    f.ball(dark, x, 0.37, 15.84, 0.23, 0.19, 0.34)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        f.ball(stonePool, x + i * 0.59, 0.19, 14.86 + j * 0.58, 0.23, 0.18, 0.3)
      }
  }
  for (let i = 0; i < 18; i++) {
    f.box(deep, (i - 8.5) * 0.66, 4.28, 8.57, 0.085, 0.15, 11.5)
    f.box(dark, 0, 4.16, 3.22 + i * 0.65, 11.6, 0.14, 0.085)
  }
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) * PI) / 24
    f.box(i % 2 ? brick : rust, 3.68 * cos(a), 2.44 + 1.72 * sin(a), 3.64, 0.5, 0.49, 0.46).rotation.z =
      a - PI / 2
  }
  return chandra.place(f.finish())
}

function buildSadhana() {
  const f = new Forms()
  f.box(stonePool, 0, 0.23, 0, 64, 0.46, 16, 3)
  f.box(white, 0, 3.62, -1.8, 63.9, 6.49, 12.42, 4)
  f.box(stone, 0, 3.5, 0, 64, 0.25, 16.2)
  f.box(white, 0, 5.31, 5.42, 63.9, 3.39, 4.19, 4)
  f.box(dark, 0, 7.12, 0, 64.3, 0.27, 16.38, 4)
  for (let i = 0; i < 20; i++) {
    const x = -30.23 + 3.18 * i
    squarePillar(f, x, 7.53, 3.43, 0.44)
    f.box(deep, x, 5.37, 7.54, 1.74, 1.93, 0.15)
    f.box(stone, x, 5.37, 7.68, 0.1, 1.93, 0.12)
    f.box(dark, x, 1.74, 4.48, 1.54, 2.51, 0.14)
  }
  for (let k = 0; k < 10; k++) {
    const x = -28.8 + k * 6.4
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) * PI) / 16
      f.box(
        i % 4 === 0 ? stone : white,
        x + 3.18 * cos(a),
        7.23 + 1.84 * sin(a),
        0,
        0.64,
        0.16,
        15.98,
        4,
      ).rotation.z = Math.atan2(-1.84 * cos(a), 3.18 * sin(a))
    }
    f.ball(deep, x, 7.2, 0, 3.16, 1.79, 7.94, 16)
  }
  return sadhana.place(f.finish())
}

function buildBhiksha() {
  const f = new Forms()
  f.box(stone, 0, 0.36, 0, 62, 0.72, 52, 5)
  f.box(white, 0, 3.94, 0, 61.84, 6.97, 51.9, 5)
  f.box(pale, 0, 7.59, 0, 62.8, 0.6, 52.9, 4)
  f.box(deep, 0, 2.45, 26.03, 14.5, 3.71, 0.18)
  f.box(stone, 0, 0.38, 33, 18, 0.76, 14, 4)
  f.box(white, 0, 5.61, 33, 18.86, 0.47, 14.53, 4)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) squarePillar(f, s * 8.15, 27.28 + i * 3.95, 5.39, 0.57)
    for (let i = 0; i < 11; i++) {
      f.box(dark, s * 30.96, 3.84, i * 4.48 - 22.4, 0.26, 3.75, 2.65)
      f.box(stone, s * 31.12, 3.84, i * 4.48 - 22.4, 0.14, 0.1, 2.67)
    }
  }
  for (let i = 0; i < 4; i++)
    f.box(stone, 0, 0.095 * (i + 1), 41.48 - i * 0.41, 14, 0.19 * (i + 1), 0.42, 4)
  return bhiksha.place(f.finish())
}

export function campus(): T.Group {
  const context = new T.Group()
  context.add(
    nandiCourt(),
    buildPond(),
    buildGate(),
    buildBath(),
    buildSpanda(),
    spandaGarden(),
    buildAlayam(),
    buildChandra(),
    buildSadhana(),
    buildBhiksha(),
  )
  return context
}
