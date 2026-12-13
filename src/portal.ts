import * as T from 'three'
import { Forms, PI, black, dark, random, stone, surface } from './forms'
import { dress } from './masonry'

// All sections are measured in the sanctuary frame. The two observed ends
// constrain the soffit independently. Depth and hidden bond are estimates.
const inside = 10.015, outside = 13.617
const spring = (t: number) => 2.024 - .197 * t
const half = (t: number) => 1.763 - .354 * t
const face = surface('granite', 0xd6c7b2)
const heart = surface('basalt', 0x776c62)
const recess = surface('basalt',0x403733)
const timber = surface('bark',0x4b382f)
const passageLight = new T.MeshBasicMaterial({color:0xffebce})
const split = surface('granite', 0xe3dfdc)
const section = (t: number) => {
  const rise = 3.016 - .577 * t - spring(t)
  const r = .5 * (rise + half(t) ** 2 / rise)
  return { r, angle: 2 * Math.atan(rise / half(t)), center: spring(t) + rise - r }
}

// Sweep a true circular segment through the reveal. Neighboring blocks
// share the same radius and angles on both faces of a lifting course.
// The darker recessed core closes the gaps between the individual stones.
function arch(f: Forms) {
  const rng = random(42139)
  const wedge = (a: number, b: number, t0: number, t1: number, lower: number, upper: number,
    m: T.Material, margin = .0019, front = 0, segments = 3) => {
    const g = new T.BoxGeometry(2, 1, 1, segments, 1, Math.max(1, Math.round((t1-t0)*18)))
    const { position: p, uv } = g.attributes
    const u = rng(), v = rng()
    for (let i = 0; i < p.count; i++) {
      const w = p.getX(i)*.5+.5, h = p.getY(i)+.5
      const t = t0 + (t1-t0)*(p.getZ(i)+.5)
      const { r, angle, center } = section(t)
      // Small spalls, confined to the dressing allowance of each joint.
      const k = (a+(b-a)*w)*angle + (1-2*w)*margin/r
      const z = inside + t*(outside-inside) + front
      const chip = margin * (1.2+.6*Math.sin(z*37.+k*71.)) * (w===0 || w===1 ? 1 : .1)
      const radius = r + lower + (upper-lower)*h + chip*(1-2*h)
      p.setXYZ(i, radius*Math.sin(k), center + radius*Math.cos(k), z)
      uv.setXY(i,u+r*k*.66,v+(z+h*(upper-lower))*.66)
    }
    g.computeVertexNormals()
    f.add(g, m)
  }
  wedge(-1,1,.001,.996,.019,.386,heart,0,0,84)
  const courses = 9
  for (let c = 0; c < courses; c++) {
    // Alternate the heads of the stones. Keep a full key on the face.
    const shift = c%2 ? .49 : 0
    const parts = c === courses-1 ? 17 : 15
    for (let j = 0; j < parts + (shift ? 1 : 0); j++) {
      const a = 2*Math.max(0, j-shift)/parts-1
      const b = 2*Math.min(1, (j+1-shift)/parts)-1
      const end = (c+1)/courses-.00064
      wedge(a,b,c/courses+.00064,end,.003*rng(),.358,face)
      if (c === courses-1) {
        wedge(a,b,end-.056,end,.358,.457,dark,.0015,.029)
        wedge(a,b,end-.064,end,.457,.593,stone,.002,.016)
      }
    }
  }
  // Outward spandrels stop at the springing. Keep the last gallery posts
  // outside this masonry. A box across this opening occluded both posts.
  for (const s of [-1,1]) {
    for (let j=0;j<6;j++) {
      const x = .151+.298*j
      const { r, center } = section(.876)
      const low = center + Math.sqrt((r+.317)**2-x*x)
      const high = 3.329 - x*.039
      dress(f, heart, s*x,(low+high)*.5,12.66,.298,high-low,1.365,.008,1.48,.32)
    }
    // The outer flanks disappear in shadow beside the narrow arch in
    // dh-night-axial. Their depth and the returns are conjectural.
    dress(f, heart, s*1.82, 1.967,12.386,.276,.86,1.83,.01)
    for (let j=0;j<6;j++) {
      const base = .313 + j*.252
      dress(f, j===5?dark:face, s*1.58,base+.125,13.492,
        j===5?.424:.366,.249,.364,.008,.87,.21)
    }
    dress(f, dark, s*1.61,1.861,13.511,.482,.087,.437,.006)
  }
}

// Staggered split granite courses. Store physical distances from the four
// edges for chiseled shading and keep this attribute on one material batch.
function lining(f: Forms) {
  const rng = random(4862)
  const beds = [.3,.535,.814,1.057,1.364,1.638]
  const slope = .354/(outside-inside)
  for (const s of [-1,1]) {
    f.box(black, s*(half(.5)+.208), .975, (inside+outside)/2, .376,1.33,3.56).rotation.y = -s*Math.atan(slope)
    for (let i = 0; i < beds.length-1; i++) {
      let edge = inside+rng()*.006
      while (edge<13.33) {
        const next = edge + (edge<10.09 && i%2 ? .22 : .44) + .178*rng()
        const end = next>13.16 ? 13.338 : next
        const d = end-edge-.005, h = beds[i+1]-beds[i]-.004, z = (edge+end)/2
        const mesh = new T.BoxGeometry(.343, h, d, 1,4,7)
        const { position, uv } = mesh.attributes
        const bed = new T.Float32BufferAttribute(new Float32Array(position.count*4),4)
        mesh.setAttribute('bed',bed)
        const phase = rng(), u = rng(), v = rng()
        for (let j=0;j<position.count;j++) {
          const x = position.getX(j), y = position.getY(j), q = position.getZ(j)
          bed.setXYZW(j,q+d/2,d/2-q,h/2-y,y+h/2)
          if (x*s<0) {
            const chip = Math.abs(y)>.49*h || Math.abs(q)>.49*d
            const wear = .007*Math.sin(phase*51+y*45-q*61)*Math.sin(phase*8+y*71+q*23)
            position.setX(j,x+s*(wear+(chip?.007:0)))
          }
          uv.setXY(j, u+uv.getX(j)*d/.83,v+uv.getY(j)*h/.83)
        }
        mesh.computeVertexNormals()
        f.add(mesh,split,s*(half((z-inside)/(outside-inside))+.17+.004*rng()),
          (beds[i]+beds[i+1])/2,z).rotation.y = -s*Math.atan(slope)
        edge=end
      }
    }
    for (let j=0; j<5; j++) {
      const g = new T.BoxGeometry(.391,1,1)
      const {position:p,uv} = g.attributes
      for (let i=0;i<p.count;i++) {
        const t = (j+.5+.994*p.getZ(i))/5
        const h = p.getY(i)+.5
        p.setXYZ(i,s*(half(t)-.016+.1955)+p.getX(i),1.634+h*(spring(t)+.211-1.634), inside+t*(outside-inside))
        uv.setXY(i,uv.getX(i)*.76+rng()*.009,uv.getY(i)*.446)
      }
      g.computeVertexNormals()
      f.add(g,stone)
    }
    // Projecting the unbroken ellipse through the side rooms had exposed
    // two more bright portions of the dome. The ends of both aisles show
    // dark transoms instead. One vertical slit admits light on image right.
    const fascia = surface('clay',0x824332)
    const end=11.551
    // The rear panels extend to z=10.665. Stop the transom beside
    // the dark opening, then close the remaining depth against the
    // clay return. A full-width screen cut through both carvings.
    f.box(fascia,s*3.772,2.991,end,3.48,.966,.205,1.93)
    f.box(recess,s*5.482,1.916,11.032,.414,3.29,1.146,1.79)
    f.box(recess,s*3.685,1.394,end-.02,3.325,2.303,.174,1.4)
    dress(f, timber,s*3.771,2.469,end+.067,3.321,.129,.122,.009)
    dress(f, timber,s*5.17,.711,end+.076,.427,.978,.13,.008)
    dress(f, heart,s*5.185,1.182,end+.188,.461,.077,.344,.01)
    for(const x of [3.283,4.21,5.14])dress(f,timber,s*x,1.401,end+.09,.066,2.254,.103,.008)
    if (s>0) f.box(passageLight,3.754,1.212,end+.078,.274,1.331,.012)

  }
}

// A continuous, shallow, scalloped fan. Only its silhouette is legible in
// the original. The ribs, shoulders and moulded support remain inference.
function fan(f: Forms) {
  const basalt = surface('basalt',0x4b4141,.71,.06)
  const z = 13.089
  f.lathe(basalt,0,0,z,[
    [0,2.971],[.608,2.971],[.607,3.08],[.51,3.136],[.488,3.48],[.538,3.532],
    [.509,3.583],[.349,3.631],[.329,3.702],[.37,3.82],[.529,3.916],[0,3.973],
  ],44)
  const cols=86, rings=23, geo = new T.PlaneGeometry(1,1,cols,rings)
  const { position: p } = geo.attributes
  const point = (u:number,v:number) => {
    const t = (u-.5)*PI, a = v*PI*2
    const scallop = .017*(1+Math.cos(14*t))
    const x = .85*Math.sin(t)
    const h = Math.cos(t)*(.679+scallop)
    const top = 3.923+h, bottom = 3.927-.134*Math.cos(t)**4
    const y = .5*(bottom+top+(top-bottom)*Math.cos(a))
    const d = Math.cos(t)*(.294+scallop+.033*Math.cos(a))
    return [x,y,z+.261-.235*x*x + .17*(y-3.936)+Math.sin(a)*d] as const
  }
  for(let j=0;j<=rings;j++)for(let i=0;i<=cols;i++)p.setXYZ(j*(cols+1)+i,...point(i/cols,1-j/rings))
  geo.computeVertexNormals()
  f.add(geo,basalt)
  for (let i=-3;i<=3;i++) {
    const x = .86*Math.sin(i*.328)
    const path = Array.from({length:10},(_,j)=>{
      const t=j/9, h=1.047-.575*x*x
      return [x*t**1.27,3.47+h*t,z+.35+.237*Math.sin(PI*t*.85)-.2*x*x]
    })
    f.rope(basalt,path,.042)
  }
}

export function portal(f: Forms) {
  lining(f)
  arch(f)
  fan(f)
}
