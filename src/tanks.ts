/** Exterior volume and evidence-limited sight lines into the two baths.
 * All dimensions below use the waterline as zero. See research/tanks.md.
 */
import * as T from 'three'
import { Forms, PI, random, surface, tile } from './forms'
import { chandraOpening, suryaOpening } from './tank-openings'
import { cascade, tankWater } from './tank-water'

const { cos, sin, abs } = Math

// Broken edges and a shallow chisel relief. Keep the back of each facing
// open against a continuous recessed joint coloured support.
function face(w: number, h: number, solar: boolean, rng: () => number) {
  const g = new T.PlaneGeometry(w, h, 14, 10)
  const { position: p, uv } = g.attributes
  const tint = new Float32Array(p.count * 3)
  const u = rng() * 5,
    v = rng() * 3,
    light = 0.78 + 0.39 * rng()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const side = abs(x) > w * 0.499 || abs(y) > h * 0.499
    const bevel = side ? 0.034 + rng() * 0.043 : 0.0
    p.setXYZ(
      i,
      x + (rng() - 0.5) * (side ? 0.047 : 0.061),
      y + (rng() - 0.5) * (side ? 0.041 : 0.061),
      0.093 - bevel + (rng() - 0.5) * (solar ? 0.017 : 0.047) + 0.017 * sin(6 * x + v) * cos(2 * y + u),
    )
    uv.setXY(i, x * 0.51 + u, y * 0.55 + v)
    const j = light * (side ? 0.63 : 0.92 + rng() * 0.16) * (0.84 + 0.16 * (y / h + 0.5))
    tint.set([j, j, j], 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(tint, 3))
  g.computeVertexNormals()
  return g
}

function tankMasonry(solar: boolean) {
  const m = surface('granite', solar ? 0xf6ecf0 : 0xffe7d3, 0.89)
  m.vertexColors = true
  m.color.multiplyScalar(solar ? 2.69 : 5.01)
  m.bumpMap = m.map
  m.bumpScale = 0.029
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 blockP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nblockP=position;')
    shader.fragmentShader =
      (solar ? '#define SUN_TANK\n' : '') +
      'varying vec3 blockP;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 p=blockP;
      float u=p.x+.97*p.z;
      vec3 speckle=texture2D(map,vec2(u,p.y)*1.61).rgb;
      float wash=texture2D(map,vec2(u*.35,p.y*.083)).g;
      float wet=1.-smoothstep(.11,.53,p.y+speckle.g*.38);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.41,.42,.37),wet)*(.74+.94*speckle);
      #ifdef SUN_TANK
        float groove=abs(fract(u*8.8+wash*.14)-.5);
        float ridges=1.-smoothstep(.06,.18,groove);
        diffuseColor.rgb*=(.83+.35*ridges)*(.81+.81*wash);
        float under=1.-smoothstep(1.96,2.31,abs(p.x+.39));
        #if NUM_DIR_LIGHTS>0
          float sunHigh=smoothstep(.89,.987,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)
             *smoothstep(.48,1.43,directionalLights[0].color.r);
          float bounce=(.43+.57*smoothstep(1.,6.7,p.y))*(1.-sunHigh);
          diffuseColor.rgb*=vec3(1.,1.02,1.1)+vec3(1.1,1.21,1.62)*bounce;
        #endif
        diffuseColor.rgb*=mix(vec3(1.),vec3(.047,.112,.11),under*(1.-smoothstep(-5.,-4.65,p.z)));
      #else
        float wallLight=smoothstep(-8.4,-5.03,p.x+.26*sin(p.y));
        float poolLight=smoothstep(-10.5,-6.,p.z);
        float spot=exp(-.24*(p.x+5.9)*(p.x+5.9)-.35*(p.y-2.37)*(p.y-2.37));
        diffuseColor.rgb*=(.069+wallLight+.13*poolLight+2.12*spot)*(.59+1.47*wash)*vec3(1.,.94,.88);
        float corner=smoothstep(-8.31,-7.75,p.x);
        diffuseColor.rgb*=mix(vec3(.381,.356,.228),vec3(1.),corner);
      #endif
    `,
      )
  }
  m.customProgramCacheKey = () => (solar ? 'sun-knapped' : 'moon-knapped')
  return m
}

function walls(f: Forms, solar: boolean) {
  const rng = random(solar ? 7318 : 864)
  const opening = solar ? suryaOpening : chandraOpening
  const { y: half, z: wall, w: lip } = opening.edges
  const block = tankMasonry(solar)
  const joints = surface('granite', solar ? 0xc1907a : 0xf4b48b)
  joints.color.multiplyScalar(solar ? 1.53 : 2.78)
  const shadedJoint = solar ? joints : surface('granite', 0x774e2b)
  const line = surface('basalt', 0xb87058)
  const heights = solar ? [0.38, 2.52, 4.73, 6.95, 8.51, 9.01] : [0.32, 1.66, 2.89, 4.18, 5.75, 7.66]
  function wallRow(x: number, z: number, length: number, yaw: number) {
    const c = cos(yaw),
      s = sin(yaw),
      height = heights.at(-1)!
    f.box(
      x < -7 ? shadedJoint : joints,
      x - 0.136 * s,
      height * 0.5 - 0.83,
      z - 0.136 * c,
      length + 0.06,
      height + 1.66,
      0.28,
      2.91,
    ).rotation.y = yaw
    f.box(line, x + 0.125 * s, 0.026, z + 0.125 * c, length, 0.126, 0.11).rotation.y = yaw
    for (let row = 0; row < heights.length; row++) {
      const lo = row ? heights[row - 1] : 0.094,
        hi = heights[row]
      let u = -length * 0.5
      while (u < length * 0.5 - 0.02) {
        let w = (solar ? 3.76 : 2.06) * (0.74 + rng() * 0.57)
        if (!solar && yaw === 0 && row === 1 && u < -0.5) w = u < -6.8 ? 2.12 : u < -4.5 ? 2.03 : 2.44
        if (length * 0.5 - u - w < (solar ? 1.78 : 0.91)) w = length * 0.5 - u
        const d = u + w * 0.5
        const g = face(w - 0.039, hi - lo - 0.036, solar, rng)
        f.add(g, block, x + c * d, 0.5 * (lo + hi), z - s * d).rotation.y = yaw
        u += w
      }
    }
  }
  wallRow(0, wall, half * 2, 0)
  for (const s of [-1, 1]) wallRow(half * s, (wall + lip) * 0.5, lip - wall, -s * PI * 0.5)
}

// Above and below the surface, the same tread geometry continues. Daylight
// varies with the scene directional light. The location of a warm opening
// in the high view and the slatted shadow pattern are image-based estimates.
function stairMaterial(solar: boolean) {
  const mat = surface('granite', solar ? 0xf8f5ff : 0xe4d6b8, 0.73)
  mat.color.multiplyScalar(solar ? 2.89 : 4.31)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 ledge;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nledge=position;')
    shader.fragmentShader =
      (solar ? '#define SOLAR_PAVING\n' : '') +
      'varying vec3 ledge;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec3 p=ledge;
      float w=texture2D(map,p.xz*.38).r;
      float edge=smoothstep(.0,.019,abs(fract(p.x*.56+floor(p.y/.19)*.13)-.5));
      diffuseColor.rgb*=(.73+w*.97)*(.66+.34*edge);
      #ifdef SOLAR_PAVING
        float submerged=1.-smoothstep(-.04,.20,p.y);
        float sunHigh=0.;
        #if NUM_DIR_LIGHTS>0
          sunHigh=smoothstep(.89,.987,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)
             *smoothstep(.48,1.43,directionalLights[0].color.r);
        #endif
        vec3 pool=mix(vec3(.049,.238,.24),vec3(.27,.147,.042),sunHigh*(1.-smoothstep(3.62,4.42,p.z)));
        diffuseColor.rgb*=mix(vec3(.84,.90,1.),pool,submerged);
        diffuseColor.rgb*=1.+.23*(1.-sunHigh);
        float stoneLip=1.-smoothstep(.004,.021,abs(fract((p.z-6.96)/.270526)-.06));
        diffuseColor.rgb*=1.-.15*stoneLip*step(.01,p.y);
        diffuseColor.rgb*=.55+.45*smoothstep(.71,2.49,length(p.xz-vec2(-.21,8.55)));
      #else
        float shallow=smoothstep(-6.14,-5.59,p.z);
        vec3 shade=mix(vec3(.16,.13,.085),vec3(.44,.48,.25),shallow);
        diffuseColor.rgb*=mix(shade,vec3(.65,.43,.309),smoothstep(-.035,.12,p.y));
        diffuseColor.rgb*=.92+.22*sin(p.x*.56);
        float tread=abs(fract((p.z+4.54)/.35263)-.012);
        diffuseColor.rgb*=1.+.61*step(0.,p.y)*(1.-smoothstep(.009,.043,tread));
        float ribbon=(1.-smoothstep(.028,.131,abs(p.z+4.31)))*smoothstep(-4.84,-3.27,p.x);
        diffuseColor.rgb+=ribbon*vec3(.73,.48,.23)*(.86+1.31*w);
      #endif
      `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
      #include <lights_fragment_end>
      #if defined(SOLAR_PAVING) && NUM_DIR_LIGHTS>0
        float beam=smoothstep(-5.44,-3.84,p.x-.08*p.z)*(1.-smoothstep(5.65,8.13,p.x));
        beam+=.67*(1.-smoothstep(.18,.73,abs(p.x+11.99)));
        float shade=1.-smoothstep(.016,.095,abs(fract(.71*p.z+.12*p.x)-.5));
        shade+=1.-smoothstep(.017,.087,abs(fract(.57*p.x-.08*p.z)-.5));
        float flicker=1.-smoothstep(.01,.15,abs(sin(11.*p.x+4.*sin(p.z*6.))+cos(9.51*p.z+3.*cos(4.1*p.x))));
        float aperture=smoothstep(1.36,2.14,distance(p.xz,vec2(3.13,1.4)));
        float energy=beam*sunHigh*max(.14,1.-shade*.67)*(.86+.71*flicker)*aperture;
        energy+=.19*sunHigh*smoothstep(7.9,10.8,p.z)*max(.25,1.-shade*.5);
        energy*=mix(1.34,.45,step(0.,p.y));
        // Strong shaft along the lower steps in the steep daylight view.
        float band=smoothstep(3.73,4.41,p.z)*(1.-smoothstep(8.61,10.86,p.z));
        float wash=band*beam*sunHigh*max(.082,1.-shade*.87);
        wash*=smoothstep(-7.,-5.,p.x)*mix(.42,1.,smoothstep(-.026,.0,p.y));
        reflectedLight.indirectDiffuse+=directionalLights[0].color*vec3(.69,.74,.657)*wash*(1.11+.6*flicker);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*energy*.47;
      #endif
      `,
        )
  }
  mat.customProgramCacheKey = () => (solar ? 'bright-treads' : 'sepia-treads')
  return mat
}

function steps(f: Forms, solar: boolean) {
  const stone = stairMaterial(solar)
  const { y: half, z: wall, w: lip } = (solar ? suryaOpening : chandraOpening).edges
  const depth = solar ? 1.52 : 1.49
  const start = solar ? 6.96 : -4.54
  f.box(stone, 0, -depth - 0.11, 0.5 * (wall + lip), half * 2, 0.22, lip - wall, 2.9)
  const count = solar ? 8 : 6
  for (let i = 0; i < count; i++) {
    const run = solar ? 0.345 : 0.244,
      h = (depth * (i + 1)) / (count + 1)
    const z = (solar ? start : -5.71) - (count - i - 0.5) * run
    f.box(stone, 0, -depth + h * 0.5, z, half * 2, h, run + 0.005, 2.24)
  }
  if (!solar) f.box(stone, 0, -0.762, -5.12, half * 2, 1.42, 1.182, 2.21)
  const n = solar ? 38 : 19,
    rise = solar ? 7.06 : 2.25,
    run = (lip - start) / n
  const edge = surface('basalt', solar ? 0xa8b6ba : 0xbd9476)
  for (let i = 0; i < n; i++) {
    const height = ((i + 1) * rise) / n,
      z = start + (i + 0.5) * run
    f.box(stone, 0, height * 0.5 - 0.09, z, half * 2, height + 0.18, run + 0.004, 2.58)
    f.box(edge, 0, height - 0.066, z - 0.5 * run, half * 2, 0.012, 0.011, 2.86)
  }
}

function linga(f: Forms, solar: boolean, x: number, z: number) {
  const metal = surface('basalt', solar ? 0x558284 : 0x594834, 0.35, 0.31)
  const highlight = surface('', solar ? 0x829c96 : 0x8e764e, 0.3, 0.39)
  const y = solar ? -1.52 : -1.49
  f.post(metal, x, y + 0.42, z, 0.53, 0.84, 0.51, 28)
  f.post(metal, x, y + 0.88, z, 0.74, 0.15, 0.69, 40)
  f.box(metal, x + 0.59, y + 0.892, z, 0.89, 0.129, 0.26)
  f.post(highlight, x, y + 0.982, z, 0.705, 0.047, 0.738, 40)
  f.post(metal, x, y + 1.019, z, 0.605, 0.034, 0.629, 40)
  f.box(metal, x, y + 0.18, z, 1.36, 0.36, 1.36)
  f.lathe(
    highlight,
    x,
    y,
    z,
    [
      [0.247, 0.99],
      [0.247, 1.164],
      [0.221, 1.26],
      [0.164, 1.316],
      [0.079, 1.342],
      [0, 1.351],
    ],
    32,
  )
}

// Slender posts above the stair and an incomplete run of cord are visible in
// the oblique. Stops and colour changes index only the photographed section.
function wrappedColumn(f: Forms) {
  const calcite = surface('granite', 0xf8fbff)
  calcite.color.multiplyScalar(5.69)
  const x = -0.43,
    z = 8.08
  f.box(calcite, x, 2.374, z, 1.78, 4.56, 1.83, 2.8)
  for (const [h, w, d] of [
    [4.59, 1.94, 0.18],
    [4.75, 1.78, 0.15],
    [5, 1.54, 0.37],
    [5.26, 1.64, 0.13],
    [5.41, 1.32, 0.18],
  ]) {
    f.box(calcite, x, h, z, w, d, w, 2.62)
  }
  f.box(calcite, x, 9.07, z, 1.061, 7.21, 1.061, 2.44)
  const red = surface('', 0xb32028, 0.97)
  red.vertexColors = true
  red.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 drape;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndrape=position;')
    shader.fragmentShader =
      'varying vec3 drape;\n' +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
        float sunHigh=smoothstep(.89,.987,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)
             *smoothstep(.48,1.43,directionalLights[0].color.r);
        float shaft=smoothstep(1.56,3.29,drape.y)*(1.-smoothstep(7.18,7.56,drape.z));
        reflectedLight.indirectDiffuse+=directionalLights[0].color*diffuseColor.rgb*shaft*sunHigh*.81;
      #endif
    `,
      )
  }
  const cloth = new T.BoxGeometry(1.893, 3.23, 1.92, 41, 8, 41)
  const { position } = cloth.attributes
  const shades = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i),
      w = position.getZ(i)
    const a = Math.atan2(u, w)
    const pleat = sin(35 * a + 0.6 * sin(13 * a) + 0.18 * v) + 0.48 * cos(53 * a - 0.3 * v)
    const stretch = 1 + 0.023 * pleat + 0.019 * (1.6 - v)
    position.setXYZ(i, u * stretch, v + 0.017 * sin(17 * a) + 0.024 * cos(8 * a), w * stretch)
    const value = (1 + 0.38 * pleat) * (w > 0.86 && abs(u) < 0.71 ? 0.115 : 1)
    shades.set([value, value * 0.62, value * 0.63], 3 * i)
  }
  cloth.setAttribute('color', new T.BufferAttribute(shades, 3))
  cloth.computeVertexNormals()
  f.add(cloth, red, x, 2.89, z)
  const post = surface('basalt', 0xcba477, 0.52, 0.21)
  const cord = surface('', 0xcfb38e)
  for (let j = 0; j < 10; j++) {
    const z = 8.85 + j * 0.78,
      y = (Math.ceil((z - 6.96) / 0.270526) * 7.06) / 38
    f.post(post, -4.39, y + 0.35, z, 0.038, 0.72, 0.043, 8)
    f.box(calcite, -4.39, y + 0.048, z, 0.134, 0.096, 0.139)
    if (j)
      f.rod(cord, [-4.39, y + 0.697, z], [-4.39, y + 0.697 - (3 * 7.06) / 38, z - 0.78], 0.008, 0.008, 5)
  }
  const rowZ = 9.07,
    base = (8 * 7.06) / 38
  for (const x of [1.78, 3.16, 5.46, 7.48, 10.3]) {
    f.post(post, x, base + 0.36, rowZ, 0.048, 0.7, 0.051, 10)
    f.box(post, x, base + 0.054, rowZ, 0.152, 0.108, 0.163)
  }
  f.rod(cord, [1.78, base + 0.673, rowZ], [10.3, base + 0.673, rowZ], 0.008, 0.008, 5)
}

// The supplementary oblique shows a bright gap over the ashlar wall and a
// tiled soffit with a suspended, shallow metal sun. The broad piers behind
// the slit are a contextual continuation beyond the photographic crop.
function lantern(f: Forms) {
  const ceiling = surface('granite', 0xffc9ae)
  ceiling.color.multiplyScalar(6.85)
  ceiling.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 above;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nabove=position;')
    shader.fragmentShader =
      'varying vec3 above;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 tileP=abs(fract(above.xz/.61)-.5);
      float seam=1.-smoothstep(.004,.039,min(tileP.x,tileP.y));
      diffuseColor.rgb*=vec3(1.24,1.18,1.22)+vec3(.45,.67,.81)*seam+
        vec3(2.19)*smoothstep(3.5,7.8,-above.z);
    `,
      )
  }
  const light = surface('granite', 0xffefe3)
  light.color.multiplyScalar(6.6)
  const slit = surface('', 0xffe7d9)
  slit.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*.82;
      #endif
    `,
    )
  }
  const copper = surface('clay', 0xa58467, 0.58, 0.28)
  copper.color.multiplyScalar(3)
  // Leave the central barrel open. The axis matches bathVault in campus.ts.
  for (const s of [-1, 1]) {
    f.box(ceiling, 0, 12.27, 5 + s * 14.58, 43, 0.102, 16.72, 3.6)
    f.box(copper, 0, 12.71, 5 + s * 6.27, 43, 1.05, 0.166, 2.85)
    const end = new T.CircleGeometry(6.28, 36, 0, PI).rotateY((-s * PI) / 2)
    f.add(end, slit, 21.49 * s, 13.19, 5)
  }
  const bronze = surface('granite', 0xffc07e, 0.62, 0.15)
  bronze.color.multiplyScalar(7.26)
  bronze.side = T.BackSide
  const curve = tile(new T.CylinderGeometry(6.22, 6.22, 43, 56, 1, true, -PI / 2, PI), 6.2, 9.7)
  curve.rotateX(-PI / 2).rotateY(PI / 2)
  f.add(curve, bronze, 0, 13.2, 5)
  for (let k = -7; k <= 7; k++) {
    const band = new T.TorusGeometry(6.12, 0.071, 6, 36, PI).rotateY(PI / 2)
    f.add(band, copper, k * 2.84, 13.18, 5)
  }
  f.box(slit, 0, 10.68, -11.6, 40, 3.31, 0.08)
  for (const sign of [-1, 1]) f.box(slit, sign * 19.8, 10.68, 1.65, 0.07, 3.3, 25.5)
  for (let j = -3; j <= 3; j++) {
    const x = j * 4.893
    f.box(light, x, 10.57, -5.76, 0.446, 3.21, 0.473, 1.51)
    f.box(light, x, 11.98, -5.76, 0.63, 0.34, 0.63)
    f.box(light, x, 9.22, -5.76, 0.76, 0.47, 0.76)
  }
  for (const s of [-1, 1])
    for (let i = 0; i <= 5; i++) {
      f.box(light, 16.16 * s, 10.66, -5.3 + i * 4.317, 0.51, 3.24, 0.51)
      f.box(light, 16.16 * s, 9.24, -5.3 + i * 4.317, 0.68, 0.42, 0.67)
    }
  f.box(copper, 0, 12.065, -1.27, 42.9, 0.22, 0.285)
  const metal = surface('', 0xc19e63, 0.38, 0.45)
  metal.color.multiplyScalar(2.95)
  const z = 1.1,
    y = 11.62
  f.post(metal, 0, 14.89, z, 0.096, 6.5)
  f.post(metal, 0, y, z, 1.55, 0.147, 1.57, 42)
  f.ball(copper, 0, y - 0.09, z, 1.04, 0.203, 1.04, 20)
  for (const radius of [0.52, 0.97, 1.24, 1.5]) {
    const trim = new T.TorusGeometry(radius, 0.041, 6, 40).rotateX(PI / 2)
    f.add(trim, metal, 0, y - (radius < 1 ? 0.27 : 0.081), z)
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * PI) / 20,
      d = i % 2 ? 1.89 : 2.16
    f.rod(
      metal,
      [1.24 * cos(a), y, z + 1.24 * sin(a)],
      [d * cos(a), y + 0.029, z + d * sin(a)],
      0.164,
      0.007,
      5,
    )
  }
}

// Only the near return and first exposed treads enter the Chandrakund crop.
// Leave the continuation of the stair above the landing unresolved.
function nearReturn(f: Forms) {
  const pier = surface('granite', 0xffdfbb)
  pier.color.multiplyScalar(2.68)
  f.box(pier, -8.02, 3.68, -5.4, 1.07, 7.41, 1.02, 1.7)
  f.box(pier, -8.02, 0.059, -5.4, 1.14, 0.125, 1.14)
}

export function tankInterior(solar: boolean) {
  const f = new Forms()
  walls(f, solar)
  steps(f, solar)
  if (solar) {
    for (const x of [-9, 0, 9]) linga(f, true, x, 0.07)
    wrappedColumn(f)
    lantern(f)
  } else {
    linga(f, false, -3.62, -8.27)
    nearReturn(f)
  }
  const innards = f.finish()
  const { y: half, z: wall } = (solar ? suryaOpening : chandraOpening).edges
  const water = tankWater(solar, half, wall, solar ? 6.96 : -4.54)
  innards.add(water)
  if (solar) innards.add(cascade())
  const level = new T.LOD().addLevel(innards, 0).addLevel(new T.Group(), 42)
  level.position.y = solar ? -6.7 : -7.56
  return level
}
