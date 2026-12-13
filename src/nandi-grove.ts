/**
 * Local landward interpretation of the palm stand in prem-nandi. Distances,
 * species, heights, density and dates of individual plants remain estimates.
 * The gap between the rows preserves the two surveyed water outlines.
 */
import * as T from 'three'
import { grove } from './grove'
import { random, texture, V, PI } from './forms'

const foreground = [
  [5.8, -16.8, 2.68, 0],
  [8.2, -15.7, 2.29, 0],
  [12.4, -15.1, 2.67, 0],
  [17.13, -11.91, 2.71, 0],
  [20.61, -8.85, 2.51, 0],
  [18.61, -14.16, 7.53, 1],
  [20.98, -12.06, 9.07, 1],
  [23.68, -11.69, 8.46, 1],
  [25.67, -13.87, 9.91, 1],
]
function rowLocations() {
  const rnd = random(8212),
    stems: number[][] = []
  function put(x: number, z: number, h: number) {
    stems.push([x + (rnd() - 0.5) * 0.65, z + (rnd() - 0.5) * 0.65, h + 2.97 * (rnd() - 0.5)])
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
  return stems
}
const stems = rowLocations()
export const nandiPlants = [...foreground, ...stems]
export function groveBlocked(x: number, z: number) {
  if (x < 4 || x > 76 || z > -7 || z < -104) return false
  return nandiPlants.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.448 ** 2)
}

export function nandiGrove() {
  const g = grove(47378, foreground, [
    [5.4, -15.88, 0.91],
    [6.84, -16.31, 0.49],
    [7.04, -15.64, 0.73],
    [8.81, -16.24, 0.74],
    [14.54, -16.32, 1.32],
    [16.46, -14.08, 0.82],
    [17.57, -14.41, 0.74],
    [19.51, -11.25, 0.95],
    [22.18, -10.77, 0.87],
  ])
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
      vec3 patina=vec3(.97,1.,.925)*(.058+.84*grey);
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
      r = 0.108 + 0.048 * rnd()
    a.set(0.76 * (rnd() - 0.5), h, 1.48 * (rnd() - 0.5))
    const len = a.length()
    const tip = q.set(x, -0.084, z).add(a)
    p.set(x, -0.084, z).addScaledVector(a, 0.5)
    trunks.setMatrixAt(
      i,
      mat.compose(p, quat.setFromUnitVectors(axis, a.normalize()), scale.set(r, len, r)),
    )
    const shade = 0.624 + 0.39 * rnd()
    trunks.setColorAt(i, new T.Color(shade, shade, shade * 0.97))
    const phase = rnd() * 2 * PI
    for (let k = 0; k < frondCount; k++) {
      const angle = phase + k * 2.39996 + 0.3 * rnd()
      const pitch = 2.659 - 0.129 * k + 0.13 * (rnd() - 0.5)
      const l = (2.86 + rnd() * 1.38) * (k > 15 ? 0.78 : 1)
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
  trunks.receiveShadow = true
  g.add(trunks, crowns)
  return g
}
