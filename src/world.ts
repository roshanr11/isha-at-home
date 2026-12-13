import { dateWipe } from './wipe'
import { forecourt, forecourtBlocked } from './forecourt'
import { chamberLight, perimeterLamps } from './chamber'
import { reflection } from './floor'
import { offeringVisibility } from './inside'
import { sparseLight, backLight, rearLight } from './scans'
import { lens } from './lens'
import * as T from 'three'
import { workshop, workshopBlocked } from './workshop'
import { terrain, selectTerrain } from './terrain'
import { rotationPreview } from './rotation-preview'
import { Forms, surface, texture, V, random } from './forms'
import { bays, halfSpan, aisleEdge, wallInset, reliefProfile } from './gallery-profile'
import { stambha, pillarBlocked } from './outer-gate'
import { illumination, sanctuary, core, dome } from './dhyanalinga'
import { gardens, woodland } from './grove'
import { atmosphere } from './sky'
import { field, paths, groundMaterial } from './grounds'
import { devi, deviHeight, deviBlocked } from './devi'
import { borderBlocked, southBorder } from './promenade'
import { additions } from './additions'
import { unveiling, detailedName, setAdiyogiCourt, adiyogi, adiyogiHeight, adiyogiBlocked } from './adiyogi'
import { campus, hallBlocked, campusBlocked, campusHeight, tankOpenings, suryakundBlocked, chandrakundBlocked } from './campus'
import { nandi, nandiBlocked } from './nandi'
import { toYaw } from './geo'
import { site, local, type Study } from './views'
import { active, phase, end } from './years'
function place(id: string, ...children: T.Object3D[]) {
  const l = site(id),
    group = new T.Group()
  group.name = id
  group.position.set(l.x!, 0, l.z!)
  group.rotation.y = toYaw(l.bearing ?? 180)
  if (children.length) group.add(...children)
  return group
}
export function blocked(d: string, x: number, z: number, borders=false) {
  if(borders && borderBlocked(d,x,z))return true
  if (x < -140 || x > 824 || z < -490 || z > 1130) return true
  const [a, b] = local('dhyanalinga', x, z),
    u = Math.abs(a)
  if (active(d, 'workshop') && workshopBlocked(a, b)) return true
  if (active(d, 'halls') && hallBlocked(x, z)) return true
  if (active(d, 'temple') && a * a + b * b < 12 ** 2) return true
  if (active(d, 'pillar') && pillarBlocked(a,b)) return true
  if (active(d, 'gallery')) {
    if (u < 8.89-wallInset(b) && b >= 9.6 && b <= 14.1) return true
    if (b > 10 && b < 32.5 && u > 7.9-wallInset(b) && u < 9.38-wallInset(b)) return true
    if (a > 9.22 && a < 10.53 && b > 27.8 && b < 48.2) return true
    if (bays.some((p) => Math.abs(u - halfSpan(p)) < .45 && Math.abs(b - p) < .48)) return true
    if (Math.hypot(a - reliefProfile.edgePostX, b - 25.06) < 0.67 || Math.hypot(a - 7.26, b - 23.53) < 0.842) return true
  } else if (active(d, 'core') && u * u + b * b < 0.85) return true
  if (active(d, 'devi') && deviBlocked(...local('devi', x, z), active(d, 'context'))) return true
  if (active(d, 'adiyogi') && adiyogiBlocked(...local('adiyogi', x, z),active(d,'shrine'))) return true
  const modern = active(d, 'context')
  if (active(d, 'nandi')) {
    const [nx,nz] = local('nandi', x, z)
    if (nandiBlocked(nx,nz,!modern) || (modern && forecourtBlocked(nx,nz))) return true
  }
  if (modern) return campusBlocked(x,z)
  if (active(d, 'chandrakund') && chandrakundBlocked(x,z)) return true
  if (active(d, 'suryakund') && suryakundBlocked(x,z)) return true
  return false
}
export function height(d: string, x: number, z: number) {
  const [a, b] = local('dhyanalinga', x, z)
  if (active(d, 'gallery') && Math.abs(a) > aisleEdge(b) && Math.abs(a) < 8.83-wallInset(b) && b > 10.3 && b < 33) return 0.26
  return Math.max(
    active(d, 'devi') ? deviHeight(...local('devi', x, z)) : 0,
    active(d, 'adiyogi') ? adiyogiHeight(...local('adiyogi', x, z),active(d,'shrine')) : 0,
    active(d, 'context') ? campusHeight(x, z) : 0,
  )
}
export function create(canvas: HTMLCanvasElement, deferOccluded = false) {
  // Request charts before the first ready signal. A texture first requested
  // from onBeforeCompile would otherwise silently change on the next frame.
  for(const name of ['mineral-tint','mineral-data','hall','offerings']) texture(name)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  })
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(53, innerWidth / innerHeight, 0.092, 19000)
  cam.rotation.order = 'YXZ'
  const light = atmosphere(scene),
    base = new Forms()
  base.box(groundMaterial(surface('meadow', 0xabc399)), 200, -0.14, 200, 2570, 0.23, 2570, 8)
  const axis = sanctuary()
  const temple = place('dhyanalinga', axis),
    pillar = place('dhyanalinga', stambha()),
    first = place('dhyanalinga', core()),
    dedication = place('dhyanalinga', dome())
  const lamps = perimeterLamps()
  temple.add(lamps)
  const trees = place('dhyanalinga', gardens()),
    early = field(),
    { remote, canopy } = woodland(),
    mountains = terrain()
  const carving = place('dhyanalinga', workshop())
  carving.name = 'Carving study'
  scene.add(carving, temple, pillar, first, dedication, trees, base.group, remote, canopy, mountains, early)
  const context = campus(),
    routes = paths(),
    bull = place('nandi'),
    court = place('nandi'),
    setTanks = tankOpenings(base.group, mountains),
    deity = place('devi'),
    bust = place('adiyogi')
  // These parent nodes retain site identity even while the arcade covers
  // their layer. Fetch all shared maps up front, including the court bake.
  texture('devicourt')
  let deviPlants: T.Object3D | undefined
  let oldRail: T.Object3D | undefined
  let oldGrove: T.Object3D | undefined
  function mount(group: T.Group, child: T.Group) {
    child.traverse(o=>o.layers.set(1))
    group.add(child)
  }
  function populateDistricts(d:string, nearby:(o:T.Object3D,r:number)=>boolean) {
    if (active(d,'nandi') && nearby(bull,300) && !bull.children.length) {
      mount(bull, nandi())
      oldRail = bull.getObjectByName('nandi-rail')
      oldGrove = bull.getObjectByName('nandi-grove')
    }
    if (active(d,'context') && nearby(court,300) && !court.children.length) mount(court, forecourt())
    if (active(d,'devi') && nearby(deity,440) && !deity.children.length) {
      mount(deity, devi(illumination))
      deviPlants = deity.getObjectByName('devi-planting')
    }
    if (active(d,'adiyogi') && !bust.children.length) mount(bust, adiyogi(illumination))
  }
  // Standalone exporters and review scripts can inspect every assembly
  // before the first camera has been selected.
  if (!deferOccluded) populateDistricts(end, () => true)
  const garland = place('adiyogi', unveiling())
  scene.add(routes, context, deity, bust, bull, court, garland)
  // The enclosed arcade occludes the rest of the campus for its westward views.
  const outer = [remote, canopy, context, routes, bull, court, deity, bust, garland]
  for (const o of outer) o.traverse((m) => m.layers.set(1))
  let edging:T.Group|undefined
  const highlightLayers=additions()
  const shower = rain()
  scene.add(shower)
  const hardware = renderer.getContext(),
    dbg = hardware.getExtension('WEBGL_debug_renderer_info')
  const gpu = dbg ? hardware.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown'
  const low = /swiftshader|llvmpipe/i.test(gpu)
  const film = lens(renderer)
  const drag = rotationPreview(renderer)
  const wipe = low && film ? dateWipe(renderer) : null
  const reflect = reflection(renderer, scene, temple, cam)
  let shadow = '',
    scale = 1
  function resize(moving = false) {
    scale = moving ? (low ? 0.48 : 0.85) : Math.min(devicePixelRatio, innerWidth < 700 ? 1.3 : 1.6)
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    renderer.setDrawingBufferSize(innerWidth, innerHeight, scale)
    canvas.style.width = innerWidth + 'px'
    canvas.style.height = innerHeight + 'px'
  }
  resize()
  const ray = new T.Raycaster()
  type PickLayer = { borders:boolean; mask: number; targets: T.Mesh[]; owners: Map<T.Mesh,string>; date: string }
  let current: PickLayer,
    earlier: PickLayer,
    split = 0
  function pickLayer(date: string): PickLayer {
    // A wipe draws both dates with the same scene graph. Snapshot the
    // eligible meshes before painting the other half. Three's raycaster
    // traverses invisible children when recursive intersections are used.
    const owners=new Map<T.Mesh,string>()
    for(const group of [temple,pillar,first,dedication,bull,court,deity,bust,...context.children]){
      group.traverseVisible(o=>{
        if (o instanceof T.Mesh && o.layers.test(cam.layers)) owners.set(o,group.name)
      })
    }
    return {borders:!!edging?.visible,mask:cam.layers.mask, date, owners, targets:[...owners.keys()]}
  }
  function pick(x: number, y: number) {
    const layer = x < innerWidth * split ? earlier : current
    if (!layer) return null
    const { targets } = layer
    ray.layers.mask = layer.mask
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), cam)
    const hit = ray.intersectObjects(targets, false)[0]
    if (hit) {
      const id=hit.object instanceof T.Mesh && layer.owners.get(hit.object)
      if (
        hit.point.y < 0.85 &&
        hit.face &&
        hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y > 0.93 &&
        !blocked(layer.date, hit.point.x, hit.point.z,layer.borders)
      )
        return hit.point
      if (hit.distance < 170 && id) return { id, date: layer.date }
    }
    return ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V())
  }
  function draw(
    date: string,
    hour: number,
    compare = 0,
    past = '1995-01-01',
    mist = false,
    moving = false,
    highlight = false,
    festival = false,
    month = 12,
    wet = false,
    study: Study = 'ordinary',
    solarDate?: string,
    borders=false,
  ) {
    if (!moving && scale < 0.95) resize()
    const day = hour >= 6 && hour < 18
    renderer.shadowMap.enabled = true
    illumination.value = day ? 0.16 : 1
    const { x, z, y } = cam.position
    // Preserve the depth precision of the thin landscape layers in high flight.
    const near = y > 65 ? 1 : 0.092
    if (cam.near !== near) {
      cam.near = near
      cam.updateProjectionMatrix()
    }
    split = compare
    // Check before dropping resolution. A moving divider alone has the
    // identical eye, lens and two frames. Never retain rain or more than
    // 32 MiB of colour data. Camera movement still draws new geometry.
    const {width,height}=renderer.domElement
    const pairId=wipe && compare && scale >= 0.95 && !wet && width*height<=4194304
      ? [date,past,hour,month,solarDate,study,highlight,festival,mist,borders,width,height,
         x,y,z,...cam.quaternion.toArray(),...cam.projectionMatrix.elements].join('/')
      : ''
    if (wipe?.replay(pairId,compare)) return
    if (moving && scale >= 0.95) resize(true)
    const pair = moving ? '' : pairId
    const cx = Math.round(x / 12) * 12,
      cz = Math.round(z / 12) * 12
    light(hour, new V(cx, 3, cz), mist, wet, month, solarDate)
    const nearby = (o: T.Object3D, r: number) =>
      Math.hypot(x - o.position.x, z - o.position.z) < r || y > 45
    const tick =
      wet && !matchMedia('(prefers-reduced-motion: reduce)').matches ? performance.now() * 0.001 : 0
    const coarse = selectTerrain(mountains, moving && low && !compare, cam, renderer.domElement.height)
    function paint(d: string) {
      const modern = active(d, 'context'),
        arcade = active(d, 'gallery')
      const [u, v] = local('dhyanalinga', x, z)
      const facing = cam.getWorldDirection(new V()).dot(new V(0, 0, -1).applyQuaternion(temple.quaternion))
      const enclosed =
        arcade && Math.abs(u) < 2.72 && v >= 14 && v < 34.1 && y < 2.6 && facing > 0.982 && cam.fov < 85
      if (deferOccluded && (!enclosed || highlight)) populateDistricts(d,nearby)
      const chamber=active(d,'basin')
      temple.visible=chamber && nearby(temple,500)
      backLight.value=+(study==='rays' && modern && !day)
      rearLight.value=+(study==='haze' && active(d,'hazeRecord') && day)
      sparseLight.value=+(study==='sparse' && chamber && !day)
      lamps.visible=study==='lamps' && active(d,'lampRecord') && !day
      chamberLight.value=+lamps.visible
      const withOfferings=modern && !rearLight.value && !sparseLight.value
      const withFestoon=withOfferings && !backLight.value && !lamps.visible
      for (const o of axis.children) {
        const era=o.userData.era
        o.visible=era==='basin' || (era==='gallery' ? arcade :
          era==='festoon' ? withFestoon : era==='drape' ? withFestoon || !!rearLight.value : withOfferings)
      }
      offeringVisibility.value.set(+withOfferings,+withFestoon)
      first.visible = active(d, 'core') && !chamber
      dedication.visible = active(d, 'temple') && !chamber
      carving.visible = active(d, 'workshop')
      early.visible = !active(d, 'temple')
      base.group.visible = !early.visible
      trees.visible = modern && nearby(trees, 230)
      if (deviPlants) deviPlants.visible = modern
      pillar.visible = active(d, 'pillar') && nearby(pillar, 500)
      bull.visible = active(d, 'nandi') && nearby(bull, 300)
      if (oldRail) oldRail.visible = !modern && bull.visible
      if (oldGrove) oldGrove.visible = !modern && bull.visible
      court.visible = modern && nearby(court, 300)
      deity.visible = active(d, 'devi') && nearby(deity, 440)
      bust.visible = active(d, 'adiyogi')
      setAdiyogiCourt(bust,active(d,'shrine'))
      garland.visible = festival && d === '2017-02-24'
      const halls = active(d, 'halls')
      const chandra = active(d, 'chandrakund')
      const surya = active(d, 'suryakund')
      context.visible = modern || halls || chandra || surya
      routes.visible = modern
      if(borders && modern && !edging){
        edging=southBorder()
        edging.traverse(o=>o.layers.set(1))
        scene.add(edging)
      }
      if(edging)edging.visible=modern && borders
      canopy.visible = modern
      let openNorth = false, openEast = false
      for (const c of context.children) {
        const present = modern || (halls && ['spanda','alayam'].includes(c.name))
          || (chandra && c.name==='chandrakund') || (surya && c.name==='suryakund')
        c.visible = present && nearby(c, 420)
        if (c.name === 'chandrakund') openNorth = c.visible
        if (c.name === 'suryakund') openEast = c.visible
      }
      setTanks(openNorth,openEast)
      for (const c of routes.children) {
        const p = c.userData.center
        c.visible = !p || Math.hypot(x - p[0], z - p[1]) < (low ? 104 : 166)
      }
      shower.visible = wet
      if (wet) {
        shower.material.uniforms.center.value.copy(cam.position)
        shower.material.uniforms.shelter.value = active(d,'temple')
        shower.material.uniforms.coveredAisle.value = arcade
        shower.material.uniforms.tick.value = tick
      }
      if (enclosed) cam.layers.disable(1)
      else cam.layers.enable(1)
      const key = [phase(d).id, cx, cz, hour, month, solarDate, wet, garland.visible, enclosed, study, borders].join('/')
      if (renderer.shadowMap.enabled && key !== shadow) {
        renderer.shadowMap.needsUpdate = true
        shadow = key
      }

      highlightLayers.reset()
      if (highlight && d === date) {
        scene.updateMatrixWorld()
        const {mark,overlay}=highlightLayers
        if (temple.visible) {
          for (const child of axis.children){
            if(!child.visible) continue
            const era=child.userData.era
            const id=era==='gallery' ? 'gallery' : era==='basin' ? 'basin'
              : era==='drape' && rearLight.value ? 'hazeRecord' : 'context'
            if (!active(past,id)) mark(child,id)
          }
          if (lamps.visible && !active(past,'lampRecord')) mark(lamps,'lampRecord')
        }
        if (bust.visible && active(d,'shrine') && !active(past,'shrine'))
          for (const c of bust.getObjectsByProperty('name',detailedName)) if(c.visible)mark(c,'shrine')
        if (garland.visible && past!==d) mark(garland,'unveiling')
        for (const [o, id] of [
          [dedication, 'temple'],
          [first, 'core'],
          [carving, 'workshop'],
          [pillar, 'pillar'],
          [bull, 'nandi'],
          [court, 'context'],
          [deity, 'devi'],
          [bust, 'adiyogi'],
          ...context.children.map(c => [c, ['chandrakund','suryakund'].includes(c.name)
            ? c.name : ['spanda','alayam'].includes(c.name) ? 'halls' : 'context'] as const),
        ] as const) {
          if (o.visible && !active(past, id)) mark(o,id)
        }
        if (overlay.children.length) scene.add(overlay)
      }
      const extra = reflect(
        arcade && !(low && moving) && Math.abs(u) < 8.71 && v > 15.1 && v < 42 && y < 6 && facing > 0.46,
        wet,
      )
      if (low && moving && !compare && !wet && !highlight) {
        drag(scene, cam, [key,d,mist,study,festival,coarse].join('/'))
      } else {
        drag.clear(cam)
        if (film && !(low && moving)) film(scene, cam, day)
        else renderer.render(scene, cam)
      }
      renderer.info.render.calls += extra.calls
      renderer.info.render.triangles += extra.triangles
      highlightLayers.overlay.removeFromParent()
    }
    function snapshot(d:string) {
      return {
        date:d,
        gpu,
        triangles: renderer.info.render.triangles,
        drawCalls: renderer.info.render.calls,
        ...renderer.info.memory,
        garland: garland.visible,
        highlighted:[...highlightLayers.shown],
        domeShelter: wet && shower.material.uniforms.shelter.value,
        galleryShelter: wet && shower.material.uniforms.coveredAisle.value,
        gallery: temple.visible && active(d, 'gallery'),
        basin: temple.visible,
        offerings: temple.visible && axis.children.some(o=>o.userData.era==='offerings' && o.visible),
        chamberLamps: lamps.visible,
        backLight: !!backLight.value,
        rearLight: !!rearLight.value,
        sparseLight: !!sparseLight.value,
        borders:!!edging?.visible,
        pillar: pillar.visible,
        rail: oldRail?.visible ?? (bull.visible && !active(d,'context')),
        grove: oldGrove?.visible ?? (bull.visible && !active(d,'context')),
        shrine: active(d, 'shrine'),
        forecourt: court.visible,
        context: context.children.filter(c=>c.visible).map(c=>c.name),
        dedication: dedication.visible,
        paths: routes.visible,
        active: scene.children.filter((s) => s.visible && s.name).map((s) => s.name),
      }
    }
    paint(date)
    current = pickLayer(date)
    const stats:ReturnType<typeof snapshot> & {earlier?:ReturnType<typeof snapshot>}=snapshot(date)
    if (compare) {
      if (pair) wipe!.captureRight()
      else {
        renderer.setScissor(0, 0, innerWidth * compare, innerHeight)
        renderer.setScissorTest(true)
      }
      paint(past)
      earlier = pickLayer(past)
      stats.earlier = snapshot(past)
      if (pair) wipe!.captureLeft(pair,compare,stats)
      else renderer.setScissorTest(false)
      if (renderer.shadowMap.enabled) shadow = ''
    }
    Object.assign(window, {stats})
  }
  return { cam, draw, resize, renderer, scene, pick }
}

// Reuse the same seeded rain volume and animation phase on both halves of the wipe.
function rain() {
  const n = 2600,
    rand = random(2361),
    points = []
  for (let i = 0; i < n; i++) {
    const x = rand() * 24,
      y = rand() * 13,
      z = rand() * 24
    points.push(x, y, z, x, y, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const origin = site('dhyanalinga')
  const matrix = new T.Matrix4()
    .makeRotationY(-toYaw(origin.bearing!))
    .multiply(new T.Matrix4().makeTranslation(-origin.x!, 0, -origin.z!))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      center: { value: new V() },
      tick: { value: 0 },
      shrine: { value: matrix },
      shelter: { value: false },
      coveredAisle:{value:false},
    },
    vertexShader: `
    uniform vec3 center;
    uniform float tick;
    uniform mat4 shrine;
    uniform bool shelter, coveredAisle;
    out float opacity;
    void main(){
      vec3 extent=vec3(24.,13.,24.);
      vec3 fall=vec3(.62,-7.2,.18);
      vec3 drop=mod(position+fall*tick-center,extent)-extent*.5+center;
      vec3 p=(shrine*vec4(drop,1.)).xyz;
      float radius=length(p.xz);
      float outerHeight=1.84+7.98*sqrt(max(0.,1.-radius*radius/(11.62*11.62)));
      float axis=3.183274+.062509*(p.z-26.);
      float edge=9.-.129*max(.0,23.08-p.z);
      bool covered=(shelter && radius<11.62 && p.y<outerHeight)||
        (coveredAisle && p.z>10. && p.z<32.5 && abs(p.x)<edge &&
        (abs(p.x)>axis-.21 || p.z<13.61) && p.y<4.17-.093*(abs(p.x)-axis));
      float endPoint=mod(float(gl_VertexID),2.);
      opacity=covered?0.:(.04+.14*endPoint)*(1.-smoothstep(5.,12.,length(drop-center)))*smoothstep(.1,.55,drop.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(drop+endPoint*.017*fall,1.);
    }`,
    fragmentShader: `in float opacity;void main(){gl_FragColor=vec4(.83,.87,.91,opacity);}`,
  })
  const lines = new T.LineSegments(geo, mat)
  lines.frustumCulled = false
  return lines
}
