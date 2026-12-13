import { planting } from './planting'
import * as T from 'three'
import { random, PI, texture, surface, shade, V } from './forms'

// Thin-leaf response. Split the diffuse budget into reflected and transmitted
// light on opposed hemispheres. Shadows are already applied to IncidentLight.
// Glints use a small dielectric GGX lobe. No transmission from the distant atlas.
export function leafLight(shader: Parameters<T.Material['onBeforeCompile']>[0]) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <lights_lambert_pars_fragment>',
    `#include <lights_lambert_pars_fragment>
    #undef RE_Direct
    #define RE_Direct RE_Direct_Leaf
    void RE_Direct_Leaf(const in IncidentLight sun, const in vec3 positionVS, const in vec3 n,
      const in vec3 v, const in vec3 clearNormal, const in LambertMaterial mat,
      inout ReflectedLight result) {
      float nl=dot(n,sun.direction);
      float front=max(nl,0.), back=max(-nl,0.);
      // Card albedo describes the reflecting side. Estimate the total
      // unabsorbed fraction before dividing it between both hemispheres.
      vec3 scatter=min(vec3(.92),mat.diffuseColor*vec3(1.54,1.49,1.62));
      vec3 diff=scatter*(.65*front+vec3(.345,.32,.23)*back)*RECIPROCAL_PI;
      // Roughly .44 perceptual roughness. No surveyed leaf optics.
      vec3 halfDir=normalize(sun.direction+v);
      float nh=max(0.,dot(n,halfDir)), nv=max(.01,dot(n,v));
      float vh=clamp(dot(v,halfDir),0.,1.);
      float d=1.-.963*nh*nh;
      float g=.037/(d*d) / max(.11,4.*(.11+.89*front)*(.11+.89*nv));
      float fresnel=.031+.969*pow(1.-vh,5.);
      float sheen=.76*fresnel*g*front*RECIPROCAL_PI;
      result.directDiffuse+=sun.color*(diff+vec3(sheen));
    }`,
  )
}

const bark = surface('bark', 0xe8e6e1)
bark.vertexColors = true
// The shared mesh stores palm UVs above 30. Switch only those triangles
// to the separate ridged bark sample, retaining the old broadleaf trunks.
const scars = texture('palm-scar')
bark.customProgramCacheKey = () => 'palm-mixed'
bark.onBeforeCompile = (shader) => {
  shader.uniforms.palmBark = { value: scars }
  shader.fragmentShader =
    'uniform sampler2D palmBark;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
    if (vMapUv.y > 24.) {
      vec3 trunk=texture2D(palmBark,vec2(vMapUv.x,(vMapUv.y-30.)*1.39)).rgb;
      diffuseColor.rgb=trunk*diffuse*vec3(.92,.97,1.05);
    }`,
    )
}
function foliage(map: string, cutoff: number, distant = false) {
  const mat = new T.MeshLambertMaterial({
    map: texture(map),
    vertexColors: distant,
    alphaTest: cutoff,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  // High anisotropy on almost edge-on leaf clusters causes expensive
  // overdraw in software WebGL. Retain just two samples at leaf scale.
  mat.map!.anisotropy = 2
  mat.customProgramCacheKey = () => (distant ? 'forest' : 'garden')
  mat.onBeforeCompile = (shader) => {
    // In the last few mip levels a grazing plane can filter together several
    // atlas tiles and turn into a solid streak. Thin it out before that angle.
    if (distant) {
      const cover = 'varying vec3 stand;\n'
      shader.vertexShader =
        'attribute vec3 axis;\n' + cover +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec3 eye = normalize(cameraPosition-position);
           stand.x = abs(dot(axis,eye));
           // The atlas has two rows of elevations, then one viewed from above.
           stand.y = mix(fract(uv.y*3.),.85,axis.y);
           stand.z = sin(dot(position.xz,vec2(.074,.117))) * .23
                   + cos(dot(position.xz,vec2(-.052,.021))) * .34;
           // Bend the normals out towards the viewer, never the cards.
           vec3 facing = axis * sign(dot(axis,eye)) * (1.-axis.y);
           vNormal = normalMatrix * (normal + facing * .19
                                   + vec3(0.,stand.y-.47,0.));`,
        )
      shader.fragmentShader =
        cover + shader.fragmentShader
          .replace(
            '#include <alphatest_fragment>',
            `diffuseColor.a *= smoothstep(.19,.59,stand.x);
             // A one-sided alpha ramp erases trunks and crown lobes at a
             // dozen pixels per tree. Centre the edge near the measured
             // 12-texel cutout coverage of the atlas, including its mipmaps.
             #if defined(ALPHA_TO_COVERAGE)
               float span = min(.42,fwidth(diffuseColor.a));
               diffuseColor.a = smoothstep(alphaTest-.31*span,alphaTest+.69*span+.001,diffuseColor.a);
               if (diffuseColor.a == 0.) discard;
             #else
               #include <alphatest_fragment>
             #endif`,
          )
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
             // Both sides of a card represent the visible half of a crown.
             normal *= faceDirection;`,
          )
          .replace(
            '#include <opaque_fragment>',
            `// Shade beneath overlapping crowns, warmer vertical tips.
             float top = smoothstep(.23,.99,stand.y + stand.z*.12);
             vec3 tint = mix(vec3(.35,.42,.54),vec3(1.17,1.51,1.05),top);
             outgoingLight *= tint * (1.+stand.z*vec3(.59,.34,-.13));
             #if defined(USE_FOG) && defined(FOG_EXP2)
               // Ray length, as on the surrounding DEM. Mix before tonemapping
               // and only once, or a pale belt appears above every forest.
               float dist = length(vViewPosition);
               float dusk = 1.-smoothstep(.16,.4,fogColor.r);
               vec3 air = mix(vec3(.34,.49,.57),fogColor*vec3(.27,.44,.72),dusk);
               vec3 transmittance = exp(-vec3(.00003,.000039,.000059)*dist);
               // Mist and rain still use the site's dense ground-level fog.
               float optical = fogDensity*vFogDepth;
               float wet = smoothstep(.0003,.00115,fogDensity);
               vec3 clearCanopy = mix(air,outgoingLight,transmittance);
               vec3 wetCanopy = mix(fogColor,outgoingLight,exp(-optical*optical));
               outgoingLight = mix(clearCanopy,wetCanopy,wet);
             #endif
             #include <opaque_fragment>`,
          )
          .replace('#include <fog_fragment>', '')
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `diffuseColor.a *= smoothstep(.064,.28,abs(dot(normalize(vNormal),normalize(vViewPosition))));
          #include <alphatest_fragment>`,
      )
      leafLight(shader)
    }
  }
  return mat
}
const broad = foliage('twig', 0.21)
broad.color.setRGB(1.13, 1.16, 1.25)
const frond = foliage('coconut', 0.233)
const leafGeom = new T.PlaneGeometry(1, 1)
const palmGeom = new T.PlaneGeometry(1, 1, 2, 6)
const pv = palmGeom.attributes.position
for (let i = 0; i < pv.count; i++) {
  const t = pv.getY(i) + 0.5,
    x = pv.getX(i)
  // Curvature is proportional to the individual frond length. Leaflets
  // roll off the midrib, then the whole rachis droops towards its tip.
  pv.setZ(i, -1.03 * t * (1 - t) + (0.169 * Math.abs(x) + 0.28 * x * x) * Math.sin(PI * t) + x * 0.105 * t)
  pv.setX(i, x + t * t * 0.15)
}
palmGeom.computeVertexNormals()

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
        new V(w, h, h),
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

// Continuous taper and irregular cambium. Open ring strips throughout the
// scaffold save the internal caps and separate draw objects of stacked rods.
class Timber {
  pos: number[] = []
  uv: number[] = []
  color: number[] = []
  index: number[] = []
  limb(points: T.Vector3[], radii: number[], n: number, palm = false) {
    const first = this.pos.length / 3
    const phase = points[0].x * 4.31 + points[0].z
    const tint = new T.Color(palm ? 0xe1efeb : 0xebf6ff)
    const d = new V(),
      v = new V(),
      u = new V(1, 0, 0)
    let len = 0
    for (let j = 0; j < points.length; j++) {
      const c = points[j]
      d.subVectors(points[Math.min(points.length - 1, j + 1)], points[Math.max(0, j - 1)]).normalize()
      v.crossVectors(d, u).normalize()
      u.crossVectors(v, d).normalize()
      if (j) len += c.distanceTo(points[j - 1])
      const light =
        (palm ? 0.97 : 0.8) *
        (c.y < 0.1 ? 0.41 : j === 0 ? 0.68 : 1) *
        (1 + Math.sin(phase + j * 1.7) * 0.15)
      for (let k = 0; k <= n; k++) {
        const a = (k * PI * 2) / n
        const r =
          radii[j] * (1 + 0.07 * Math.sin(3 * a + phase) + 0.047 * Math.sin(7 * a - phase + j * 0.22))
        const p = c
          .clone()
          .addScaledVector(u, r * Math.cos(a))
          .addScaledVector(v, r * Math.sin(a))
        this.pos.push(p.x, p.y, p.z)
        this.uv.push((k / n) * Math.min(1.6, radii[0] * 3), len * 0.54 + (palm ? 30 : 0))
        this.color.push(tint.r * light, tint.g * light, tint.b * light)
        if (j && k) {
          const i = first + j * (n + 1) + k
          this.index.push(i - n - 2, i - n - 1, i, i - n - 2, i, i - 1)
        }
      }
    }
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const m = new T.Mesh(g, bark)
    m.receiveShadow = m.castShadow = true
    return m
  }
}
const shadow = shade(0, 0, 1, 1, 0.55)
export function grove(seed: number, plants: number[][], bushes: number[][] = []) {
  const f = new Timber(),
    r = random(seed),
    cards = new Cards(),
    palms = new Cards(),
    g = new T.Group()
  const roots = new T.InstancedMesh(shadow.geometry, shadow.material, plants.length + bushes.length)
  const mat = new T.Matrix4(),
    s = new V()
  let count = 0
  function root(x: number, z: number, d: number) {
    roots.setMatrixAt(
      count++,
      mat
        .makeRotationX(-PI / 2)
        .scale(s.set(d, d * 0.92, 1))
        .setPosition(x, 0.024, z),
    )
  }
  for (const [x, z, h, palm] of plants) {
    const width = h * (palm ? 0.015 : 0.026) * (0.86 + r() * 0.27)
    root(x, z, width * (palm ? 18 : 24))
    const dx = (r() - 0.5) * h * 0.155,
      dz = (r() - 0.5) * h * 0.16,
      bend = h * (r() - 0.5) * 0.093,
      crown = h * (palm ? 1 : 0.69),
      yaw = r() * PI * 2
    const trunk = (t: number) =>
      new V(
        x + t * dx + bend * Math.sin(PI * t),
        t * crown - 0.035,
        z + t * dz - bend * Math.sin(PI * t * 1.6) * 0.51,
      )
    const knots = [0, 0.038, 0.094, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.9, 0.96, 1]
    f.limb(
      knots.map(trunk),
      knots.map(
        (t) =>
          width *
          (palm
            ? 1 - 0.28 * t + 0.63 * Math.exp(-t * 26) + 0.24 * Math.pow(t, 20)
            : 0.92 - 0.73 * t + 0.79 * Math.exp(-t * 21)),
      ),
      palm ? 9 : 11,
      !!palm,
    )
    if (palm) {
      const a = trunk(1)
      for (let j = 0; j < 27; j++) {
        const k = j * 2.4 + yaw + 0.23 * r(),
          angle = 2.6 - j * 0.079 + 0.19 * (r() - 0.5),
          l = h * (0.316 + r() * 0.139) * (j > 23 ? 0.68 : 1),
          w = Math.sin(angle) * l * 0.5
        palms.put(
          a.x + Math.sin(k) * w,
          a.y + Math.cos(angle) * l * 0.5,
          a.z + Math.cos(k) * w,
          angle,
          k,
          0,
          l * (0.31 + r() * 0.105),
          l,
          new T.Color(j < 3 ? 0xdbbf95 : 0xdbeadf).multiplyScalar(0.63 + j * 0.023 + 0.22 * r()),
        )
      }
    } else {
      // Buttresses and low forks. Main branches spring from different
      // heights and divide twice before reaching the outer sprays.
      const spread = 0.34 + 0.14 * r()
      for (let i = 0; i < 6; i++) {
        const k = i * 1.049 + yaw,
          len = (0.64 + r() * 0.89) * width
        f.limb(
          [
            trunk(0.09),
            new V(x + len * Math.sin(k), 0.16, z + len * Math.cos(k)),
            new V(x + 2.86 * len * Math.sin(k), -0.09, z + 2.86 * len * Math.cos(k)),
          ],
          [width * 0.56, width * 0.49, 0.038],
          5,
        )
      }
      const tint = new T.Color().setHSL(0.23 + r() * 0.105, 0.19 + r() * 0.21, 0.834 + r() * 0.116)
      for (let j = 0; j < 11; j++) {
        const k = j * 2.4 + yaw + r() * 0.4,
          t = j / 11,
          span = spread * (1 - 0.74 * t * t) * (0.72 + 0.34 * r()),
          a = trunk(0.26 + t * 0.63 + 0.093 * r()),
          b = new V(
            x + dx + Math.sin(k) * span * h,
            (0.39 + 0.38 * t + 0.15 * r()) * h,
            z + dz + Math.cos(k) * span * h,
          )
        const joint = a.clone().lerp(b, 0.46)
        joint.x += (0.5 - r()) * 0.1 * h
        joint.z += (0.5 - r()) * 0.1 * h
        joint.y += (0.5 - r()) * 0.14 * h
        f.limb([a, joint, b], [width * (0.58 - 0.32 * t), width * 0.31, width * 0.126], 7)
        for (let m = 0; m < 5; m++) {
          const u = b
            .clone()
            .add(new V((r() - 0.5) * 0.255, r() * 0.181, (r() - 0.5) * 0.255).multiplyScalar(h))
          const mid = b.clone().lerp(u, 0.44)
          mid.x += (0.5 - r()) * 0.046 * h
          mid.y += (0.5 - r()) * 0.042 * h
          f.limb([b, mid, u], [width * 0.126, width * 0.085, 0.009], 4)
          const light = 0.53 + 0.45 * t + 0.25 * r()
          for (let q = 0; q < 5; q++) {
            const w = (r() * 0.144 + 0.189) * h
            cards.put(
              u.x + (r() - 0.5) * w * 0.42,
              u.y + (r() - 0.5) * w * 0.45,
              u.z + (r() - 0.5) * w * 0.42,
              r() * PI,
              r() * PI * 2,
              r() * PI,
              w,
              w,
              tint.clone().multiplyScalar(light * (0.74 + 0.9 * r())),
            )
          }
        }
      }
    }
  }
  for (const [x, z, h] of bushes) {
    root(x, z, h * 1.83)
    for (let i = 0; i < 13; i++) {
      const k = i * 2.4,
        len = h * (0.61 + r() * 0.49),
        a = 0.35 + r() * 1.13,
        w = Math.sin(a) * len * 0.5
      palms.put(
        x + Math.sin(k) * w,
        0.025 + Math.cos(a) * len * 0.5,
        z + Math.cos(k) * w,
        a,
        k,
        0,
        len * 0.61,
        len,
        new T.Color(0xcce9cb).multiplyScalar(0.7 + r() * 0.74),
      )
    }
  }
  if (f.index.length) g.add(f.build())
  if (cards.items.length) g.add(cards.build())
  if (palms.items.length) g.add(palms.build(true))
  if (count) g.add(roots)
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
      [s * 11, s < 0 ? 32.5 : 35, 14],
      [s * 12, 43, 12],
      [s * 9, 49, 15, 1],
      [s * 9, 53, 11],
    )
    for (let i = 0; i < 58; i++) {
      const bed = [s * (8.58 + r() * 0.83), 27 + r() * 20, 0.49 + r() * 1.3]
      // Leave the shaded passage beside the outer entrance clear.
      if (s > 0 || bed[1] < 36 || bed[1] > 42) beds.push(bed)
    }
  }
  return grove(82, plants, beds)
}
export function woodland() {
  let r = random(361),
    detail = random(309)
  const g = new T.Group()
  const material = foliage('woodland', 0.36, true)
  // Assign trees to an era when they are generated. A single seeded stream
  // keeps positions fixed as dates change. Foliage and both shadow passes are
  // built from the same batch, so a hidden grove cannot leave a shadow behind.
  const batch = () => ({
    positions: [] as number[],
    normal: [] as number[],
    uv: [] as number[],
    colors: [] as number[],
    axis: [] as number[],
    indices: [] as number[],
    feet: [] as number[][],
  })
  const margin = batch(),
    current = batch()
  function wild(x: number, z: number, h: number) {
    if ((x > -72 && x < 355 && z > -466 && z < 222) || (x > 220 && x < 746 && z > 105 && z < 1180)) return
    plant(margin, x, z, h, false)
  }
  function plant(target: ReturnType<typeof batch>, x: number, z: number, h: number, palm: boolean) {
    const { positions, normal, uv, colors, axis, indices, feet } = target
    const w = h * (palm ? 0.69 : 0.88 + r() * 0.47),
      rot = r() * PI,
      color = new T.Color(detail() < 0.18 ? 0xf4f2e6 : 0xd1e2f5).multiplyScalar(0.64 + r() * 0.47)
    // Side projections and a separate view of the crown from above. These
    // retain their orientation during flight, even over the top of a tree.
    const lean = detail() * 0.065 - 0.032
    for (let j = 0; j < 3; j++) {
      const cap = j === 2,
        a = rot + j * PI * 0.5,
        slot = cap ? (palm ? 11 : 8 + Math.floor(detail() * 3)) : palm ? 7 : Math.floor(r() * 7)
      const u = (slot % 4) * 0.25,
        v = (2 - Math.floor(slot / 4)) / 3
      const offset = positions.length / 3
      for (let i = 0; i < 4; i++) {
        const m = i === 1 || i === 2 ? 0.5 : -0.5,
          b = i >= 2 ? 1 : 0,
          n = cap ? b - 0.5 : 0.0
        const dx = Math.cos(a) * m - Math.sin(a) * n,
          dz = Math.sin(a) * m + Math.cos(a) * n
        const y = cap ? (palm ? 0.82 : 0.66) + (0.5 - b) * 0.176 + m * 0.125 : b
        positions.push(x + dx * w + lean * y * h, y * h - 0.036, z + dz * w - lean * y * h * 0.53)
        colors.push(color.r, color.g, color.b)
        if (cap) axis.push(0, 1, 0)
        else axis.push(-Math.sin(a), 0, Math.cos(a))
        normal.push(dx, cap ? 1 : 0.62, dz)
        uv.push(u + (0.5 + m * 0.979) * 0.25, v + (0.005 + b * 0.978) / 3)
      }
      indices.push(offset, offset + 1, offset + 3, offset + 1, offset + 2, offset + 3)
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
    wild(x, z, (4 + r() * 12) * (0.6 + 0.55 * wet))
  }
  for (let i = 0; i < 880; i++) {
    const z = r() * 660 - 330,
      x = -76 - r() * 145 - (12 + 9 * Math.sin(z * 0.087) + 16 * Math.sin(z * 0.03))
    wild(
      x,
      z,
      0.93 +
        r() ** 1.6 *
          Math.min(18, -x * 0.117) *
          (0.79 + 0.28 * Math.sin(z * 0.034) + 0.19 * Math.sin(z * 0.165)),
    )
  }
  // Keep the west grove, the only old rectangular study area with
  // consistent tree coverage. planting() supplies the mapped north orchard.
  // These are the exact prior generator states at the western and scrub
  // sections. Preserve the earlier woodland byte-for-byte as later crops
  // change. See scripts/test-survey-plants.mjs and research/survey.md.
  r = random(304735450)
  detail = random(3329687317)
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 28; j++)
      if (r() > 0.1) plant(current, 54 + i * 10 + r(), 245 + j * 11 + r(), 8 + 5 * r(), true)
  r = random(1355384200)
  detail = random(3680465223)
  // Transitional scrub below the main canopy breaks up the hard line of trunks.
  for (let i = 0; i < 320; i++) {
    const z = r() * 465 - 245
    wild(-75 - r() * 39 - 12 * (1 + Math.sin(z * 0.16)), z, 1.92 + r() * 4.61)
  }
  // A more continuous woodland margin at the foot of the western spur,
  // well outside the walkable campus. Keep every stem in the level patch.
  for (let i = 0; i < 870; i++) {
    const z = r() * 1300 - 630,
      x = -341 + r() * 142 + 12 * Math.sin(z * 0.032),
      cover = 0.54 + 0.24 * Math.sin(z * 0.064) + 0.17 * Math.cos(x * 0.058 + z * 0.039)
    wild(x, z, (9.2 + r() * 10.1) * (0.68 + cover * 0.56))
  }
  function finish(g: T.Group, source: ReturnType<typeof batch>) {
    const { positions, normal, uv, colors, axis, indices, feet } = source
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('axis', new T.Float32BufferAttribute(axis, 3))
    geo.setIndex(indices)
    const trees = new T.Mesh(geo, material)
    trees.castShadow = true
    g.add(trees)
    // Small permanent occlusion halo under trunks.
    const smudge = shade(0, 0, 1, 1, 0.58)
    const shadows = new T.InstancedMesh(smudge.geometry, smudge.material, feet.length)
    const matrix = new T.Matrix4(),
      s = new V()
    feet.forEach(([x, z, w], i) =>
      shadows.setMatrixAt(
        i,
        matrix
          .makeRotationX(-PI / 2)
          .scale(s.set(w * 1.55, w * 1.55, 1))
          .setPosition(x, 0.013, z),
      ),
    )
    g.add(shadows)

    // Outside the high-resolution shadow map we reuse the same silhouettes
    // projected onto the campus plane. Projection weakens at low sun angles
    // to avoid very long raster triangles. This layer has no baked hour.
    const shadeMaterial = new T.MeshBasicMaterial({
      map: material.map,
      color: 0x0b130e,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    shadeMaterial.forceSinglePass = true
    const dir = { value: new V() }
    shadeMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.solarVector = dir
      shader.vertexShader =
        'uniform vec3 solarVector; varying float amount;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        amount = smoothstep(28.,53.,length(position.xz - cameraPosition.xz));
        transformed.xz -= position.y * solarVector.xz / max(0.31,solarVector.y);
        transformed.y = 0.018;`,
        )
      shader.fragmentShader =
        'varying float amount;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.a *= amount;',
        )
    }
    const projected = new T.Mesh(geo, shadeMaterial)
    projected.onBeforeRender = (_, scene) => {
      const sun = scene.children.find((o) => o instanceof T.DirectionalLight)
      if (!sun) return
      dir.value.subVectors(sun.position, sun.target.position).normalize()
      shadeMaterial.opacity =
        0.258 * Math.min(1, sun.intensity * 0.49) * T.MathUtils.clamp(dir.value.y * 4, 0, 1)
    }
    g.add(projected)
  }
  g.name = 'woodland-margin'
  finish(g, margin)
  const canopy = new T.Group()
  for (const [x, z, h, palm] of planting()) plant(current, x, z, h, !!palm)
  finish(canopy, current)
  canopy.name = 'present-planting'
  return { remote: g, canopy }
}
