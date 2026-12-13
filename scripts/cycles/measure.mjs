// Measure the actual inner aperture in the exported app geometry.
// This checks projection at the two documented views. No photo pixels are read.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {PerspectiveCamera,Vector3} from 'three'

const source=JSON.parse(readFileSync(process.argv[2]??'.cache/cycles/sanctuary.json','utf8'))
const digest=createHash('sha256').update(JSON.stringify(source.meshes)).digest('hex')
if(source.meshDigest && digest!==source.meshDigest)throw Error('Mismatched export digest')
const portal={eye:[-.09458,1.52,16.10996],aim:[.0573,.61,0],h:756,w:1344,fov:38.1631,x:672,y:378}
const fit=JSON.parse(readFileSync('data/gallery-fit.json','utf8'))
const aligned={eye:fit.eye,aim:fit.aim,h:600,w:1000,fov:fit.vfov,x:475,y:323}
const axial={eye:[0,1.85,31.6],aim:[1.37,1.71,0],h:600,w:1000,fov:53,x:474,y:313}
function aperture({eye,aim,h,w,fov,x,y}){
 const camera=new PerspectiveCamera(fov,w/h,.01,1000)
 camera.position.set(...eye)
 camera.lookAt(...aim)
 camera.updateMatrixWorld()
 function screen(a,i){
  const p=new Vector3(a[i],a[i+1],a[i+2]).project(camera)
  return [(1+p.x)*w*.5,(1-p.y)*h*.5]
 }
 let left=-Infinity,right=Infinity,top=-Infinity
 // Intersect triangle edges with two screen-space scan lines. Select
 // the jamb nearest the axis on either side and the underside of the arch.
 function edge([u,v],[s,t]){
  if((v<=y)!==(t<=y)){
   const q=u+(s-u)*(y-v)/(t-v)
   if(q<x)left=Math.max(left,q)
   if(q>x)right=Math.min(right,q)
  }
  if((u<=x)!==(s<=x)){
   const q=v+(t-v)*(x-u)/(s-u)
   if(q<y)top=Math.max(top,q)
  }
 }
 for(const mesh of source.meshes){
  const buf=Buffer.from(mesh.positions,'base64')
  const a=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
  for(let i=0;i<a.length;i+=9){
   // Keep the two side reveals, their backing and the threshold intrados.
   // Exclude the distant altar, floor, jamb caps and near gallery.
   const z=(a[i+2]+a[i+5]+a[i+8])/3
   if(z<9.4 || z>13.8 || Math.min(a[i+1],a[i+4],a[i+7])>3.6 ||
      Math.max(a[i+1],a[i+4],a[i+7])<.4) continue
   const p=screen(a,i),q=screen(a,i+3),r=screen(a,i+6)
   edge(p,q);edge(q,r);edge(r,p)
  }
 }
 if(![top,left,right].every(Number.isFinite))throw Error('No measurable aperture at this view')
 return {w,h,left,right,width:right-left,row:y,top,column:x}
}
console.log(JSON.stringify({digest,portal:aperture(portal),axial:aperture(axial),aligned:aperture(aligned)},null,2))
