/**
 * Sarpa Vasal visitor-side study. Local +Z points to the road.
 * Only one frontal photograph with a known identity, so the rear treatment,
 * covered depth and actual metre scale are uncertain. See research/sarpa.md.
 */
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { grove, leafLight } from './grove'
import { Forms, PI, V, gold, random, shade, surface, texture } from './forms'

const { abs, cos, sin, max, min, pow, hypot, exp } = Math
const bay = 4.98,
  halfPier = 0.97,
  front = 1.67,
  lintel = 6,
  cornice = 8.08
const clamp = (v: number) => min(1, max(0, v))

/** A little walking clearance around the projecting relief and frame. */
export function sarpaBlocked(x: number, z: number) {
  const a = abs(x)
  return (
    (a < halfPier + 0.19 && z > -front - 0.19 && z < front + 0.65) ||
    (a > bay - 0.19 && a < 7.26 && abs(z) < 2.29)
  )
}

type Material = T.MeshStandardMaterial
type Sample = [number, number, number, number, number, number] // xyz, uv, relative irradiance

// Independent surfaces let adjacent sections meet with a sharp or a soft edge.
// UVs follow the carved mouldings and belly rather than projecting from the camera.
function patch(
  cols: number,
  rows: number,
  point: (u: number, v: number, i: number, j: number) => Sample,
  closed = false,
) {
  const xyz: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    tri: number[] = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, s, t, c] = point(i / cols, j / rows, i, j)
      const a = xyz.length / 3
      xyz.push(x, y, z)
      uv.push(s, t)
      rgb.push(c, c, c)
      if (i && j) tri.push(a - cols - 2, a - cols - 1, a, a - cols - 2, a, a - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  if (closed) {
    const n = g.attributes.normal,
      p = new V(),
      q = new V()
    for (let j = 0; j <= rows; j++) {
      const a = j * (cols + 1),
        b = a + cols
      p.fromBufferAttribute(n, a).add(q.fromBufferAttribute(n, b)).normalize()
      n.setXYZ(a, p.x, p.y, p.z)
      n.setXYZ(b, p.x, p.y, p.z)
    }
  }
  return g
}

function finish(group: T.Group, mat: Material, parts: T.BufferGeometry[], name: string) {
  const g = parts.length === 1 ? parts[0] : mergeGeometries(parts)
  const mesh = new T.Mesh(g, mat)
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}

function mineral(file: string, r: number, g: number, b: number, bump: number, roughness = 0.86) {
  const stone = surface(file, 0xffffff, roughness)
  stone.color.setRGB(r, g, b)
  stone.vertexColors = true
  stone.bumpMap = stone.map
  stone.bumpScale = bump
  return stone
}

// Projected local position remains fixed to the stone if the gate moves.
// Darken the underside of the reveal and the narrow returns. Flecks at the
// foot and small runoff streaks share a physical scale in all three axes.
function cutStone() {
  const mat = mineral('granite', 2.66, 3.1, 3.71, 0.005)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 gateP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngateP=position;')
    shader.fragmentShader =
      'varying vec3 gateP;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 p=gateP;
      float x=abs(p.x);
      vec3 grains=texture2D(map,vMapUv).rgb;
      vec2 course=vec2(p.x+p.z*.844,p.y);
      float chips=texture2D(map,course*vec2(.34,.71)+.07).g;
      float stain=texture2D(map,course*vec2(.75,.071)).r;
      float foot=smoothstep(-.04,.72,p.y+.37*chips-.20*stain);
      float sheltered=(1.-smoothstep(.7,1.95,abs(p.z)))*smoothstep(.2,5.8,p.y);
      float joint=max(0.,min(x-.97,4.98-x));
      float pocket=(1.-smoothstep(.0,.63,6.-p.y))*(1.-smoothstep(.73,1.7,abs(p.z)));
      float cove = max(x-4.98,p.y-6.);
      float turn = smoothstep(1.58,1.75,cove)*(1.-smoothstep(1.857,1.993,cove));
      float dust = smoothstep(.6,.77,stain+.34*chips);
      float dusk=1.-.22*sheltered-.19*pocket-.115*turn-.17*dust;
      if(p.y < .055) dusk *= 1.42;
      float lintelContact=1.-.24*(1.-smoothstep(.0,.24,joint))*smoothstep(5.38,6.,p.y)*(1.-smoothstep(1.51,1.76,p.z));
      vec3 patina=mix(vec3(.55,.54,.40),vec3(1.),foot)*(.817+.47*chips+.31*stain);
      diffuseColor.rgb*=mix(grains,vec3(.226,.201,.162),.40)*patina*dusk*lintelContact;
    `,
      )
  }
  return mat
}

function masonry(group: T.Group) {
  const stone = cutStone()
  const parts: T.BufferGeometry[] = []
  const rng = random(73249)
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    value: number,
    r = 0.017,
  ) {
    const g = new RoundedBoxGeometry(w, h, d, 1, r).translate(x, y, z)
    const uv = g.attributes.uv,
      n = uv.count,
      colors = new Float32Array(n * 3)
    const ox = rng(),
      oy = rng()
    for (let i = 0; i < n; i++) {
      const face = Math.floor((i * 3) / n)
      uv.setXY(
        i,
        ox + (uv.getX(i) * (face === 0 ? d : w)) / 2.57,
        oy + (uv.getY(i) * (face === 1 ? d : h)) / 2.57,
      )
      colors.fill(value, i * 3, i * 3 + 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }

  // Large blocks on both inner cheeks, with narrow bedding and imperfect joints.
  // Leave the underside of the beam visible behind each opening.
  for (const s of [-1, 1]) {
    const edge = [0, 0.91, 1.47, 2.29, 3.16, 3.97, 4.75, 5.43, 6]
    block(s * 6.0, 3, 0, 1.984, 5.997, 3.3, 0.97)
    for (let j = 0; j < edge.length - 1; j++) {
      const y = edge[j],
        h = edge[j + 1] - y
      const split = (j % 2 ? 0.38 : 0.62) + (rng() - 0.5) * 0.09
      for (const [a, b] of [
        [0, split],
        [split, 1],
      ]) {
        block(
          s * 6.0,
          y + h * 0.5,
          (a + b - 1) * front,
          2.04 + rng() * 0.014,
          h - 0.011,
          (b - a) * 2 * front - 0.011,
          0.52 + rng() * 0.315,
          0.012,
        )
      }
    }
    block(s * 2.98, 6.98, 0, 4.037, 1.96, 3.337, 0.9)
    block(s * 6.003, 6.98, 0, 2.052, 1.96, 3.337, 0.91)
    block(s * 2.975, 5.865, -1.548, 4.032, 0.29, 0.244, 0.64, 0.013)
    block(s * 6.782, 3.78, 0, 0.513, 7.56, 3.42, 0.91)
  }
  block(0, 4, 0, halfPier * 2, 8, 3.338, 0.63)
  block(0, 8.017, 0, 14.06, 0.126, 4.34, 0.93, 0.018)
  // Featureless weathered landing in the photo, without an invented grid.
  block(0, 0.013, 0.76, 14.43, 0.044, 11.12, 0.94, 0.011)
  finish(group, stone, parts, 'Dressed stone and ashlar returns')

  // The photograph resolves several narrow stepped reveals and fluting.
  // Model the full perimetric profile. The top corners are mitres.
  const prof: number[][] = []
  const flute = (a: number, w: number, z: number, r: number) => {
    prof.push([a, z, 0.49], [a + 0.009, z + 0.005, 0.68])
    for (let i = 0; i <= 7; i++) {
      const f = i / 7
      prof.push([
        a + 0.012 + (w - 0.024) * f,
        z + 0.01 + r * pow(sin(f * PI), 0.64),
        0.89 + 0.15 * sin(f * PI),
      ])
    }
    prof.push([a + w - 0.007, z + 0.007, 0.72], [a + w - 0.005, z, 0.47])
  }
  flute(0, 0.101, 0.02, 0.041)
  flute(0.101, 0.08, 0.067, 0.023)
  flute(0.181, 0.146, 0.078, 0.033)
  flute(0.327, 0.064, 0.133, 0.018)
  flute(0.391, 0.087, 0.097, 0.043)
  flute(0.478, 0.127, 0.119, 0.019)
  flute(0.605, 0.088, 0.162, 0.021)
  flute(0.693, 0.135, 0.163, 0.025)
  flute(0.828, 0.089, 0.206, 0.024)
  prof.push([0.925, 0.225, 0.9], [0.947, 0.234, 0.95], [0.967, 0.22, 0.68], [0.968, -0.005, 0.35])
  // The much larger projecting cyma turns continuously down each outer jamb.
  const cyma = [
    [1.461, 0.032, 0.56],
    [1.474, 0.089, 0.64],
    [1.497, 0.17, 0.88],
    [1.53, 0.199, 0.88],
    [1.543, 0.179, 0.56],
    [1.561, 0.182, 0.6],
    [1.597, 0.21, 0.89],
    [1.624, 0.233, 0.94],
    [1.65, 0.247, 0.97],
    [1.8, 0.276, 1.01],
    [1.92, 0.337, 0.97],
    [1.981, 0.401, 0.87],
    [2.01, 0.475, 0.64],
    [2.028, 0.48, 0.87],
    [2.045, 0.465, 0.81],
    [2.047, -0.009, 0.54],
  ]
  function band(profile: number[][], outer: boolean) {
    const shapes: T.BufferGeometry[] = []
    for (let edge = 0; edge < 3; edge++) {
      const count = outer ? (edge === 1 ? 384 : 204) : edge === 1 ? 16 : 8
      shapes.push(
        patch(count, profile.length - 1, (u, v, i, j) => {
          const [t, d, c] = profile[j],
            w = bay + t,
            h = lintel + t
          const horizontal = edge === 1
          const x = horizontal ? (2 * u - 1) * w : edge === 0 ? -w : w
          const y = horizontal ? h : (edge === 0 ? u : 1 - u) * h
          // A shallow scalloped, repeated leaf division is visible on the cove.
          const a = abs(((u * (horizontal ? 32 : 17)) % 1) - 0.5)
          const notch =
            outer && t > 1.55 && t < 1.999
              ? clamp((a - 0.42 + pow(clamp((t - 1.81) / 0.186), 1.92) * 0.44) * 9)
              : 0
          return [
            x,
            y,
            front + d - 0.019 * notch,
            (horizontal ? x : y) / 2.87,
            t * 0.75,
            c * (1 - 0.6 * notch),
          ]
        }),
      )
    }
    return shapes
  }
  finish(group, stone, [...band(prof, false), ...band(cyma, true)], 'Mitred reveal and scalloped cove')

  // Three red courses in the narrow track between the mouldings.
  const edge = new Forms()
  const clay = mineral('clay', 1.07, 1.72, 2.43, 0.003)
  const bed = surface('granite', 0xf1dfbd)
  bed.color.multiplyScalar(1.44)
  const units: T.BufferGeometry[] = []
  for (let j = 0; j < 3; j++) {
    const span = 0.168,
      w = bay + 0.964 + (j + 0.5) * span,
      y = lintel + 0.964 + (j + 0.5) * span
    for (const s of [-1, 1]) {
      edge.box(bed, s * w, y * 0.5, front + 0.032, span, y, 0.066)
      const n = j % 2 ? 18 : 19
      for (let k = 0; k < n; k++) {
        const a = k / n,
          b = (k + 1) / n
        units.push(
          patch(1, 1, (u, v) => [
            s * w + (u - 0.5) * (span - 0.018),
            y * (a + v * (b - a)) + 0.011 * (1 - 2 * v),
            front + 0.074 + rng() * 0.008,
            0.18 * u + rng() * 0.011,
            0.43 * k + 0.27 * v,
            0.71 + rng() * 0.5,
          ]),
        )
      }
    }
    edge.box(bed, 0, y, front + 0.032, w * 2 + span, span, 0.066)
    const n = j % 2 ? 31 : 32
    for (let i = 0; i < n; i++) {
      const lum = 0.68 + rng() * 0.48
      units.push(
        patch(1, 1, (u, v) => [
          ((i + u) / n - 0.5) * 2 * w + 0.012 * (1 - 2 * u),
          y + (v - 0.5) * (span - 0.024),
          front + 0.073 + rng() * 0.008,
          0.17 * i + 0.17 * u,
          0.14 * j + 0.11 * v,
          lum + 0.14 * rng(),
        ]),
      )
    }
  }
  finish(group, clay, units, 'Three inset brick courses')
  group.add(edge.finish())
}

function crown(group: T.Group, distant = false) {
  const radius = 2.605,
    depth = 2.037,
    width = 6.8
  const surfaceMat = mineral('clay', 2.13, 5.28, 11.51, 0.0021)
  surfaceMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 clayColor=texture2D(map,vMapUv).rgb;
      vec3 runs=texture2D(map,vMapUv*vec2(5.02,.46)).rgb;
      diffuseColor.rgb*=mix(vec3(.466,.10,.032),clayColor,.55)*(.781+.44*runs.r);
    `,
    )
  }
  const roof = patch(distant ? 1 : 41, distant ? 16 : 48, (u, v) => {
    const a = PI * v
    const run = 1 - 0.11 * pow(abs(sin(20.3 * u + cos(93 * u) * 0.15)), 8) * (0.5 + 0.5 * cos(8.1 * v))
    return [
      (2 * u - 1) * width,
      cornice + 0.008 + radius * sin(a),
      depth * cos(a),
      u * 2.89,
      v * 1.73,
      run * (0.85 + 0.13 * cos(2 * PI * v)),
    ]
  })
  const endcaps = [-1, 1].map((s) =>
    patch(1, distant ? 16 : 52, (u, v) => {
      const a = PI * v,
        t = s > 0 ? 1 - u : u
      return [
        s * width,
        cornice + 0.008 + radius * sin(a) * t,
        depth * cos(a),
        0.84 * cos(a),
        t * sin(a),
        0.82,
      ]
    }),
  )
  finish(group, surfaceMat, [roof, ...endcaps], 'Terracotta-coloured barrel')
  const seam = new Forms()
  const shadowLine = surface('clay', 0x9e7661)
  for (const a of [0.429, PI - 0.429]) {
    seam.rod(
      shadowLine,
      [-width, cornice + 0.008 + radius * sin(a), depth * cos(a)],
      [width, cornice + 0.008 + radius * sin(a), depth * cos(a)],
      0.012,
    )
  }
  // Only a small round gold-coloured silhouette clears the ridge in the view.
  seam.ball(gold, 0, 11.015, 0, 0.259, 0.298, 0.259, distant ? 7 : 20)
  seam.post(gold, 0, 10.695, 0, 0.124, 0.259)
  group.add(seam.finish())
}

// Ring positions on either side of two places where the carving recedes
// into the stone. No hidden continuation across the back is assumed.
const stem = [
  [-0.13, 0.28, 1.635, 0.064],
  [-0.14, 0.57, 1.765, 0.107],
  [-0.034, 0.96, 1.824, 0.134],
  [0.304, 1.514, 1.84, 0.194],
  [0.445, 1.96, 1.85, 0.219],
  [0.355, 2.27, 1.879, 0.233],
  [-0.224, 2.807, 1.902, 0.244],
  [-0.378, 3.14, 1.91, 0.253],
  [-0.345, 3.587, 1.916, 0.27],
  [0.022, 4.032, 1.947, 0.288],
  [0.406, 4.38, 1.976, 0.293],
  [0.656, 4.889, 1.992, 0.296],
  [0.686, 5.186, 1.923, 0.312],
  [0.645, 5.291, 1.739, 0.294],
  [0.633, 5.35, 1.55, 0.257],
]
const throat = [
  [-0.226, 4.496, 1.54, 0.235],
  [-0.3, 4.41, 1.807, 0.272],
  [-0.362, 4.383, 1.955, 0.286],
  [-0.472, 4.477, 2.056, 0.309],
  [-0.512, 4.722, 2.073, 0.308],
  [-0.34, 4.999, 2.07, 0.301],
  [-0.066, 5.371, 2.079, 0.303],
  [0.006, 5.755, 2.115, 0.311],
  [0.008, 6.18, 2.154, 0.305],
  [0.005, 6.624, 2.178, 0.298],
  [0.003, 7.135, 2.229, 0.287],
  [0, 7.424, 2.328, 0.273],
]

function serpent(group: T.Group) {
  const rng = random(43731)
  const scutes = mineral('granite', 0.22, 0.27, 0.34, 0.0082, 0.514)
  // An analytic hemisphere reflected in the rubbed dark stone. Its colour
  // and strength follow the existing sky lighting, including dusk and rain.
  const reflectSky = `
    #include <lights_fragment_end>
    #if NUM_HEMI_LIGHTS > 0
      vec3 vDir = normalize(vViewPosition);
      vec3 reflectedSky = reflect(-vDir,normal);
      float up = smoothstep(.03,.97,dot(reflectedSky,hemisphereLights[0].direction));
      float glancing = pow(1.-clamp(dot(vDir,normal),0.,1.),4.);
      float sheen = (.04+.12*glancing)*(.019+.95*up);
      reflectedLight.indirectSpecular += hemisphereLights[0].skyColor*sheen*.70;
    #endif
  `
  // Incised lateral scales with mip-like attenuation when smaller than pixels.
  scutes.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', reflectSky)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec2 st=vMapUv*vec2(16.8,19.6);
      st+=.06*sin(st.yx*1.42)+.039*cos(st*1.28);
      float h=st.x+st.y-.114*cos(6.283*st.x);
      float g=st.x-st.y;
      float spacing=max(fwidth(h),fwidth(g));
      vec2 q=fract(vec2(h,g))-.5;
      float edge=max(abs(q.x),abs(q.y));
      float carve=smoothstep(.348,.47,edge);
      float lit=sin(q.x*6.28)+sin(q.y*6.28);
      diffuseColor.rgb*=1.+(1.-smoothstep(.27,.77,spacing))*(.185*lit-.52*carve);
    `,
    )
  }
  const belly = mineral('granite', 0.246, 0.294, 0.36, 0.0036, 0.465)
  belly.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', reflectSky)
  }
  const shaded: number[][] = []
  function sweep(path: number[][], ribs: boolean) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new V(x, y, z)))
    const len = curve.getLength()
    const steps = ribs ? 297 : 84
    const rows = Array.from({ length: steps + 1 }, (_, j) => {
      const t = j / steps,
        a = curve.getUtoTmapping(t, 0),
        k = a * (path.length - 1),
        i = min(path.length - 2, Math.floor(k))
      const r = path[i][3] * (1 - k + i) + path[i + 1][3] * (k - i)
      const p = curve.getPoint(a)
      const d = curve.getTangent(a)
      const u = new V(d.y, -d.x, 0).normalize()
      const n = new V().crossVectors(u, d)
      if (p.z > 1.678 && j % 6 === 0) shaded.push([p.x, p.y, r])
      return { p, u, n, r, d }
    })
    return patch(
      28,
      steps,
      (s, t, i, j) => {
        const { p, u, n, r, d } = rows[j]
        const a = (2 * s - 1) * PI
        const frontSide = cos(a)
        const plate = clamp((frontSide - 0.11) * 2.1) * clamp(5.1 * (t - 0.082))
        // A shallow chevron sweeps the belly. The crests alter the normals,
        // including in side light, and are narrower at the base of the head.
        const phase = (2 * PI * len * t) / 0.083
        const groove = ribs ? plate * pow(0.5 + 0.5 * cos(phase), 2.67) : 0
        const radius = r - 0.017 * groove + 0.004 * sin(2 * a + t * 27)
        const q = p
          .clone()
          .addScaledVector(u, radius * sin(a))
          .addScaledVector(n, radius * frontSide)
        // Place complete rings along a shallow U. Sampling a different rib
        // at each adjacent vertex instead would introduce diagonal aliasing.
        if (ribs)
          q.addScaledVector(
            d,
            -0.217 * max(frontSide, 0) ** 2 * clamp((t - 0.221) * 5) * clamp((1 - t) * 12),
          )
        const lit = (0.29 + 0.71 * clamp((q.z - 1.707) * 3.27)) * (1 - 0.397 * groove)
        return [q.x, q.y, q.z, s * 1.66, t * len * 0.988, lit]
      },
      true,
    )
  }
  const body = sweep(stem, false)
  const neck = sweep(throat, true)

  // The flared hood opens towards the road. The backing behind the raised
  // centre and the rolled outer lips are distinct in an oblique view.
  const outline = [
    [0.288, 5.913],
    [0.476, 6.18],
    [0.706, 6.48],
    [0.903, 6.836],
    [0.946, 7.203],
    [0.89, 7.481],
    [0.727, 7.678],
    [0.443, 7.831],
    [0.115, 7.902],
    [0.009, 7.905],
  ]
  const outlineCurve = new T.CatmullRomCurve3(outline.map(([w, y]) => new V(w, y, 0)))
  const hood = patch(
    60,
    54,
    (s, t) => {
      const { x: r, y: h } = outlineCurve.getPointAt(t)
      const a = (2 * s - 1) * PI
      const w = r,
        x = w * sin(a),
        y = h
      const lip = pow(abs(sin(a)), 10)
      const z =
        2.054 +
        0.19 * (x / 0.94) ** 2 +
        0.165 * cos(a) +
        0.064 * lip +
        0.045 * cos(12 * a) * w * 0.18 +
        0.117 * t ** 3
      const c = (0.73 + 0.46 * clamp(1 - abs(x / 0.94))) * (0.74 + 0.26 * cos(a)) * (1 - 0.32 * t ** 4)
      return [x, y, z, 1.73 * x * 0.73, y * 1.03, c]
    },
    true,
  )
  // Rounded crown merging into a broad tapered snout. Avoid interpreting
  // specular flecks as separate eyes, teeth, or hardware.
  const skull = [
    [2.134, 7.432, 0.253, 0.224],
    [2.24, 7.48, 0.327, 0.28],
    [2.4, 7.503, 0.351, 0.288],
    [2.525, 7.52, 0.335, 0.246],
    [2.648, 7.496, 0.284, 0.202],
    [2.732, 7.49, 0.202, 0.141],
    [2.781, 7.477, 0.129, 0.107],
    [2.806, 7.482, 0.054, 0.057],
    [2.814, 7.486, 0, 0],
  ]
  const head = patch(
    36,
    skull.length - 1,
    (s, t, i, j) => {
      const [z, y, w, r] = skull[j],
        a = (2 * s - 1) * PI,
        dy = r * cos(a)
      const lip = pow(clamp((t - 0.15) * 2), 0.95) * exp(-((cos(a) + 0.41) ** 2) / 0.027)
      return [
        -w * sin(a) * (1 - 0.074 * lip),
        y + dy,
        z - 0.013 * lip,
        s * 0.84,
        t * 0.58,
        (0.71 + 0.29 * cos(a)) * (1 - 0.61 * lip),
      ]
    },
    true,
  )
  finish(group, scutes, [body, hood], 'Cobra • stone scales and hood')
  finish(group, belly, [neck, head], 'Cobra • stepped belly and crown')

  // Fragmented chisel marks on the pale stone catch light differently from
  // the dark carving. Sample contact shading along the two swept centrelines.
  const granite = mineral('gneiss', 0.929, 1.202, 1.677, 0.028, 0.92)
  granite.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 textureTone=texture2D(map,vMapUv).rgb;
      float grit=texture2D(map,vMapUv*.436+vec2(.061,.71)).g;
      float pock=smoothstep(.05,.26,grit);
      diffuseColor.rgb*=textureTone*(.36+.46*pock+.58*grit);
    `,
    )
  }
  const shaft = patch(42, 127, (u, v, i, j) => {
    const edge = i === 0 || i === 42 || j === 0 || j === 127
    const x = (2 * u - 1) * halfPier + (edge ? 0 : 0.027 * (rng() - 0.5)),
      y = 6 * v + (edge ? 0 : 0.023 * (rng() - 0.5))
    const z = 1.758 + 0.044 * (rng() - 0.5)
    let dist = 10
    for (const [a, b, r] of shaded) dist = min(dist, hypot(x - a, y - b) - r)
    const socket = hypot(x - 0.65, y - 5.1)
    const edgeShadow = clamp((socket - 0.387) * 10)
    const contact = clamp((dist + 0.029) * 4.3) * edgeShadow
    const lean = 0.6 + 0.4 * clamp(4 * (6 - y))
    return [
      x,
      y,
      z,
      (x + y) * 1.53,
      (x - y) * 1.367,
      (0.175 + 0.825 * contact) * lean * (0.78 + 0.44 * rng()),
    ]
  })
  const hoodSlab = patch(42, 44, (u, v, i, j) => {
    const x = (u - 0.5) * 2.265,
      y = 5.927 + 2.164 * v
    const cover = clamp((hypot(x, (y - 7.174) * 0.936) - 0.73) * 4.02)
    return [
      x,
      y,
      2.121 + 0.042 * (rng() - 0.5),
      (x - y * 0.2) * 1.73,
      (y + x * 0.22) * 1.75,
      (0.44 + 0.56 * cover) * (0.81 + 0.34 * rng()),
    ]
  })
  finish(group, granite, [shaft, hoodSlab], 'Hammered granite relief ground')
  const f = new Forms()
  const slab = surface('gneiss', 0xb5c0c9)
  f.box(slab, 0, 3, 0.992, 1.937, 6, 1.481)
  f.box(slab, 0, 7.009, 1.855, 2.267, 2.164, 0.49)
  group.add(f.finish())
}

function ornaments() {
  // An undated photograph shows a pale garland with short coloured segments.
  // It is an optional study layer, absent from the everyday reconstruction.
  const f = new Forms(),
    rng = random(2783)
  const cream = surface('granite', 0xfff1dc),
    rose = surface('granite', 0xb02675),
    ochre = surface('granite', 0xec884e)
  cream.color.multiplyScalar(4.6)
  rose.color.multiplyScalar(1.97)
  ochre.color.multiplyScalar(1.87)
  for (let side of [-1, 1]) {
    const path = new T.CatmullRomCurve3(
      [
        [0, 5.79, 2.538],
        [0.352, 5.891, 2.497],
        [0.714, 6.31, 2.415],
        [0.938, 6.811, 2.475],
        [1.108, 7.304, 2.362],
        [1.254, 8.045, 2.228],
      ].map(([x, y, z]) => new V(side * x, y, z)),
    )
    for (let i = 0; i < 61; i++) {
      const p = path.getPointAt(i / 60)
      const r = 0.036 + 0.009 * rng()
      f.ball(
        i < 4 || (i > 15 && i < 24) ? rose : i > 36 && i < 44 ? ochre : cream,
        p.x,
        p.y,
        p.z,
        r,
        r * 0.97,
        r,
        6,
      )
    }
    f.rod(ochre, [side * 6.137, 0.63, 1.847], [side * 6.137, 6.99, 1.847], 0.051, 0.045, 7)
  }
  f.rod(cream, [0, 5.8, 2.53], [0, 5.53, 2.563], 0.016)
  f.post(cream, 0, 5.503, 2.562, 0.043, 0.098, 0.017)
  // The hanging sprays appear only in the photographed arrangement.
  // The long stems have different drops on the two sides.
  const leaves = surface('granite', 0x88804d),
    tips = surface('granite', 0xcfa25e)
  for (const s of [-1, 1]) {
    const centre = s * 3.505,
      width = s < 0 ? 1.253 : 1.606
    for (let i = 0; i < 41; i++) {
      const x = centre + width * (i / 40 - 0.5) + 0.02 * rng()
      const length = 0.69 + 1.83 * rng()
      const drift = (rng() - 0.56) * 0.24
      const z = 2.207 + 0.071 * rng()
      const a = [x, 8.081, z - 0.065],
        b = [x, 7.92, z + 0.027],
        c = [x + 0.27 * drift, 7.913 - 0.79 * length, z]
      const base = [x + drift, 7.924 - length, z + 0.062 * rng()]
      const m = rng() > 0.78 ? tips : leaves
      f.rod(m, a, b, 0.022, 0.024, 5)
      f.rod(m, b, c, 0.023, 0.013, 5)
      f.rod(m, c, base, 0.012, 0.004, 5)
    }
  }
  const g = f.finish()
  g.name = 'Occasional garlands'
  return g
}

function palms() {
  // Rows of light, very narrow stems fill the visitor-side photograph.
  // Preserve a gap around the mapped approach. Density and height vary.
  const rand = random(9031),
    plants: number[][] = [],
    shrubs: number[][] = []
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 22; i++) {
      const x = (i - 10.5) * (1.32 + 0.218 * j) + 0.78 * (rand() - 0.5)
      const z = -7.3 - j * 5.9 - 2.83 * rand()
      if (abs(x - 3 + (z + 4.46) * 0.28) < 3.47) continue
      const h = 9.72 + j * 0.78 + rand() * 2.81
      plants.push([x, z, h, 0.078 + rand() * 0.054])
      if (j > 1 && rand() < 0.68) shrubs.push([x + 0.33, z - 0.42, 1.9 + 2.45 * rand()])
    }
  // Slender stems along the farther edge of the path appear through
  // the right-hand opening without growing through the walking corridor.
  for (let i = 0; i < 19; i++) {
    const z = -25 - 31 * rand(),
      side = i % 3 ? -1 : 1
    const x = 3 - (z + 4.46) * 0.28 + side * (3.81 + rand() * 1.78)
    plants.push([x, z, 13.15 + rand() * 3.65, 0.098 + rand() * 0.048])
  }
  const forest = grove(
    16274,
    [
      [-8, -24, 11],
      [-12, -17, 10],
      [-5, -34, 10],
      [5, -32, 9],
      [13, -24, 10],
      [17, -27, 13],
      [9, -45, 13],
      [20, -40, 14],
    ],
    shrubs,
  )
  const bark = surface('palm-scar')
  bark.color.setRGB(1.52, 1.57, 1.75)
  bark.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float run=vMapUv.y;
      float ridge=abs(fract(run*8.91+.064*cos(vMapUv.x*17.3+run*18.56))-.5);
      vec3 base=mix(vec3(.41,.45,.29),vec3(1.),smoothstep(.03,1.19,run));
      diffuseColor.rgb*=base*(1.0-.15*(1.0-smoothstep(.0,.105,ridge)));
    `,
    )
  }
  const cylinder = new T.CylinderGeometry(0.8, 1.14, 1, 8, 1, true)
  cylinder.translate(0, 0.5, 0)
  const tex = cylinder.attributes.uv
  for (let i = 0; i < tex.count; i++) tex.setY(i, tex.getY(i) * 9.662)
  const trees = new T.InstancedMesh(cylinder, bark, plants.length)
  const fan = new T.PlaneGeometry(1, 1, 1, 4)
  const pos = fan.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5
    pos.setXYZ(i, pos.getX(i) * (0.78 + 0.17 * sin(PI * t)), t, 0.69 * t * t)
  }
  fan.computeVertexNormals()
  const frond = new T.MeshLambertMaterial({ map: texture('coconut'), alphaTest: 0.3, side: T.DoubleSide })
  frond.onBeforeCompile = leafLight
  const branches = 12
  const leaves = new T.InstancedMesh(fan, frond, plants.length * branches)
  const place = new T.Object3D()
  for (let k = 0; k < plants.length; k++) {
    const [x, z, h, r] = plants[k]
    const lean = (rand() - 0.5) * 0.058
    place.position.set(x, -0.01, z)
    place.scale.set(r, h, r)
    place.rotation.set(0, 0, lean)
    place.updateMatrix()
    trees.setMatrixAt(k, place.matrix)
    trees.setColorAt(k, new T.Color(0xe8f0ec).multiplyScalar(0.833 + rand() * 0.525))
    const top = new V(0, 1, 0).applyMatrix4(place.matrix)
    for (let j = 0; j < branches; j++) {
      const n = k * branches + j,
        azimuth = 2.4 * j + rand() * 0.51
      const inclination = 0.105 + 0.126 * j + rand() * 0.152
      const w = 2.53 + rand() * 1.2
      place.position.copy(top)
      place.rotation.set(inclination, azimuth, 0, 'YXZ')
      place.scale.set(w * 0.45, w, w)
      place.updateMatrix()
      leaves.setMatrixAt(n, place.matrix)
      leaves.setColorAt(n, new T.Color(j > 9 ? 0xd5bd75 : 0xd6ecc2).multiplyScalar(0.812 + rand() * 0.535))
    }
  }
  for (const batch of [trees, leaves]) {
    batch.castShadow = batch.receiveShadow = true
    forest.add(batch)
  }
  return forest
}

// At campus scale the hood, lintel profile, crown and both passages remain.
// Suppress the smaller individual courses, chisel work and foliage clusters.
function distantGate() {
  const shell = new Forms()
  const stone = surface('granite')
  stone.color.setRGB(2.36, 2.72, 3.13)
  const carving = surface('granite', 0x747f8f)
  const brick = surface('clay')
  brick.color.setRGB(1.07, 1.72, 2.43)
  for (const s of [-1, 1]) {
    shell.box(stone, s * 6.0, 3, 0, 2.04, 6, 3.34)
    shell.box(stone, s * 6.002, 6.94, 0, 2.05, 1.88, 3.34)
    shell.box(stone, s * 2.975, 6.94, 0, 4.035, 1.88, 3.34)
    shell.box(stone, s * 2.975, 5.865, -1.548, 4.03, 0.29, 0.244)
    shell.box(brick, s * 6.196, 3.64, 1.73, 0.508, 7.28, 0.083)
    shell.box(stone, s * 6.744, 3.94, 1.82, 0.51, 7.88, 0.446)
  }
  shell.box(stone, 0, 4, 0, 1.94, 8, 3.338)
  shell.box(stone, 0, 8, 0, 14.06, 0.168, 4.34)
  shell.box(stone, 0, 0.013, 0.76, 14.43, 0.044, 11.12)
  shell.box(brick, 0, 7.214, 1.733, 12.94, 0.511, 0.09)
  shell.box(stone, 0, 7.707, 1.82, 13.92, 0.472, 0.448)
  shell.box(stone, 0, 7.009, 1.855, 2.267, 2.164, 0.49)
  for (const path of [stem, throat]) {
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j]
      shell.rod(carving, a, b, a[3], b[3], 5)
    }
  }
  shell.ball(carving, 0, 7.03, 2.154, 0.954, 0.888, 0.181, 9)
  shell.ball(carving, 0, 7.499, 2.409, 0.319, 0.266, 0.342, 8)
  const distant = shell.finish()
  crown(distant, true)
  return distant
}

export function sarpa(adorned = false) {
  const detail = new T.Group()
  detail.name = 'Gate detail'
  masonry(detail)
  crown(detail)
  serpent(detail)
  if (adorned) detail.add(ornaments())
  detail.add(shade(0, 0, 16.32, 8.47, 0.59, 0.038))
  for (const x of [0, -6, 6]) detail.add(shade(x, 0.17, 4.44, 7.93, 0.79, 0.04))
  const levels = new T.LOD()
  levels.addLevel(detail, 0)
  levels.addLevel(distantGate(), 89, 0.055)
  const plants = new T.LOD()
  plants.addLevel(palms(), 0)
  plants.addLevel(
    grove(14401, [
      [-9, -15, 12, 1],
      [11, -12, 11, 1],
      [-11, -24, 13, 1],
      [0.1, -28, 14, 1],
      [14, -19, 14, 1],
    ]),
    122,
    0.061,
  )
  return new T.Group().add(levels, plants)
}
