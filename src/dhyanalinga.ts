import * as T from 'three'
import {Forms,PI,stone,dark,black,bronze,gold,brick,surface,pavers,shade,tile,random} from './forms'
const clay=surface('plaster',0xffdfbd),tiles=surface('brick',0xaa7960),ashlar=surface('basalt'),ebony=surface('',0x170f0b),cream=surface('granite')
cream.color.multiplyScalar(1.9)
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
 const profile=Array.from({length:53},(_,i)=>{const a=i/52*PI/2;return new T.Vector2(11.62*Math.cos(a),1.84+8.21*Math.sin(a))})
 f.add(tile(new T.LatheGeometry(profile,136),6,1),clay)
 f.post(ashlar,0,.93,0,11.59,1.86,11.59,128)
 for(const [h,r,d] of [[.19,11.84,.38],[1.66,11.72,.13],[1.80,11.84,.16],[1.94,11.74,.12],[2.06,11.67,.15]])f.post(h<1.9?dark:clay,0,h,0,r,d,r,120)
 for(let i=0;i<28;i++){
  const a=(i+.5)*PI/14
  const tri=new T.BufferGeometry().setFromPoints([new T.Vector3(-.58,.6,0),new T.Vector3(.58,.6,0),new T.Vector3(0,1.52,0)])
  tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));tri.computeVertexNormals()
  f.add(tri,ebony,Math.sin(a)*11.596,0,Math.cos(a)*11.596).rotation.y=a
 }
 f.lathe(bronze,0,10,0,[[0,0],[.71,0],[.66,.12],[.41,.15],[.35,.22],[.27,.22],[.27,.58],[.21,.69],[0,.74]])
 f.ball(gold,0,10.63,0,.245,.18,.245)
 return f.finish()
}
export function sanctuary(){
 const f=new Forms(),r=random(2)
 const pathEnd=48
 f.box(pavers,0,-.051,pathEnd/2+5,20,.14,pathEnd-10,3.2)
 f.box(ashlar,0,.23,18.4,15,.46,16.8,2.95)
 for(let i=0;i<3;i++)f.box(stone,0,.08*(i+1),27.57-.33*i,10,.16*(i+1),.42)
 f.box(pavers,0,.45,18.5,11,.072,16.76,3.15)
 f.box(black,0,1.77,11.667,3.1,2.62,.24)
 for(const side of [-1,1]){
  f.box(ashlar,side*4.53,1.8,11.12,5.94,3.6,1.6,2.55)
  for(let i=0;i<3;i++)f.box(i===1?stone:dark,side*(1.5+i*.19),1.81,12.02,.195,2.69,.57-i*.08)
  // Tiled cloisters and coursed walls flank the central walk.
  f.box(brick,side*7.5,1.97,18.66,.56,3.12,16.6)
  f.box(ashlar,side*7.18,.86,18.7,.23,.78,16.5)
  for(let j=0;j<6;j++){
   const z=12.52+j*2.76
   column(f,side*3.94,.48,z,2.57,.4)
   f.box(stone,side*6.96,1.98,z,.52,2.94,.48)
   if(j<5){
    f.box(dark,side*7.0,2.04,z+1.38,.55,1.72,1.78)
    f.box(stone,side*6.92,2.06,z+1.38,.55,1.44,1.58)
    diya(f,side*3.67,.49,z,.89)
   }
  }
  f.box(dark,side*3.96,3.22,19.32,.64,.35,15.79)
  f.box(tiles,side*5.56,3.81,19.3,4.82,.23,15.99).rotation.z=.226*side
  f.box(dark,side*3.22,3.25,19.3,.19,.2,16.06)
  for(let i=0;i<33;i++)f.box(dark,side*3.69,3.19,11.55+i*.48,1.04,.13,.13).rotation.z=side*.226
  for(let i=0;i<3;i++){
   f.box(dark,side*(3.28+.21*i),.494,19,.11,.018,15.76)
   f.box(stone,side*(5.2+.42*i),.26,27.36,.53,.52,1.31)
  }
  // stone gateway
  column(f,side*3.36,.486,25.72,3.62,.68)
  for(const z of [25,26.38])diya(f,side*2.65,.5,z,1.27)
  f.box(ashlar,side*9.88,1.06,36,.65,2.12,23.8,2.75)
  f.box(stone,side*9.88,2.2,36,.8,.16,23.8)
  f.box(dark,side*9.88,.28,36,.96,.55,23.8)
 }
 for(const [y,w,h,d] of [[4.22,8.35,.24,.93],[4.5,8.61,.32,1.0],[4.71,8.84,.1,1.22],[4.86,9.18,.2,1.44]])f.box(y===4.5?stone:dark,0,y,25.72,w,h,d)
 for(let j=-13;j<=13;j++)f.box(stone,j*.302,4.67,26.24,.17,.14,.17)
 f.box(dark,0,3.13,12,4.27,.25,.71)
 f.box(stone,0,3.34,12,4.65,.19,.83)
 for(let j=-3;j<=3;j++){
  f.rope(bronze,[[0,3.4,12.26],[.17*j,3.79,12.18],[.26*j,4.27-.04*j*j,12.2],[.27*j,4.32-.04*j*j,12.43]],.067)
  f.ball(bronze,.27*j,4.29-.04*j*j,12.4,.147,.22,.106).rotation.z=-j*.21
 }
 // capital and central suspended bronze bell
 f.rod(bronze,[0,4.13,25.74],[0,3.72,25.74],.016)
 f.lathe(bronze,0,3.36,25.74,[[0,0],[.203,0],[.2,.053],[.16,.08],[.106,.303],[.08,.34],[0,.37]],28)
 f.ball(gold,0,3.335,25.74,.042)
 for(let i=0;i<160;i++){
  const side=r()<.5?-1:1,x=side*(2.5+r()*6.74),z=28+r()*17
  f.ball(i%2===0?bronze:dark,x,.029,z,.018+r()*.04,.003,.015,6).rotation.y=r()*6
 }
 const group=f.finish();group.add(dome(),shade(0,12,18,11,.95,.501),shade(0,26.6,17,4,.66,.508),shade(0,27.64,15,2,.76))
 for(const side of [-1,1])group.add(shade(side*5.2,19,7,21,.81,.51),shade(side*9.32,36,5,29,.82))
 return group
}
export function stambha(){
 const f=new Forms()
 for(let i=0;i<4;i++)f.box(i<3?dark:stone,0,.1+i*.17,0,3.72-i*.52,.17,3.72-i*.52)
 f.post(cream,0,2.9,0,.556,4.47,.49,8)
 for(const y of [.72,.85,4.85,5.04])f.post(stone,0,y,0,.646,.11,.65,8)
 f.post(cream,0,5.21,0,.62,.28,.34,8)
 for(const s of [-1,1])diya(f,s*.86,.68,.74,.9)
 const g=f.finish();g.position.z=36.6;return g
}
