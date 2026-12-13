import { fitGallery } from './gallery-profile'
import { assignLighting, illuminate } from './arcade'
import { colonnade, edgeDetails, dress } from './masonry'
import { portal } from './portal'
import { niches, ventedShell } from './alcoves'
import { basin, pool } from './basin'
import { interior } from './inside'
import * as T from 'three'
import {
  Forms,
  PI,
  stone,
  dark,
  black,
  bronze,
  gold,
  brick,
  surface,
  pavers,
  shade,
  tile,
  random,
  texture,
} from './forms'
const clay = surface('plaster', 0xfff3d9),
  ashlar = surface('basalt')
const lampFire = new T.MeshBasicMaterial({ color: 0xffda76 })
export function dome(detailed = false) {
  const f = new Forms()
  // Rise over the shoulder, not a spherical cap. Elliptic section pending surveys.
  const profile = Array.from({ length: 53 }, (_, i) => {
    const a = ((i / 52) * PI) / 2
    return new T.Vector2(11.62 * Math.cos(a), 1.84 + 7.98 * Math.sin(a))
  })
  const port = 0.172
  const inner = surface('brick', 0xebcfaf)
  inner.side = T.BackSide
  const outer = surface('plaster', 0xffe5cc)
  for (const [mat, scale] of [
    [outer, 1],
    [inner, 0.962],
  ] as const) {
    const low = profile.slice(0, 7),
      high = profile.slice(6)
    for (const geo of [
      ventedShell(port,low.at(-1)!.y),
      new T.LatheGeometry(high, 144),
    ]) {
      f.add(tile(geo, mat === inner ? 33 : 9, mat === inner ? 5 : 1), mat).scale.set(scale, 1, scale)
    }
  }
  const ring = (r: number, y: number, h: number, m: T.Material) => {
    const geom = new T.CylinderGeometry(r, r, h, 136, 1, true, port, PI * 2 - 2 * port)
    f.add(tile(geom, 24, h / 2), m, 0, y, 0)
  }
  ring(11.59, 0.92, 1.84, ashlar)
  for (const [h, r, d] of [
    [0.19, 11.84, 0.38],
    [1.66, 11.72, 0.13],
    [1.8, 11.84, 0.16],
    [1.94, 11.74, 0.12],
    [2.06, 11.67, 0.15],
  ])
    ring(r, h, d, h < 1.9 ? dark : clay)
  if (detailed) niches(f)
  // Underside of the central fitting in the wide view. The rounded surface
  // is visible in projection, but its attachment and depth are uncertain.
  const mounting = surface('', 0x321b16, .83)
  const pendant = surface('', 0xc87b29, .31, .73)
  f.post(mounting, 0, 9.57, 0, .837, .465, .799, 56)
  f.ball(pendant, 0, 9.047, 0, .83, .698, .83, 56)
  f.post(pendant, 0, 8.367, 0, .166, .097, .202, 32)
  const cap = gold.clone()
  cap.emissive.set(0xddac35)
  f.post(cap, 0, 9.91, 0, 0.56, 0.21)
  f.lathe(cap, 0, 10, 0, [
    [0, 0],
    [0.64, 0],
    [0.58, 0.17],
    [0.48, 0.19],
    [0.48, 0.63],
    [0.34, 0.92],
    [0, 1.08],
  ])
  f.post(cap, 0, 11.11, 0, 0.14, 0.74, 0.005)
  f.ball(lampFire, 0, 11.19, 0.034, 0.055)
  return lit(f.finish(), 1)
}
// Procedural pools of indirect and lamp light in local metres, evaluated before tone mapping.
// All Forms geometry here has its transforms baked into the vertex positions.
export const illumination = { value: 1 }
const irradiance = location.pathname === '/cycles-capture' ? new T.Texture() : texture('arcade')
irradiance.colorSpace = T.NoColorSpace
irradiance.wrapS = irradiance.wrapT = T.ClampToEdgeWrapping
function lit(group: T.Group, shell = 0) {
  if (!shell) assignLighting(group)
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !(obj.material instanceof T.MeshStandardMaterial)) return
    const m = (obj.material = obj.material.clone())
    if (m.userData.finish) {
      interior(m, illumination)
      return
    }
    m.customProgramCacheKey = () => 'arcade' + shell + (obj.geometry.hasAttribute('bed') ? '-split' : '')
    m.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.lamp = illumination
      shader.uniforms.irradianceAtlas = { value: irradiance }
      shader.vertexShader =
        'varying vec3 local; varying vec3 axisNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n local=position; axisNormal=normal;',
        )
      shader.fragmentShader =
        'varying vec3 local; varying vec3 axisNormal; uniform float lamp; uniform sampler2D irradianceAtlas;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    float x=abs(local.x),z=local.z,y=local.y;
    float dz=mod(z-14.65+2.775,5.55)-2.775;
    float key=exp(-.27*pow(abs(x-6.5),2.)-.33*dz*dz);
    float relief=exp(-.3*pow(abs(y-2.1),2.)-.48*dz*dz)*smoothstep(7.,8.,x);
    float contact=clamp(.31+1.8*length(vec2(max(0.,abs(x-3.04)-.19),max(0.,abs(dz)-.19)))+max(0.,y-.24),0.,1.);
    float ao=(1.-.51*exp(-max(0.,3.44-y)*3.)*step(2.8,x))*(1.-.55*exp(-abs(x-8.65)*2.)*exp(-abs(y-.24)*2.));
    ao*=1.-.52*exp(-abs(x-2.82)*6.)*step(y,.15);
    float pool=.22+key*1.18+relief*1.25+.135*exp(-x*.36)+.12*exp(-.3*abs(z-18.));
    if(x>7.9 && y>.7) pool*=.66;
    if(y<.28) pool*=1.42+.15*sin(x*1.5+z*.47);
    if(y>3.35 && x>3.27){pool+=1.67;ao=.87;}
    if(x>2.9 && x<3.34 && y>.23) pool*=2.02;
    if(z<10.7 && x>3.) pool*=.035;
    if(z<11.5 && x<7.9) pool+=1.9;
    
    if(y>3.35)pool*=.52;
    pool+=.26*exp(-.17*abs(z-10.))*step(x,1.86);
    vec3 glow=vec3(1.,.53,.217);
    if(z<12.4 && x>2.9 && x<7.9) pool*=.19;
    if(z<12.4 && x<2.9) pool*=.47;
    if(x<3.2 && y<.23) glow=vec3(1.,.42,.20);
    if(x>3.2 && x<8.68 && y<.31) pool*=1.88;
    if(x>8.08 && x<8.63 && y>.55) pool=2.64;
    if(x>8.65) glow=vec3(.59,.65,.59);
    if(y>3.37 && x>3.)glow=vec3(.9,.46,.27);
    if(x>2.8 && y>.3 && y<3.68 && x<3.46)
      glow*=vec3(.67,.72,.78)*(.93+.55*axisNormal.x*sign(local.x));
    if(x>3.31 && y>3.78)pool=1.4;
    if(${shell}.>.5){
     ao=1.-.43*exp(-abs(y-1.87)*1.5);
     pool=(0.52+1.3*smoothstep(2.,10.,y)+1.23*exp(-.06*(x-6.)*(x-6.)))*(.62+.38*smoothstep(0.,4.,z));
     glow=vec3(1.27,1.12,.63);
    }
    vec3 albedo=diffuseColor.rgb;
    if(y<.29)albedo=mix(albedo,vec3(.31,.18,.102),.63);
    if(y>3.76 && x>3.28 && x<8.62) albedo=mix(albedo,vec3(.36,.24,.16),.58);
    if(x>8.63 && y>.7)albedo=mix(albedo,vec3(.32,.16,.09),.68);
    if(${shell}.>.5 && y>3.)albedo=mix(albedo,vec3(.54,.32,.13),.65);
    if(z<8. && y<4.6 && ${shell}.<.5)albedo=diffuseColor.rgb;
    if(z<0. && ${shell}.>.5)albedo=diffuseColor.rgb;
    if(z<0. && ${shell}.>.5 && y>2.)glow=vec3(1.58,.9,.54);
    if(y>.3 && z>9.85 && z<13.25 && x<1.9 && y<3.2 && ${shell}.<.5){
       pool=.24*exp(-abs(z-10.)*.34);
       glow=vec3(.93,.47,.22);
    }
    if(z>10. && z<14.9 && y<.34 && x<1.86 && ${shell}.<.5) {
     ao*=.85-.59*smoothstep(10.,14.,z);
    }
    if(z<2. && z>-2. && x<1.47 && y>.47) {
      pool*=.36;
      if(y<1.46) pool*=.34+.68*smoothstep(.73,1.,abs(fract((y-.038)/.151)-.5)*2.);
      else if(albedo.r<.1) albedo+=vec3(.13,.051,.017)*pow(max(axisNormal.y,0.),4.);
    }
    if(${shell}.>.5 && z<0. && y>2.){
      pool*=2.34;
      glow=vec3(1.75,.87,.28);
    }
    if(y>.309 && y<.339 && z<14.2 && x<1.86 && ${shell}.<.5) {
      float seam=min(abs(fract((z+.16)*.63)-.5),abs(fract(x*.83)-.5));
      ao*=.68+.32*smoothstep(.0,.009,seam);
      pool*=1.25;
    }
    if(z<10.7 && x>3. && y>.39 && ${shell}.<.5)pool=.22;
    if(${shell}.<.5){
      if(y>3.77 && x>3.38 && x<8.7) pool=1.03;
      if(y>3.48 && y<3.78 && x>3.31 && x<8.59) {pool=.65;albedo+=vec3(.062,.035,.024);}
      if(x>8.64 && y>.8)pool*=1.62;
      if(z>12. && x<2.82 && y<.1)pool*=.96+.44*exp(-abs(z-23.)*.28);
      // Wall wash and reflected amber light soften the bays.
      pool+=.9*exp(-.44*(y-2.12)*(y-2.12)-.46*(dz-.25)*(dz-.25)-3.*abs(x-8.66));
      if(y>.27 && y<3.48 && z>13.4 && x>2.6 && x<3.45){
       pool=.84+.67*exp(-.02*(z-19.)*(z-19.));
       glow=vec3(.94,.63,.35)*(.71+.44*axisNormal.x*sign(local.x));
      }
      if(y<.27 && x<2.85) {
        float seam=min(abs(fract((z+.16)*.47)-.5),abs(fract(x*.53)-.5));
        ao*=.78+.22*smoothstep(.0005,.004,seam);
        float reflection=exp(-1.7*abs(x-2.25)+.0);
        pool+=.25*reflection*exp(-.12*abs(z-26.));
      }
      if(z>12.1 && z<13.65 && x<2.5 && y<3.17)pool*=1.4;
    }
    if(${shell}.>.5) {
     glow=vec3(1.35,.92,.36);
     pool*=.81+.08*sin(local.x*.6)+.08*cos(z*.81);
    }
    if(x>8.1 && x<8.64 && y>.56)albedo*=.54+.83*max(0.,axisNormal.y+.34);
    
    if(y<.27 || ${shell}.>.5) albedo=mix(albedo,vec3(.31,.238,.178),.11);
    if(x>8.11 && x<8.55 && y>.67) ao*=.73+.25*dot(axisNormal,normalize(vec3(.12,.95,.15)));
    if(x<2.75 && z>13. && y<.13){
      outgoingLight*=.76;
      pool*=.75*(1.-.21*smoothstep(24.,32.,z));
    }
    if(z>10. && z<13.3 && x<1.9 && y>.35 && ${shell}.<.5){
     pool*=.35+.5*max(0.,12.5-z);
     outgoingLight*=.05+.24*smoothstep(10.,13.,z);
    }
    if(z<.85 && z>-.85 && y>1.38 && x<.58 && y<4.5 && albedo.r<.055){
      float edge=pow(1.-abs(normal.z),3.);
      outgoingLight+=vec3(.82,.474,.2)*(edge*.26+.38*pow(max(0.,normal.y),12.)+.019);
    }
    if(${shell}.<.5 && y>=3.786 && x>=3.29 && x<8.61 && z>10.6){
      pool=.88;albedo=mix(albedo,vec3(.52,.25,.115),.69);
    }
    
    if(${shell}.<.5 && z>10. && z<34.){
      bool floorFace=y<.267 && x<8.7;
      bool wallFace=x>8.66 && x<8.71 && y>.25 && y<3.74;
      if(floorFace || wallFace) {
        float u=floorFace?(local.x+9.)/.0375:(local.x>0.?576.:480.)+y*24.;
        vec3 irradiance=textureLod(irradianceAtlas,vec2(u/672.,1.-(z-10.)/24.),0.).rgb;
        float fade=smoothstep(10.,12.,z)*smoothstep(0.,1.2,34.-z);
        float proximity=irradiance.r;
        float direct=irradiance.g;
        float openSky=irradiance.b;
        float scatter=.12+.88*proximity;
        float lights=wallFace?.32+1.29*direct:.29+direct*2.27+openSky*.16;
        pool=mix(pool,lights,fade*.78);
        ao*=mix(1.,scatter*scatter,fade);
        if(!wallFace && x>2.82)glow=vec3(1.,.62,.27);
        else if(wallFace)glow=vec3(.87,.55,.32);
        else {glow=vec3(.95,.49,.14);outgoingLight*=.47;}
        outgoingLight*=mix(1.,.63+.52*openSky,fade);
      }
    }
    if(${shell}.<.5 && y<.34 && z>10. && z<14.75 && x<1.86){
      albedo+=vec3(.15,.085,.041);glow=vec3(.95,.36,.104);pool+=.49;
    }
    if(${shell}.<.5 && y>.4 && y<2.8 && abs(x-1.75)<.25 && z>10. && z<13.6)
      outgoingLight+=lamp*vec3(.058,.019,.006)*max(0.,(12.8-z)*.41);
    if(${shell}.<.5 && y>2.75 && y<4.67 && z>12.3 && abs(x)<1.26)
      outgoingLight+=lamp*vec3(.021,.008,.004)*(.68+.32*axisNormal.y);
    // Warmer bounce from the gallery lamps than from the sky.
    if(${shell}.<.5){
     float litBay=exp(-.053*(z-18.)*(z-18.));
     if(y<.28 && x>2.83 && x<8.68 && axisNormal.y>.8){
      pool*=.79+1.25*key;
      ao*=.48+.52*smoothstep(2.8,4.8,x);
      glow=vec3(1.24,.69,.29);
      albedo=mix(albedo,vec3(.53,.399,.244),.49);
     }
     if(y<.12 && x<2.83 && z>13.){
      pool*=1.27+.46*litBay;
      float shaftShadow=exp(-1.65*abs(dz+.53)-.88*max(0.,1.36-x));
      ao*=1.-.57*lamp*shaftShadow;
      glow=vec3(1.29,.46,.17);
     }
     if(y>.22 && y<3.76 && x>2.78 && x<3.43 && z>13.){
      glow*=vec3(1.19,.79,.69);
      pool*=1.32+.36*axisNormal.x*sign(local.x);
      outgoingLight*=1.-.68*lamp;
     }
     if(z<11.17 && y>.28 && y<.38 && axisNormal.y>.8){
      pool=2.86-1.97*exp(-.44*(x*x+z*z));
      glow=vec3(1.2,.448,.093);
      outgoingLight*=.46;
     }
     if(z>=10. && z<14.66 && y<.34 && x<1.86 && axisNormal.y>.8){
       pool=1.16+1.9*exp(-.26*(z-10.6)*(z-10.6));
       ao*=.41+.59*smoothstep(0.,.73,1.787-.058*(z-10.01)-x);
       if(z>10.51 && z<10.991)ao*=.3;
       glow=vec3(1.16,.394,.102);
     }
     if(z>10. && z<13.3 && x<1.91 && y>1.68 && y<3.1){
       pool+=.62*exp(-.72*(z-10.)*(z-10.));
     }
     if(x>8.65 && y>.68 && y<3.9){
       pool*=1.64;
       glow=vec3(1.12,.49,.166);
     }
     if(z>13. && y>3.43 && x>2.79 && x<8.72)glow=vec3(1.,.465,.26);
     if(z<2. && z>-2. && x<1.48 && y>.47)pool*=1.32;
     if(z>2.75 && z<8.4 && y<.335 && x<3.15 && axisNormal.y>.8){
       float posts=length(max(abs(vec2(x-.643,z-6.96))-vec2(.092,.1),0.));
       float bowl=max(0.,length(vec2(x,z-6.43))-.254);
       float stepEdge=length(max(vec2(x-2.645,z-3.225),0.));
       ao*=1.-.85*exp(-posts*8.)-.62*exp(-bowl*5.)-.74*exp(-stepEdge*9.);
     }
     if(x<1.36 && z>5.8 && z<7.24 && y>=.321 && y<1.28){
       if(y>.34 || axisNormal.y<.85)pool*=.34+.28*max(0.,axisNormal.y);
     }
     if(y<.36 && axisNormal.y<.5){
       if(z>10. && z<14.3 && x<1.94)pool=.16;
       if(x>2.83 && x<8.77 && z>10.)pool=.29;
     }
     if(x<.62 && z<.8 && z>-.8 && y>3.744)
       outgoingLight+=lamp*vec3(2.6,1.26,.53)*pow(max(0.,dot(axisNormal,normalize(vec3(-.46,1.,.47)))),8.);
     if(z>10. && z<13.3 && x<2.7 && y>1.68 && y<3.18)pool+=.09;
     if(z>10. && z<13.3 && x<2.7 && y<1.68 && x>1.56 && axisNormal.y<.8)pool*=.57;
     // Low-angle light catches the rough split stone beside the threshold.
     if(z>10. && z<13.31 && x>1.57 && x<1.88 && y>.321 && y<1.64 && abs(axisNormal.x)>.75){
       float rake=clamp(.54+.38*axisNormal.y-.81*axisNormal.z,.12,1.);
       pool+=1.48*rake*exp(-.71*(z-10.));
       glow=vec3(1.,.38,.112);
     }
    }else if(z<0.){
      glow*=vec3(1.68,.96,.73);
      pool*=.96+1.12*smoothstep(3.,8.,y);
    }
    outgoingLight=(outgoingLight+lamp*albedo*glow*pool)*ao*contact;
    #include <opaque_fragment>`,
        )
      illuminate(shader, obj, shell)
    }
  })
  return group
}
function passage(f: Forms) {
  const paving = surface('granite')
  paving.color.multiplyScalar(1.85)
  f.box(paving, 0, 0.163, 12.028, 3.67, 0.31, 2.7, 2.9)
  f.box(stone, 0, 0.33, 10.78, 3.55, 0.055, 0.38)
  for (let i = -6; i <= 6; i++) f.post(stone, i * 0.261, 0.356, 10.78, 0.119, 0.012, 0.121, 16)
  f.box(stone, 0, 0.338, 10.46, 0.51, 0.035, 0.34)
  f.post(dark, 0, 0.356, 10.46, 0.109, 0.007, 0.113, 20).scale.x = 1.65
  f.post(stone, 0, 0.36, 10.46, 0.083, 0.005, 0.087, 20).scale.x = 1.73
  portal(f)
}
function barrier(f: Forms) {
  const link = surface('', 0x704426, .54, .6)
  // The barrier hangs in three catenaries over the shallow metal basin.
  f.lathe(
    link,
    0,
    0.322,
    6.43,
    [
      [0, 0],
      [0.21, 0],
      [0.28, 0.045],
      [0.43, 0.14],
      [0.495, 0.232],
      [0.49, 0.25],
      [0.46, 0.246],
      [0.41, 0.173],
      [0.35, 0.115],
      [0, 0.061],
    ],
    36,
  )
  for (const s of [-1, 1]) {
    dress(f, stone, s * 0.643, 0.79, 6.96, 0.184, 0.943, 0.2, 0.008)
    for (const h of [0.52, 0.804, 0.963, 1.147]) f.ball(bronze, s * 0.643, h, 7.062, 0.026, 0.026, 0.018, 8)
  }
  for (const sag of [0.223, 0.439, 0.602]) {
    // Solve a*(cosh(halfSpan/a)-1) = sag for each hanging chain.
    let lo = 0.1,
      hi = 4
    for (let i = 0; i < 18; i++) {
      const a = (lo + hi) * 0.5
      if (a * (Math.cosh(0.643 / a) - 1) > sag) lo = a
      else hi = a
    }
    f.rope(
      link,
      Array.from({ length: 15 }, (_, j) => {
        const x = (0.643 * (j - 7)) / 7
        return [x, 0.963 - sag + hi * (Math.cosh(x / hi) - 1), 7.076]
      }),
      0.006,
    )
    const span = 2 * hi * Math.sinh(0.643 / hi)
    const count = Math.round(span / 0.056)
    for (let k = 0; k < count; k++) {
      const x = hi * Math.asinh((((k + 0.5) / count - 0.5) * span) / hi)
      const y = 0.963 - sag + hi * (Math.cosh(x / hi) - 1)
      const mesh = f.add(new T.TorusGeometry(0.015, 0.004, 4, 10), link, x, y, 7.076)
      mesh.scale.x = 2.06
      mesh.rotation.set(k % 2 ? 1.117 : -0.371, 0, Math.atan(Math.sinh(x / hi)), 'ZXY')
    }
  }
}
export function sanctuary() {
  const f = new Forms()
  const slab = surface('granite'),
    wall = surface('clay')
  slab.color.multiplyScalar(1.36)
  f.box(slab, 0, -0.055, 22.78, 18, 0.15, 22.36, 3.6)
  f.box(pavers, 0, -0.053, 61.4, 10, 0.13, 28.4, 3.2)
  // Three packed granite treads. From eye level the dark risers read
  // almost as one strip between the pale lip and the lower pavement.
  for (let j = 0; j < 3; j++) {
    const front = 14.106 - j * .314
    const depth = front - 13.304
    dress(f, dark, 0, .067 + j * .1, front - depth / 2, 3.905, .103, depth, .005)
    dress(f, j===2 ? stone : dark, 0, .111 + j * .1, front + .008 - depth / 2, 3.919, .02, depth, .003)
  }
  for (const s of [-1, 1]) {
    const aisle = f.group.children.length
    f.box(slab, s * 5.83, 0.142, 21.31, 6, 0.235, 22.02, 3.6)
    f.box(stone, s * 2.86, 0.14, 21.31, 0.11, 0.235, 22.02)
    f.box(wall, s * 8.91, 1.703, 21.32, 0.46, 3.4, 22)
    f.box(ashlar, s * 8.68, 0.52, 21.32, 0.21, 0.54, 22, 2.71)
    f.box(wall, s * 7.38, 1.692, 10.41, 3.14, 3.38, 0.33)
    colonnade(f, s)
    fitGallery(f.group.children.slice(aisle))
    for (let i = 0; i < 3; i++)
      f.box(stone, s * 6.06, 0.047 + i * 0.043, 32.91 - i * 0.27, 6.26, 0.086 * (i + 1), 0.3)
    if (s < 0) continue
    f.box(ashlar, s * 9.88, 1.06, 38, 0.65, 2.12, 19.8, 2.75)
    f.box(stone, s * 9.88, 2.2, 38, 0.8, 0.16, 19.8)
    f.box(dark, s * 9.88, 0.28, 38, 0.96, 0.55, 19.8)
  }
  edgeDetails(f)
  passage(f)
  const g = f.finish()
  for(const child of g.children) child.userData.era='gallery'
  const bronzeWork = new Forms(), offerings = new Forms(), festoon = new Forms()
  basin(bronzeWork,offerings,festoon)
  barrier(bronzeWork)
  for(const [forms,era] of [[bronzeWork,'basin'],[offerings,'offerings'],[festoon,'festoon']] as const){
    for(const m of [...forms.finish().children]){
      m.userData.era=era
      g.add(m)
    }
  }
  lit(g)
  const cap=dome(true)
  cap.userData.era='basin'
  g.add(cap)
  // Luminous finial and restrained halation, projected at their actual depths.
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, col] of [
    [0, '#fff9d0'],
    [0.1, '#ffd975a3'],
    [0.3, '#ffc34e33'],
    [1, '#ffaf4500'],
  ] as const)
    grad.addColorStop(p, col)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const bloom = new T.CanvasTexture(c)
  for (const [x, y, z, w, h, alpha] of [
    [0, 11.14, 0.64, 1.96, 1.96, 0.31],
    [0, 11.14, 0.64, 1.6, 0.051, 0.92],
    [0, 11.14, 0.64, 0.058, 1.4, 0.94],
    [0,.718,pool.trayZ,.321,.293,.206],
    ...[-1,1].flatMap(s=>Array.from({length:9},(_,i)=>[s*pool.sideX,.537,pool.endZ*(1-i*.25),.187,.165,.723])),
    ...[-1,1].flatMap(s=>Array.from({length:4},(_,i)=>[s*(.965+.439*i),.56,pool.endZ,.208,.19,.84])),
    [-6.52, 1.28, 18, 6.7, 4.9, 0.15],
    [6.52, 1.28, 18, 6.7, 4.9, 0.15],
  ]) {
    const mat = new T.SpriteMaterial({
      map: bloom,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    const glow = new T.Sprite(mat)
    glow.onBeforeRender = () => {
      mat.opacity = alpha * illumination.value
    }
    glow.position.set(x, y, z)
    glow.scale.set(w, h, 1)
    glow.userData.era = y>10 ? 'basin' : z>10 ? 'gallery' : 'offerings'
    g.add(glow)
    if (y > 11 && h < 0.09) {
      for (const r of [PI / 3, (2 * PI) / 3]) {
        const l = new T.Sprite(mat.clone())
        l.material.rotation = r
        l.onBeforeRender = () => {
          l.material.opacity = 0.74 * illumination.value
        }
        l.position.copy(glow.position)
        l.scale.set(1.22, 0.057, 1)
        l.userData.era='basin'
        g.add(l)
      }
    }
  }
  return g
}
export function core() {
  const f = new Forms()
  f.lathe(black, 0, 0, 0, [
    [0, 0],
    [.51, 0],
    [.51, 3.699],
    [.469, 3.891],
    [.34, 4.062],
    [.16, 4.166],
    [0, 4.191],
  ])
  return f.finish()
}
