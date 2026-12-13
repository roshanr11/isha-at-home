import * as T from 'three'
import {workshop,workshopBlocked} from './workshop'
import {terrain} from './terrain'
import {Forms,surface,V} from './forms'
import {illumination,sanctuary,stambha,core} from './dhyanalinga'
import {gardens,woodland} from './grove'
import {atmosphere} from './sky'
import {field,paths,groundMaterial} from './grounds'
import {devi,deviHeight,deviBlocked} from './devi'
import {unveiling,adiyogi,adiyogiHeight,adiyogiBlocked} from './adiyogi'
import {campus,hallBlocked,campusBlocked,campusHeight} from './campus'
import {nandi} from './nandi'
import {toYaw} from './geo'
import {site,local} from './views'
import {active,phase} from './years'
function place(id:string,...children:T.Object3D[]){
 const l=site(id),group=new T.Group();group.name=id;group.position.set(l.x!,0,l.z!);group.rotation.y=toYaw(l.bearing??180);group.add(...children);return group
}
export function blocked(d:string,x:number,z:number){
 if(x< -140||x>824||z< -490||z>1130)return true
 const [a,b]=local('dhyanalinga',x,z),u=Math.abs(a)
 if(active(d,'workshop')&&workshopBlocked(a,b))return true
 if(active(d,'halls')&&hallBlocked(x,z))return true
 if(active(d,'temple')){
  if(a*a+b*b<12**2||u<8.89&&b>=9.6&&b<=14.1)return true
  if(u>8.06&&u<9.38&&b>10&&b<32.5)return true
  if(u>9.22&&u<10.53&&b>27.8&&b<48.2)return true
  if(Math.abs(u-3.04)<.45&&[25.84,20.29,14.74].some(p=>Math.abs(b-p)<.48))return true
  if(u<2.1&&Math.abs(b-36.6)<2.1||Math.abs(u-7.4)<.61&&Math.abs(b-39.15)<.66)return true
 }else if(active(d,'core')&&u*u+b*b<.85)return true
 if(active(d,'devi')&&deviBlocked(...local('devi',x,z)))return true
 if(active(d,'adiyogi')&&adiyogiBlocked(...local('adiyogi',x,z)))return true
 if(active(d,'context')){
  const [nx,nz]=local('nandi',x,z)
  if(Math.abs(nx)<2.3&&Math.abs(nz)<3.8||campusBlocked(x,z))return true
 }
 return false
}
export function height(d:string,x:number,z:number){
 const [a,b]=local('dhyanalinga',x,z)
 if(active(d,'temple')&&Math.abs(a)>2.79&&Math.abs(a)<8.95&&b>10&&b<33)return .26
 return Math.max(active(d,'devi')?deviHeight(...local('devi',x,z)):0,active(d,'adiyogi')?adiyogiHeight(...local('adiyogi',x,z)):0,active(d,'context')?campusHeight(x,z):0)
}
export function create(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,innerWidth/innerHeight,.092,19000)
 cam.rotation.order='YXZ'
 const light=atmosphere(scene),base=new Forms()
 base.box(groundMaterial(surface('meadow',0xd8c7a7)),200,-.14,200,2570,.23,2570,8)
 const temple=place('dhyanalinga',sanctuary(),stambha()),first=place('dhyanalinga',core())
 const trees=place('dhyanalinga',gardens()),early=field(),remote=woodland(),mountains=terrain()
 const carving=place('dhyanalinga',workshop());carving.name='Carving study'
 scene.add(carving,temple,first,trees,base.group,remote,mountains,early)
 const context=campus(),routes=paths(),bull=place('nandi',nandi()),deity=place('devi',devi(illumination)),bust=place('adiyogi',adiyogi(illumination))
 const garland=place('adiyogi',unveiling())
 scene.add(routes,context,deity,bust,bull,garland)
 // The enclosed arcade occludes the rest of the campus for its westward views.
 const outer=[remote,context,routes,bull,deity,bust,garland]
 for(const o of outer)o.traverse(m=>m.layers.set(1))
 const hardware=renderer.getContext(),dbg=hardware.getExtension('WEBGL_debug_renderer_info')
 const gpu=dbg?hardware.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'unknown'
 const low=/swiftshader|llvmpipe/i.test(gpu)
 let shadow='',scale=1
 function resize(moving=false){
  scale=moving?(low?.48:.85):Math.min(devicePixelRatio,innerWidth<700?1.3:1.6)
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight)
 }
 resize()
 const ray=new T.Raycaster()
 function pick(x:number,y:number){
  ray.layers.enableAll();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam)
  const targets=[temple,first,bull,deity,bust,...context.children].filter(o=>o.visible)
  const hit=ray.intersectObjects(targets,true)[0]
  if(hit){
   let p=hit.object
   while(p.parent&&!targets.includes(p as T.Group))p=p.parent
   if(hit.distance<170&&p.name)return p.name
  }
  return ray.ray.intersectPlane(new T.Plane(new V(0,1,0),0),new V())
 }
 function draw(date:string,hour:number,compare=0,past='1995-01-01',mist=false,moving=false,highlight=false,festival=false){
  if(moving!== (scale<.95))resize(moving)
  const day=hour>=6&&hour<18
  renderer.shadowMap.enabled=true
  illumination.value=day?.16:1
  const {x,z,y}=cam.position
  const cx=Math.round(x/12)*12,cz=Math.round(z/12)*12
  light(hour,new V(cx,3,cz),mist)
  const nearby=(o:T.Object3D,r:number)=>Math.hypot(x-o.position.x,z-o.position.z)<r||y>45
  function paint(d:string){
   const modern=active(d,'context'),arcade=active(d,'temple')
   temple.visible=arcade&&nearby(temple,500)
   first.visible=active(d,'core')&&!arcade
   carving.visible=active(d,'workshop')
   early.visible=!arcade
   trees.visible=modern&&nearby(trees,230)
   bull.visible=modern&&nearby(bull,300)
   deity.visible=active(d,'devi')&&nearby(deity,440)
   bust.visible=active(d,'adiyogi')
   garland.visible=festival&&d==='2017-02-24'
   context.visible=active(d,'halls');routes.visible=modern
   for(const c of context.children)c.visible=(modern||context.visible&&['spanda','alayam'].includes(c.name))&&nearby(c,420)
   for(const c of routes.children){
    const p=c.userData.center
    c.visible=!p||Math.hypot(x-p[0],z-p[1])<(low?104:166)
   }
   const [u,v]=local('dhyanalinga',x,z)
   const facing=cam.getWorldDirection(new V()).dot(new V(0,0,-1).applyQuaternion(temple.quaternion))
   const enclosed=arcade&&Math.abs(u)<2.72&&v>=14&&v<32.1&&y<2.6&&facing>.982&&cam.fov<85
   if(enclosed)cam.layers.disable(1);else cam.layers.enable(1)
   const key=[phase(d).id,cx,cz,hour,garland.visible,enclosed].join('/')
   if(renderer.shadowMap.enabled&&key!==shadow){renderer.shadowMap.needsUpdate=true;shadow=key}

   if(highlight&&d===date){
    for(const [o,id] of [[temple,'temple'],[first,'core'],[carving,'workshop'],[bull,'context'],[deity,'devi'],[bust,'adiyogi'],[context,'context']] as const){
     if(o.visible&&!active(past,id)){
      const outline=new T.BoxHelper(o,0xffbe4a)
      outline.name='difference';scene.add(outline)
     }
    }
   }
   renderer.render(scene,cam)
   for(const obj of [...scene.children])if(obj instanceof T.BoxHelper){scene.remove(obj);obj.geometry.dispose();obj.material.dispose()}
  }
  paint(date)
  if(compare){
   renderer.setScissor(0,0,innerWidth*compare,innerHeight);renderer.setScissorTest(true);paint(past);renderer.setScissorTest(false)
   if(renderer.shadowMap.enabled)shadow=''
  }
  Object.assign(window,{stats:{gpu,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,...renderer.info.memory,garland:garland.visible,active:scene.children.filter(s=>s.visible&&s.name).map(s=>s.name)}})
 }
 return {cam,draw,resize,renderer,scene,pick}
}
