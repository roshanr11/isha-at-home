/**
 * The Jalaseema water surround in the Dhyanalinga frame, in metres.
 * See scripts/fit-basin.py for photo coordinates and sources. The optical
 * studies distinguish the 2009 core from the undated floating petals,
 * garlands and multiple lamp arrangements. No photographs on meshes.
 */
import * as T from 'three'
import { Forms, PI, random, surface, tile } from './forms'
import { dress } from './masonry'

type Finish = 'shaft' | 'brass' | 'copper' | 'linen' | 'flute' | 'water' |
 'coping' | 'stand' | 'relic' | 'slab' | 'flowers' | 'flame' | 'leaves'
const finish = (role: Finish, hex: number, rough: number, metal = 0, map = '') => {
  const m = surface(map,hex,rough,metal)
  m.name = 'basin.'+role
  m.userData.finish = role
  return m
}
const copper=finish('copper',0xb97848,.39,.84)
const brass=finish('brass',0xdfac54,.28,.86)
const stone=finish('coping',0xe9d7b1,.62,0,'granite')
const base=finish('stand',0x655649,.47,0,'basalt')
const flute=finish('flute',0x312021,.43,.45)
const shaft=finish('shaft',0x221e1e,.285,.1)
const cloth=finish('linen',0xffefc9,.87)
const water=finish('water',0x304137,.083)
const leaves=finish('leaves',0x9d9e39,.85)
const pot=finish('brass',0xe3ad54,.23,.81)
const flame=finish('flame',0xffce6e,.74)
flame.emissive.setRGB(10.4,4.51,.66)
const deck = finish('slab',0xcfbd9d,.62,0,'granite')
const metalRing=finish('relic',0x976640,.38,.67)

// The section is continuous around each turn. Only the upper three turns
// flow forward to the projecting spout. The polar radius controls the
// plan, the small vertical cross section controls the alternating glints.
function coils(f: Forms) {
  for(let i=0;i<7;i++){
    const top=i===6, foot=i===0
    const r=1.488 + (i<4?.003*i:.015+.023*(i-4)) + (foot?.012:0)
    const ext=i<4 ? 0 : .824 + .037*(i-4)
    const bed=.459+i*.1562
    const profile=[
      [.05,.0],[r-.143,.0],[r-.073,.003],[r-.038,.012],[r-.016,.029],
      [r-.004,.05],[r,.076],[r-.003,.102],[r-.016,.123],[r-.032,.139],
      [r-.056,.152],[r-.107,.157],
      ...(top?[[r-.177,.154],[r-.21,.139],[r-.254,.127],[r-.379,.123],
         [1.0,.124],[.844,.129],[.763,.143],[.624,.165],[.45,.165],[.0,.164]]:[[.0,.159]]),
    ]
    const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96)
    const a=g.attributes.position
    for(let j=0;j<a.count;j++){
      const u=Math.floor(j/profile.length)*2*PI/96
      const x=a.getX(j),z=a.getZ(j)
      const amplitude=Math.min(1,Math.hypot(x,z)/(r-.14))
      // Deliberately small irregularity from hand dressing, not a second
      // overlaid cylinder. Retain the continuous return around the lip.
      const projection=Math.pow(Math.max(0,Math.cos(u)),8.7)
      const spread=Math.sin(u)*projection*ext*.26
      const drift=.0032*(Math.sin(3*u+i*.28)+.8*Math.cos(u*7+i*.187))
      const weight=Math.max(0, Math.min(1,(Math.hypot(x,z)-.56)/.84))
      a.setXYZ(j,x+spread*weight,a.getY(j)+drift*amplitude,z+ext*projection*weight)
    }
    g.computeVertexNormals()
    // Average the seam so grazing reflections do not split at the spout.
    const n=g.attributes.normal
    for(let j=0;j<profile.length;j++){
      const end=j+96*profile.length
      const smooth=new T.Vector3().fromBufferAttribute(n,j)
        .add(new T.Vector3().fromBufferAttribute(n,end)).normalize()
      n.setXYZ(j,smooth.x,smooth.y,smooth.z)
      n.setXYZ(end,smooth.x,smooth.y,smooth.z)
    }
    f.add(g,copper,0,bed,0)
  }

  // Tapered projecting head. Circumferential rings continue into the inner
  // lip, so that the aperture and the dark return are real geometry.
  const sections=[
    [1.58,1.467,.215,.064],[1.86,1.526,.252,.083],[2.09,1.596,.269,.118],
    [2.235,1.627,.252,.121],[2.317,1.64,.216,.126],[2.369,1.634,.201,.134],
    [2.455,1.621,.185,.117],[2.53,1.61,.146,.1],[2.606,1.584,.107,.081],
    [2.669,1.548,.081,.072],[2.684,1.54,.069,.065],[2.686,1.537,.042,.044],
    [2.642,1.568,.038,.042],[2.57,1.592,.032,.032],[2.503,1.61,.002,.002],
  ]
  const n=36, wall = new T.PlaneGeometry(1,1,n,sections.length-1)
  const p=wall.attributes.position
  for(let j=0;j<sections.length;j++) {
    const [z,y,w,h]=sections[j]
    for(let i=0;i<=n;i++) {
      const t=2*PI*i/n, q=Math.cos(t)
      const drop=.45*Math.min(1,Math.max(0,(z-2.45)/.21))
      p.setXYZ(j*(n+1)+i, Math.sin(t)*w, y+h*q, z+h*drop*q)
    }
  }
  wall.computeVertexNormals()
  copper.side=T.DoubleSide
  f.add(wall,copper)
  f.ball(flute,0,1.559,2.645,.042,.041,.018,18).rotation.x=.46
  for(const s of [-1,1]) {
    f.ball(brass,s*.151,1.66,2.506,.021,.024,.031,12)
    f.ball(flute,s*.16,1.661,2.519,.013,.013,.019,12)
  }
}

function stoneAndDrape(f:Forms) {
  f.lathe(shaft,0,0,0,[
    [0,1.365],[.56,1.365],[.57,1.447],[.57,3.641],
    ...Array.from({length:22},(_,i)=>{
      const a=PI*(i+1)/44
      return [.57*Math.cos(a),3.641+.55*Math.sin(a)]
    })],112)
  for(let i=0;i<7;i++){
    const r=i===0?.571:.57
    const y=1.584+.338*i
    f.lathe(metalRing,0,y,0,[[r-.003,-.009],[r+.004,-.008],[r+.006,-.004],
      [r+.007,.005],[r+.003,.008],[r-.002,.009]],84)
  }
  // The two cloth edges rise slightly away from the front knot, with a
  // soft return at each edge. Avoid a perfectly horizontal plastic band.
  cloth.side=T.DoubleSide
  const wrap=new T.PlaneGeometry(1,1,112,8)
  const wp=wrap.attributes.position
  for(let j=0;j<=8;j++)for(let i=0;i<=112;i++){
    const t=i/112*2*PI, v=j/8
    const gather=Math.exp(-10*(1-Math.cos(t)))
    const r=.583+.003*Math.sin(4*PI*v+.88*Math.sin(3*t))+.004*Math.sin(PI*v)
    const y=2.362+.164*(.5-v)+.042*(1-gather)-.021*Math.sin(t*2+.2)+.006*Math.cos(t*6.4+v)
    wp.setXYZ(j*113+i,r*Math.sin(t),y,r*Math.cos(t))
  }
  wrap.computeVertexNormals()
  f.add(wrap,cloth)
  // Two folded leaves of real thickness at the foot.
  for(const s of [-1,1]) {
    const net=new T.PlaneGeometry(1,1,17,19)
    const p=net.attributes.position
    for(let j=0;j<=19;j++)for(let k=0;k<=17;k++){
      const a=k/17,b=j/19
      const sag=.017*Math.sin(a*6.8+s)+.009*Math.sin(a*17)
      const x=s*(.048+b*.009)+(.126+.043*b)*(a-.5)+.01*Math.sin(b*4.9+a)
      const y=2.423-b*.855+Math.pow(b,7)*sag
      const z=.596+.019*s+.006*Math.cos(b*7)+.011*Math.cos(12*a+b)+.061*b**6
      p.setXYZ(j*18+k,x,y,z)
    }
    net.computeVertexNormals()
    f.add(net,cloth)
  }
}

function surround(f: Forms) {
  const floor = new T.CircleGeometry(11.18, 144)
  tile(floor,8,8)
  f.add(floor,deck,0,.322,0).rotation.x=-PI/2
  // Raised stone coping, interior support and exposed water. The water itself
  // is horizontal, the underlying dark bed is physically lower than the lip.
  const width=5.694, back=-2.74, front=3.48, band=.242, mid=(front+back)/2
  f.box(base,0,.35,mid,width-.28,.061,front-back-.25,2.32)
  f.add(new T.PlaneGeometry(width-.445,front-back-.439),water,0,.426,mid).rotation.x=-PI/2
  for(const s of [-1,1]) {
    dress(f,stone,s*(width-band)*.5,.3945,mid,band,.155,front-back,.007,1.36,.57)
    dress(f,stone,0,.3945,s>0?front-band*.5:back+band*.5,width-2*band-.003,.155,band,.007,1.44,.56)
  }
  dress(f,base,0,.427,.246,3.522,.119,4.141,.008,1.91,.436)
  dress(f,stone,0,.474,.246,3.488,.021,4.102,.004,1.65,.64)
  // A narrow transverse stand links the near bank to the offering vessels.
  dress(f,base,0,.464,3.932,1.35,.286,1.664,.017,1.2,.27)
  dress(f,base,0,.594,3.932,1.39,.048,1.725,.011,.97,.3)
  for(let i=-6;i<=6;i++)
    f.ball(stone,.101*i,.599,4.797,.033,.018,.012,6)
}

// Thin-rimmed offerings are visible from above and through the opening.
function diya(f: Forms,x:number,y:number,z:number,fire:boolean,scale=1) {
  const m=f.lathe(pot,x,y,z,[
    [0,0],[.045,0],[.051,.013],[.037,.02],[.039,.028],[.078,.048],
    [.083,.063],[.077,.064],[.071,.053],[.032,.04],[0,.039],
  ],14)
  m.scale.setScalar(scale)
  if(fire){
    const l=f.ball(flame,x+.018*scale,y+.091*scale,z+.012*scale,.013*scale,.043*scale,.014*scale,7)
    l.rotation.z=-.17
  }
}

function garland(f:Forms,points:number[][],seed:number,radius:number) {
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  const rng=random(seed)
  const count=Math.round(curve.getLength()/(radius*1.13))
  f.add(new T.TubeGeometry(curve,count,.69*radius,6),leaves)
  for(let i=0;i<=count;i++){
    const t=i/count,p=curve.getPointAt(t),s=radius*(.91+.25*rng())
    f.ball(leaves,p.x+(rng()-.5)*.025,p.y,p.z+(rng()-.5)*.036,s,s*1.12,s,5).rotation.y=8*rng()
  }
}

// Flowers gathered by the edges in the overhead image. Curved, two-sided
// fragments follow a small height variation, including irregular bare patches.
function floating(f:Forms) {
  const rng=random(3012)
  const rose=[0xda5267,0xc63756,0xe88086,0xffaba3,0x982740].map(c=>finish('flowers',c,.81))
  const points=rose.map(()=>[] as number[])
  for(let j=0;j<137;j++) {
    const side=rng()>.5?1:-1
    const x=side*(1.632+rng()*.95),z=-2.4+5.505*rng()
    const bias=.28+.75*Math.abs(Math.sin(z*2.28+side*.72))
    if(rng()>bias) continue
    const count=5+Math.floor(rng()*19)
    for(let i=0;i<count;i++){
      const a=x+.36*(rng()+rng()-1), b=z+.67*(rng()+rng()-1)
      if(Math.abs(a)>2.602 || b>3.24 || b< -2.5 || (Math.abs(a)<1.76 && b<2.311 && b> -1.81)) continue
      const y=.427+rng()**2*.015
      const angle=rng()*6.28, r=.021+.039*rng()
      const dst=points[Math.floor(rng()*rose.length)]
      for(let k=0;k<4;k++){
        const push=(t:number)=>dst.push(a+r*Math.sin(t),y+r*(.037+.29*rng()),b+r*.76*Math.cos(t))
        dst.push(a,y,b)
        push(angle+k*PI/2)
        push(angle+(k+1)*PI/2)
      }
    }
  }
  for(let i=0;i<rose.length;i++){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points[i],3))
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(points[i].length/3*2),2))
    g.computeVertexNormals()
    rose[i].side=T.DoubleSide
    f.add(g,rose[i])
  }
}

export function basin(core: Forms, arrangements: Forms) {
  surround(core)
  coils(core)
  stoneAndDrape(core)
  diya(core,0,.618,3.978,true,1.26)
  for(const s of [-1,1]){
    for(let j=0;j<9;j++)diya(arrangements,s*2.721,.473,3.35-j*.736,true)
    for(let j=0;j<4;j++)diya(arrangements,s*(1.064+.532*j),.473,3.35,true)
    for(let j=0;j<3;j++)diya(arrangements,s*.336,.618,3.556+j*.419,true,.88)
    const bowl=arrangements.lathe(brass,s*.918,.326,3.856,[
      [0,0],[.118,0],[.157,.019],[.209,.132],[.197,.204],[.161,.219],[.164,.24],
      [.177,.247],[.186,.264],[.162,.264],[.154,.242],[.139,.216],[.166,.178],[.15,.085],[0,.03],
    ],28)
    bowl.scale.y=1.08
    garland(arrangements,[[0,4.211,.032],[s*.323,4.121,.047],[s*.548,3.903,.053],
      [s*.61,3.58,.07],[s*.612,2.34,.107],[s*.656,1.592,.165]],s+71,.044)
    garland(arrangements,[[0,1.691,2.26],[s*.288,1.596,2.263],[s*.581,1.437,2.128],
      [s*.63,1.139,2.13],[s*.619,.777,2.146],[s*.664,.477,2.285]],s+912,.041)
    garland(arrangements,[[s*.55,.646,3.148],[s*.431,.65,3.511],[s*.672,.637,3.903],
      [s*.456,.643,4.209],[s*.613,.648,4.552],[s*.58,.577,4.816],[s*.582,.36,4.82]],s+212,.036)
  }
  for(const z of [3.556,4.388])diya(arrangements,0,.618,z,true,.88)
  floating(arrangements)
}
