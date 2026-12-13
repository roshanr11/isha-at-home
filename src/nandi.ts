import * as T from 'three'
import { Forms, PI, V, bronze, dark, gold, stone, shade, surface } from './forms'

// An original, approximate model of the reclining zebu. The front faces +Z.
// Ring entries are [centre X, centre Y, centre Z, radius, second radius].
// The first radius points across the body or across a curved appendage.
type Ring = [number, number, number, number, number]
function sculpt(f: Forms, m: T.Material, rings: Ring[], across = new V(1,0,0), sides = 14) {
  const curve = new T.CatmullRomCurve3(rings.map(([x,y,z]) => new V(x,y,z)))
  const section = new T.CatmullRomCurve3(rings.map((r,i) => new V(r[3],r[4],i)))
  const mesh = new T.BufferGeometry()
  const vertices: number[] = [], index: number[] = [], uv: number[] = []
  const steps = (rings.length - 1) * 2
  for (let i=0; i<=steps; i++) {
    const t=i/steps
    const p=curve.getPoint(t), n=curve.getTangent(t), s=section.getPoint(t)
    const b=new V().crossVectors(n,across).normalize()
    const a=new V().crossVectors(b,n)
    across=a
    for (let j=0; j<sides; j++) {
      const angle=2*PI*j/sides
      const v=p.clone().addScaledVector(a,Math.max(.001,s.x)*Math.cos(angle))
        .addScaledVector(b,Math.max(.001,s.y)*Math.sin(angle))
      vertices.push(v.x,v.y,v.z)
      uv.push(j/sides,t)
      if (i===steps) continue
      const u=i*sides+j, w=i*sides+(j+1)%sides
      index.push(u,w,u+sides,w,w+sides,u+sides)
    }
  }
  mesh.setIndex(index)
  mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.computeVertexNormals()
  f.add(mesh,m)
}

export function nandi(): T.Group {
  const f=new Forms()
  const iron=surface('',0x303139,.49,.15), charcoal=surface('',0x17191e,.44,.16)
  const inset=surface('',0x090809,.73), burnished=surface('',0x36363d,.36,.23)
  const glint=surface('',0x090a0b,.18,.08)
  const sand=surface('granite',0xd3ac70)
  // Recessed stone footing.
  f.box(dark,0,.06,0,4,.12,7)
  f.box(stone,0,.145,0,3.91,.05,6.91)
  f.box(dark,0,.225,0,3.84,.11,6.84)
  f.box(stone,0,.315,0,3.94,.07,6.94)
  // Body, shoulder and rising neck
  sculpt(f,iron,[
    [0,1.55,-2.94,0,0],[0,1.48,-2.8,.57,.67],[0,1.49,-2.41,.91,.97],
    [0,1.51,-1.91,1.05,1.13],[0,1.49,-.89,1.22,1.15],
    [0,1.51,.17,1.19,1.2],[0,1.52,.95,.96,1.05],[0,1.48,1.44,.71,.73],
    [0,1.51,1.74,.42,.45],[0,1.63,1.85,0,0]
  ],undefined,24)
  sculpt(f,iron,[
    [0,1.57,.34,.73,.74],[0,2.18,.34,1.025,1.08],[0,2.48,.34,.981,1.018],[0,2.75,.34,.852,.934],
    [0,2.99,.34,.718,.816],[0,3.31,.34,.557,.66],[0,3.53,.34,.32,.4],[0,3.61,.34,0,0]
  ],undefined,20)
  sculpt(f,iron,[
    [0,1.62,.86,.68,.71],[0,2,1.31,.89,.76],[0,2.46,1.62,.78,.64],
    [0,2.91,1.78,.59,.54],[0,3.38,2.01,.5,.52],[0,3.66,2.16,.08,.09]
  ],undefined,20)
  // Underside of jaw and folds of dewlap
  for (const s of [-1,0,1]){
    sculpt(f,iron,[
      [s*.12,2.88,2.39,0,0],[s*.15,2.6,2.21,.13,.17],[s*.13,2.16,2.12,.13,.25],
      [s*.105,1.79,2,.09,.24],[s*.08,1.41,1.83,.05,.16],[0,1.21,1.69,0,0]
    ],undefined,12)
  }
  // High skull, slightly dropped muzzle, upper lip and chin
  sculpt(f,iron,[
    [0,3.28,1.63,.21,.28],[0,3.46,1.99,.59,.584],[0,3.4,2.31,.65,.65],
    [0,3.32,2.56,.54,.5],[0,3.24,2.78,.405,.375],[0,3.04,3.2,.36,.25],
    [0,2.94,3.33,.27,.18],[0,2.92,3.37,0,0]
  ],undefined,20)
  f.ball(charcoal,0,2.84,2.96,.398,.154,.415,14)
  f.ball(burnished,0,3.035,3.12,.46,.248,.307,16)
  f.rope(inset,[[-.379,2.91,2.91],[-.362,2.865,3.17],[0,2.835,3.38],[.362,2.865,3.17],[.379,2.91,2.91]],.023)
  for(const s of [-1,1]){
    f.ball(iron,.29*s,3.105,3.24,.191,.128,.166,12).rotation.y=-.26*s
    f.ball(inset,.32*s,3.125,3.371,.099,.052,.044,10).rotation.y=.59*s
    f.ball(iron,.32*s,3.127,3.347,.129,.073,.03,10).rotation.y=.59*s
    f.ball(iron,.344*s,3.205,2.42,.282,.39,.356,14)
    f.ball(glint,.546*s,3.516,2.555,.105,.084,.153).rotation.y=.32*s
    const lid=[[.436*s,3.534,2.75],[.547*s,3.625,2.618],[.617*s,3.62,2.41],[.598*s,3.577,2.31]]
    f.rope(iron,lid,.064)
    f.rope(charcoal,[[.484*s,3.503,2.69],[.586*s,3.456,2.57],[.609*s,3.468,2.425]],.035)
    // Swept crescent horns with flared collars
    sculpt(f,burnished,[
      [s*.301,3.737,2.09,.232,.256],[s*.592,3.765,2.082,.209,.231],
      [s*.792,3.83,2.055,.176,.19],[s*1.031,4.059,2.111,.126,.148],
      [s*1.072,4.374,2.232,.084,.092],[s*.94,4.674,2.364,.045,.051],
      [s*.741,4.906,2.48,.001,.001]
    ],new V(0,0,1))
    for (const x of [.535,.606,.667]) f.rod(charcoal,[s*x,3.75,2.084],[s*(x+.033),3.758,2.082],.245-(x-.535)*.183,undefined,16)
    // Broad ears below the root of each horn.
    sculpt(f,iron,[
      [s*.41,3.44,2.007,.114,.148],[s*.691,3.435,1.991,.149,.161],[s*.979,3.391,2.008,.104,.219],
      [s*1.203,3.349,2.106,.049,.17],[s*1.402,3.309,2.195,0,0]
    ],new V(0,0,1))
    f.ball(charcoal,.994*s,3.387,2.116,.279,.135,.051).rotation.y=-.28*s
    f.rope(burnished,[[.622*s,3.42,2.093],[.967*s,3.2,2.123],[1.32*s,3.238,2.185]],.034)
    // Folded hindquarters and hooves.
    f.ball(iron,s*.846,1.319,-1.894,.634,.944,1.037,16).rotation.x=.451
    sculpt(f,iron,[
      [s*.65,1.48,-2.27,.316,.48],[s*1.029,1.1,-1.926,.445,.535],
      [s*1.22,.886,-1.184,.345,.398],[s*1.319,.756,-.775,.239,.222],[s*1.25,.684,-.614,0,0]
    ])
    f.ball(iron,s*1.22,.621,-1.68,.311,.27,.841,12)
    f.ball(charcoal,s*1.317,.537,-.802,.2,.173,.364,11)
    // One near knee propped up, the opposite leg folded flat.
    const lift=s===1?.24:0, end=s===1?2.204:1.821
    sculpt(f,iron,[
      [s*.576,2.345,.463,0,0],[s*.683,2.079,.664,.387,.504],
      [s*.797,1.611,.859,.476,.521],[s*.791,1.061,.901,.362,.419],
      [s*.808,.775+lift,1.486,.28,.298],[s*.832,.641+lift,end,.258,.245],
      [s*.771,.625+lift,end+.169,.033,.037]
    ])
    sculpt(f,iron,[
      [s*.547,.516,.147,.168,.133],[s*.776,.538,.719,.201,.179],[s*.829,.539,end-.4,.165,.164],
      [s*.824,.61+lift*.71,end,.208,.221],[s*.791,.632+lift*.82,end+.174,.067,.096]
    ])
    for (const j of [-1,1]) f.ball(charcoal,s*(.628+j*.118),.512,.154,.139,.15,.346,10).rotation.y=-.251*s
    f.ball(iron,s*.834,.628+lift,end,.254,.239,.224,13)
  }
  // Tail sweeps around the hind haunch onto the stone.
  f.rope(iron,[[0,2.29,-2.34],[-.12,2.1,-2.74],[-.412,1.735,-2.968],[-.624,.94,-2.815],[-.965,.542,-2.719],[-1.303,.476,-2.431]],.097)
  f.ball(charcoal,-1.431,.472,-2.181,.163,.117,.443).rotation.y=-.283
  // A chain of cast bells follows the lower curve of the neck.
  const chain=(t:number):number[]=>[(1-.16*Math.pow(Math.sin(t),6))*Math.sin(t),2.17-.59*Math.cos(t),1.315+.932*Math.cos(t)]
  const pts=Array.from({length:23},(_,i)=>chain((i-11)*PI/20))
  f.rope(bronze,pts,.047)
  for(let i=-6;i<=6;i++){
    const [x,y,z]=chain(i*.233)
    f.ball(gold,x,y,z,.067,.08,.065,10)
    const height=i===0?.343:.19
    f.lathe(bronze,x,y-height,z,[[0,0],[.39*height,0],[.41*height,.03],[.32*height,.048],[.22*height,height*.716],[.16*height,height*.813],[0,height]],14)
    f.ball(gold,x,y-height-.019,z,.034,.052,.034,9)
  }
  // Incised bands between the horns.
  for(let j=0;j<3;j++){
    const y=3.698+j*.067,z=2.815-.046*j
    f.rope(sand,[[-.174,y+.016,z-.039],[0,y,z],[.174,y+.016,z-.039]],.017)
  }
  const g=f.finish()
  g.add(shade(0,0,6.5,9.5,.86,.018),shade(0,-.31,3.88,7.09,.83,.354))
  return g
}
