/**
 * The dark profile shows four posts, two in each row. Register them before
 * inferring which cables cross the square. The rear connection is uncertain.
 */
import * as T from 'three'
import { Forms, surface, PI } from './forms'
import { dress } from './masonry'
import { section as railing } from '../data/barrier-fit.json'

const slab=surface('granite',0xb99470)
const link=surface('',0x784b2d,.47,.63)
const cup=surface('',0x886243,.41,.8)
for (const [m,role] of [[slab,'post'],[link,'cord'],[cup,'vessel']] as const) {
  m.userData.finish=role
  m.name='perimeter.'+role
}
function suspend(f:Forms,x:number,z:number,axis:number,halfSpan:number,drop:number) {
  // For endpoints of equal height solve a(cosh(l/a)-1) = drop.
  let lo=.088,hi=4
  for(let i=0;i<24;i++){
    const a=.5*(lo+hi)
    if(a*(Math.cosh(halfSpan/a)-1)>drop)lo=a
    else hi=a
  }
  const heading=Math.cos(axis),toward=Math.sin(axis)
  const point=(s:number)=>[x+heading*s,.993-drop+hi*(Math.cosh(s/hi)-1),z-toward*s]
  f.rope(link,Array.from({length:19},(_,i)=>point(halfSpan*(i/9-1))),.0058)
  const span=2*hi*Math.sinh(halfSpan/hi)
  const count=Math.round(span/.057)
  for(let k=0;k<count;k++) {
    const s=hi*Math.asinh(((k+.5)/count-.5)*span/hi)
    const [px,h,pz]=point(s)
    const mesh=f.add(new T.TorusGeometry(.0127,.00365,4,9),link,px,h,pz)
    mesh.scale.x=2.34
    mesh.rotation.set(k%2?1.186:-.347,axis,Math.atan(Math.sinh(s/hi)),'YZX')
  }
}

export function barrier(f:Forms) {
  const {halfSpan:w, square:width,near,far,postTop,vesselCenter:z,vesselLip,vesselRadius:r}=railing
  const y=.322, l=vesselLip-y
  f.lathe(cup,0,y,z,[
    [0,0],[.159,0],[.172,.013],[.186,.03],[.206,l*.204],
    [r*.672,l*.328],[r*.822,l*.524],[r*.957,l*.78],[r,l*.949],[r-.004,l],
    [r-.018,l],[r-.04,l*.798],[r*.681,l*.431],[r*.52,l*.286],[0,l*.183]
  ],62)
  for(const s of [-1,1]) {
    for(const d of [near,far]){
      dress(f,slab,w*s,(postTop+y)*.5,d,width,postTop-y,width,.009,.469,.135)
      for(const h of [.524,.771,.993,1.137]) {
        f.ball(link,w*s,h,d+width*.5,.02,.02,.012,10)
        if(h===.993)f.ball(link,w*s-s*width*.5,h,d,.018,.016,.019,8)
      }
    }
  }
  for(const drop of [.212,.447,.594]) {
    for(const d of [near,far])suspend(f,0,d+(d===near?1:-1)*width*.51,0,w,drop)
    for(const s of [-1,1])suspend(f,w*s,(far+near)*.5,PI/2,(near-far-width)*.5,drop*.92)
  }
}
