import {terrain} from './terrain'
import * as T from 'three'
import {Forms,surface,V,PI} from './forms'
import {illumination,sanctuary,stambha} from './dhyanalinga'
import {gardens,woodland} from './grove'
import {atmosphere} from './sky'
import landmarks from '../data/landmarks.json'
import {toYaw} from './geo'
export const site=(id:string)=>landmarks.find(p=>p.id===id)!
export function at(id:string,x:number,y:number,z:number){
 const l=site(id)
 return new V(x,y,z).applyAxisAngle(new V(0,1,0),toYaw(l.bearing??180)).add(new V(l.x!,0,l.z!))
}
export function place(id:string,...children:T.Object3D[]){
 const l=site(id),group=new T.Group();group.name=id;group.position.set(l.x!,0,l.z!);group.rotation.y=toYaw(l.bearing??180);group.add(...children);return group
}
export function create(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,innerWidth/innerHeight,.092,19000)
 const light=atmosphere(scene)
 const base=new Forms()
 base.box(surface('meadow',0xe2cba9),200,-.13,200,2570,.23,2570,8)
 const temple=place('dhyanalinga',sanctuary(),stambha(),gardens())
 scene.add(temple,base.group,woodland(),terrain())
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight)
 }
 resize()
 function draw(date:string,hour:number,compare=0){
  illumination.value=hour>=18||hour<6?1.0:0.16;light(hour,cam.position)
  function paint(d:string){
   temple.visible=d>='1999-06-24'
   renderer.render(scene,cam)
  }
  paint(date)
  if(compare){
   renderer.setScissor(0,0,innerWidth*compare,innerHeight);renderer.setScissorTest(true)
   paint('1995-01-01');renderer.setScissorTest(false)
  }
 }
 return {cam,draw,resize,renderer,scene}
}
