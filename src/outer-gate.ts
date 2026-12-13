/**
 * Sarva Dharma pillar and outer court. The 2011 state is separate from
 * the relief gallery. See research/outer-gate.md and prem-pillar.
 */
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Forms, PI, random, shade, surface, texture, V } from './forms'
import { grove } from './grove'

const { sin, cos, abs, min, max, hypot } = Math
const position = 38
const height = 14 * 0.3048
const gate = -3.6
const left = -0.98,
  right = 0.9
// Lower step projects from (88,389) to the left frame edge near row 435.
// Shared local frame for the step nosings, sloping rail and walk boundary.
const stair = { x: -4.54, z: 2.59, a: Math.atan2(0.313, 0.95) }
const along = cos(stair.a),
  cross = sin(stair.a)
const panelLength = 0.906
const leaves = [
  { x: left + 0.061, angle: -79, side: 1 },
  { x: right - 0.134, angle: 82, side: -1 },
].map(({ x, angle, side }) => {
  const a = (angle * PI) / 180
  return { x, dx: side * panelLength * cos(a), dz: panelLength * sin(a), z: -3.96, a, side }
})

/** Local X, Z in the same frame as the sanctuary. Include door leaves and
 * the raised passage along the south side. A walking aisle remains on axis.
 */
export function pillarBlocked(x: number, z: number) {
  const q = z - position
  if (abs(x) < 0.89 && abs(q) < 0.895) return true
  if (abs(q + 3.815) < 0.397 && x > -6.95 && x < 9.38 && (x < left + 0.18 || x > right - 0.18)) return true
  for (const door of leaves) {
    const dx = x - door.x,
      dz = q - door.z
    const t = min(1, max(0, (dx * door.dx + dz * door.dz) / panelLength ** 2))
    if (hypot(dx - t * door.dx, dz - t * door.dz) < 0.215) return true
  }
  if (x < -6.304 && x > -7.196 && q > -4.13 && q < 3.733) return true
  if (x < -6.814 && x > -17.92 && q > -2.109 && q < 3.508) return true
  const dx = x - stair.x,
    dz = q - stair.z
  const t = dx * along + dz * cross,
    n = dz * along - dx * cross
  if (t > -2.255 && t < 2.874 && n < 1.429 && n > (t < -0.218 ? 0.671 : -0.265)) return true
  return false
}

type Stone = T.MeshStandardMaterial
function block(
  f: Forms,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.012,
) {
  const g = new RoundedBoxGeometry(w, h, d, 1, r)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const k = Math.floor((3 * i) / uv.count)
    uv.setXY(
      i,
      0.158 * x + (uv.getX(i) * (k === 0 ? d : w)) / 2.7,
      0.122 * y + (uv.getY(i) * (k === 1 ? d : h)) / 2.7,
    )
  }
  return f.add(g, m, x, y, z)
}
function stone(r: number, g: number, b: number, roughness = 0.864, bump = 0.0034) {
  const m = surface('granite', 0xffffff, roughness)
  m.color.setRGB(r, g, b)
  m.bumpMap = m.map
  m.bumpScale = bump
  return m
}
function drawn(f: Forms, m: T.Material, shape: T.Shape, z: number, depth: number, bevel = 0.005) {
  return f.add(
    new T.ExtrudeGeometry(shape, {
      depth,
      curveSegments: 12,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
    }),
    m,
    0,
    0,
    z,
  )
}
function plaque(f: Forms, m: T.Material, points: number[][], z: number, depth: number, bevel = 0.004) {
  const s = new T.Shape(points.map((p) => new T.Vector2(...p)))
  s.closePath()
  return drawn(f, m, s, z, depth, bevel)
}
function disk(
  f: Forms,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  d: number,
  segments = 36,
) {
  f.post(m, x, y, z, r, d, r, segments).rotation.x = PI / 2
}
function ring(f: Forms, m: T.Material, x: number, y: number, z: number, r: number, t: number) {
  f.add(new T.TorusGeometry(r, t, 7, 46), m, x, y, z)
}

/** The near face is turned a quarter turn to local +X. Runoff follows
 * the carved outlines and reaches the bottom of the shaft between the dots.
 */
function shaftStone() {
  const m = stone(3.29, 3.67, 4.33, 0.81, 0.0021)
  const mineral = texture('gneiss')
  m.onBeforeCompile = (shader) => {
    shader.uniforms.mineral = { value: mineral }
    shader.vertexShader =
      'varying vec3 shaft;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nshaft=position;')
    shader.fragmentShader =
      'uniform sampler2D mineral; varying vec3 shaft;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 face=vec2(shaft.x,shaft.y);
      float y=face.y;
      float x=face.x+.05;
      float grain=texture2D(map,face*vec2(1.52,.235)+vec2(.078,.83)).g;
      float streak=texture2D(map,face*vec2(.617,.103)).r;
      float foot=smoothstep(.01,.61,y+.13*grain);
      float spine=-.156+.079*sin(y*1.83)+.101*cos(y*.942);
      float a=abs(x+.167+.038*sin(y*3.4)+.071*grain);
      float b=abs(x+spine+.109*streak);
      float wet=1.34*exp(-18.*a)+.73*exp(-19.*b)+.27*exp(-6.5*abs(x));
      float brown=(.492+.81*(1.-smoothstep(.0,.44,y)))*(.64+.66*streak);
      float nearFace=smoothstep(.595,.636,shaft.z);
      vec3 dark=mix(vec3(.346,.267,.191),vec3(.499,.473,.431),foot);
      float visibleStain=clamp((wet+.12*streak)*(.43+brown)*nearFace,0.,1.);
      vec3 tint=mix(vec3(1.),dark,visibleStain);
      float track=abs(shaft.y-.892);
      if(track<.389) tint=mix(tint,vec3(1.),.45*smoothstep(.681,.718,shaft.z));
      tint*=1.0-.19*exp(-26.*abs(shaft.x-.311+.093*streak))*(1.-smoothstep(.1,.74,y));
      tint*=1.0-.16*exp(-25.*abs(shaft.x+.381+.083*streak))*(1.-smoothstep(.1,.91,y));
      // Darker, repeatedly wetted stone below the wheel. Only the top
      // branches and neck retain the lighter mineral face.
      float dry= .576+.204*smoothstep(.63,2.21,y)+.543*smoothstep(3.14,3.875,y);
      tint*=mix(1.,dry,nearFace);
      if(shaft.z>.654)tint*=mix(.921,1.193,smoothstep(1.18,1.839,y));
      vec3 grit=mix(texture2D(map,vMapUv).rgb,vec3(.233,.208,.165),.595);
      float flecks=texture2D(mineral,vec2(shaft.x+shaft.z,shaft.y)*.805).g;
      grit*=.926+.282*flecks;
      float inset=1.-smoothstep(.632,.662,shaft.z);
      float radius=length(vec2(x,y-.899));
      float contact=.46*exp(-18.*abs(radius-.36));
      contact+=.49*exp(-21.*abs(length(vec2(x,y-2.157))-.336));
      contact+=.336*exp(-20.*abs(length(vec2(x,y-3.476))-.337));
      diffuseColor.rgb*=grit*tint*(.91+.21*grain+.14*streak)*(.51+.49*foot)
        *(1.-contact*inset*nearFace);
    `,
      )
  }
  return m
}

function emblems(f: Forms, m: Stone) {
  const pale = stone(2.71, 3.02, 3.51, 0.724)
  const shadow = stone(0.75, 0.79, 0.846, 0.93)
  // Two complementary comma-shaped raised surfaces with a narrow joint.
  const x = -0.05,
    y = 0.899,
    r = 0.365
  disk(f, shadow, x, y, 0.654, r + 0.011, 0.038, 54)
  for (const s of [1, -1]) {
    const shape = new T.Shape()
    shape.moveTo(0, r)
    shape.bezierCurveTo(r * 0.55, r, r, 0.552 * r, r, 0)
    shape.bezierCurveTo(r, -0.552 * r, 0.55 * r, -r, 0, -r)
    shape.bezierCurveTo(0.675 * r, -r, 0.675 * r, 0, 0, 0)
    shape.bezierCurveTo(-0.675 * r, 0, -0.675 * r, r, 0, r)
    const face = drawn(f, m, shape, 0.684, 0.034, 0.008)
    face.position.set(x + s * 0.017, y, 0.684)
    face.rotation.z = s > 0 ? -0.34 : PI - 0.34
    const xx = x + s * 0.102,
      yy = y + s * 0.132
    disk(f, shadow, xx, yy, 0.726, 0.054, 0.009, 21)
    disk(f, s > 0 ? m : pale, xx, yy, 0.739, 0.044, 0.017, 21)
  }
  // Eight spokes with an outer rim and short tips beyond the rim.
  const hub = 2.157
  ring(f, shadow, x, hub, 0.651, 0.323, 0.028)
  ring(f, pale, x, hub, 0.678, 0.325, 0.024)
  disk(f, m, x, hub, 0.687, 0.097, 0.084)
  disk(f, pale, x, hub, 0.731, 0.051, 0.015)
  for (let j = 0; j < 8; j++) {
    const a = (2 * PI * j) / 8 + 0.082
    const pos = (t: number, d: number) => [x + t * cos(a), hub + t * sin(a), d]
    f.rod(m, pos(0.069, 0.685), pos(0.292, 0.666), 0.038, 0.012, 7)
    f.rod(pale, pos(0.29, 0.667), pos(0.364, 0.691), 0.014, 0.024, 7)
  }

  // Raised branching form, a round opening and two curved arms beneath.
  const crescent = new T.Shape()
  crescent.moveTo(-0.363, 3.531)
  crescent.bezierCurveTo(-0.53, 3.254, -0.281, 3.054, -0.089, 3.024)
  crescent.lineTo(-0.051, 3.087)
  crescent.bezierCurveTo(-0.348, 3.152, -0.399, 3.333, -0.363, 3.531)
  const arm = drawn(f, pale, crescent, 0.65, 0.052, 0.009)
  const second = arm.clone()
  second.geometry = arm.geometry.clone().scale(-1, 1, -1).translate(0, 0, 0.052)
  second.position.x = -0.1
  f.group.add(second)
  ring(f, m, x, 3.439, 0.665, 0.137, 0.021)
  plaque(
    f,
    pale,
    [
      [-0.078, 3.537],
      [-0.02, 3.537],
      [0.009, 3.227],
      [-0.05, 3.258],
      [-0.113, 3.227],
    ],
    0.67,
    0.043,
  )
  for (let j = -1; j <= 1; j++)
    f.ball(pale, x + j * 0.065, 3.01 + 0.018 * abs(j), 0.676, 0.037, 0.04, 0.034, 8)
  // Hand-drawn stem and lobed canopy, using a deterministic rough edge.
  const stem = new T.Shape()
  stem.moveTo(-0.119, 0.326)
  stem.bezierCurveTo(-0.58, 1.44, 0.089, 2.73, -0.201, 3.33)
  stem.bezierCurveTo(-0.306, 3.59, 0.003, 3.742, -0.146, 4.026)
  stem.lineTo(0.037, 4.035)
  stem.bezierCurveTo(0.063, 3.751, -0.271, 3.584, -0.135, 3.297)
  stem.bezierCurveTo(0.135, 2.665, -0.513, 1.451, -0.103, 0.327)
  drawn(f, m, stem, 0.633, 0.011, 0.004)
  f.rope(
    pale,
    [
      [-0.085, 3.275, 0.648],
      [-0.194, 3.486, 0.653],
      [-0.126, 3.746, 0.658],
      [-0.071, 3.959, 0.664],
      [-0.211, 4.093, 0.664],
    ],
    0.029,
  )
  f.rope(
    pale,
    [
      [-0.131, 3.705, 0.651],
      [-0.052, 3.91, 0.659],
      [0.117, 4.032, 0.667],
    ],
    0.023,
  )
  const canopy = new T.Shape()
  canopy.moveTo(-0.478, 3.924)
  canopy.bezierCurveTo(-0.355, 4.283, 0.282, 4.206, 0.39, 3.693)
  canopy.bezierCurveTo(0.28, 3.764, 0.142, 3.948, 0.036, 3.927)
  canopy.bezierCurveTo(-0.061, 4.008, -0.246, 4.047, -0.332, 3.938)
  canopy.lineTo(-0.478, 3.924)
  drawn(f, m, canopy, 0.643, 0.027, 0.009)
  const rnd = random(392)
  for (let j = 0; j < 151; j++) {
    const t = rnd() * 2 - 1,
      u = 0.398 * t - 0.044
    const h = 4.052 - 0.224 * t * t - 0.106 * t + 0.064 * (rnd() - 0.33)
    f.ball(
      j % 3 ? m : pale,
      u,
      h,
      0.676 + rnd() * 0.013,
      0.012 + 0.009 * rnd(),
      0.031,
      0.011,
      5,
    ).rotation.z = t * 0.96 + (rnd() - 0.5) * 0.48
  }
}

function stela() {
  const f = new Forms(),
    pale = shaftStone(),
    edge = stone(2.49, 2.754, 3.23)
  const body = new T.Shape()
  body.moveTo(-0.631, 0.028)
  body.lineTo(0.631, 0.028)
  body.lineTo(0.631, 3.72)
  body.bezierCurveTo(0.631, 4.005, 0.349, height - 0.012, 0, height - 0.012)
  body.bezierCurveTo(-0.349, height - 0.012, -0.631, 4.005, -0.631, 3.72)
  body.closePath()
  drawn(f, pale, body, -0.62, 1.24, 0.019)
  for (const sign of [-1, 1]) {
    f.rod(edge, [sign * 0.598, 0.29, 0.642], [sign * 0.598, 3.71, 0.642], 0.017, 0.018)
  }
  const rim = new T.CatmullRomCurve3(
    Array.from({ length: 15 }, (_, i) => {
      const a = (PI * i) / 14
      return new V(0.598 * cos(a), 3.71 + 0.517 * sin(a), 0.642)
    }),
  )
  f.add(new T.TubeGeometry(rim, 28, 0.018, 6), edge)
  f.rope(
    edge,
    [
      [-0.591, 0.302, 0.643],
      [-0.21, 0.313, 0.644],
      [-0.044, 0.379, 0.644],
      [0.165, 0.303, 0.644],
      [0.59, 0.3, 0.645],
    ],
    0.013,
  )
  const indent = stone(0.317, 0.291, 0.239)
  for (let j = 0; j < 12; j++)
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + (j % 2) * 0.785
      f.ball(
        indent,
        (j - 5.5) * 0.096 + 0.023 * cos(a),
        0.155 + 0.026 * sin(a),
        0.639,
        0.01,
        0.012,
        0.005,
        4,
      )
    }
  emblems(f, pale)
  const g = f.finish()
  g.rotation.y = PI / 2
  const assembly = new T.Group()
  assembly.add(g)
  // The narrow return is only weakly resolved. Describe visible arcs and
  // ridges and leave the two unseen faces undecorated.
  const flank = new Forms()
  const m = stone(2.12, 2.31, 2.51)
  for (const sign of [-1, 1]) {
    flank.rod(m, [sign * 0.569, 0.307, 0.646], [sign * 0.569, 3.652, 0.646], 0.013)
  }
  flank.rope(
    m,
    [
      [-0.368, 3.26, 0.658],
      [-0.245, 3.486, 0.658],
      [0.084, 3.612, 0.658],
      [0.421, 3.535, 0.658],
    ],
    0.023,
  )
  for (let i = 0; i < 7; i++) {
    const a = i * 0.354 + 0.666
    flank.rod(
      edge,
      [0.35 * cos(a), 3.31 + 0.38 * sin(a), 0.659],
      [0.5 * cos(a), 3.31 + 0.525 * sin(a), 0.659],
      0.019,
      0.008,
    )
  }
  flank.rope(
    m,
    [
      [-0.213, 2.53, 0.659],
      [0.112, 2.976, 0.659],
      [0.279, 3.44, 0.659],
    ],
    0.031,
  )
  flank.rope(
    m,
    [
      [-0.325, 2.016, 0.657],
      [-0.189, 1.772, 0.657],
      [0.172, 1.652, 0.657],
      [0.407, 1.815, 0.657],
    ],
    0.017,
  )
  flank.rod(m, [-0.269, 0.995, 0.656], [0.276, 1.201, 0.656], 0.032, 0.024)
  flank.rod(m, [0.016, 0.359, 0.655], [0.033, 1.36, 0.655], 0.041, 0.021)
  flank.rod(m, [-0.39, 0.346, 0.656], [0.389, 0.351, 0.656], 0.02)
  const brass = surface('', 0xc7a16f, 0.398, 0.123)
  // Small, irregular flame-like silhouette at the summit.
  for (const [x, z, h, bend] of [
    [0.392, 0.179, 0.247, -0.49],
    [0.453, 0.153, 0.32, 0.06],
    [0.516, 0.091, 0.218, 0.49],
  ]) {
    const flicker = flank.lathe(
      brass,
      x,
      height - 0.059,
      z,
      [
        [0, 0],
        [0.069, 0.021],
        [0.097, h * 0.312],
        [0.082, h * 0.62],
        [0.048, h * 0.786],
        [0.024, h * 0.927],
        [0.006, h],
      ],
      13,
    )
    flicker.rotation.x = bend
    flicker.rotation.z = -0.243
    flicker.scale.z = 0.613
  }
  assembly.add(flank.finish())
  return assembly
}

function doors() {
  const group = new T.Group()
  const timber = surface('bark', 0xffd3ac, 0.676),
    frame = surface('bark', 0xffc889, 0.606)
  timber.color.multiplyScalar(2.94)
  frame.color.multiplyScalar(3.336)
  const recess = surface('bark', 0xbf9e7d, 0.815)
  const inlay = surface('bark', 0xffdb92, 0.577)
  inlay.color.multiplyScalar(1.39)
  for (const material of [timber, frame, recess, inlay]) {
    material.bumpMap = material.map
    material.bumpScale = 0.0022
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec3 timber=texture2D(map,vMapUv).rgb;
        float ring=texture2D(map,vMapUv*vec2(4.6,.71)).r;
        timber*=.929+.37*ring;
        vec3 diffuse=vec3(.159,.127,.093);
        diffuseColor.rgb*=mix(diffuse,timber,.47);
      `,
      )
    }
  }
  const pintle = surface('', 0x694020, 0.438, 0.37)
  const anchors = new Forms()
  for (const { x, z, side, a } of leaves) {
    const sy = side > 0 ? 0.986 : 0.936,
      by = side > 0 ? 0.013 : 0.043
    const f = new Forms(),
      u = (side * panelLength) / 2
    block(f, timber, u, 1.588, 0, panelLength, 2.99, 0.085, 0.018)
    for (const sign of [-1, 1]) {
      block(f, frame, u + sign * 0.424, 1.587, 0.046, 0.044, 2.95, 0.03, 0.005)
      block(f, recess, u + sign * 0.448, 1.587, 0.019, 0.014, 2.974, 0.037, 0.003)
    }
    for (const j of [0, 1, 2]) {
      const y = 0.669 + j * 0.915
      block(f, recess, u, y, 0.047, 0.663, 0.624, 0.031)
      for (const sign of [-1, 1]) {
        block(f, frame, u + sign * 0.325, y, 0.074, 0.042, 0.666, 0.04, 0.006)
        block(f, frame, u, y + sign * 0.303, 0.074, 0.649, 0.038, 0.04, 0.006)
        f.box(inlay, u + 0.099 * sign, y, 0.067, 0.021, 0.568, 0.038)
        f.box(inlay, u, y + sign * 0.09, 0.067, 0.59, 0.02, 0.038)
      }
      // Three framed registers per leaf. The photograph resolves a grid of
      // small carved cells, but cannot resolve individual narrative figures.
      for (let k = 0; k < 9; k++) {
        const px = u + ((k % 3) - 1) * 0.199,
          py = y + (Math.floor(k / 3) - 1) * 0.174
        f.box(timber, px, py, 0.063, 0.151, 0.137, 0.021)
        f.box(inlay, px, py, 0.081, 0.089, 0.087, 0.023).rotation.z = 0.785
        f.ball(frame, px, py, 0.098, 0.039, 0.039, 0.019, 6)
        f.box(frame, px, py - 0.037, 0.082, 0.107, 0.012, 0.018)
      }
    }
    for (const y of [0.224, 1.533, 2.904]) {
      const jamb = side > 0 ? left : right
      anchors.box(pintle, (x + jamb) * 0.5, by + sy * y, z, abs(x - jamb) + 0.046, 0.088, 0.045)
      f.post(pintle, 0, y, 0.003, 0.047, 0.158, 0.043, 10)
      f.box(pintle, 0.089 * side, y, 0.062, 0.161, 0.059, 0.031)
    }
    const leaf = f.finish()
    leaf.rotation.y = -side * a
    leaf.scale.y = sy
    leaf.position.set(x, by, z)
    group.add(leaf)
  }
  group.add(anchors.finish())
  return group
}

function entrance() {
  const f = new Forms()
  const slate = stone(0.844, 0.896, 1.055, 0.92, 0.0066)
  const granite = stone(1.136, 1.132, 1.34, 0.846, 0.005)
  const dark = stone(0.465, 0.495, 0.51),
    glint = stone(1.47, 1.498, 1.651)
  const edge = stone(0.69, 0.641, 0.603)
  const rng = random(20110629)
  // Masonry enclosure, slightly recessed from the frame. Keep only the
  // portion that forms a visible boundary of the court.
  for (const [a, b] of [
    [-6.82, -1.557],
    [1.483, 9.133],
  ]) {
    f.box(edge, (a + b) * 0.5, 1.85, gate - 0.302, b - a, 3.704, 0.182)
    for (let k = 0; k < 8; k++) {
      const n = Math.ceil((b - a) / 1.21)
      let x = a
      for (let i = 0; i < n; i++) {
        const next = i === n - 1 ? b : a + ((b - a) * (i + 1 + (rng() - 0.5) * 0.364)) / n
        f.box(
          rng() < 0.25 ? granite : slate,
          (x + next) * 0.5,
          0.238 + 0.462 * k,
          gate - 0.247,
          next - x - 0.008,
          0.454,
          0.264 + 0.024 * rng(),
          2.063,
        )
        x = next
      }
    }
  }
  // Each projected step returns across both jambs and the lintel.
  const u = (left + right) * 0.5
  const stepped = (
    width: number,
    top: number,
    z: number,
    depth: number,
    amount: number,
    m: Stone,
    r = 0.007,
  ) => {
    for (const side of [-1, 1]) {
      block(f, m, u + side * (width + amount * 0.5), (top + 0.008) * 0.5, z, amount, top + 0.034, depth, r)
    }
    block(f, m, u, top + amount * 0.5, z, 2 * (width + amount), amount, depth, r)
  }
  stepped(0.94, 3.13, gate - 0.315, 0.24, 0.612, slate)
  for (const [t, w, z, d, m] of [
    [0, 0.059, -0.32, 0.179, dark],
    [0.059, 0.067, -0.247, 0.196, granite],
    [0.126, 0.018, -0.208, 0.173, edge],
    [0.144, 0.068, -0.188, 0.178, slate],
    [0.212, 0.042, -0.137, 0.174, glint],
    [0.254, 0.103, -0.133, 0.184, granite],
    [0.357, 0.059, -0.115, 0.182, glint],
    [0.416, 0.063, -0.092, 0.178, edge],
    [0.479, 0.075, -0.072, 0.225, granite],
    [0.554, 0.065, -0.047, 0.238, slate],
  ] as const)
    stepped(0.94 + t, 3.13 + t * 1.11, gate + z, d, w, m)
  block(f, granite, u, 0.053, gate - 0.183, 1.89, 0.086, 0.576)
  // A slender twisted inner roll follows the opening.
  for (const s of [-1, 1]) {
    for (const phase of [0, PI]) {
      const points = Array.from({ length: 104 }, (_, i) => {
        const t = i / 103
        return new V(
          u + s * 0.949 + 0.018 * cos(38 * PI * t + phase),
          0.118 + 2.973 * t,
          gate - 0.201 + 0.018 * sin(38 * PI * t + phase),
        )
      })
      f.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 126, 0.011, 5), phase ? glint : granite)
    }
    // Low crest with rounded, stepped shoulders, read against the sky.
    const shape = new T.Shape()
    shape.moveTo(-0.326, -0.05)
    shape.lineTo(-0.324, 0.047)
    shape.quadraticCurveTo(-0.291, 0.09, -0.245, 0.108)
    shape.bezierCurveTo(-0.149, 0.112, -0.137, 0.271, 0.043, 0.269)
    shape.quadraticCurveTo(0.256, 0.266, 0.276, 0.113)
    shape.lineTo(0.316, -0.046)
    shape.closePath()
    const cap = drawn(f, granite, shape, gate - 0.197, 0.224, 0.013)
    cap.position.set(u + s * 1.254, 3.786, gate - 0.207)
    f.rope(
      slate,
      [
        [u + s * 1.028, 3.798, gate + 0.018],
        [u + s * 1.182, 3.871, gate + 0.023],
        [u + s * 1.317, 3.992, gate + 0.027],
        [u + s * 1.441, 3.91, gate + 0.02],
      ],
      0.023,
    )
  }
  const result = f.finish()
  result.add(doors())
  return result
}

function paving() {
  const stonework = stone(1.887, 2.051, 2.417, 0.846, 0.001)
  stonework.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 court;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncourt=position;')
    shader.fragmentShader =
      'varying vec3 court;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p=court.xz;
      vec2 slabs=(p+vec2(.244,.071))/vec2(.778,.612);
      vec2 f=abs(fract(slabs)-.5);
      float edge=.5-max(f.x,f.y);
      float width=max(fwidth(slabs).x,fwidth(slabs).y);
      float seam=1.-smoothstep(.002,.007+min(.034,width),edge);
      float val=fract(52.982*.027*floor(slabs.x)+24.17*floor(slabs.y));
      vec3 aggregate=texture2D(map,p*.412+.39*val).rgb;
      vec3 scuff=texture2D(map,p*.173).rgb;
      vec2 d=max(abs(p)-.643,vec2(0.));
      float dark=1.-.55*exp(-length(d)*3.7)-.39*exp(-abs(p.y+3.722)*3.39);
      diffuseColor.rgb*=mix(mix(aggregate,scuff,.32),vec3(.219,.20,.173),.36)*(.796+.315*val)*dark*(1.-.42*seam);
    `,
      )
  }
  const f = new Forms()
  f.box(stonework, 1.03, -0.056, 2.58, 16.02, 0.155, 13.24, 3.74)
  // The drainage run departs slightly from the paving grid.
  const drain = surface('', 0x72777c, 0.729, 0.151),
    slot = surface('', 0x161311)
  const dx = 16,
    dz = 2.388
  const d = hypot(dx, dz),
    angle = Math.atan2(dz, dx)
  f.box(drain, 1.02, 0.023, 2.302, d, 0.015, 0.208).rotation.y = -angle
  f.box(slot, 1.02, 0.029, 2.302, d, 0.009, 0.042).rotation.y = -angle
  for (let j = 0; j < 252; j++) {
    const t = (j + 0.5) / 252 - 0.5
    f.box(drain, 1.02 + t * dx, 0.033, 2.302 + t * dz, 0.023, 0.007, 0.05).rotation.y = -angle
  }
  return f.finish()
}

// Three treads terminate partway along the stone balustrade. The first
// tread is broad, with the two upper nosings set progressively closer.
function stairRun(light: Stone, coarse = false) {
  const f = new Forms(),
    ash = stone(1.792, 2.045, 2.281)
  if (!coarse) {
    for (const [front, top] of [
      [0, 0.16],
      [0.487, 0.322],
      [0.759, 0.462],
    ]) {
      const depth = 0.996 - front
      block(f, ash, 1.315, (top + 0.012) / 2, front + depth / 2, 2.63, top - 0.012, depth, 0.012)
      block(f, ash, 1.315, top - 0.023, front, 2.645, 0.046, 0.062, 0.007)
    }
  }
  const ledge = -2.011,
    span = 4.641
  f.box(ashWall(), ledge + span / 2, 0.421, 1.058, span, 0.838, 0.276)
  if (!coarse) {
    for (let j = 0; j < 7; j++) {
      block(f, light, ledge + 0.044 + (j * (span - 0.093)) / 6, 1.342, 1.046, 0.141, 1.032, 0.152)
    }
    for (let j = 0; j < 3; j++) {
      block(f, light, ledge + span / 2, 1.136 + j * 0.259, 1.046, span, 0.121, 0.105)
    }
  } else f.box(light, ledge + span / 2, 1.222, 1.046, span, 0.789, 0.129)
  const result = f.finish()
  for (const mesh of result.children as T.Mesh[]) {
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.7) pos.setY(i, pos.getY(i) + 0.112 * (pos.getX(i) - ledge))
    }
  }
  result.rotation.y = -stair.a
  result.position.set(stair.x, 0, stair.z)
  return result
}

// The 2011 view resolves the dark serpentine fringe on the nearest pier.
// An independent detail photograph suggests tubular metalwork and broad tips.
// Their exact number and the relationship of the two photographs are unknown.
function canopyFringe(f: Forms, x: number, z: number, h: number) {
  const metal = surface('', 0x49494e, 0.49, 0.219)
  const rng = random(89473)
  for (let i = 0; i < 22; i++) {
    const a = ((2 * i + 1) * PI) / 22
    const dx = cos(a),
      dz = sin(a),
      side = max(abs(dx), abs(dz))
    const radius = 0.428 / side
    const length = 0.565 + 0.327 * rng()
    const tip = length - 0.061 - 0.105 * rng()
    const point = (r: number, y: number, s = 0) => new V(x + r * dx - s * dz, h + y, z + r * dz + s * dx)
    const curve = new T.CatmullRomCurve3([
      point(radius + 0.01, 0.041),
      point(radius + 0.027, -0.186, 0.034),
      point(radius + 0.01, -length * 0.72, -0.031),
      point(radius + 0.039, -length),
      point(radius + 0.158, -length - 0.093, 0.091),
      point(radius + 0.273, -tip - 0.079, 0.067),
      point(radius + 0.301, -tip, 0.078),
    ])
    f.add(new T.TubeGeometry(curve, 43, 0.011, 6), metal)
    const base = point(radius + 0.301, -tip, 0.078)
    // An oval cross section widens, curves forward and rolls over at the lip.
    const cap = f.lathe(
      metal,
      base.x,
      base.y - 0.016,
      base.z,
      [
        [0.012, 0],
        [0.018, 0.036],
        [0.034, 0.075],
        [0.044, 0.087],
        [0.052, 0.091],
        [0.054, 0.096],
        [0.044, 0.1],
        [0.009, 0.094],
        [0, 0.093],
      ],
      11,
    )
    const p = cap.geometry.attributes.position
    for (let j = 0; j < p.count; j++) {
      const u = p.getY(j) * 10
      p.setZ(j, p.getZ(j) * 0.491 + 0.044 * u * u * u)
      p.setY(j, p.getY(j) - 0.021 * u * u * u * u)
    }
    cap.geometry.computeVertexNormals()
    cap.rotation.y = PI / 2 - a + 0.61 * (rng() - 0.5)
    cap.rotation.z = 0.48 * (rng() - 0.5)
  }
}

function coveredPassage() {
  const f = new Forms()
  const light = stone(3.91, 4.497, 5.115, 0.829, 0.00077),
    shadow = stone(1.16, 1.327, 1.585)
  light.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 flecks=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=mix(vec3(.225,.205,.164),flecks,.287);
    `,
    )
  }
  const posts = stone(2.43, 2.664, 3.126, 0.717)
  const edge = stone(1.579, 1.63, 1.943)
  const pale = surface('clay', 0xffebd2)
  pale.color.multiplyScalar(1.442)
  const truss = surface('bark', 0x836453)
  // Boundary, low solid plinth and horizontal stone bars.
  const back = -6.779
  f.box(shadow, back, 0.382, -0.528, 0.377, 0.791, 6.914, 1.301)
  block(f, edge, back, 0.801, -0.53, 0.429, 0.072, 6.91)
  for (let j = 0; j <= 4; j++) {
    const z = 2.89 - 1.59 * j
    block(f, posts, back, 1.173, z, 0.353, 0.811, 0.346)
    block(f, edge, back, 1.565, z, 0.333, 0.127, 0.321)
  }
  for (let j = 0; j < 3; j++) {
    block(f, edge, back, 1.002 + j * 0.225, -0.302, 0.163, 0.143, 6.405)
  }
  const y = 4.57
  // A run of three bays is visible in recession. Keep the exterior open
  // beyond the final post and avoid reconstructing the hidden destination.
  f.box(shadow, -12.17, 0.362, 0.708, 10.68, 0.684, 5.073)
  f.box(light, -12.17, (y + 0.678) / 2, -1.746, 10.728, y - 0.656, 0.26)
  for (let j = 0; j < 4; j++) {
    const x = -7.218 - j * 3.287
    block(f, j === 0 ? light : posts, x, (y + 0.725) / 2, 2.688, 0.744, y - 0.701, 0.75, 0.017)
    if (j < 2) canopyFringe(f, x, 2.688, y - 0.057)
    f.box(shadow, x, 0.854, 2.688, 0.787, 0.582, 0.815)
    f.box(edge, x, y - 0.042, 0.693, 0.115, 0.114, 5.026)
  }
  block(f, shadow, -12.137, y + 0.103, 0.671, 11.079, 0.219, 5.175, 0.017)
  f.box(pale, -12.141, y + 0.005, 0.679, 10.986, 0.082, 5.036, 3.49)
  for (let j = 0; j < 23; j++) f.box(truss, -6.704 - j * 0.496, y - 0.033, 0.691, 0.03, 0.041, 5.041)
  for (let j = 0; j < 10; j++) f.box(truss, -12.134, y - 0.038, 2.994 - j * 0.513, 10.936, 0.041, 0.03)
  const result = f.finish()
  for (const piece of result.children as T.Mesh[]) {
    const pos = piece.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      if (y > 2.68) pos.setY(i, y - 0.092 * (pos.getZ(i) - 0.664) * min(1, (y - 2.68) / 0.35))
    }
  }
  result.add(stairRun(light))
  return result
}
function ashWall() {
  return stone(1.619, 1.682, 1.89)
}

// Below roof scale, retain the gate, opening, rounded stone and covered
// passage. Suppress the individual curls, panels and the grating.
function distantCourt() {
  const f = new Forms()
  const pale = stone(3.24, 3.55, 3.98),
    slate = stone(0.97, 0.97, 1.119),
    wall = stone(1.947, 2.149, 2.436)
  f.box(pale, 0, 1.873, 0, 1.28, 3.746, 1.3)
  f.post(pale, 0, 3.735, 0, 0.6, 1.28, 0.6, 12).rotation.z = PI / 2
  f.box(slate, -3.893, 1.85, gate - 0.247, 5.84, 3.7, 0.284)
  f.box(slate, 5.016, 1.85, gate - 0.247, 8.232, 3.7, 0.284)
  f.box(slate, -0.04, 3.42, gate - 0.247, 1.89, 0.579, 0.284)
  f.box(wall, 1.03, -0.056, 2.58, 16.02, 0.155, 13.24, 3.74)
  f.box(wall, -6.779, 0.745, -0.37, 0.377, 1.49, 7.23)
  f.box(wall, -12.17, 0.362, 0.708, 10.68, 0.684, 5.073)
  f.box(pale, -12.17, 2.534, -1.746, 10.728, 3.87, 0.26)
  for (let j = 0; j < 4; j++) f.box(pale, -7.218 - j * 3.287, 2.539, 2.688, 0.744, 3.818, 0.75)
  f.box(wall, -12.137, 4.667, 0.671, 11.079, 0.318, 5.175).rotation.x = 0.092
  return f.finish().add(stairRun(pale, true))
}

export function stambha() {
  const assembly = new T.Group()
  const close = new T.Group(),
    lod = new T.LOD()
  lod.addLevel(close, 0)
  lod.addLevel(distantCourt(), 78, 0.06)
  assembly.add(lod)
  assembly.name = 'Sarva Dharma pillar and outer court'
  assembly.position.z = position
  close.add(stela(), entrance(), paving(), coveredPassage())
  close.add(shade(0, 0, 3.469, 3.375, 0.598, 0.024), shade(-6.1, 0.173, 4.389, 8.491, 0.451, 0.024))
  // Palm crowns behind the rail and a broadleaf crown beyond the last bay.
  assembly.add(
    grove(2946, [
      [-16.66, 5.85, 5.85, 1],
      [-19.38, 7.62, 6.18, 1],
      [-21.72, 1.947, 5.883],
      [-17.753, 5.165, 6.107, 1],
      [-21.836, 2.28, 4.811],
      [-19.512, 6.476, 4.325],
    ]),
  )
  return assembly
}
