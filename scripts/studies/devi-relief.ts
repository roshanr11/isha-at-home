/**
 * Unlocated object-space study, excluded from the Isha campus graph.
 * The backing panel is 2 drawing units wide. There is no metre scale.
 * See research/devi-relief.md for the controls, limits and source links.
 */
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Forms, random, V, PI, texture, shade } from '../../src/forms'
import data from '../../research/devi-relief.json'

const { anchors } = data
type Point = [number, number, number]
type Shape = (u: number, v: number) => Point
const twice = 2 * PI,
  { sin, cos, sqrt, abs, max, min } = Math

// Rectangle parameterized in the local drawing's x-right, y-up system.
function grid(nx: number, ny: number, shape: Shape, tiles = 1) {
  const g = new T.PlaneGeometry(1, 1, nx, ny)
  const p = g.attributes.position,
    uv = g.attributes.uv
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i,
        u = i / nx,
        v = 1 - j / ny
      p.setXYZ(k, ...shape(u, v))
      uv.setXY(k, u * tiles, v * tiles)
    }
  g.computeVertexNormals()
  return g
}

function skin(color: number, roughness: number, metalness = 0.0, relief = 0, finish = 'granite') {
  const map = relief ? texture(finish) : null
  return new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    bumpMap: map,
    bumpScale: relief,
    side: T.DoubleSide,
  })
}

function radius(y: number) {
  // Rounded top and narrowed foot. The profile is defined independently of
  // the framing of any one photograph. The depth is the weakest dimension.
  const t = Math.min(1, Math.max(0, (y - 0.302) / (2.615 - 0.302)))
  const w = 2 * t - 1
  const radial = sqrt(max(0, 1 - abs(w) ** 3.02))
  return [0.412 * radial * (1.049 - 0.121 * t), 0.185 * radial]
}

function skinDepth(x: number, y: number) {
  const [w, r] = radius(y)
  return 0.191 + r * sqrt(max(0, 1 - (x / max(0.0001, w)) ** 2))
}

export function objectStudy(variant: 'front' | 'second' | 'angle', detail = true) {
  const f = new Forms(),
    rnd = random(81120)
  const white = variant === 'second'
  const ochre = variant === 'angle'
  const plane = skin(0x2f3038, 0.52, 0.31, 0.009)
  const incised = skin(0x2f2a30, 0.38, 0.47, 0.006)
  const polished = skin(0x19232a, 0.42, 0.53, 0.0033)
  const black = skin(0x150e0d, 0.33, 0.37, 0.0135)
  const centre = ochre ? skin(0xbe7737, 0.75, 0.099, 0.0096) : polished
  const iris = skin(0x2c2220, 0.41, 0.43, 0.0023)
  const gold = skin(0xffb649, 0.244, 0.679, 0.0021)
  const pale = skin(0xffdd88, 0.27, 0.61, 0.0019)
  const bronze = skin(0xc5834f, 0.378, 0.74, 0.0037)
  const red = skin(0xcf152b, 0.79, 0.07, 0.005)
  const whiteDot = skin(0xffecd0, 0.37, 0.54, 0.002)
  const relief = skin(0x4d3a32, 0.26, 0.55, 0.0056)
  const gild = skin(0xe9a45d, 0.243, 0.691, 0.00086)
  const floor = skin(0x402a22, 0.316, 0.38, 0.0096)
  // Three densities of grain remain fixed in object space for the
  // side camera, including the high-frequency variation of reflected light.
  for (const metal of [centre, plane, incised, black, gold, pale, gild, floor, bronze]) {
    metal.customProgramCacheKey = () => 'relief-tooling'
    metal.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 work;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwork=position;')
      shader.fragmentShader =
        'varying vec3 work;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 a=work.xy+work.z*vec2(.537,.456);
        float grain=texture2D(bumpMap,a*5.87).r;
        float band=texture2D(bumpMap,work.zy*2.31+work.xy*1.731).r;
        float stone=texture2D(bumpMap,a*.831).r;
        float scale=clamp(.541+.671*grain+1.027*band+.62*stone,.32,1.41);
        vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float edge=max(0.,dot(reflected,normalize(vec3(-.978,.332,-.13))));
        float weak=max(0.,dot(reflected,normalize(vec3(.743,.119,.73))));
        float dark=1.-smoothstep(.017,.156,max(diffuseColor.r,diffuseColor.g));
        float face=smoothstep(.23,.39,work.z)*(1.-smoothstep(.35,.437,abs(work.x)));
        float returnLight=(.079*pow(edge,8.)+.021*pow(weak,4.))*dark;
        outgoingLight*=scale;
        outgoingLight+=vec3(1.,.858,.753)*returnLight*scale;
        outgoingLight+=vec3(.004,.005,.006)*dark*(1.+face)*scale;
        // Local contact beneath the oval foot. The lower plane is the
        // visible offering surface, independent of any campus ground.
        float disk=length((work.xz-vec2(0.,.36))/vec2(.72,.526));
        float atBase=(1.-smoothstep(.587,1.146,disk))*(1.-smoothstep(.029,.081,work.y));
        outgoingLight*=1.-.62*atBase;
        #include <opaque_fragment>
      `,
        )
    }
  }
  const box = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.008,
  ) => {
    f.add(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
  }
  const cloth = skin(white ? 0x890520 : 0x81000e, 0.416, 0.544, 0.0068)
  const band = skin(0xefa454, 0.43, 0.49, 0.0019)

  // Three narrow relief edges catch the light on the inset panel. The
  // field of shallow wavy strokes is an estimate of the visible tooling.
  box(plane, 0, 1.485, -0.047, 2, 2.97, 0.094, 0.018)
  for (const s of [-1, 1]) {
    box(black, s * 0.978, 1.485, 0.006, 0.04, 2.97, 0.051)
    box(incised, s * 0.939, 1.485, 0.018, 0.013, 2.916, 0.021)
    box(black, s * 0.94, 1.485, 0.012, 0.044, 2.888, 0.021)
  }
  for (const y of [0.025, 2.944]) {
    box(black, 0, y, 0.01, 1.954, 0.046, 0.048)
    box(incised, 0, y < 1 ? 0.069 : 2.902, 0.02, 1.879, 0.012, 0.021)
  }
  if (detail) {
    for (let col = 0; col < 22; col++) {
      let y = 0.069 + rnd() * 0.093
      const x = -0.895 + 0.0853 * col
      while (y < 2.854) {
        const h = min(2.89 - y, 0.218 + 0.245 * rnd())
        const bend = 0.018 + 0.012 * rnd(),
          phase = twice * rnd()
        if (abs(x) > 0.364 || y + h > 2.45) {
          f.add(
            grid(6, 13, (u, v) => {
              const hump = sin(v * PI)
              const tx = x + bend * sin(v * twice + phase) + 0.014 * sin(3 * PI * v)
              return [
                tx + (0.04 + 0.022 * sin(phase)) * (u - 0.5) * hump,
                y + v * h,
                0.002 + 0.025 * hump * sin(PI * u),
              ]
            }),
            col % 5 === 0 ? relief : incised,
          )
        }
        y += h * 0.87 + 0.027
      }
    }
  }
  // Upper patterned strip and square red-on-cream emblem.
  box(bronze, 0, 3.13, -0.045, 2.64, 0.323, 0.085)
  if (detail)
    for (let i = -23; i <= 23; i++)
      for (let k = 0; k < 4; k++) {
        const x = i * 0.055 + (k % 2) * 0.0275
        const m = (i + k) % 3 === 0 ? gild : bronze
        const o = f.ball(m, x, 3.009 + 0.073 * k, 0.004, 0.021, 0.035, 0.0135, 6)
        o.rotation.z = -0.35
      }
  box(pale, 0, 3.108, 0.024, 0.284, 0.259, 0.028)
  const mark = (arr: number[][]) =>
    f.rope(
      red,
      arr.map(([x, y]) => [x, 3.108 + y, 0.041]),
      0.005,
    )
  for (const side of [-1, 1]) {
    f.rod(red, [side * 0.112, 3.007, 0.042], [side * 0.112, 3.21, 0.042], 0.007)
    f.rod(red, [-0.109, 3.108 + side * 0.099, 0.042], [0.109, 3.108 + side * 0.099, 0.042], 0.007)
  }
  f.add(new T.TorusGeometry(0.078, 0.004, 6, 36), red, 0, 3.108, 0.04)
  for (const [a, b] of [
    [
      [-0.051, 0.033],
      [0.051, 0.033],
    ],
    [
      [0.051, 0.033],
      [0, -0.047],
    ],
    [
      [0, -0.047],
      [-0.051, 0.033],
    ],
  ])
    mark([a, b])
  f.ball(red, 0, 3.108, 0.043, 0.009)

  // Five short horizontal forms on each side of the central body. Their
  // end detail and the wrap of individual bracelets are approximate.
  for (const s of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      const y = 1.652 + i * 0.169,
        x = 0.789 - 0.021 * i * i
      f.rod(black, [s * 0.292, y, 0.161], [s * x, y + i * 0.019, 0.181], 0.102, 0.088, 14)
      f.ball(black, s * x, y + i * 0.019, 0.181, 0.097, 0.092, 0.08)
      for (let j = -2; j <= 2; j++) {
        const finger = f.ball(
          black,
          s * (x + 0.006 - 0.003 * j * j),
          y + i * 0.019 + j * 0.029,
          0.238,
          0.082 - 0.004 * j * j,
          0.022,
          0.027,
          10,
        )
        finger.rotation.z = 0.124 * i * s
      }
      if (!white && !ochre) continue
      for (let k = -1; k <= 1; k++) {
        const b = f.add(
          new T.TorusGeometry(0.101, 0.015, 7, 26),
          k === 0 ? pale : gold,
          s * (0.642 - 0.017 * i * i + k * 0.028),
          y + i * 0.013,
          0.173,
        )
        b.rotation.y = PI * 0.5
        b.rotation.z = 0.123 * s * i
      }
    }
  // Fluted oval base projects out in front of the panel.
  f.add(
    grid(104, 18, (u, v) => {
      const az = twice * u,
        arc = twice * v
      const h = 0.107 * (1 + 0.027 * cos(az * 43))
      return [
        (0.51 + h * cos(arc)) * sin(az),
        0.132 + 0.086 * cos(az) + h * sin(arc),
        0.338 - (0.282 + 0.084 * cos(arc)) * cos(az),
      ]
    }),
    black,
  )
  f.ball(black, 0, 0.19, 0.253, 0.481, 0.135, 0.311, 32)
  f.add(
    grid(
      104,
      84,
      (u, v) => {
        const y = 0.302 + v * (2.615 - 0.302),
          [w, r] = radius(y)
        return [w * sin((u - 0.5) * twice), y, 0.191 + r * cos((u - 0.5) * twice)]
      },
      2,
    ),
    centre,
  )
  // Curved bands inset across the front. Solve for their termini against
  // the continuously varying radius. The front and back remain distinct.
  for (const [height, tilt, width] of [
    [0.891, 0.78, 0.131],
    [0.672, 0.615, 0.061],
    [0.535, 0.489, 0.055],
  ]) {
    const strip: Shape = (u, v) => {
      const a = 2.778 * (u - 0.5),
        base = height + width * (v - 0.5)
      let y = base,
        x = 0
      for (let k = 0; k < 6; k++) {
        x = radius(y)[0] * sin(a)
        y = base - tilt * x + 0.31 * x * x
      }
      return [x, y, skinDepth(x, y) + 0.006]
    }
    f.add(grid(62, 6, strip), gold)
    if (detail) {
      for (const v of [0.035, 0.965])
        f.rope(
          pale,
          Array.from({ length: 29 }, (_, k) => strip(k / 28, v)),
          0.003,
        )
      for (let k = 0; k < 25; k++) {
        const [x, y, z] = strip((k + 0.5) / 25, 0.5)
        const rosette = f.add(new T.TorusGeometry(width * 0.201, 0.00235, 4, 11), pale, x, y, z + 0.003)
        rosette.rotation.y = ((k + 0.5) / 25 - 0.5) * 1.56
      }
    }
  }

  // Raised outlines track the underlying curvature. The ring, pupils and
  // red centre use the same anchors checked by the registration script.
  for (const s of [-1, 1]) {
    const almond: Shape = (u, v) => {
      const x = s * (0.19 + (u - 0.5) * 0.282)
      const a = sin(PI * u)
      const y = 1.975 + 0.13 * a ** 0.93 * (v - 0.5) - 0.012 * (u - 0.5)
      return [x, y, skinDepth(x, y) + 0.009 + 0.009 * a * sin(PI * v)]
    }
    f.add(grid(28, 8, almond), pale)
    for (const v of [0, 1])
      f.rope(
        gild,
        Array.from({ length: 15 }, (_, k) => almond(k / 14, v)),
        0.009,
      )
    const [x, y, z] = s < 0 ? anchors.leftEye : anchors.rightEye
    const pupil = f.ball(iris, x, y, z, 0.044, 0.043, 0.011, 24)
    pupil.rotation.y = s * 0.241
    f.rope(
      gild,
      Array.from({ length: 17 }, (_, k) => {
        const u = k / 16
        const x = s * (0.021 + 0.322 * u),
          y = 2.02 + 0.111 * sin(2.59 * u) + 0.019 * u
        return [x, y, skinDepth(x, y) + 0.018]
      }),
      0.014,
    )
  }
  const high: Shape = (u, v) => {
    const y = 2.078 + v * 0.476
    const x = 0.137 * (u - 0.5) * sin(PI * v) ** 0.937
    return [x, y, skinDepth(x, y) + 0.011]
  }
  f.add(grid(10, 30, high), pale)
  for (const u of [0, 1])
    f.rope(
      gild,
      Array.from({ length: 22 }, (_, k) => high(u, k / 21)),
      0.012,
    )
  f.ball(whiteDot, 0, anchors.highEye[1], anchors.highEye[2], 0.046, 0.045, 0.037, 20)
  f.ball(red, 0, anchors.red[1], anchors.red[2], 0.05, 0.068, 0.022)
  const [x, y, z] = anchors.ring
  f.add(new T.TorusGeometry(0.072, 0.018, 13, 48), gild, x, y, z)
  for (let j = -1; j <= 1; j++)
    f.add(new T.TorusGeometry(0.019, 0.005, 6, 16), gold, x + 0.071, y + j * 0.014, z).rotation.x = PI / 2

  // Top cords, strung blossoms and the pendant. Small clusters are
  // instances of a single rough petal. Colours can change between sources.
  const buds: T.Matrix4[] = [],
    colors: T.Color[] = []
  function cluster(p: T.Vector3, r: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const phi = twice * rnd(),
        q = 0.23 + 0.78 * rnd()
      const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(PI * rnd(), PI * rnd(), PI * rnd()))
      const d = r * (0.126 + 0.217 * rnd())
      m.scale(new V(d, d * 0.81, d * 1.3)).setPosition(
        p.x + q * r * cos(phi),
        p.y + r * 0.617 * (rnd() - 0.5),
        p.z + q * r * sin(phi),
      )
      buds.push(m)
      colors.push(new T.Color(color).multiplyScalar(0.69 + 0.62 * rnd()))
    }
  }
  const garland = new T.CatmullRomCurve3([
    new V(0.644, 2.996, 0.048),
    new V(0.559, 2.507, 0.163),
    new V(0.459, 1.964, 0.301),
    new V(0.298, 1.329, 0.411),
    new V(0.143, 1.067, 0.445),
    new V(0.011, 0.949, 0.466),
  ])
  for (const s of [-1, 1]) {
    const thread = (t: number) => garland.getPointAt(t).multiply(new V(s, 1, 1))
    const path = Array.from({ length: 30 }, (_, k) => thread(k / 29).toArray())
    f.rope(pale, path, white ? 0.034 : 0.027)
    if (!detail) continue
    const redLength = white ? 0.052 : 0.039
    for (let j = 0; j < 173; j++) {
      const p = thread(j / 172)
      const a = abs(((j / 172 + 0.017) % 0.25) - 0.248)
      const b = min(a, 0.25 - a)
      const bright = ochre ? 0xb97832 : 0xb10c29
      const holiday = white ? (j > 30 && j < 52) || (j > 99 && j < 125) : b < redLength * 0.5
      const green = white
        ? [30, 52, 99, 125].some((k) => abs(j - k) < 1.8)
        : b < redLength * 0.8 && b >= redLength * 0.5
      cluster(
        p,
        white ? 0.042 : holiday ? 0.048 : 0.036,
        green ? 0x384320 : holiday ? bright : 0xffefc8,
        12,
      )
      if (white) cluster(p.clone().add(new V(-s * 0.052, 0.063, -0.014)), 0.009, 0xfaf7e9, 3)
    }
  }
  for (let i = 0; i < 20; i++) {
    cluster(new V(0, 0.955 - 0.021 * i, 0.473), i < 11 ? 0.061 : 0.038, i % 7 < 4 ? 0xc00e24 : 0xffeed1, 17)
  }
  // The second view shows a short row of flowers on the fluted base.
  // In the oblique image the loose strands continue out onto the offering ledge.
  for (let i = 0; i < 78; i++) {
    const t = i / 77,
      theta = (t - 0.5) * PI * 0.89
    const p = new V(0.372 * sin(theta), 0.212 + 0.052 * (1 - cos(theta)), 0.504 - 0.101 * (1 - cos(theta)))
    const hue = i % 19 < 6 ? 0xac0020 : i % 19 < 9 ? 0x505322 : 0xffeec8
    cluster(p, white || ochre ? 0.052 : 0.019, hue, 7)
  }
  if (ochre) {
    for (const s of [-1, 1])
      for (let k = 0; k < 145; k++) {
        const a = k / 144
        const p = new V(s * (0.211 + 0.683 * a + 0.261 * sin(PI * 4 * a)), 0.028, 0.726 + 0.659 * a)
        cluster(p, 0.042, k % 33 < 9 ? 0x9f0022 : 0xffefc4, 8)
      }
  }
  const garlands = new T.InstancedMesh(new T.IcosahedronGeometry(1), skin(0xffffff, 0.81), buds.length)
  buds.forEach((m, i) => {
    garlands.setMatrixAt(i, m)
    garlands.setColorAt(i, colors[i])
  })

  // Only visible pieces of the backdrop are represented. No enclosing
  // volume, opening, routes or inferred exterior placement are supplied.
  const wall = skin(0x493226, 0.837, 0.02, 0.022, 'basalt')
  // Relative light and patina are local to the small photographed surface.
  // Draw a short falloff from the actual positions of individual wick cups.
  wall.customProgramCacheKey = () => 'relief-wall'
  wall.onBeforeCompile = (shader) => {
    shader.uniforms.positions = { value: lamps.slice(0, 48) }
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPoint=position;',
      )
    shader.fragmentShader =
      'varying vec3 localPoint;uniform vec3 positions[48];\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float coarse=texture2D(bumpMap,localPoint.zy*.418).r;
      float fine=texture2D(bumpMap,localPoint.zy*6.181).r;
      float vein=texture2D(bumpMap,localPoint.xy*.521+localPoint.zy*1.46).r;
      float stain=.451+1.85*coarse+.912*fine+.981*vein;
      diffuseColor.rgb*=stain;
    `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
      #include <emissivemap_fragment>
      float halo=0.;
      if(localPoint.x<-1.279)for(int j=0;j<48;j++){
        vec2 d=localPoint.zy-positions[j].zy;
        float a=dot(d,d);
        halo+=(.48+.52*smoothstep(-.042,0.,d.y))/(1.+a*585.);
      }
      totalEmissiveRadiance+=vec3(.954,.344,.066)*halo*stain;
     `,
        )
  }
  for (const s of [-1, 1]) {
    box(wall, s * 1.16, 1.455, -0.046, 0.32, 3.06, 0.05)
    for (let j = 0; j < 12; j++)
      f.add(
        grid(
          8,
          2,
          (u, v) => [s * (1.317 + u * 3.37 * 0.337), -0.335 + 0.363 * j + 0.36 * v, -0.018 + u * 3.37],
          2,
        ),
        wall,
      )
  }
  box(floor, 0, -0.073, 1.58, 4.928, 0.123, 3.22, 0.019)
  // Visible trim above the panel in the oblique photograph.
  box(wall, 0, 3.511, -0.09, 2.64, 0.514, 0.059)
  // Knotted hanging end along the near side of the right-hand swag.
  f.add(
    grid(
      32,
      47,
      (u, v) => {
        const w = 0.483 * (1 - 0.823 * v ** 4)
        return [
          1.206 - 0.082 * v + (u - 0.5) * w,
          0.593 + 2.272 * v + 0.028 * sin(u * 4),
          0.42 - 0.322 * v + 0.062 * sin(14 * u + 1.9 * v),
        ]
      },
      3,
    ),
    cloth,
  )
  const swag: Shape = (u, v) => {
    const arc = sin(u * PI * 0.535)
    const dip = (1.562 - 1.217 * v) * arc ** 0.835
    return [
      1.099 + 1.194 * u + 0.047 * sin(v * 29 + u * 2),
      2.862 + 0.098 * u - dip + 0.023 * sin(48 * v) * arc,
      0.143 + 3.184 * u + 0.075 * sin(v * 22 + 8 * u) * arc,
    ]
  }
  if (ochre) {
    // A shared seam prevents the upper and lower colours from occupying
    // the same space when inspected from the oblique camera.
    const paleCloth = skin(0xefbd8e, 0.581, 0.076, 0.006)
    f.add(
      grid(61, 24, (u, v) => swag(u, 0.49 * v), 3),
      cloth,
    )
    f.add(
      grid(61, 26, (u, v) => swag(u, 0.49 + 0.51 * v), 3),
      paleCloth,
    )
  } else f.add(grid(61, 39, swag, 5), cloth)
  for (const v of [0.142, 0.404, 0.659])
    f.rope(
      band,
      Array.from({ length: 39 }, (_, i) => swag(i / 38, v)),
      0.009,
    )
  f.rope(
    band,
    Array.from({ length: 18 }, (_, i) => {
      const v = i / 17
      return [
        1.206 - 0.082 * v - 0.207 * (1 - 0.823 * v ** 4),
        0.593 + 2.272 * v,
        0.47 - 0.322 * v + 0.062 * sin(0.8 + 1.9 * v),
      ]
    }),
    0.021,
  )

  const wick = skin(0xffdd99, 0.8)
  wick.emissive.setRGB(9.8, 6.412, 2.47)
  const lamps: T.Vector3[] = []
  function candle(x: number, y: number, z: number, s: number) {
    f.lathe(
      bronze,
      x,
      y,
      z,
      [
        [0, 0],
        [0.024 * s, 0],
        [0.053 * s, 0.025 * s],
        [0.051 * s, 0.029 * s],
        [0, 0.017 * s],
      ],
      16,
    )
    f.ball(wick, x, y + 0.05 * s, z, 0.011 * s, 0.025 * s, 0.011 * s, 8)
    lamps.push(new V(x, y + 0.05 * s, z))
  }
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 6; j++) {
      const z = 0.405 + 0.362 * i + 0.174 * (j % 2) + 0.17 * rnd()
      const x = -1.252 - z * 0.337
      const y = 1.574 + 0.268 * j + 0.149 * rnd()
      f.rod(bronze, [-1.317 - z * 0.337, y - 0.046, z], [x, y, z], 0.006, 0.006, 6)
      candle(x, y, z, 0.784)
    }
  for (const s of [-1, 1]) {
    if (white || ochre) {
      box(floor, s * 1.348, 0.267, 1.378, 0.716, 0.731, 0.926)
      // Narrow relief trees, visible on the inward faces of the two stands.
      const leaf = skin(0xbc7138, 0.49, 0.612, 0.003)
      for (let j = 0; j < 15; j++) {
        const t = j / 14,
          y = 0.176 + 0.256 * t,
          z = 1.73 - 0.611 * t
        const sprig = j % 2 === 0 ? 1 : -1
        f.rod(leaf, [s * 0.987, y, z], [s * 0.987, y + 0.119 * sprig, z - 0.046], 0.004, 0.003, 6)
        const o = f.ball(leaf, s * 0.987, y + 0.127 * sprig, z - 0.056, 0.005, 0.047, 0.021, 10)
        o.rotation.x = -0.55 * sprig
      }
      f.rope(
        leaf,
        [
          [s * 0.985, 0.135, 1.819],
          [s * 0.985, 0.291, 1.447],
          [s * 0.985, 0.47, 1.045],
        ],
        0.007,
      )
      for (let i = 0; i < 12; i++)
        candle(s * 1.303 + 0.184 * cos((i * PI) / 6), 0.641, 1.321 + 0.174 * sin((i * PI) / 6), 0.844)
    }
    for (let k = 0; k < 11; k++) candle(s * (0.173 + 0.087 * k), 0.001, 0.626 + rnd() * 0.374, 0.676)
    f.rope(
      black,
      [
        [s * 2.307, 0.548, 3.175],
        [s * 1.991, 0.417, 2.931],
        [s * 1.383, 0.208, 2.735],
        [s * 0.839, 0.281, 2.618],
        [s * 0.647, 0.083, 2.497],
        [s * 0.478, 0.014, 2.957],
      ],
      0.0123,
    )
  }
  f.lathe(
    gold,
    0,
    0,
    0.894,
    [
      [0.12, 0],
      [0.12, 0.013],
      [0.055, 0.026],
      [0.045, 0.074],
      [0.074, 0.092],
      [0.075, 0.104],
      [0.047, 0.116],
      [0.029, 0.204],
      [0.067, 0.229],
      [0.039, 0.251],
      [0.035, 0.312],
      [0.074, 0.322],
      [0.071, 0.338],
      [0.047, 0.337],
    ],
    28,
  )
  candle(0, 0.338, 0.894, 0.873)

  const group = f.finish()
  group.add(garlands, shade(0, 0.903, 0.491, 0.381, 0.72, 0.003))
  if (white || ochre) for (const s of [-1, 1]) group.add(shade(s * 1.348, 1.378, 1.18, 1.538, 0.842, 0.003))
  group.name = 'Unlocated object study · relative units'
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [t, a] of [
    [0, 1],
    [0.066, 0.92],
    [0.141, 0.441],
    [0.27, 0.153],
    [0.492, 0.06],
    [1, 0],
  ])
    grad.addColorStop(t, 'rgba(255,154,55,' + a + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    opacity: 0.856,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const point of lamps) {
    const s = new T.Sprite(glow)
    s.position.copy(point).add(new V(0.013, 0, 0.013))
    s.scale.setScalar(point.y > 0.991 ? 0.343 : 0.247)
    group.add(s)
  }
  return group
}

export function lighting(scene: T.Scene, detail = true) {
  scene.background = new T.Color(0x281708)
  scene.add(new T.HemisphereLight(0xffe6d7, 0xef9563, 0.291))
  const key = new T.DirectionalLight(0xffeddf, 0.53)
  key.position.set(-1.61, 3.67, 5.479)
  key.castShadow = detail
  key.shadow.mapSize.set(1536, 1536)
  Object.assign(key.shadow.camera, {
    left: -2.748,
    right: 2.749,
    bottom: -0.65,
    top: 3.871,
    near: 1,
    far: 12.81,
  })
  key.shadow.bias = -0.000144
  key.shadow.normalBias = 0.0029
  scene.add(key)
  function point(x: number, y: number, z: number, power: number, distance: number) {
    const l = new T.PointLight(0xffb25d, power, distance, 2)
    l.position.set(x, y, z)
    scene.add(l)
  }
  point(-0.973, 0.271, 1.114, 0.476, 2.411)
  point(0.997, 0.217, 1.114, 0.655, 2.411)
  point(-1.392, 2.188, 1.53, 0.538, 2.967)
  point(-1.707, 2.266, 2.651, 0.311, 2.711)
  point(-1.984, 2.166, 3.093, 0.236, 2.71)
  point(0.025, 0.431, 1.169, 0.237, 1.411)
  const w = 384,
    h = 192,
    env = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const id = (j * w + i) * 4
      const u = i / w,
        v = j / h
      const t = 0.08 + 0.46 * max(0, sin(v * PI))
      const arch = Math.exp(-26 * abs(v - 0.324))
      const lights = 12 * arch ** 2 * (0.557 + 0.393 * sin(u * 21))
      const broad = 2.0 * Math.exp(-14 * abs(v - 0.707)) * max(0, cos(u * 23)) ** 2
      env[id] = 0.36 * t + lights + broad
      env[id + 1] = 0.261 * t + lights * 0.496 + broad * 0.867
      env[id + 2] = 0.192 * t + lights * 0.169 + broad * 0.744
      env[id + 3] = 1
    }
  const tex = new T.DataTexture(env, w, h, T.RGBAFormat, T.FloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  scene.environment = tex
}
export const engine = T
