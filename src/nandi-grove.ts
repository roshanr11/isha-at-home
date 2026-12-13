/**
 * Local landward interpretation of the palm stand in prem-nandi. Distances,
 * species, heights, density and dates of individual plants remain estimates.
 * The gap between the rows preserves the two surveyed water outlines.
 */
import * as T from 'three'
import { grove } from './grove'
import { Forms, random, texture, surface, shade, V, PI } from './forms'

const foreground = [
  [5.8, -16.8, 2.88, 0],
  [8.2, -15.7, 2.29, 0],
  [12.4, -15.1, 2.67, 0],
  [17.13, -11.91, 2.71, 0],
  [20.61, -8.85, 2.51, 0],
  [7.73, -17.8, 3.14, 0],
  [14.74, -12.3, 3.54, 0],
  [18.99, -9.54, 3.15, 0],
  [22.69, -8.57, 3.69, 0],
  [18.61, -13.72, 7.53, 1],
  [20.98, -12.06, 9.07, 1],
  [23.68, -11.69, 8.46, 1],
  [25.67, -13.87, 9.91, 1],
]
function rowLocations() {
  const rnd = random(8212),
    stems: number[][] = []
  function put(x: number, z: number, h: number) {
    stems.push([x + (rnd() - 0.5) * 0.65, z + (rnd() - 0.5) * 0.65, h + 4.34 * (rnd() - 0.5)])
  }
  // One narrow strip east of the water and two oblique groups toward
  // the south. No palms are placed along the length of the bridge.
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < 7; k++) {
      const x = 23.46 + 2.52 * k + row * 0.86
      put(x, -68.23 - 2.19 * row, 11.04 + 0.246 * (x - 23.46))
    }
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 6; k++) {
      const x = 42.37 + 2.52 * k + row * 0.55
      put(x, -91.64 - 2.45 * row, 20.48 + 0.14 * (x - 42))
    }
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 16; k++) {
      const z = -69.26 + 2.53 * k + row * 0.57
      put(49.6 + row * 2.85, z, 19.66 - 0.083 * (z + 69) + 0.43 * row)
    }
  // The rear cross-row sits well beyond the Sarpa approach. Short
  // staggered edges reduce overlap along the photographed diagonal.
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 6; k++) {
      const x = 58.59 + 2.67 * k + row * 0.36
      put(x, -94.91 - 2.41 * row, 23.83 + 0.111 * (x - 62))
    }
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < 11; k++) {
      const z = -74.41 + 3.05 * k + row * 0.45
      put(61.87 + row * 3.36, z, 18.37 - 0.039 * (z + 69) + 0.43 * row)
    }
  // The photograph also shows more widely separated, thicker trunks
  // in front of the distant rows, behind the young forecourt trees.
  for (let k = 0; k < 9; k++) {
    const x = 5.6 + 1.43 * k
    stems.push([x + rnd() * 0.4, -18.64 - 0.91 * rnd(), 6.1 + 0.106 * x + 0.94 * (rnd() - 0.5)])
  }
  return stems
}
// Additional crowns belong to the same local sightline, beyond both
// the southern pond and the high stems. Width, species and depth are
// particularly weak estimates where no base is visible.
function thicketLocations() {
  const rand = random(7123),
    rows: number[][] = []
  function put(x: number, z: number, h: number) {
    rows.push([x + 1.64 * (rand() - 0.5), z + 1.88 * (rand() - 0.5), h * (0.77 + 0.36 * rand())])
  }
  for (let row = 0; row < 5; row++) {
    for (let k = 0; k < 13; k++) {
      const x = 43.65 + 4.32 * k + row * 0.273
      const z = -113.43 - row * 4.34
      put(x, z, (row < 2 ? 9.5 : 15.86) + 0.147 * (x - 43))
    }
    for (let k = 0; k < 10; k++) {
      const z = -78.61 + 4.15 * k + row * 0.77
      put(71.38 + row * 4.91, z, (row < 2 ? 9.08 : 17.46) + 0.026 * (z + 72))
    }
  }
  return rows
}
const thicket = thicketLocations()
const stems = rowLocations()
export const nandiPlants = [...foreground, ...stems, ...thicket]
const awningX = [17.2, 20.14, 23.08, 26.02, 28.96]
export const awningSupports = awningX.flatMap((x) => [
  [x, -17.68],
  [x, -15.16],
])
export function groveBlocked(x: number, z: number) {
  if (x < 4 || x > 100 || z > -7 || z < -135) return false
  if (awningSupports.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.305 ** 2)) return true
  return nandiPlants.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.448 ** 2)
}

export function nandiGrove() {
  const g = grove(
    47378,
    foreground.filter((q) => q[3]),
    [
      [5.4, -15.88, 0.91],
      [6.84, -16.31, 0.49],
      [7.04, -15.64, 0.73],
      [8.81, -16.24, 0.74],
      [14.54, -16.32, 1.32],
      [16.46, -14.08, 0.82],
      [17.57, -14.41, 0.74],
      [19.51, -11.25, 0.95],
      [22.18, -10.77, 0.87],
    ],
  )
  g.add(thicketCrowns(), awning(), youngTrees())
  g.name = 'nandi-grove'

  g.visible = false
  const rnd = random(28844),
    n = stems.length,
    frondCount = 18
  const bark = new T.MeshLambertMaterial({ map: texture('bark') })
  bark.customProgramCacheKey = () => 'nandi-slender-palm'
  bark.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float v=vMapUv.y;
      float scar=abs(fract(v*6.43+.079*sin(v*4.23+vMapUv.x*7.))-.5);
      float grey=dot(diffuseColor.rgb,vec3(.43,.4,.17));
      vec3 patina=vec3(.97,1.,.925)*(.094+.89*grey);
      patina=mix(patina,vec3(.113,.184,.052),smoothstep(14.72,16.2,v));
      float closeUp=1.-smoothstep(.09,.61,fwidth(v));
      diffuseColor.rgb=patina*(1.-.31*closeUp*(1.-smoothstep(.032,.153,scar)));
    `,
    )
  }
  const wood = new T.CylinderGeometry(0.72, 1, 1, 7, 4, true)
  const uv = wood.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 16.85)
  const trunks = new T.InstancedMesh(wood, bark, n)
  const foot = shade(0, 0, 1, 1, 0.538, 0.014)
  const roots = new T.InstancedMesh(foot.geometry, foot.material, n)
  const leaf = new T.PlaneGeometry(1, 1, 1, 5)
  const xyz = leaf.attributes.position
  for (let i = 0; i < xyz.count; i++) {
    const t = xyz.getY(i) + 0.5
    xyz.setZ(i, -0.951 * t * (1 - t))
    xyz.setX(i, xyz.getX(i) + t * t * 0.16)
  }
  leaf.computeVertexNormals()
  const green = new T.MeshLambertMaterial({
    color: 0xfbfff8,
    map: texture('coconut'),
    alphaTest: 0.257,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  green.customProgramCacheKey = () => 'nandi-palm-blades'
  green.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      vec3 skyward=viewMatrix[1].xyz;
      normal=normalize(normal*sign(dot(normal,skyward))+.46*skyward);
    `,
    )
  }
  const crowns = new T.InstancedMesh(leaf, green, n * frondCount)
  const mat = new T.Matrix4(),
    quat = new T.Quaternion(),
    axis = new V(0, 1, 0)
  const p = new V(),
    scale = new V(),
    a = new V(),
    q = new V()
  for (let i = 0; i < n; i++) {
    const [x, z, h] = stems[i],
      r = (h < 10 ? 0.071 : 0.098) + 0.085 * rnd() ** 1.57
    a.set(1.64 * (rnd() - 0.5), h, 1.87 * (rnd() - 0.5))
    const len = a.length()
    const tip = q.set(x, -0.084, z).add(a)
    p.set(x, -0.084, z).addScaledVector(a, 0.5)
    trunks.setMatrixAt(
      i,
      mat.compose(p, quat.setFromUnitVectors(axis, a.normalize()), scale.set(r, len, r)),
    )
    roots.setMatrixAt(
      i,
      mat
        .makeRotationX(-PI / 2)
        .scale(scale.set(13 * r, 11 * r, 1))
        .setPosition(x, 0.014, z),
    )
    const shade = 0.51 + 1.36 * rnd()
    trunks.setColorAt(i, new T.Color(shade, shade, shade * 0.97))
    const phase = rnd() * 2 * PI
    for (let k = 0; k < frondCount; k++) {
      const angle = phase + k * 2.39996 + 0.3 * rnd()
      const pitch = 2.659 - 0.129 * k + 0.13 * (rnd() - 0.5)
      const l = (2.78 + rnd() * 1.51) * (k > 15 ? 0.78 : 1) * (h < 10 ? 0.549 : 1)
      quat.setFromEuler(new T.Euler(pitch, angle, 0, 'YXZ'))
      p.copy(axis)
        .applyQuaternion(quat)
        .multiplyScalar(0.5 * l)
        .add(tip)
      const id = i * frondCount + k
      crowns.setMatrixAt(id, mat.compose(p, quat, scale.set(0.39 * l, l, l)))
      const base = k < 2 ? 0xc89a69 : k > 15 ? 0xc6d4a3 : 0xa1bfbd
      crowns.setColorAt(id, new T.Color(base).multiplyScalar(0.47 + 0.41 * rnd() + 0.029 * k))
    }
  }
  trunks.receiveShadow = trunks.castShadow = true
  g.add(trunks, crowns, roots)
  return g
}

// Angularly staggered side foliage and an overhead crown keep the groups
// legible in flight. The atlas is the project's generated woodland image.
function thicketCrowns() {
  const g = new T.Group(),
    rand = random(39954),
    shape = new T.PlaneGeometry(1, 1)
  const cells: number[] = []
  const material = new T.MeshLambertMaterial({
    map: texture('woodland'),
    alphaTest: 0.27,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  material.customProgramCacheKey = () => 'nandi-thicket'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 originUV;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
   #include <uv_vertex>
   vMapUv=originUV+(uv*.96+.02)*vec2(.25,.33333333);
  `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
   #include <normal_fragment_begin>
   vec3 up=viewMatrix[1].xyz;
   normal=normalize(normal*sign(dot(normal,up))+.83*up);
  `,
    )
  }
  const trees = new T.InstancedMesh(shape, material, thicket.length * 5)
  const mat = new T.Matrix4(),
    quat = new T.Quaternion(),
    p = new V(),
    scale = new V()
  const foot = shade(0, 0, 1, 1, 0.59)
  const soil = new T.InstancedMesh(foot.geometry, foot.material, thicket.length)
  for (let i = 0; i < thicket.length; i++) {
    const [x, z, h] = thicket[i],
      angle = rand() * PI
    const w = Math.min(16.5, h * (0.74 + rand() * 0.47))
    for (let j = 0; j < 5; j++) {
      const cap = j >= 2,
        slot = cap ? 8 + Math.floor(3 * rand()) : Math.floor(7 * rand())
      cells.push((slot % 4) * 0.25, (2 - Math.floor(slot / 4)) / 3)
      p.set(x, h * (cap ? 0.655 : 0.5) - 0.042, z)
      quat.setFromEuler(
        new T.Euler(
          cap ? PI / 2 + 0.14 * rand() : 0,
          angle + (j * PI) / 2,
          cap ? 0 : 0.028 * (rand() - 0.5),
          'YXZ',
        ),
      )
      if (j > 2) {
        p.set(x, h * 0.089, z)
        quat.setFromEuler(new T.Euler(0.134, angle + ((j - 3) * PI) / 2, 0.073, 'YXZ'))
        scale.set(Math.min(10.31, w * 0.92), h * 0.33, 1)
      } else scale.set(w, cap ? w : h, 1)
      trees.setMatrixAt(i * 5 + j, mat.compose(p, quat, scale))
      trees.setColorAt(i * 5 + j, new T.Color(0xb4c8b7).multiplyScalar(0.36 + rand() * 0.419))
    }
    mat
      .makeRotationX(-PI / 2)
      .scale(scale.set(w * 1.34, w * 1.2, 1))
      .setPosition(x, 0.013, z)
    soil.setMatrixAt(i, mat)
  }
  shape.setAttribute('originUV', new T.InstancedBufferAttribute(new Float32Array(cells), 2))
  g.add(trees, soil)
  return g
}

// The short teal strip in the right third of prem-nandi. Only the visible
// reach, with no assumed destination or connection to the later main path.
function awning() {
  const f = new Forms()
  const grey = surface('granite', 0x848278, 0.67)
  const pale = surface('granite', 0xf4eee0, 0.86)
  pale.color.multiplyScalar(3.13)
  const shadeCloth = surface('', 0x449d92, 0.86)
  shadeCloth.side = T.DoubleSide
  const points: number[] = [],
    index: number[] = [],
    uv: number[] = []
  const spans = awningX.length - 1,
    sub = 14
  for (let i = 0; i <= spans * sub; i++) {
    const x = awningX[0] + (i / sub) * (awningX[1] - awningX[0])
    for (let k = 0; k <= 6; k++) {
      const u = k / 6,
        v = i / sub
      const y =
        2.862 -
        u * 0.823 -
        0.067 * Math.sin(PI * u) -
        0.067 * Math.abs(Math.sin(PI * v)) +
        0.017 * Math.sin(29 * v + 1.3 * u)
      points.push(x, y, -17.68 + 2.52 * u)
      uv.push(v, u)
      if (i && k) {
        const a = points.length / 3 - 1
        index.push(a - 8, a - 7, a - 1, a - 1, a - 7, a)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  f.add(geometry, shadeCloth)
  for (const x of awningX) {
    f.rod(grey, [x, 0, -17.68], [x, 2.831, -17.68], 0.033, 0.033, 7)
    f.rod(grey, [x, 0, -15.16], [x, 2.013, -15.16], 0.033, 0.033, 7)
    f.rod(grey, [x, 2.722, -17.68], [x, 1.893, -15.16], 0.032, 0.032, 7)
  }
  f.rod(grey, [17.16, 2.832, -17.68], [28.99, 2.832, -17.68], 0.036, 0.036, 7)
  f.rod(grey, [17.16, 1.986, -15.16], [28.99, 1.986, -15.16], 0.036, 0.036, 7)
  f.box(pale, 22.49, -0.029, -15.09, 13.4, 0.079, 6.73, 1.8)
  const result = f.finish()
  result.name = 'Canopy and walk · observed reach'
  result.add(shade(23.08, -16.02, 16.8, 6.92, 0.64, 0.02))
  return result
}

// Young trees in the strip in front of the shade cloth. Most of their
// slender stems remain exposed, ending in a small cluster of drooping sprays.
function youngTrees() {
  const plants = foreground.filter((q) => !q[3])
  const f = new Forms(),
    rand = random(2313)
  const bark = surface('bark', 0xb9ae90)
  const stake = surface('bark', 0xffddb8)
  const leaves = new T.MeshLambertMaterial({
    map: texture('twig'),
    alphaTest: 0.18,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  const head = new T.PlaneGeometry(1, 1)
  const sprays = new T.InstancedMesh(head, leaves, plants.length * 32)
  const quat = new T.Quaternion(),
    p = new V(),
    scale = new V(),
    mat = new T.Matrix4()
  const foot = shade(0, 0, 1, 1, 0.6, 0.016)
  const soil = new T.InstancedMesh(foot.geometry, foot.material, plants.length)
  for (let i = 0; i < plants.length; i++) {
    const [x, z, h] = plants[i]
    const lean = 0.19 * (rand() - 0.5)
    if (x > 15) {
      for (const sign of [-1, 1])
        f.rod(
          stake,
          [x + 0.265 * sign, -0.02, z - 0.08],
          [x + 0.018 * sign, h * 0.445, z + 0.009],
          0.014,
          0.008,
          5,
        )
    }
    f.rod(bark, [x, -0.08, z], [x + lean * 0.37, h * 0.51, z], 0.041, 0.029, 7)
    f.rod(bark, [x + lean * 0.37, h * 0.51, z], [x + lean, h * 0.96, z + 0.06], 0.029, 0.013, 7)
    for (let j = 0; j < 32; j++) {
      const t = (j + 0.5) / 32,
        turn = j * 2.3996 + rand() * 0.31
      const r = (0.154 + 0.14 * rand()) * (1 - 0.69 * t)
      const side = x + lean + Math.sin(turn) * r
      const deep = z + 0.047 + Math.cos(turn) * r
      const high = h * (0.587 + 0.393 * t) + 0.134 * (rand() - 0.5)
      if (j % 4 === 0) {
        f.rod(bark, [x + lean * 0.66, high - 0.303, z + 0.034], [side, high + 0.119, deep], 0.014, 0.005, 5)
      }
      p.set(side, high, deep)
      quat.setFromEuler(new T.Euler(-0.183 - 0.51 * rand(), turn, 0.27 * (rand() - 0.5), 'YXZ'))
      scale.set(0.31 + 0.23 * rand(), 0.606 + 0.39 * rand(), 1)
      sprays.setMatrixAt(32 * i + j, mat.compose(p, quat, scale))
      sprays.setColorAt(32 * i + j, new T.Color(0xe3f9b7).multiplyScalar(1.08 + 1.359 * rand()))
    }
    soil.setMatrixAt(
      i,
      mat
        .makeRotationX(-PI / 2)
        .scale(scale.set(1.659, 1.407, 1))
        .setPosition(x, 0.017, z),
    )
  }
  const group = f.finish()
  sprays.castShadow = true
  group.add(soil, sprays)
  return group
}
