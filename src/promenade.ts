// Survey centreline, hand measurements in adi-yellow-path and a separate
// undated border study. The ordinary paving is present-day context only.
import * as T from 'three'
import routes from '../data/routes.json'
import { Forms, PI, random, surface, texture } from './forms'
import { minerals } from './scans'
import { grove } from './grove'
import { active } from './years'

const road=routes.find(r=>r.id==='promenade')!
const half=road.width/2
const nodes=[...road.points].reverse()
const first=nodes[0][1]
const last=nodes.at(-1)![1]

export function axisAt(z:number){
  let i=1
  while (i<nodes.length-1 && nodes[i][1]<z)i++
  const [x0,z0]=nodes[i-1], [x1,z1]=nodes[i]
  return x0+(x1-x0)*(z-z0)/(z1-z0)
}

// Keep this in the same local metre chart as the contact and bed shadows.
const laneShader=`
  vec2 p=laneCoord;
  vec2 px=max(fwidth(p),vec2(.0001));
  float nearMask=1.-smoothstep(28.,155.,length(cameraPosition.xz-vPlace.xz));
  vec3 coarse=texture2D(soil,p*vec2(.068,.026)).rgb;
  vec3 dust=texture2D(soil,mat2(.291,.213,-.213,.291)*p).rgb;
  float breadth=sideHalf;
  float outer=abs(p.x);
  float weather=clamp(.43+.84*coarse.g+.602*dust.r,.31,1.65);
  // Extend the chevron arms toward the viewer. The stripe tapers to an
  // antialiased coverage estimate as several rows fall within one pixel.
  float chainage=p.y-966.641-.625*abs(p.x-.124);
  float crossing=.5*abs(fract(chainage/2.55+.5)-.5)*5.1;
  float pixel=px.y+.625*px.x;
  float ink=clamp((.093-crossing)/pixel+.5,0.,1.);
  ink=min(ink,.179/pixel);
  ink=mix(ink,.071,smoothstep(.85,2.6,pixel));
  // The unit paving module and its bond are illustrative. Use real-scale
  // aggregate, individual slab faces and interrupted infill in the joints.
  vec2 cellSize=vec2(.23,.147);
  vec2 grid=vec2(p.x,chainage)/cellSize;
  grid.x+=.48*mod(floor(grid.y),2.);
  vec2 cell=floor(grid);
  float seed=fract(sin(dot(mod(cell,47.),vec2(28.4,52.9)))*2654.02);
  vec2 uv=fract(grid);
  float d=min(min(uv.x,1.-uv.x)*cellSize.x,min(uv.y,1.-uv.y)*cellSize.y);
  float line=1.-smoothstep(.0002,.004+min(px.x,pixel)*.48,d);
  float resolve=1.-smoothstep(.032,.38,pixel);
  FaceSample cut=sampleFace(1,uv,seed*4.,max(px.x/.23,pixel/.147));
  vec2 gravelUV=mat2(.633,.348,-.348,.633)*p;
  FaceSample gravel=sampleFace(0,gravelUV,.0,px.x*.59+px.y*.23);
  float haze=1.-smoothstep(.36,3.7,px.y);
  float textureResponse=clamp(.59+.37*gravel.reflectance.g,.531,1.446);
  float wear=exp(-abs(outer-1.571)*1.43)*(.21+.69*coarse.r);
  vec3 grey=vec3(.533,.511,.447);
  vec3 stones=grey*(.911+.136*wear+.173*weather);
  stones*=mix(vec3(1.),cut.reflectance,.451*resolve);
  stones*=mix(1.,textureResponse,haze)*mix(1.,(.826+.364*seed)*(1.-.59*line),resolve);
  float soilPatch=clamp(.493+1.427*(dust.r-.184)+.61*(coarse.r-.218),.08,.966);
  vec3 stain=mix(vec3(.603,.604,.552),vec3(1.041,1.027,1.015),soilPatch);
  stones*=mix(stain,vec3(.918),1.-haze);
  float rim=1.-smoothstep(.01,.087+px.x,abs(outer-breadth));
  float farSide=smoothstep(breadth-.065,breadth+.003,outer);
  stones=mix(stones,vec3(.123,.105,.082)*(.512+.591*weather),farSide);
  stones*=1.-.75*ink-.208*rim;
  // Contact at the edge and a subdued strip of lawn debris at walking height.
  stones*=1.-.245*exp(-max(0.,breadth-outer)*7.);
  float detritus=smoothstep(.29,.448,coarse.g+.18*dust.g)*nearMask;
  stones=mix(stones,stones*vec3(.484,.518,.243),detritus*min(.95,.33+outer*.16));
  diffuseColor.rgb=max(vec3(.018),stones);
`

function paving() {
  // Join the bends in one ribbon. Segment-length UVs continue across all
  // knots and do not stretch each section to a single texture tile.
  const poly=new T.BufferGeometry()
  const p:number[]=[], uv:number[]=[], faces:number[]=[]
  const rng=random(139721)
  let row=0
  const stripes=[-half-.074,-half,-half+.055,0,half-.055,half,half+.074]
  for(let index=1;index<nodes.length;index++) {
    const a=nodes[index-1][1],b=nodes[index][1]
    const rows=Math.ceil((b-a)/1.8)
    for(let k=index===1?0:1;k<=rows;k++){
      const z=a+(b-a)*k/rows
      for(let j=0;j<stripes.length;j++){
        const offset=stripes[j], edge=Math.abs(offset)
        const irregularity=(rng()-.5)*.011
        const y=edge>half?-.018:edge===half?.004:.011
        p.push(axisAt(z)+offset+irregularity,y+irregularity*.25,z)
        uv.push(offset,z)
        if(row && j) {
          const i=row*stripes.length+j,b=i-stripes.length
          faces.push(b-1,i-1,b,i-1,i,b)
        }
      }
      row++
    }
  }
  poly.setAttribute('position',new T.Float32BufferAttribute(p,3))
  poly.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  poly.setIndex(faces)
  poly.computeVertexNormals()
  const mat=surface('',0xffffff,.842)
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{soil:{value:texture('tilth')},sideHalf:{value:half}})
    const shared='varying vec2 laneCoord; varying vec3 vPlace;\n'
    shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n laneCoord=uv; vPlace=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader=shared+'uniform sampler2D soil; uniform float sideHalf;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',laneShader)
    minerals(shader)
  }
  const mesh=new T.Mesh(poly,mat)
  mesh.receiveShadow=true
  mesh.name='South approach'
  return mesh
}

// Low grove to either side of the sculpture. It is a screen of vegetation
// in the photograph. Its depth and individual tree locations are unresolved.
export function promenade(){
  const group=new T.Group()
  group.add(paving())
  const rng=random(12985)
  for(const side of [-1,1]){
    const clump:number[][]=[]
    for(let i=0;i<21;i++){
      const x=585.5+side*(39+i*2.16+rng()*3.96)
      const z=555+35*rng()
      clump.push([x,z,7+5.14*rng(),rng()>.89?1:0])
    }
    group.add(grove(2713+side,clump))
  }
  return group
}

const flowerStart=762,flowerEnd=1027
const barrierZ=982.63
const barriers=[[-1.58,2.165],[1.791,2.26]]
const panels=[[-3.37,925.07,1.49,.699],[3.471,937.51,1.05,.329],
  [-3.62,867.55,1.62,.81],[-3.68,821.5,1.49,.752],[3.58,803.81,1.51,.621]]

export function borderBlocked(d:string,x:number,z:number){
  if(z<flowerStart-.22 || z>flowerEnd+.22 || !active(d,'context'))return false
  const u=x-axisAt(z)
  if(Math.abs(Math.abs(u)-half-1.22)<.214)return true
  if(Math.abs(z-barrierZ)<.394 && barriers.some(([c,width])=>Math.abs(u-c)<width/2+.115))return true
  return panels.some(([c,b,,w])=>Math.abs(z-b)<.246 && Math.abs(u-c)<w/2+.132)
}

function railings() {
  const supports=new Forms()
  const oxide=surface('',0x6d6550,.73,.314)
  const rope=surface('',0xb48539,.91)
  const rng=random(3319)
  const total=Math.round((flowerEnd-flowerStart)/2.64)
  for(const s of [-1,1]) {
    const point=(i:number)=>{
      const z=flowerStart+(flowerEnd-flowerStart)*i/total
      return [axisAt(z)+s*(half+1.22),z]
    }
    for(let i=0;i<=total;i++){
      const [x,z]=point(i)
      const h=.751+.032*rng()
      supports.post(oxide,x,h/2,z,.018,h,.017,7).rotation.z=(rng()-.5)*.055
      if(i===total)continue
      const [X,Z]=point(i+1)
      const link=(mat:T.Material,height:number,x0:number,z0:number,x1:number,z1:number,
        y1:number,thickness:number)=>{
        const a=new T.Vector3(x0,height,z0)
        const b=new T.Vector3(x1,y1,z1)
        const midpoint=a.clone().lerp(b,.5)
        const stick=supports.box(mat,midpoint.x,midpoint.y,midpoint.z,thickness,thickness,b.distanceTo(a))
        stick.lookAt(b)
      }
      link(oxide,h,x,z,X,Z,h,.025)
      const drape=.448-.105*rng()
      link(rope,.51,x,z,(x+X)/2,(z+Z)/2,drape,.016)
      link(rope,drape,(x+X)/2,(z+Z)/2,X,Z,.51,.016)
    }
  }
  // The photograph shows blue portable stands and dark sign faces. Avoid
  // copying artwork or inventing messages for the unresolvable panels.
  const blue=surface('',0x315986,.72,.22)
  const enamel=surface('',0x314337,.67)
  const rim=surface('',0x666660,.58,.36)
  const green=surface('',0x237d68,.63)
  const mark=surface('',0xc37342,.71)
  const black=surface('',0x24262a,.65)
  for(const [u,width] of barriers){
    const x=axisAt(barrierZ)+u
    supports.box(blue,x,.722,barrierZ,width,.189,.046)
    for (const y of [.061,.391,.596])supports.box(blue,x,y,barrierZ,width,.036,.033)
    for(const s of [-1,1]){
      const xx=x+s*(width/2-.019)
      supports.box(blue,xx,.411,barrierZ,.036,.82,.044).rotation.z=-s*.051
      supports.box(blue,xx,.019,barrierZ,.069,.043,.48)
      supports.box(black,xx,.012,barrierZ,.077,.025,.514)
      supports.box(mark,x+.058*s,.509,barrierZ+.025,.024,.23,.016).rotation.z=s*.556
    }
    supports.box(mark,x,.419,barrierZ+.025,.23,.026,.024)
  }
  for(const [u,z,h,w] of panels){
    const x=axisAt(z)+u
    supports.box(rim,x,.068,z,w*1.17,.136,.247)
    supports.box(enamel,x,h*.5+.104,z,w,h,.054)
    supports.box(green,x,h*.648,z+.034,w*.895,h*.372,.014)
    for(const s of [-1,1])supports.box(rim,x+s*w*.5,h*.5,z,.024,h,.043)
  }
  return supports.finish()
}

function flowers(){
  // A continuous leafy understorey with irregular edges. Small daisy-like
  // gold heads use crossed facets in 3D and several leaves per stem.
  const mesh=new T.BufferGeometry()
  const p:number[]=[], colors:number[]=[], faces:number[]=[]
  const rng=random(1937915)
  const low=new T.Color(0x345224), high=new T.Color(0x82962a)
  const color=new T.Color()
  const blooms:number[][]=[]
  for(const s of [-1,1]){
    const offset=p.length/3
    const count=Math.ceil((flowerEnd-flowerStart)/.253)
    for(let i=0;i<=count;i++){
      const z=flowerStart+i*(flowerEnd-flowerStart)/count
      const stand=.783+.133*Math.sin(z*1.17)+.144*Math.sin(z*5.13)
      const jitter=(rng()-.5)*.043
      for(let j=0;j<6;j++){
        const along=j/5
        const x=axisAt(z)+s*(half+along*1.123+jitter)
        const raised=Math.sin(along*PI)
        const h=.011+(.211+.051*rng())*stand*raised
        p.push(x,h,z+(rng()-.5)*.047)
        color.copy(low).lerp(high,rng()*.473+.55*raised).multiplyScalar(.652+.491*rng())
        colors.push(color.r,color.g,color.b)
        if(i>0 && j>0){
          const n=offset+i*6+j
          faces.push(n-7,n-1,n-6,n-1,n,n-6)
        }
      }
      for(let k=0;k<6;k++){
        const x=axisAt(z)+s*(half+.136+rng()*.856+jitter)
        const light=Math.sin(PI*(Math.abs(x-axisAt(z))-half)/1.123)
        const h=(.187+.218*rng())*stand*light
        if(h<.122 || rng()<.083)continue
        blooms.push([x,h,z+(rng()-.5)*.268,.025+.039*rng(),rng()*2*PI])
      }
    }
  }
  mesh.setAttribute('position',new T.Float32BufferAttribute(p,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const green=new T.Mesh(mesh,mat)
  green.receiveShadow=true
  const petals:number[]=[],tones:number[]=[]
  const tip=(x:number,y:number,z:number,c:number)=>{
    const col=new T.Color(c)
    petals.push(x,y,z)
    tones.push(col.r,col.g,col.b)
  }
  for(let i=0;i<7;i++) {
    const a=i*2*PI/7,b=(i+1)*2*PI/7
    tip(0,0,0,0xdd7c08)
    tip(Math.sin(a),.256+.267*Math.sin(i),Math.cos(a),0xffdd33)
    tip(Math.sin(b),.256+.267*Math.sin(i+1),Math.cos(b),0xffed4c)
  }
  tip(0,-3.16,0,0x3d5324)
  tip(.189,-.063,.04,0x879442)
  tip(-.072,-.035,-.067,0x6e7739)
  for(const s of [-1,1]){
    tip(0,-2.46,0,0x365221)
    tip(1.74*s,-.959,-.23,0x92a83f)
    tip(.7*s,-1.591,.626,0x62742b)
  }
  const base=new T.BufferGeometry()
  base.setAttribute('position',new T.Float32BufferAttribute(petals,3))
  base.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  base.computeVertexNormals()
  const petalsMat=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,emissive:new T.Color(.049,.021,.0),
  })
  const spray=new T.InstancedMesh(base,petalsMat,blooms.length)
  const part=new T.Object3D()
  for(let i=0;i<blooms.length;i++){
    const [x,h,z,r,t]=blooms[i]
    part.position.set(x,h,z)
    part.rotation.set(.814*(rng()-.5),t,1.4*(rng()-.5),'YXZ')
    part.scale.set(r,h*.187,r)
    part.updateMatrix()
    spray.setMatrixAt(i,part.matrix)
    spray.setColorAt(i,color.setRGB(.86+.43*rng(),.719+.381*rng(),.58+.43*rng()))
  }
  spray.receiveShadow=true
  return new T.Group().add(green,spray)
}

export function southBorder() {
  const group=new T.Group()
  group.name='South border · undated study'
  group.add(railings(),flowers())
  group.userData.center=[582,(flowerStart+flowerEnd)/2]
  return group
}
