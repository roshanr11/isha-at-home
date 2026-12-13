import * as T from 'three'
import { Forms, PI, random, surface } from './forms'

const pitch = 2*PI/31
const bays = Array.from({length:28},(_,i)=> PI + (i-13.5)*pitch)
const sill = 2.045, apex = 2.678
const bottom = 1.84, rise = 7.98, outer = 11.62
const width = .269/11.05
const radius = (y:number) => outer*Math.sqrt(1-((y-bottom)/rise)**2)
const ringPoint = (a:number,y:number,r:number) => [Math.sin(a)*r,y,Math.cos(a)*r] as const
const shellPoint = (a:number,y:number) => ringPoint(a,y,radius(y))

// Triangulate between rather than across the openings. Narrow vertical
// slivers above the sill would otherwise close the shoulders of each vent.
export function ventedShell(port:number,top:number) {
  const p:number[]=[],n:number[]=[],uv:number[]=[]
  function vertex(a:number,y:number) {
    const pt=shellPoint(a,y)
    const dir=new T.Vector3(pt[0]/outer**2,(y-bottom)/rise**2,pt[2]/outer**2).normalize()
    p.push(...pt)
    n.push(...dir.toArray())
    uv.push((a-port)/(2*PI-2*port),Math.asin((y-bottom)/rise)/Math.asin((top-bottom)/rise))
  }
  function strip(a:number,b:number,l:number,r:number,low:number,high:number) {
    const planes=Math.max(1,Math.ceil(Math.max(b-a,r-l)/.037))
    for(let k=0;k<planes;k++){
      const a0=a+(b-a)*k/planes,a1=a+(b-a)*(k+1)/planes
      const b0=l+(r-l)*k/planes,b1=l+(r-l)*(k+1)/planes
      vertex(a0,low);vertex(a1,low);vertex(b0,high)
      vertex(b0,high);vertex(a1,low);vertex(b1,high)
    }
  }
  const end=2*PI-port
  // Shared angular knots on both sides of each course prevent daylight
  // seams at the base of the dome. Each jamb tapers to the central apex.
  const cuts=[port,...bays.flatMap(a=>[a-width,a,a+width]),end]
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i]
    strip(a,b,a,b,bottom,sill)
  }
  for(let i=0;i<=bays.length;i++){
    const a=i===0?port:bays[i-1],b=i===bays.length?end:bays[i]
    strip(i===0?a:a+width,i===bays.length?b:b-width,a,b,sill,apex)
    strip(a,b,a,b,apex,top)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
}

function finish(role:string,c:number) {
  const m=surface('basalt',c)
  m.userData.finish=role
  m.name='drum.'+role
  return m
}

export function niches(f:Forms) {
  const blocks=finish('ashlar',0x877863),cap=finish('lintel',0xd6c6af)
  const reveal=finish('vent',0x90816d)
  const back=finish('niche',0x453936)
  const stone=finish('sill',0xb0947a)
  const rng=random(11397)
  const front=10.643, depth=.829
  // Twenty-seven rooms between twenty-eight supports. The visitor's count
  // and the spacing in the photographs are independent constraints.
  function course(m:T.Material,a:number,r:number,y:number,w:number,h:number,d:number,off=0) {
    const x=Math.sin(a)*r + Math.cos(a)*off
    const z=Math.cos(a)*r - Math.sin(a)*off
    f.box(m,x,y,z,w,h,d,.73).rotation.y=a
  }
  for(let i=0;i<bays.length;i++){
    const a=bays[i],wide=2*Math.tan(.5*pitch)*front
    const fill=1.017
    // Recessed grouted core, split facing stones and running bond.
    course(back,a,front+.461,.917,fill,1.188,.803)
    for(let row=0;row<5;row++){
      const low=.336+row*.227
      let x=-fill*.5
      while(x<fill*.5-.008){
        const next=x+.245+.166*rng()
        const end=next>fill*.5-.172?fill*.5:next
        const d=.18+ .024*rng()
        course(blocks,a,front+.091,low+.111,end-x-.009,.219,d,(x+end)*.5)
        x=end
      }
    }
    course(cap,a,front+.332,1.756,wide+.012,.58,.812)
    course(stone,a,front+.324,1.476,wide+.012,.041,.856)
    course(stone,a,front+.307,2.053,wide+.012,.046,.86)
    if(i<bays.length-1) {
      const q=a+.5*pitch
      course(back,q,front+depth,.91,1.474,1.181,.189)
      course(stone,q,front+.412,.325,1.34,.051,.936)
      for(const s of [-1,1])
        course(blocks,q,front+depth*.495,.89,.152,1.158,depth+.018,s*.64)
    }
    const mid=radius((apex+sill)*.5)
    const span=.016, offset=width*mid
    const rim=(r:number,dx:number,dy:number)=>{
      const w=offset+dx,h=apex-sill+dy
      const l=Math.hypot(w,h)
      for(const s of [-1,1]) {
        const o=f.box(reveal,Math.sin(a)*r+Math.cos(a)*s*w/2,sill+h/2,
          Math.cos(a)*r-Math.sin(a)*s*w/2,.073,l+.065,.132,.51)
        o.rotation.set(0,a,s*Math.atan2(w,h),'YXZ')
      }
      course(reveal,a,r,sill-.019,2*w+.054,.048,.124)
    }
    rim(mid*.962-.016,.015,.026)
    rim(mid+.021,.019,.022)
    // Three inward-facing reveals run through the shell. The dark inset
    // stands for the shadowed opening visible in the images.
    const verts=[[-.277,sill],[.277,sill],[0,apex+span]]
    const positions:number[]=[]
    const vertex=(j:number,scale:number)=>{
      const [x,y]=verts[j]
      positions.push(...ringPoint(a,y,radius(y)*scale))
      positions[positions.length-3]+=x*Math.cos(a)
      positions[positions.length-1]-=x*Math.sin(a)
    }
    for(let j=0;j<3;j++){
      const k=(j+1)%3
      vertex(j,.96);vertex(k,.96);vertex(k,1.002)
      vertex(k,1.002);vertex(j,1.002);vertex(j,.96)
    }
    const cheek=new T.BufferGeometry()
    cheek.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    cheek.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
    cheek.computeVertexNormals()
    reveal.side=T.DoubleSide
    f.add(cheek,reveal)
    // Small inset at the mouth. Keep a real depth return on either side.
    const g=new T.BufferGeometry()
    const x=.298
    g.setAttribute('position',new T.Float32BufferAttribute([-x,sill-.011,0,x,sill-.011,0,0,apex+.05,0],3))
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
    g.computeVertexNormals()
    back.side=T.DoubleSide
    f.add(g,back,Math.sin(a)*(mid-.219),0,Math.cos(a)*(mid-.219)).rotation.y=a
  }
}
