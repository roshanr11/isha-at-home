/** Exterior context for the contemporary layer. See research/geo.md.
 * Surfaces and silhouettes are studies, with unknown interior circulation.
 * The bridge and pools use the same local frame for walking and rendering.
 */
import * as T from 'three'
import sites from '../data/landmarks.json'
import { grove } from './grove'
import { toYaw } from './geo'
import { Forms, PI, stone, dark, black, bronze, gold, brick, surface, pavers, random, tile, texture, shade } from './forms'

const { sin, cos, abs, sqrt, max } = Math
const axis = 97.24
function frame(id: string, fallbackBearing: number) {
  const site = sites.find(site => site.id === id)!
  const angle = toYaw(site.bearing ?? fallbackBearing)
  const X=site.x!, Z=site.z!, c=cos(angle), s=sin(angle)
  return {
    id,
    local(x: number, z: number) {
      return [(x-X)*c - (z-Z)*s, (x-X)*s + (z-Z)*c]
    },
    place(g: T.Group) {
      g.position.set(X,0,Z)
      g.rotation.y = angle
      g.name = id
      return g
    }
  }
}
const pond=frame('ponds',axis), gate=frame('sarpa',137.4), bath=frame('suryakund',277.24)
const spanda=frame('spanda',236), alayam=frame('alayam',axis)

const chandra=frame('chandrakund',axis), sadhana=frame('sadhana',axis), bhiksha=frame('bhiksha',180)

function bank(x:number) {
  return sqrt(max(0,1-(x/25)**4))*(7.5+8.3*sin(x*PI/29)**2)
}
const rise = (d:number) => 1.36 * max(0, 1-(d/11)**2)

export function campusHeight(x:number,z:number) {
  const [t,d]=pond.local(x,z)
  return abs(t)<1.95 && abs(d)<11.5 ? .07+rise(d) : 0
}
export function hallBlocked(x:number,z:number){
  const [p,q]=spanda.local(x,z),[r,s]=alayam.local(x,z)
  return abs(p)<34&&abs(q)<29 || abs(r)<44&&abs(s)<44
}
export function campusBlocked(x:number,z:number) {
  const [t,d]=pond.local(x,z)
  if (abs(t)>1.58 && abs(t)<25.55 && abs(d)<max(bank(t)+.75, abs(t)<2.54?11.45:1)) return true
  const [a,b]=gate.local(x,z)
  if (abs(a)>2.85 && abs(a)<16.5 && abs(b)<1.45) return true
  const [u,v]=bath.local(x,z)
  if (abs(u)<36.8 && abs(v)<36.8) return true
  if(hallBlocked(x,z))return true
  const [f,g]=chandra.local(x,z)
  if ((abs(f)<10.5 && g>-12.5 && g<3.64) || (abs(abs(f)-5.24)<1.24 && g>3.5 && g<16.5)) return true
  const [h,j]=sadhana.local(x,z)
  if (abs(h)<32.4 && abs(j)<8.5) return true
  const [k,l]=bhiksha.local(x,z)
  return (abs(k)<31.5 && abs(l)<26.5) || (abs(k)<9.6 && l>26 && l<41.9)
}

const white=surface('granite',0xf2ffff), rust=surface('brick',0xb78b70)
white.color.multiplyScalar(3.82)
const tileRed=surface('clay',0xd79c7b), deep=surface('basalt',0x7e7773)
const pad=surface('',0x546d30), padLight=surface('',0x7c8b42), lotus=surface('',0xe8a09b)
const stonePool=surface('basalt'), metal=surface('',0x546787,.67,.19)
const sienna=surface('plaster',0xd88e4a), pale=surface('granite',0xffb697)
pale.color.multiplyScalar(3.5)
function waterSurface() {
  // Deterministic shallow-wave normals, weak enough to retain the bank silhouettes.
  const n=128, pixels=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=2*PI*i/n, z=2*PI*j/n, k=4*(i+j*n)
    pixels[k]=128+12*sin(3*x+12*z+sin(5*x))+8*cos(8*x+4*z)
    pixels[k+1]=128+18*cos(6*x+14*z+1.4*sin(x*3-z))+16*cos(4*x-9*z)
    pixels[k+2]=252; pixels[k+3]=255
  }
  const nrm=new T.DataTexture(pixels,n,n)
  nrm.wrapS=nrm.wrapT=T.RepeatWrapping
  nrm.magFilter=T.LinearFilter;nrm.minFilter=T.LinearMipMapLinearFilter
  nrm.generateMipmaps=true;nrm.needsUpdate=true
  return new T.MeshStandardMaterial({color:0x405e55,normalMap:nrm,normalScale:new T.Vector2(.6,.6),roughness:.48})
}
const water=waterSurface()

function buildPond() {
  const f=new Forms(), rand=random(821), outline=new T.Shape()
  for(const s of [-1,1]){
    let previous=[-s*25,0]
    for(let i=0;i<=60;i++){
      const a=i*PI/60, x=-s*25*cos(a), z=s*bank(x)
      if (s===-1 && i===0) outline.moveTo(x,-z)
      else outline.lineTo(x,-z)
      if(i>0 && abs(x)>1.7) {
        const dx=x-previous[0],dz=z-previous[1]
        f.box(rand()<.65?stonePool:dark,(x+previous[0])/2,.109,(z+previous[1])/2,
              Math.hypot(dx,dz)+.04,.29+rand()*.16,.54+rand()*.14).rotation.y=-Math.atan2(dz,dx)
      }
      previous=[x,z]
    }
    for(let k=0;k<15;k++){
      const mid=s*(4+rand()*18), lng=(rand()-.5)*bank(mid)*1.7
      for(let j=0;j<10;j++){
        const x=mid+rand()*2.2-1.1,z=lng+rand()*2.2-1.1
        if(abs(z)>bank(x)-.6) continue
        const size=.08+.19*rand()
        f.post(rand()<.45?pad:padLight,x,.108+rand()*.028,z,size,.012,size,8)
        if(rand()<.08){
          f.rod(pad,[x,.09,z],[x,.31,z],.014)
          for(let i=0;i<5;i++){
            const a=i*PI*.4
            f.ball(lotus,x+.044*cos(a),.32,z+.044*sin(a),.043,.068,.043,5)
          }
          f.ball(gold,x,.357,z,.031,.031,.031,6)
        }
      }
    }
  }
  const geometry=new T.ShapeGeometry(outline)
  f.add(tile(geometry,.12,.12),water,0,.09,0).rotation.x=-PI/2
  for(const s of [-1,1]){
    f.box(pavers,0,.01,15.5*s,4,.10,9)
    for(let i=0;i<=14;i++){
      const z=(i/7-1)*11, y=rise(z)
      f.box(white,1.92*s,y+.51,z,.265,1.08,.265)
      f.box(white,1.92*s,y+1.08,z,.37,.09,.37)
      f.box(white,1.92*s,y+.209,z,.39,.29,.39)
    }
  }
  for(let i=0;i<42;i++){
    const a=(i/21-1)*11, b=((i+1)/21-1)*11, z=(a+b)/2
    const tilt=-Math.atan2(rise(b)-rise(a),b-a), length=Math.hypot(b-a,rise(b)-rise(a))+.014
    const h=(rise(a)+rise(b))/2
    f.box(stone,0,h-.082,z,3.9,.29,length).rotation.x=tilt
    for(const s of [-1,1]){
      for(const [y,w,t] of [[-.09,.32,.36],[.14,.27,.16],[.56,.14,.118],[.96,.21,.14]]){
        f.box(white,s*1.92,y+h,z,w,t,length).rotation.x=tilt
      }
    }
  }
  const bushes:number[][]=[], plants:number[][]=[]
  for(const side of [-1,1]){
    for(const wing of [-1,1]){
      plants.push([side*20,wing*17,10+rand()*6,1])
      for(let i=0;i<14;i++){
        const x=side*(5+rand()*17)
        bushes.push([x,wing*(bank(x)+1.2+rand()),.46+.95*rand()])
      }
    }
  }
  const group=f.finish()
  group.add(grove(372,plants,bushes))
  return pond.place(group)
}

// Longitudinal masonry vault. Slightly oversized extrados tiles cover each seam.
function vault(f:Forms, spring:number, radius:number, depth:number, skin:T.Material, n=40) {
  for(let i=0;i<n;i++){
    const a=(i+.5)*PI/n
    f.box(skin,radius*sin(a-PI/2),spring+radius*sin(a),0,PI*radius/n+.03,.27,depth,3.8).rotation.z=PI/2-a
  }
}
function buildGate(){
  const f=new Forms(), rand=random(742)
  f.box(pavers,0,.018,0,8,.078,8)
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const h=1.76+.084*(6-i)**2
      const x=s*(5.52+1.89*i)
      f.box(i<2?stone:stonePool,x,h/2,0,1.9,h,1.25,2.5)
      f.box(black,x,h+.069,0,1.96,.14,1.41)
      f.box(brick,x,h+.24,0,1.88,.20,1.32)
      f.box(dark,x,h+.38,0,1.92,.11,1.42)
      if(i<3)f.box(stone,x,h*.36,.675,1.5,h*.68,.15)
    }
    const x=s*3.9
    f.box(dark,x,1.57,0,1.52,3.14,2.03)
    for(const [h,w,t] of [[.19,1.93,.38],[.5,1.72,.2],[2.77,1.77,.18],[2.99,1.92,.22]]){
      f.box(stone,x,h,0,w,t,2.27)
    }
    f.box(black,s*3.26,1.66,0,.17,1.99,2.08)
    for(let j=0;j<30;j++){
      const a=(j+.5)*PI/30, r=3.51
      f.box(rand()>.56?brick:rust,r*cos(a),3+r*sin(a),s*1.035,.377,.75,.26)
        .rotation.z=a-PI/2
      for(const r of [3.10,3.96]){
        f.box(dark,r*cos(a),3+r*sin(a),s*1.03,.014+PI*r/30,.13,.31)
        .rotation.z=a-PI/2
      }
    }
  }
  vault(f,3,3.35,2.02,brick)
  // Black hooded serpent suspended beneath the centre of the barrel.
  f.post(black,0,5.64,0,.12,1.24)
  f.ball(black,0,5.37,0,.72,.68,.18)
  for(const s of [-1,1]){
    f.rope(black,[[0,4.15,0],[s*.3,4.68,0],[s*.68,5.35,0],[s*.43,5.95,0],[0,6.09,0]],.095)
    f.ball(black,0,5.95,s*.19,.36,.18,.275)
    for(const i of [-1,1]){
      f.ball(gold,i*.225,6,s*.39,.044)
      f.rope(bronze,[[i*.12,4.61,s*.15],[i*.48,5.14,s*.18],[i*.5,5.61,s*.15],[i*.21,5.82,s*.18]],.022)
    }
    for(let i=0;i<7;i++) {
      const y=4.48+i*.18
      f.rod(dark,[-.10-i*.027,y,s*.165],[.10+i*.027,y,s*.165],.026)
    }
  }
  for(let i=0;i<8;i++){
    const w=.162+.046*i
    f.ball(black,0,4.36+i*.172,0,w,.17,.167)
  }
  const group=f.finish()
  group.add(grove(758,[[10,-4,14,1],[-14,-6,15,1],[-18,-3,12],[17,-4,12]],
    Array.from({length:50},(_,i)=>[(i%2?1:-1)*(5+10*rand()),1.6+rand()*1.3,.65+1.18*rand()])))
  return gate.place(group)
}

function squarePillar(f:Forms,x:number,z:number,h:number,w:number) {
  f.box(stonePool,x,.29,z,1.36*w,.58,1.36*w)
  f.box(stone,x,h*.5,z,w,h,w)
  f.box(dark,x,h-.4,z,1.15*w,.26,1.15*w)
  f.box(stone,x,h-.15,z,1.58*w,.3,1.58*w)
}
function buildBath() {
  // Exterior only. The interior floor and stair below the campus datum are omitted.
  const f=new Forms()
  f.box(stonePool,0,.18,0,73,.36,73,4)
  f.box(pavers,0,.003,42,70,.048,12,4)
  for(let j=0;j<3;j++) f.box(stone,0,.06*(j+1),37.35-.34*j,29,.12*(j+1),.36,3.2)
  for(const s of [-1,1]){
    for(let i=-6;i<=6;i++) {
      squarePillar(f,i*5.85,s*35.1,5.5,.81)
      if(abs(i)<6)squarePillar(f,35.1*s,i*5.85,5.5,.81)
    }
    f.box(stone,0,5.64,35.1*s,71.4,.28,1.14)
    f.box(stone,s*35.1,5.64,0,1.14,.28,71.4)
    f.box(deep,0,2.53,s*30.7,61.8,5.06,.64,3.6)
    f.box(deep,s*30.7,2.53,0,.64,5.06,61.8,3.6)
    f.box(black,0,5.1,s*30,61.8,1.65,.96)
    f.box(black,s*30,5.1,0,.96,1.65,60)
    f.box(rust,0,6.55,s*20.94,75,.34,33.4,5.4).rotation.x=s*.072
    f.box(rust,s*30.3,6.52,0,14.4,.38,9.9,5.4)
    for(let i=-36;i<=36;i+=2)f.box(dark,i,5.38,s*35.84,.16,.16,3.18)
    f.box(tileRed,0,5.32,s*37.5,75,.35,.25,4)
    f.box(tileRed,s*37.5,5.32,0,.25,.35,75,4)
  }
  // Cover the narrow strip between the two roof slopes and the barrel ends.
  for (const s of [-1,1]) f.box(rust,s*22.4,6.53,0,2.2,.43,10.3,4)
  // Long axis of vault is north–south. Orient the vault's local Z along local X.
  const barrel = new Forms()
  vault(barrel, 6.5, 6.58, 43.2, bronze, 32)
  for(const s of [-1,1]){
    barrel.box(brick,s*6.6,4.64,0,1,4.28,44.4)
    for(let i=0;i<28;i++){
      const a=(i+.5)*PI/28
      barrel.box(brick,6.48*cos(a),6.5+6.48*sin(a),s*21.6,.77,.87,.68)
        .rotation.z=a-PI/2
    }
  }
  // A suggestion of the bronze sun under the raised vault, partly occluded by eaves.
  barrel.rod(bronze,[0,10.3,0],[0,13,0],.145)
  barrel.post(bronze,0,7.68,0,2.53,.26,2.53,40).rotation.x=PI/2
  for(let i=0;i<32;i++){
    const a=i*2*PI/32
    barrel.rod(bronze,[2.46*cos(a),7.68+2.46*sin(a),0],[3.04*cos(a),7.68+3.04*sin(a),0],.16,.014,4)
  }
  const g=f.finish(), bg=barrel.finish()
  bg.rotation.y=PI/2;bg.position.z=5
  g.add(bg)
  return bath.place(g)
}

function buildSpanda() {
  const f=new Forms()
  const plaster=surface('granite',0xe5a55e)
  plaster.color.multiplyScalar(2.15)
  const frames=surface('bark',0x8e5f43), panes=surface('',0x526464,.27,.22)
  f.box(plaster,0,.58,0,66,1.16,56,6)
  f.box(dark,0,.12,0,66.2,.24,56.2,5)
  f.box(white,0,1.25,0,66.2,.18,56.2,6)
  f.box(deep,0,4.65,0,58,6.7,47,6)
  // The entrance faces the lawn. Keep glazing opaque in this exterior study.
  f.box(panes,0,3.61,23.57,57.8,4.41,.12)
  for (let j=-16;j<=16;j++){
    const x=j*1.76
    f.box(frames,x,3.6,23.71,j%3?.094:.18,4.65,.16)
    if(j%3===0)f.box(frames,x,6.72,23.64,.18,1.88,.2)
  }
  for (const y of [1.57,2.54,4.99,5.81])f.box(frames,0,y,23.72,58,.158,.21,3)
  f.box(white,0,6.45,23.55,58,.98,.08)
  for(const s of [-1,1]){
    f.box(dark,0,7.92,s*27,66,.42,1.64,4)
    f.box(dark,0,8.04,s*29.23,69,.19,.18)
    f.box(dark,34.38*s,8.04,0,.18,.19,58.46)
    // Rib lines follow the fall of the four shallow roof planes.
    for(let i=-24;i<=24;i++){
      const x=i*1.35,k=Math.min(1,(34.5-abs(x))/23.5)
      f.rod(metal,[x,8.055,s*29.3],[x,8.055+3.65*k,s*(29.3-24.9*k)],.069,.069,4)
      if(abs(x)<28){
        const t=Math.min(1,(29.3-abs(x))/24.9)
        f.rod(metal,[s*34.5,8.055,x],[s*(34.5-23.5*t),8.055+3.65*t,x],.069,.069,4)
      }
    }
    for(const q of [-1,1])f.rod(metal,[34.5*s,8.10,29.3*q],[11*s,11.74,4.4*q],.17,.17,6)
    f.box(dark,s*32,7.92,0,1.64,.42,54,4)
    for(let i=-6;i<=6;i++){
      squarePillar(f,i*5.32,s*27,7.78,.91)
      if(abs(i)<6)squarePillar(f,s*32,i*4.5,7.78,.91)
    }
  }
  const hip=tile(new T.CylinderGeometry(1,1,3.65,4,1,false,PI/4),14,4)
  const attr=hip.getAttribute('position')
  for(let i=0;i<attr.count;i++){
    const base=attr.getY(i)<0
    attr.setX(i,attr.getX(i)*Math.SQRT2*(base?34.5:11))
    attr.setZ(i,attr.getZ(i)*Math.SQRT2*(base?29.3:4.4))
  }
  const planes=hip.toNonIndexed()
  planes.computeVertexNormals()
  f.add(planes,metal,0,9.86,0)
  f.box(deep,0,12.04,0,22,.84,8.4,4)
  f.box(metal,0,12.54,0,24,.29,9.3,4)
  for(let i=-8;i<=8;i++)for(const sign of [-1,1])f.box(stone,i*1.32,12.05,4.22*sign,.10,.8,.18)
  for(let i=0;i<6;i++)f.box(stone,0,.1*(i+1),30.4-.42*i,16,.2*(i+1),.44,3)
  return spanda.place(f.finish())
}

// Undated planting and paving form a separate present-day layer. The apron
// joins the interpreted end of the public path to the modeled steps.
function spandaGarden(){
  const f=new Forms(), rand=random(3415)
  const lawn=surface('meadow',0x96a789)
  const grass=tile(new T.PlaneGeometry(67,33.6,32,18),6.3,3.5).rotateX(-PI/2)
  const coords=grass.getAttribute('position')
  const tint=new Float32Array(coords.count*3)
  lawn.vertexColors=true
  for(let i=0;i<coords.count;i++){
    const x=coords.getX(i),z=coords.getZ(i)
    const edgeShade=.42*Math.exp(-(((33.5-abs(x))/5)**2))
    const borderShade=.65*Math.exp(-(((z+16)/2.7)**2))
    const v=(.79+.053*sin(x*.54+z*.41)+.065*cos(x*.29-z*.44))*(1-edgeShade)*(1-borderShade)
    tint.set([v*1.14,v,v*.97],3*i)
  }
  grass.setAttribute('color',new T.BufferAttribute(tint,3))
  f.add(grass,lawn,0,.007,44.8)
  f.box(pavers,.18,-.01,46.05,4.24,.066,31.4,3.8)
  f.box(pavers,0,-.012,31.5,18,.058,2.4,3.8)
  for(const s of [-1,1]){
    f.box(stone,s*2.17+.18,.007,46.72,.13,.056,30.03,2.6)
    f.box(stone,s*33.53,.038,44.6,.23,.152,33.3)
    f.box(stone,17.9*s,.036,61.25,30.91,.15,.24)
  }
  // Soft garden edges and canopy context. Shared crossed cards limit the cost
  // of vegetation beyond the hall. No placement is a mapped tree position.
  const leaves=new T.MeshLambertMaterial({map:texture('leaves'),alphaTest:.39,side:T.DoubleSide})
  const canopy=new T.InstancedMesh(new T.PlaneGeometry(1,1),leaves,2000)
  const contact=shade(0,0,1,1,.6)
  const feet=new T.InstancedMesh(contact.geometry.rotateX(-PI/2),contact.material,36)
  let trees=0
  const matrix=new T.Matrix4(),rot=new T.Quaternion(),sc=new T.Vector3(),pos=new T.Vector3()
  const green=new T.Color(),angle=new T.Euler()
  let index=0
  function card(x:number,y:number,z:number,w:number,h:number,shade:number) {
    rot.setFromEuler(angle.set(rand()*.64-.32,rand()*PI,rand()*.59-.29,'YXZ'))
    matrix.compose(pos.set(x,y,z),rot,sc.set(w,h,1))
    canopy.setMatrixAt(index,matrix)
    canopy.setColorAt(index++,green.setHex(0x9aac78).multiplyScalar(shade))
  }
  for (const s of [-1,1]){
    for(let i=0;i<18;i++){
      const z=-34+5.3*i+(rand()-.5)*5, x=s*(37+rand()*7.2)
      if(s<0 && z>45)continue // leave the Bhiksha path clear
      const h=7+rand()*10, y=h*.59
      f.post(deep,x,y*.5,z,.32,y,.18,5)
      feet.setMatrixAt(trees++,matrix.makeScale(h*.94,1,h*.91).setPosition(x,.018,z))
      for(let j=0;j<15;j++){
        const a=j*2.4, t=j/14, r=(1-t)*.3*h
        card(x+sin(a)*r,y+h*t*.28,z+cos(a)*r,h*(.34+.31*rand()),h*.56,.52+t*.58)
      }
    }
    for(let i=0;i<95;i++) {
      const x=s*(8.78+rand()*24),z=28.76+rand()*1.92
      const w=1.15+rand()*1.3
      card(x,w*.32,z,w,w*.8,.54+rand()*.61)
      card(x,w*.28,z,w,w*.7,.4+rand()*.77)
      card(x,1,59.9+rand(),w,w,.58+rand()*.49)
    }
  }
  feet.count=trees
  canopy.count=index
  canopy.receiveShadow=true
  const group=f.finish()
  const foliage=new T.LOD().addLevel(canopy,0).addLevel(new T.Group(),200)
  group.add(foliage,feet)
  spanda.place(group)
  group.name='' // click-through ground, independent of the dated hall volume
  return group
}

function buildAlayam(){
  const f=new Forms()
  f.box(sienna,0,.28,0,86,.56,86,6)
  f.box(deep,0,4.75,-4,81,8.72,73,6)
  f.box(black,0,11.54,-4,31,5.22,72,6)
  f.box(black,0,10,-4,63,3.3,72,6)
  const h=(x:number)=>10.3+4.4*(1-(x/45)**2)
  for(let i=-7;i<=7;i++){
    const x=i*5.76
    squarePillar(f,x,41,h(x),1.02)
    f.box(dark,x,h(x)-.95,41.6,1.68,.55,1.9)
    f.box(pale,x,h(x)-1.65,41.59,1.25,.91,.92)
  }
  for(let i=-7;i<7;i++) {
    const a=i*6.3,b=(i+1)*6.3,x=(a+b)/2
    const ha=h(a),hb=h(b),t=Math.atan2(hb-ha,b-a)
    f.box(pale,x,(ha+hb)/2,0,Math.hypot(ha-hb,b-a)+.09,.53,88,6).rotation.z=t
    f.box(rust,x,(ha+hb)/2-.4,43.82,6.54,.69,.46,4).rotation.z=t
    f.box(rust,a,ha+.28,0,.18,.27,88,5)
    f.box(dark,x,(ha+hb)/2-.4,0,6.45,.45,87,6).rotation.z=t
    for(const s of [-1,1])f.box(white,s*42,4.65,x,1.34,9.24,6.37,6)
  }
  return alayam.place(f.finish())
}

function buildChandra(){
  // Above-grade entrance only. The stair opening is a deep recess in the facade.
  const f=new Forms()
  f.box(pavers,0,.005,3,23,.095,29,3)
  f.box(stonePool,0,.36,-4,20,.72,16)
  f.box(rust,0,1.62,-4,16,2.52,13.8)
  for(let i=0;i<5;i++){
    const w=16-1.24*i
    f.box(brick,0,3.06+.315*i,-4,w,.328,13.8)
    f.box(stonePool,0,2.935+.315*i,-4,w+.18,.107,13.94)
    for(let j=0;j<2;j++)f.box(stone,(j?1:-1)*(w/2-.23),3.08+.315*i,2.94,.24,.19,.18)
  }
  f.box(deep,0,1.66,3.03,7.24,3.28,.24)
  f.box(black,0,1.57,3.18,6.7,3.02,.11)
  for(const s of [-1,1]) {
    f.box(brick,s*3.72,1.68,3.26,.62,3.36,1.21)
    for(let k=0;k<3;k++)squarePillar(f,s*5.27,4.68+k*4.3,3.97,.53)
    f.box(dark,s*5.27,4.08,8.46,.37,.39,11.1)
    // Two low stone turtles flank the entry.
    const x=s*5.2
    f.ball(stonePool,x,.44,14.86,.76,.35,.99)
    f.ball(dark,x,.37,15.84,.23,.19,.34)
    for(const i of [-1,1])for(const j of [-1,1]){
      f.ball(stonePool,x+i*.59,.19,14.86+j*.58,.23,.18,.3)
    }
  }
  for(let i=0;i<18;i++) {
    f.box(deep,(i-8.5)*.66,4.28,8.57,.085,.15,11.5)
    f.box(dark,0,4.16,3.22+i*.65,11.6,.14,.085)
  }
  for(let i=0;i<24;i++){
    const a=(i+.5)*PI/24
    f.box(i%2?brick:rust,3.68*cos(a),2.44+1.72*sin(a),3.64,.5,.49,.46).rotation.z=a-PI/2
  }
  return chandra.place(f.finish())
}

function buildSadhana(){
  const f=new Forms()
  f.box(stonePool,0,.23,0,64,.46,16,3)
  f.box(white,0,3.62,-1.8,63.9,6.49,12.42,4)
  f.box(stone,0,3.5,0,64,.25,16.2)
  f.box(white,0,5.31,5.42,63.9,3.39,4.19,4)
  f.box(dark,0,7.12,0,64.3,.27,16.38,4)
  for(let i=0;i<20;i++){
    const x=-30.23+3.18*i
    squarePillar(f,x,7.53,3.43,.44)
    f.box(deep,x,5.37,7.54,1.74,1.93,.15)
    f.box(stone,x,5.37,7.68,.1,1.93,.12)
    f.box(dark,x,1.74,4.48,1.54,2.51,.14)
  }
  for(let k=0;k<10;k++){
    const x=-28.8+k*6.4
    for(let i=0;i<16;i++){
      const a=(i+.5)*PI/16
      f.box(i%4===0?stone:white,x+3.18*cos(a),7.23+1.84*sin(a),0,.64,.16,15.98,4)
        .rotation.z=Math.atan2(-1.84*cos(a),3.18*sin(a))
    }
    f.ball(deep,x,7.2,0,3.16,1.79,7.94,16)
  }
  return sadhana.place(f.finish())
}

function buildBhiksha(){
  const f=new Forms()
  f.box(stone,0,.36,0,62,.72,52,5)
  f.box(white,0,3.94,0,61.84,6.97,51.9,5)
  f.box(pale,0,7.59,0,62.8,.6,52.9,4)
  f.box(deep,0,2.45,26.03,14.5,3.71,.18)
  f.box(stone,0,.38,33,18,.76,14,4)
  f.box(white,0,5.61,33,18.86,.47,14.53,4)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)squarePillar(f,s*8.15,27.28+i*3.95,5.39,.57)
    for(let i=0;i<11;i++) {
      f.box(dark,s*30.96,3.84,i*4.48-22.4,.26,3.75,2.65)
      f.box(stone,s*31.12,3.84,i*4.48-22.4,.14,.1,2.67)
    }
  }
  for(let i=0;i<4;i++)f.box(stone,0,.095*(i+1),41.48-i*.41,14,.19*(i+1),.42,4)
  return bhiksha.place(f.finish())
}

export function campus():T.Group {
  const context=new T.Group()
  context.add(buildPond(),buildGate(),buildBath(),buildSpanda(),spandaGarden(),buildAlayam(),buildChandra(),buildSadhana(),buildBhiksha())
  return context
}
