import * as T from 'three'
import {Forms,PI,stone,dark,black,bronze,gold,brick,surface,pavers,shade,tile,random} from './forms'
const clay=surface('plaster',0xfff3d9),tiles=surface('brick',0xe4a989),ashlar=surface('basalt'),ebony=surface('',0x170f0b),cream=surface('granite')
cream.color.multiplyScalar(1.3)
const lampFire=new T.MeshBasicMaterial({color:0xffda76})
function diya(f:Forms,x:number,y:number,z:number,h:number){
 f.lathe(bronze,x,y,z,[[0,0],[.2,0],[.21,.05],[.15,.09],[.13,.15],[.065,.17],[.042,h-.27],[.104,h-.24],[.057,h-.18],[.20,h-.1],[.235,h],[.21,h],[.07,h-.063],[0,h-.06]],16)
 f.post(gold,x,y+h+.03,z,.051,.25,0,12)
 for(let i=0;i<6;i++)f.ball(lampFire,x+.212*Math.cos(i*PI/3),y+h+.034,z+.212*Math.sin(i*PI/3),.016,.045,.016,7)
}
function column(f:Forms,x:number,y:number,z:number,h:number,w:number){
 f.box(dark,x,y+.095,z,w*1.68,.19,w*1.68)
 f.box(stone,x,y+.23,z,w*1.42,.10,w*1.42)
 f.box(stone,x,y+.42,z,w*1.18,.32,w*1.18)
 f.box(dark,x,y+.63,z,w*1.23,.11,w*1.23)
 f.post(stone,x,y+h/2+.08,z,w*.604,h-1.13,w*.536,8).rotation.y=PI/8
 f.box(dark,x,y+h-.45,z,w*1.13,.13,w*1.13)
 f.post(stone,x,y+h-.28,z,w*.83,.27,w*1.17,4).rotation.y=PI/4
 f.box(stone,x,y+h-.084,z,w*1.93,.17,w*1.55)
}
function dome(){
 const f=new Forms()
 // Rise over the shoulder, not a spherical cap. Elliptic section pending surveys.
 const profile=Array.from({length:53},(_,i)=>{const a=i/52*PI/2;return new T.Vector2(11.62*Math.cos(a),1.84+7.98*Math.sin(a))})
 const port=.172
 const inner=surface('brick',0xebcfaf);inner.side=T.BackSide
 const outer=surface('plaster',0xffe5cc)
 for(const [mat,scale] of [[outer,1],[inner,.962]] as const){
  const low=profile.slice(0,7),high=profile.slice(6)
  for(const geo of [new T.LatheGeometry(low,132,port,PI*2-2*port),new T.LatheGeometry(high,144)]){
   f.add(tile(geo,mat===inner?33:9,mat===inner?5:1),mat).scale.set(scale,1,scale)
  }
 }
 const ring=(r:number,y:number,h:number,m:T.Material)=>{
  const geom=new T.CylinderGeometry(r,r,h,136,1,true,port,PI*2-2*port)
  f.add(tile(geom,24,h/2),m,0,y,0)
 }
 const lining=ashlar.clone();lining.side=T.BackSide
 ring(11.59,.92,1.84,ashlar);ring(11.12,.92,1.84,lining)
 for(const [h,r,d] of [[.19,11.84,.38],[1.66,11.72,.13],[1.8,11.84,.16],[1.94,11.74,.12],[2.06,11.67,.15]])ring(r,h,d,h<1.9?dark:clay)
 const recess=ebony.clone();recess.side=T.DoubleSide
 for(let i=1;i<27;i++){
  const a=(i+.5)*PI/14
  for(const radius of [11.62,11.02]){
   const tri=new T.BufferGeometry().setFromPoints([new T.Vector3(-.38,2.065,0),new T.Vector3(.38,2.065,0),new T.Vector3(0,2.94,-.049)])
   tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));tri.computeVertexNormals()
   f.add(tri,recess,Math.sin(a)*radius,0,Math.cos(a)*radius).rotation.y=a
  }
  f.box(ashlar,Math.sin(a)*10.94,.84,Math.cos(a)*10.94,.51,1.68,.48).rotation.y=a
 }
 const cap=gold.clone();cap.emissive.set(0xddac35)
  f.post(cap,0,9.91,0,.56,.21);f.lathe(cap,0,10,0,[[0,0],[.64,0],[.58,.17],[.48,.19],[.48,.63],[.34,.92],[0,1.08]])
 f.post(cap,0,11.11,0,.14,.74,.005)
 f.ball(lampFire,0,11.19,.034,.055)
 return lit(f.finish(),1)
}
export function stambha(){
 const f=new Forms()
 for(let i=0;i<4;i++)f.box(i<3?dark:stone,0,.1+i*.17,0,3.72-i*.52,.17,3.72-i*.52)
 f.post(cream,0,2.9,0,.556,4.47,.49,8)
 for(const y of [.72,.85,4.85,5.04])f.post(stone,0,y,0,.646,.11,.65,8)
 f.post(cream,0,5.21,0,.62,.28,.34,8)
 for(const s of [-1,1])diya(f,s*.86,.68,.74,.9)
 const g=f.finish();g.scale.y=.79;g.position.z=36.6;return g
}

// Procedural pools of indirect and lamp light in local metres, evaluated before tone mapping.
// All Forms geometry here has its transforms baked into the vertex positions.
export const illumination={value:1}
function lit(group:T.Group,shell=0){
 group.traverse(obj=>{
  if(!(obj instanceof T.Mesh)||!(obj.material instanceof T.MeshStandardMaterial))return
  const m=obj.material=obj.material.clone()
  m.customProgramCacheKey=()=> 'arcade'+shell
  m.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
   shader.uniforms.lamp=illumination
   shader.vertexShader='varying vec3 local;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n local=position;')
   shader.fragmentShader='varying vec3 local; uniform float lamp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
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
    if(z<11.5 && x<10.5) pool+=1.9;
    
    if(y>3.35)pool*=.52;
    pool+=.26*exp(-.17*abs(z-10.))*step(x,1.63);
    vec3 glow=vec3(1.,.53,.217);
    if(z<12.4 && x>2.9) pool*=.19;
    if(z<12.4 && x<2.9) pool*=.47;
    if(x<3.2 && y<.23) glow=vec3(1.,.42,.20);
    if(x>3.2 && x<8.68 && y<.31) pool*=1.88;
    if(x>8.2 && x<8.63 && y>.55) pool*=2.4;
    if(x>8.65) glow=vec3(.59,.65,.59);
    if(y>3.37 && x>3.)glow=vec3(.9,.46,.27);
    if(x>2.8 && y>.3 && y<3.68 && x<3.46)
      glow*=vec3(.67,.72,.78)*(.93+.55*normal.x*sign(local.x));
    if(x>3.31 && y>3.78)pool=1.4;
    if(${shell}.>.5){
     ao=1.-.43*exp(-abs(y-1.87)*1.5);
     pool=(0.52+1.3*smoothstep(2.,10.,y)+1.23*exp(-.06*(x-6.)*(x-6.)))*(.62+.38*smoothstep(0.,4.,z));
     glow=vec3(1.27,1.12,.63);
    }
    vec3 albedo=diffuseColor.rgb;
    if(y<.29)albedo=mix(albedo,vec3(.32,.23,.175),.72);
    if(y>3.76 && x>3.28 && x<8.62) albedo=mix(albedo,vec3(.36,.24,.16),.58);
    if(x>8.63 && y>.7)albedo=mix(albedo,vec3(.32,.16,.09),.68);
    if(${shell}.>.5 && y>3.)albedo=mix(albedo,vec3(.54,.32,.13),.65);
    if(z<8. && y<4.6)albedo=diffuseColor.rgb;
    if(z<2. && z>-2. && x<1.47 && y>.42) pool*=.36;
    if(z<10.7 && x>3. && y>.39 && ${shell}.<.5)pool=.066;
    if(x>8.25 && x<8.55 && y>.56)albedo*=.41+.85*max(0.,normal.y+.36);
    
    if(y<.27 || ${shell}.>.5) albedo=mix(albedo,vec3(.31,.238,.178),.11);
    if(x>8.25 && x<8.55 && y>.67) ao*=.69+.25*dot(normal,normalize(vec3(.12,.95,.15)));
    outgoingLight=(outgoingLight+lamp*albedo*glow*pool)*ao*contact;
    #include <opaque_fragment>`)
  }
 })
 return group
}
function reliefs(f:Forms,s:number,z:number,seed:number){
 const r=random(seed),c=s*8.49
 f.box(cream,c,1.77,z,.16,1.84,2.51)
 for(const edge of [-1,1]){
  f.box(stone,c-.09*s,1.77+edge*.885,z,.11,.09,2.55)
  f.box(stone,c-.09*s,1.77,z+edge*1.22,.11,1.78,.085)
 }
 // Low relief and chisel marks indicate panel depth. Iconography unresolved.
 for(let i=0;i<38;i++){
  const h=.06+r()*.22
  const o=f.ball(cream,c-s*.084,1.13+r()*1.29,z+r()*1.92-.96,.054,h,h*.44,7)
  o.rotation.x=r()*3
 }
 f.box(cream,c-.3*s,.53,z,.15,.65,.33).rotation.z=-s*.24
}
function threshold(f:Forms){
 // Voussoirs on the shallow segmental arch
 const k=22
 for(let j=0;j<k;j++){
  const a=(j/k-.5)*1.87,b=((j+1)/k-.5)*1.87,t=(a+b)*.5
  for(const [r,h,m] of [[2.76,.3,stone],[2.97,.11,dark],[3.14,.2,stone]] as const){
   const block=f.box(m,r*Math.sin(t),.71+r*Math.cos(t),13.88,(r+.06)*(b-a)-.009,h,.93)
   block.rotation.z=-t
  }
 }
 for(const s of [-1,1]){
  f.box(ashlar,s*2.61,1.46,13.89,.83,2.4,.87)
  f.box(dark,s*2.61,2.51,13.89,.93,.17,1.04)
  for(let j=0;j<7;j++)f.box(stone,s*2.64,.47+j*.28,13.93,.86,.257,.91)
  f.ball(black,s*1.42,3.76,13.81,.82,.46,.55)
  f.box(ashlar,s*2.45,1.61,12.13,.75,2.9,3.1,1.56)
 }
 f.lathe(black,0,3.91,13.85,[[0,0],[.77,0],[.81,.16],[.58,.19],[.55,.54],[.31,.97],[0,.99]])
 for(let j=-3;j<=3;j++){
  const x=.326*j,h=5.07-.044*j*j
  f.rope(black,[[0,3.9,13.85],[x*.42,4.39,13.87],[x*.89,h-.05,14],[x,h,14.28]],.168)
  f.ball(black,x*.955,h,14.27,.271,.365,.24).rotation.z=-j*.205
 }
}
// Reconstruct only the visible axis from the approach and threshold references.
function glimpse(f:Forms){
 const copper=surface('',0xb36c37,.49,.51)
 const cloth=surface('',0xebd197)
 f.post(pavers,0,.165,0,11.15,.314,11.15,88)
 for(let i=0;i<7;i++)f.post(copper,0,.46+.151*i,0,1.42,.119,1.39,60)
 f.lathe(black,0,1.32,0,[[0,0],[.57,0],[.57,2.57],[.54,2.75],[.45,2.92],[.27,3.06],[0,3.12]])
 for(let j=0;j<6;j++)f.post(gold,0,1.57+.408*j,0,.579,.022)
 f.post(cloth,0,2.16,0,.585,.091)
 f.box(cloth,0,1.79,.6,.19,.79,.061)
 for(const s of [-1,1]){
  diya(f,s*1.08,.33,1.75,.85)
  f.box(ashlar,s*2.36,1.72,11.37,1.36,3.02,1.32,1.57)
  f.box(ashlar,s*4.85,1.99,10.48,3.7,3.53,.5)
 }
 f.box(ashlar,0,3.13,11.54,3.7,.43,1.72)
 for(let j=-5;j<=5;j++)f.ball(lampFire,j*.134,1.24,1.54,.038,.08,.038,9)
 f.rope(gold,[[-1.11,.9,1.76],[0,.49,1.8],[1.11,.9,1.76]],.015)
}
export function sanctuary(){
 const f=new Forms()
 const slab=surface('granite'),wood=surface('bark',0x573727),wall=surface('clay')
 slab.color.multiplyScalar(1.36)
 f.box(slab,0,-.055,29.6,18,.15,36,3.6)
 f.box(pavers,0,-.053,61.4,10,.13,28.4,3.2)
 f.box(dark,0,.14,14.34,5.8,.24,1.52)
 f.box(stone,0,.27,14.34,5.8,.073,1.56)
 for(const s of [-1,1]){
  f.box(slab,s*5.83,.142,21.31,6,.235,22.02,3.6)
  f.box(stone,s*2.86,.14,21.31,.11,.235,22.02)
  f.box(wall,s*8.91,1.98,21.32,.46,3.9,22)
  f.box(ashlar,s*8.68,.52,21.32,.21,.54,22,2.71)
  f.box(ebony,s*7.38,1.98,10.41,3.14,3.9,.33)
  for(let i=0;i<4;i++){
   const z=25.84-i*5.55
   f.box(stone,s*3.04,1.72,z,.375,2.94,.421)
   f.box(stone,s*3.04,3.226,z,.645,.35,.65)
   f.box(dark,s*3.04,3.071,z,.555,.061,.57)
   if(i<3)reliefs(f,s,z+.65,17+i*21+s)
  }
  f.box(stone,s*3.04,3.62,21.21,.41,.49,22.5)
  f.box(tiles,s*6.02,3.89,21.2,6.11,.16,22.5,2.82)
  for(let i=0;i<24;i++)f.box(wood,s*6.04,3.72,10.4+.935*i,5.72,.18,.14)
  f.box(wood,s*8.52,3.62,21.2,.24,.32,22.47)
  for(let i=0;i<3;i++)f.box(stone,s*6.06,.047+i*.043,32.91-i*.27,6.26,.086*(i+1),.3)
  f.box(ashlar,s*9.88,1.06,38,.65,2.12,19.8,2.75)
  f.box(stone,s*9.88,2.2,38,.8,.16,19.8)
  f.box(dark,s*9.88,.28,38,.96,.55,19.8)
  column(f,s*7.4,.017,39.15,3.75,.56)
 }
 glimpse(f)
 const gate=new Forms();threshold(gate)
 for(const piece of gate.group.children as T.Mesh[]){
  const crest=piece.position.y>3.7 || piece.geometry instanceof T.TubeGeometry || piece.geometry instanceof T.LatheGeometry
  piece.scale.multiply(new T.Vector3(crest?.64:.762,crest?1.02:.744,1))
  piece.position.x*=crest?.64:.762;piece.position.y=crest?(piece.position.y-3.91)*1.02+2.85:piece.position.y*.744;piece.position.z-=1.01
 }
 f.group.add(...[...gate.group.children])
 const g=lit(f.finish())
 g.add(dome())
 return g
}
export function core(){
 const f=new Forms()
 f.lathe(black,0,0,0,[[0,0],[.57,0],[.57,3.6],[.54,3.8],[.38,4.02],[0,4.14]])
 return f.finish()
}
