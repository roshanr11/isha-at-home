import * as T from 'three'
import {Forms,random,PI,texture,surface,shade,V} from './forms'
const bark=surface('bark')
const broad=new T.MeshLambertMaterial({map:texture('leaves'),alphaTest:.42,side:T.DoubleSide})
const frond=new T.MeshLambertMaterial({map:texture('palm'),alphaTest:.42,side:T.DoubleSide})
const leafGeom=new T.PlaneGeometry(1,1)
const palmGeom=new T.PlaneGeometry(1,1,2,8)
const pv=palmGeom.attributes.position
for(let i=0;i<pv.count;i++)pv.setZ(i,.25-(pv.getY(i)+.14)**2-.23*Math.abs(pv.getX(i)))
class Cards{
 items:T.Matrix4[]=[]
 colors:T.Color[]=[]
 put(x:number,y:number,z:number,ax:number,ay:number,az:number,w:number,h:number,color:T.Color){
  this.items.push(new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(ax,ay,az,'YXZ')),new V(w,h,1)))
  this.colors.push(color)
 }
 build(palm=false){
  const m=new T.InstancedMesh(palm?palmGeom:leafGeom,palm?frond:broad,this.items.length)
  this.items.forEach((mat,i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,this.colors[i])});m.receiveShadow=m.castShadow=true;return m
 }
}
export function grove(seed:number,plants:number[][],bushes:number[][]=[]){
 const f=new Forms(),r=random(seed),cards=new Cards(),palms=new Cards(),g=new T.Group()
 for(const [x,z,h,palm] of plants){
  const width=h*(palm?.016:.034)
  let a=[x,-.01,z]
  g.add(shade(x,z,width*14,width*14,.63))
  const dx=(r()-.5)*h*.12,dz=(r()-.5)*h*.12
  const crown=h*(palm?1:.5)
  for(let i=1;i<=6;i++){
   const t=i/6
   const b=[x+t*dx+.16*Math.sin(t*PI),t*crown,z+dz*t]
   f.rod(bark,a,b,width*(i===1?1.6:1.1-i*.047),width*(1.05-i*.047),10)
   if(palm)for(let j=1;j<=5;j++){
    const s=j/5,y=a[1]+s*(b[1]-a[1])
    f.post(bark,a[0]+(b[0]-a[0])*s,y,a[2]+(b[2]-a[2])*s,width*(1.08-i*.047),.07)
   }
   a=b
  }
  if(palm){
   for(let j=0;j<29;j++){
    const k=j*2.4,angle=2.55-j*.079,l=h*(.32+r()*.15),w=Math.sin(angle)*l*.5
    palms.put(a[0]+Math.sin(k)*w,a[1]+Math.cos(angle)*l*.5,a[2]+Math.cos(k)*w,angle,k,r()*.45-.225,l*.36,l,new T.Color(0x8d9e52).multiplyScalar(.7+j*.048))
   }
  }else{
   for(let j=0;j<11;j++){
    const k=j*2.4,s=.36-j*.028,b=[a[0]+Math.sin(k)*s*h,a[1]+(.07+r()*.18+j*.018)*h,a[2]+Math.cos(k)*s*h]
    const joint=[a[0]+Math.sin(k)*s*h*.64,b[1]-.12*h,a[2]+Math.cos(k)*s*h*.64]
    f.rod(bark,[a[0],a[1]-r()*h*.23,a[2]],joint,width*.51,width*.22)
    f.rod(bark,joint,b,width*.24,width*.075)
    for(let m=0;m<5;m++){
     const u=[b[0]+(r()-.5)*h*.26,b[1]+r()*h*.108,b[2]+(r()-.5)*h*.26]
     f.rod(bark,b,u,width*.1,.009,5)
     for(let q=0;q<4;q++){
      const w=(r()*.12+.17)*h
      cards.put(u[0]+(r()-.5)*w*.52,u[1]+(r()-.5)*w*.66,u[2]+(r()-.5)*w*.53,r()*PI,r()*PI*2,r()*PI,w,w,new T.Color(0xabc07c).multiplyScalar(.42+j*.055+.5*r()))
     }
    }
   }
  }
 }
 for(const [x,z,h] of bushes)for(let i=0;i<19;i++){
  const k=i*2.4,len=h*(.62+r()*.5),a=.3+r()*1.15,w=Math.sin(a)*len*.46
  palms.put(x+Math.sin(k)*w,.03+Math.cos(a)*len*.5,z+Math.cos(k)*w,a,k,r()-.5,len*.6,len,new T.Color(0x849a5e).multiplyScalar(.6+r()))
 }
 g.add(f.finish(),cards.build(),palms.build(true));return g
}
export function gardens(){
 const plants:number[][]=[],beds:number[][]=[],r=random(51)
 for(const s of [-1,1]){
  plants.push([s*14,8,12,1],[s*16,17,15,1],[s*12,24,13,1],[s*13,29,10],[s*11,35,14],[s*12,43,12],[s*9,49,15,1],[s*9,53,11])
  for(let i=0;i<58;i++)beds.push([s*(8.58+r()*.83),27+r()*20,.49+r()*1.3])
 }
 return grove(82,plants,beds)
}
export function woodland(){
 const r=random(361),f=new Forms(),leaves=new Cards(),positions:T.Matrix4[]=[],colors:T.Color[]=[]
 for(let i=0;i<4100;i++){
  const x=r()*1810-780,z=r()*1760-840
  if(x>-72&&x<344&&z>-430&&z<191||x>240&&x<736&&z>130&&z<1130) continue
  const h=5+r()*12
  f.post(bark,x,h*.29,z,h*.041,h*.58,h*.018,5)
  const col=new T.Color(0x405022).multiplyScalar(.55+1.4*r())
  positions.push(new T.Matrix4().makeScale(h*.46,h*.39,h*.44).setPosition(x,h*.64,z))
  colors.push(col)
  if(x*x+z*z<450**2)for(let j=0;j<4;j++)leaves.put(x,h*.66,z,r()*PI,r()*6,r()*PI,h*1.28,h*1.28,col.clone().multiplyScalar(3))
 }
 const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),positions.length)
 positions.forEach((p,i)=>{m.setMatrixAt(i,p);m.setColorAt(i,colors[i])})
 const group=f.finish();group.add(m,leaves.build());return group
}
