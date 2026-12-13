/** Original interpretive mesh of the Coimbatore monument. See research/adiyogi.md.
 * All coordinates in metres with +z out from the face. No downloaded mesh or textures.
 */
import * as T from 'three'
import { Forms, surface, shade, dark, black, bronze, gold } from './forms'

type P = [number, number, number]
type Section = [number, number, number, number] // height, half-width, front, back
const { PI, sin, cos, abs, exp, pow, max, min, sqrt } = Math
const TAU = 2 * PI
const sat = (x:number) => min(1,max(0,x))
const bell = (v:number, spread:number) => exp(-(v*v)/(spread*spread))
const interp = (a:number,b:number,t:number) => a+(b-a)*t

// Cubic interpolation on unevenly spaced horizontal sections.
function sample(sections:number[][], y:number, col:number) {
  let i=0
  while(i+2<sections.length && sections[i+1][0]<y) ++i
  const a=sections[max(0,i-1)], b=sections[i], c=sections[i+1], d=sections[min(i+2,sections.length-1)]
  const interval=c[0]-b[0], t=sat((y-b[0])/interval)
  const m0=interval*(c[col]-a[col])/(c[0]-a[0])
  const m1=interval*(d[col]-b[col])/(d[0]-b[0])
  return interp(b[col],c[col],t*t*(3-2*t))+t*(1-t)*((1-t)*m0-t*m1)
}

type SurfacePoint = [number,number,number,number?] // xyz, optional ambient occlusion
class Batch {
  pos:number[]=[]; col:number[]=[]; idx:number[]=[]
  readonly fine:boolean
  constructor(fine:boolean){this.fine=fine}
  tint = new T.Color()
  color(hex:number){ this.tint.setHex(hex) }
  surface(cols:number,rows:number,gen:(u:number,v:number)=>SurfacePoint,loop=true) {
    if (!this.fine) {
      cols=min(cols,max(6,Math.round(cols*.33)))
      rows=min(rows,max(4,Math.round(rows*.33)))
    }
    const base=this.pos.length/3, stride=loop?cols:cols+1
    for(let j=0;j<=rows;++j) for(let i=0;i<stride;++i) {
      const [x,y,z,shade=1]=gen(i/cols,j/rows)
      this.pos.push(x,y,z)
      this.col.push(this.tint.r*shade,this.tint.g*shade,this.tint.b*shade)
      if(i<cols && j<rows){
        const a=base+j*stride+i, b=base+j*stride+(i+1)%stride
        this.idx.push(a,b,a+stride,b,b+stride,a+stride)
      }
    }
  }
  ellipsoid(o:P,r:P,n=14,m=8,angle=0) {
    this.surface(n,m,(u,v)=>{
      const lat=(v-.5)*PI, x=r[0]*sin(TAU*u)*cos(lat), y=r[1]*sin(lat)
      return [o[0]+x*cos(angle)-y*sin(angle),o[1]+x*sin(angle)+y*cos(angle),o[2]+r[2]*cos(TAU*u)*cos(lat)]
    })
  }
  sweep(points:P[], radius:number | ((t:number)=>number), n=10,m=24, flutes=0) {
    // The reduced tier samples a subset of frames from the same path.
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const frames=curve.computeFrenetFrames(m,false)
    const centers=curve.getSpacedPoints(m)
    this.surface(n,m,(u,v)=>{
      const i=Math.round(v*m), b=frames.binormals[i], a=frames.normals[i], c=centers[i]
      const groove=flutes?pow((cos(TAU*u*flutes+2*v)+1)*.5,2):0
      const r=(typeof radius==='number'?radius:radius(v))*(1-.13*groove)
      const p=cos(TAU*u)*r,q=sin(TAU*u)*r
      return [c.x+p*a.x+q*b.x,c.y+p*a.y+q*b.y,c.z+p*a.z+q*b.z,1-groove*.5]
    })
  }
  mesh(name:string,roughness:number,metalness:number){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.idx)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide}))
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
}

const head:Section[]=[
  [11.45,.1,8.55,8.45],[11.62,2.45,9.37,6.1],[12.08,4.37,9.82,3.56],
  [13.18,5.38,9.73,-.77],[15.8,6.40,9.16,-4.27],[18.77,6.99,8.96,-6],
  [20.39,7.09,8.85,-6.78],[22.47,6.97,8.43,-6.98],[24.48,7.12,8.23,-6.8],
  [26.55,7.04,7.72,-6.03],[29.04,6.14,6.48,-4.96],[31.29,3.42,4,-2.25],[31.98,.09,.88,.81]
]
const eyeHeight=(x:number) => 21.26-.153*(x-2.8)**2-.096*(x-2.8)
const browHeight=(x:number) => 23.51-.186*(x-2.48)**2
const mouthHeight=(x:number) => 15.96-.043*x*x-.076*bell(x,.45)

// A single continuous surface covers the nose, eyelids, lips and the face.
function face(x:number,y:number) {
  const a=abs(x), e=y-eyeHeight(a), b=y-browHeight(a), l=y-mouthHeight(a)
  const mouth=bell(a,3.05)*sat((2.80-a)/.75)
  const orbital=bell(a-3,1.98), eye=sat((2.11-abs(a-2.96))/.5)
  const noseWidth=.84+.32*bell(y-18,1.36)+.27*sat((y-20)/3)
  const noseH=sample([[16.87,0],[17.35,.66],[17.84,2.03],[18.31,2.18],[19,2.25],[21,1.45],[22.6,.46],[24,.03],[26,0]],y,1)
  const nostril=bell(a-.93,.45)*bell(y-17.52,.23)
  let z=0
  z+=orbital*(-1.28*bell(e-.52,1.37)+.36*bell(e+.98,.84)) // orbit
  z+=orbital*(.96*bell(e-.47,.72) + .12*bell(e+.27,.21))
  z-=eye*(.20*bell(e,.097)+.11*bell(e-.98,.15))
  z+=bell(a-2.72,2.43)*.6*bell(b,.99) // brow ridge
  z+=bell(a-4.18,1.77)*.66*bell(y-19.02,1.34) // zygoma
  z-=bell(a-4.32,1.46)*.32*bell(y-16.48,1.78)
  z+=noseH*bell(a,noseWidth) + .91*bell(a-1.17,.50)*bell(y-17.88,.53)
  z-=.40*nostril
  z+=.31*bell(a,2.27)*bell(y-15.92,1.76)
  z+=.13*bell(a-.47,.25)*bell(y-16.41,.61) // philtrum
  z+=mouth*(.85*bell(l-.34,.43)+.95*bell(l+.48,.49)-.2*bell(l,.09))
  z-=.19*bell(a-2.5,.39)*bell(l,.48)
  z-=.29*bell(l+1.11,.32)*bell(a,1.83)
  z+=.43*bell(y-12.80,.84)*bell(a,1.8)
  const shade=(1-.70*eye*bell(e,.11))*(1-.38*orbital*bell(e-.55,1.51))*
    (1-.78*sat(mouth*2)*bell(l,.165))*(1-.84*nostril)*(1-.16*bell(l+1.07,.4)*bell(a,2.1))
  return [z,shade]
}

function headPoint(phi:number,y:number):SurfacePoint {
  const w=sample(head,y,1), f=sample(head,y,2), back=sample(head,y,3)
  const x=w*sin(phi), c=cos(phi), front=c>0
  const [dz,shade]=front?face(x,y):[0,1]
  const p=front?pow(c,.80):c
  const z=interp(back,f,(p+1)*.5)+dz*sat(c*2)
  return [x,y,z,shade*(.66+.34*sat((y-11.7)/2))]
}
function maskDepth(x:number,y:number) {
  return headPoint(Math.asin(x/sample(head,y,1)),y)[2]
}

function mask(s:Batch){
  s.color(0x2f3745)
  // Allocate most samples to the front-facing features.
  s.surface(186,172,(u,v)=>{
    const phi=u<.8?(u/.8-.5)*PI:(.5+(u-.8)*5)*PI
    const y=11.45+(v<.8?v*16.4:13.12+37.05*(v-.8))
    return headPoint(phi,y)
  })
  for(const d of [-1,1]) {
    s.color(0x161923)
    const line:P[]=[]
    for(let i=0;i<=16;i++){
      const x=1+i*.26,y=eyeHeight(x)
      line.push([x*d,y,maskDepth(x,y)+.17])
    }
    s.sweep(line,t=>.014+.087*pow(sin(PI*t),.53)*(1.15-.40*t),7,26)
    s.color(0x2f3745)
    s.ellipsoid([7.66*d,19.84,3.12],[1.35,3.01,.94],22,22,-.29*d)
    s.color(0x18191f)
    s.ellipsoid([7.77*d,20.13,3.81],[.85,1.88,.28],18,18,-.29*d)
    s.color(0x2f3745)
    s.sweep([[6.68*d,21.99,3.49],[8.35*d,22.61,3.68],[8.59*d,21.11,3.63],
      [7.47*d,17.69,3.81],[6.83*d,17.19,3.83]],.29,10,26)
    s.sweep([[7.85*d,21.59,3.88],[7.37*d,21.76,4.01],[7.84*d,20.61,4.11],
      [7.33*d,19.36,4.11],[7.24*d,18.32,4.03]],t=>.014+.19*pow(sin(PI*t),.55),9,24)
    s.ellipsoid([7.09*d,16.96,3.95],[.85,1.68,.72])
  }
  for(let i=0;i<s.pos.length;i+=3){
    const y=s.pos[i+1]
    s.pos[i]*=.752
    s.pos[i+1]=14.16+(y-11.45)*.856
    s.pos[i+2]*=.804
  }
}

function torso(s:Batch) {
  const form:Section[]=[[.02,22.5,11.2,-10.11],[1.8,21.85,10.82,-10.26],[4.2,19.88,10.31,-10.26],
    [5.85,16.37,9.57,-9.91],[6.41,10.1,8.07,-8.74],[7.14,6.66,6.49,-6.48],[9.41,5.10,5.16,-5.15],
    [13.41,4.60,4.7,-5.16],[15.4,4.63,4.93,-5.06],[18,4.88,5.61,-4.89]]
  s.color(0x2c3340)
  s.surface(86,44,(u,v)=>{
    const y=interp(.02,18,v), x=sin(TAU*u)*sample(form,y,1),c=cos(TAU*u)
    const z=interp(sample(form,y,3),sample(form,y,2),(c+1)/2)
    const neck=bell(abs(x)-y*.29,.66)*.46*bell(y-10,4)
    const collar=.54*bell(y-.156*abs(x)-5,.54)*bell(abs(x)-5.4,4)
    const chest=.35*bell(abs(x)-8,5.2)*bell(y-2.41,2.21)
    const shoulder=.60*bell(abs(x)-16,3.88)*bell(y-3.75,1.96)
    return [x,y,z+sat(c*2)*(neck+collar+chest+shoulder),1-.48*sat((y-9)/6)]
  })
  s.color(0x1e1f25)
  // Steel plinth.
  s.surface(96,3,(u,v)=>{
    const radius=v>.98?.72:1
    return [radius*22.54*sin(TAU*u),-.015+.23*min(1,v*2),radius*11.27*cos(TAU*u)]
  })
}

function hair(s:Batch){
  s.color(0x23252d)
  s.ellipsoid([0,22.58,-1.94],[6.90,10.61,7.37],47,28)
  s.ellipsoid([0,10.8,-4.10],[8.17,10.52,7.58],30,22)
  for(const d of [-1,1]){
    // Locks sweep back and flare at the shoulders.
    for(let i=0;i<5;i++){
      const k=(i+.035)/4.46, a=d*(6.03*k),b=sqrt(1-k*k), w=1.24+.083*sin(7.8*i+d)
      const strand:P[]=[
        [a*.71,29.13-5.51*k*k,4.18*b-.15],
        [a*.892,30.16-5.53*k*k,4.86*b-.68],
        [a*1.01,31.44-5.51*k*k,3.91*b-.07],
        [a*1.12,32.82-5.56*k*k,-1.91],
        [a*1.09,31.27-6.23*k*k,-5.19*b-2],
        [a*1.05,25-4*k,-8.91*b-1.62],
        [a*1.28,14,-9.81*b-1.6],
        [a*1.52,7,-10.97*b-1],
        [a*1.66,.19,-9.23*b-.05]
      ]
      s.color([0x272b34,0x222631,0x21252b][i%3])
      s.sweep(strand,t=>w*(.72+.30*sat(t*18)),10,46,3)
    }
    for(let i=0;i<7;i++){
      const k=i/6+.025*sin(i*1.386+d)
      const strand:P[]=[
        [4.67*d,26.3-3*k,.26-6.23*k],
        [(5.70+.07*i)*d,24.25-6.8*k,1.09-8*k],
        [(6.42+.42*i)*d,18.39-5*k,-.10-7*k],
        [(6.28+.50*i)*d,13.41-4*k,3.17-7*k],
        [(7.63+.49*i)*d,8.05-3*k,5.35-7*k],
        [(10.95+.77*i)*d,6.18-3*k,4.19-7*k],
        [(14.1+.71*i)*d,3.44-2*k,1.49-6*k],
        [(15+.51*i)*d,1.53,-2.11-1*k]
      ]
      s.sweep(strand,t=>.15+(1.79+.16*sin(i*6.8+t*5))*pow(sin(PI*t),.38),14,36,4)
    }
  }
}

function ornaments(s:Batch,metal:Batch){
  // Raised white mark following the forehead curvature.
  s.color(0xeeeae1)
  s.surface(15,18,(u,v)=>{
    const y=25.52+2.20*v, x=(u*2-1)*.62*pow(1-v,.76)*sqrt(sat(1-((.23-min(v,.23))/.23)**2))
    const z=maskDepth(x/.752,11.45+(y-14.16)/.856)*.804
    return [x,y,z+.043+.034*sin(PI*u)]
  },false)

  metal.color(0xdbd9d0)
  // Crescent, tips tapering away towards the sky.
  metal.surface(12,40,(u,v)=>{
    const a=PI*(.91+.78*v), w=pow(sin(v*PI),1.13), r=3.39+.29*w*cos(TAU*u)
    return [7.85+r*cos(a),30.25+r*sin(a),4.04+.26*w*sin(TAU*u)]
  })
  s.color(0x202430)
  s.sweep([[4.64,28.25,4.20],[4.64,28.35,3.7],[4.55,28.63,2.66]],.071,6,5)
  metal.color(0xdb9438)
  for(const d of [-1,1]){
    metal.surface(12,36,(u,v)=>{
      const a=TAU*v, r=.595+(.170-.106*cos(a))*cos(TAU*u)
      return [d*(5.29+r*sin(a)),16.60+r*cos(a)*1.16,3.55+(.176-.10*cos(a))*sin(TAU*u)-.15*cos(a)]
    })
    metal.ellipsoid([d*5.29,17.29,3.49],[.175,.25,.29])
  }
  s.color(0x14171d)
  for(const d of [-1,1]) {
    const necklace:P[]=[[d*6.67,7.27,5.26],[d*5.51,5.95,9.28],[d*3.4,4.17,10.39],[0,2.56,10.76]]
    if(s.fine) {
      const curve=new T.CatmullRomCurve3(necklace.map(p=>new T.Vector3(...p)))
      for(const p of curve.getSpacedPoints(39)) s.ellipsoid([p.x,p.y,p.z],[.13,.13,.13],6,4)
    }
    s.sweep(necklace,.071,6,24)
  }
}

function cobra(s:Batch) {
  s.color(0x20232d)
  const first=s.pos.length
  s.sweep([[-7.71,9.23,5.4],[-7.04,7.03,6.39],[-9.52,6.74,5.65],[-11.72,6.50,5.42],
    [-13.68,5.69,4.93],[-11.72,5.48,1.73]],t=>.57+.12*cos(PI*t),11,36)
  const hood:Section[]=[
    [6.74,.72,6.81,4.56],[8.55,.92,6.65,4.81],[10.33,1.21,6.61,4.86],
    [12.36,2.10,7.63,5.67],[13.21,2.13,7.86,6.35],[13.72,1.67,8.03,6.71],[14.04,.36,7.81,7.21]]
  s.surface(24,24,(u,v)=>{
    const y=6.74+7.30*v,x=sin(TAU*u)*sample(hood,y,1),z=interp(sample(hood,y,3),sample(hood,y,2),(1+cos(TAU*u))*.5)
    return [x-7.43,y,z+.04*sin(TAU*16*v)*sat(cos(TAU*u)),1-.28*abs(x*.49)]
  })
  s.ellipsoid([-7.52,13.59,7.87],[.72,.34,.78])
  s.color(0x141518)
  for(const d of [-1,1]) s.ellipsoid([-7.52+d*.53,13.77,8.32],[.09,.075,.12],9,6)
  for(let i=first;i<s.pos.length;i+=3) s.pos[i+2]+=1.33*sat((12-s.pos[i+1])/3)
}

const pavilionZ=33, rise=.103, treads=6
/** Collision and standing height share the same local axes and stair dimensions. */
export function adiyogiHeight(x:number,z:number) {
  if(abs(x)>40 || z< -16 || z>60) return 0
  for(let i=treads-1;i>=0;i--){
    if(abs(x)<=(43-.74*i)/2 && abs(z-pavilionZ)<=(12.35-.83*i)/2)
      return .045+rise*(i+1)
  }
  return .046
}

export function adiyogiBlocked(x:number,z:number) {
  if((x/23.2)**2+(z/13.2)**2<=1) return true
  const dx=abs(x),dz=z-pavilionZ
  if(dx<5.41 && abs(dz)<3.78) return true
  if(dz<2.7 || dz>6.38 || dx>19.18) return false
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    if(abs(dx-4.82-2.76*i)<.48 && abs(dz-3.23-1.29*j)<.48) return true
  }
  return false
}

/** The pavilion is a silhouette-level interpretation of the undated frontal view.
 * Setback is from the secondary plan. Do not treat its depth as measured. */
function forecourt(fine:boolean) {
  const f=new Forms()
  const z=pavilionZ, top=rise*treads+.044
  const paving=surface('granite',0xf0f2f5)
  const stairs=surface('granite',0xe9e2d6)
  const roof=surface('granite',0x878a92)
  const podium=surface('basalt',0x716363)
  f.box(paving,0,-.024,22,80,.14,76,3.1)
  for(const d of [-1,1]) {
    for(let i=0;i<5;i++) f.box(roof,d*(3.37+i*7.3),.046,49.5,.29,.014,21,2)
  }
  // Wide landing flanked by steps and regularly spaced low posts.
  for(let i=0;i<treads;i++){
    const h=(i+1)*rise
    f.box(stairs,0,h/2+.045,z,43-.74*i,h,12.35-.83*i,3.3)
    f.box(podium,0,h+.048,z+5.90-.415*i,6.20,.016,.34)
  }
  f.box(podium,0,top+.018,z,10.2,.038,7.48,3.5)
  for(const d of [-1,1]){
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const x=d*(4.82+i*2.76), zz=z+3.23+j*1.29,h=top-min(2*j,5)*rise
      f.box(paving,x,h+.221,zz,.39,.70,.4)
      f.box(stairs,x,h+.576,zz,.42,.058,.43)
    }
    for(const x of [3.18,5.05]){
      const a=x*d
      for(let i=0;i<5;i++){
        const zz=z-2.72+1.5*i
        f.post(bronze,a,top+.315,zz,.021,.63,.021,8)
        f.ball(gold,a,top+.631,zz,.052,.069,.052,8)
      }
      for(let i=0;i<3;i++) f.rod(bronze,[a,top+.12+.212*i,z-2.72],[a,top+.12+.212*i,z+3.28],.013)
    }
    for(const zz of [z+1.19,z-1.19]){
      const x=d*2.16
      f.box(stairs,x,top+.164,zz,.55,.32,.53)
      f.box(paving,x,top+.89,zz,.31,1.26,.31)
      f.box(bronze,x,top+.34,zz,.42,.085,.41)
      f.box(paving,x,top+1.465,zz,.48,.14,.43)
      f.box(stairs,x,top+1.564,zz,.72,.094,.63)
      if(fine) for(const dx of [-.1,0,.1]) f.box(bronze,x+dx,top+.89,zz+.154,.013,.969,.024)
    }
    f.lathe(bronze,d*1.34,top+.04,z+1.42,[[.14,0],[.14,.03],[.051,.1],[.027,.29],[.13,.34],[.12,.37],[.025,.39],[.01,.47]],12)
  }
  // Broad flat cornice, low cap and finial. Wall treatments remain schematic.
  f.box(paving,0,top+1.65,z,5.65,.135,3.36)
  f.box(bronze,0,top+1.76,z,6.04,.083,3.81)
  f.box(roof,0,top+1.858,z,6.30,.122,3.96)
  if(fine)for(let i=-22;i<=22;i++){
    const x=i*.135
    f.box(stairs,x,top+1.859,z+1.978,.064,.078,.04)
    f.box(bronze,x,top+1.596,z,.051,.063,3.29)
  }
  f.lathe(roof,0,top+1.914,z,[[.85,0],[.78,.139],[.57,.292],[.36,.415],[.18,.442],[0,.46]],28)
  f.lathe(gold,0,top+2.33,z,[[.128,0],[.096,.071],[.05,.103],[.068,.146],[0,.226]],15)
  f.box(dark,0,top+.54,z-1.14,3.72,1.04,.23)
  f.box(bronze,0,top+1.061,z-1.14,3.77,.055,.26)
  f.box(stairs,0,top+.096,z,3.30,.13,1.50)
  f.post(bronze,0,top+.215,z,.611,.12,.51)
  f.lathe(black,0,top+.265,z,[[.44,0],[.46,.07],[.32,.14],[.30,.42],[.275,.60],[.193,.73],[.108,.787],[0,.805]],24)
  f.post(bronze,0,top+.481,z,.315,.028,.315)
  if(fine) for(let i=-2;i<=2;i++) {
    const x=i*.702
    // Subdued circular reliefs stand in for details below photographic resolution.
    f.ball(bronze,x,top+.638,z-1.004,.20,.223,.038,10)
    f.ball(dark,x,top+.638,z-.982,.158,.175,.03,10)
  }
  const result=f.finish()
  result.add(shade(0,0,64,35,.62,.053),shade(0,z,10,6,.59,top+.062))
  result.name='Yogeshwar Linga • approximate pavilion and approach'
  return result
}

function model(fine:boolean):T.Group {
  const group=new T.Group()
  group.name='Adiyogi'
  const sculpture=new Batch(fine)
  mask(sculpture)
  torso(sculpture)
  hair(sculpture)
  const metal=new Batch(fine)
  ornaments(sculpture,metal)
  cobra(sculpture)
  // Height corrections from the eye-level frontal study. The crown and footprint are fixed.
  for(const batch of [sculpture,metal]){
    for(let i=1;i<batch.pos.length;i+=3){
      const y=batch.pos[i]
      batch.pos[i]+=1.15*sat(y/5)*sat((33.4-y)/3.4)+.48*sat((y-15)/4)*sat((32.21-y)/3.92)
    }
  }
  const height=112*.3048
  let maxY=0
  for(let i=1;i<sculpture.pos.length;i+=3) maxY=max(maxY,sculpture.pos[i])
  for(const batch of [sculpture,metal]){
    for(let i=1;i<batch.pos.length;i+=3) batch.pos[i]*=height/maxY
  }
  group.add(metal.mesh('Adiyogi • ornaments',.33,.40))
  group.add(sculpture.mesh('Adiyogi • steel',.48,.22))
  group.add(forecourt(fine))
  return group
}

// Approximate the warm pavilion and blue fill seen in kovai-front. Analytic
// falloff avoids adding point lights to distant structures or comparison eras.
function lighting(root:T.Group,intensity:{value:number}){
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshStandardMaterial))return
    const material=mesh.material=mesh.material.clone()
    const steel=mesh.name.startsWith('Adiyogi')
    material.customProgramCacheKey=()=>steel?'bust-wash':'pavilion-wash'
    material.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
      shader.uniforms.bustLamp=intensity
      shader.vertexShader='varying vec3 plazaP; varying vec3 plazaN;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n plazaP=position; plazaN=normal;')
      const wash=steel?`
        vec3 N=normalize(plazaN);
        float leftFill=max(0.,dot(N,vec3(-.74,.51,.44)));
        float rightFill=max(0.,dot(N,vec3(.76,.05,.63)));
        float spot=exp(-1.49*length(vec3(q.x-5.3,q.y-17.8,q.z-3.6)));
        vec3 reflected=vec3(.32,.48,.85)*(.12+leftFill*1.58+rightFill*.51);
        reflected+=vec3(.43,.72,.91)*pow(leftFill,8.)*2.55;
        vec3 aureole=vec3(1.,.57,.22)*spot;
        outgoingLight+=night*(diffuseColor.rgb*reflected+sqrt(diffuseColor.rgb)*aureole*1.68);
      `:`
        float dz=q.z-33.;
        vec2 p=vec2(q.x,dz);
        float falloff=exp(-.193*dot(p,p));
        float lamp=exp(-2.9*length(p-vec2(1.34,1.42)));
        float pillar=exp(-1.92*length(p-vec2(2.16,1.19)));
        float indirect=.25*exp(-.13*abs(dz)-.18*q.x);
        float pool=(1.71*falloff+3.22*lamp+2.26*pillar)*smoothstep(.01,.69,q.y);
        pool*=1.-smoothstep(2.25,2.56,q.y);
        vec3 blue=vec3(.051,.098,.23)*(.51+.49*abs(plazaN.y));
        vec3 amber=vec3(1.,.52,.18)*(indirect+pool);
        outgoingLight+=night*(blue*diffuseColor.rgb+amber*pow(diffuseColor.rgb,vec3(.71))*(.64+.48*abs(plazaN.y)));
      `
      shader.fragmentShader='uniform float bustLamp; varying vec3 plazaP; varying vec3 plazaN;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 q=vec3(abs(plazaP.x),plazaP.y,plazaP.z);
          float night=smoothstep(.16,1.,bustLamp);
          ${wash}
          #include <opaque_fragment>`)
    }
  })
}

export function adiyogi(intensity={value:.16}):T.Group {
  const group=new T.Group()
  const lod=new T.LOD()
  lod.addLevel(model(true),0)
  lod.addLevel(model(false),108,.08)
  group.add(lod)
  lighting(group,intensity)
  return group
}

// The later Tamil account recalls a rudraksha garland on unveiling night.
// The bead scale and drape are illustrative. Keep this separate from the
// dark necklace visible in the undated photos of the finished sculpture.
export function unveiling(){
 const f=new Forms()
 const seed=new T.MeshStandardMaterial({color:0x9f5426,roughness:.92})
 const cord=new T.MeshStandardMaterial({color:0xcb854a,roughness:.72})
 for(const s of [-1,1]){
  const curve=new T.CatmullRomCurve3([[7.1,8.33,5.65],[6.1,6.55,9.38],[4.12,4.43,10.88],[1.99,3.11,11.11],[0,2.68,11.28]].map(([x,y,z])=>new T.Vector3(s*x,y,z)))
  f.add(new T.TubeGeometry(curve,68,.095,7),cord)
  curve.getSpacedPoints(32).slice(s===1?1:0).forEach(p=>f.ball(seed,p.x,p.y,p.z,.19,.17,.194,10))
 }
 const group=f.finish();group.name='Unveiling garland';return group
}
