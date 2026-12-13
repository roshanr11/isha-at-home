import * as T from 'three'
import { Forms, PI, V, random, shade, surface, texture } from './forms'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { nandiBody } from './nandi-form'
import { nandiGrove, groveBlocked } from './nandi-grove'

// Original exterior reconstruction. The front faces +Z. See research/devicourt.md.
// Ring entries are [centre X, centre Y, centre Z, radius, second radius].
// The first radius points across the body or across a curved appendage.
type Ring = [number, number, number, number, number]
function sculpt(f: Forms, m: T.Material, rings: Ring[], across = new V(1, 0, 0), sides = 14) {
  const curve = new T.CatmullRomCurve3(rings.map(([x, y, z]) => new V(x, y, z)))
  const section = new T.CatmullRomCurve3(rings.map((r, i) => new V(r[3], r[4], i)))
  const mesh = new T.BufferGeometry()
  const vertices: number[] = [],
    index: number[] = [],
    uv: number[] = []
  const steps = (rings.length - 1) * 2
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const p = curve.getPoint(t),
      n = curve.getTangent(t),
      s = section.getPoint(t)
    const b = new V().crossVectors(n, across).normalize()
    const a = new V().crossVectors(b, n)
    across = a
    for (let j = 0; j < sides; j++) {
      const angle = (2 * PI * j) / sides
      const v = p
        .clone()
        .addScaledVector(a, Math.max(0.001, s.x) * Math.cos(angle))
        .addScaledVector(b, Math.max(0.001, s.y) * Math.sin(angle))
      vertices.push(v.x, v.y, v.z)
      uv.push(j / sides, t)
      if (i === steps) continue
      const u = i * sides + j,
        w = i * sides + ((j + 1) % sides)
      index.push(u, w, u + sides, w, w + sides, u + sides)
    }
  }
  mesh.setIndex(index)
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.computeVertexNormals()
  f.add(mesh, m)
}

// Short rope documented in prem-nandi. The three posts are on the
// near edge of the 2012 view. Do not complete an unseen enclosure.
const posts = [
  [-2.86, -0.21],
  [-2.91, 2.57],
  [-3.07, 6],
  [2.91, 2.23],
]
export function nandiBlocked(x: number, z: number, includeRail: boolean) {
  if (Math.abs(x) < 2.3 && Math.abs(z) < 3.8) return true
  if (!includeRail) return false
  if (groveBlocked(x, z)) return true
  if (posts.some(([u, v]) => Math.hypot(x - u, z - v) < 0.48)) return true
  for (let i = 0; i < 2; i++) {
    const [a, b] = posts[i]
    const [c, d] = posts[i + 1]
    if (z >= b && z <= d && Math.abs(x - a - ((c - a) * (z - b)) / (d - b)) < 0.28) return true
  }
  return false
}

// Broad, cool sky returns on the polished upper curves, a dimmer warm
// return from the ground. Use the active hemisphere for exposure, avoiding
// an environment map from another site or a second copy of the scenery.
function blackSurface() {
  const m = surface('', 0x323844, 0.36, 0.44)
  m.customProgramCacheKey = () => 'nandi-field'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.skinTexture = { value: texture('granite') }
    shader.vertexShader =
      'varying vec3 skinPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nskinPoint=position;')
    shader.fragmentShader =
      'uniform sampler2D skinTexture; varying vec3 skinPoint;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     vec2 uvA=vec2(skinPoint.x*.74+skinPoint.z*.86,skinPoint.y+skinPoint.z*.31);
     vec2 uvB=vec2(skinPoint.z-.57*skinPoint.x,skinPoint.y*.68-.61*skinPoint.x);
     float metalMacro=texture2D(skinTexture,uvA*.54).r;
     float metalGrain=texture2D(skinTexture,uvB*2.7).r;
     float pepper=texture2D(skinTexture,uvA*8.7).r;
     roughnessFactor=clamp(.226+.13*metalMacro+.085*metalGrain,.238,.41);
     diffuseColor.rgb*=.68+.32*metalMacro+.18*metalGrain;
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     // Differential normal from the actual projected metric. The same
     // continuous coordinates hold across the body, ears, horns and legs.
     float emboss=metalMacro*.00275+metalGrain*.00038+pepper*.000066;
     vec3 qx=dFdx(-vViewPosition), qy=dFdy(-vViewPosition);
     vec3 c1=cross(qy,normal), c2=cross(normal,qx);
     float det=dot(qx,c1);
     vec3 grad=sign(det)*(dFdx(emboss)*c1+dFdy(emboss)*c2);
     normal=normalize(max(1.e-10,abs(det))*normal-grad);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 look=normalize(vViewPosition);
      vec3 mirrored=inverseTransformDirection(reflect(-look,normal),viewMatrix);
      float edge=1.-max(0.,dot(look,normal));
      float sky=smoothstep(-.2,.61,mirrored.y);
      float soft=exp(-5.*abs(mirrored.y-.34))*sky;
      float exposure=1.;
      #if NUM_HEMI_LIGHTS > 0
        exposure=smoothstep(.07,1.43,hemisphereLights[0].skyColor.r);
      #endif
      vec3 env=mix(vec3(.076,.078,.084),vec3(.188,.267,.392),sky);
      env+=vec3(.089,.097,.117)*soft;
      // prem-nandi shows a broad, bright patch on the curved shoulders
      // and bent knee. Approximate the bright eastern opening in the sky
      // hemisphere by a blurred source. Do not bake a highlight into skin.
      float opening=max(.0,dot(mirrored,normalize(vec3(.882,.284,-.376))));
      float windowLight=2.78*pow(opening,6.)+4.44*pow(opening,28.);
      float scattering=(1.-smoothstep(.31,.562,roughnessFactor))*(.61+.58*metalMacro+.24*metalGrain);
      // Soften the lower reflection in the incised details.
      vec3 eyeRecess=(vec3(abs(skinPoint.x),skinPoint.yz)-vec3(.566,3.291,2.761))/vec3(.185,.172,.242);
      float pocket=.48+.52*smoothstep(.53,1.27,length(eyeRecess));
      float admitted=smoothstep(-.44,.14,mirrored.y);
      env+=vec3(.81,.89,1.)*windowLight*scattering*admitted;
      float polished=.092+.35*pow(edge,4.);
      float grounded=smoothstep(.004,.44,skinPoint.y);
      outgoingLight+=env*polished*(.04+.96*exposure)*(.84+.26*metalMacro);
      outgoingLight*=pocket*(.59+.41*grounded);
      #include <opaque_fragment>
    `,
        )
  }
  return m
}

// Braid and the small flared bells descend below the flower strand. The
// lower line follows the photographed brisket and hangs close to the paving.
const chest = [
  [-0.066, 2.609, 1.133],
  [-0.41, 2.438, 1.155],
  [-0.66, 2.302, 1.357],
  [-0.88, 1.959, 1.573],
  [-0.943, 1.676, 1.657],
  [-0.958, 1.272, 1.696],
  [-0.984, 0.82, 1.854],
  [-0.875, 0.454, 2.012],
  [-0.54, 0.182, 2.164],
  [-0.039, 0.205, 2.363],
]
function bothSides(path: number[][]) {
  return [
    ...path,
    ...path
      .slice()
      .reverse()
      .map(([x, y, z]) => [-x, y, z]),
  ]
}
function bellStrand(f: Forms) {
  const cord = surface('', 0x331e17, 0.86)
  const metal = surface('', 0x775b41, 0.438, 0.72)
  const path = bothSides(chest)
  f.rope(cord, path, 0.019)
  const line = new T.CatmullRomCurve3(path.map((p) => new V(...p)))
  const xyz = Array.from({ length: 131 }, (_, j) => {
    const p = line.getPointAt(j / 130)
    return [
      p.x + 0.017 * Math.cos(2.24 * j),
      p.y + 0.014 * Math.sin(2.24 * j),
      p.z + 0.015 * Math.sin(2.24 * j),
    ]
  })
  f.add(new T.TubeGeometry(new T.CatmullRomCurve3(xyz.map((v) => new V(...v))), 226, 0.008, 4), cord)
  for (const [x, y, z] of path.slice(1, -1)) {
    const drape = Math.min(1, Math.max(0, y - 0.8)) * 0.09 * Math.sign(x)
    f.rod(metal, [x, y, z], [x + drape, y - 0.089, z + 0.028], 0.012, 0.016, 7)
    const bell = f.lathe(
      metal,
      x + drape,
      y - 0.179,
      z + 0.032,
      [
        [0, 0.013],
        [0.049, 0.013],
        [0.063, 0.002],
        [0.064, 0.018],
        [0.051, 0.032],
        [0.033, 0.073],
        [0.038, 0.079],
        [0.029, 0.087],
        [0, 0.098],
      ],
      10,
    )
    bell.rotation.z = drape * 5
  }
}

function offering(f: Forms) {
  const strand = bothSides([
    [-0.007, 2.631, 1.106],
    [-0.247, 2.584, 1.124],
    [-0.442, 2.47, 1.225],
    [-0.632, 2.339, 1.348],
    [-0.85, 2.036, 1.613],
    [-0.87, 1.935, 1.65],
    [-0.875, 1.79, 1.717],
    [-0.833, 1.487, 1.876],
    [-0.812, 1.265, 1.982],
    [-0.734, 0.985, 2.181],
    [-0.573, 0.781, 2.355],
    [-0.234, 0.609, 2.49],
    [-0.043, 0.571, 2.52],
  ])
  const rng = random(2008),
    curve = new T.CatmullRomCurve3(strand.map((v) => new V(...v)))
  const jasmine = surface('', 0xffe8a4),
    green = surface('', 0x365522),
    red = surface('', 0x790f27)
  f.rope(jasmine, strand, 0.022)
  const bud = new T.IcosahedronGeometry(1)
  for (let j = 0; j < 260; j++) {
    const t = j / 259,
      p = curve.getPointAt(t)
    const phase = Math.abs(((t * 10 + 0.5) % 1) - 0.5)
    const r = phase < 0.127 ? 0.036 : 0.024
    for (let k = 0; k < 2; k++) {
      const a = j * 2.399963 + k * PI
      const m = phase < 0.075 ? red : phase < 0.144 ? green : jasmine
      const s = r * (0.63 + rng() * 0.31)
      const flower = f.add(
        bud.clone(),
        m,
        p.x + Math.cos(a) * r * 0.57,
        p.y + rng() * 0.013,
        p.z + Math.sin(a) * r * 0.59,
      )
      flower.scale.set(s, s * 0.81, s * 1.1)
      flower.rotation.set(rng() * PI, rng() * PI, rng() * PI)
    }
  }
}

function archivePaving() {
  const f = new Forms()
  const post = surface('granite', 0x877b75, 0.68)
  const cap = surface('granite', 0x3a3839, 0.48)
  const base = surface('granite', 0xe6dfd1)
  const cream = surface('', 0xe8dcc3)
  const sand = surface('granite', 0xf6f2ef, 0.765)
  sand.color.multiplyScalar(2.11)
  // Restrict pale paving to the small area visible in prem-nandi.
  // Mortar and the cut-stone joints are flush with the ground.
  f.box(base, 1.75, -0.019, -0.625, 18.5, 0.08, 21.25)
  const rng = random(41067)
  for (let j = 0; j < 17; j++) {
    const start = -7.5,
      end = 11
    let x = start
    while (x < end) {
      const next = Math.min(end, x + 1.25 + rng() * 0.94)
      f.box(
        sand,
        (x + next) * 0.5,
        0.021,
        -10.625 + 1.25 * j,
        next - x - 0.007,
        0.011,
        1.244,
        1.03 + rng() * 0.85,
      )
      x = next
    }
  }
  for (const [x, z] of posts) {
    for (const [y, w, h] of [
      [0.046, 0.303, 0.079],
      [0.109, 0.272, 0.061],
      [0.151, 0.239, 0.052],
    ]) {
      f.add(new RoundedBoxGeometry(w, h, w, 1, 0.009), base, x, y, z)
    }
    f.add(new RoundedBoxGeometry(0.204, 0.665, 0.204, 1, 0.008), post, x, 0.505, z)
    f.box(cap, x, 0.842, z, 0.208, 0.022, 0.208)
    for (const y of [0.256, 0.524, 0.799]) {
      f.rod(cap, [x - 0.13, y, z], [x + 0.13, y, z], 0.013, 0.013, 8)
      f.rod(cap, [x, y, z - 0.13], [x, y, z + 0.13], 0.013, 0.013, 8)
    }
  }
  for (let i = 0; i < 2; i++) {
    const [a, b] = posts[i],
      [u, v] = posts[i + 1]
    f.rope(
      cream,
      [
        [a, 0.799, b],
        [(a + u) * 0.5, 0.753, (b + v) * 0.5],
        [u, 0.799, v],
      ],
      0.0055,
    )
  }
  offering(f)
  const rail = f.finish()
  rail.name = 'nandi-rail'
  return rail
}

export function nandi(): T.Group {
  const f = new Forms()
  const dark = surface('', 0x191c24, 0.64, 0.23),
    iron = blackSurface()
  const body = new T.Mesh(nandiBody(), iron)
  body.name = 'Nandi · continuous cast body'
  body.castShadow = body.receiveShadow = true
  for (const s of [-1, 1]) {
    // A round, blunted return at the top, with no decorative bands.
    sculpt(
      f,
      iron,
      [
        [s * 0.325, 3.44, 2.34, 0.271, 0.283],
        [s * 0.515, 3.683, 2.302, 0.274, 0.274],
        [s * 0.655, 3.878, 2.247, 0.229, 0.218],
        [s * 0.768, 4.125, 2.14, 0.19, 0.185],
        [s * 0.762, 4.389, 1.982, 0.14, 0.136],
        [s * 0.652, 4.594, 1.904, 0.097, 0.097],
        [s * 0.55, 4.667, 1.839, 0.063, 0.069],
        [s * 0.519, 4.7, 1.831, 0.043, 0.041],
        [s * 0.496, 4.717, 1.825, 0.001, 0.001],
      ],
      new V(0, 0, 1),
      24,
    )
    // Thin pinna. The returning lips shield a recessed bowl.
    sculpt(
      f,
      iron,
      [
        [s * 0.497, 3.161, 2.178, 0.116, 0.13],
        [s * 0.676, 3.21, 2.121, 0.116, 0.141],
        [s * 0.865, 3.251, 2.106, 0.123, 0.194],
        [s * 1.038, 3.332, 2.142, 0.093, 0.171],
        [s * 1.259, 3.386, 2.186, 0.06, 0.092],
        [s * 1.332, 3.404, 2.206, 0.002, 0.002],
      ],
      new V(0, 0, 1),
      20,
    )
    sculpt(
      f,
      dark,
      [
        [s * 0.655, 3.201, 2.232, 0.007, 0.013],
        [s * 0.847, 3.25, 2.212, 0.032, 0.129],
        [s * 1.032, 3.333, 2.225, 0.021, 0.106],
        [s * 1.291, 3.407, 2.217, 0.001, 0.004],
      ],
      new V(0, 0, 1),
    )
    sculpt(
      f,
      iron,
      [
        [s * 0.611, 3.217, 2.194, 0.02, 0.023],
        [s * 0.695, 3.284, 2.209, 0.047, 0.064],
        [s * 0.838, 3.369, 2.21, 0.058, 0.061],
        [s * 1.07, 3.436, 2.222, 0.05, 0.052],
        [s * 1.274, 3.44, 2.196, 0.031, 0.033],
        [s * 1.315, 3.412, 2.203, 0.007, 0.01],
      ],
      new V(0, 0, 1),
      12,
    )
    // The eye, lid and brow sit inside the recessed cast form.
    f.ball(dark, s * 0.501, 3.267, 2.756, 0.082, 0.071, 0.105, 16).rotation.y = -s * 0.59
    sculpt(
      f,
      iron,
      [
        [s * 0.548, 3.271, 2.598, 0.024, 0.024],
        [s * 0.524, 3.327, 2.696, 0.04, 0.061],
        [s * 0.468, 3.337, 2.804, 0.041, 0.058],
        [s * 0.405, 3.267, 2.869, 0.027, 0.034],
        [s * 0.369, 3.224, 2.858, 0.003, 0.008],
      ],
      new V(0, 1, 0),
    )
    f.rope(
      iron,
      [
        [s * 0.539, 3.28, 2.648],
        [s * 0.51, 3.211, 2.735],
        [s * 0.428, 3.224, 2.836],
      ],
      0.022,
    )
    f.ball(dark, 0.299 * s, 2.698, 3.54, 0.074, 0.045, 0.061, 12).rotation.y = -0.44 * s
    // A cast lip around the nare follows the taper of the muzzle.
    sculpt(
      f,
      iron,
      [
        [s * 0.38, 2.69, 3.476, 0.024, 0.025],
        [s * 0.346, 2.735, 3.524, 0.027, 0.049],
        [s * 0.291, 2.755, 3.566, 0.031, 0.049],
        [s * 0.232, 2.736, 3.584, 0.025, 0.039],
        [s * 0.187, 2.712, 3.551, 0.011, 0.023],
      ],
      new V(0, 1, 0),
      14,
    )
    // Folded hock and rear hoof. The edge of the hoof is turned outward.
    f.ball(iron, 1.35 * s, 0.178, -0.987, 0.158, 0.184, 0.246, 12).rotation.x = -0.25
  }
  f.rope(
    dark,
    [
      [-0.359, 2.473, 3.25],
      [-0.289, 2.393, 3.505],
      [-0.157, 2.368, 3.602],
      [0, 2.36, 3.617],
      [0.157, 2.368, 3.602],
      [0.289, 2.393, 3.505],
      [0.359, 2.473, 3.25],
    ],
    0.012,
  )
  // Shallow incision in the single forward-facing hoof.
  f.rope(
    dark,
    [
      [0.979, 0.027, 3.492],
      [0.977, 0.193, 3.451],
      [0.978, 0.361, 3.337],
    ],
    0.009,
  )
  f.rope(
    iron,
    [
      [0, 1.737, -2.601],
      [-0.101, 1.552, -2.946],
      [-0.27, 1.07, -3.194],
      [-0.73, 0.533, -2.997],
      [-1.176, 0.249, -2.605],
    ],
    0.079,
  )
  bellStrand(f)
  const group = f.finish()
  for (const part of group.children) {
    if ((part as T.Mesh).material === dark) part.name = 'Nandi · recess'
  }
  group.add(body, archivePaving(), nandiGrove())
  group.add(
    shade(0, -0.39, 5.94, 9.08, 0.91, 0.058),
    shade(-0.35, 0.191, 4.39, 7.14, 0.79, 0.061),
    shade(0.96, 3.16, 1.32, 1.21, 0.81, 0.066),
  )
  return group
}
