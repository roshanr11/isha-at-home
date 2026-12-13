/**
 * Linga Bhairavi · Coimbatore. Illustrative exterior study in metres.
 * See research/devi.md and research/devicourt.md for assumed parameters and missing photo controls.
 * Model origin at front wall, local +Z faces arrival court, +Y is up.
 */
import * as T from 'three'
import { grove } from './grove'
import { shade, texture, random } from './forms'

type Point = [number, number, number]
type Colour = T.Color
const PI = Math.PI

/** A single indexed mesh per finish. Each face stores independent edge
 * shading and true-scale UVs, so the stone grain does not stretch. */
class Surface {
  // Curved profiles share analytic shading normals across adjacent facets
  // while retaining a hard break at each sharply turned edge.
  smooth: [number, Point][] = []
  positions: number[] = []
  colours: number[] = []
  uvs: number[] = []
  indices: number[] = []

  face(a: Point, b: Point, c: Point, d: Point, colour: Colour, shade = 1) {
    const n = this.positions.length / 3
    const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const v = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])
    const du = (a[0] * 0.31 + a[1] * 0.62) % 1,
      dv = (a[2] * 0.72 + a[0] * 0.51) % 1
    if (v > u) this.uvs.push(du, dv, du, dv + u, du + v, dv + u, du + v, dv)
    else this.uvs.push(du, dv, du + u, dv, du + u, dv + v, du, dv + v)
    for (const [i, p] of [a, b, c, d].entries()) {
      this.positions.push(...p)
      const k = i < 2 ? shade : 1
      this.colours.push(colour.r * k, colour.g * k, colour.b * k)
    }
    this.indices.push(n, n + 1, n + 2)
    if (c !== d) this.indices.push(n, n + 2, n + 3)
  }
  mesh(material: T.Material, name: string) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colours, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    for (const [i, n] of this.smooth) g.attributes.normal.setXYZ(i, ...n)
    const obj = new T.Mesh(g, material)
    obj.name = name
    obj.castShadow = true
    obj.receiveShadow = true
    return obj
  }
}

/** Periodic colour / relief field. Mixture of feldspar speckles, coarse
 * mottling, low-frequency iron stains and fine grain. No image downloads. */
function mineralMap(rand: () => number) {
  const n = 512
  const bytes = new Uint8Array(n * n * 4)
  const field = new Float32Array(n * n)
  for (const [frequency, amplitude] of [
    [3, 0.14],
    [8, 0.13],
    [16, 0.12],
    [32, 0.1],
    [64, 0.15],
    [192, 0.26],
    [382, 0.32],
  ]) {
    const lattice = Float32Array.from({ length: frequency ** 2 }, rand)
    const val = (x: number, y: number) => lattice[(x % frequency) + (y % frequency) * frequency]
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * frequency) / n,
          y = (j * frequency) / n
        const a = Math.floor(x),
          b = Math.floor(y),
          u = x - a,
          v = y - b
        const row = (k: number) => (1 - u) * val(a, k) + u * val(a + 1, k)
        field[i + j * n] += amplitude * ((1 - v) * row(b) + v * row(b + 1) - 0.5)
      }
  }
  for (let i = 0; i < n * n; i++) {
    const grain = field[i] + (rand() - 0.5) * 0.21
    const value = Math.max(0.14, Math.min(1, 0.72 + grain))
    // Warmer iron specks alongside cool, fine-grained quartz.
    bytes.set(
      [Math.min(255, value * 264), value * 250, Math.min(255, value * 236 + rand() * 22), 255],
      4 * i,
    )
  }
  const map = new T.DataTexture(bytes, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Approximate planting, intentionally outside the paved arrival route.
const plants = [
  [-13, -1, 11],
  [12.5, -3, 10, 1],
  [14, 12, 10],
  [-11.6, 14.3, 13, 1],
  [11.7, 25.4, 12, 1],
  [-14, 27.2, 10],
  [9, -13, 14, 1],
  [-10, -15, 12],
]

// Cluster broad ground cover under the existing trees. Six crossed cutouts
// per plant replace the many curved fronds formerly used for every shrub.
// Leave a break on the left for the Nandi path and the full forecourt clear.
function planting() {
  const bed = grove(594, plants)
  const rand = random(414)
  const clusters: number[][] = []
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const z = -2 + i * 0.93 + rand() * 0.4
      if (sign < 0 && Math.abs(z - 21.3) < 3.7) continue
      const x = sign * ((z < 0.5 ? 12.7 : 10.7) + rand() * 0.65)
      const size = 0.59 + 0.23 * Math.cos(z * 0.86) + rand() * 0.29
      clusters.push([x, z, size])
    }
  }
  // Understory at the foot of the oblique walls, with an irregular margin.
  for (let i = 0; i < 49; i++) {
    const z = -1 - rand() * 23,
      sign = i % 2 ? 1 : -1
    const x = sign * (13 + z * 0.46 + rand() * 2.8)
    clusters.push([x, z, 0.84 + rand() * 1.09])
  }
  const leaves = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({ map: texture('leaves'), alphaTest: 0.39, side: T.DoubleSide }),
    clusters.length * 6,
  )
  const base = shade(0, 0, 1, 1, 0.67)
  const shadow = new T.InstancedMesh(base.geometry, base.material, clusters.length)
  const transform = new T.Object3D()
  for (const [i, [x, z, h]] of clusters.entries()) {
    transform.rotation.set(-PI / 2, 0, rand() * PI)
    transform.position.set(x, 0.021, z)
    transform.scale.set(4.2 * h, 3.4 * h, 1)
    transform.updateMatrix()
    shadow.setMatrixAt(i, transform.matrix)
    for (let j = 0; j < 6; j++) {
      const t = j * 2.4,
        r = rand() * 0.43 * h
      transform.rotation.set(-rand() * 0.6, t, (rand() - 0.5) * 1.05, 'YXZ')
      transform.position.set(x + r * Math.cos(t), (0.22 + rand() * 0.21) * h, z + r * Math.sin(t))
      transform.scale.set((1.1 + rand() * 0.61) * h, (0.82 + rand() * 0.51) * h, 1)
      transform.updateMatrix()
      leaves.setMatrixAt(i * 6 + j, transform.matrix)
      leaves.setColorAt(i * 6 + j, new T.Color(0x92a570).multiplyScalar(0.56 + rand() * 0.74))
    }
  }
  leaves.receiveShadow = true
  // Contact shading is sufficient for these low plants on mobile.
  // Long arching leaves near the camera break up the plane of the hedge.
  // Their centre crease and curved profile stay legible at oblique angles
  // where flat plant cutouts would nearly disappear.
  const blade = new T.PlaneGeometry(1, 1, 2, 6)
  const positions = blade.attributes.position
  const tones: number[] = []
  for (let i = 0; i < positions.count; i++) {
    const t = positions.getY(i) + 0.5,
      w = positions.getX(i)
    positions.setXYZ(
      i,
      w * Math.pow(Math.max(0, Math.sin(t * PI)), 0.67) * 0.133,
      t * (1.6 - t * 0.86),
      t * t * 0.65 - 0.04 * Math.abs(w),
    )
    const k = 0.21 + 0.79 * t
    tones.push(k * (1 - Math.abs(w) * 0.28), k, 0.87 * k)
  }
  blade.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  blade.computeVertexNormals()
  // Fine ribbing follows the length of each blade.
  const ribs = document.createElement('canvas')
  ribs.width = 128
  ribs.height = 256
  const ctx = ribs.getContext('2d')!
  ctx.fillStyle = '#a8bf85'
  ctx.fillRect(0, 0, 128, 256)
  for (let i = 0; i < 285; i++) {
    const x = rand() * 128
    ctx.strokeStyle = i % 2 ? '#40513352' : '#f7f59955'
    ctx.lineWidth = 0.3 + rand() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, 256)
    ctx.quadraticCurveTo(x + (x - 64) * 0.13, rand() * 256, x, 0)
    ctx.stroke()
  }
  ctx.fillStyle = '#eddf91'
  ctx.fillRect(63, 0, 2, 256)
  const ribMap = new T.CanvasTexture(ribs)
  ribMap.colorSpace = T.SRGBColorSpace
  const fronds = new T.InstancedMesh(
    blade,
    new T.MeshLambertMaterial({ map: ribMap, side: T.DoubleSide, vertexColors: true }),
    160,
  )
  for (let i = 0; i < 20; i++) {
    const sign = i % 2 === 0 ? -1 : 1
    const x = sign * (10.66 + rand() * 0.42)
    const z = 6 + Math.floor(i / 2) * 1.21 + rand() * 0.35
    const size = 0.82 + rand() * 0.68
    for (let k = 0; k < 8; k++) {
      const j = i * 8 + k
      transform.position.set(x, 0.018, z)
      transform.rotation.set(rand() * 0.85 - 0.63, k * 2.39 + z, rand() * 0.72 - 0.36, 'YXZ')
      transform.scale.setScalar(size * (0.62 + rand() * 0.53))
      transform.updateMatrix()
      fronds.setMatrixAt(j, transform.matrix)
      fronds.setColorAt(j, new T.Color(0x939b62).multiplyScalar(0.48 + 0.56 * rand()))
    }
  }
  fronds.receiveShadow = true
  bed.add(leaves, shadow, fronds)
  return bed
}

/** Feet-relative heights and body clearance in the model's LOCAL frame.
 * Use only while the corresponding version is visible. */
export function deviHeight(x: number, z: number) {
  const a = Math.abs(x)
  if (z < 0 || a > 10 || z > 30) return 0
  if (a <= 8.5 && z <= 16) return 0.6
  if (a <= 4.5 && z <= 17.52) return z < 16.52 ? 0.6 : z < 17.02 ? 0.42 : 0.24
  return 0.06
}

export function deviBlocked(x: number, z: number, includePlanting = true) {
  const a = Math.abs(x)
  if (z < 0.76 && z > -25 && a < 12.1 + (Math.min(0, z) * 11.5) / 24) return true
  if (Math.hypot(x, z - 20.5) < 0.94 || Math.hypot(a - 3.6, z - 19.6) < 0.82) return true
  if (a > 3.02 && a < 4.66 && Math.abs(z - 14.82) < 0.43) return true
  if (z > 0.75 && z < 7.45 && Math.abs(a - 7.4) < 0.32) return true
  if (Math.abs(a - 7) < 0.8 || Math.abs(a - 2.4) < 0.8)
    if ([1.6, 7.5, 13.4].some((c) => Math.abs(z - c) < 0.8)) return true
  // Access the raised plinth by the steps only.
  if (a > 4.24 && a < 8.78 && z > 0 && z < 16.26 && (a > 8.22 || z > 15.74)) return true
  return (
    includePlanting &&
    plants.some(([u, v, h, palm]) => Math.hypot(x - u, z - v) < 0.3 + h * (palm ? 0.017 : 0.038))
  )
}

// The immutable atlas contains daylight access and visibility to the modeled
// lamp wicks. The actual sun and per-era visibility are evaluated at draw time.
function lampLight(
  material: T.MeshStandardMaterial,
  intensity: { value: number },
  finish: 'stone' | 'brass' | 'wood' | 'silk' = 'stone',
) {
  const court = texture('devicourt')
  court.colorSpace = T.NoColorSpace
  court.wrapS = court.wrapT = T.ClampToEdgeWrapping
  court.flipY = false
  court.anisotropy = 1
  material.customProgramCacheKey = () => 'devi-court-' + finish
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lampIntensity = intensity
    shader.uniforms.courtLight = { value: court }
    shader.defines = { ...shader.defines, ['DEVI_' + finish.toUpperCase()]: 1 }
    const varying = 'varying vec3 shrine, localFace;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nshrine=position; localFace=normal;',
      )
    shader.fragmentShader =
      varying +
      'uniform float lampIntensity; uniform sampler2D courtLight;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=vec3(abs(shrine.x),shrine.y,shrine.z);
      vec2 tower=p.xz-vec2(3.6,19.6);
      vec2 tray=p.xz-vec2(3.84,14.82);
      vec2 axis=p.xz-vec2(0.,20.5);
      vec2 post=vec2(min(abs(p.x-2.4),abs(p.x-7.)),min(abs(p.z-7.5),abs(abs(p.z-7.5)-5.9)));
      float nearPost=max(post.x,post.y);
      float daytime=1.-smoothstep(.16,1.,lampIntensity);
      vec3 plane=abs(localFace);
      float floorArea=step(.98,localFace.y)*step(.0,p.z)*step(p.y,.604)*step(.051,p.y);
      float backWall=step(.98,localFace.z)*step(-.01,p.z)*step(p.z,.046)*step(.59,p.y);
      float ceiling=step(.98,-localFace.y)*step(5.371,p.y)*step(p.y,5.394);
      vec3 courtSample=vec3(.55,0.,.92);
      float mapped=0.;
      #if defined(DEVI_STONE) || defined(DEVI_WOOD)
        // Disjoint planes in the linear light map. Explicit mip selection
        // prevents seams where a tread meets the riser or a beam crosses it.
        vec3 metric=max(abs(dFdx(shrine)),abs(dFdy(shrine)));
        float lod=clamp(log2(max(.05,max(metric.x,max(metric.y,metric.z)))*20.),0.,2.8);
        #ifdef DEVI_STONE
          mapped=max(floorArea,backWall);
        #else
          mapped=ceiling;
        #endif
        if(mapped>.5){
          float atlasY=ceiling>.5 ? 776.+p.z*20. : backWall>.5 ? 608.+p.y*20. : p.z*20.;
          courtSample=textureLod(courtLight,vec2((shrine.x+12.)/24.,atlasY/1096.),lod).rgb;
        }
      #endif
      #ifdef DEVI_STONE
        vec2 projection=plane.y>max(plane.x,plane.z)?shrine.xz:plane.x>plane.z?shrine.zy:shrine.xy;
        vec2 macroUV=mat2(.91,.402,-.402,.91)*projection*.145;
        float broad=smoothstep(.62,.85,p.y);
        float patchValue=texture2D(map,macroUV).r;
        float salt=texture2D(map,macroUV*2.53).r;
        float wear=texture2D(map,projection*.52+vec2(.18,.42)).r;
        float pale=smoothstep(.31,.7,vColor.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*.73,.49*broad+.14);
        diffuseColor.rgb*=.65+.43*patchValue;
        diffuseColor.rgb*=mix(vec3(.72,.67,.59),vec3(1.11,1.14,1.2),smoothstep(.40,.91,salt));
        diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*.79,pale*.49*broad);
        diffuseColor.rgb*=mix(vec3(.96,1.,1.06),vec3(1.05,1.,.925),smoothstep(.42,.94,wear));
        // Faint moisture staining along the foot of the pale walls.
        diffuseColor.rgb*=1.-.26*pale*exp(-abs(p.y-.61)*(1.7+wear*7.));
        bool inside=p.y>.59 && p.y<.605 && p.z<16.001;
        vec2 q=inside?vec2(shrine.x+.5,p.z):vec2((shrine.x+10.)*.8+.5*mod(floor(p.z),2.),p.z);
        vec2 rem=fract(q), edgeDist=min(rem,1.-rem);
        float cut=min(edgeDist.x,edgeDist.y);
        float px=max(fwidth(shrine.x),fwidth(p.z));
        float mark=floorArea*(inside||p.y<.063?1.:0.)*(1.-smoothstep(.014,.08,px));
        float rim=(1.-smoothstep(.002,.016+px,cut))*(.19+patchValue);
        float groove=(1.-smoothstep(.0,.02+px,cut))*.49;
        diffuseColor.rgb*=1.+mark*(rim*smoothstep(.006,.015,cut)*.69-groove);
      #elif defined(DEVI_WOOD)
        // Choose the axis of each structural member even on triangular end
        // caps, where the original per-face UVs change at every diagonal.
        vec2 woodUV=vec2(shrine.y,shrine.x+shrine.z);
        if(p.y>5.)woodUV=p.y<5.26||p.z>15.045?shrine.xz:shrine.zx;
        else if(p.x>7.34 && p.z<7.21 && plane.y>.5) woodUV=shrine.zy;
        float swirl=texture2D(map,woodUV*vec2(.36,1.9)).r;
        float timber=texture2D(map,woodUV*vec2(.17,3.1)+vec2(.1,.17*swirl)).r;
        float pores=texture2D(map,woodUV*vec2(.38,11.2)+vec2(.14,.47*timber)).r;
        float ring=smoothstep(.45,.92,timber*.56+pores*.44);
        diffuseColor.rgb*=mix(vec3(.45,.43,.41),vec3(1.45,1.32,1.21),ring);
        float joist=abs(fract(shrine.x/.45+.5)-.5)*.45;
        diffuseColor.rgb*=1.-.24*exp(-max(0.,joist-.071)*36.)*ceiling;
      #elif defined(DEVI_SILK)
        // Threads follow the screen, with a footprint-dependent cutoff so
        // the weave does not shimmer in the long entrance view.
        vec2 warp=shrine.xy*vec2(337.,483.);
        vec2 threadMask=1.-smoothstep(vec2(.18),vec2(.7),fwidth(warp));
        float weave=dot(threadMask,cos(warp*6.283185))*.053;
        float fold=.46+.54*smoothstep(.032,.239,shrine.z);
        diffuseColor.rgb*=vec3(1.08,1.07,1.03)*(1.+weave)*(.74+fold*.41);
      #endif
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          #ifdef DEVI_STONE
            roughnessFactor=mix(.86+.09*wear,.36+.31*salt,floorArea);
          #elif defined(DEVI_WOOD)
            roughnessFactor=.78-.2*ring;
          #elif defined(DEVI_BRASS)
            // The recessed, oxidised parts scatter the reflection.
            roughnessFactor=clamp(.115+roughnessFactor*.56+.24*(1.-vColor.r),.145,.65);
          #endif
        `,
        )
        .replace(
          '#include <aomap_fragment>',
          `
          #include <aomap_fragment>
          // The solar pass already has a shadow map. Occlude only indirect
          // light. A small warm floor bounce lifts the sheltered surfaces.
          float underEave=(1.-smoothstep(8.7,9.65,p.x))*(1.-smoothstep(14.35,15.6,p.z))
              *step(.01,p.z)*step(p.y,5.4);
          float visibility=mix(1.-.34*underEave,
            (.32+.68*courtSample.r)*(.43+.64*courtSample.b),mapped);
          vec3 reflectedTint=mix(vec3(1.),vec3(1.17,1.06,.99),underEave*(1.-courtSample.r));
          reflectedLight.indirectDiffuse*=visibility*reflectedTint;
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float ao=1.-.41*exp(-7.*abs(p.y-.6))*step(.605,p.y)*step(p.z,16.);
      ao*=1.-.32*exp(-7.5*abs(p.y-5.25))*step(p.y,5.4)*step(p.z,16.2);
      ao*=1.-.37*exp(-max(0.,nearPost-.172)*9.)*step(1.635,p.y)*step(p.y,1.655);
      ao*=1.-.22*exp(-4.*abs(length(axis)-.96))*step(p.y,.08);
      float light=.24*exp(-.39*dot(tower,tower))+.33*exp(-.62*dot(tray,tray));
      light+=.056*exp(-abs(p.z-.35)*.7-.11*p.x);
      light+=.066*exp(-.085*(p.z-13.)*(p.z-13.))+.024*exp(-.19*dot(axis,axis));
      light*=1.-.87*smoothstep(3.5,5.6,p.y);
      light=mix(light,courtSample.g*courtSample.g*1.76+.032*light,mapped);
      float viewCos=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      #ifdef DEVI_BRASS
        // The reflected ray is evaluated in the local temple frame. A ray
        // reaching the soffit sees the dark timber instead of an open sky.
        vec3 world=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec3 ray=vec3(-.570714*world.x-.821149*world.z,world.y,.821149*world.x-.570714*world.z);
        vec2 meet=shrine.xz+(5.28-shrine.y)*ray.xz/max(.012,ray.y);
        float shadeRoof=(1.-smoothstep(9.1,10.,abs(meet.x)))*(1.-smoothstep(15.,16.,meet.y))*step(0.,meet.y)*step(.012,ray.y);
        float sky=smoothstep(-.078,.075,ray.y);
        float glint=exp(-13.*abs(ray.y-.035));
        float crowns=sin(ray.x*16.+ray.z*4.1)*sin(ray.z*11.7-ray.x*6.9);
        float gaps=smoothstep(-.13,.29,crowns);
        vec3 outside=mix(vec3(.22,.172,.136),vec3(.63,.87,1.28),sky);
        outside+=vec3(1.36,1.23,1.08)*glint;
        outside*=mix(1.,.105,gaps*(1.-smoothstep(.045,.52,abs(ray.y))));
        outside=mix(outside,vec3(.095,.053,.034),shadeRoof);
        float collar=smoothstep(.1,.32,roughnessFactor);
        vec3 conductor=mix(diffuseColor.rgb,vec3(1.),pow(1.-viewCos,5.));
        vec3 reflectance=conductor*mix(outside,vec3(.21,.184,.155),collar*.54);
        float aboveTray=fract((p.y-1.05)/.4)*.4;
        float wickReflection=exp(-32.*min(aboveTray,.4-aboveTray));
        float nearTower=step(.92,p.y)*step(p.y,3.13)*step(length(tower),.415);
        float belowDish=smoothstep(.18,.4,aboveTray)*nearTower;
        reflectance*=1.-.71*belowDish;
        outgoingLight+=reflectance*(.037+.68*daytime);
        float wickPhase=atan(tower.y,tower.x)*9.;
        float sparkle=pow(max(.0,cos(wickPhase)),8.);
        light*=.14+.51*glint;
        light+=wickReflection*nearTower*(.74+sparkle*1.25);
        outgoingLight+=vec3(1.,.57,.19)*(.05+.37*lampIntensity)*wickReflection*nearTower;
      #elif defined(DEVI_WOOD)
        // Reflected apron light is strongest along the open eaves.
        float bounce=(.12+.27*max(smoothstep(3.5,10.,p.x),smoothstep(8.,15.8,p.z)))*underEave;
        outgoingLight+=daytime*vec3(1.03,.94,.85)*bounce*diffuseColor.rgb;
        outgoingLight+=vec3(.032,.024,.017)*daytime*pow(1.-viewCos,4.);
      #elif defined(DEVI_SILK)
        outgoingLight+=diffuseColor.rgb*(.095+.32*pow(1.-viewCos,3.))*(1.-lampIntensity*.56);
      #elif defined(DEVI_STONE)
        // Weak, rough grazing reflection from the courtyard opening.
        float polished=(1.-smoothstep(.41,.82,roughnessFactor))*floorArea;
        outgoingLight+=vec3(.083,.077,.064)*polished*pow(1.-viewCos,4.)*courtSample.r*daytime;
      #endif
      outgoingLight=ao*(outgoingLight+lampIntensity*vec3(1.,.397,.092)*light*sqrt(max(diffuseColor.rgb,vec3(0.))));
      #include <opaque_fragment>`,
        )
  }
  return material
}

export function devi(intensity = { value: 0.16 }): T.Group {
  const group = new T.Group()
  group.name = 'Linga Bhairavi · illustrative courtyard'
  let seed = 34171
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const tint = (c: number, f = 1) => new T.Color(c).multiplyScalar(f)
  const stone = new Surface(),
    wood = new Surface(),
    silk = new Surface(),
    metal = new Surface(),
    flowers = new Surface(),
    fire = new Surface()
  const distant = new Surface()
  const lights: number[] = []
  const dark = tint(0x302724),
    joint = tint(0x534a41),
    deep = tint(0x251c16)
  const granite = () => tint(0x80786b, 0.78 + rand() * 0.36)
  const brass = tint(0xf6da91),
    patina = tint(0x997442),
    bright = tint(0xffcf74)
  const edge = 23,
    apothem = edge / (2 * Math.sqrt(3))
  const top = 7.35,
    door = 3.2
  // The annotated overhead view (devi-roof) distinguishes a pale triangular
  // roof from a darker, shorter forehall cover. Dimensions are illustrative.
  const roof = tint(0xf7efe1)
  const cover = 15.4
  const eave = -6.3,
    span = 9.6,
    half = 5
  const point = (x: number, y: number, z: number): Point => [x, y, z]

  // Local frame per face, tangent X and outward Z.
  let cs = 1,
    sn = 0,
    origin = 0,
    shell = false
  function vertex(x: number, y: number, z: number): Point {
    const depth = x * sn + (z + origin) * cs
    return [x * cs - (z + origin) * sn, y, shell ? ((depth - apothem) * 24) / (3 * apothem) : depth]
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colour: Colour,
    s = stone,
    shade = 0.8,
  ) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2
    const A = vertex(a, y, l),
      B = vertex(b, y, l),
      C = vertex(b, y, r),
      D = vertex(a, y, r)
    const E = vertex(a, y + h, l),
      F = vertex(b, y + h, l),
      G = vertex(b, y + h, r),
      H = vertex(a, y + h, r)
    s.face(D, C, G, H, colour, shade)
    s.face(B, A, E, F, colour, shade)
    s.face(C, B, F, G, colour, shade)
    s.face(A, D, H, E, colour, shade)
    s.face(H, G, F, E, colour)
    s.face(A, B, C, D, colour, 0.6)
  }
  function turn(
    x: number,
    z: number,
    profile: [number, number][],
    colour: Colour,
    s = metal,
    segments = 28,
  ) {
    // Blend the meridian normal across small changes in a turned profile.
    // Preserve crisp lips and square shoulders on much sharper transitions.
    const slopes = profile.slice(1).map(([h, r], k) => {
      const a = h - profile[k][0],
        b = profile[k][1] - r
      const l = Math.max(0.00001, Math.hypot(a, b))
      return [a / l, b / l]
    })
    function at(i: number, k: number): Point {
      const t = (2 * PI * i) / segments,
        [h, r] = profile[k]
      return vertex(x + Math.cos(t) * r, h, z + Math.sin(t) * r)
    }
    for (let i = 0; i < segments; i++)
      for (let j = 1; j < profile.length; j++) {
        const start = s.positions.length / 3
        s.face(at(i + 1, j - 1), at(i, j - 1), at(i, j), at(i + 1, j), colour, s === metal ? 0.84 : 0.68)
        if (s === fire) continue
        for (const [k, sector] of [i + 1, i, i, i + 1].entries()) {
          const t = (sector * 2 * PI) / segments
          let [a, b] = slopes[j - 1]
          const adj = slopes[k < 2 ? j - 2 : j]
          if (adj && a * adj[0] + b * adj[1] > 0.76) {
            a += adj[0]
            b += adj[1]
            const l = Math.hypot(a, b)
            a /= l
            b /= l
          }
          s.smooth.push([start + k, [Math.cos(t) * a, b, Math.sin(t) * a]])
        }
      }
  }

  // Horizontal courses with real bevels on outer edges. Each row describes
  // height above ground, width and either depth or a square section.
  type Section = [number, number, number?]
  function course(x: number, z: number, sections: Section[], colour: Colour, s = stone, cut = 0.04) {
    function ring([y, width, depth = width]: Section) {
      const a = width * 0.5,
        b = depth * 0.5,
        t = Math.min(a * 0.85, b * 0.85, cut)
      return [
        point(x - a + t, y, z + b),
        point(x + a - t, y, z + b),
        point(x + a, y, z + b - t),
        point(x + a, y, z - b + t),
        point(x + a - t, y, z - b),
        point(x - a + t, y, z - b),
        point(x - a, y, z - b + t),
        point(x - a, y, z + b - t),
      ]
    }
    let previous = ring(sections[0])
    const cap = (ring: Point[]) => {
      for (let j = 1; j < 7; j++) s.face(ring[0], ring[j], ring[j + 1], ring[j + 1], colour)
    }
    cap(previous.slice().reverse())
    for (const section of sections.slice(1)) {
      const next = ring(section)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8
        s.face(previous[i], previous[j], next[j], next[i], colour, 0.86)
      }
      previous = next
    }
    cap(previous)
  }

  // Joint bed and individual honed slabs. The edge walk meets the site at z=30.
  block(0, -0.08, 15, 20, 0.114, 30, dark)
  for (let row = 0; row < 30; row++) {
    let x = -10
    for (let col = 0; x < 9.99; col++) {
      const w = Math.min(10 - x, col === 0 && row % 2 === 1 ? 0.625 : 1.25)
      const z = 0.5 + row
      const rim = Math.min(1, 0.83 + Math.max(z - 16, Math.abs(x) - 8.5) * 0.088)
      const contact = Math.min(
        Math.hypot(x + w * 0.5, z - 20.5),
        Math.hypot(Math.abs(x + w * 0.5) - 3.6, z - 19.6),
      )
      const shadow = rim * Math.min(1, 0.76 + contact * 0.19)
      if (row >= 16 || Math.abs(x + w * 0.5) > 7.7) {
        const y = 0.057 + rand() * 0.004
        const col = tint(0xbcb7af, (0.83 + rand() * 0.25) * shadow)
        if (row === 29 || x < -9.9 || x + w > 9.9)
          block(x + w / 2, -0.02, z, w - 0.009, 0.02 + y, 0.993, col)
        else
          stone.face(
            point(x, y, z + 0.497),
            point(x + w - 0.009, y, z + 0.497),
            point(x + w - 0.009, y, z - 0.497),
            point(x, y, z - 0.497),
            col,
          )
      }
      x += w
    }
  }

  // Three full elevations, mitered bands and a plain cap. Closed threshold
  // prevents a conjectural view of the interior or the deity.
  function band(y: number, h: number, d: number, colour: Colour) {
    const a = edge / 2 + d * Math.sqrt(3)
    const A = vertex(-a, y, d),
      B = vertex(a, y, d),
      C = vertex(a, y + h, d),
      D = vertex(-a, y + h, d)
    stone.face(A, B, C, D, colour, 0.76)
    const centre = point(0, y + h, -8),
      base = point(0, y, -8)
    stone.face(D, C, centre, centre, colour)
    stone.face(B, A, base, base, colour, 0.5)
  }
  shell = true
  for (let side = 0; side < 3; side++) {
    cs = Math.cos((-side * 2 * PI) / 3)
    sn = Math.sin((-side * 2 * PI) / 3)
    origin = apothem
    const front = side === 0
    const width = edge / 2
    const A = vertex(-width, 0, 0),
      B = vertex(width, 0, 0),
      C = vertex(width, 4.2, 0),
      D = vertex(-width, 4.2, 0)
    const E = vertex(-width, top, 0),
      F = vertex(width, top, 0),
      centre = point(0, top, -8)
    distant.face(A, B, C, D, tint(0xd8cebb), 0.5)
    distant.face(D, C, F, E, tint(0x9e563e))
    distant.face(E, F, centre, centre, roof)
    band(-0.08, 0.21, 0.25, dark)
    band(0.13, 0.23, 0.17, granite())
    band(0.36, 0.12, 0.21, granite())
    band(0.48, 0.12, 0.12, dark)
    band(top - 0.38, 0.12, 0.1, dark)
    band(top - 0.26, 0.065, 0.14, granite())
    band(top - 0.195, 0.12, 0.27, deep)
    band(top - 0.075, 0.09, 0.31, tint(0x655c4f))
    band(top + 0.015, 0.04, 0.25, roof)
    const intervals = front
      ? [
          [-edge / 2, -door],
          [door, edge / 2],
        ]
      : [[-edge / 2, edge / 2]]
    for (const [start, end] of intervals) {
      block(
        (start + end) / 2,
        0.59,
        -0.18,
        end - start,
        3.61,
        0.36,
        tint(0xf5ebd4, front ? 0.87 : 1),
        stone,
        0.62,
      )
      block((start + end) / 2, 4.2, -0.18, end - start, top - 4.2, 0.36, tint(0x713629))
    }
    if (front) block(0, 5.5, -0.18, door * 2, top - 5.5, 0.36, tint(0x57261b))
    // Broad red masonry courses with slight colour and depth shifts.
    for (let j = 0; j < 15; j++) {
      const y = 4.2 + j * 0.185
      for (const [start, end] of front && y < 5.5 ? intervals : [[-edge / 2, edge / 2]]) {
        let x = start
        while (x < end - 0.01) {
          let w = x === start && j % 2 === 0 ? 0.32 : 0.58 + rand() * 0.09
          if (x + w > end - 0.18) w = end - x
          const shade = Math.min(1, 0.58 + 0.14 * j, 0.52 + (16 - j) * 0.24)
          const col = tint(0xb56046, (0.82 + 0.35 * rand()) * shade)
          const depth = 0.021 + rand() * 0.014
          stone.face(
            vertex(x, y, depth),
            vertex(x + w - 0.009, y, depth),
            vertex(x + w - 0.009, y + 0.176, depth),
            vertex(x, y + 0.176, depth),
            col,
            0.82,
          )
          x += w
        }
      }
    }
  }
  cs = 1
  sn = 0
  origin = 0
  shell = false
  // Distant silhouette and floor. The tower lamps remain visible as thin
  // uprights beyond the point where the individual flames become subpixel.
  block(0, 0, 15, 20, 0.055, 30, tint(0x897f71), distant)
  block(0, 0.055, 8, 17, 0.54, 16, joint, distant)
  block(0, 0.055, 16.74, 9, 0.27, 1.48, joint, distant)
  block(0, 5.23, cover / 2, 19.56, 0.64, cover, tint(0x807e7f), distant)
  for (const sign of [-1, 1]) {
    block(sign * 1.6, 0.6, 0.08, 3.2, 4.9, 0.2, tint(sign > 0 ? 0x334a35 : 0x781615), distant)
    block(sign * 3.6, 0.055, 19.6, 0.35, 3.47, 0.35, patina, distant)
    for (const x of [2.4, 7])
      for (const z of [1.6, 13.4]) {
        block(sign * x, 0.6, z, 0.93, 1, 0.93, joint, distant)
        block(sign * x, 1.6, z, 0.31, 3.64, 0.31, deep, distant)
      }
  }
  // Roof lattice in a shallow triangular recess. The opaque shadow below
  // retains the unknown interior.
  const cap = top + 0.071,
    grille = tint(0x57595a)
  const left = point(-half, cap, eave),
    right = point(half, cap, eave),
    tip = point(0, cap, eave - span)
  stone.face(left, right, tip, tip, tint(0x36383d))
  // Retain the opening during flight when individual bars are subpixel.
  distant.face(left, right, tip, tip, tint(0x404348))
  // Clip each crossbar to the true sloped edge of the roof aperture.
  for (let i = 0; i < 17; i++) {
    const f = i / 17
    block(0, cap, eave - f * span, half * 2 * (1 - f), 0.068, 0.066, grille)
  }
  for (let i = -8; i <= 8; i++) {
    const f = Math.abs(i) / 9
    block((half * i) / 9, cap, eave - ((1 - f) * span) / 2, 0.057, 0.055, (1 - f) * span, grille)
  }
  for (const sign of [-1, 1]) {
    cs = Math.cos(sign * Math.atan2(span, half))
    sn = Math.sin(sign * Math.atan2(span, half))
    // Rotate the section about its midpoint on the sloping boundary.
    origin = (-sign * half * sn - span * cs) / 2 + eave * cs
    const mid = (sign * half * cs) / 2 + (eave - span / 2) * sn
    block(mid, cap, 0, Math.hypot(half, span), 0.119, 0.165, joint)
  }
  cs = 1
  sn = origin = 0
  block(0, cap, eave, half * 2 + 0.12, 0.119, 0.165, joint)

  block(0, 0.06, 8, 17, 0.49, 16, granite())
  block(0, 0.13, 8, 17.14, 0.06, 16.12, dark)
  course(
    0,
    8,
    [
      [0.47, 17, 16],
      [0.51, 17.15, 16.13],
      [0.56, 17.15, 16.13],
      [0.597, 17.08, 16.06],
    ],
    joint,
  )
  for (let x = -8; x <= 8; x++)
    for (let z = 0; z < 16; z++) {
      // Keep diffuse light positive even at the deepest part of the portico.
      // Negative values here previously entered the lamp shader's square root.
      const distanceToEdge = Math.min(8.5 - Math.abs(x), 15.5 - z)
      const k = 0.93 + 0.07 * Math.exp(-distanceToEdge * 0.47)
      stone.face(
        point(x - 0.496, 0.6, z + 0.996),
        point(x + 0.496, 0.6, z + 0.996),
        point(x + 0.496, 0.6, z),
        point(x - 0.496, 0.6, z),
        tint(0x968b7f, (0.87 + 0.25 * rand()) * k),
      )
    }
  for (let i = 0; i < 3; i++) {
    const depth = 1.52 - 0.5 * i
    block(0, 0.06 + i * 0.18, 16 + depth / 2, 9, 0.16, depth, joint)
    const h = 0.19 + i * 0.18
    // Individual lengths keep a fine joint at each stone nosing.
    for (let j = -3; j <= 3; j++) {
      const w = 9.07 / 7
      course(
        j * w,
        16 + depth / 2,
        [
          [h, w - 0.026, depth + 0.032],
          [h + 0.027, w - 0.004, depth + 0.063],
          [h + 0.05, w - 0.016, depth + 0.044],
        ],
        granite(),
        stone,
        0.012,
      )
    }
  }
  // Covered approach. Timber soffit and rhythm of dark posts on stone plinths.
  const teak = tint(0x74503b),
    ebony = tint(0x382d28)
  course(
    0,
    (cover - 0.16) / 2,
    [
      [5.38, 19.02, cover - 0.24],
      [5.45, 19.12, cover - 0.16],
      [5.545, 19.12, cover - 0.16],
      [5.59, 19.08, cover - 0.19],
      [5.7, 19.08, cover - 0.19],
    ],
    teak,
    wood,
  )
  course(
    0,
    cover / 2,
    [
      [5.69, 19.36, cover - 0.17],
      [5.734, 19.56, cover],
      [5.84, 19.56, cover],
      [5.87, 19.48, cover - 0.08],
    ],
    tint(0x85868d, 0.95 + rand() * 0.1),
  )
  block(0, 5.58, (cover - 0.14) / 2, 19.22, 0.07, cover - 0.14, dark, wood)
  course(
    0,
    cover - 0.2,
    [
      [5.337, 19.11, 0.15],
      [5.35, 19.14, 0.18],
      [5.394, 19.14, 0.18],
      [5.41, 19.12, 0.154],
    ],
    tint(0x986c4e),
    wood,
    0.012,
  )
  for (let j = -20; j <= 20; j++) {
    const d = cover - 0.36
    course(
      j * 0.45,
      d * 0.5,
      [
        [5.26, 0.117, d - 0.022],
        [5.271, 0.138, d],
        [5.398, 0.138, d],
      ],
      tint(0x65432f, 0.85 + rand() * 0.32),
      wood,
      0.008,
    )
  }
  for (const z of [1.6, 7.5, 13.4]) {
    course(
      0,
      z,
      [
        [5.03, 18.05, 0.27],
        [5.07, 18.15, 0.3],
        [5.265, 18.15, 0.3],
      ],
      ebony,
      wood,
    )
    for (const x of [-7, -2.4, 2.4, 7]) {
      course(
        x,
        z,
        [
          [0.6, 1.02],
          [0.625, 1.04],
          [0.69, 1.04],
          [0.747, 0.94],
          [0.78, 0.94],
          [0.805, 0.88],
        ],
        joint,
        stone,
        0.078,
      )
      course(
        x,
        z,
        [
          [0.805, 0.88],
          [0.833, 0.92],
          [0.867, 0.92],
          [0.9, 0.86],
          [1.341, 0.86],
          [1.38, 0.92],
          [1.42, 0.92],
          [1.45, 0.89],
        ],
        granite(),
        stone,
        0.071,
      )
      // Shallow coiling relief on the front plinth, stylized only.
      if (z > 12) {
        // Two rounded coils carved out of the same inset, alternately
        // crossing. The shape is illustrative. No image or motif is traced.
        const shade = tint(0x696059)
        block(x, 0.847, z + 0.442, 0.715, 0.534, 0.032, shade)
        for (const sign of [-1, 1]) {
          const tone = tint(0x988a76)
          function section(u: number, a: number): Point {
            const v = u * 2 * PI
            const taper = Math.min(1, 0.12 + Math.sin(u * PI) * 7)
            const dx = 0.206 * sign * Math.cos(v) * 2 * PI,
              dy = 0.485
            const off = (Math.sin(a) * 0.034 * taper) / Math.hypot(dx, dy)
            const relief = Math.cos(a) * 0.035 + sign * 0.015 * Math.cos(v)
            return [
              x + 0.206 * sign * Math.sin(v) + off * dy,
              0.872 + u * 0.485 - off * dx,
              z + 0.467 + relief * taper,
            ]
          }
          for (let j = 0; j < 42; j++)
            for (let k = 0; k < 5; k++) {
              const a = (k / 5 - 0.5) * PI,
                b = ((k + 1) / 5 - 0.5) * PI
              stone.face(
                section(j / 42, a),
                section(j / 42, b),
                section((j + 1) / 42, b),
                section((j + 1) / 42, a),
                tone.clone().multiplyScalar(k === 0 || k === 4 ? 0.54 : 1),
                0.97,
              )
            }
        }
      }
      course(
        x,
        z,
        [
          [1.448, 0.9],
          [1.482, 0.99],
          [1.53, 0.99],
          [1.56, 0.93],
        ],
        joint,
        stone,
        0.047,
      )
      course(
        x,
        z,
        [
          [1.56, 0.93],
          [1.586, 0.95],
          [1.612, 0.95],
          [1.645, 0.875],
        ],
        granite(),
      )
      course(
        x,
        z,
        [
          [1.645, 0.4],
          [1.73, 0.4],
          [1.77, 0.377],
          [1.79, 0.337],
          [1.81, 0.37],
          [1.84, 0.37],
          [1.91, 0.292],
          [2.08, 0.284],
          [4.52, 0.265],
          [4.585, 0.29],
          [4.66, 0.41],
          [4.706, 0.41],
          [4.735, 0.375],
          [4.78, 0.539],
          [4.815, 0.54],
          [4.851, 0.482],
          [4.91, 0.664, 0.622],
          [4.98, 0.82, 0.69],
          [5.03, 0.82, 0.69],
        ],
        ebony,
        wood,
        0.071,
      )
      for (const y of [1.915, 1.97, 4.495])
        course(
          x,
          z,
          [
            [y, 0.295],
            [y + 0.018, 0.295],
          ],
          brass,
          metal,
          0.071,
        )
    }
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j <= 21; j++) block(sign * 7.4, 0.6, 1.8 + 0.25 * j, 0.07, 3.2, 0.064, ebony, wood)
    for (let i = 0; i < 14; i++) block(sign * 7.4, 0.62 + 0.24 * i, 4.43, 0.076, 0.064, 5.4, ebony, wood)
  }
  // A screen across the inner threshold; drapes only, no interior.
  block(0, 0.6, -0.08, 6.46, 4.96, 0.12, deep)
  for (const sign of [-1, 1]) {
    // Unequal folds fan out from the top rail. The woven hems follow
    // the same displaced surface and sag gently between the fixed ends.
    const rows = [0, 0.095, 0.12, 0.159, 0.175, 0.24, 0.73, 1.72, 2.8, 3.64, 4.4, 4.48, 4.52, 4.87]
    function drape(u: number, v: number): Point {
      const y = v / 4.87
      const sag = Math.sin(u * PI) * (0.075 - 0.045 * y)
      const phase =
        u * 15 * PI + Math.sin(8 * u + sign) * 0.61 + 0.24 * sign * (1 - y) * Math.sin(y * 5 + u * 16)
      const wave = Math.cos(phase) * (0.088 + 0.046 * (1 - y)) + 0.028 * Math.sin(phase * 2.03 + sign)
      return [
        sign * (u * 3.17 + 0.014 * (1 - y) * Math.sin(y * 11 + u * 4)),
        0.714 + v - sag + 0.016 * Math.sin(phase * 0.47) * Math.pow(1 - y, 4),
        0.146 + wave + 0.022 * sign,
      ]
    }
    const width = 88
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < width; i++) {
        const u = i / width,
          w = (i + 1) / width,
          v = rows[j - 1],
          t = rows[j]
        const a = drape(u, v),
          b = drape(w, v),
          c = drape(w, t),
          d = drape(u, t)
        const border = [2, 4, 12].includes(j) || i === 0 || i === 3 || i === 78
        const color = border ? tint(0xc7a15f) : tint(sign > 0 ? 0x30614c : 0x9d201f)
        color.multiplyScalar(0.39 + (a[2] + b[2]) * 1.55)
        const start = silk.positions.length / 3
        const corner = sign > 0 ? [a, b, c, d] : [b, a, d, c]
        silk.face(corner[0], corner[1], corner[2], corner[3], color)
        for (const [k, p] of corner.entries()) {
          const x = p === a || p === d ? u : w,
            h = p === a || p === b ? v : t
          const slope = (drape(x + 0.001, h)[2] - drape(x - 0.001, h)[2]) / (sign * 0.00634)
          const inv = 1 / Math.hypot(1, slope)
          silk.smooth.push([start + k, [-slope * inv, 0, inv]])
        }
      }
    course(
      sign * 3.2,
      0.12,
      [
        [0.6, 0.43, 0.48],
        [4.99, 0.43, 0.48],
      ],
      granite(),
    )
    block(sign * 3.2, 0.6, 0.12, 0.69, 0.43, 0.54, granite())
    block(sign * 3.2, 4.82, 0.12, 0.59, 0.34, 0.54, granite())
  }
  block(0, 5.16, 0.14, 7.2, 0.36, 0.75, granite())
  block(0, 5.1, 0.39, 6.4, 0.055, 0.075, brass, metal)

  // Layered, irregular silhouettes soften the repeated polygonal bunches.
  const petalRandom = random(781)
  function blossom(x: number, y: number, z: number, r: number, colour: Colour) {
    const a = vertex(x, y - r * 0.89, z),
      b = vertex(x, y + r * 0.93, z)
    const steps = r > 0.06 ? 9 : 6
    const row: Point[] = []
    const rot = rand() * PI
    const c = colour.clone().multiplyScalar(0.82 + petalRandom() * 0.32)
    for (let j = 0; j < steps; j++) {
      const angle = rot + (2 * PI * j) / steps
      const length = r * (0.78 + petalRandom() * 0.34)
      row.push(
        vertex(
          x + length * Math.cos(angle),
          y + (petalRandom() - 0.5) * r * 0.85,
          z + length * Math.sin(angle),
        ),
      )
    }
    for (let j = 0; j < steps; j++) {
      const p = row[j],
        q = row[(j + 1) % steps]
      const mid: Point = [(p[0] + q[0]) * 0.5, y + r * (0.4 + petalRandom() * 0.45), (p[2] + q[2]) * 0.5]
      flowers.face(a, p, q, q, c, 0.48)
      if (r > 0.06) {
        flowers.face(q, p, mid, mid, c, 0.74)
        flowers.face(p, b, mid, mid, c)
        flowers.face(mid, b, q, q, c)
      } else flowers.face(q, p, b, b, c, 0.88)
    }
  }
  const ochre = tint(0xff920d),
    lemon = tint(0xffd229),
    rose = tint(0xbd1725),
    jasmine = tint(0xffefca)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 43; i++) {
      const u = i / 42
      const c = i % 12 < 3 ? rose : i % 12 < 10 ? jasmine : ochre
      blossom(
        sign * (0.02 + 2.38 * u),
        5.12 - 0.68 * (4 * u * (1 - u)),
        13.61 + rand() * 0.025,
        0.071 + rand() * 0.019,
        c,
      )
      blossom(
        sign * (2.43 + 0.07 * Math.sin(u * PI)),
        5.095 - 3.36 * u,
        13.6 + rand() * 0.03,
        0.068 + rand() * 0.013,
        c,
      )
    }
  }

  // The flame height is relative to the lamp. Bending the tip keeps all
  // the small lights from producing identical upright triangular silhouettes.
  const flicker = random(831)
  function wick(x: number, y: number, z: number, k: number) {
    const height = k * (0.054 + 0.027 * flicker())
    const radius = height * (0.166 + flicker() * 0.056)
    const lean = (flicker() - 0.5) * height * 0.42
    const lobe = (t: number, r: number, i: number): Point => {
      const a = (2 * PI * i) / 5
      return [x + Math.cos(a) * r * radius + lean * t * t, y + t * height, z + Math.sin(a) * r * radius]
    }
    const centre = tint(0xffca61, 2.6)
    for (let j = 0; j < 5; j++) {
      fire.face(
        lobe(0, 0.44, j + 1),
        lobe(0, 0.44, j),
        lobe(0.28, 1, j),
        lobe(0.28, 1, j + 1),
        centre,
        0.14,
      )
      fire.face(
        lobe(0.28, 1, j + 1),
        lobe(0.28, 1, j),
        lobe(0.61, 0.66, j),
        lobe(0.61, 0.66, j + 1),
        bright,
        1.8,
      )
      const tip = lobe(1, 0, j)
      fire.face(lobe(0.61, 0.66, j + 1), lobe(0.61, 0.66, j), tip, tip, tint(0xff8f25, 0.88), 1.36)
    }
    lights.push(x, y + height * 0.37, z)
  }
  // Brass votive stands and small points of flame.
  function lamp(x: number, z: number, k: number, y = 0.06) {
    const p: [number, number][] = [
      [0, 0.24],
      [0.06, 0.24],
      [0.09, 0.2],
      [0.1, 0.15],
      [0.14, 0.16],
      [0.16, 0.08],
      [0.22, 0.06],
      [0.27, 0.084],
      [0.29, 0.084],
      [0.31, 0.055],
      [0.68, 0.043],
      [0.72, 0.09],
      [0.75, 0.09],
      [0.81, 0.054],
      [0.85, 0.08],
      [0.93, 0.24],
      [0.965, 0.25],
      [0.965, 0.22],
      [0.935, 0.2],
      [0.92, 0.06],
      [1.02, 0.043],
      [1.07, 0.087],
      [1.22, 0],
    ]
    turn(
      x,
      z,
      p.map(([h, r]) => [h * k + y, r * k]),
      brass,
      metal,
      24,
    )
    for (let i = 0; i < 6; i++) {
      const angle = (i * PI) / 3
      const u = x + 0.23 * k * Math.cos(angle),
        v = z + 0.23 * k * Math.sin(angle)
      wick(u, y + 0.965 * k, v, k)
    }
  }
  for (const sign of [-1, 1]) {
    lamp(sign * 3.36, 14.82, 0.88, 0.6)
    lamp(sign * 3.84, 14.82, 0.76, 0.6)
    lamp(sign * 4.32, 14.82, 0.88, 0.6)
    const x = sign * 3.6,
      z = 19.6
    turn(
      x,
      z,
      [
        [0.06, 0.46],
        [0.13, 0.46],
        [0.16, 0.435],
        [0.175, 0.39],
        [0.21, 0.41],
        [0.28, 0.34],
        [0.31, 0.3],
        [0.34, 0.27],
        [0.44, 0.215],
        [0.48, 0.176],
        [0.49, 0.23],
        [0.52, 0.23],
        [0.55, 0.16],
        [0.71, 0.108],
        [3.1, 0.062],
        [3.21, 0.103],
        [3.27, 0.154],
        [3.32, 0.15],
        [3.39, 0.07],
        [3.6, 0],
      ],
      patina,
      metal,
      40,
    )
    for (let i = 0; i < 6; i++) {
      const y = 1.05 + 0.4 * i,
        r = 0.38 - 0.027 * i
      turn(
        x,
        z,
        [
          [y - 0.22, 0.082],
          [y - 0.2, 0.123],
          [y - 0.18, 0.12],
          [y - 0.17, 0.074],
          [y - 0.137, 0.085],
          [y - 0.118, r * 0.52],
          [y - 0.082, r * 0.74],
          [y - 0.052, r - 0.04],
          [y - 0.024, r - 0.007],
          [y - 0.01, r],
          [y, r],
          [y, r - 0.02],
          [y - 0.03, 0.071],
        ],
        brass,
      )
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * PI) / 9
        wick(x + (r - 0.015) * Math.cos(a), y - 0.003, z + (r - 0.015) * Math.sin(a), 1)
      }
    }
  }
  // Fine ground pattern in loose petals. Kept as a separate illustrative
  // surface rather than recorded as a dated or permanent installation.
  for (let ring = 0; ring < 4; ring++) {
    const r = 0.42 + ring * 0.17
    // The flower heads nest in a narrow undulating bed of loose petals.
    const petal = [rose, lemon, jasmine, ochre][ring]
    const bedPoint = (i: number, offset: number) => {
      const t = (i * PI) / 47,
        u = r + 0.389 + 0.11 * Math.sin(t * 8) + offset * (0.048 + 0.02 * Math.sin(i * 3.2))
      return point(Math.cos(t) * u, 0.065 + 0.009 * Math.abs(Math.sin(t * 62)), 20.5 + Math.sin(t) * u)
    }
    for (let i = 0; i < 94; i++)
      flowers.face(
        bedPoint(i, -1),
        bedPoint(i + 1, -1),
        bedPoint(i + 1, 1),
        bedPoint(i, 1),
        petal.clone().multiplyScalar(0.72),
        0.53,
      )

    for (let i = 0; i < 94; i++) {
      const t = ((i + rand() * 0.5) * PI) / 47,
        radius = r + 0.11 * Math.sin(t * 8) + rand() * 0.045
      const x = Math.cos(t) * (radius + 0.37),
        z = 20.5 + Math.sin(t) * (radius + 0.37)
      blossom(x, 0.07, z, 0.029 + rand() * 0.012, [rose, lemon, jasmine, ochre][ring])
    }
  }

  // A small votive emblem on the approach axis.
  turn(
    0,
    20.5,
    [
      [0.058, 0.64],
      [0.25, 0.56],
      [0.29, 0.56],
      [0.33, 0.51],
      [0.43, 0.49],
      [0.43, 0],
    ],
    granite(),
    stone,
  )
  turn(
    0,
    20.5,
    [
      [0.43, 0.105],
      [0.54, 0.091],
      [0.59, 0.06],
      [2.29, 0.055],
      [2.34, 0.097],
      [2.46, 0.079],
      [2.48, 0.054],
      [2.56, 0.082],
      [2.68, 0.046],
      [2.92, 0.027],
      [3.04, 0.049],
      [3.13, 0.044],
      [3.35, 0],
    ],
    brass,
  )
  for (const sign of [-1, 1]) {
    // Sweep an elliptical section along each curved side of the emblem.
    const path = new T.CatmullRomCurve3(
      [
        [0.02, 2.55],
        [0.19, 2.612],
        [0.304, 2.736],
        [0.326, 2.91],
        [0.342, 3.054],
        [0.459, 3.226],
      ].map(([x, y]) => new T.Vector3(sign * x, y, 20.5)),
    )
    const sections = 20,
      ribs = 8
    let prev: Point[] = []
    for (let i = 0; i <= sections; i++) {
      const u = i / sections,
        p = path.getPointAt(u),
        t = path.getTangentAt(u)
      const r = (0.046 - 0.02 * u + 0.018 * Math.cos(u * 2.72 * PI)) * Math.min(1, (1 - u) * 4)
      const row: Point[] = []
      for (let k = 0; k < ribs; k++) {
        const phi = (2 * PI * k) / ribs
        row.push(
          point(
            p.x + t.y * r * Math.cos(phi),
            p.y - t.x * r * Math.cos(phi),
            p.z + r * 0.52 * Math.sin(phi),
          ),
        )
      }
      if (i > 0)
        for (let k = 0; k < ribs; k++) {
          const j = (k + 1) % ribs
          metal.face(prev[k], row[k], row[j], prev[j], brass)
        }
      prev = row
    }
  }
  // Keep nearby branches and masonry detailed, cull them beyond the courtyard.
  const foliage = new T.LOD().addLevel(planting(), 0)
  foliage.name = 'devi-planting'
  foliage.addLevel(new T.Group(), 104)
  const detail = new T.Group()
  group.add(foliage)
  const map = mineralMap(random(91247))
  detail.add(
    stone.mesh(
      lampLight(
        new T.MeshStandardMaterial({
          vertexColors: true,
          map,
          bumpMap: map,
          bumpScale: 0.0032,
          roughness: 0.96,
        }),
        intensity,
      ),
      'Masonry and threshold',
    ),
  )
  detail.add(
    metal.mesh(
      lampLight(
        new T.MeshStandardMaterial({
          vertexColors: true,
          metalness: 0.91,
          roughness: 0.38,
          roughnessMap: map,
        }),
        intensity,
        'brass',
      ),
      'Brass',
    ),
  )
  detail.add(
    wood.mesh(
      lampLight(
        new T.MeshStandardMaterial({
          vertexColors: true,
          map,
          bumpMap: map,
          bumpScale: 0.0016,
          roughness: 0.64,
        }),
        intensity,
        'wood',
      ),
      'Timber grain',
    ),
  )
  const screen = silk.mesh(
    lampLight(
      new T.MeshPhysicalMaterial({
        sheen: 0.41,
        sheenColor: 0x906e54,
        sheenRoughness: 0.62,
        vertexColors: true,
        map,
        bumpMap: map,
        bumpScale: 0.002,
        roughness: 0.69,
      }),
      intensity,
      'silk',
    ),
    'Draped screen',
  )
  const buds = flowers.mesh(new T.MeshLambertMaterial({ vertexColors: true }), 'Garlands and petals')
  const wicks = fire.mesh(new T.MeshBasicMaterial({ vertexColors: true }), 'Lamp wicks')
  // The cloth sits on an opaque backer, wicks emit light and the petal
  // contacts are built into the pavers. Skip those three shadow passes.
  screen.castShadow = buds.castShadow = wicks.castShadow = false
  detail.add(screen, buds, wicks)
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(lights, 3))
  const halos = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { power: intensity },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(400./max(.2,-v.z),2.,75.);
      }`,
      fragmentShader: `
      uniform float power;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        gl_FragColor=vec4(1.,.48,.12,power*(.125*exp(-6.*r)+.47*exp(-48.*r)));
      }`,
    }),
  )
  halos.name = 'Lamp halos'
  detail.add(halos)
  const low = distant.mesh(new T.MeshLambertMaterial({ vertexColors: true }), 'Distant Devi')
  // Match LOD at identical poses in either time direction.
  group.add(new T.LOD().addLevel(detail, 0).addLevel(low, 128))
  return group
}
