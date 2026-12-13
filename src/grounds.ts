import * as T from 'three'
import routes from '../data/routes.json'
import {Forms,surface,random,pavers,PI,texture} from './forms'
import {grove} from './grove'
export function paths(){
 const f=new Forms(),rand=random(713),g=new T.Group()
 const path=surface('loam',0xffedd4),gravel=surface('granite',0xffefcb)
 for(const {points,width,id} of [...routes,{id:'link',points:[[585.5,700.5],[585.5,658.5]],width:7}]){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[X,Z]=points[i],d=Math.hypot(X-x,Z-z)
   const a=Math.atan2(X-x,Z-z)
   const m=id==='sarpa-adiyogi'||id==='promenade'||id==='link'?path:pavers
   f.box(m,(x+X)/2,-.028+i*.00012,(z+Z)/2,width,.073,d+.42,3.6).rotation.y=a
   for(const s of [-1,1])f.box(gravel,(x+X)/2+s*width/2*Math.cos(a),-.04,(z+Z)/2-s*width/2*Math.sin(a),.13,.125,d,2.5).rotation.y=a
   if(!['sarpa-adiyogi','sarpa-nandi','promenade','link','nandi-devi','nandi-spanda'].includes(id)) continue
   const plants:number[][]=[]
   if(id!=='link'&&z<720)for(let j=8;j<d-5;j+=15){
    for(const side of [-1,1]){
     const offset=side*(width/2+2.6+rand()*1.8)
     const px=x+j*Math.sin(a)+offset*Math.cos(a),pz=z+j*Math.cos(a)-offset*Math.sin(a)
     if(px<20||pz>460&&pz<690&&px>538||pz>122&&pz<166||pz<6&&px<94&&px>70)continue
     plants.push([px,pz,8+rand()*5,rand()<.87?1:0])
    }
   }
   if(plants.length){
    const chunk=grove(i+4,plants)
    chunk.userData.center=[(x+X)/2,(z+Z)/2];g.add(chunk)
   }
  }
 }
 g.add(f.finish());return g
}
export function field(){
 const f=new Forms(),rand=random(42)
 // Small foreground grasses from crossed procedural leaves. The arrangement is illustrative.
 const grass=new T.MeshLambertMaterial({map:texture('leaves'),color:0xb39756,alphaTest:.5,side:T.DoubleSide})
 const cards=new T.InstancedMesh(new T.PlaneGeometry(.75,.5),grass,2400)
 for(let i=0;i<2400;i++){
  const theta=rand()*PI*2,r=rand()*57
  const p=new T.Matrix4().makeRotationY(rand()*PI).setPosition(45+r*Math.sin(theta),.04+rand()*.17,-28+r*Math.cos(theta))
  cards.setMatrixAt(i,p)
 }
 f.box(surface('loam'),42,-.073,-28,128,.13,99,6)
 const field=f.finish()
 field.add(cards,grove(21,[[17,-44,10],[30,-59,9],[27,3,10],[-4,-12,16],[80,-53,9],[78,4,13],[33,-12,8,1],[7,-60,14,1]]))
 return field
}
