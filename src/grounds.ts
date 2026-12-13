import * as T from 'three'
import routes from '../data/routes.json'
import { Forms, surface, random, pavers, PI, texture } from './forms'
import { grove } from './grove'
// Decorrelate periodic ground detail while preserving continuous UVs.
export function groundMaterial(m: T.MeshStandardMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 groundPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngroundPos=(modelMatrix*vec4(position,1.)).xz;',
      )
    shader.fragmentShader =
      'varying vec2 groundPos;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   vec2 q=groundPos;
   vec3 detail=texture2D(map,q*.078+sin(q.yx*.063)*.22).rgb;
   vec3 coarse=texture2D(map,q*.013).rgb;
   vec2 warp=texture2D(map,q*.0031).rg;
   vec3 cover=texture2D(map,mat2(.003,.001,-.001,.003)*q+warp*.04).rgb;
   float v=.48+.18*sin(q.x*.86+q.y*.14);
   diffuseColor.rgb=mix(diffuseColor.rgb,detail*diffuse,v)*(.72+coarse.r*.57);
   float distanceFade=smoothstep(34.,188.,length(cameraPosition.xz-q));
   vec3 broad=mix(coarse,cover,.66);
   diffuseColor.rgb=mix(diffuseColor.rgb,broad*diffuse*vec3(.77,.92,.84),distanceFade*.89);
  `,
      )
  }
  return m
}
export function paths() {
  const f = new Forms(),
    rand = random(713),
    g = new T.Group()
  const path = groundMaterial(surface('loam', 0xffedd4)),
    gravel = surface('granite', 0xffefcb)
  for (const { points, width, id } of [
    ...routes,
    {
      id: 'link',
      points: [
        [585.5, 700.5],
        [585.5, 658.5],
      ],
      width: 7,
    },
  ]) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i],
        d = Math.hypot(X - x, Z - z)
      const a = Math.atan2(X - x, Z - z)
      const m = id === 'sarpa-adiyogi' || id === 'promenade' || id === 'link' ? path : pavers
      f.box(m, (x + X) / 2, -0.028 + i * 0.00012, (z + Z) / 2, width, 0.073, d + 0.42, 3.6).rotation.y = a
      for (const s of [-1, 1])
        f.box(
          gravel,
          (x + X) / 2 + ((s * width) / 2) * Math.cos(a),
          -0.04,
          (z + Z) / 2 - ((s * width) / 2) * Math.sin(a),
          0.13,
          0.125,
          d,
          2.5,
        ).rotation.y = a
      if (!['sarpa-adiyogi', 'sarpa-nandi', 'promenade', 'link', 'nandi-devi', 'nandi-spanda'].includes(id))
        continue
      const plants: number[][] = []
      if (id !== 'link')
        for (let j = 8; j < d - 5; j += z > 720 ? 22 : 15) {
          for (const side of [-1, 1]) {
            const offset = side * (width / 2 + 2.6 + rand() * 1.8)
            const px = x + j * Math.sin(a) + offset * Math.cos(a),
              pz = z + j * Math.cos(a) - offset * Math.sin(a)
            if (
              px < 20 ||
              (pz > 460 && pz < 690 && px > 538) ||
              (pz > 122 && pz < 166) ||
              (pz < 6 && px < 94 && px > 70)
            )
              continue
            plants.push([px, pz, 8 + rand() * 5, rand() < 0.87 ? 1 : 0])
          }
        }
      for (let k = 0; k < plants.length; k += 6) {
        const set = plants.slice(k, k + 6),
          center = set[Math.floor(set.length / 2)]
        const chunk = grove(i + 4 + k, set)
        chunk.userData.center = [center[0], center[1]]
        g.add(chunk)
      }
    }
  }
  g.add(f.finish())
  return g
}
export function field() {
  // A single illustrative early landscape. Neither the edge of the clearing
  // nor the positions of these individual grasses and trees are survey data.
  const field = new T.Group(),
    rand = random(42)
  const trees = [
    [17, -44, 10.5],
    [30, -59, 9],
    [27, 3, 10],
    [-4, -12, 16],
    [80, -53, 9],
    [78, 4, 13],
    [33, -12, 8, 1],
    [7, -60, 14, 1],
    [-17, -48, 6.6],
    [-31, -7, 10.4],
    [-14, -28, 5.6, 1],
  ]
  const clamp = (a: number) => Math.min(1, Math.max(0, a))
  const seeds = Float32Array.from({ length: 128 * 128 }, rand)
  function noise(x: number, z: number) {
    const u = Math.floor(x),
      v = Math.floor(z)
    const get = (a: number, b: number) => seeds[(a & 127) + (b & 127) * 128]
    const tx = x - u,
      tz = z - v
    return (
      (get(u, v) * (1 - tx) + get(u + 1, v) * tx) * (1 - tz) +
      (get(u, v + 1) * (1 - tx) + get(u + 1, v + 1) * tx) * tz
    )
  }
  function growth(x: number, z: number) {
    const wash =
      noise(x / 12, z / 12) * 0.45 + noise(x / 3, z / 3) * 0.36 + noise(x / 0.95, z / 0.95) * 0.19
    return clamp((wash - 0.3) * 2.5)
  }
  // Dense colour samples only at the approach. The same surface extends out
  // to the edge of the underlying plane so no rectangular patch is visible.
  const axis = (c: number) =>
    Array.from({ length: 109 }, (_, i) => {
      const d = Math.abs(i - 54)
      return c + Math.sign(i - 54) * (d * 0.84 + Math.max(0, d - 34) ** 3 * 0.2)
    })
  const xs = axis(46),
    zs = axis(-25),
    mesh = new T.PlaneGeometry(1, 1, 108, 108)
  const p = mesh.attributes.position,
    uv = mesh.attributes.uv
  const tint = new Float32Array(p.count * 3)
  const mud = new T.Color(0x986546),
    dry = new T.Color(0x918158),
    green = new T.Color(0x627142)
  const c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = xs[i % 109],
      z = zs[Math.floor(i / 109)],
      cover = growth(x, z)
    const relief = noise(x * 0.8, z * 0.8)
    const height = 0.008 + 0.004 * relief
    p.setXYZ(i, x, -z, height)
    uv.setXY(i, x / 4.6 + relief * 0.18, z / 4.6 + noise(z, x) * 0.18)
    let light = 0.84 + relief * 0.27
    for (const [tx, tz, h, palm] of trees) {
      const radius = h * (palm ? 0.31 : 0.77),
        dx = (tx - x) / radius,
        dz = (tz - z) / radius
      light *= 1 - 0.66 * Math.exp(-(dx * dx + dz * dz))
    }
    c.copy(mud)
      .lerp(dry, clamp(cover * 2))
      .lerp(green, clamp(cover * 2 - 1))
    tint.set([c.r * 3.05 * light, c.g * 3.57 * light, c.b * 4.33 * light], 3 * i)
  }
  mesh.setAttribute('color', new T.BufferAttribute(tint, 3))
  const earth = new T.Mesh(mesh, new T.MeshLambertMaterial({ map: texture('granite'), vertexColors: true }))
  earth.rotation.x = -PI / 2
  earth.receiveShadow = true
  field.add(earth)

  // Tapered, arching blades and occasional seed heads in four separate tufts.
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 256
  const ctx = atlas.getContext('2d')!
  for (let j = 0; j < 4; j++) {
    const x0 = 128 + 256 * j,
      stem = j === 2 || j === 0
    for (let k = 0; k < (stem ? 36 : 68); k++) {
      const x = x0 + (rand() - 0.5) * 138,
        side = (x - x0) * 0.43 + (rand() - 0.5) * 56 + 18 * Math.sin(j * 2.6)
      const flower = stem && rand() < 0.16
      const h = flower ? 132 + rand() * 104 : (0.36 + rand() * 0.64) * (stem ? 146 : 203)
      const w = flower ? 0.98 : 0.85 + rand() * 1.49
      const t = rand()
      ctx.fillStyle = t > 0.84 ? '#d7bb79' : t > 0.54 ? '#ae9f5b' : t > 0.2 ? '#858847' : '#69753a'
      ctx.beginPath()
      ctx.moveTo(x - w, 256)
      ctx.quadraticCurveTo(x + side * 0.28 - w, 251 - h * 0.87, x + side, 251 - h)
      ctx.quadraticCurveTo(x + side * 0.28 + w, 251 - h * 0.76, x + w, 256)
      ctx.fill()
      if (flower) {
        ctx.beginPath()
        ctx.ellipse(x + side, 251 - h, 1.8, 11, Math.atan2(side, h), 0, PI * 2)
        ctx.fillStyle = '#d6ba82'
        ctx.fill()
      }
    }
  }
  const root = ctx.createLinearGradient(0, 80, 0, 256)
  root.addColorStop(0, 'rgba(40,18,5,0)')
  root.addColorStop(1, 'rgba(40,23,12,.70)')
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = root
  ctx.fillRect(0, 0, 1024, 256)
  const map = new T.CanvasTexture(atlas)
  map.colorSpace = T.SRGBColorSpace
  const shadeTex = document.createElement('canvas')
  shadeTex.width = shadeTex.height = 32
  const pen = shadeTex.getContext('2d')!
  const fade = pen.createRadialGradient(16, 16, 0, 16, 16, 16)
  fade.addColorStop(0, '#100902bc')
  fade.addColorStop(0.45, '#10090266')
  fade.addColorStop(1, '#10090200')
  pen.fillStyle = fade
  pen.fillRect(0, 0, 32, 32)
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadeTex), transparent: true, depthWrite: false }),
    6200,
  )
  const mat2 = new T.Matrix4()
  const grass = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.24,
    side: T.DoubleSide,
    alphaToCoverage: true,
  })
  // The blades face in all directions. Their light follows the top of the stand.
  grass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 + 0.34 * (1.0 - diffuseColor.a);',
    )
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv.x += variant;',
    )
    shader.vertexShader = 'attribute float variant;\n' + shader.vertexShader
  }
  const geo = new T.BufferGeometry()
  const pos: number[] = [],
    tex: number[] = [],
    normal: number[] = []
  for (let j = 0; j < 2; j++) {
    const u = j * 0.25
    for (const tri of [
      [0, 1, 3],
      [1, 2, 3],
    ])
      for (const i of tri) {
        const a = i === 1 || i === 2 ? 0.5 : -0.5,
          b = i >= 2 ? 1 : 0
        pos.push(j ? 0 : a, b, j ? a : 0)
        normal.push(0, 1, 0)
        tex.push(u + (a + 0.5) * 0.25, b)
      }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  const tuft = new T.InstancedMesh(geo, grass, 6200)
  const mat = new T.Matrix4(),
    scale = new T.Vector3()
  const variants = new T.InstancedBufferAttribute(new Float32Array(6200), 1)
  geo.setAttribute('variant', variants)
  let written = 0
  for (let i = 0; i < 11200 && written < 6200; i++) {
    const a = rand() * PI * 2,
      r = 1 + rand() ** 1.73 * 63
    const x = 49 + r * Math.sin(a),
      z = -26 + r * Math.cos(a),
      cover = growth(x, z)
    if (rand() > 0.012 + 0.995 * Math.pow(cover, 1.65)) continue
    const thick = rand()
    const h = (0.085 + thick * thick * 0.345) * (0.58 + 0.62 * cover)
    mat
      .makeRotationY(rand() * PI)
      .scale(scale.set(h * (1.33 + thick), h, h * 1.66))
      .setPosition(x, 0.001, z)
    tuft.setMatrixAt(written, mat)
    shade.setMatrixAt(
      written,
      mat2
        .makeRotationX(-PI / 2)
        .scale(scale.set(h * 2.48, h * 1.83, 1))
        .setPosition(x, 0.014, z),
    )
    variants.setX(written, (written % 2) * 0.5)
    c.set(cover > 0.62 ? 0xbdcca1 : 0xeadeb5).multiplyScalar(0.68 + rand() * 0.56)
    tuft.setColorAt(written++, c)
  }
  tuft.count = shade.count = written
  tuft.castShadow = tuft.receiveShadow = true
  field.add(
    shade,
    tuft,
    grove(21, trees, [
      [17, -43, 0.64],
      [16, -45, 0.58],
      [26, 1, 0.7],
      [-2, -13, 0.8],
      [33, -12, 0.63],
    ]),
  )
  return field
}
