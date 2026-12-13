import * as T from 'three'
import { promenade } from './promenade'
import routes from '../data/routes.json'
import { Forms, surface, random, pavers, PI, texture } from './forms'
import { grove } from './grove'
import { clearOfEasternApproach, lawn, parking } from './planting'
import { footpath, openGround } from './parcel-surfaces'
import { forecourtBlocked } from './forecourt'
import { local } from './views'
// Decorrelate periodic ground detail while preserving continuous UVs.
export function groundMaterial(m: T.MeshStandardMaterial, wear = false) {
  const meadow = m.map === texture('meadow')
  m.customProgramCacheKey = () => (meadow ? 'meadow' : wear ? 'approach' : 'path')
  m.onBeforeCompile = (shader) => {
    if (meadow || wear) shader.uniforms.mulch = { value: texture('tilth') }
    shader.vertexShader =
      'varying vec2 groundPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngroundPos=(modelMatrix*vec4(position,1.)).xz;',
      )
    shader.fragmentShader =
      (meadow || wear ? 'uniform sampler2D mulch;\n' : '') +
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
   ${
     meadow
       ? `
   // A finer, independent layer of litter softens turf repetition. Under the
   // dense western canopy the ground turns darker and less yellow.
   vec3 thatch=texture2D(mulch,mat2(.37,.23,-.23,.37)*q).rgb;
   float fringe=1.-smoothstep(-320.,-141.,q.x+27.*sin(q.y*.03));
   vec3 turf=diffuseColor.rgb*vec3(.71,.70,1.92);
   turf=mix(turf,thatch*vec3(.50,.66,.52),.29+.16*distanceFade);
   diffuseColor.rgb=turf*mix(vec3(1.),vec3(.44,.57,.78),fringe);
   `
       : ''
   }
  `,
      )
    if (wear) {
      // Break up the grass margin on both approaches and recover a finer
      // grain at walking height. Leave the mapped strip width unchanged.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float nearPath = 1.0 - smoothstep(8., 64., length(groundPos - cameraPosition.xz));
        vec3 grain = texture2D(mulch, mat2(.66,.49,-.49,.66)*groundPos).rgb;
        float grit = clamp((grain.r-.177)*2.75, -.37, .55);
        float edge = 4. * diffuseColor.a * (1. - diffuseColor.a);
        diffuseColor.a = clamp(diffuseColor.a + edge*nearPath*(grit + detail.r*.47 - .14),0.,1.);
        diffuseColor.rgb *= 1. + nearPath*grit*.56;`,
      )
    }
  }
  return m
}
export function paths() {
  const f = new Forms(),
    rand = random(713),
    g = new T.Group()
  g.add(
    openGround('nalanda-ground', lawn, groundMaterial(surface('meadow', 0xbfdc9b))),
    openGround('parking', parking, groundMaterial(surface('tilth', 0xffedd7))),
  )
  const path = groundMaterial(surface('loam', 0xffedd4)),
    approach = groundMaterial(surface('loam', 0xc9e5ff), true),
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
    if(id==='promenade')g.add(promenade())
    const paired = id === 'sarpa-adiyogi' || id === 'east-approach'
    if (paired) g.add(footpath(id, points, width, approach))
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i],
        d = Math.hypot(X - x, Z - z)
      // The crossing and its approaches have their own split deck and
      // curved geometry. Do not lay a flat path through the central opening.
      if (id === 'nandi-suryakund' && x >= 115 && X <= 156) continue
      const a = Math.atan2(X - x, Z - z)
      if (!paired && id!=='promenade') {
        const m = id === 'link' ? path : pavers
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
      }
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
              (px > 69 && px < 168 && pz > -56 && pz < 25) ||
              (pz > 460 && pz < 690 && px > 538) ||
              (pz > 122 && pz < 166) ||
              (pz < 6 && px < 94 && px > 70)
            )
              continue
            // Keep the path palm out of the Nandi platform. Draw the same
            // seeded values so the following stretches keep their planting.
            const plant = [px, pz, 8 + rand() * 5, rand() < 0.87 ? 1 : 0]
            // Preserve the generator sequence for other paths. The
            // independent long view has open fields beside this walkway.
            if(id==='promenade')continue
            if (id === 'nandi-devi' && forecourtBlocked(...local('nandi', px, pz))) continue
            if (!clearOfEasternApproach(px, pz, 1.4)) continue
            plants.push(plant)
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
  g.name = 'present-paths'
  return g
}
export function field() {
  // A single illustrative early landscape. Neither the edge of the clearing
  // nor the positions of these individual grasses and trees are survey data.
  const field = new T.Group(),
    rand = random(42)
  field.name = 'early-field'
  // The wooded approach in the Tamil recollection has no dated planting
  // inventory. Use irregular broadleaf cover and scrub without implying a
  // coconut crop or an ornamental planting scheme.
  const trees = [
    [17, -44, 10.5],
    [30, -59, 9],
    [27, 3, 10],
    [-4, -12, 16],
    [80, -53, 9],
    [78, 4, 13],
    [33, -12, 3.2],
    [7, -60, 5.3],
    [-17, -48, 6.6],
    [-31, -7, 10.4],
    [-14, -28, 3.5],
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
      return (
        c +
        Math.sign(i - 54) * (d * 1.22 + Math.max(0, d - 28) ** 2 * 0.18 + Math.max(0, d - 44) ** 3 * 1.45)
      )
    })
  const xs = axis(46),
    zs = axis(-25),
    mesh = new T.PlaneGeometry(1, 1, 108, 108)
  const p = mesh.attributes.position,
    uv = mesh.attributes.uv
  const tint = new Float32Array(p.count * 3)
  const mud = new T.Color(0x9a765d),
    dry = new T.Color(0x968669),
    green = new T.Color(0x757b59)
  const c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = xs[i % 109],
      z = zs[Math.floor(i / 109)],
      weight = 1 - T.MathUtils.smoothstep(Math.hypot(x - 46, z + 25), 30, 67),
      cover = 0.53 + weight * (growth(x, z) - 0.53)
    const relief = 0.5 + weight * (noise(x * 0.8, z * 0.8) - 0.5)
    const height = 0.008 + 0.004 * relief
    p.setXYZ(i, x, -z, height)
    uv.setXY(i, x / 3.8 + relief * 0.09, z / 3.8 + noise(z, x) * 0.09)
    let light = 0.84 + relief * 0.27
    for (const [tx, tz, h] of trees) {
      const radius = h * 0.77,
        dx = (tx - x) / radius,
        dz = (tz - z) / radius
      light *= 1 - 0.66 * Math.exp(-(dx * dx + dz * dz))
    }
    c.copy(mud)
      .lerp(dry, clamp(cover * 2))
      .lerp(green, clamp(cover * 2 - 1))
    tint.set([c.r * 3.42 * light, c.g * 4.07 * light, c.b * 5.34 * light], 3 * i)
  }
  mesh.setAttribute('color', new T.BufferAttribute(tint, 3))
  const soil = new T.MeshLambertMaterial({ map: texture('tilth'), vertexColors: true })
  // Large triangles at the edge of the field stretch vertex colours into
  // straight lines from above. Sample the same noise in world coordinates
  // beyond the clearing to avoid marks that could be mistaken for crop rows.
  const patches = new T.DataTexture(
    Uint8Array.from(seeds, (v) => 255 * v),
    128,
    128,
    T.RedFormat,
  )
  patches.magFilter = patches.minFilter = T.LinearFilter
  patches.wrapS = patches.wrapT = T.RepeatWrapping
  patches.needsUpdate = true
  soil.onBeforeCompile = (shader) => {
    shader.uniforms.patches = { value: patches }
    shader.fragmentShader =
      'uniform sampler2D patches;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 p = vMapUv;
        vec3 drift = texture2D(map,mat2(.125,-.13,.13,.125)*p).rgb;
        vec3 bed = texture2D(map,p * .019 + drift.xy*.039).rgb;
        diffuseColor.rgb *= (.62 + drift*1.32 + bed*1.56);
        vec2 q = p * 3.8;
        float macro = texture2D(patches,mat2(.00008,.00004,-.00004,.00008)*q).r;
        float stand = texture2D(patches,mat2(.00021,-.00014,.00014,.00021)*q + macro*.042).r;
        float scatter = texture2D(patches,q*.00081 + stand*.016).r;
        float dry = smoothstep(.23,.72,.50*macro+.32*stand+.18*scatter);
        vec3 landscape = mix(vec3(.6,.91,.72),vec3(1.13,.90,.80),dry) * (.78+.37*stand);
        diffuseColor.rgb *= mix(vec3(1.),landscape,smoothstep(30.,67.,distance(q,vec2(46.,-25.))));`,
      )
  }
  const earth = new T.Mesh(mesh, soil)
  earth.rotation.x = -PI / 2
  earth.receiveShadow = true
  field.add(earth)

  // Thin sprays of grass and seed heads, shared from generate-canopy.py.
  const map = texture('pasture')
  map.anisotropy = 2
  const shadeTex = document.createElement('canvas')
  shadeTex.width = shadeTex.height = 32
  const pen = shadeTex.getContext('2d')!
  const fade = pen.createRadialGradient(16, 16, 0, 16, 16, 16)
  fade.addColorStop(0, '#100902bc')
  fade.addColorStop(0.45, '#10090266')
  fade.addColorStop(1, '#10090200')
  pen.fillStyle = fade
  pen.fillRect(0, 0, 32, 32)
  const limit = 8120
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadeTex), transparent: true, depthWrite: false }),
    limit,
  )
  const mat2 = new T.Matrix4()
  const grass = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.43,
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
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `float incidence = abs(dot(normalize(vViewPosition), normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)))));
       diffuseColor.a *= smoothstep(0.09,0.25,incidence);
       #include <alphatest_fragment>`,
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
        tex.push(u + (a + 0.5) * 0.25, 0.007 + b * 0.986)
      }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  const tuft = new T.InstancedMesh(geo, grass, limit)
  const mat = new T.Matrix4(),
    scale = new T.Vector3()
  const variants = new T.InstancedBufferAttribute(new Float32Array(limit), 1)
  geo.setAttribute('variant', variants)
  let written = 0
  for (let i = 0; i < 18800 && written < limit; i++) {
    const a = rand() * PI * 2,
      r = rand() ** 1.27 * 42
    const x = 49 + r * Math.sin(a),
      z = -26 + r * Math.cos(a),
      cover = growth(x, z)
    if (rand() > 0.19 + 0.79 * Math.pow(cover, 1.22)) continue
    const thick = rand()
    const h = (0.121 + thick ** 1.7 * 0.322) * (0.58 + 0.59 * cover)
    mat
      .makeRotationY(rand() * PI)
      .scale(scale.set(h * (0.95 + 0.32 * thick), h, h * 1.19))
      .setPosition(x, -0.004, z)
    tuft.setMatrixAt(written, mat)
    shade.setMatrixAt(
      written,
      mat2
        .makeRotationX(-PI / 2)
        .scale(scale.set(h * 2.48, h * 1.83, 1))
        .setPosition(x, 0.014, z),
    )
    variants.setX(written, (written % 2) * 0.5)
    c.set(cover > 0.59 ? 0xcdd3de : 0xe9e2e9).multiplyScalar(0.68 + rand() * 0.59)
    tuft.setColorAt(written++, c)
  }
  tuft.count = shade.count = written
  tuft.castShadow = tuft.receiveShadow = true
  field.add(shade, tuft, grove(21, trees))
  return field
}
