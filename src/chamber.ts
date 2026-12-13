// The undated wide photograph shows a different lamp arrangement from the
// view under the arch. It is a separate study, available only at the endpoint.
import { section as rail } from '../data/barrier-fit.json'
import * as T from 'three'
import { Forms, random, surface } from './forms'
export const chamberLight = { value: 0 }

export function perimeterLamps() {
  const flowers = new Forms(), rng = random(4411)
  const petals=surface('',0xffac33,.93)
  const burgundy=surface('',0x97131b,.85)
  petals.emissive.setRGB(.516,.146,.009)
  burgundy.emissive.setRGB(.12,.002,.008)
  // Undated floral accents in the independent photograph. They stay
  // separate from the permanent model, as do the perimeter lamps.
  for(let i=0;i<33;i++){
    const t=Math.PI*i/32
    flowers.ball(burgundy, .52*Math.cos(t), 3.752+.473*Math.sin(t), .162, .075, .083, .091, 7)
  }
  for(const s of [-1,1]){
    for(let j=0;j<61;j++) {
      const u=j/60
      const y=3.799-u*2.052
      const x=.542+.011*Math.sin(3.1*j)+.203*smoothFall(u)
      flowers.ball(rng()>.13?petals:burgundy,s*x,y,.21+.574*u,.056+.019*rng(),.067,.061,6)
    }
  }
  function smoothFall(u:number){return Math.pow(u,2.1)}
  for(let k=0;k<153;k++){
    const a=rng()*6.2832, r=.323*Math.sqrt(rng())
    flowers.ball(rng()>.26?petals:burgundy,r*Math.cos(a),rail.vesselLip-.026+.04*rng(),rail.vesselCenter+r*Math.sin(a),.036,.026,.028,5)
  }
  const bulbs: number[] = []
  const add = (x: number, y: number, z: number, radius: number) => bulbs.push(x, y, z, radius)
  // The perimeter lights sit just inside the circular springing course.
  const pitch = 2 * Math.PI / 31
  for (let i = -14; i < 14; i++) {
    const a = Math.PI + (i + .5) * pitch
    for (let j = -6; j <= 6; j++) {
      const b = a + j * pitch / 13
      add(10.74 * Math.sin(b), 2.09, 10.74 * Math.cos(b), .021)
    }
    add(10.887 * Math.sin(a), 2.65, 10.887 * Math.cos(a), (Math.abs(i+.5)-2.5)%3===0 ? .066 : .039)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      add(sign * .944, .37, 3.976 + i * .192, .016)
      add(sign * 2.772, .494, 2.552 - i * .306, .027)
    }
    for (let i = 0; i <= 14; i++) add(sign * (.741 + .133 * i), .485, 2.722, .026)
    for (let i = 0; i <= 7; i++) add(sign * (.052 + .114 * i), .369, 7.096, .015)

  }
  const count = bulbs.length / 4
  const group = flowers.finish()
  const flame = new T.MeshBasicMaterial({ color: new T.Color(8.6, 3.52, .813) })
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), flame, count)
  const matrix = new T.Matrix4()
  const centers = new Float32Array(count * 3)
  const size = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const [x, y, z, r] = bulbs.slice(i * 4, i * 4 + 4)
    matrix.makeScale(r, r * 1.67, r).setPosition(x, y, z)
    mesh.setMatrixAt(i, matrix)
    centers.set([x,y,z], i*3)
    size[i] = r
  }
  // Unobstructed sources diffuse around each wick. Occlude the whole point
  // at the wick depth, before the final lens scatter.
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(centers,3))
  geo.setAttribute('radius',new T.BufferAttribute(size,1))
  const glow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { viewportHeight: { value: 600 } },
    vertexShader: `
      uniform float viewportHeight;
      attribute float radius;
      void main() {
        vec4 p = modelViewMatrix*vec4(position,1.);
        p.z+=radius*1.5;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(8.72*radius*viewportHeight*projectionMatrix[1][1]/(-p.z),4.,94.);
      }`,
    fragmentShader: `
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float r=length(p);
        float spike=(exp(-61.*p.x)+exp(-61.*p.y))*exp(-r*3.1);
        float l=1.18*exp(-7.01*r)+.38*spike;
        gl_FragColor=vec4(vec3(1.,.346,.052)*l,1.);
      }`,
  })
  const points = new T.Points(geo, glow)
  const dim = new T.Vector2()
  points.onBeforeRender = (renderer) => {
    glow.uniforms.viewportHeight.value = renderer.getDrawingBufferSize(dim).y
  }
  group.add(mesh, points)
  return group
}
